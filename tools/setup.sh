#!/usr/bin/env bash
# Instala todo lo necesario después de clonar: dependencias de Node, ffmpeg, whisper.cpp y el modelo de voz en español.
# Uso: tools/setup.sh
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
ok() { printf "  ✅ %s\n" "$1"; }
falta() { printf "  ❌ %s\n" "$1"; }

echo "1/4 Programas del sistema"
if command -v brew >/dev/null; then
  for p in ffmpeg whisper-cpp node python3; do
    bin=$p; [ "$p" = whisper-cpp ] && bin=whisper-cli
    command -v "$bin" >/dev/null || { echo "  instalando $p con Homebrew..."; brew install "${p/python3/python}"; }
  done
fi
MISSING=0
for b in node npm ffmpeg ffprobe python3 whisper-cli curl; do
  if command -v "$b" >/dev/null; then ok "$b"; else falta "$b"; MISSING=1; fi
done
if [ "$MISSING" = 1 ]; then
  echo
  echo "Faltan programas. En macOS instala Homebrew (https://brew.sh) y vuelve a correr este script."
  echo "En Linux/WSL: sudo apt install ffmpeg python3 curl  +  Node 20+ (https://nodejs.org)  +  whisper.cpp (https://github.com/ggml-org/whisper.cpp)"
  exit 1
fi
NODE_MAJOR=$(node -p 'process.versions.node.split(".")[0]')
[ "$NODE_MAJOR" -ge 20 ] || { falta "Node $NODE_MAJOR: se necesita 20 o más"; exit 1; }

echo "2/4 Dependencias de Node (versiones fijadas)"
npm ci --no-audit --no-fund

echo "3/4 Modelo de whisper para transcribir tu voz (~570 MB, una sola vez)"
mkdir -p .models
M=.models/ggml-large-v3-turbo-q5_0.bin
if [ -f "$M" ]; then ok "ya existe $M"; else
  curl -L --fail --progress-bar -o "$M.part" https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-large-v3-turbo-q5_0.bin
  mv "$M.part" "$M"; ok "$M"
fi

echo "4/4 Comprobación"
[ -f public/sfx/pop.wav ] || bash tools/make-sfx.sh >/dev/null
[ -f public/music/ambient-pad.wav ] || bash tools/make-music.sh >/dev/null
npx tsc --noEmit && ok "proyecto compila"
echo
echo "Listo. Prueba:  npx remotion studio   (o)   tools/render.sh demo"
df -h . | awk 'NR==2 {print "Espacio libre en disco: " $4 " (recomendado: 20 GB o más)"}'
