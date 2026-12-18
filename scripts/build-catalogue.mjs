#!/usr/bin/env node
/**
 * Génère `site/catalogue.json`.
 *
 * Source de vérité : l'export public de projets.nsi.xyz.
 * - `--local` : utilise la copie locale `donnees/projets.json` pour prévisualiser
 *   la galerie avant publication. Ne pas déployer ce mode.
 * - `--allow-empty` : accepte un export vide (utile pour un déploiement de secours).
 *
 * La galerie enrichit chaque projet publié avec :
 * - son identifiant local et son instance hébergée sous `/jeux/<id>/` ;
 * - son aperçu vidéo et son affiche ;
 * - ses métriques agrégées (`donnees/metriques.json`) ;
 * - ses citations relues (`donnees/citations.json`).
 *
 * Aucun champ privé (dépôt, declarationId, nom complet, login…) n'est recopié.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SITE = path.join(ROOT, 'site');
const OUT = path.join(SITE, 'catalogue.json');
const LOCAL = path.join(ROOT, 'donnees', 'projets.json');
const METRICS = path.join(ROOT, 'donnees', 'metriques.json');
const CITATIONS = path.join(ROOT, 'donnees', 'citations.json');
const EXTRA = path.join(ROOT, 'donnees', 'jeux-enseignant.json');
const API = 'https://projets.nsi.xyz/api/public/projects?target=jeux';

const args = new Set(process.argv.slice(2));
const LOCAL_MODE = args.has('--local');
const ALLOW_EMPTY = args.has('--allow-empty');
const API_FILE = [...args].find((arg) => arg.startsWith('--api-file='))?.slice('--api-file='.length);

function readJson(file, fallback) {
  if (!fs.existsSync(file)) return fallback;
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function capitalize(value) {
  const text = String(value || '').trim();
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
}

function normalize(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/gi, ' ')
    .trim()
    .toLowerCase();
}

function localIndex(id) {
  return path.join(SITE, 'jeux', id, 'index.html');
}

function versioned(rel) {
  if (!rel) return null;
  const file = path.join(SITE, rel);
  if (!fs.existsSync(file)) return null;
  return `${rel}?v=${Math.floor(fs.statSync(file).mtimeMs).toString(36)}`;
}

const localData = readJson(LOCAL, { promptFloor: 42, projects: [] });
const metricsData = readJson(METRICS, { projects: {} });
const citationsData = readJson(CITATIONS, { projects: {} });
const localProjects = Array.isArray(localData.projects) ? localData.projects : [];
const promptFloor = Number(localData.promptFloor) || 42;

const bySlug = new Map();
const byTitle = new Map();
for (const project of localProjects) {
  if (project.platformSlug) bySlug.set(project.platformSlug, project);
  for (const title of [project.platformTitle, project.title]) {
    const key = normalize(title);
    if (key && !byTitle.has(key)) byTitle.set(key, project);
  }
}

function findLocal(apiProject) {
  return bySlug.get(apiProject.slug)
    || byTitle.get(normalize(apiProject.title))
    || byTitle.get(normalize(apiProject.slug));
}

function enrich(project, local) {
  const id = project.gameId || local?.id || String(project.slug || project.id || '')
    .replace(/[^a-z0-9-]/gi, '-')
    .toLowerCase();
  const hasLocal = fs.existsSync(localIndex(id));
  const metrics = project.metrics || metricsData.projects?.[id] || null;
  const sourceCitations = Array.isArray(project.citations) && project.citations.length
    ? project.citations
    : (citationsData.projects?.[id] || []);
  const citations = sourceCitations
    .map((quote) => (typeof quote === 'string' ? { text: quote, date: null } : quote))
    .filter((quote) => quote && typeof quote.text === 'string' && quote.text.trim());

  // Tant que la fiche plateforme garde le titre de déclaration, on affiche le
  // titre corrigé du manifeste. Dès que le professeur modifie le titre dans
  // projets.nsi.xyz, le titre de la plateforme reprend la main.
  const apiTitle = project.title || local?.title || 'Projet sans titre';
  const declarationTitle = local?.platformTitle;
  const keepDeclarationTitle = Boolean(declarationTitle)
    && normalize(apiTitle) === normalize(declarationTitle);
  const title = keepDeclarationTitle && local?.title ? local.title : apiTitle;
  if (keepDeclarationTitle && local?.title && local.title !== apiTitle) {
    console.log(`Titre corrigé : ${apiTitle} → ${local.title}`);
  }

  // Même logique pour le pitch générique des projets importés.
  const rawDescription = project.description || '';
  const genericDescription = !rawDescription.trim()
    || /^Projet importé depuis login et GitHub\.?$/i.test(rawDescription.trim());
  const description = genericDescription
    ? (local?.description || rawDescription)
    : rawDescription;

  return {
    id,
    platformSlug: project.slug || local?.platformSlug || null,
    title,
    description,
    authors: (Array.isArray(project.authors) && project.authors.length
      ? project.authors
      : (local?.authors || [])).map(capitalize),
    classCode: project.classCode || local?.classCode || '',
    year: project.year || local?.year || '',
    type: project.type || local?.type || 'jeu',
    section: 'eleves',
    url: hasLocal ? `/jeux/${id}/` : (project.hostedUrl || project.url || null),
    local: hasLocal,
    preview: project.previewUrl || versioned(local?.preview),
    poster: project.posterUrl || versioned(local?.poster),
    son: Boolean(local?.son),
    multijoueur: Boolean(project.multijoueur || local?.multijoueur),
    order: Number(project.order) || local?.order || 0,
    publishedAt: project.publishedAt || null,
    metrics,
    citations: citations.map((quote) => ({
      text: String(quote.text).trim(),
      date: quote.date || null,
    })),
  };
}

/**
 * Jeux du prof, classiques portés et projets invités.
 * Ils sont publiés par ce dépôt (donnees/jeux-enseignant.json), sans passer par
 * l'API des projets élèves. Aucun code d'accès multijoueur n'est recopié.
 */
function enrichExtra(project) {
  const id = String(project.id || '').replace(/[^a-z0-9-]/gi, '-').toLowerCase();
  if (!id) throw new Error('Entrée de donnees/jeux-enseignant.json sans identifiant');
  if (!/^https:\/\//i.test(String(project.url || ''))) {
    throw new Error(`URL invalide pour ${id} : une URL HTTPS est attendue`);
  }
  const poster = versioned(project.poster);
  return {
    id,
    section: project.section === 'portes' ? 'portes' : 'enseignant',
    title: project.title || 'Jeu sans titre',
    description: project.description || '',
    authors: (Array.isArray(project.authors) ? project.authors : []).map(capitalize),
    classCode: project.classCode || '',
    year: project.year || '',
    type: project.type || 'jeu',
    url: project.url,
    local: false,
    preview: project.preview ? versioned(project.preview) : null,
    poster: poster || null,
    son: Boolean(project.son),
    multijoueur: Boolean(project.multijoueur),
    order: Number(project.order) || 0,
    publishedAt: null,
    metrics: project.metrics || null,
    citations: [],
  };
}

function loadExtraProjects() {
  const extraData = readJson(EXTRA, { projects: [] });
  const list = Array.isArray(extraData.projects) ? extraData.projects : [];
  return list.map(enrichExtra);
}

function assertNoPrivate(projects) {
  const forbidden = [
    'depot', 'declarationId', 'editionId', 'lastName', 'login', 'email',
    'accessCode', 'access_code', 'codeAcces', 'code_acces', 'motDePasse',
    'password', 'secret', 'token',
  ];
  const leaked = projects.flatMap((project) => forbidden.filter((key) => key in project).map((key) => `${project.id}.${key}`));
  if (leaked.length) throw new Error(`Champ privé dans le catalogue : ${leaked.join(', ')}`);
}

async function fromApi() {
  let payload;
  if (API_FILE) {
    payload = JSON.parse(fs.readFileSync(path.resolve(ROOT, API_FILE), 'utf8'));
  } else {
    const response = await fetch(API, { headers: { accept: 'application/json' } });
    if (!response.ok) throw new Error(`API ${response.status}`);
    payload = await response.json();
  }
  const apiProjects = Array.isArray(payload.projects) ? payload.projects : [];
  if (!apiProjects.length && !ALLOW_EMPTY) {
    throw new Error(
      'Aucun projet publié sur projets.nsi.xyz. Publie les fiches depuis /enseignant/galerie/jeux, ' +
      'ou utilise `node scripts/build-catalogue.mjs --local` pour prévisualiser.'
    );
  }

  const matched = new Set();
  const projects = apiProjects.map((project) => {
    const local = findLocal(project);
    if (local) matched.add(local.id);
    return enrich(project, local);
  });

  const missing = apiProjects.filter((project) => !findLocal(project));
  if (missing.length) {
    console.log('Projets publiés sans correspondance locale :');
    for (const project of missing) console.log(` - ${project.slug} (${project.title})`);
  }
  const unpublished = localProjects.filter((project) => !matched.has(project.id));
  if (unpublished.length) {
    console.log(`Projets locaux non publiés (${unpublished.length}) : ${unpublished.map((project) => project.id).join(', ')}`);
  }
  return { projects: [...projects, ...loadExtraProjects()], source: 'projets.nsi.xyz' };
}

function fromLocal() {
  const projects = localProjects.map((project) => enrich({
    slug: project.platformSlug,
    title: project.title,
    description: project.description,
    authors: project.authors,
    classCode: project.classCode,
    year: project.year,
    type: project.type,
    url: null,
    order: project.order,
    publishedAt: null,
  }, project));
  return { projects: [...projects, ...loadExtraProjects()], source: 'donnees/projets.json' };
}

const SECTION_ORDER = { eleves: 0, enseignant: 1, portes: 2 };

async function main() {
  const { projects, source } = LOCAL_MODE ? fromLocal() : await fromApi();
  const cleaned = projects
    .filter((project) => project.title)
    .sort((a, b) => (SECTION_ORDER[a.section] ?? 9) - (SECTION_ORDER[b.section] ?? 9)
      || a.order - b.order
      || a.title.localeCompare(b.title, 'fr'));

  const ids = new Set();
  for (const project of cleaned) {
    if (ids.has(project.id)) throw new Error(`Identifiant dupliqué : ${project.id}`);
    ids.add(project.id);
    if (project.section === 'eleves') {
      if (!project.preview) console.warn(`! ${project.id} : aperçu manquant`);
      if (!project.local) console.warn(`! ${project.id} : instance locale absente, lien externe utilisé`);
    }
    if (!project.poster) console.warn(`! ${project.id} : affiche manquante`);
    if (!project.authors.length) console.warn(`! ${project.id} : aucun auteur`);
  }
  assertNoPrivate(cleaned);

  const catalogue = {
    version: 1,
    target: 'jeux',
    mode: LOCAL_MODE ? 'local' : 'production',
    source,
    promptFloor,
    generatedAt: new Date().toISOString(),
    count: cleaned.length,
    projects: cleaned,
  };

  fs.mkdirSync(SITE, { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(catalogue, null, 2) + '\n', 'utf8');
  console.log(`\n${cleaned.length} projet(s) → ${OUT} (${catalogue.mode}, ${source})`);
  if (LOCAL_MODE) console.log('Mode local : ne pas déployer cette version.');
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
