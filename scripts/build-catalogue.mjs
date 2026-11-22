#!/usr/bin/env node
/**
 * Génère `site/catalogue.json` pour la galerie.
 *
 * - Par défaut : lit l'export public de projets.nsi.xyz (source de vérité).
 * - `--demo`  : utilise le prototype local `github/data/jeux.json` pour tester
 *               la mise en page sans publier les projets. NE PAS DÉPLOYER ce mode.
 *
 * Les liens des jeux sont réécrits vers les instances locales `/jeux/<id>/`
 * quand elles existent, pour éviter les liens cassés.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SITE = path.join(ROOT, 'site');
const OUT = path.join(SITE, 'catalogue.json');
const API = 'https://projets.nsi.xyz/api/public/projects?target=jeux';
const DEMO = process.argv.includes('--demo');
const PROTOTYPE = path.join(ROOT, 'github', 'data', 'jeux.json');

function normalize(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/gi, ' ')
    .trim()
    .toLowerCase();
}

function localPath(id) {
  return path.join(SITE, 'jeux', id, 'index.html');
}

// Certains aperçus ont un nom de fichier différent (version longue, refonte…).
const PREVIEW_OVERRIDES = {
  'le-dedale': 'le-dedale-42s-v3',
  'nectar-rush': 'nectar-rush-21s',
  'clairieres-perdues': 'clairieres-perdues-21s',
  'wildlife-attack': 'wildlife-attack-21s',
  'tout-sauf': 'tout-sauf-21s-v2',
  'speed-run': 'speed-run-21s',
  'dernier-rempart': 'dernier-rempart-21s',
  'aetherclash': 'aetherclash-21s',
  'hidalgame': 'hidalgame-42s',
  'forteresse': 'forteresse-42s',
  'pax-francia': 'pax-francia-42s',
  'secteur-6': 'secteur6-42s',
  'time-breaker': 'time-breaker-42s',
  'crimson-keep': 'crimson-keep-42s',
  'eclats-aurore': 'eclats-aurore-42s',
  'arene-tactique': 'arene-tactique-42s',
  'derniere-ligne': 'derniere-ligne-42s',
  'chasse-diamants': 'chasse-diamants-42s',
  'legende-9': 'legende9-42s',
  'world-war-like-1': 'worldwarlike1-42s',
  'arene-neon': 'arene-neon-42s',
  'ligue-042': 'ligue042-42s',
  'da-nang-65': 'danang65-42s',
};

function versioned(rel) {
  const file = path.join(SITE, rel);
  const stat = fs.statSync(file);
  return `${rel}?v=${Math.floor(stat.mtimeMs).toString(36)}`;
}

function previewPath(id) {
  const fileId = PREVIEW_OVERRIDES[id] || id;
  const mp4 = path.join(SITE, 'media', 'apercus', `${fileId}.mp4`);
  const jpg = path.join(SITE, 'media', 'apercus', `${fileId}.jpg`);
  return {
    preview: fs.existsSync(mp4) ? versioned(`media/apercus/${fileId}.mp4`) : null,
    poster: fs.existsSync(jpg) ? versioned(`media/apercus/${fileId}.jpg`) : null,
  };
}

function stripPrivate(project) {
  const {
    depot, declarationId, editionId, target, ...publicFields
  } = project;
  return publicFields;
}

function fromDemo() {
  if (!fs.existsSync(PROTOTYPE)) throw new Error(`Prototype introuvable : ${PROTOTYPE}`);
  const jeux = JSON.parse(fs.readFileSync(PROTOTYPE, 'utf8')).jeux || [];
  return jeux.map((jeu, index) => {
    const local = fs.existsSync(localPath(jeu.id));
    const preview = previewPath(jeu.id);
    return stripPrivate({
      ...jeu,
      url: local ? `/jeux/${jeu.id}/` : jeu.url,
      local,
      preview: preview.preview,
      poster: preview.poster,
      son: Boolean(jeu.son),
      order: index,
      type: jeu.type || 'jeu',
      authors: Array.isArray(jeu.authors) ? jeu.authors : [],
      classCode: jeu.classCode || '',
      year: jeu.year || '',
      publishedAt: null,
    });
  });
}

async function fromApi() {
  const response = await fetch(API, { headers: { accept: 'application/json' } });
  if (!response.ok) throw new Error(`API ${response.status}`);
  const payload = await response.json();
  const projects = Array.isArray(payload.projects) ? payload.projects : [];

  // Correspondance titre API -> identifiant local du prototype.
  const prototype = fs.existsSync(PROTOTYPE)
    ? JSON.parse(fs.readFileSync(PROTOTYPE, 'utf8')).jeux || []
    : [];
  const byTitle = new Map(prototype.map((jeu) => [normalize(jeu.title), jeu]));

  return projects.map((project) => {
    const match = byTitle.get(normalize(project.title));
    const id = match?.id || String(project.slug || project.id || '').replace(/[^a-z0-9-]/gi, '-').toLowerCase();
    const local = fs.existsSync(localPath(id));
    const preview = previewPath(id);
    return stripPrivate({
      ...project,
      id,
      url: local ? `/jeux/${id}/` : project.url,
      local,
      preview: preview.preview,
      poster: preview.poster,
      son: Boolean(match?.son),
      order: Number(project.order) || 0,
      type: project.type || 'jeu',
      authors: Array.isArray(project.authors) ? project.authors : [],
      classCode: project.classCode || '',
      year: project.year || '',
      publishedAt: project.publishedAt || null,
    });
  });
}

async function main() {
  const projects = DEMO ? fromDemo() : await fromApi();
  const catalogue = {
    version: 1,
    target: 'jeux',
    mode: DEMO ? 'demo' : 'production',
    generatedAt: new Date().toISOString(),
    count: projects.length,
    projects,
  };
  fs.mkdirSync(SITE, { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(catalogue, null, 2) + '\n', 'utf8');

  const leaked = projects.some((project) => 'depot' in project || 'declarationId' in project);
  console.log(
    `${projects.length} projet(s) → ${OUT} (${catalogue.mode})` +
    (leaked ? ' — ATTENTION : champ privé détecté' : '')
  );
  if (DEMO) console.log('Mode démo : ne pas déployer cette version.');
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
