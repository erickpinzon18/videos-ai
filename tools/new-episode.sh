#!/usr/bin/env bash
# Crea un episodio nuevo desde la plantilla y lo registra en src/episodes.ts.
# Uso: tools/new-episode.sh <slug> "<Título>"     (slug: minúsculas y guiones, p. ej. por-que-da-fiebre)
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SLUG="${1:?uso: tools/new-episode.sh <slug> \"<Título>\"}"
TITLE="${2:-$SLUG}"
[[ "$SLUG" =~ ^[a-z0-9-]+$ ]] || { echo "slug inválido: usa minúsculas, números y guiones"; exit 1; }
EP="$ROOT/episodes/$SLUG"
[ -e "$EP" ] && { echo "Ya existe $EP"; exit 1; }
cp -R "$ROOT/episodes/_template" "$EP"
for f in "$EP"/*.md "$EP"/episode.tsx; do
  python3 - "$f" "$SLUG" "$TITLE" <<'PY'
import sys; p, slug, title = sys.argv[1:]
s = open(p, encoding="utf-8").read().replace("__SLUG__", slug).replace("__TITLE__", title)
open(p, "w", encoding="utf-8").write(s)
PY
done
mkdir -p "$ROOT/public/ep/$SLUG"
# registro: import + entrada en el arreglo
VAR="ep_$(echo "$SLUG" | tr '-' '_')"
python3 - "$ROOT/src/episodes.ts" "$SLUG" "$VAR" <<'PY'
import sys; p, slug, var = sys.argv[1:]
s = open(p).read()
imp = f'import {var} from "../episodes/{slug}/episode";\n'
s = s.replace("\nexport const EPISODES", imp + "\nexport const EPISODES", 1) if imp not in s else s
s = s.replace("];", f", {var}];", 1).replace("[, ", "[")
open(p, "w").write(s)
PY
echo "Episodio creado: episodes/$SLUG  (composiciones Ep-$SLUG y Cover-$SLUG)"
