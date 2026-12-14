# Cortos médicos animados con IA 🩺🎬

Motor para crear **videos verticales de divulgación médica en español** (TikTok, Reels, Shorts) con animación 3D "dentro del cuerpo", subtítulos palabra por palabra, etiquetas y cifras. **Cada dato sale de PubMed** y la **voz la grabas tú**.

> **¿Nunca has usado la terminal?** Empieza por **[docs/EMPEZAR.md](docs/EMPEZAR.md)**: instalación paso a paso de Claude Code y del proyecto, con un prompt listo para pegar.

Está pensado para usarse con **[Claude Code](https://claude.com/claude-code)**. Le dices *"hazme un video sobre X"* y la skill incluida (`medical-short`) te guía paso a paso. Se detiene para que apruebes cada etapa:

```
Tema → 🚦 Evidencia (PubMed) → 🚦 Guion → 🎙️ Grabas tu voz → 🚦 Video + portada + texto del post
```

| Ejemplo | Qué muestra |
|---|---|
| `episodes/infarto` | **Infarto: señales y por qué cada minuto cuenta** (54 s). Usa toda la biblioteca: oficina, rayos X, arteria con placa y coágulo, dolor irradiado, checklist, llamada al 911, hospital con ECG y cierre con el avatar del **Dr. Vic Armenta** explicando una gráfica. |
| `episodes/apendicitis` | **Apendicitis: síntomas y cuándo ir a urgencias** (30 s). Personas con los síntomas, el apéndice sano e inflamado y la perforación. |
| `episodes/demo` | **Cómo una plaqueta tapa una herida** (18 s). Interior de un vaso, glóbulos rojos, plaquetas que se activan y el tapón plaquetario. |
| Carpeta *Catalogo* en `npx remotion studio` | **~100 piezas y ~250 recursos 3D** (ver abajo). Hay 8 escenas de ejemplo para copiar: infarto, migraña, cálculo renal, gripe vs resfriado, lavado de manos, diabetes, asma y consulta. |

### Biblioteca 3D (catálogo completo con imágenes en [docs/kit](docs/kit/README.md))

![personas](docs/kit/personas-1.jpg)

| Categoría | Qué incluye |
|---|---|
| **Personas** | Cuerpos de adulto, adulta, niño, niña, adulto mayor y embarazada, en 3 complexiones y 6 tonos de piel. 9 conjuntos de ropa (incluida la bata médica con estetoscopio), peinados y accesorios. 16 expresiones de cara y ~60 poses y acciones: tos, desmayo, tomar una pastilla, RCP, señalar, contar con los dedos… Elenco fijo: doctora, doctor, enfermera, abuelos, niños y más, además del avatar del Dr. Vic Armenta (`Cast.DrVic`), que es el doctor principal de todos los videos (`Cast.Doctor` es él). Puedes crear el tuyo a partir de una foto ([cómo](docs/EMPEZAR.md#tu-avatar)). |
| **Síntomas** | 9 tipos de dolor, cada uno con su lenguaje visual (punzante, opresivo, ardor, cólico, pulsátil…), dolor irradiado y 18 síntomas más (fiebre, náusea, mareo, tos, estornudo, sarpullido…). |
| **Rayos X** | La persona se vuelve translúcida y se ven sus órganos en su lugar. |
| **Escenarios** | 16 tipo diorama: recámara, baño, cocina, sala, oficina, consultorio, urgencias, cuarto de hospital, quirófano, farmacia, calle con ambulancia, interior de ambulancia, parque, gimnasio, escuela y estudio. ~90 objetos: monitor de signos vitales con ECG, suero, glucómetro, comida… |
| **Anatomía** | ~30 órganos y estructuras, cada uno con sus enfermedades. Por ejemplo: cerebro (migraña, EVC), pulmones (asma, EPOC, COVID), estómago (úlcera, reflujo), hígado (graso, cirrosis), riñones (cálculo), piel (quemaduras), ojo (catarata), rodilla (artrosis), columna (hernia) y arterias (placa). |
| **Micro** | Neuronas y sinapsis, células inmunes, bacterias, virus, parásitos, polen, alvéolos, ADN y la insulina como llave, entre otros. |
| **Gráficos 2D** | ECG, signos vitales, barras, contador, checklist, línea de tiempo, mito/realidad, comparación, escala de dolor, mapa del cuerpo, flechas, cita de la fuente y 26 íconos. |

---

## 1. Qué necesitas

- **Una Mac** (probado en Apple Silicon). También funciona en Linux, y en Windows con **WSL**.
- **20 GB libres** en disco. Cada render usa temporales que se borran solos.
- **[Claude Code](https://claude.com/claude-code)**, con una cuenta de Claude. Es opcional, pero es la forma fácil de usarlo.
- Lo demás lo instala el script: Node 20+, ffmpeg, Python 3, whisper.cpp y el modelo de voz.

## 2. Instalación (una sola vez)

Si es tu primera vez con la terminal, sigue **[docs/EMPEZAR.md](docs/EMPEZAR.md)**. Ahí Claude Code hace todo por ti.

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

O genera el ejemplo completo (tarda unos 2 minutos):

```bash
tools/render.sh apendicitis
```

## Qué obtienes en cada render

Todo queda en `out/<tema>/`:

| Archivo | Para qué |
|---|---|
| `video-voz.mp4` | **El principal.** Voz (la tuya o la de Apple), música de fondo baja y efectos. Listo para publicar. |
| `video-musica.mp4` | Sin voz: la música suena completa, **como canción**. Los subtítulos siguen en pantalla. |
| `video-sin-audio.mp4` | Mudo, para ponerle en TikTok o Instagram una canción en tendencia o tu propio audio. |
| `cover.png` | Portada con el titular. |
| `capcut/` | **Capas separadas para editar en CapCut** (o Premiere, DaVinci, iMovie). Detalle abajo. |
| `qa/report.md` | Revisión automática: cuadros negros o congelados y volumen. |

### Editar en CapCut

`out/<tema>/capcut/` trae:
- `video-sin-subtitulos.mp4`: la animación limpia, sin texto de subtítulos ni audio.
- `subtitulos.srt`: subtítulos editables, con la ortografía del guion.
- `voz.wav`, `musica.wav` y `efectos.wav`: el audio separado por pistas.
- `portada.png`.
- `LEEME.txt` con los pasos.

Todas las pistas empiezan en 0:00 y duran lo mismo, así que se alinean solas. En CapCut:
1. Importa el video y los 3 audios.
2. Baja la música al 15-25 %.
3. Importa el `.srt` o usa los subtítulos automáticos, y cambia fuente, color y posición a tu gusto.

Las etiquetas tipo píldora y las cifras sí van dentro de la animación.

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
3. Te pide **grabar tu voz** leyendo `narracion.txt`. Sirve la app de notas de voz del celular, en un cuarto silencioso y en una sola toma. Luego pásale el archivo, que se procesa con `tools/importar-voz.sh`: revisa volumen, ruido, saturación y ritmo, y te avisa si conviene repetir la toma.
   - **Sin grabar todavía:** puede usar la voz de Apple (`tools/voz-apple.sh`) para que veas el video antes.
4. Transcribe tu voz para sincronizar cada palabra, mezcla la música, arma las escenas 3D y revisa fotogramas.
5. Te entrega los 3 videos, la carpeta de CapCut, `cover.png` (portada) y `post.md` (texto con referencias y hashtags).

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
# escribe guion.md y narracion.txt (lo que vas a leer)
tools/importar-voz.sh gripe ~/Downloads/grabacion.m4a     # tu voz: revisa calidad, transcribe y mezcla
#   o, sin grabar:  tools/voz-apple.sh gripe Paulina 170
# escribe las escenas en episodes/gripe/episode.tsx (copia de episodes/apendicitis)
node tools/stills.mjs gripe 30,200,400                    # fotogramas de prueba en out/gripe/stills
tools/draft.sh gripe                                      # borrador rápido a media resolución
tools/render.sh gripe                                     # → 3 videos + capcut/ + portada + QA
```

## 4. Qué hay dentro

| Carpeta | Contenido |
|---|---|
| `.claude/skills/medical-short/` | La **skill**: flujo completo, reglas y referencia del kit. Claude Code la carga automáticamente. |
| `CLAUDE.md` | Reglas técnicas del proyecto para Claude. |
| `src/engine/` | Motor: escenas sincronizadas a la voz, subtítulos karaoke, etiquetas, cifras e íconos (reloj, termómetro, hospital…), cámara y portada. |
| `src/kit/` | Biblioteca 3D: personas, síntomas, escenarios, utilería, órganos, esqueleto, mundo micro y piezas base (vaso, plaquetas, corazón, intestino…). |
| `src/catalog/` y `docs/kit/` | Catálogo: una composición `Kit-<id>` por pieza, 8 escenas de ejemplo y la guía con imágenes. |
| `docs/EMPEZAR.md` | Guía de instalación desde cero para médicos, con el prompt para Claude Code. |
| `episodes/` | Un episodio por carpeta: `evidence.md`, `guion.md`, `narracion.txt`, `voice.wav`, `episode.tsx` y `post.md`. `_template/` es la plantilla. |
| `tools/` | Scripts (tabla abajo). |
| `public/` | Efectos de sonido y música sintetizados, sin derechos de autor. |

### Scripts de `tools/`

| Script | Qué hace |
|---|---|
| `setup.sh` | Instala todo después del clone. |
| `new-episode.sh <tema> "<Título>"` | Crea un episodio desde la plantilla. |
| `pubmed.py <tema> "<consulta en inglés>"` | Busca evidencia y escribe `evidence.md` con PMID, enlace y resumen. |
| `molecule.py "<molécula>"` | Descarga la estructura 3D real desde PubChem. |
| `importar-voz.sh <tema> <archivo>` | Importa tu grabación (m4a, mp3, wav), revisa su calidad, la transcribe y la mezcla. |
| `voz-apple.sh <tema> [voz] [velocidad]` | Voz sintética de macOS (sólo Mac) para borradores. `--lista` muestra las voces en español. |
| `transcribe.sh` y `mix.sh` | Transcripción y mezcla por separado; `importar-voz.sh` ya las usa. |
| `stills.mjs <tema> 30,200` | Fotogramas sueltos para revisar. |
| `draft.sh <tema>` | Video borrador rápido a 540x960. |
| `render.sh <tema>` | Render final: 3 versiones, CapCut, portada y QA. Opciones: `--musica cancion.mp3`, `--sin-capcut`. |
| `export-capcut.sh <tema>` | Sólo las capas para CapCut. |
| `srt.py <tema>` | Subtítulos `.srt` desde `words.json`. |
| `clean-tmp.sh` | Borra temporales. |
| `catalogo.mjs` | Genera el catálogo visual `docs/kit/`. `--id <pieza>` revisa una sola y `--check` mide tiempo y determinismo. |
| `make-sfx.sh`, `make-music.sh` | Vuelven a generar los efectos y la música base. |
| `qa.py`, `words.py` | Internos: revisión del video y alineación de la transcripción. |

**Herramientas:** [Remotion](https://www.remotion.dev) (video con React), [three.js](https://threejs.org) (3D), [whisper.cpp](https://github.com/ggml-org/whisper.cpp) (transcripción local, sin enviar tu voz a ningún servidor), [PubMed E-utilities](https://www.ncbi.nlm.nih.gov/books/NBK25501/) y PubChem (gratis, sin clave).

## 5. Reglas del contenido

- Cada dato del guion tiene que venir de una fuente aprobada con PMID. No se inventa nada.
- Es divulgación, no consejo médico personal. No incluye dosis para el espectador y cierra con "consulta a tu médico" o "acude a urgencias" cuando aplica.
- Revisa siempre el video final antes de publicarlo. Tú eres el responsable del contenido médico.
- **Música:** puedes usar pistas propias o libres de derechos (ponlas en `public/music/`) y anotar la licencia en `public/music/CREDITS.md`. Para usar una canción de moda, publica `video-sin-audio.mp4` y agrégala desde la app.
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

## 7. Licencias

- El código es **[MIT](LICENSE)** y los ejemplos son **CC BY 4.0**.
- Detalle en **[LICENCIAS.md](LICENCIAS.md)**. Antes de usarlo en una clínica o empresa, revisa dos puntos:
  - **Remotion** es gratis para personas y para organizaciones de hasta 3 empleados. A partir de 4 se necesita una [licencia de empresa](https://www.remotion.pro).
  - **Las voces de Apple** sólo se permiten para uso personal no comercial. Para contenido que vas a monetizar, graba tu voz.
