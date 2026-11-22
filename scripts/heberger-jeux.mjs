#!/usr/bin/env node
/**
 * Assemble une instance locale de chaque jeu dans `site/jeux/<id>/`.
 *
 * Sources : `depots/projet-XXXX-XXXX-XXXX` (dépôts privés clonés, ignorés par Git).
 * Sortie  : `site/jeux/<id>/` (généré, ignoré par Git).
 *
 * Les jeux à build (Forteresse, La Chasse aux diamants, Les Éclats d'Aurore)
 * doivent avoir leur dossier `dist/` prêt. Voir README/AGENTS.md.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DATA = path.join(ROOT, 'github', 'data', 'jeux.json');
const DEPOTS = path.join(ROOT, 'depots');
const OUT = path.join(ROOT, 'site', 'jeux');

const SKIP_DIRS = new Set([
  '.git', 'journal', 'node_modules', 'docs', 'tests', 'test', '.github',
  '.claude', 'ancien', 'backup', 'backups', 'sauvegardes', 'tools',
]);
const SKIP_FILES = new Set([
  'AGENTS.md', 'README.md', 'workflow.md', 'projet.json', 'package.json',
  'package-lock.json', '.gitignore', '.env', '.env.example', 'Jouer.cmd',
  'lancer.cmd', 'lancer.bat', 'serve.ps1', 'DEPLOIEMENT.md', 'DEPLOY.md',
]);
const SKIP_EXT = new Set(['.md', '.cmd', '.bat', '.ps1', '.sh']);

function shouldSkip(name) {
  return SKIP_FILES.has(name) || SKIP_EXT.has(path.extname(name).toLowerCase());
}

function copyTree(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      copyTree(path.join(src, entry.name), path.join(dest, entry.name));
    } else if (entry.isFile() && !shouldSkip(entry.name)) {
      fs.copyFileSync(path.join(src, entry.name), path.join(dest, entry.name));
    }
  }
}

function pickSource(repo) {
  const dist = path.join(repo, 'dist');
  if (fs.existsSync(path.join(dist, 'index.html'))) return { dir: dist, kind: 'dist', clean: false };
  const pub = path.join(repo, 'public');
  if (fs.existsSync(path.join(pub, 'index.html'))) return { dir: pub, kind: 'public', clean: false };
  if (fs.existsSync(path.join(repo, 'index.html'))) return { dir: repo, kind: 'racine', clean: true };
  return null;
}

/** Les builds Vite produits sans `base: './'` référencent /assets/… : on les rend relatifs. */
function fixAbsolutePaths(dir) {
  const index = path.join(dir, 'index.html');
  if (!fs.existsSync(index)) return;
  const before = fs.readFileSync(index, 'utf8');
  const after = before
    .replace(/(\s(?:src|href)=")\/(?!\/)/g, '$1./')
    .replace(/(\s(?:src|href)=')\/(?!\/)/g, "$1./");
  if (after !== before) fs.writeFileSync(index, after);
}

function dirSize(dir) {
  let total = 0;
  let files = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const sub = dirSize(p);
      total += sub.total;
      files += sub.files;
    } else if (entry.isFile()) {
      total += fs.statSync(p).size;
      files++;
    }
  }
  return { total, files };
}

function main() {
  if (!fs.existsSync(DATA)) {
    console.error(`Données introuvables : ${DATA}`);
    process.exit(1);
  }
  const games = JSON.parse(fs.readFileSync(DATA, 'utf8')).jeux;
  fs.mkdirSync(OUT, { recursive: true });

  let total = 0;
  let count = 0;
  const errors = [];

  for (const game of games) {
    const repo = path.join(DEPOTS, game.depot);
    if (!fs.existsSync(repo)) {
      errors.push(`${game.id} : dépôt absent (${game.depot})`);
      continue;
    }
    const source = pickSource(repo);
    if (!source) {
      errors.push(`${game.id} : aucun index.html (racine, public/ ou dist/)`);
      continue;
    }
    const dest = path.join(OUT, game.id);
    fs.rmSync(dest, { recursive: true, force: true });
    if (source.clean) copyTree(source.dir, dest);
    else fs.cpSync(source.dir, dest, { recursive: true });

    // Aetherclash n'a que la page de maquette dans son dépôt ; la version
    // complète (CSS inline, polices) est conservée dans data/aetherclash.html.
    const maquette = path.join(ROOT, 'data', 'aetherclash.html');
    if (game.id === 'aetherclash' && fs.existsSync(maquette)) {
      fs.copyFileSync(maquette, path.join(dest, 'index.html'));
    }

    fixAbsolutePaths(dest);

    if (!fs.existsSync(path.join(dest, 'index.html'))) {
      errors.push(`${game.id} : index.html manquant après copie`);
      continue;
    }
    const size = dirSize(dest);
    total += size.total;
    count++;
    console.log(
      `${game.id.padEnd(20)} ${source.kind.padEnd(7)} ${(size.total / 1e6).toFixed(1).padStart(6)} Mo ` +
      `${String(size.files).padStart(4)} fichiers`
    );
  }

  console.log(`\n${count}/${games.length} jeux assemblés, ${(total / 1e6).toFixed(1)} Mo au total.`);
  if (errors.length) {
    console.log('\nErreurs :');
    for (const error of errors) console.log(' - ' + error);
    process.exitCode = 1;
  }
}

main();
