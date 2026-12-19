# Charte des aperçus vidéo

> Règles de production des vidéos de la galerie `jeux.nsi.xyz`.
> Dernière mise à jour : 19 décembre 2026 (aperçus des jeux du prof et portages, son et déplacements réels).

## 1. Résolution

- **Résolution native d'abord.** On capture et on encode à la résolution réelle du
  rendu du jeu.
- **1080p maximum.** Si le jeu rend nativement en 1920×1080 (canvas plein écran,
  WebGL à la taille de la fenêtre, interface DOM), on produit du 1080p.
- **Jamais d'upscale au-delà du natif.** Un jeu qui rend en 640×360 reste en
  640×360 ; un jeu en 1280×720 reste en 720p. On ne fabrique pas du 1080p artificiel.
- La résolution native est vérifiée dans le code : attributs `<canvas>`, appels
  `canvas.width/height`, `renderer.setSize`, `devicePixelRatio`, CSS.

## 2. Durée

- **42 s** pour un gameplay riche : plusieurs scènes, interactions, univers,
  mécaniques différentes.
- **21 s** pour un gameplay limité ou répétitif : arcade simple, vagues, duel
  tour par tour, runner, puzzle.
- On préfère **21 s bien remplies** à 42 s de remplissage.

## 3. Qualité et poids

- **Qualité optimale sous 20 Mo par vidéo.**
- On encode en H.264 (CRF) et on choisit le CRF le plus bas qui reste sous 20 Mo.
- Exemple Le Dédale, 640×360, 42 s :
  - CRF 18 → 24,0 Mo (trop lourd) ;
  - **CRF 20 → 18,79 Mo** (retenu) ;
  - CRF 27 → 3,73 Mo (version légère précédente).
- En 1080p, viser un débit moyen qui tient dans 20 Mo :
  - 42 s → ≈ 3,8 Mbit/s maximum ;
  - 21 s → ≈ 7,6 Mbit/s maximum.
- Cloudflare Pages accepte 25 MiB par fichier ; la limite de 20 Mo est notre
  contrainte de qualité/sobriété, pas celle de l'hébergeur.

## 4. Contenu

- **Première image** : afficher clairement le nom du jeu, si possible via son
  écran-titre ou son interface réelle.
- **Scènes variées** : montrer les lieux, les interactions, les objets, les menus,
  les ennemis, les mécaniques. Les coupes entre scènes sont autorisées.
- **Zooms et gros plans** autorisés : interface, objet, monstre, carte, barre de
  progression, etc.
- **Aucun pilotage aléatoire** : chaque plan est scripté à partir du code du jeu.
- **Rythme humain** : laisser environ 0,6 à 1,2 s entre l'apparition d'une consigne
  et l'action. Ne jamais enchaîner les réponses ou terminer un niveau en quelques
  secondes : le spectateur doit voir le temps de réflexion.
- **Son du jeu** conservé ; pas de musique ajoutée.
- **Raccords audio** : fades de 100 ms au début et à la fin de chaque plan, audio
  assemblé en une seule piste continue (évite les clics AAC).
- **Accessibilité** : éviter les flashes violents, conserver un contraste lisible.

## 5. Audit des résolutions

| Jeu | Rendu natif | Sortie | Durée proposée |
|---|---|---|---|
| Le Dédale | canvas 640×360 | **640×360** | **42 s** (fait) |
| Nectar Rush | canvas 960×680 | **960×680** | 21 s |
| Les Clairières perdues | canvas 768×528 | **768×528** | 21 s |
| Da Nang 65 | plein écran 1080p | **1080p** | 42 s (fait) |
| Pax Francia | DOM 1080p + carte 1400×700 | **1080p** | 42 s (fait) |
| Ligue 042 | DOM + petits canvas | **1440×900** | 42 s (fait) |
| Tout Sauf | DOM / CSS 3D | **1080p** | 21 s |
| Wildlife Attack | DOM / CSS | **1080p** | 21 s |
| Légende 9 | DOM + canvas 900×620×dpr | **1080p** | 42 s (fait) |
| Hidal’Game | Three.js plein écran | **1080p** | 42 s (fait) |
| Forteresse | Babylon.js plein écran | **1080p** | 42 s (fait) |
| Speed Run | Three.js plein écran | **1080p** | 21 s |
| Secteur 6 | Three.js plein écran | **1080p** | 42 s (fait) |
| Dernière Ligne | Three.js plein écran | **1080p** | 42 s (fait) |
| Time Breaker | Three.js plein écran | **1080p** | 42 s (fait) |
| World War Like 1 | Three.js plein écran | **1080p** | 42 s (fait) |
| Arène tactique | Three.js plein écran | **1080p** | 42 s (fait) |
| Les Éclats d’Aurore | Three.js plein écran | **1080p** | 42 s (fait) |
| La Chasse aux diamants | Three.js plein écran | **1080p** | 42 s (fait) |
| Aetherclash | Three.js / interface | **1080p** | 21 s (interface + combat) |
| Crimson Keep | plein écran / DOM | **1080p** | 42 s (fait) |
| Le Dernier Rempart | Three.js plein écran | **1080p** | 21 s (vagues) |
| Arène Néon | Canvas 2D + DOM | **1440×900** | 42 s (fait) |

Les durées sont une **proposition** : elles seront ajustées après avoir joué chaque
jeu et repéré ses moments forts.

## 6. Procédé de production

1. Lire le code du jeu : contrôles, carte, objets, menus, conditions de victoire.
2. Identifier 3 à 8 moments forts (interface, exploration, interaction, combat, fin).
3. Écrire un scénario dans `scripts/apercus/scenarios/<jeu>.js` (graine fixe, téléportations,
   interactions, caméra).
4. Capturer chaque plan à la résolution native, avec le son.
5. Assembler : fades audio de 100 ms, piste audio unique, encodage sous 20 Mo.
6. Extraire l'affiche depuis l'écran-titre.
7. Mettre à jour le champ `preview` (et `poster`) de `donnees/projets.json` si le
   nom du fichier diffère de `<id>.mp4`.
8. Déployer et vérifier la vidéo en ligne.

## 7. État

| Jeu | État | Fichier | Poids |
|---|---|---|---|
| Le Dédale | ✅ 42 s, 640×360, CRF 20 | `le-dedale-42s-v3.mp4` | 18,79 Mo |
| Nectar Rush | ✅ 21 s, 960×680, CRF 12 | `nectar-rush-21s.mp4` | 1,64 Mo |
| Les Clairières perdues | ✅ 21 s, 768×528, CRF 12 | `clairieres-perdues-21s.mp4` | 1,84 Mo |
| Wildlife Attack | ✅ 21 s, 1920×1080, CRF 10 | `wildlife-attack-21s.mp4` | 2,57 Mo |
| Tout Sauf | ✅ 21 s, 1920×1080, CRF 10, rythme humain | `tout-sauf-21s-v2.mp4` | 1,77 Mo |
| Speed Run | ✅ 21 s, 1920×1080, CRF 10 | `speed-run-21s.mp4` | 13,89 Mo |
| Le Dernier Rempart | ✅ 21 s, 1400×868 natif, CRF 10 | `dernier-rempart-21s.mp4` | 10,48 Mo |
| Aetherclash | ✅ 21 s, 1920×1080, CRF 10, menu + combat | `aetherclash-21s.mp4` | 19,59 Mo |
| Hidal’Game | ✅ 42 s, 1920×1080, CRF 24, bilan + ville + plan + élection | `hidalgame-42s.mp4` | 19,07 Mo |
| Forteresse | ✅ 42 s, 1920×1080, CRF 24, accueil + combat + Sanctuaire + atelier | `forteresse-42s.mp4` | 11,68 Mo |
| Pax Francia | ✅ 42 s, 1920×1080, CRF 16, carte + ORBIS + bilan | `pax-francia-42s.mp4` | 3,53 Mo |
| Secteur 6 | ✅ 42 s, 1920×1080, CRF 18, accueil + match + scoreboard | `secteur6-42s.mp4` | 11,77 Mo |
| Time Breaker | ✅ 42 s, 1920×1080, CRF 23, 4 époques et chrono-bracelet | `time-breaker-42s.mp4` | 19,01 Mo |
| Crimson Keep | ✅ 42 s, 1920×1080, CRF 18, draft + deux combats + récompense | `crimson-keep-42s.mp4` | 14,90 Mo |
| Les Éclats d’Aurore | ✅ 42 s, 1920×1080, CRF 18, camp + archipel + sanctuaire | `eclats-aurore-42s.mp4` | 18,00 Mo |
| Arène tactique | ✅ 42 s, 1920×1080, CRF 18, menu + achat + manche + victoire | `arene-tactique-42s.mp4` | 16,85 Mo |
| Dernière Ligne | ✅ 42 s, 1920×1080, CRF 20, titre + lobby + vague 1 + entracte | `derniere-ligne-42s.mp4` | 16,73 Mo |
| La Chasse aux diamants | ✅ 42 s, 1920×1080, CRF 30, titre + caverne + 7 diamants + fin | `chasse-diamants-42s.mp4` | 16,94 Mo |
| Légende 9 | ✅ 42 s, 1920×1080, CRF 16, carrière + coup franc + passe | `legende9-42s.mp4` | 9,64 Mo |
| World War Like 1 | ✅ 42 s, 1920×1080, CRF 18, titre + assaut + menu + combat | `worldwarlike1-42s.mp4` | 10,74 Mo |
| Arène Néon | ✅ 42 s, 1440×900, CRF 14, titre + héros + carte + combat + marchand | `arene-neon-42s.mp4` | 11,46 Mo |
| Ligue 042 | ✅ 42 s, 1440×900, CRF 14, accueil + athlète + 3 points + dunk | `ligue042-42s.mp4` | 6,68 Mo |
| Da Nang 65’ | ✅ 42 s, 1920×1080, CRF 21, menu + défense + napalm + minigun HH-3 | `danang65-42s.mp4` | 16,48 Mo |

## 8. Jeux de l’enseignant et classiques revisités (19 décembre 2026)

Aperçus 1280×720, 25 i/s, H.264 CRF 21, AAC 128 kb/s (sauf Hexa Chute, muet),
capturés en temps réel avec Google Chrome et Playwright (accélération GPU), avec
le son réel du jeu. Le son est capté dans la page par un `AudioContext` réel
partagé et un `ScriptProcessorNode` (`scripts/apercus/audiohook-temps-reel.js`),
puis calé sur l’image grâce à un flash magenta et un bip de 2 kHz placés au début
de la prise, avant découpe et normalisation (`loudnorm` I=-18, TP=-1,5 dB).
Les noms suivent `<id>-21s.mp4` dans `site/media/apercus/`.

| Jeu | Contenu | Fichier | Durée | Poids | Son |
|---|---|---|---|---:|---|
| Avignon Karts | départ et course dans les rues d’Avignon | `avignon-karts-21s.mp4` | 21 s | 11,7 Mo | oui |
| Bumper Balls | manches dans la colline | `bumper-balls-21s.mp4` | 21 s | 5,7 Mo | oui |
| Hexa Chute | compte à rebours, dalles qui cèdent | `fall-guys-21s.mp4` | 21 s | 8,5 Mo | non (jeu sans audio) |
| Paintball 3D | village de Noël, tirs, éliminations, cadeaux | `paintball-3d-21s.mp4` | 21 s | 12,1 Mo | oui |
| Riposte: Frontline | combat FPS en solo, déplacements et tirs des bots | `riposte-21s.mp4` | 21 s | 12,2 Mo | oui |
| OpenFront | choix du point de départ, expansion territoriale | `openfront-21s.mp4` | 21 s | 2,0 Mo | oui |
| QuakeJS | combat dans l’arène Q3DM1 | `quakejs-21s.mp4` | 21 s | 12,5 Mo | oui |

- `son: true` est renseigné pour les six aperçus qui ont une piste audio :
  la galerie les démarre toujours muets et affiche le bouton de son.
- **Hexa Chute** n’a aucun son dans sa version en production (aucun
  `AudioContext`, aucun fichier audio) : son aperçu reste donc muet et sans
  bouton de son.
- **ORBIS** et **iStonks** n’ont plus d’aperçu vidéo : leur entrée conserve
  seulement `poster` (capture JPG) et `preview` a été retiré.
- **Paintball 3D** et **Riposte: Frontline** sont joués par l’algorithme des bots
  du jeu (mêmes entrées que les adversaires) : déplacements, visée et tirs réels.
- **QuakeJS** est joué avec des déplacements, virages, strafes, sauts et tirs
  dans l’arène (bot natif côté moteur Quake III non réutilisable en JS).
- **OpenFront** est capturé avec le son activé : l’application web démarre à
  volume maître 0 par défaut ; la prise injecte `settings.audio.master = 0.9`
  et `settings.audio.resetVersion = 1` dans le `localStorage`.
