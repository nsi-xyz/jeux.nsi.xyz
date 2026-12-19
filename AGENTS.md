# AGENTS.md — jeux.nsi.xyz

> Instructions permanentes pour les agents IA et les développeurs de ce dépôt.
> Dernière mise à jour : **19 décembre 2026**.
> À lire en entier avant la première modification.

---

## 0. En bref

`jeux.nsi.xyz` est la **galerie publique des jeux et applications web** réalisés
par les élèves de **terminale NSI**. C'est le pendant de `art.nsi.xyz`, la galerie
des images génératives de première.

- Site **statique** : HTML, CSS, JavaScript vanilla, sans framework.
- Hébergement : **Cloudflare Pages**, projet `jeux-nsi-xyz`.
- **Liste pilotée depuis `projets.nsi.xyz`** : seuls les projets publiés depuis
  `/enseignant/galerie/jeux` apparaissent.
- Les jeux sont **hébergés localement** sous `/jeux/<id>/` : aucune dépendance au
  déploiement de l'élève, aucun Worker Cloudflare.
- Les **métriques** et les **citations de journal** sont des enrichissements
  locaux, calculés ou relus par le professeur.
- La page comporte trois groupes : **À toi de jouer** (projets d'élèves publiés,
  toujours en haut), **Les jeux de l'enseignant** et **Les classiques revisités**
  (portages). Les deux derniers viennent de `donnees/jeux-enseignant.json`.

---

## 1. Mission

1. Exposer publiquement, de façon attractive et rapide, les jeux des élèves.
2. Ne publier que ce que le professeur a **explicitement validé** depuis
   `projets.nsi.xyz`.
3. Respecter la vie privée : **prénom seul**, jamais de nom complet, d'e-mail, de
   note, d'identifiant de connexion ni de dépôt privé.
4. Rester simple : pas de framework, pas de serveur applicatif, pas de base de
   données côté galerie.
5. S'inscrire dans la galaxie NSI : `login.nsi.xyz`, `projets.nsi.xyz`,
   `art.nsi.xyz`, `workflow.nsi.xyz`.

---

## 2. Carte de l'écosystème

| Site | Rôle | Techno |
|---|---|---|
| `login.nsi.xyz` | Identité, comptes, classes | Cloudflare Worker |
| `projets.nsi.xyz` | Sujets, rendus, évaluations, **publications** | Astro 5 + Workers + D1 + R2 |
| `art.nsi.xyz` | Galerie des images de première (modèle) | Statique + GitHub Action |
| `workflow.nsi.xyz` | Guide « piloter une IA » | Astro statique |
| `jeux.nsi.xyz` | **Galerie des jeux de terminale** | Statique + Cloudflare Pages |

Sur cette machine :

- `~/Informatique/x.nsi.xyz/jeux.nsi.xyz` — ce dépôt ;
- `~/Informatique/x.nsi.xyz/art.nsi.xyz` — la galerie sœur ;
- `~/Informatique/x.nsi.xyz/workflow.nsi.xyz` — le guide élève ;
- `~/Informatique/projets.nsi.xyz` — la plateforme de pilotage.

---

## 3. Organisation du dépôt

```
jeux.nsi.xyz/
├── AGENTS.md
├── README.md
├── package.json
├── donnees/                  # public, versionné
│   ├── projets.json          # 23 fiches locales (id, slug, prénom, aperçu…)
│   ├── jeux-enseignant.json  # jeux du prof, portages, captures, badge multijoueur
│   ├── metriques.json        # agrégats calculés
│   └── citations.json        # citations relues
├── sources/                  # local, non déployé
│   ├── depots/               # 23 dépôts élèves (ignoré)
│   ├── prototype/            # prototype Pastel (ignoré)
│   ├── aetherclash/          # jeu complet mono-fichier (versionné)
│   ├── associations.json     # id → dépôt + périmètre métriques (ignoré)
│   └── citations-proposees.json  # brouillon privé (ignoré)
├── scripts/
│   ├── assembler-jeux.mjs
│   ├── build-catalogue.mjs
│   ├── mesurer-projets.mjs
│   ├── proposer-citations.mjs
│   ├── vendoriser-jeux.mjs
│   └── apercus/              # scénarios + capture + encodage
├── vendor/jeux/              # polices + three.js vendorisés (versionné)
├── site/                     # racine déployée
│   ├── index.html
│   ├── assets/
│   ├── catalogue.json        # généré, ignoré
│   ├── media/apercus/        # vidéos + affiches (Git LFS)
│   ├── jeux/                 # instances générées, ignorées
│   └── _headers, robots.txt, sitemap.xml
└── docs/APERCUS.md
```

### Règles de rangement

- `donnees/` est **public et versionné** : aucun champ privé.
- `sources/` n'est **jamais déployé** ; les dépôts et le prototype sont ignorés.
- `site/` est exactement ce qui est déployé sur Cloudflare Pages.
- `site/jeux/` est généré par `assembler-jeux.mjs` mais **versionné en LFS** pour la GitHub Action : ne pas l’éditer à la main, et le committer après un rebuild.
- `site/catalogue.json` est généré et ignoré.
- `site/media/apercus/` est versionné avec Git LFS.

---

## 4. État des lieux au 19 décembre 2026

| Élément | État |
|---|---|
| Site en production | `https://jeux.nsi.xyz` répond 200 |
| Données de production | `site/catalogue.json` en mode API, 23 projets élèves publiés |
| Base `projets.nsi.xyz` | **23 déclarations publiées**, classe `0NSI-2026`, 69 citations |
| Dépôts élèves | **23 clonés** dans `sources/depots/` |
| Instances hébergées | **23/23 assemblées** dans `site/jeux/` (~65 Mo) |
| Aperçus élèves | **23** : 21 s ou 42 s, MP4 + JPG (~265 Mo) |
| Jeux du prof / portages | **6 + 3** dans `donnees/jeux-enseignant.json`, captures JPG + 7 aperçus MP4 21 s (6 avec son ; Hexa Chute sans son ; iStonks et ORBIS en image seule) |
| Dépendances | Google Fonts et three.js **vendorisés** ; plus de CDN dans le HTML |
| Métriques | **23 projets élèves** dans `donnees/metriques.json` + métriques des jeux du prof/portages dans `jeux-enseignant.json` (`iStonks` : 150 prompts, 42 666 lignes) |
| Citations | **23 projets** avec 69 citations relues (3 par jeu) dans `donnees/citations.json` |

Pour prévisualiser sans publier : `npm run build:local` (ne pas déployer).

---

## 5. Pipeline de build

```
projets.nsi.xyz
  └─ GET /api/public/projects?target=jeux
        │
scripts/build-catalogue.mjs
  ├─ récupère les projets publiés
  ├─ associe chaque projet à son instance locale (donnees/projets.json)
  ├─ ajoute metriques.json et citations.json
  ├─ ajoute jeux-enseignant.json (jeux du prof + portages)
  └─ écrit site/catalogue.json
        │
scripts/assembler-jeux.mjs
  ├─ copie sources/depots/<dépôt> ou sources/aetherclash/
  ├─ vendorise les CDN (polices, three.js)
  ├─ injecte le préfixe localStorage/sessionStorage par jeu
  └─ écrit site/jeux/<id>/
        │
        ▼
site/ → Cloudflare Pages
```

### Commandes

```bash
npm run vendoriser      # (re)télécharger polices + three.js
npm run build:jeux      # assembler les 23 instances
npm run mesurer         # recalculer donnees/metriques.json
npm run citations       # proposer des citations privées
npm run build:local     # prévisualiser les 23 jeux sans publication
npm run build           # production depuis l'API
npm run deploy          # build + wrangler pages deploy
```

### Jeux à build

```bash
cd sources/depots/projet-32HE-29AB-85HF && npm ci && npm run build && cd ../../..
cd sources/depots/projet-PPCD-E9F3-BPAK && npm ci && npm run build && cd ../../..
cd sources/depots/projet-KZAW-5J8M-KPFH && node scripts/build-site.js && cd ../../..
```

---

## 6. Contrat de données

### 6.1 API publique

```http
GET https://projets.nsi.xyz/api/public/projects?target=jeux
Access-Control-Allow-Origin: *
Cache-Control: public, max-age=60
```

Champs publics : `id`, `slug`, `title`, `description`, `authors`, `classCode`,
`year`, `type`, `url` (URL d'origine), `gameId`, `hostedUrl`, `previewUrl`,
`posterUrl`, `videoUrl`, `thumbnailUrl`, `citations`, `metrics`, `order`,
`publishedAt`. L'export ne contient **jamais** de note, nom complet, e-mail,
login ou dépôt privé.

Les 23 fiches peuvent être préremplies depuis ce dépôt dans `projets.nsi.xyz` :

```bash
cd ~/Informatique/projets.nsi.xyz
npm run jeux:import          # brouillons SQL
npm run jeux:import:local    # D1 locale
npm run jeux:import:remote   # production, après relecture
```

### 6.2 `donnees/projets.json`

Index local public, versionné :

```json
{
  "id": "forteresse",
  "platformSlug": "forteresse-ab85hf",
  "platformTitle": "Forteresse",
  "title": "Forteresse",
  "description": "…",
  "authors": ["Mathias"],
  "classCode": "0NSI-2026",
  "year": "2026-2027",
  "type": "jeu",
  "preview": "media/apercus/forteresse-42s.mp4",
  "poster": "media/apercus/forteresse-42s.jpg",
  "son": true,
  "order": 1
}
```

- `platformSlug` permet d'associer la fiche publiée à l'instance locale **sans
  dépendre du titre**.
- `platformTitle` permet de détecter si la plateforme a encore le titre de
  déclaration. Dans ce cas, `title` (corrigé) est affiché ; dès que la plateforme
  change le titre, c'est le titre de la plateforme qui gagne.
- `title`, `description` et `authors` servent aussi de repli en mode `--local`.
- Aucun champ `depot`, `declarationId`, `lastName` ou `login` ne doit y figurer.

### 6.3 `site/catalogue.json`

Généré. Champs API + enrichissements :

```json
{
  "preview": "media/apercus/forteresse-42s.mp4?v=…",
  "poster": "media/apercus/forteresse-42s.jpg?v=…",
  "local": true,
  "url": "/jeux/forteresse/",
  "son": true,
  "metrics": {
    "prompts": 49,
    "days": 9,
    "first": "2026-10-13",
    "last": "2026-11-04",
    "codeLines": 8921,
    "codeBytes": 606359,
    "gameBytes": 20735723
  },
  "citations": [{ "text": "…", "date": "2026-10-21" }]
}
```

`site/catalogue.json` est ignoré par Git : il est régénéré à chaque build.
Si l'API fournit `previewUrl`, `posterUrl`, `citations` ou `metrics`, le build les
préfère aux valeurs locales ; le manifeste local reste le repli.

Chaque entrée porte aussi `section` : `eleves`, `enseignant` ou `portes`. Les
entrées de `donnees/jeux-enseignant.json` ont `local: false`, une `url` HTTPS
externe (sous-domaine `*.jeux.nsi.xyz` ou `stonks.neuille.xyz`), un `poster` et,
sauf pour `iStonks` et ORBIS (image seule), un `preview` (MP4 21 s) dans
`site/media/apercus/`, et éventuellement `multijoueur: true`. `son: true` est
renseigné pour Avignon Karts, Bumper Balls, Paintball 3D, Riposte, OpenFront et
QuakeJS ; Hexa Chute n'a pas de son dans le jeu et reste sans `son`. Leur
auteur/classe/année sont `Vincent` / `Enseignant` / `2026-2027` (sauf `Stonks` :
`Ethan` / `0NSI-2026` / `2026-2027`).

---

## 7. Métriques et journal

- Les journaux sont **privés** : un fichier JSON par échange dans
  `sources/depots/<dépôt>/journal/`.
- `prompts` compte les échanges **non triviaux** : « ok », « continue », « merci »,
  les messages d'un ou deux mots trop courts sont ignorés.
- Si `prompts < 42`, le front affiche « moins de 42 prompts » pour un projet
  d'élève (clin d'œil à `42.nsi.xyz`, et protection des élèves qui ont fait peu
  d'échanges). Pour les jeux du prof et les portages, le compte exact est affiché.
- Les métriques des jeux du prof/portages sont dans `donnees/jeux-enseignant.json` :
  prompts comptés sur leurs sessions de développement avec le même filtre de
  messages triviaux ; lignes mesurées sur leurs sources hors dépendances, builds,
  tests, assets et `upstream/` (QuakeJS).
- `jours`, `first`, `last` et `activity` viennent des dates du journal.
- Les lignes et le poids du code excluent `vendor/`, `dist/`, `node_modules/`,
  les fichiers minifiés et les lignes de données de plus de 5 000 caractères.
- Le poids du jeu est la taille de `site/jeux/<id>/`.
- **Ne jamais publier un prompt brut sans relecture** : utiliser
  `sources/citations-proposees.json`, puis recopier les citations validées dans
  `donnees/citations.json`.
- **Ne jamais publier de code d'accès multijoueur** : pas de `ACCESS_CODE`, de
  `.env` ni de `/etc/jeux/*.env` dans `donnees/jeux-enseignant.json`, le catalogue
  ou le site. Seul le booléen `multijoueur` (badge) est public.

---

## 8. Hébergement local et isolation

- Chaque jeu est copié dans `site/jeux/<id>/` ; le lien de la galerie pointe vers
  cette copie locale.
- **Tous les jeux partagent l'origine `jeux.nsi.xyz`.** Pour éviter que les
  sauvegardes se mélangent, `assembler-jeux.mjs` injecte un préfixe
  `jeux.<id>.` sur `localStorage` et `sessionStorage`.
- Ne pas retirer ce préfixe sans tester les 23 jeux.
- Les dépendances Google Fonts et three.js sont vendorisées dans
  `site/jeux/_vendor/`. Ne pas réintroduire de CDN dans le HTML.
- Les jeux du prof et les portages sont hébergés sur leurs propres sous-domaines
  (`*.jeux.nsi.xyz`, `stonks.neuille.xyz`) ; ils ne sont pas copiés dans
  `site/jeux/`. Leurs captures sont dans `site/media/apercus/` (Git LFS).
- Aetherclash n'appelle plus `/api/health` : il utilise PeerJS pour le
  multijoueur. Arène tactique utilise un broker MQTT public. Le solo ne dépend
  d'aucun Worker Cloudflare ; le multijoueur dépend de services tiers.

---

## 9. Conventions

- **Langue** : interface, documentation et commits en **français**.
- **Style de commit** : `feat:`, `fix:`, `chore:`, `docs:`…
- **Pas de framework** pour le front : HTML/CSS/JS natifs.
- **Cache** : incrémenter `?v=` sur `app.js` et `style.css` dans `site/index.html`
  après toute modification de ces fichiers.
- **Pas de build de page** : `site/` reste déployable tel quel après assemblage.
- **Sécurité** : aucun secret dans le dépôt ; valider les URL ; utiliser
  `textContent` ou échapper les données ; éviter `innerHTML` non maîtrisé.
- **Vie privée** : prénoms seulement ; pas de noms complets, e-mails, notes,
  identifiants login, dépôts privés, captures de comptes.
- **Médias** : 20 Mo maximum par vidéo (charte `docs/APERCUS.md`), Git LFS.
- **Droits** : aucune ressource sous copyright non autorisée.
- **Accessibilité** : clavier, contraste, `prefers-reduced-motion`, libellés.
- **Performance** : pas de requête tierce au chargement de la galerie ; vidéos à
  la demande (`preload="none"`).
- **Ne jamais** modifier `projets.nsi.xyz` depuis ce dépôt : les changements de
  plateforme se font dans son propre dépôt.

---

## 10. Déploiement

Le déploiement nominal se fait depuis `projets.nsi.xyz` :

- **Préremplir depuis jeux.nsi.xyz** importe les données publiques du dépôt ;
- **Publier la sélection** publie puis déclenche `repository_dispatch: publish-jeux` ;
- **Déployer la galerie** déclenche le même workflow sans publier.

La GitHub Action `.github/workflows/publish.yml` reconstruit le catalogue et
déploie `site/` sur Cloudflare Pages. Elle utilise Git LFS pour `site/jeux/` et
`site/media/apercus/`.

Déploiement manuel de secours :

```bash
npm run build
node scripts/verifier-deploiement.mjs
npx wrangler pages deploy site --project-name jeux-nsi-xyz --branch main
```

`npm run deploy` enchaîne les trois et refuse un catalogue `mode: "local"`.

Avant de déployer :

1. vérifier `site/catalogue.json` : `mode: "production"`, `source:
   "projets.nsi.xyz"`, `count` attendu ;
2. vérifier qu'aucun champ privé ne fuit ;
3. vérifier que les 23 instances existent ;
4. tester la page en local.

Ne jamais déployer un catalogue `mode: "local"`.

---

## 11. Feuille de route

### Fait

1. Analyser l'écosystème et valider l'architecture statique.
2. Récupérer les 23 dépôts et assembler les 23 instances.
3. Porter le design Pastel, auto-héberger les polices.
4. Produire les 23 aperçus 21/42 s.
5. Vendoriser Google Fonts et three.js.
6. Ajouter les métriques, les citations et l'isolation du stockage.
7. Rendre le build dépendant de l'API `projets.nsi.xyz`.

### Reste à faire

1. **Publier les 23 projets** depuis `/enseignant/galerie/jeux`. *(fait)*
2. Vérifier l'export API (`count = 23`) puis déployer. *(fait)*
3. Tester la GitHub Action `publish-jeux` en production. *(fait)*
4. Ajouter les jeux de l'enseignant, les portages et les captures. *(fait)*
5. Ajouter leurs aperçus vidéo de 21 s. *(fait : 7 aperçus, 6 avec son ; Hexa Chute sans son dans le jeu ; iStonks et ORBIS en image seule)*
6. Ajouter une page détail par jeu si nécessaire.
7. Ajouter des filtres année/classe/type.
8. Documenter les licences des musiques et modèles 3D.
9. Ajouter un son à Hexa Chute (jeu actuellement sans audio) et une vraie capture de jeu iStonks avec un accès.

---

## 12. Règles pour l'agent

- Lire ce fichier, `README.md` et `projets.nsi.xyz/docs/PUBLICATIONS.md` avant d'agir.
- **Une demande = un objectif.** Découper si nécessaire.
- **Analyser avant de coder** : vérifier l'état réel (API, fichiers, site en ligne).
- **Tester pour de vrai** : servir le site, ouvrir un navigateur, vérifier les
  liens, les aperçus, le mobile, le clavier et la console.
- **Expliquer en français**, simplement, l'organisation et les choix.
- **Aucune action irréversible sans confirmation** : déploiement, publication,
  suppression, force-push.
- **Mettre à jour** `README.md` et `AGENTS.md` quand l'architecture change.
- **Ne pas committer** `sources/depots/`, `sources/prototype/`, `.env`,
  `.dev.vars`, `node_modules/`, `dist/`, `site/catalogue.json`.
- **Committer** les modifications de `site/jeux/` et `site/media/apercus/`
  (Git LFS) quand les instances ou les aperçus changent.
- **Ne pas exposer** de données personnelles ni de secret.
- En cas de doute sur une donnée ou une publication : **demander**.
