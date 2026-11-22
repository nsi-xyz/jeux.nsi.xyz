# jeux.nsi.xyz

Galerie publique des jeux et applications web des élèves de spécialité NSI
(terminale), pendant de [`art.nsi.xyz`](https://art.nsi.xyz) pour les images de
première.

- Site **statique** : HTML, CSS et JavaScript natifs, sans framework.
- Hébergement : **Cloudflare Pages**, projet `jeux-nsi-xyz`, domaine `jeux.nsi.xyz`.
- Contenu **piloté depuis [`projets.nsi.xyz`](https://projets.nsi.xyz)** :
  les fiches sont publiées une par une depuis `/admin/publications`.
- Chaque jeu est **hébergé localement** sous `/jeux/<id>/` pour éviter les liens
  cassés ; les aperçus vidéo sont dans `media/apercus/`.

## État actuel

- Les **23 dépôts élèves** sont clonés dans `depots/` (ignoré par Git).
- Les **23 instances** sont assemblées dans `site/jeux/` et déployées sur
  `https://jeux.nsi.xyz/jeux/<id>/`.
- Le design « Pastel » est en production ; les polices Sora et Plus Jakarta Sans
  sont auto-hébergées.
- L'API renvoie **0 projet publié** : la galerie affiche « La galerie se prépare »
  tant que le professeur n'a pas publié les fiches depuis `projets.nsi.xyz`.
- Aetherclash est un **jeu complet mono-fichier** (interface, collection, moteur de
  combat temps réel contre l'IA), conservé dans `data/aetherclash.html`.

## Structure

| Chemin | Rôle |
|---|---|
| `site/index.html` | Galerie publique (design Pastel) |
| `site/assets/css/style.css` | Styles de la galerie |
| `site/assets/js/app.js` | Cartes, survol vidéo, modale, tirage au sort, son |
| `site/assets/fonts/` | Sora + Plus Jakarta Sans (WOFF2, auto-hébergées) |
| `site/catalogue.json` | Catalogue généré depuis l'API (production) |
| `site/media/apercus/` | Aperçus vidéo MP4 + affiches JPG |
| `site/jeux/<id>/` | Instances des jeux (générées, ignorées par Git) |
| `site/_headers` | CSP stricte galerie + CSP permissive `/jeux/*` |
| `site/robots.txt`, `site/sitemap.xml` | Indexation |
| `scripts/heberger-jeux.mjs` | Assemble les jeux depuis `depots/` |
| `scripts/build-catalogue.mjs` | Génère `site/catalogue.json` depuis l'API |
| `depots/` | Dépôts privés des élèves (ignoré par Git) |
| `github/` | Prototype Pastel, clone privé (ignoré par Git) |
| `data/aetherclash.html` | Jeu Aetherclash complet (mono-fichier, CSS inline) |

## Développement local

```bash
# 1. Récupérer les dépôts élèves (une fois)
gh repo list nsi-xyz-projets --limit 100 --json name --jq '.[].name' \
  | grep '^projet-' | xargs -P 4 -I{} gh repo clone nsi-xyz-projets/{} depots/{} -- --depth 1

# 2. Construire les trois jeux qui ont une étape de build
cd depots/projet-32HE-29AB-85HF && npm ci && npm run build && cd ../..
cd depots/projet-PPCD-E9F3-BPAK && npm ci && npm run build && cd ../..
cd depots/projet-KZAW-5J8M-KPFH && node scripts/build-site.js && cd ../..

# 3. Assembler les instances
node scripts/heberger-jeux.mjs

# 4. Générer le catalogue
node scripts/build-catalogue.mjs          # production (API)
node scripts/build-catalogue.mjs --demo   # démo : 23 jeux du prototype, NE PAS DÉPLOYER

# 5. Servir
python3 -m http.server 8000 --directory site
# http://localhost:8000
```

## Aperçus vidéo

Charte complète : [`docs/APERCUS.md`](docs/APERCUS.md).

- résolution **native**, 1080p maximum, jamais d'upscale au-delà du natif ;
- **42 s** pour un gameplay riche, **21 s** pour un gameplay limité ou répétitif ;
- **qualité optimale sous 20 Mo** par vidéo ;
- première image : écran-titre ou interface avec le nom du jeu ;
- scènes variées, interactions, zooms, interface ; son du jeu conservé ;
- rythme humain : 0,6 à 1,2 s entre une consigne et l'action, jamais un niveau
  terminé en quelques secondes.

Les aperçus sont produits à partir du code des jeux, servis en local et pilotés par
Playwright. L'outillage du prototype est dans `github/outils/apercus/` :

```bash
cd github/outils/apercus
GL=0 MODE=shot FRAMES=450 PRE=70 SOUND=1 \
  STEPS='f40;t:NSI;f6;m:477,372;f10;auto' \
  node capture.js nectar-rush /chemin/absolu/depots/projet-TE5T-9NCP-HYQK /tmp/captures
```

Puis encoder en 15 s avec ffmpeg (H.264 + AAC) et déposer le MP4 et le JPG dans
`site/media/apercus/`. Le son est conservé quand le jeu en a ; les vidéos doivent
montrer du **gameplay continu**, pas seulement le menu.

## Publication

1. Ouvrir `https://projets.nsi.xyz/admin/publications`.
2. Corriger la fiche publique (titre, pitch, prénoms, classe, année, liens).
3. Cliquer sur **Publier**.
4. Regénérer le catalogue et déployer :

```bash
node scripts/build-catalogue.mjs
npx wrangler pages deploy site --project-name jeux-nsi-xyz --branch main
```

L'API `GET /api/public/projects?target=jeux` sert de source de vérité ; le build ne
publie jamais un projet non publié côté plateforme.

## Confidentialité

- Prénoms uniquement, jamais de nom complet, e-mail, note ou identifiant login.
- Aucun dépôt privé (`depot`) dans `catalogue.json`.
- Les dépôts élèves et le prototype sont ignorés par Git.

## Limites

- Pas encore de GitHub Action `publish-jeux` : le déploiement est manuel.
- Les aperçus du prototype sont en cours de remplacement ; certains montrent encore
  le menu.
- Trois jeux chargent des CDN externes (jsDelivr, unpkg, Google Fonts), autorisés par
  la CSP `/jeux/*`.
- Pas encore de page détail par projet ni de filtres année/classe.
