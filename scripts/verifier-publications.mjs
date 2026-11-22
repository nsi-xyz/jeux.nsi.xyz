#!/usr/bin/env node
/**
 * Vérifie que les 23 projets locaux sont bien publiés sur projets.nsi.xyz.
 * Sortie 1 s'il manque des publications.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const API = 'https://projets.nsi.xyz/api/public/projects?target=jeux';
const LOCAL = path.join(ROOT, 'donnees', 'projets.json');

function normalize(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

async function main() {
  const local = JSON.parse(fs.readFileSync(LOCAL, 'utf8')).projects || [];
  const response = await fetch(API, { headers: { accept: 'application/json' } });
  if (!response.ok) throw new Error(`API ${response.status}`);
  const payload = await response.json();
  const published = Array.isArray(payload.projects) ? payload.projects : [];
  const slugs = new Set(published.map((project) => project.slug));
  const titles = new Set(published.map((project) => normalize(project.title)));

  const missing = local.filter((project) =>
    !slugs.has(project.platformSlug) && !titles.has(normalize(project.platformTitle)) && !titles.has(normalize(project.title))
  );

  console.log(`${published.length}/${local.length} projet(s) publié(s).`);
  if (missing.length) {
    console.log('\nManquants :');
    for (const project of missing) console.log(` - ${project.id} (${project.platformTitle})`);
    process.exitCode = 1;
  } else {
    console.log('Tous les projets locaux sont publiés.');
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
