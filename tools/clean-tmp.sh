#!/usr/bin/env bash
# Borra los temporales de Remotion del proyecto (bundles de webpack, perfiles de Chrome, cachés de whisper).
# Solo toca .tmp/ dentro de videos-ai; no corre si hay un render en curso.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
if pgrep -f "remotion (render|still|studio)" >/dev/null; then echo "Hay un render/studio corriendo; no borro nada."; exit 0; fi
BEFORE=$(du -sh "$ROOT/.tmp" 2>/dev/null | cut -f1)
find "$ROOT/.tmp" -mindepth 1 -maxdepth 1 \( -name "remotion-*" -o -name "puppeteer*" -o -name "react-motion-render*" -o -name "whisper-*" -o -name "*.aiff" \) -exec rm -rf {} +
echo ".tmp: $BEFORE → $(du -sh "$ROOT/.tmp" | cut -f1)"
