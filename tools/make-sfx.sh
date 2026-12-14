#!/usr/bin/env bash
# Genera efectos básicos sintetizados (sin derechos de autor) en public/sfx/: pop, whoosh, thump, heartbeat, chime.
set -euo pipefail
D="$(cd "$(dirname "$0")/.." && pwd)/public/sfx"
mkdir -p "$D"
f() { ffmpeg -v error -y -f lavfi -i "$1" -af "$2" -ar 48000 -ac 2 "$D/$3.wav"; }
f "sine=f=520:d=0.18" "volume=0.8,asetrate=48000*1.6,aresample=48000,afade=t=out:st=0.02:d=0.12" pop
f "anoisesrc=d=0.8:c=pink:a=0.6" "bandpass=f=900:w=1200,afade=t=in:d=0.35,afade=t=out:st=0.4:d=0.4" whoosh
f "sine=f=60:d=0.35" "volume=1.6,afade=t=out:st=0.03:d=0.3" thump
f "sine=f=55:d=0.9" "volume='if(lt(t,0.12),1.5,if(between(t,0.28,0.4),1.1,0))':eval=frame,lowpass=f=140,afade=t=out:st=0.4:d=0.4" heartbeat
f "sine=f=1318:d=0.9" "volume=0.4,afade=t=out:st=0.05:d=0.85" chime
ls "$D"
