#!/usr/bin/env node
/**
 * Vendorise les dépendances externes des jeux :
 * - les polices Google Fonts utilisées par Hidal’Game, Légende 9 et Crimson Keep ;
 * - three.js (modules et addons) utilisé par Hidal’Game, Secteur 6 et Dernière Ligne.
 *
 * À lancer une fois (ou après une mise à jour de version), puis à committer.
 * Les fichiers produits sont dans `vendor/jeux/`, puis copiés dans
 * `site/jeux/_vendor/` par `scripts/assembler-jeux.mjs`.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = process.cwd();
const OUT = path.join(ROOT, 'vendor', 'jeux');
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36';

const FONTS = {
  hidalgame: 'https://fonts.googleapis.com/css2?family=Geist+Mono:wght@400;500&family=Inter:wght@400;500;600;700&display=swap',
  'legende-9': 'https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Inter:wght@400;500;600;700;800&family=Press+Start+2P&display=swap',
  'crimson-keep': 'https://fonts.googleapis.com/css2?family=Pixelify+Sans:wght@400..700&family=Press+Start+2P&family=VT323&display=swap',
};

const THREE = [
  ['https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js', 'three/0.160.0/three.module.js'],
  ['https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/controls/OrbitControls.js', 'three/0.160.0/addons/controls/OrbitControls.js'],
  ['https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/controls/MapControls.js', 'three/0.160.0/addons/controls/MapControls.js'],
  ['https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/utils/BufferGeometryUtils.js', 'three/0.160.0/addons/utils/BufferGeometryUtils.js'],
  ['https://cdn.jsdelivr.net/npm/three@0.186.1/build/three.module.js', 'three/0.186.1/three.module.js'],
  ['https://cdn.jsdelivr.net/npm/three@0.186.1/build/three.core.js', 'three/0.186.1/three.core.js'],
  ['https://unpkg.com/three@0.149.0/build/three.min.js', 'three/0.149.0/three.min.js'],
];

async function download(url) {
  const response = await fetch(url, { headers: { 'user-agent': UA } });
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return Buffer.from(await response.arrayBuffer());
}

function cleanName(value) {
  return value.replace(/[^a-z0-9._-]+/gi, '-').replace(/^-+|-+$/g, '').toLowerCase();
}

async function vendorFonts() {
  const dir = path.join(OUT, 'fonts');
  const files = path.join(dir, 'files');
  fs.mkdirSync(files, { recursive: true });

  for (const [id, url] of Object.entries(FONTS)) {
    const css = await download(url).then((b) => b.toString('utf8'));
    const blocks = [...css.matchAll(/\/\*\s*latin\s*\*\/\s*@font-face\s*\{([^}]*)\}/g)]
      .map((match) => match[1]);
    if (!blocks.length) throw new Error(`Aucun bloc latin pour ${id}`);

    const rules = [];
    for (const block of blocks) {
      const family = /font-family:\s*'([^']+)'/.exec(block)?.[1];
      const weight = /font-weight:\s*([^;]+);/.exec(block)?.[1]?.trim();
      const source = /src:\s*url\((https:\/\/[^)]+)\)\s*format\('woff2'\)/.exec(block)?.[1];
      if (!family || !source) continue;
      const bytes = await download(source);
      const hash = crypto.createHash('sha1').update(bytes).digest('hex').slice(0, 10);
      const name = `${cleanName(family)}-${cleanName(weight || '400')}-${hash}.woff2`;
      fs.writeFileSync(path.join(files, name), bytes);
      rules.push(
        `@font-face {\n  font-family: '${family}';\n  font-style: normal;\n  font-weight: ${weight || '400'};\n  font-display: swap;\n  src: url('files/${name}') format('woff2');\n}`
      );
    }
    fs.writeFileSync(
      path.join(dir, `${id}.css`),
      `/* Polices auto-hébergées — sous-ensemble latin — licence SIL OFL */\n${rules.join('\n\n')}\n`,
      'utf8'
    );
    console.log(`${id}.css : ${rules.length} police(s)`);
  }
}

async function vendorAccentFont() {
  // Police d'appoint utilisée par Crimson Keep pour les accents (TTF).
  const dir = path.join(OUT, 'fonts', 'files');
  fs.mkdirSync(dir, { recursive: true });
  const url = 'https://fonts.gstatic.com/s/pixelifysans/v3/CHy2V-3HFUT7aC4iv1TxGDR9DHEserHN25py2TTp0H1Y.ttf';
  fs.writeFileSync(path.join(dir, 'pixelify-sans-accent-match.ttf'), await download(url));
  console.log('pixelify-sans-accent-match.ttf');
}

async function vendorThree() {
  for (const [url, rel] of THREE) {
    const dest = path.join(OUT, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, await download(url));
    console.log(rel);
  }
  fs.writeFileSync(
    path.join(OUT, 'three', 'LICENCE.txt'),
    `three.js — MIT License — https://threejs.org/\nCopyright © 2010-2026 three.js authors\n`,
    'utf8'
  );
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  await vendorFonts();
  await vendorAccentFont();
  await vendorThree();
  console.log(`\nDépendances vendorisées dans ${OUT}`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
