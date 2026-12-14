#!/usr/bin/env bash
# voice.wav → words.json (tiempos por palabra) con whisper.cpp local.
# Si existe episodes/<slug>/narracion.txt, alinea la transcripción con ese texto para que los subtítulos
# usen la ortografía exacta del guion (términos médicos, acentos, puntuación).
#
# Uso: tools/transcribe.sh <slug>
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SLUG="${1:?uso: tools/transcribe.sh <slug>}"
EP="$ROOT/episodes/$SLUG"
MODEL="${WHISPER_MODEL:-$ROOT/.models/ggml-large-v3-turbo-q5_0.bin}"
VOICE="$EP/voice.wav"
[ -f "$VOICE" ] || { echo "Falta $VOICE"; exit 1; }
[ -f "$MODEL" ] || { echo "Falta el modelo $MODEL"; exit 1; }

TMP="$ROOT/.tmp/whisper-$SLUG"
mkdir -p "$TMP"
# whisper.cpp necesita 16 kHz mono
ffmpeg -v error -y -i "$VOICE" -ar 16000 -ac 1 -c:a pcm_s16le "$TMP/voice16.wav"

PROMPT=""
[ -f "$EP/narracion.txt" ] && PROMPT="$(head -c 600 "$EP/narracion.txt")"

whisper-cli -m "$MODEL" -l es -f "$TMP/voice16.wav" -ojf -of "$TMP/raw" \
  --max-len 1 --split-on-word --prompt "$PROMPT" -np >/dev/null 2>"$TMP/whisper.log" \
  || { cat "$TMP/whisper.log"; exit 1; }

python3 "$ROOT/tools/words.py" "$TMP/raw.json" "$EP/words.json" ${PROMPT:+"$EP/narracion.txt"}
