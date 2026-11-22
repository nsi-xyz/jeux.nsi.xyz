#!/usr/bin/env node
/**
 * Assemble une instance locale de chaque jeu dans `site/jeux/<id>/`.
 *
 * Sources : `sources/depots/projet-XXXX-XXXX-XXXX` (dépôts privés clonés,
 * ignorés par Git) et `sources/aetherclash/` pour le jeu complet mono-fichier.
 * Sortie  : `site/jeux/<id>/` (généré, ignoré par Git, sauvegardé).
 *
 * Le script :
 * - copie les fichiers utiles (sans journal, docs, tests, node_modules…) ;
 * - remplace les CDN (Google Fonts, three.js) par les copies locales de
 *   `site/jeux/_vendor/` ;
 * - injecte un préfixe de stockage par jeu pour éviter que les sauvegardes
 *   des 23 jeux ne se mélangent sous la même origine `jeux.nsi.xyz` ;
 * - vérifie qu'il ne reste pas de dépendance CDN dans le HTML.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const PROJECTS = path.join(ROOT, 'donnees', 'projets.json');
const ASSOCIATIONS = path.join(ROOT, 'sources', 'associations.json');
const OUT = path.join(ROOT, 'site', 'jeux');
const VENDOR = path.join(OUT, '_vendor');
const VENDOR_SRC = path.join(ROOT, 'vendor', 'jeux');

const SKIP_DIRS = new Set([
  '.git', 'journal', 'node_modules', 'docs', 'tests', 'test', '.github',
  '.claude', 'ancien', 'backup', 'backups', 'sauvegardes', 'tools',
  'image_generé_IA',
]);
const SKIP_FILES = new Set([
  'AGENTS.md', 'README.md', 'workflow.md', 'projet.json', 'package.json',
  'package-lock.json', '.gitignore', '.env', '.env.example', 'Jouer.cmd',
  'lancer.cmd', 'lancer.bat', 'serve.ps1', 'DEPLOIEMENT.md', 'DEPLOY.md',
  'netlify.toml', 'wrangler.toml', 'wrangler.jsonc', 'vercel.json',
]);
const SKIP_EXT = new Set(['.md', '.cmd', '.bat', '.ps1', '.sh']);

function shouldSkip(name, exclude = []) {
  if (exclude.includes(name)) return true;
  return SKIP_FILES.has(name) || SKIP_EXT.has(path.extname(name).toLowerCase());
}

function copyTree(src, dest, exclude = []) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name) || exclude.includes(entry.name)) continue;
      copyTree(path.join(src, entry.name), path.join(dest, entry.name), exclude);
    } else if (entry.isFile() && !shouldSkip(entry.name, exclude)) {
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

function htmlFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) htmlFiles(full, out);
    else if (entry.isFile() && entry.name.endsWith('.html')) out.push(full);
  }
  return out;
}

/** Les builds Vite produits sans `base: './'` référencent /assets/… : on les rend relatifs. */
function fixAbsolutePaths(dir) {
  for (const file of htmlFiles(dir)) {
    const before = fs.readFileSync(file, 'utf8');
    const after = before
      .replace(/(\s(?:src|href)=")\/(?!\/)/g, '$1./')
      .replace(/(\s(?:src|href)=')\/(?!\/)/g, "$1./");
    if (after !== before) fs.writeFileSync(file, after);
  }
}

/**
 * Remplace les dépendances externes par les copies locales.
 * Les fichiers `_vendor` sont produits par `scripts/vendoriser-jeux.mjs`.
 */
function vendoriserFile(index, id) {
  let html = fs.readFileSync(index, 'utf8');
  const before = html;

  // Polices Google Fonts : preconnect + feuille distante → feuille locale.
  html = html
    .replace(/<link[^>]+rel=["']preconnect["'][^>]+fonts\.(?:googleapis|gstatic)\.com[^>]*>\s*/gi, '')
    .replace(/<link[^>]+href=["']https:\/\/fonts\.googleapis\.com\/[^"']+["'][^>]*>\s*/gi,
      `<link rel="stylesheet" href="../_vendor/fonts/${id}.css">\n  `);

  // three.js via importmap (Hidal’Game 0.160, Secteur 6 0.186).
  html = html
    .replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/three@([^/]+)\/build\/three\.module\.js/g,
      '../_vendor/three/$1/three.module.js')
    .replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/three@([^/]+)\/examples\/jsm\//g,
      '../_vendor/three/$1/addons/');

  // three.js global (Dernière Ligne 0.149).
  html = html.replace(/https:\/\/unpkg\.com\/three@([^/]+)\/build\/three\.min\.js/g,
    '../_vendor/three/$1/three.min.js');

  if (html !== before) fs.writeFileSync(index, html, 'utf8');

  const restant = html.match(/https:\/\/(?:fonts\.googleapis|fonts\.gstatic|cdn\.jsdelivr\.net\/npm\/three|unpkg\.com\/three)[^"'\s)]+/g);
  if (restant) console.warn(`  ! ${id} : dépendance externe restante ${restant.join(', ')}`);
}

function vendoriser(dir, id) {
  for (const file of htmlFiles(dir)) vendoriserFile(file, id);
}

/** Remplace les polices externes restantes dans les feuilles de style. */
function vendoriserCss(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      vendoriserCss(p);
    } else if (entry.isFile() && entry.name.endsWith('.css')) {
      const before = fs.readFileSync(p, 'utf8');
      const after = before.replace(
        /https:\/\/fonts\.gstatic\.com\/s\/pixelifysans\/v3\/[^"')]+/g,
        '/jeux/_vendor/fonts/files/pixelify-sans-accent-match.ttf'
      );
      if (after !== before) fs.writeFileSync(p, after, 'utf8');
    }
  }
}

/** Isole localStorage/sessionStorage par jeu, sans toucher aux dépôts élèves. */
function injecterStockageFichier(file, id) {
  let html = fs.readFileSync(file, 'utf8');
  if (html.includes('data-jeux-stockage')) return;
  const prefix = `jeux.${id}.`;
  const shim = `<script data-jeux-stockage="${prefix}">
(() => {
  const p = ${JSON.stringify(prefix)};
  const proto = Storage.prototype;
  const get = proto.getItem, set = proto.setItem, remove = proto.removeItem;
  proto.getItem = function (k) { return get.call(this, p + k); };
  proto.setItem = function (k, v) { return set.call(this, p + k, v); };
  proto.removeItem = function (k) { return remove.call(this, p + k); };
})();
</script>`;
  if (/<head[^>]*>/i.test(html)) {
    html = html.replace(/<head([^>]*)>/i, `<head$1>\n${shim}`);
  } else {
    html = `${shim}\n${html}`;
  }
  fs.writeFileSync(file, html, 'utf8');
}

function injecterStockage(dir, id) {
  for (const file of htmlFiles(dir)) injecterStockageFichier(file, id);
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
  if (!fs.existsSync(PROJECTS)) {
    console.error(`Données introuvables : ${PROJECTS}`);
    process.exit(1);
  }
  if (!fs.existsSync(ASSOCIATIONS)) {
    console.error(`Associations introuvables : ${ASSOCIATIONS}`);
    process.exit(1);
  }
  const projects = JSON.parse(fs.readFileSync(PROJECTS, 'utf8')).projects || [];
  const associations = JSON.parse(fs.readFileSync(ASSOCIATIONS, 'utf8')).projects || {};
  fs.mkdirSync(OUT, { recursive: true });

  if (fs.existsSync(VENDOR_SRC)) {
    fs.rmSync(VENDOR, { recursive: true, force: true });
    fs.cpSync(VENDOR_SRC, VENDOR, { recursive: true });
  }

  let total = 0;
  let count = 0;
  const errors = [];

  for (const project of projects) {
    const association = associations[project.id];
    if (!association) {
      errors.push(`${project.id} : association absente (sources/associations.json)`);
      continue;
    }

    const dest = path.join(OUT, project.id);
    fs.rmSync(dest, { recursive: true, force: true });

    if (association.source) {
      const source = path.join(ROOT, association.source);
      if (!fs.existsSync(path.join(source, 'index.html'))) {
        errors.push(`${project.id} : index.html absent dans ${association.source}`);
        continue;
      }
      fs.cpSync(source, dest, { recursive: true });
    } else {
      const repo = path.join(ROOT, 'sources', 'depots', association.depot);
      if (!fs.existsSync(repo)) {
        errors.push(`${project.id} : dépôt absent (${association.depot})`);
        continue;
      }
      const source = pickSource(repo);
      if (!source) {
        errors.push(`${project.id} : aucun index.html (racine, public/ ou dist/)`);
        continue;
      }
      if (source.clean) copyTree(source.dir, dest, association.exclude || []);
      else fs.cpSync(source.dir, dest, { recursive: true });
    }

    fixAbsolutePaths(dest);
    vendoriser(dest, project.id);
    vendoriserCss(dest);
    injecterStockage(dest, project.id);

    // Logo PNG attendu par Ligue 042 : le SVG du dépôt ne suffit pas à sa
    // détection automatique (elle teste d'abord logo.png).
    if (project.id === 'ligue-042') {
      const logo = path.join(VENDOR_SRC, 'logos', 'ligue-042.png');
      if (fs.existsSync(logo)) {
        fs.mkdirSync(path.join(dest, 'assets'), { recursive: true });
        fs.copyFileSync(logo, path.join(dest, 'assets', 'logo.png'));
      }
    }

    if (!fs.existsSync(path.join(dest, 'index.html'))) {
      errors.push(`${project.id} : index.html manquant après copie`);
      continue;
    }
    const size = dirSize(dest);
    total += size.total;
    count++;
    console.log(
      `${project.id.padEnd(20)} ${(association.source ? 'source' : 'depot').padEnd(7)} ` +
      `${(size.total / 1e6).toFixed(1).padStart(6)} Mo ${String(size.files).padStart(4)} fichiers`
    );
  }

  console.log(`\n${count}/${projects.length} jeux assemblés, ${(total / 1e6).toFixed(1)} Mo au total.`);
  if (!fs.existsSync(path.join(VENDOR, 'three', 'LICENCE.txt'))) {
    console.log('Attention : dépendances vendorisées absentes. Lance `node scripts/vendoriser-jeux.mjs`.');
  }
  if (errors.length) {
    console.log('\nErreurs :');
    for (const error of errors) console.log(' - ' + error);
    process.exitCode = 1;
  }
}

main();
