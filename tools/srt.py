"""words.json → subtítulos .srt (para CapCut, Premiere, YouTube...). Agrupa igual que los subtítulos del video.

Uso: python3 tools/srt.py <slug> [salida.srt]
"""
import json
import os
import re
import sys

ROOT = os.path.join(os.path.dirname(__file__), "..")


def chunks(words, max_chars=22, pause=0.35):
    # misma regla que chunkWords en src/engine/Captions.tsx
    out, cur = [], []
    for i, w in enumerate(words):
        cur.append(w)
        nxt = words[i + 1] if i + 1 < len(words) else None
        chars = len(" ".join(x["w"] for x in cur))
        gap = nxt["s"] - w["e"] if nxt else 99
        if re.search(r"[.!?…:;]$", w["w"]) or gap > pause or chars >= max_chars or (w["w"].endswith(",") and chars > 10):
            out.append(cur)
            cur = []
    if cur:
        out.append(cur)
    return out


def ts(t):
    ms = int(round(max(0, t) * 1000))
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"


def main():
    slug = sys.argv[1]
    words = json.load(open(os.path.join(ROOT, "episodes", slug, "words.json"), encoding="utf-8"))
    if not words:
        sys.exit("words.json está vacío: corre tools/transcribe.sh primero")
    out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, "out", slug, "subtitulos.srt")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    cs = chunks(words)
    lines = []
    for i, c in enumerate(cs, 1):
        end = c[-1]["e"] + 0.3
        if i < len(cs):
            end = min(end, cs[i][0]["s"] - 0.02)
        lines += [str(i), f"{ts(c[0]['s'])} --> {ts(end)}", " ".join(w["w"] for w in c), ""]
    open(out, "w", encoding="utf-8").write("\n".join(lines))
    print(f"{len(cs)} subtítulos → {os.path.normpath(out)}")


if __name__ == "__main__":
    main()
