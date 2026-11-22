# AGENTS.md — jeux.nsi.xyz

> Instructions permanentes pour les agents IA et les développeurs de ce dépôt.
> Dernière mise à jour : **22 novembre 2026**.
> À lire en entier avant la première modification.

---

## 0. En bref

`jeux.nsi.xyz` est la **galerie publique des jeux et applications web** réalisés par les
élèves de **terminale NSI**. C'est le pendant de `art.nsi.xyz`, la galerie des images
génératives de première.

- Site **statique** : HTML, CSS, JavaScript vanilla, sans framework.
- Hébergement : **Cloudflare Pages**, projet `jeux-nsi-xyz`, domaine `jeux.nsi.xyz`.
- Contenu **piloté depuis `projets.nsi.xyz`** (`/admin/publications`), jamais saisi à la
  main dans la galerie.
- Les élèves ont construit leurs jeux en **pilotant un agent IA** avec le guide
  [`workflow.nsi.xyz`](https://workflow.nsi.xyz).
- Le prototype de mise en page est dans `github/` : clone du dépôt privé
  `nsi-xyz-projets/jeux.nsi.xyz` (direction « Pastel », galerie « Des jeux nés d'un
  prompt »). C'est une **base de design**, pas la source de vérité.

---

## 1. Mission

1. Exposer publiquement, de façon attractive et rapide, les jeux des élèves.
2. Ne publier que ce que le professeur a **explicitement validé**.
3. Respecter la vie privée : **prénom seul**, jamais de nom complet, d'e-mail, de note,
   d'identifiant de connexion ni de dépôt privé.
4. Rester simple : pas de framework, pas de serveur applicatif, pas de base de données
   côté galerie.
5. S'inscrire dans la galaxie NSI existante : `login.nsi.xyz` (identité),
   `projets.nsi.xyz` (pilotage), `art.nsi.xyz` (galerie sœur), `workflow.nsi.xyz` (guide).

---

## 2. Carte de l'écosystème

```
Élève de terminale
  └─ dépôt privé GitHub  nsi-xyz-projets/projet-XXXX-XXXX-XXXX
       ├─ jeu publié sur Netlify / Cloudflare Pages / Surge…
       ├─ projet.json, workflow.md, journal/
       └─ URL publique du jeu
                 │
                 ▼
projets.nsi.xyz          plateforme professeur (Astro 5 + Cloudflare Workers, D1, R2)
  ├─ /admin/publications  choix explicite des projets visibles
  ├─ R2                   gallery/jeux.json
  └─ API publique         GET /api/public/projects?target=jeux
                 │
                 ▼
jeux.nsi.xyz             CE DÉPÔT — galerie statique Cloudflare Pages
  ├─ site/                front de production
  ├─ data / médias        catalogue et aperçus vidéo
  └─ build                catalogue statique depuis l'API
```

### Sites et rôles

| Site | Rôle | Dépôt | Techno |
|---|---|---|---|
| `login.nsi.xyz` | Identité, comptes, classes, SSO OAuth 2.0 + PKCE | `nsi-xyz/login.nsi.xyz` | Cloudflare Worker |
| `projets.nsi.xyz` | Sujets, groupes, rendus, évaluations, **publications** | `nsi-xyz/projets.nsi.xyz` | Astro 5 + Workers + D1 + R2 |
| `art.nsi.xyz` | Galerie publique des images de première (modèle de référence) | `nsi-xyz/art.nsi.xyz` (privé) | Statique + GitHub Action |
| `workflow.nsi.xyz` | Guide « piloter une IA » distribué aux élèves | `nsi-xyz/workflow.nsi.xyz` | Astro statique |
| `jeux.nsi.xyz` | **Galerie publique des jeux de terminale** | `nsi-xyz/jeux.nsi.xyz` (public) | Statique + Cloudflare Pages |

Sur cette machine, les sources sont dans :

- `~/Informatique/x.nsi.xyz/jeux.nsi.xyz` — ce dépôt ;
- `~/Informatique/x.nsi.xyz/art.nsi.xyz` — la galerie sœur ;
- `~/Informatique/x.nsi.xyz/workflow.nsi.xyz` — le guide élève ;
- `~/Informatique/x.nsi.xyz/login.nsi.xyz` — l'identité ;
- `~/Informatique/projets.nsi.xyz` — la plateforme de pilotage (hors `x.nsi.xyz`).

---

## 3. Dépôts et dossiers

### 3.1 Dépôt officiel — `nsi-xyz/jeux.nsi.xyz` (public)

C'est **ce dépôt**. Il est déployé sur Cloudflare Pages par upload direct
(`wrangler pages deploy site`), sans intégration Git.

```
jeux.nsi.xyz/
├── AGENTS.md            ce fichier
├── README.md            présentation et déploiement
├── package.json         script de déploiement Wrangler
├── site/                front de production (racine déployée)
│   ├── index.html
│   ├── styles.css
│   ├── app.js
│   ├── _headers         CSP et cache Cloudflare Pages
│   ├── favicon.svg
│   ├── robots.txt
│   └── sitemap.xml
└── github/              clone du prototype étudiant (IGNORÉ PAR GIT)
```

### 3.2 Prototype — `nsi-xyz-projets/jeux.nsi.xyz` (privé)

Cloné dans `github/` pour servir de **base de mise en page**. Il ne doit **jamais** être
committé dans le dépôt officiel (dépôt git imbriqué, et contenu privé).

```
github/
├── index.html           page unique
├── assets/css/style.css direction « Pastel »
├── assets/js/app.js     cartes, survol vidéo, modale, tirage au sort, son
├── data/jeux.json       23 jeux (champ `depot` à ne pas publier)
├── media/apercus/       22 vidéos .mp4 + 22 affiches .jpg — 9,1 Mo
└── outils/apercus/      capture Playwright + encodage ffmpeg
```

Synchronisation :

```bash
git -C github pull
```

Le prototype est **imparfait et évolutif** : il sert de référence visuelle et
fonctionnelle, pas de code à recopier aveuglément.

Cas particulier **Aetherclash** (`projet-SEXY-M4EF-QDRT`) : le dépôt ne contient
qu'un `index.html` de maquette, sans le CSS ni les assets référencés. La version
complète du jeu (CSS inline, polices, 47 champions, moteur de combat et IA) est
conservée dans `data/aetherclash.html` et recopiée à l'assemblage. C'est un **jeu
complet mono-fichier**, jouable hors ligne ; son aperçu 21 s montre le menu et un
combat classé.

### 3.3 Dépôts élèves — `nsi-xyz-projets/projet-XXXX-XXXX-XXXX` (privés)

23 dépôts, un par projet, clonés dans `depots/` (ignoré par Git) pour l'audit,
les aperçus et l'hébergement local. Les noms de dépôt sont **pseudonymes** et ne
doivent pas apparaître dans la galerie publique. Le prototype les stocke dans le
champ `depot` : ce champ doit être retiré du catalogue public.

```bash
gh repo list nsi-xyz-projets --limit 100 --json name --jq '.[].name' \
  | grep '^projet-' | xargs -P 4 -I{} gh repo clone nsi-xyz-projets/{} depots/{} -- --depth 1
```

### 3.4 Instances hébergées — `site/jeux/<id>/` (généré)

Chaque jeu est assemblé depuis son dépôt dans `site/jeux/<id>/` par
`scripts/heberger-jeux.mjs` (dossier ignoré par Git). Les jeux sont ainsi servis
par `https://jeux.nsi.xyz/jeux/<id>/`, ce qui évite les liens cassés.

- Racine du dépôt pour les jeux statiques ;
- `public/` pour Légende 9 et Arène tactique ;
- `dist/` pour Forteresse, La Chasse aux diamants et Les Éclats d'Aurore
  (`npm ci && npm run build` au préalable).

---

## 4. État des lieux au 21 novembre 2026

| Élément | État |
|---|---|
| Site en production | `https://jeux.nsi.xyz` répond 200, **design Pastel déployé** |
| Données de production | `site/catalogue.json` généré depuis l'API, **0 projet publié** |
| Base `projets.nsi.xyz` | **23 déclarations acceptées**, classe `0NSI-2026`, année `2026-2027` |
| Publications | **0** : aucun projet n'a encore été publié depuis `/admin/publications` |
| Dépôts élèves | **23 clonés** dans `depots/` (115 Mo), URLs des jeux en 200 |
| Instances hébergées | **23/23 assemblées** dans `site/jeux/` (67 Mo) et **déployées** |
| Aperçus | 23 refaits (natif, jusqu'à 1080p) : Dédale, Nectar, Clairières, Wildlife, Tout Sauf, Speed Run, Dernier Rempart, Aetherclash, Hidal’Game, Forteresse, Pax Francia, Secteur 6, Time Breaker, Crimson Keep, Éclats d’Aurore, Arène tactique, Dernière Ligne, Chasse aux diamants, Légende 9, World War Like 1, Arène Néon, Ligue 042, Da Nang 65’ |
| Polices | Sora + Plus Jakarta Sans **auto-hébergées** (200 Ko, WOFF2) |
| CDN externes des jeux | jsDelivr (Hidal'Game, Secteur 6), unpkg (Dernière Ligne), Google Fonts |
| Galerie art (modèle) | 75 tuiles statiques (71 œuvres + 4 citations), 47 Mo d'images, GitHub Action `publish-art` |

Conséquence : **la galerie publique affiche « La galerie se prépare » tant que le
professeur n'a pas publié les fiches depuis `projets.nsi.xyz`.** C'est un prérequis,
pas un bug du front. Les 23 jeux sont déjà accessibles directement à
`https://jeux.nsi.xyz/jeux/<id>/`.

Une fiche publique peut corriger le titre : la déclaration `Tousaint` correspond par
exemple à l'œuvre publiée « Les Éclats d'Aurore ». 

---

## 5. Architecture retenue (implémentée)

### 5.1 Principe : galerie statique, comme `art.nsi.xyz`

La galerie n'interroge **pas** `projets.nsi.xyz` à chaque visite. Le modèle de
`art.nsi.xyz` est repris :

1. le professeur publie depuis `projets.nsi.xyz` ;
2. l'export JSON est écrit dans R2 (`gallery/jeux.json`) et exposé par l'API ;
3. **`scripts/build-catalogue.mjs`** récupère l'export, le fusionne avec les aperçus
   locaux et écrit `site/catalogue.json` ;
4. **`scripts/heberger-jeux.mjs`** assemble les instances dans `site/jeux/<id>/` ;
5. `site/` est déployé tel quel sur Cloudflare Pages ;
6. le front lit uniquement `catalogue.json`, les polices locales et les médias locaux.

Avantages : aucune dépendance à l'API au chargement, cache maîtrisé, CSP resserrée,
fonctionnement même si `projets.nsi.xyz` est indisponible, aperçus et jeux locaux.

### 5.2 Pipeline de build

```
depots/ + github/data/jeux.json
        │
        ├─ scripts/heberger-jeux.mjs  → site/jeux/<id>/ (instances)
        │
GET /api/public/projects?target=jeux
        │
        ├─ scripts/build-catalogue.mjs
        │     ├─ filtrer/valider les champs publics
        │     ├─ associer chaque projet à son aperçu
        │     ├─ réécrire les liens vers /jeux/<id>/
        │     └─ écrire site/catalogue.json
        │
site/  →  Cloudflare Pages
```

Le mode `--demo` de `build-catalogue.mjs` utilise le prototype local pour tester la
mise en page. **Ne jamais déployer le catalogue `mode: "demo"`** : il contient les
23 projets avant validation. Le catalogue de production est `mode: "production"`.

### 5.3 Déploiement

Le déploiement actuel est manuel :

```bash
node scripts/build-catalogue.mjs          # production (API)
npx wrangler pages deploy site --project-name jeux-nsi-xyz --branch main
```

À ajouter : **GitHub Action** sur `repository_dispatch: [publish-jeux]` et
`workflow_dispatch`, avec `CLOUDFLARE_API_TOKEN` et `CLOUDFLARE_ACCOUNT_ID` en
secrets, miroir de `art.nsi.xyz/.github/workflows/publish.yml`. À terme,
`projets.nsi.xyz` déclenchera `publish-jeux` après publication ou dépublication,
comme `triggerArtDeploy` le fait pour l'art.

### 5.4 Hébergement des jeux et CSP

- Les 23 instances sont servies sous `/jeux/<id>/` ; les liens de la galerie pointent
  vers ces copies locales.
- `site/_headers` définit une **CSP stricte pour la galerie** et une **CSP permissive
  pour `/jeux/*`** (three.js, Babylon, `eval`, polices et CDN externes).
- Trois jeux chargent encore des ressources externes : jsDelivr (Hidal'Game,
  Secteur 6), unpkg (Dernière Ligne), Google Fonts (Hidal'Game, Légende 9,
  Crimson Keep). La CSP `/jeux/*` les autorise ; on peut les vendoriser plus tard.
- Les aperçus sont dans `site/media/apercus/` (MP4 + JPG), chargés à la demande
  (`preload="none"`).

### 5.5 Front

- Conserver la direction **Pastel** du prototype : fond clair, cartes, accents menthe,
  boutons « touche », héros avec mots surlignés.
- Conserver les fonctions clés : recherche, **aperçu vidéo au survol** (souris) ou au
  toucher (mobile), **modale d'aperçu**, **jeu au hasard**, **bouton son**.
- Ajouter les filtres utiles : année, classe, type.
- Prévoir un **repli** pour les jeux sans aperçu : personnage en pixels dérivé du titre
  (déjà dans le prototype) ou vignette générée.
- Accessibilité : navigation clavier, `:focus-visible`, `aria-live`, modale avec
  `dialog` ou gestion de focus, `prefers-reduced-motion`, contrastes.
- Performance : `preload="none"` sur les vidéos, `poster` systématique, images
  optimisées, pas de JavaScript tiers.

---

## 6. Contrat de données

### 6.1 API publique

```http
GET https://projets.nsi.xyz/api/public/projects?target=jeux
Access-Control-Allow-Origin: *
Cache-Control: public, max-age=60
```

```json
{
  "version": 1,
  "target": "jeux",
  "generatedAt": "2026-11-21T06:48:06.696Z",
  "count": 0,
  "projects": [
    {
      "id": "pub_…",
      "slug": "hidal-game-89ewme",
      "declarationId": "dec_grp_ia0nsi_…",
      "editionId": "ed_ia0nsi_2026",
      "target": "jeux",
      "title": "Hidal’Game",
      "description": "Gestion de métro…",
      "authors": ["Ethan"],
      "classCode": "0NSI-2026",
      "year": "2026-2027",
      "type": "jeu",
      "url": "https://hidal-game.pages.dev",
      "videoUrl": null,
      "thumbnailUrl": null,
      "order": 0,
      "publishedAt": "2026-11-21T…"
    }
  ]
}
```

Champs **publics uniquement**. L'export ne contient ni note, ni nom complet, ni e-mail,
ni identifiant login, ni dépôt privé.

### 6.2 Catalogue local

`site/catalogue.json` doit reprendre les champs publics ci-dessus, plus :

```json
{
  "preview": "media/apercus/hidalgame.mp4",
  "poster": "media/apercus/hidalgame.jpg",
  "son": true
}
```

Le champ `depot` du prototype **ne doit pas** être recopié dans le catalogue public.
La correspondance aperçu ↔ projet doit être **explicite et versionnée** (fichier de
mapping ou nom de fichier dérivé du `slug` stable), jamais déduite du titre.

### 6.3 Règles de publication

- Publication **explicite**, projet par projet, depuis `/admin/publications`.
- Au moins un lien public ou une vignette pour publier.
- Titre obligatoire, au moins un auteur.
- Auteurs : prénoms uniquement, 10 maximum.
- Ordre d'affichage : 0 à 100 000.
- Toute modification d'une fiche déjà publiée met à jour l'export.

---

## 7. Base de mise en page : le prototype « Pastel »

### 7.1 Ce qu'il apporte

- Une identité visuelle claire et adaptée à une galerie de jeux.
- Des cartes avec aperçu vidéo de 15 s, affiche et badge « Aperçu ».
- Un survol qui met la carte en avant et estompe les autres.
- Une modale d'aperçu en grand, utilisable au toucher.
- Un tirage au sort animé (machine à sous).
- Un bouton de son global, mémorisé dans `localStorage`.
- Un repli pixels pour les jeux sans aperçu.
- 22 aperçus déjà produits et un outillage de capture (`outils/apercus`).

### 7.2 Ce qu'il faut corriger ou adapter

- **Polices Google Fonts** : le prototype charge Sora et Plus Jakarta Sans depuis
  Google. La CSP actuelle de `site/_headers` les bloque (`font-src 'self'`). Les
  **auto-héberger** en WOFF2 (licences SIL OFL) ou utiliser des polices système.
- **Données** : `data/jeux.json` contient `depot` (dépôt privé), des auteurs et classes
  vides, et des titres parfois différents de la plateforme. Le catalogue final vient de
  l'API, pas de ce fichier.
- **Aperçus** : 23 refaits, 0 restant. Tous les jeux disposent d'une vidéo dédiée.
- **Année** : le prototype affiche `2026`, la plateforme `2026-2027`. Choisir un
  affichage cohérent.
- **SEO** : le prototype n'a ni `robots.txt`, ni `sitemap.xml`, ni JSON-LD complet.
  Reprendre ceux de `site/`.
- **Accessibilité** : vérifier la modale, le focus, les libellés, le contraste.
- **CSP** : la version statique ne doit plus autoriser `connect-src
  https://projets.nsi.xyz` si elle ne fait plus d'appel API.

### 7.3 Charte des aperçus vidéo

La charte complète est dans [`docs/APERCUS.md`](docs/APERCUS.md). Règles clés :

- **résolution native**, 1080p maximum, jamais d'upscale au-delà du natif ;
- **42 s** pour un gameplay riche, **21 s** pour un gameplay limité/répétitif ;
- **qualité optimale sous 20 Mo** par vidéo (CRF le plus bas possible) ;
- première image : le nom du jeu ou son écran-titre ;
- scènes scriptées, interactions, zooms, interface ; pas de mouvement aléatoire ;
- **rythme humain** : 0,6 à 1,2 s entre une consigne et l'action ; ne pas terminer
  un niveau en quelques secondes ;
- son du jeu, fades audio de 100 ms aux raccords, piste audio unique.

Le Dédale sert de référence : 640×360, 42 s, CRF 20, 18,79 Mo.

---

## 8. Commandes utiles

### Galerie et jeux

```bash
cd ~/Informatique/x.nsi.xyz/jeux.nsi.xyz

# Assembler les 23 instances depuis depots/ (dist/ doit être prêt pour 3 jeux)
node scripts/heberger-jeux.mjs

# Catalogue de production depuis l'API (0 projet tant que rien n'est publié)
node scripts/build-catalogue.mjs

# Catalogue de démonstration pour tester la mise en page (NE PAS DÉPLOYER)
node scripts/build-catalogue.mjs --demo

# Servir localement
python3 -m http.server 8000 --directory site
# http://localhost:8000

# Déployer (après avoir vérifié mode: production dans catalogue.json)
npx wrangler pages deploy site --project-name jeux-nsi-xyz --branch main
```

### Build des trois jeux

```bash
cd depots/projet-32HE-29AB-85HF && npm ci && npm run build   # Forteresse
cd depots/projet-PPCD-E9F3-BPAK && npm ci && npm run build   # La Chasse aux diamants
cd depots/projet-KZAW-5J8M-KPFH && node scripts/build-site.js # Les Éclats d'Aurore
```

### Prototype

```bash
cd ~/Informatique/x.nsi.xyz/jeux.nsi.xyz/github
python3 -m http.server 8000
# http://localhost:8000
```

### Vérifications

```bash
curl -s 'https://projets.nsi.xyz/api/public/projects?target=jeux' | python3 -m json.tool
curl -I https://jeux.nsi.xyz/
```

### Modèle art

```bash
cd ~/Informatique/x.nsi.xyz/art.nsi.xyz
python3 outils/build_static_catalogue.py
cat .github/workflows/publish.yml
```

---

## 9. Conventions

- **Langue** : interface, documentation et commits en **français**.
- **Style de commit** : `feat:`, `fix:`, `chore:`, `docs:`… comme l'historique existant.
- **Pas de framework** pour le front : HTML/CSS/JS natifs, pas de React/Vue/Astro.
- **Pas de build de page** : `site/` doit rester déployable tel quel ; le build ne
  produit que des données (`catalogue.json`, médias, OG).
- **Sécurité** : aucun secret dans le dépôt ; `.env`, `.dev.vars`, `node_modules/` et
  `github/` sont ignorés. Valider les URL (`http`/`https`), utiliser `textContent`,
  éviter `innerHTML` avec des données non maîtrisées.
- **Vie privée** : prénoms seulement ; pas de noms complets, e-mails, notes, identifiants
  login, dépôts privés, captures de comptes.
- **Médias** : aucun fichier de plus de 10 Mo ; compresser les vidéos et images.
- **Droits** : aucune ressource sous copyright non autorisée (images, sons, polices,
  marques).
- **Accessibilité** : clavier, contraste, `prefers-reduced-motion`, libellés explicites.
- **Performance** : pas de requête tierce au chargement ; vidéos à la demande.
- **Ne jamais** modifier `projets.nsi.xyz` depuis ce dépôt : les changements de
  plateforme se font dans son propre dépôt.

---

## 10. Feuille de route

### Fait

1. **Analyser** l'écosystème et valider l'architecture statique.
2. **Récupérer** les 23 dépôts élèves dans `depots/`.
3. **Assembler et déployer** les 23 instances sous `/jeux/<id>/`.
4. **Porter le design Pastel** dans `site/` (polices auto-hébergées, CSP par chemin).
5. **Créer** `build-catalogue.mjs` et `heberger-jeux.mjs`.
6. **Tester** desktop/mobile, survol, modale, liens locaux, absence d'erreur console.
7. **Déployer** la galerie (état « en préparation », catalogue production 0).

### Reste à faire

1. **Publier les 23 projets** depuis `/admin/publications` (action professeur).
   Vérifier ensuite `GET /api/public/projects?target=jeux` : `count` doit valoir 23.
2. **Regénérer les aperçus** qui montrent trop l'interface, avec 15 s de gameplay
   continu et le son quand le jeu en a. Le prototype fournit `outils/apercus/`
   (Playwright + ffmpeg) ; utiliser des chemins absolus.
3. **Améliorer le mapping** API ↔ identifiant local (titres corrigés, nouveautés).
4. **Ajouter** une vignette de repli générée pour les jeux sans aperçu.
5. **Automatiser** : GitHub Action `publish-jeux` + déclenchement depuis
   `projets.nsi.xyz`.
6. **Documenter** : mettre à jour `README.md` et ce fichier.
7. **Optionnel** : vendoriser les CDN des jeux (jsDelivr, unpkg, Google Fonts) ;
   filtres année/classe/type ; page détail par projet.

### Définition de « première galerie terminée »

- Le catalogue contient les projets publiés, avec titre, description, prénoms, classe,
  année et lien de jeu.
- Chaque carte fonctionne : lien, aperçu (ou repli), modale, son.
- La page est responsive, accessible et sans erreur console.
- `robots.txt`, `sitemap.xml`, canonical, OG et JSON-LD sont en place.
- Le site est déployé sur `https://jeux.nsi.xyz` et répond 200.
- Aucune donnée privée ni secret n'est exposé.

---

## 11. Questions ouvertes

1. **Publication** : qui publie les 23 fiches, et faut-il un lot ou projet par projet ?
2. **Aperçus** : lesquels ne conviennent pas ? Faut-il tous les regénérer ou seulement
   ceux qui montrent le menu ? Combien de secondes de gameplay (15 s actuellement) ?
3. **Aetherclash** : jeu complet mono-fichier, conservé dans `data/aetherclash.html`
   et hébergé sous `/jeux/aetherclash/`. Il est traité comme les autres jeux.
4. **CDN** : conserver les CDN externes des jeux (jsDelivr, unpkg, Google Fonts) ou
   vendoriser les bibliothèques et polices ?
5. **Filtres** : année, classe, type, recherche — lesquels garder ?
6. **Détail** : une page par projet ou seulement une modale ?

---

## 12. Règles pour l'agent

- Lire ce fichier, `README.md` et `projets.nsi.xyz/docs/PUBLICATIONS.md` avant d'agir.
- **Une demande = un objectif.** Découper si nécessaire, proposer la plus petite marche.
- **Analyser avant de coder** : vérifier l'état réel (API, fichiers, site en ligne).
- **Tester pour de vrai** : servir le site, ouvrir un navigateur, vérifier les liens,
  les aperçus, le mobile et le clavier. Ne pas se contenter de « ça devrait marcher ».
- **Expliquer en français**, simplement, l'organisation et les choix — pas le code
  ligne à ligne.
- **Aucune action irréversible sans confirmation** : déploiement, publication,
  suppression, force-push.
- **Mettre à jour** `README.md` et `AGENTS.md` quand l'architecture change.
- **Ne pas committer** `github/`, `.env`, `.dev.vars`, `node_modules/`, `dist/`.
- **Ne pas exposer** de données personnelles ni de secret dans un fichier, un commit,
  un prompt ou une réponse.
- En cas de doute sur une donnée ou une publication : **demander**.
