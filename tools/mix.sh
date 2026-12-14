#!/usr/bin/env bash
# Mezcla final: voz + música opcional (bajada automáticamente cuando hablas) → public/ep/<slug>/audio.wav
# Normaliza a -14 LUFS (estándar TikTok/Reels/Shorts), pico ≤ -1 dBTP, 48 kHz estéreo.
#
# Uso: tools/mix.sh <slug> [música.mp3|wav en public/music/] [volumen_música_dB=-24]
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SLUG="${1:?uso: tools/mix.sh <slug> [musica] [dB]}"
MUSIC="${2:-}"
MDB="${3:--24}"
VOICE="$ROOT/episodes/$SLUG/voice.wav"
OUT="$ROOT/public/ep/$SLUG/audio.wav"
mkdir -p "$(dirname "$OUT")"
[ -f "$VOICE" ] || { echo "Falta $VOICE"; exit 1; }

# limpieza suave de la voz: quita graves de ruido, compresión ligera
VCHAIN="highpass=f=80,acompressor=threshold=-20dB:ratio=3:attack=10:release=200,aresample=48000"

if [ -n "$MUSIC" ]; then
  M="$ROOT/public/music/$MUSIC"
  [ -f "$M" ] || { echo "Falta $M"; exit 1; }
  DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$VOICE")
  ffmpeg -v error -y -i "$VOICE" -stream_loop -1 -i "$M" -filter_complex "
    [0:a]$VCHAIN,asplit=2[v][key];
    [1:a]aresample=48000,volume=${MDB}dB,afade=t=in:d=0.8,afade=t=out:st=$(python3 -c "print(max(0,$DUR+1.0-1.5))"):d=1.5[m];
    [m][key]sidechaincompress=threshold=0.03:ratio=6:attack=40:release=500[md];
    [v][md]amix=inputs=2:duration=first:dropout_transition=0:normalize=0,apad=pad_dur=1.2,
    loudnorm=I=-14:TP=-1.0:LRA=11,aformat=channel_layouts=stereo" -ar 48000 -c:a pcm_s16le "$OUT"
else
  ffmpeg -v error -y -i "$VOICE" -af "$VCHAIN,apad=pad_dur=1.2,loudnorm=I=-14:TP=-1.0:LRA=11,aformat=channel_layouts=stereo" -ar 48000 -c:a pcm_s16le "$OUT"
fi
# recuerda la música elegida: la usan render.sh (versión "con música") y export-capcut.sh
printf 'MUSIC=%q\nMDB=%q\n' "$MUSIC" "$MDB" > "$(dirname "$OUT")/mix.env"
echo "→ $OUT ($(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT") s)"
