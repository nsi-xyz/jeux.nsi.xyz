#!/bin/bash
# Transforme les images et le son d'un aperçu en vidéo (avec le son s'il y en a) et en affiche.
# usage : bash scripts/apercus/encoder.sh <id> [dernière image à garder]
# Si le jeu a du son, ajouter "son": true à ce jeu dans donnees/projets.json (le script le signale).
cd "$(dirname "$0")" || exit 1
ID="${1:?id du jeu}"; DIR="images/$ID"; WAV="images/$ID.wav"; DEST=../../media/apercus
N=$(ls "$DIR"/*.jpg | wc -l); LAST="${2:-$((N - 1))}"; DUR=$(echo "scale=3; ($LAST + 1) / 30" | bc)
AUDIO=(-an); HAS=non
if [ -f "$WAV" ]; then
  MAX=$(ffmpeg -hide_banner -t "$DUR" -i "$WAV" -af volumedetect -f null - 2>&1 | sed -n 's/.*max_volume: \(-*[0-9.]*\) dB/\1/p')
  if [ -n "$MAX" ] && [ "$(echo "$MAX > -55" | bc)" = 1 ]; then
    AUDIO=(-i "$WAV" -af "atrim=0:$DUR,loudnorm=I=-20:TP=-2:LRA=11,aresample=44100" -c:a aac -b:a 96k -ac 2 -t "$DUR"); HAS=oui
  fi
fi
ffmpeg -y -loglevel error -framerate 30 -i "$DIR/%04d.jpg" "${AUDIO[@]:0:2}" -frames:v $((LAST + 1)) -vf "scale=640:360:flags=lanczos" \
  -c:v libx264 -pix_fmt yuv420p -crf 27 -preset slow "${AUDIO[@]:2}" -movflags +faststart "$DEST/$ID.mp4"
ffmpeg -y -loglevel error -i "$DIR/$(printf '%04d' $((LAST * 62 / 100))).jpg" -vf "scale=640:360:flags=lanczos" -q:v 5 "$DEST/$ID.jpg"
echo "$DEST/$ID.mp4 : $DUR s, son : $HAS"
