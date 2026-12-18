#!/usr/bin/env node
/**
 * Garde-fou avant déploiement : refuse un catalogue local, vide ou suspect.
 */
import fs from 'node:fs';
import path from 'node:path';

const file = path.join(process.cwd(), 'site', 'catalogue.json');
if (!fs.existsSync(file)) {
  console.error('site/catalogue.json absent : lance `npm run build`.');
  process.exit(1);
}
const data = JSON.parse(fs.readFileSync(file, 'utf8'));
const errors = [];

if (data.mode !== 'production') errors.push(`mode ${data.mode} (attendu : production)`);
if (data.source !== 'projets.nsi.xyz') errors.push(`source ${data.source} (attendu : projets.nsi.xyz)`);
if (!Array.isArray(data.projects) || data.projects.length === 0) errors.push('catalogue vide');
if (!data.projects?.some((project) => project.section === 'eleves')) errors.push('aucun projet élève dans le catalogue');
for (const project of data.projects || []) {
  for (const key of ['depot', 'declarationId', 'lastName', 'login', 'email', 'accessCode', 'secret', 'token']) {
    if (key in project) errors.push(`${project.id} expose ${key}`);
  }
  if (project.section === 'eleves') {
    if (!project.local) errors.push(`${project.id} n'a pas d'instance locale`);
  } else {
    if (!/^https:\/\//i.test(String(project.url || ''))) errors.push(`${project.id} n'a pas d'URL HTTPS`);
    if (!project.poster) errors.push(`${project.id} n'a pas de capture`);
  }
}
if (errors.length) {
  console.error('Déploiement refusé :');
  for (const error of errors) console.error(` - ${error}`);
  process.exit(1);
}
const eleves = data.projects.filter((project) => project.section === 'eleves').length;
const extra = data.projects.length - eleves;
console.log(`Catalogue prêt : ${data.projects.length} projet(s) (${eleves} élèves, ${extra} prof/portés), source ${data.source}.`);
