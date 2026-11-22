#!/usr/bin/env node
/**
 * Propose des citations de journal à valider par le professeur.
 *
 * Sortie privée : `sources/citations-proposees.json` (ignoré par Git).
 * Ne publie rien : le fichier public `donnees/citations.json` est rempli
 * manuellement après relecture.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const PROJECTS = path.join(ROOT, 'donnees', 'projets.json');
const ASSOCIATIONS = path.join(ROOT, 'sources', 'associations.json');
const OUT = path.join(ROOT, 'sources', 'citations-proposees.json');

const INTEREST = /(mdr|lol|bug|catastroph|abuse|trop|stp|svp|aide|pourquoi|je comprends|erreur|cass|nul|bizarre|galère|galere|au secours|😭|😂|🤣|!|\?)/i;

function normalize(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

function trivial(prompt) {
  const text = normalize(prompt);
  if (!text || text.length < 8) return true;
  return /^(ok|oui|non|go|continue|next|encore|merci|parfait|super|d accord|dac|c est bon|ca marche|relance|poursuis|vas y|fais|teste|corrige|salut|bonjour)$/.test(text);
}

function readPrompts(dir) {
  const items = [];
  if (!fs.existsSync(dir)) return items;
  for (const name of fs.readdirSync(dir).sort()) {
    if (name.endsWith('.json')) {
      try {
        const data = JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'));
        const text = String(data.prompt || '').trim();
        if (text && !trivial(text)) items.push({ text, date: (data.horodatage || '').slice(0, 10) });
      } catch { /* ignore */ }
    } else if (name.endsWith('.md')) {
      const body = fs.readFileSync(path.join(dir, name), 'utf8');
      const match = /\*\*Prompt\s*:\*\*\s*([^\n]+)/i.exec(body);
      if (match && !trivial(match[1])) items.push({ text: match[1].trim(), date: (/(\d{4}-\d{2}-\d{2})/.exec(name) || [])[1] || '' });
    }
  }
  return items;
}

function score(item) {
  const text = item.text;
  let value = 0;
  if (INTEREST.test(text)) value += 10;
  if (text.length >= 25 && text.length <= 180) value += 5;
  if (text.length > 240) value -= 8;
  if (/^(crée|créer|cree|creer|ajoute|corrige|fais|modifie|améliore|ameliore)/i.test(text)) value += 2;
  return value;
}

function main() {
  const projects = JSON.parse(fs.readFileSync(PROJECTS, 'utf8')).projects || [];
  const associations = JSON.parse(fs.readFileSync(ASSOCIATIONS, 'utf8')).projects || {};
  const output = { version: 1, projects: {} };

  for (const project of projects) {
    const association = associations[project.id];
    if (!association?.depot) continue;
    const dir = path.join(ROOT, 'sources', 'depots', association.depot, 'journal');
    const items = readPrompts(dir);
    if (!items.length) continue;

    const seen = new Set();
    const picked = [];
    const add = (item, reason) => {
      const key = normalize(item.text);
      if (!item.text || seen.has(key)) return;
      seen.add(key);
      picked.push({ text: item.text, date: item.date || null, reason });
    };

    add(items[0], 'premier prompt');
    add(items[items.length - 1], 'dernier prompt');
    for (const item of [...items].sort((a, b) => score(b) - score(a))) {
      if (picked.length >= 5) break;
      if (score(item) >= 10) add(item, 'humour / maladresse');
    }
    for (const item of items) {
      if (picked.length >= 5) break;
      if (item.text.length >= 25 && item.text.length <= 160) add(item, 'prompt représentatif');
    }
    output.projects[project.id] = picked.slice(0, 5);
  }

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(output, null, 2) + '\n', 'utf8');
  console.log(`${Object.keys(output.projects).length} projets → ${OUT}`);
}

main();
