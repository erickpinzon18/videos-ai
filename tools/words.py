"""Convierte la salida JSON completa de whisper.cpp en words.json [{w, s, e}] y, si se da el texto del guion,
alinea palabra por palabra para usar la ortografía del guion con los tiempos de whisper.

Uso: python3 tools/words.py raw.json words.json [narracion.txt]
"""
import difflib
import json
import re
import sys
import unicodedata


def norm(s):
    s = unicodedata.normalize("NFD", s.lower())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9ñ%-]", "", s)


def whisper_words(raw):
    out = []
    for seg in raw.get("transcription", []):
        text = seg["text"].strip()
        if not text or text.startswith("["):
            continue
        s = seg["offsets"]["from"] / 1000
        e = seg["offsets"]["to"] / 1000
        # con --max-len 1 casi siempre es una palabra por segmento; si no, repartimos el tiempo
        parts = text.split()
        step = (e - s) / max(1, len(parts))
        for i, p in enumerate(parts):
            out.append({"w": p, "s": round(s + i * step, 3), "e": round(s + (i + 1) * step, 3)})
    return out


def align(ww, script_words):
    """Copia los tiempos de whisper a las palabras del guion. Las que no casan se interpolan."""
    a = [norm(x["w"]) for x in ww]
    b = [norm(x) for x in script_words]
    sm = difflib.SequenceMatcher(a=a, b=b, autojunk=False)
    times = [None] * len(b)
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == "equal":
            for k in range(i2 - i1):
                times[j1 + k] = (ww[i1 + k]["s"], ww[i1 + k]["e"])
        elif tag == "replace" and i2 > i1:
            # reparte el tramo de whisper entre las palabras del guion
            s, e = ww[i1]["s"], ww[i2 - 1]["e"]
            n = j2 - j1
            for k in range(n):
                times[j1 + k] = (s + (e - s) * k / n, s + (e - s) * (k + 1) / n)
    # rellena huecos (palabras del guion que whisper no oyó) interpolando entre vecinos
    for j in range(len(times)):
        if times[j] is None:
            prev = next((times[k][1] for k in range(j - 1, -1, -1) if times[k]), 0.0)
            nxt = next((times[k][0] for k in range(j + 1, len(times)) if times[k]), prev + 0.3)
            times[j] = (prev, max(prev + 0.05, (prev + nxt) / 2))
    unmatched = sum(1 for t, *_ in sm.get_opcodes() if t != "equal")
    return [{"w": w, "s": round(t[0], 3), "e": round(t[1], 3)} for w, t in zip(script_words, times)], unmatched


def main():
    raw = json.load(open(sys.argv[1], encoding="utf-8"))
    ww = whisper_words(raw)
    if len(sys.argv) > 3:
        text = open(sys.argv[3], encoding="utf-8").read()
        script = text.split()
        words, unmatched = align(ww, script)
        print(f"alineadas {len(words)} palabras del guion con {len(ww)} de whisper ({unmatched} tramos distintos: revisa words.json si son muchos)")
    else:
        words = ww
        print(f"{len(words)} palabras (sin guion para alinear)")
    # una palabra por línea: fácil de corregir a mano
    lines = [json.dumps(w, ensure_ascii=False) for w in words]
    open(sys.argv[2], "w", encoding="utf-8").write("[\n " + ",\n ".join(lines) + "\n]\n")
    print("→", sys.argv[2])


if __name__ == "__main__":
    main()
