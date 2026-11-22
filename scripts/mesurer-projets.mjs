#!/usr/bin/env node
/**
 * Mesure les projets à partir des dépôts privés et des journaux.
 *
 * Sortie : `donnees/metriques.json` (agrégats publics uniquement).
 * Aucun prompt, aucun nom de fichier, aucun nom de dépôt n'est recopié.
 *
 * - prompts : échanges non triviaux du journal (les « ok », « continue »,
 *   « merci »… sont ignorés) ;
 * - jours / période / activité : dates du journal ;
 * - lignes / poids du code : HTML, CSS, JS, TS, GLSL, hors vendor, dist,
 *   minifiés et lignes de données de plus de 5 000 caractères ;
 * - poids du jeu : taille de l'instance assemblée dans `site/jeux/<id>/`.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const PROJECTS = path.join(ROOT, 'donnees', 'projets.json');
const ASSOCIATIONS = path.join(ROOT, 'sources', 'associations.json');
const OUT = path.join(ROOT, 'donnees', 'metriques.json');

const CODE_EXT = new Set(['.html', '.css', '.js', '.mjs', '.ts', '.tsx', '.jsx', '.glsl', '.vert', '.frag']);
const SKIP_DIRS = new Set([
  '.git', 'journal', 'node_modules', 'docs', 'tests', 'test', '.github',
  '.claude', 'ancien', 'backup', 'backups', 'sauvegardes', 'tools',
  'assets', 'vendor', 'dist', 'licenses', 'image_generé_IA',
]);
const SKIP_FILE = /(\.min\.(js|css)$|^(three|babylon|pixi|phaser|tween|gsap|mqtt)[^/]*\.js$|package-lock\.json$)/i;

const TRIVIAL = new Set([
  'ok', 'oui', 'non', 'go', 'continue', 'next', 'encore', 'merci', 'parfait',
  'super', 'd accord', 'dac', 'c est bon', 'ca marche', 'relance', 'poursuis',
  'vas y', 'fais', 'teste', 'corrige', 'bug', 'aide', 'salut', 'hello',
  'bonjour', 'c est parti', 'on continue', 'tu peux continuer', 'continue stp',
]);

function normalize(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

function isTrivial(prompt) {
  const raw = String(prompt || '').trim();
  if (!raw) return true;
  const text = normalize(raw);
  if (!text) return true;
  if (/^\d+$/.test(text)) return true;
  if (TRIVIAL.has(text)) return true;
  const words = text.split(' ').filter(Boolean);
  if (text.length < 8) return true;
  if (words.length === 1 && text.length < 12) return true;
  if (words.length <= 2 && text.length < 18) return true;
  return false;
}

function dateOf(value, fallback) {
  const text = String(value || '');
  const match = /(\d{4}-\d{2}-\d{2})/.exec(text);
  return match ? match[1] : fallback || null;
}

function readJournal(dir) {
  const prompts = [];
  const dates = [];
  let entries = 0;
  if (!fs.existsSync(dir)) return { prompts, dates, entries };

  for (const name of fs.readdirSync(dir).sort()) {
    const file = path.join(dir, name);
    if (name.endsWith('.json')) {
      let data;
      try { data = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { continue; }
      const prompt = String(data.prompt || '').trim();
      if (!prompt) continue;
      entries++;
      const date = dateOf(data.horodatage, dateOf(name));
      if (date) dates.push(date);
      if (!isTrivial(prompt)) prompts.push({ text: prompt, date });
    } else if (name.endsWith('.md')) {
      const text = fs.readFileSync(file, 'utf8');
      const match = /\*\*Prompt\s*:\*\*\s*([^\n]+)/i.exec(text);
      if (!match) continue;
      const prompt = match[1].trim();
      if (!prompt) continue;
      entries++;
      const date = dateOf(name);
      if (date) dates.push(date);
      if (!isTrivial(prompt)) prompts.push({ text: prompt, date });
    }
  }
  return { prompts, dates, entries };
}

function walk(root, include, exclude, out = []) {
  if (!fs.existsSync(root)) return out;
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    const full = path.join(root, entry.name);
    const rel = path.relative(root, full);
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name) || exclude.has(entry.name) || exclude.has(rel)) continue;
      walk(full, include, exclude, out);
    } else if (entry.isFile() && CODE_EXT.has(path.extname(entry.name).toLowerCase()) && !SKIP_FILE.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

function filesFor(root, config) {
  const include = config?.include || ['.'];
  const exclude = new Set(config?.exclude || []);
  if (include.includes('.')) return walk(root, include, exclude);
  const files = [];
  for (const item of include) {
    const full = path.join(root, item);
    if (!fs.existsSync(full)) continue;
    const stat = fs.statSync(full);
    if (stat.isDirectory()) walk(full, include, exclude, files);
    else if (stat.isFile() && CODE_EXT.has(path.extname(full).toLowerCase()) && !SKIP_FILE.test(path.basename(full))) files.push(full);
  }
  return [...new Set(files)];
}

function measureCode(root, config) {
  let codeLines = 0;
  let codeBytes = 0;
  let codeFiles = 0;
  for (const file of filesFor(root, config)) {
    let text;
    try { text = fs.readFileSync(file, 'utf8'); } catch { continue; }
    let counted = 0;
    for (const line of text.split(/\r?\n/)) {
      if (!line.trim()) continue;
      if (line.length > 5000) continue; // données embarquées (JSON, base64, SVG…)
      counted++;
      codeBytes += Buffer.byteLength(line, 'utf8') + 1;
    }
    if (counted) {
      codeLines += counted;
      codeFiles++;
    }
  }
  return { codeLines, codeBytes, codeFiles };
}

function dirSize(dir) {
  let total = 0;
  if (!fs.existsSync(dir)) return total;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) total += dirSize(full);
    else if (entry.isFile()) total += fs.statSync(full).size;
  }
  return total;
}

function main() {
  const projects = JSON.parse(fs.readFileSync(PROJECTS, 'utf8')).projects || [];
  const associations = JSON.parse(fs.readFileSync(ASSOCIATIONS, 'utf8')).projects || {};
  const output = { version: 1, generatedAt: new Date().toISOString(), promptFloor: 42, projects: {} };

  for (const project of projects) {
    const association = associations[project.id];
    if (!association) {
      console.warn(`! ${project.id} : association absente`);
      continue;
    }
    const sourceRoot = association.source
      ? path.join(ROOT, association.source)
      : path.join(ROOT, 'sources', 'depots', association.depot);
    const journalDir = association.depot
      ? path.join(ROOT, 'sources', 'depots', association.depot, 'journal')
      : path.join(sourceRoot, 'journal');

    const journal = readJournal(journalDir);
    const dates = [...new Set(journal.dates)].sort();
    const activity = new Map();
    for (const item of journal.prompts) {
      if (!item.date) continue;
      activity.set(item.date, (activity.get(item.date) || 0) + 1);
    }
    const code = measureCode(sourceRoot, association.metrics);
    const gameBytes = dirSize(path.join(ROOT, 'site', 'jeux', project.id));

    output.projects[project.id] = {
      prompts: journal.prompts.length,
      journalEntries: journal.entries,
      days: dates.length,
      first: dates[0] || null,
      last: dates[dates.length - 1] || null,
      activity: [...activity.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, count]) => ({ date, count })),
      codeLines: code.codeLines,
      codeBytes: code.codeBytes,
      codeFiles: code.codeFiles,
      gameBytes,
    };
    console.log(
      `${project.id.padEnd(20)} ${String(output.projects[project.id].prompts).padStart(3)} prompts ` +
      `${String(dates.length).padStart(2)} j ${String(code.codeLines).padStart(6)} lignes ` +
      `${(code.codeBytes / 1e3).toFixed(0).padStart(5)} ko`
    );
  }

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(output, null, 2) + '\n', 'utf8');
  console.log(`\n${Object.keys(output.projects).length} projets → ${OUT}`);
}

main();
