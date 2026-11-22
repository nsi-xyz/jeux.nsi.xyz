# Aperçus vidéo des jeux

Chaque jeu de la galerie a une vidéo de **21 s ou 42 s**, avec le son du jeu quand il en a,
dans `site/media/apercus/`, et une affiche JPG. Les 23 aperçus sont déclarés dans
`donnees/projets.json`. Elles sont produites à partir des dépôts des jeux,
servis en local et pilotés par un navigateur sans écran (Playwright).

## Prérequis

- Node 18 ou plus, avec Playwright et son Chromium : `npm i -g playwright && npx playwright install chromium`
- `ffmpeg` et Python 3 avec Pillow (pour la planche de contrôle)
- les dépôts `projet-XXXX-XXXX-XXXX` clonés côte à côte dans un même dossier

Deux jeux se construisent avant d'être capturés :

```bash
cd projet-32HE-29AB-85HF && npm ci && npx vite build   # Forteresse → dist/
cd projet-PPCD-E9F3-BPAK && npm ci && npx vite build   # La Chasse aux diamants → dist/
```

## Refaire tous les aperçus

```bash
JEUX=~/Informatique/x.nsi.xyz/jeux.nsi.xyz/sources/depots bash scripts/apercus/capturer-tout.sh
python3 scripts/apercus/planche.py scripts/apercus/images controle.png nectar-rush forteresse
bash scripts/apercus/encoder.sh forteresse 145   # 145 = dernière image gardée (facultatif)
```

La planche montre six images par jeu : regarde-la avant d'encoder, et coupe la vidéo
(second argument d'`encoder.sh`) si le personnage meurt ou si le jeu repart sur un menu.
Le dossier `scripts/apercus/images/` n'est pas versionné.

## Ajouter un jeu

1. Ajouter le jeu dans `donnees/projets.json` et son dépôt dans `sources/associations.json`.
2. Ajouter une ligne `run <id> <dossier du jeu>` dans `capturer-tout.sh`, avec les réglages ci-dessous.
3. Capturer, contrôler, encoder, puis renseigner `preview` et `poster` dans `donnees/projets.json`.

## Réglages de `capture.js`

| Variable | Rôle |
| --- | --- |
| `MODE` | `shot` : photos en temps réel (jeux 2D, pages HTML) · `clock` : horloge simulée image par image (3D) · `raf` : comme `clock`, pour les jeux qui n'acceptent pas l'horloge simulée |
| `GL=0` | désactive le rendu 3D logiciel (plus rapide pour les jeux sans WebGL) |
| `FRAMES` | nombre d'images, 450 par défaut (15 s à 30 i/s) |
| `PRE` | images jouées mais pas enregistrées au début (pour sauter une intro) |
| `STEPS` | scénario, étapes séparées par `;` : `f20` attendre 20 images · `c:texte` cliquer sur le bouton dont le texte correspond (expression régulière) · `k:Enter` appuyer sur une touche · `t:texte` taper dans le premier champ · `m:x,y` cliquer à une position · `auto` passer au pilote automatique |
| scénario | 4e argument de `capture.js` : un module JavaScript qui pilote tout le jeu, comme `scenarios/chasse-diamants.js` |
| `PLAY` | pilote une fois en jeu : `forward` tout droit · `shoot` tout droit en tirant · `explore` tout droit en sautant et en interagissant · `left-attack` vers la gauche en frappant · `dodge` pas de côté en tirant · `topdown` vue de dessus, z q s d et tir à la souris (sans la touche « a ») |
| `NOLOOK=1` | fige la caméra des jeux à la première personne (la souris ne fait plus tourner la vue) ; `NOLOOK=y` la laisse tourner à l'horizontale seulement |
| `RETRY` | texte du bouton qui relance après une défaite (expression régulière) : il est cliqué à chaque fois, et l'image est notée dans le journal pour couper l'écran de défaite |
| `AVOID` | texte des boutons à ne jamais cliquer |
| `ENTRY` | page à ouvrir si ce n'est pas `index.html` |
| `SOUND=0` | ne pas enregistrer le son |
| `LS` | entrées à mettre dans le `localStorage` du jeu avant son chargement, `clé=valeur;clé=valeur` |
| `CSS` | CSS ajouté à la page du jeu (par exemple pour masquer un panneau) |

## Le son

`audiohook.js` est injecté dans la page avant le jeu. Il remplace les `AudioContext` du jeu par un
seul `OfflineAudioContext`, rendu morceau par morceau : en temps réel tant que le temps du jeu
s'écoule normalement, puis exactement 1/30 s par image quand la capture avance image par image.
Le son reste donc calé sur la vidéo, même pour les jeux 3D capturés très lentement. Les éléments
`<audio>` (musiques en fichiers) sont décodés et joués dans ce même contexte.

`encoder.sh` ajoute le son à la vidéo s'il n'est pas silencieux et égalise son volume d'un jeu à
l'autre. Il faut alors mettre `"son": true` au jeu dans `donnees/projets.json` : le site affiche le
bouton de son que pour ces jeux.

Sans `STEPS` ni `PLAY`, le pilote clique sur les boutons du type « Jouer », « Commencer »,
« Facile »…, puis envoie des touches fléchées, espace et clics.
