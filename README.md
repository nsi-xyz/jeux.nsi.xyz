# jeux.nsi.xyz

Galerie publique des jeux et applications web des élèves de spécialité NSI
(terminale), pendant de [`art.nsi.xyz`](https://art.nsi.xyz) pour les images de
première. Elle comporte aussi **Les jeux de l'enseignant** et **Les classiques
revisités** : des jeux du prof et des portages de jeux existants, hébergés sur
leurs sous-domaines `*.jeux.nsi.xyz`.

- Site **statique** : HTML, CSS et JavaScript natifs, sans framework.
- Hébergement : **Cloudflare Pages**, projet `jeux-nsi-xyz`, domaine `jeux.nsi.xyz`.
- **Les jeux des élèves** restent en tête de page, dans « À toi de jouer », et
  sont pilotés depuis [`projets.nsi.xyz`](https://projets.nsi.xyz) : seuls les
  projets publiés depuis `/enseignant/galerie/jeux` apparaissent.
- Chaque jeu d'élève est **hébergé localement** sous `/jeux/<id>/` : il ne dépend
  ni du déploiement de l'élève, ni d'un Worker Cloudflare.
- Les jeux du prof et les portages sont déclarés dans
  `donnees/jeux-enseignant.json` et pointent vers leur sous-domaine dédié.
- **Métriques de fabrication** (prompts non triviaux, jours, lignes de code, poids)
  et **citations de journal** relues par le professeur.

## État actuel

- **23 dépôts** élèves clonés dans `sources/depots/` (ignoré par Git).
- **23 instances** assemblées dans `site/jeux/` (environ 65 Mo).
- **23 projets élèves publiés** sur `projets.nsi.xyz` et **23 aperçus** de 21 s
  ou 42 s dans `site/media/apercus/` (environ 265 Mo), avec 69 citations relues.
- **6 jeux de l'enseignant** (dont `iStonks` d'Ethan : 150 prompts et 42 666 lignes)
  et **3 classiques revisités** (Riposte, OpenFront, QuakeJS), avec captures
  d'écran et **sept aperçus vidéo de 21 s** dans `site/media/apercus/`.
  Six aperçus ont le son du jeu (`son: true`) ; Hexa Chute, dont le jeu n'a pas
  de son, reste muet. `iStonks` et ORBIS n'ont plus de vidéo, seulement leur
  capture.
- Pour travailler avant publication : `npm run build:local` (ne pas déployer).

## Architecture

```
projets.nsi.xyz (publication explicite)
        │  GET /api/public/projects?target=jeux
        ▼
scripts/build-catalogue.mjs
  ├─ récupère les projets publiés
  ├─ associe chaque projet à son instance locale (donnees/projets.json)
  ├─ ajoute les métriques (donnees/metriques.json)
  ├─ ajoute les citations (donnees/citations.json)
  ├─ ajoute les jeux du prof et les portages (donnees/jeux-enseignant.json)
  └─ écrit site/catalogue.json
        │
scripts/assembler-jeux.mjs
  ├─ copie sources/depots/<dépôt> ou sources/aetherclash/
  ├─ vendorise Google Fonts et three.js
  ├─ isole localStorage/sessionStorage par jeu
  └─ écrit site/jeux/<id>/
        │
        ▼
site/ → Cloudflare Pages
```

Aucun appel réseau n'est fait par la galerie au chargement : elle lit uniquement
`catalogue.json`, les polices locales et les médias locaux.

**Cache du CDN** : après modification de `site/assets/js/app.js` ou
`site/assets/css/style.css`, incrémenter le paramètre `?v=` correspondant dans
`site/index.html` pour forcer le rechargement côté navigateur et CDN.

## Structure

| Chemin | Rôle |
|---|---|
| `donnees/projets.json` | Index local : id, slug plateforme, titre, prénom, aperçu, `son` |
| `donnees/jeux-enseignant.json` | Jeux de l'enseignant, classiques portés, captures, métriques, badge `multijoueur` |
| `donnees/metriques.json` | Métriques agrégées, générées par `scripts/mesurer-projets.mjs` |
| `donnees/citations.json` | Citations de journal relues, publiées dans la modale |
| `sources/depots/` | 23 dépôts privés (ignoré par Git) |
| `sources/prototype/` | Prototype Pastel de l'élève (ignoré par Git) |
| `sources/aetherclash/` | Jeu complet mono-fichier (versionné) |
| `sources/associations.json` | id → dépôt, et périmètre des métriques (ignoré) |
| `scripts/assembler-jeux.mjs` | Assemble `site/jeux/<id>/` |
| `scripts/build-catalogue.mjs` | Génère `site/catalogue.json` depuis l'API |
| `scripts/mesurer-projets.mjs` | Calcule `donnees/metriques.json` |
| `scripts/proposer-citations.mjs` | Propose des citations dans `sources/` |
| `scripts/vendoriser-jeux.mjs` | Télécharge polices et three.js dans `vendor/jeux/` |
| `vendor/jeux/` | Dépendances vendorisées, copiées dans `site/jeux/_vendor/` |
| `scripts/apercus/` | Scénarios et outillage de capture vidéo |
| `site/` | Racine déployée (front, catalogue, médias, jeux) |
| `docs/APERCUS.md` | Charte des aperçus vidéo |

## Commandes

```bash
# Dépendances de déploiement
npm install

# (Re)télécharger les dépendances vendorisées (polices, three.js)
npm run vendoriser

# Assembler les 23 instances depuis sources/depots/
npm run build:jeux

# Mesurer les projets (nécessite les dépôts et journaux privés)
npm run mesurer

# Proposer des citations (fichier privé sources/citations-proposees.json)
npm run citations

# Prévisualiser la galerie avec les 23 jeux, avant publication
npm run build:local

# Construire la galerie de production depuis l'API
npm run build

# Servir localement
python3 -m http.server 8000 --directory site
# http://localhost:8000

# Déployer (après vérification de site/catalogue.json)
npm run deploy
```

Trois jeux ont une étape de build avant l'assemblage :

```bash
cd sources/depots/projet-32HE-29AB-85HF && npm ci && npm run build && cd ../../..
cd sources/depots/projet-PPCD-E9F3-BPAK && npm ci && npm run build && cd ../../..
cd sources/depots/projet-KZAW-5J8M-KPFH && node scripts/build-site.js && cd ../../..
```

## Jeux de l'enseignant et classiques revisités

La galerie affiche trois groupes :

1. **À toi de jouer** : les 23 projets d'élèves publiés depuis `projets.nsi.xyz`, toujours en haut.
2. **Les jeux de l'enseignant** : les jeux créés par Vincent (auteur `Vincent`,
   classe `Enseignant`, année `2026-2027`) : Avignon Karts, Bumper Balls, Hexa
   Chute, Paintball 3D, ORBIS, ainsi que `iStonks` d'Ethan (`Ethan · 0NSI-2026 ·
   2026-2027`, 150 prompts et 42 666 lignes).
3. **Les classiques revisités** : les portages auto-hébergés Riposte: Frontline,
   OpenFront et QuakeJS, également crédités `Vincent · Enseignant · 2026-2027`.

Ces entrées sont déclarées dans `donnees/jeux-enseignant.json` avec une capture
et, sauf pour `iStonks` et ORBIS (image seule), un aperçu vidéo de 21 s dans
`site/media/apercus/` (son du jeu pour Avignon Karts, Bumper Balls, Paintball 3D,
Riposte, OpenFront et QuakeJS ; Hexa Chute reste muet car le jeu n'en produit
pas), leurs métriques et un badge **Multijoueur** quand le jeu propose du multi.
Les prompts des jeux du prof sont comptés à partir de leurs sessions de développement (même filtre de
messages triviaux que les élèves) ; les lignes sont mesurées sur leurs sources
(hors dépendances, builds, tests, assets et `upstream/` pour QuakeJS). Pour les
jeux du prof et les portages, le nombre exact de prompts est affiché même sous 42.

**Ne jamais recopier un code d'accès multijoueur** (`ACCESS_CODE`, `.env`,
`/etc/jeux/*.env`) dans ce fichier, le catalogue ou le site : seul le badge
booléen `multijoueur` est public.

Pour modifier un jeu de l'enseignant ou ajouter un portage : éditer
`donnees/jeux-enseignant.json` (et déposer capture + aperçu dans `site/media/apercus/`),
puis pousser sur `main` et cliquer sur **Déployer la galerie** dans
`projets.nsi.xyz` ou déclencher l'action `Publication jeux`.

## Publication

1. Ouvrir `https://projets.nsi.xyz/enseignant/galerie/jeux`.
2. Corriger la fiche publique : titre, description, prénoms, ordre, URL.
3. Cliquer sur **Publier**.
4. Vérifier l'export : `curl -s 'https://projets.nsi.xyz/api/public/projects?target=jeux'`.
5. Construire et déployer :

```bash
npm run build
npm run deploy
```

Le build échoue si l'export est vide, sauf avec `--allow-empty`. Le mode
`npm run build:local` existe uniquement pour prévisualiser avant publication.
`npm run deploy` vérifie en plus que le catalogue est en `mode: "production"` et
vient bien de `projets.nsi.xyz` : un catalogue local est refusé.

**Titres corrigés** : tant que la fiche `projets.nsi.xyz` garde le titre de
déclaration (`Tousaint`, `SPEED RUN`…), la galerie affiche le titre corrigé de
`donnees/projets.json`. Dès que tu modifies le titre dans la plateforme, c'est le
titre de la plateforme qui est utilisé.

**Préremplir les 23 fiches** : le dépôt `projets.nsi.xyz` sait importer les
titres, pitchs, prénoms, URL hébergées, aperçus, affiches, citations et métriques
depuis ce dépôt :

```bash
cd ~/Informatique/projets.nsi.xyz
npm run jeux:import          # génère le SQL de brouillons
npm run jeux:import:local    # applique en local
npm run jeux:import:remote   # applique en production, après relecture
```

Cela crée des **brouillons**, jamais des publications automatiques. Les fiches
déjà publiées sont ignorées, sauf avec `--force`.

La fiche plateforme distingue désormais :

- **URL d'origine** : le déploiement de l'élève (`url`) ;
- **URL hébergée** : `https://jeux.nsi.xyz/jeux/<gameId>/` (`hostedUrl`) ;
- **aperçu vidéo** (`previewUrl`) et **affiche** (`posterUrl`) ;
- **citations du journal** (`citations`) ;
- **métriques** en lecture seule (`metrics`).

## Métriques

Les métriques sont des **indicateurs de fabrication**, pas une note ni un
classement. Elles sont calculées uniquement à partir des dépôts et journaux
privés, puis publiées sous forme d'agrégats.

| Métrique | Définition |
|---|---|
| **Prompts** | Échanges non triviaux du journal : les « ok », « continue », « merci », etc. sont ignorés. Si le total est inférieur à 42 pour un projet d'élève, la galerie affiche « moins de 42 prompts » ; pour les jeux du prof et les portages, le compte exact est affiché. |
| **Jours de travail** | Nombre de dates distinctes dans le journal. |
| **Période** | Première et dernière date du journal. |
| **Lignes de code** | Lignes non vides en HTML/CSS/JS/TS/GLSL, hors `vendor/`, `dist/`, `node_modules/`, fichiers minifiés et lignes de données de plus de 5 000 caractères. |
| **Poids du code** | Octets de ces mêmes fichiers. |
| **Poids du jeu** | Taille de `site/jeux/<id>/`, assets inclus. |

Aetherclash est mesuré sur `sources/aetherclash/index.html`, pas sur la maquette
de son dépôt. Pour Tout Sauf, `modele3d/` est exclu.

## Citations

- `scripts/proposer-citations.mjs` produit des candidats dans
  `sources/citations-proposees.json` (privé, ignoré).
- Le professeur relit, corrige et recopie les citations validées dans
  `donnees/citations.json`.
- La galerie affiche **3 citations par jeu** dans la modale.
- Ne jamais publier automatiquement un prompt brut : les journaux peuvent
  contenir des maladresses, des noms ou des liens personnels.

## Déploiement depuis projets.nsi.xyz

La plateforme expose maintenant les mêmes boutons que pour l'art :

- **Préremplir depuis jeux.nsi.xyz** : lit `donnees/projets.json`,
  `donnees/metriques.json` et `donnees/citations.json` depuis le dépôt public,
  puis crée les brouillons ;
- **Publier la sélection** : publie les fiches cochées et déclenche
  `repository_dispatch: publish-jeux` ;
- **Déployer la galerie** : déclenche le même déploiement sans publier.

La GitHub Action `.github/workflows/publish.yml` reconstruit `site/catalogue.json`
depuis l'API et y ajoute `donnees/jeux-enseignant.json`, puis déploie `site/` sur
Cloudflare Pages. Elle a besoin de :

- `CLOUDFLARE_API_TOKEN` et `CLOUDFLARE_ACCOUNT_ID` dans les secrets du dépôt
  `jeux.nsi.xyz` ;
- `GITHUB_ADMIN_TOKEN` côté `projets.nsi.xyz`, avec accès en écriture à
  `nsi-xyz/jeux.nsi.xyz` pour le `repository_dispatch`.

## Médias et Git LFS

Les vidéos, affiches et instances de jeux sont versionnées avec **Git LFS** :

```bash
git lfs install
git lfs track "site/media/apercus/*.mp4" "site/media/apercus/*.jpg" "site/jeux/**"
```

Le fichier `.gitattributes` est déjà en place. Les vidéos restent sous 20 Mo
chacune (qualité souhaitée) ; la charte est dans `docs/APERCUS.md`.

`site/jeux/` est versionné en LFS pour que la GitHub Action puisse déployer la
galerie sans accès aux dépôts privés. Après un `npm run build:jeux`, il faut donc
committer les instances modifiées.

En cas de clone sans LFS, les médias peuvent être restaurés depuis la sauvegarde
locale. Seul `site/catalogue.json` est généré et ignoré.

## Confidentialité

- **Prénoms uniquement** : jamais de nom complet, e-mail, note, identifiant login
  ni dépôt privé dans `site/catalogue.json`.
- `donnees/projets.json` ne contient que des champs publics.
- `sources/associations.json` et `sources/citations-proposees.json` sont ignorés.
- Les journaux ne sont jamais publiés : seuls des agrégats et des citations
  relues le sont.

## Limites connues

- Le multijoueur d'Aetherclash utilise PeerJS (tiers) et celui d'Arène tactique un
  broker MQTT public : le solo ne dépend pas de ces services, le multijoueur si.
- Les jeux restent des pages autonomes : leur code source est lisible par nature.
- Pas encore de page détail par jeu : la fiche complète est dans la modale.
