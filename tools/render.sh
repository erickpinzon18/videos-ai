#!/usr/bin/env bash
# Render final de un episodio: video 1080x1920 30 fps con audio + portada + QA + limpieza de temporales.
# Uso: tools/render.sh <slug> [crf=18]
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SLUG="${1:?uso: tools/render.sh <slug> [crf]}"
CRF="${2:-18}"
OUT="$ROOT/out/$SLUG"
mkdir -p "$OUT" "$ROOT/.tmp"
# Remotion deja bundles enormes en el temporal y nunca los borra: los confinamos a .tmp del proyecto
export TMPDIR="$ROOT/.tmp/"

FREE=$(df -g "$ROOT" | awk 'NR==2{print $4}')
echo "Disco libre: ${FREE} GB"
[ "$FREE" -lt 3 ] && { echo "Menos de 3 GB libres: corre tools/clean-tmp.sh o libera espacio"; exit 1; }
[ -f "$ROOT/public/ep/$SLUG/audio.wav" ] || echo "Aviso: falta public/ep/$SLUG/audio.wav (corre tools/mix.sh $SLUG)"

cd "$ROOT"
npx remotion render src/index.ts "Ep-$SLUG" "$OUT/video.mp4" --codec h264 --crf "$CRF" --audio-codec aac --audio-bitrate 192k
npx remotion still src/index.ts "Cover-$SLUG" "$OUT/cover.png"
python3 tools/qa.py "$OUT/video.mp4" "$OUT/qa"
bash tools/clean-tmp.sh >/dev/null
echo
echo "Listo: $OUT/video.mp4  ·  $OUT/cover.png  ·  QA en $OUT/qa/report.md"
