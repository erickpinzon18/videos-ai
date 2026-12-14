#!/usr/bin/env bash
# Exporta el episodio en capas separadas para editarlo en CapCut (o Premiere, DaVinci, iMovie):
#   out/<slug>/capcut/
#     video-sin-subtitulos.mp4   animación limpia, sin texto de subtítulos ni audio
#     subtitulos.srt             subtítulos editables (CapCut: Texto → Importar subtítulos / arrastrar el .srt)
#     voz.wav                    tu voz limpia y nivelada
#     musica.wav                 la música completa (bájale el volumen en CapCut a tu gusto)
#     efectos.wav                efectos de sonido en su lugar exacto
#     portada.png                portada
# Todas las pistas empiezan en 0 y duran lo mismo que el video: se alinean solas.
#
# Uso: tools/export-capcut.sh <slug> [--musica archivo_en_public/music]
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SLUG="${1:?uso: tools/export-capcut.sh <slug> [--musica archivo]}"
MUSICA=""; [ "${2:-}" = "--musica" ] && MUSICA="${3:-}"
EP="$ROOT/episodes/$SLUG"
OUT="$ROOT/out/$SLUG/capcut"
mkdir -p "$OUT" "$ROOT/.tmp"
export TMPDIR="$ROOT/.tmp/"
cd "$ROOT"

echo "  video sin subtítulos..."
npx remotion render src/index.ts "Ep-$SLUG" "$OUT/video-sin-subtitulos.mp4" --props "{\"slug\":\"$SLUG\",\"captions\":false,\"audio\":\"none\"}" --muted --codec h264 --crf 18 --log error
DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT/video-sin-subtitulos.mp4")

echo "  efectos..."
npx remotion render src/index.ts "Ep-$SLUG" "$OUT/efectos.wav" --props "{\"slug\":\"$SLUG\",\"captions\":false,\"audio\":\"sfx\"}" --codec wav --log error

echo "  voz, música y subtítulos..."
if [ -f "$EP/voice.wav" ]; then
  # misma limpieza que tools/mix.sh, sin música
  ffmpeg -v error -y -i "$EP/voice.wav" -af "highpass=f=80,acompressor=threshold=-20dB:ratio=3:attack=10:release=200,aresample=48000,apad,loudnorm=I=-16:TP=-1.0:LRA=11,aformat=channel_layouts=stereo" -t "$DUR" -ar 48000 "$OUT/voz.wav"
fi
if [ -z "$MUSICA" ]; then
  MUSIC="ambient-pad.wav"
  [ -f "public/ep/$SLUG/mix.env" ] && source "public/ep/$SLUG/mix.env"
  MUSICA="${MUSIC:-ambient-pad.wav}"
fi
if [ -f "public/music/$MUSICA" ]; then
  ffmpeg -v error -y -stream_loop -1 -i "public/music/$MUSICA" -af "afade=t=in:d=0.4,afade=t=out:st=$(python3 -c "print(max(0,$DUR-2))"):d=2,loudnorm=I=-14:TP=-1.0:LRA=11,aformat=channel_layouts=stereo" -t "$DUR" -ar 48000 "$OUT/musica.wav"
fi
python3 tools/srt.py "$SLUG" "$OUT/subtitulos.srt" >/dev/null
[ -f "$ROOT/out/$SLUG/cover.png" ] && cp "$ROOT/out/$SLUG/cover.png" "$OUT/portada.png"
cat > "$OUT/LEEME.txt" <<TXT
Cómo editar en CapCut
1. Proyecto nuevo → Importar video-sin-subtitulos.mp4, voz.wav, musica.wav y efectos.wav.
2. Pon el video en la pista principal y cada audio debajo, todos empezando en 0:00.
3. Baja musica.wav a ~15-25 % del volumen para que se entienda la voz (o cámbiala por otra canción).
4. Subtítulos: Texto → Subtítulos automáticos, o importa subtitulos.srt (ya trae los tiempos y la ortografía del guion).
   Cambia fuente, color y posición a tu gusto.
5. Agrega lo que quieras: tu cara, stickers, transiciones. Exporta en 1080x1920.
TXT
echo "  → out/$SLUG/capcut/ ($(ls "$OUT" | wc -l | tr -d ' ') archivos)"
