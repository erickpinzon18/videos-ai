#!/usr/bin/env bash
# Render final de un episodio. Genera en out/<slug>/:
#   video-voz.mp4        voz (la tuya o la de Apple) + música de fondo + efectos   ← el principal
#   video-musica.mp4     sin voz: la música suena como canción (para usar con audio en tendencia o sin narración)
#   video-sin-audio.mp4  mudo (para ponerle tu propio audio en CapCut/TikTok)
#   cover.png            portada · qa/report.md revisión automática
#   capcut/              capas separadas para editar (ver tools/export-capcut.sh)
#
# Uso: tools/render.sh <slug> [--sin-capcut] [--crf 18] [--musica cancion.mp3]
#   La música de video-musica.mp4 es la elegida en tools/mix.sh, o la que pases con --musica (archivo en public/music/).
#   Antes de renderizar corre tools/validar.mjs y se detiene si hay errores (--forzar para renderizar de todos modos).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SLUG="${1:?uso: tools/render.sh <slug> [--sin-capcut] [--crf N] [--musica archivo]}"; shift
CRF=18; CAPCUT=1; MUSICA=""; FORZAR=0
while [ $# -gt 0 ]; do
  case "$1" in
    --sin-capcut) CAPCUT=0 ;;
    --crf) CRF="$2"; shift ;;
    --musica) MUSICA="$2"; shift ;;
    --forzar) FORZAR=1 ;;
    *) echo "Opción desconocida: $1"; exit 1 ;;
  esac
  shift
done
OUT="$ROOT/out/$SLUG"
mkdir -p "$OUT" "$ROOT/.tmp"
# Remotion deja bundles enormes en el temporal y nunca los borra: los confinamos a .tmp del proyecto
export TMPDIR="$ROOT/.tmp/"

FREE=$(df -g "$ROOT" | awk 'NR==2{print $4}')
echo "Disco libre: ${FREE} GB"
[ "$FREE" -lt 3 ] && { echo "Menos de 3 GB libres: corre tools/clean-tmp.sh o libera espacio"; exit 1; }
[ -f "$ROOT/public/ep/$SLUG/audio.wav" ] || echo "Aviso: falta public/ep/$SLUG/audio.wav (corre tools/importar-voz.sh o tools/voz-apple.sh)"

cd "$ROOT"
rm -f "$OUT/video.mp4" # nombre anterior
echo "0/4 Validación (brazos que atraviesan el cuerpo, textos que tapan caras o se enciman)"
if ! node tools/validar.mjs "$SLUG"; then
  if [ "$FORZAR" = 1 ]; then echo "  Hay errores (ver out/$SLUG/validacion.md); sigo por --forzar"
  else echo "Hay errores: corrígelos (out/$SLUG/validacion.md) o usa --forzar"; exit 1; fi
fi
echo "1/4 Video con voz"
npx remotion render src/index.ts "Ep-$SLUG" "$OUT/video-voz.mp4" --codec h264 --crf "$CRF" --audio-codec aac --audio-bitrate 192k --log error
DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT/video-voz.mp4")

echo "2/4 Versiones sin audio y con música"
ffmpeg -v error -y -i "$OUT/video-voz.mp4" -map 0:v -c:v copy "$OUT/video-sin-audio.mp4"
if [ -z "$MUSICA" ]; then
  MUSIC="ambient-pad.wav"
  [ -f "public/ep/$SLUG/mix.env" ] && source "public/ep/$SLUG/mix.env"
  MUSICA="${MUSIC:-ambient-pad.wav}"
fi
M="public/music/$MUSICA"
if [ -f "$M" ]; then
  # la canción a volumen completo (-14 LUFS), en bucle hasta el final, con fundidos
  ffmpeg -v error -y -i "$OUT/video-voz.mp4" -stream_loop -1 -i "$M" -map 0:v -map 1:a -c:v copy \
    -af "afade=t=in:d=0.4,afade=t=out:st=$(python3 -c "print(max(0,$DUR-2))"):d=2,loudnorm=I=-14:TP=-1.0:LRA=11" \
    -t "$DUR" -c:a aac -b:a 192k "$OUT/video-musica.mp4"
else
  echo "  (sin video-musica.mp4: no encuentro $M)"
fi

echo "3/4 Portada y revisión"
npx remotion still src/index.ts "Cover-$SLUG" "$OUT/cover.png" --log error
python3 tools/qa.py "$OUT/video-voz.mp4" "$OUT/qa" | tail -4

if [ "$CAPCUT" = 1 ]; then
  echo "4/4 Capas para CapCut"
  bash tools/export-capcut.sh "$SLUG" --musica "$MUSICA"
fi
bash tools/clean-tmp.sh >/dev/null
echo
echo "Listo en out/$SLUG/:"
ls -1 "$OUT" | grep -vE "^(stills|qa)$" | sed 's/^/  /'
[ -f "episodes/$SLUG/.voz-apple" ] && echo "  (voz de Apple: sólo uso personal/no comercial. Graba la tuya con tools/importar-voz.sh)"
true
