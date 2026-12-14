# Cortos médicos animados con IA 🩺🎬

Motor para crear **videos verticales de divulgación médica en español** (TikTok, Reels, Shorts) con animación 3D "dentro del cuerpo", subtítulos palabra por palabra, etiquetas y cifras. **Cada dato sale de PubMed** y la **voz la grabas tú**.

Está pensado para usarse con **[Claude Code](https://claude.com/claude-code)**. Le dices *"hazme un video sobre X"* y la skill incluida (`medical-short`) te guía paso a paso. Se detiene para que apruebes cada etapa:

```
Tema → 🚦 Evidencia (PubMed) → 🚦 Guion → 🎙️ Grabas tu voz → 🚦 Video + portada + texto del post
```

| Ejemplo | Qué muestra |
|---|---|
| `episodes/apendicitis` | **Apendicitis: síntomas y cuándo ir a urgencias** (30 s). Personas con los síntomas, el apéndice sano e inflamado y la perforación. |
| `episodes/demo` | **Cómo una plaqueta tapa una herida** (18 s). Interior de un vaso, glóbulos rojos, plaquetas que se activan y el tapón plaquetario. |
| Composición `KitShowcase` | Catálogo de todas las piezas 3D: corazón, proteína, molécula, célula y virus, pastilla, personas e intestino con apéndice. |

---

## 1. Qué necesitas

- **Una Mac** (probado en Apple Silicon). También funciona en Linux, y en Windows con **WSL**.
- **20 GB libres** en disco. Cada render usa temporales que se borran solos.
- **[Claude Code](https://claude.com/claude-code)**, con una cuenta de Claude. Es opcional, pero es la forma fácil de usarlo.
- Lo demás lo instala el script: Node 20+, ffmpeg, Python 3, whisper.cpp y el modelo de voz.

## 2. Instalación (una sola vez)

```bash
git clone https://github.com/erickpinzon18/videos-ai.git
cd videos-ai
tools/setup.sh
```

`setup.sh` hace cuatro cosas:
1. Instala lo que falte con Homebrew: ffmpeg, whisper-cpp, node y python.
2. Instala las dependencias del proyecto con las versiones fijadas.
3. Descarga el modelo de whisper en español (unos 570 MB).
4. Comprueba que todo compila.

En Mac, si no tienes Homebrew, instálalo antes desde https://brew.sh.

Para comprobar que todo quedó bien, abre la vista previa:

```bash
npx remotion studio
```

O genera el ejemplo completo, que queda en `out/apendicitis/video.mp4`:

```bash
tools/render.sh apendicitis
```

## 3. Crear tu propio video

### Opción A: con Claude Code (recomendada)

```bash
cd videos-ai
claude
```

Escribe, por ejemplo:

> Usa la skill medical-short para hacer un video de 45 s sobre **por qué no se deben tomar antibióticos para la gripe**

Claude hace lo siguiente:
1. **Busca en PubMed** y te propone 3-5 fuentes con su dato clave. Tú apruebas cuáles usar.
2. Escribe **3 ganchos** de apertura y el **guion** con una tabla por escena (voz, qué se ve, etiqueta y fuente). Tú eliges y apruebas.
3. Te pide **grabar tu voz** leyendo `narracion.txt`. Sirve el celular o un micrófono, en un cuarto silencioso, en una sola toma. Guárdala como `episodes/<tema>/voice.wav`.
4. Transcribe tu voz para sincronizar cada palabra, mezcla la música, arma las escenas 3D y revisa fotogramas.
5. Te entrega `video.mp4`, `cover.png` (portada) y `post.md` (texto con referencias y hashtags).

Si falta una pieza 3D (pulmón, neurona, bacteria…), Claude la crea siguiendo el patrón del kit.

**Más ideas para pedir:**
- "¿Por qué la aspirina se mastica en un infarto?"
- "Qué le pasa a tu arteria con el colesterol alto"
- "Cómo actúa la insulina en la célula"
- "Señales de un infarto en mujeres"
- "Qué hace el ibuprofeno en tu estómago"

### Opción B: a mano

```bash
tools/new-episode.sh gripe "Antibióticos y gripe"         # crea episodes/gripe/ desde la plantilla
python3 tools/pubmed.py gripe "antibiotics influenza" --tipo review   # → evidence.md
# escribe guion.md y narracion.txt, graba episodes/gripe/voice.wav
tools/transcribe.sh gripe                                 # tiempos de cada palabra → words.json
tools/mix.sh gripe ambient-pad.wav                        # voz + música → public/ep/gripe/audio.wav
# escribe las escenas en episodes/gripe/episode.tsx (copia de episodes/apendicitis)
node tools/stills.mjs gripe 30,200,400                    # fotogramas de prueba en out/gripe/stills
tools/render.sh gripe                                     # → out/gripe/video.mp4 + cover.png + QA
```

## 4. Qué hay dentro

| Carpeta | Contenido |
|---|---|
| `.claude/skills/medical-short/` | La **skill**: flujo completo, reglas y referencia del kit. Claude Code la carga automáticamente. |
| `CLAUDE.md` | Reglas técnicas del proyecto para Claude. |
| `src/engine/` | Motor: escenas sincronizadas a la voz, subtítulos karaoke, etiquetas, cifras e íconos (reloj, termómetro, hospital…), cámara y portada. |
| `src/kit/` | Piezas 3D: vaso, glóbulos rojos, plaquetas, placa, proteína, moléculas reales de PubChem, célula, virus, pastillas, corazón, intestino y apéndice, y personas con síntomas (dolor, tos, náusea, fiebre). |
| `episodes/` | Un episodio por carpeta: `evidence.md`, `guion.md`, `narracion.txt`, `voice.wav`, `episode.tsx` y `post.md`. `_template/` es la plantilla. |
| `tools/` | Scripts: `setup.sh`, `pubmed.py`, `molecule.py`, `transcribe.sh`, `mix.sh`, `stills.mjs`, `render.sh`, `qa.py` y `clean-tmp.sh`. |
| `public/` | Efectos de sonido y música sintetizados, sin derechos de autor. |

**Herramientas:** [Remotion](https://www.remotion.dev) (video con React), [three.js](https://threejs.org) (3D), [whisper.cpp](https://github.com/ggml-org/whisper.cpp) (transcripción local, sin enviar tu voz a ningún servidor), [PubMed E-utilities](https://www.ncbi.nlm.nih.gov/books/NBK25501/) y PubChem (gratis, sin clave).

## 5. Reglas del contenido

- Cada dato del guion tiene que venir de una fuente aprobada con PMID. No se inventa nada.
- Es divulgación, no consejo médico personal. No incluye dosis para el espectador y cierra con "consulta a tu médico" o "acude a urgencias" cuando aplica.
- Revisa siempre el video final antes de publicarlo. Tú eres el responsable del contenido médico.
- **Música:** puedes usar pistas propias o libres de derechos y anotar la licencia en `public/music/CREDITS.md`.
- **Modelos 3D externos:** van en `public/models/`, con su licencia anotada en `CREDITS.md`.

## 6. Problemas comunes

| Problema | Solución |
|---|---|
| "Waiting for root component to load" la primera vez | Vuelve a correr el comando. Es la primera compilación. |
| Poco espacio en disco | `tools/clean-tmp.sh` borra los temporales. |
| `Falta el modelo` al transcribir | Corre `tools/setup.sh` otra vez. |
| La transcripción avisa de muchos "tramos distintos" | Tu lectura se apartó del texto. Ajusta `narracion.txt` a lo que dijiste y vuelve a transcribir. |
| Colores lavados | Baja las luces o el `clearcoat` de la pieza. |
| Error de certificados SSL en Python | Las herramientas ya descargan con `curl`. Revisa tu conexión o proxy. |

Para ver el resultado mientras editas: `npx remotion studio`.
