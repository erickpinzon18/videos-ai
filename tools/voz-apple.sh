#!/usr/bin/env bash
# Voz sintética de macOS (para borradores o si no quieres grabar): narracion.txt → voice.wav → words.json → audio.wav
# Nota de licencia: Apple permite usar sus voces del sistema sólo para contenido personal y NO comercial.
# Si vas a monetizar, graba tu voz (tools/importar-voz.sh).
#
# Uso: tools/voz-apple.sh <slug> [voz=Paulina] [palabras_por_minuto=170] [--forzar]
#      tools/voz-apple.sh --lista        (voces en español instaladas)
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
command -v say >/dev/null || { echo "La voz de Apple sólo existe en macOS. Graba tu voz y usa tools/importar-voz.sh"; exit 1; }
if [ "${1:-}" = "--lista" ]; then
  say -v '?' | grep -E "es_(MX|ES|US)" | sed 's/  */ /g'
  echo; echo "Más voces: Ajustes del Sistema → Accesibilidad → Contenido leído → Voz del sistema → Gestionar voces (busca Español)."
  exit 0
fi
SLUG="${1:?uso: tools/voz-apple.sh <slug> [voz] [ppm] [--forzar]}"
VOZ="${2:-Paulina}"
PPM="${3:-170}"
EP="$ROOT/episodes/$SLUG"
TXT="$EP/narracion.txt"
[ -s "$TXT" ] || { echo "Falta $TXT (el texto que se va a leer)"; exit 1; }
# no pisar una grabación real
if [ -f "$EP/voice.wav" ] && [ ! -f "$EP/.voz-apple" ] && [[ " $* " != *" --forzar "* ]]; then
  echo "episodes/$SLUG/voice.wav parece tu grabación. No la sobrescribo (usa --forzar si de verdad quieres)."
  exit 1
fi
mkdir -p "$ROOT/.tmp"
say -v "$VOZ" -r "$PPM" -o "$ROOT/.tmp/voz-$SLUG.aiff" -f "$TXT"
ffmpeg -v error -y -i "$ROOT/.tmp/voz-$SLUG.aiff" -ar 48000 -ac 1 "$EP/voice.wav"
rm -f "$ROOT/.tmp/voz-$SLUG.aiff"
echo "$VOZ $PPM" > "$EP/.voz-apple"
echo "Voz de Apple ($VOZ, $PPM ppm) → episodes/$SLUG/voice.wav"

bash "$ROOT/tools/transcribe.sh" "$SLUG"
MUSIC="ambient-pad.wav"; MDB=-24
[ -f "$ROOT/public/ep/$SLUG/mix.env" ] && source "$ROOT/public/ep/$SLUG/mix.env"
bash "$ROOT/tools/mix.sh" "$SLUG" ${MUSIC:+"$MUSIC"} ${MUSIC:+"$MDB"}
