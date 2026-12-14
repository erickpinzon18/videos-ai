#!/usr/bin/env bash
# Borrador rápido a media resolución (540x960) para revisar ritmo y escenas antes del render final.
# Uso: tools/draft.sh <slug>   → out/<slug>/borrador.mp4
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SLUG="${1:?uso: tools/draft.sh <slug>}"
mkdir -p "$ROOT/out/$SLUG" "$ROOT/.tmp"
export TMPDIR="$ROOT/.tmp/"
cd "$ROOT"
npx remotion render src/index.ts "Ep-$SLUG" "out/$SLUG/borrador.mp4" --scale 0.5 --crf 28 --log error
bash tools/clean-tmp.sh >/dev/null
echo "→ out/$SLUG/borrador.mp4"
