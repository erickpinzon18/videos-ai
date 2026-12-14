---
name: medical-short
description: Hace un corto vertical (30-75 s) de divulgación médica en español con animación 3D "dentro del cuerpo" (vasos, células, plaquetas, proteínas, moléculas, órganos), subtítulos karaoke, etiquetas y cifras, a partir de una frase o tema. Flujo con evidencia de PubMed y 4 puertas de aprobación (Evidencia, Guion/Apertura, Voz, Video). Úsala cuando pidan "hazme un video de...", "un corto sobre...", "nuevo episodio", o usen esta skill por nombre.
---

# Corto médico animado (Remotion + three.js)

Proyecto: la raíz de este repo (donde está `CLAUDE.md`). Si es la primera vez o falta algo (whisper, modelo, node_modules), corre `tools/setup.sh`.
Ejemplos completos: `episodes/apendicitis/episode.tsx` (personas con síntomas + órgano) y `episodes/demo/episode.tsx` (dentro del vaso). Catálogo de piezas: composición `KitShowcase`.

## Reglas
- Todo en español (voz, subtítulos, etiquetas, post).
- Cada dato del guion viene de una fuente aprobada en `evidence.md` (PMID). Nada inventado. Si la evidencia es débil, se dice.
- Divulgación, no consejo personal: sin dosis para el espectador ni recomendaciones individuales; cierre con "consulta a tu médico" cuando el tema toque tratamiento.
- La voz la graba el usuario. Mientras no la tenga, puedes armar escenas con la voz de Apple (`tools/voz-apple.sh`) como borrador. Para publicar, la voz de Apple sólo vale en uso personal no comercial (ver LICENCIAS.md); avísalo.
- Duración: la que pida el usuario, de 30 a 75 s. Sin indicación, propón 45-60 s.
- Paras en cada puerta y esperas aprobación explícita. No te saltes puertas.
- Estilo de la referencia: fondo oscuro (rojo vino dentro del vaso, azul marino en vista molecular), formas 3D brillantes, subtítulos arriba palabra por palabra, etiquetas tipo píldora, cifras grandes. No copiar guiones, temas ni planos concretos de otros creadores.

## Flujo
1. **Crear episodio**: `tools/new-episode.sh <slug> "<Título>"` → `episodes/<slug>/` (idea.md, guion.md, narracion.txt, post.md, episode.tsx, words.json) y registro en `src/episodes.ts`. Llena `idea.md` con la frase.
2. **Evidencia**: `python3 tools/pubmed.py <slug> "<consulta en inglés>" --tipo review|meta|rct|guia|todos [--max 8 --years 15]` → `evidence.md`.
   - Lee los resúmenes. Propón 3-5 fuentes y la cifra/dato clave de cada una (llena "Dato clave").
   - 🚦 **PUERTA EVIDENCIA**: el usuario marca [x] las aprobadas.
3. **Guion** en `guion.md`:
   - 3 ganchos distintos (pregunta, dato que choca, situación cotidiana) → 🚦 **PUERTA APERTURA** (elige uno).
   - Guion completo con la duración pedida: 30-75 s (≈2.6 palabras/s: 30 s ≈ 78 palabras, 60 s ≈ 155, 75 s ≈ 190). Estructura: gancho → contexto → mecanismo en 2-4 pasos visuales → cifra clave → cierre práctico. Frases cortas y una idea por frase. Nunca describir lo que el espectador ya ve.
   - Tabla por beat con: voz · qué se ve · etiqueta/cifra · fuente.
   - 🚦 **PUERTA GUION**. Al aprobarse, copia la voz literal a `narracion.txt`.
4. **Voz**: el usuario graba leyendo `narracion.txt` (celular o micro, cuarto silencioso, una toma) y te da el archivo.
   - `tools/importar-voz.sh <slug> <archivo> [música] [dB]` → `voice.wav`. Revisa pico, volumen, ruido y ritmo (si hay ⚠️, sugiere repetir la toma), luego transcribe y mezcla.
   - Sin grabación todavía: `tools/voz-apple.sh <slug> [Paulina] [170]` (voz de macOS, sólo uso no comercial; no pisa una grabación real sin `--forzar`).
   - Revisa el aviso de "tramos distintos" de la transcripción. Si son muchos, la lectura se desvió del texto: corrige `narracion.txt` o los tiempos a mano.
   - Por separado: `tools/transcribe.sh` → `words.json` y `tools/mix.sh <slug> [música] [dB]` → `public/ep/<slug>/audio.wav` (-14 LUFS, ducking; guarda la música elegida en `mix.env`).
5. **Escenas** en `episode.tsx`: una escena por beat, `from: t.w("palabra") - 2`. Piezas en `src/kit` (ver abajo). Etiquetas y cifras van en `labels`/`callouts` con `at: t.w(...) - 2`. Usa `flash: true` después del gancho y `fadeIn: 8` en cambios de escala (de vaso a molécula).
   - `t.w("en", 2)` = segunda ocurrencia. Las palabras se comparan sin acentos ni signos. Ojo con palabras repetidas.
   - Revisa con stills: `node tools/stills.mjs <slug> 30,120,240,...` → `out/<slug>/stills/`. Mira las imágenes antes de seguir.
   - `npx remotion studio` para previsualizar con audio.
6. **Render**: `tools/draft.sh <slug>` para un borrador rápido. `tools/render.sh <slug> [--musica x.mp3] [--sin-capcut]` → `out/<slug>/`:
   - `video-voz.mp4`, `video-musica.mp4` (música como canción) y `video-sin-audio.mp4`;
   - `cover.png` y `qa/report.md`;
   - `capcut/`: video sin subtítulos, `subtitulos.srt`, voz, música y efectos por separado, más `LEEME.txt` (sólo esto: `tools/export-capcut.sh <slug>`).
   - En el QA, "POPS" en los inicios de escena y en el destello son cortes planeados. Cualquier otro, o "black"/"frozen", se corrige.
   - 🚦 **PUERTA VIDEO**: el usuario lo ve y aprueba.
7. **Post**: llena `post.md` (texto, referencias con PMID/enlace, aviso educativo, hashtags). La portada usa `cover.lines` (las líneas con `*` van en dorado) y `cover.frame`.

## Kit (`src/kit`, importar desde "../../src/kit")
- `Stage` envuelve cada escena 3D: `f`, `cam` (tomas `{f,pos,look,fov,roll,cut}` con glide smootherstep y push-in automático), `bg`, `post` (`bloom`, `vignette`, `focus`+`bokeh` para DOF).
- Dentro del vaso: `VesselLights`, `VesselWalls` (corte de arteria, R=3, flujo en +x), `RedCellFlow`, `PlateletFlow` (`count`, `speed`, `slow` 0..1, `zRange`), `Bokeh`.
- Plaquetas y placa: `Platelet` (`active` 0..1 saca espículas), `PlateletPlug` (`progress` 0..1), `Plaque` (`grow`, `rupture`).
- Molecular: `MolecularLights`, `Protein` (cúmulo de esferas con canal; `blocked` 0..1), `Molecule` (bolas y palitos; `build`, `highlight`, `hideH`). Datos: `python3 tools/molecule.py "<nombre en inglés>" [archivo]` → `src/kit/molecules/*.json` (PubChem).
- Células: `Cell` (núcleo, orgánulos, `receptors` para virus o linfocitos), `Pill` (tableta o cápsula).
- Órganos: `Heart` (procedural, late; `blockage`), `Model` (GLB en `public/models`, anota la licencia en CREDITS.md).
- Abdomen: `Gut` (ciego, colon, íleon y apéndice; `inflame` 0..1, `rupture` 0..1) con `GutLights`, fondo `#1c0508`. `shapedTube` para tubos de radio variable.
- Personas (síntomas): `Person` (maniquí; `pose` stand|hunch|cough|hop|walk, `from`+`blend` para transiciones, `pain` + `painMove` ombligo→fosa ilíaca derecha, `nausea`, `fever`), `Plate` (`push`), `HospitalSign`. Fondo azul marino `#0b1233` con `MolecularLights`. Ejemplo: `episodes/apendicitis/episode.tsx`.
- `Callout` íconos: clock, check, cross, warning, thermometer, hospital.
- Animar siempre con funciones del frame (`ramp(abs, a, b)`, `smootherstep`, `rng(seed)`), nunca con `Math.random` ni relojes.
- Si falta una pieza (pulmón, neurona, bacteria, hueso...), créala en `src/kit/` siguiendo el patrón: geometría procedural + `rimMaterial`, y añádela a `KitShowcase`.

## Problemas conocidos
- **Disco**: Remotion copia `public/` en cada bundle. Los scripts usan `.tmp/` del proyecto y `render.sh` limpia al terminar. Manual: `tools/clean-tmp.sh`. Mantén `public/` pequeño.
- Las props de composición se serializan a JSON: las composiciones reciben solo `slug` y buscan el episodio en `src/episodes.ts`.
- La primera carga tras instalar puede pasar el timeout ("Waiting for root component"). Basta con reintentar.
- Colores lavados → bajar luces o `clearcoat` (el fresnel de `rimMaterial` ya sólo ilumina bordes). El tone mapping NEUTRAL va en el composer (`Stage`).
- Python de python.org no trae certificados en esta Mac: las herramientas descargan con `curl`.
