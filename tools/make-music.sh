#!/usr/bin/env bash
# Genera una cama musical ambiental sintetizada (sin derechos) en public/music/ambient-pad.wav (60 s, en bucle).
# Acordes lentos Am - F - C - G con trémolo suave y reverb. Para música real usa pistas libres (p. ej. YouTube Audio Library,
# Pixabay Music) y anota la licencia en public/music/CREDITS.md.
set -euo pipefail
D="$(cd "$(dirname "$0")/.." && pwd)/public/music"
mkdir -p "$D"
chord() { # $1 = frecuencias separadas por espacio, $2 = duración
  local inputs="" mix="" i=0
  for fq in $1; do inputs+=" -f lavfi -i sine=f=$fq:d=$2"; mix+="[$i]"; i=$((i+1)); done
  ffmpeg -v error -y $inputs -filter_complex "${mix}amix=inputs=$i:normalize=1,tremolo=f=0.25:d=0.25,afade=t=in:d=2,afade=t=out:st=$(($2-3)):d=3" -ar 48000 -ac 2 "$3"
}
T="$D/.parts"; mkdir -p "$T"
chord "110 220 261.63 329.63" 15 "$T/1.wav"   # Am
chord "87.31 174.61 261.63 349.23" 15 "$T/2.wav" # F
chord "130.81 196 261.63 329.63" 15 "$T/3.wav"  # C
chord "98 196 246.94 293.66" 15 "$T/4.wav"      # G
ffmpeg -v error -y -i "$T/1.wav" -i "$T/2.wav" -i "$T/3.wav" -i "$T/4.wav" -filter_complex \
  "[0][1]acrossfade=d=3[a];[a][2]acrossfade=d=3[b];[b][3]acrossfade=d=3,aecho=0.8:0.85:120|240:0.35|0.25,lowpass=f=2400,volume=0.9" \
  -ar 48000 "$D/ambient-pad.wav"
rm -rf "$T"
echo "→ $D/ambient-pad.wav"
