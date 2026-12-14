#!/usr/bin/env bash
# Importa tu grabación (m4a del celular, mp3, wav...), revisa su calidad y deja todo listo para renderizar:
# archivo → episodes/<slug>/voice.wav → words.json (tiempos por palabra) → public/ep/<slug>/audio.wav (mezcla)
#
# Uso: tools/importar-voz.sh <slug> <archivo_de_audio> [música=ambient-pad.wav] [dB_música=-24]
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SLUG="${1:?uso: tools/importar-voz.sh <slug> <archivo> [música] [dB]}"
SRC="${2:?falta el archivo de audio}"
EP="$ROOT/episodes/$SLUG"
[ -d "$EP" ] || { echo "No existe episodes/$SLUG (créalo con tools/new-episode.sh)"; exit 1; }
[ -f "$SRC" ] || { echo "No encuentro $SRC"; exit 1; }

# recorta silencio inicial/final largo y convierte a WAV mono 48 kHz
ffmpeg -v error -y -i "$SRC" -af "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.15,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.3,areverse" -ar 48000 -ac 1 "$EP/voice.wav"
rm -f "$EP/.voz-apple"
echo "→ episodes/$SLUG/voice.wav"

echo; echo "Revisión de la grabación"
python3 - "$EP/voice.wav" "$EP/narracion.txt" <<'PY'
import json, re, subprocess, sys
wav, txt = sys.argv[1], sys.argv[2]
dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", wav], capture_output=True, text=True).stdout)
st = subprocess.run(["ffmpeg", "-i", wav, "-af", "astats,loudnorm=print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
num = lambda k: float(re.findall(k + r" dB: (-?(?:inf|[\d.]+))", st)[-1])
peak = num("Peak level")
# ruido de fondo: RMS de ventanas de 50 ms, percentil 10 (las pausas entre frases)
import array, math
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", wav, "-ac", "1", "-ar", "16000", "-f", "s16le", "-"], capture_output=True).stdout
pcm = array.array("h", raw[: len(raw) // 2 * 2])
rms = sorted(math.sqrt(sum(x * x for x in pcm[i:i + 800]) / 800) for i in range(0, len(pcm) - 800, 800))
trough = 20 * math.log10(max(rms[len(rms) // 10], 1) / 32768) if rms else -99
lufs = float(json.loads(st[st.rindex("{"):st.rindex("}") + 1])["input_i"])
words = len(open(txt, encoding="utf-8").read().split()) if txt and __import__("os").path.exists(txt) else 0
ok = lambda c, m: print(("  ✅ " if c else "  ⚠️  ") + m)
print(f"  duración {dur:.1f} s" + (f" · {words} palabras · {words / dur:.1f} palabras/s" if words else ""))
ok(peak < -0.5, f"pico {peak:.1f} dBFS" + ("" if peak < -0.5 else " → satura: aléjate un poco del micrófono o baja la ganancia"))
ok(lufs > -32, f"volumen {lufs:.1f} LUFS" + ("" if lufs > -32 else " → muy bajo: acerca el micrófono"))
ok(trough < -50, f"ruido de fondo {trough:.0f} dB" + ("" if trough < -50 else " → se oye ruido: graba en un cuarto más silencioso (closet con ropa funciona bien)"))
if words:
    r = words / dur
    ok(2.0 <= r <= 3.4, "ritmo " + ("bien" if 2.0 <= r <= 3.4 else ("lento: puedes leer un poco más rápido" if r < 2.0 else "muy rápido: baja un poco el ritmo")))
PY
echo
bash "$ROOT/tools/transcribe.sh" "$SLUG"
bash "$ROOT/tools/mix.sh" "$SLUG" "${3:-ambient-pad.wav}" "${4:--24}"
echo; echo "Siguiente: tools/render.sh $SLUG"
