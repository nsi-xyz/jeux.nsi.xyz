#!/bin/bash
# Refait les images de tous les aperçus. Les dépôts des jeux doivent être clonés côte à côte dans $JEUX.
# usage : JEUX=sources/depots bash scripts/apercus/capturer-tout.sh   (images dans scripts/apercus/images/<id>/)
cd "$(dirname "$0")" || exit 1
J="${JEUX:?indiquer dans JEUX le dossier qui contient les dépôts projet-XXXX-XXXX-XXXX}"
OUT=images; mkdir -p "$OUT"
run() { timeout "${TMO:-900}" node capture.js "$1" "$2" "$OUT" $3 > "$OUT/$1.log" 2>&1; echo "$1 : code $?, $(ls "$OUT/$1" 2>/dev/null | grep -c jpg) images"; }

# jeux 2D ou en pages HTML : photos horodatées en temps réel
GL=0 MODE=shot run nectar-rush "$J/projet-TE5T-9NCP-HYQK"
GL=0 MODE=shot run legende-9 "$J/projet-7T32-G2JS-P9SJ/public"
GL=0 MODE=shot run pax-francia "$J/projet-AJEF-TJKD-PG5A"
GL=0 MODE=shot STEPS='f30;c:non, jouer en bleu;f12;c:^jouer;f15;auto' run ligue-042 "$J/projet-D24X-YYHY-W9WA"
FRAMES=600 PLAY=topdown GL=0 MODE=shot STEPS='f60;c:^jouer$;f10;c:^commencer;f30;auto' run da-nang-65 "$J/projet-G332-ESCJ-6YV3"
GL=0 MODE=shot run tout-sauf "$J/projet-MUEV-Y3KZ-TG3P"
GL=0 MODE=shot STEPS='f30;c:nouvelle partie;f10;c:^facile;f8;c:putois;c:panda;c:bélier;c:taureau;c:antilope;c:^.{0,3}lion;c:aigle;c:valider;f380' run wildlife-attack "$J/projet-R556-8AMY-GVC7"
GL=0 MODE=shot PRE=200 STEPS='f215;c:^jouer$;f20;c:incarner;f25;auto' run crimson-keep "$J/projet-TM5P-GYZU-T55P"
GL=0 MODE=shot STEPS='f30;c:^jouer;f12;c:^survie;f15;m:490,280;f8;m:490,280;f8;k:Enter;f10;auto' run arene-neon "$J/projet-ZQPA-PVHN-PC7N"
GL=0 MODE=shot run clairieres-perdues "$J/projet-NRRZ-QXAW-XRMM"
NOLOOK=1 PLAY=explore GL=0 MODE=shot run le-dedale "$J/projet-5KNU-E5SK-86JU"

# jeux 3D : rendu image par image avec une horloge simulée (lent sans carte graphique)
FRAMES=600 NOLOOK=1 PLAY=dodge RETRY='^reprendre la salle' AVOID='nouvelle campagne' MODE=clock run forteresse "$J/projet-32HE-29AB-85HF/dist"
PLAY=forward MODE=clock run speed-run "$J/projet-5FBG-RG7W-VR8Q"
NOLOOK=1 PLAY=shoot MODE=clock TMO=1200 STEPS='f40;c:^jouer;f15;m:940,420;f15;auto' run secteur-6 "$J/projet-7H3R-Y3K2-6PYS"
NOLOOK=1 PLAY=explore MODE=clock PRE=170 run time-breaker "$J/projet-EVDD-HE2U-MHNN"
FRAMES=600 NOLOOK=1 PLAY=shoot RETRY='^commencer la campagne$' MODE=clock run world-war-like-1 "$J/projet-G4QE-7E7V-BWWF"
LS='mandat-tutoriel=vu;mandat-son=oui' CSS='#demo{display:none!important}' MODE=raf TMO=2400 STEPS='f40;c:^présentation;f4;c:un réseau qui tourne;f8;c:^×2$;f100;k:1;f70;k:1;f80;k:1;f60;k:p;f40' run hidalgame "$J/projet-ZG8A-PT89-EWME"
PLAY=left-attack MODE=clock run dernier-rempart "$J/projet-UY44-XYQB-DMSW"
NOLOOK=1 PLAY=shoot GL=0 MODE=clock TMO=1500 STEPS='f40;c:commencer;f20;auto' run derniere-ligne "$J/projet-9M9Y-U28R-9REU"
NOLOOK=1 PLAY=shoot MODE=raf TMO=1500 run arene-tactique "$J/projet-HRVB-2FQR-R9TW/public"
NOLOOK=1 PLAY=explore MODE=raf TMO=3000 STEPS='f25;t:Aube;c:créer mon personnage;f20;c:entrer dans le monde;f25;auto' run eclats-aurore "$J/projet-KZAW-5J8M-KPFH"
NOLOOK=y GL=0 MODE=clock TMO=6000 run chasse-diamants "$J/projet-PPCD-E9F3-BPAK/dist" scenarios/chasse-diamants.js
