# videos-ai — motor de cortos médicos animados

Cortos verticales (1080x1920, 30 fps, 30-75 s) de divulgación médica en español con animación 3D, en el estilo de las referencias: dentro del cuerpo, subtítulos karaoke arriba, etiquetas y cifras.
Para hacer un episodio, sigue la skill `.claude/skills/medical-short/SKILL.md` (flujo con puertas Evidencia → Apertura/Guion → Voz → Video).

## Estructura
- `src/engine/`: motor (no depende de ningún episodio).
  - `Episode.tsx` ensambla escenas, subtítulos, audio y SFX.
  - `Captions.tsx`: subtítulos karaoke.
  - `Overlays.tsx`: `Label` y `Callout` (cifras, reloj, check/cruz).
  - `Stage.tsx`: lienzo 3D, cámara por tomas y postproceso.
  - `Cover.tsx`: portada.
  - `timing.ts`: `t.w("palabra")`, curvas, `rng`.
  - `theme.ts`: paleta, fuente Montserrat, colores CPK.
- `src/kit/`: biblioteca 3D: `people/` (Human, Cast, poses, IK, síntomas), `scenes/` (escenarios y utilería), `anatomy/` (órganos, esqueleto, vasos, rayos X), `micro/`, más el kit base (vaso, plaquetas, corazón, Gut...). `mats.ts` (materiales), `lights.ts`, `geometry.ts` (utilidades).
- `src/engine/graphics.tsx`: gráficos 2D (ECG, checklist, contador...) para el campo `overlay` de las escenas. OJO: `Overlays.tsx` (Label/Callout) es otro archivo; en macOS no crees archivos que difieran solo en mayúsculas.
- `src/catalog/`: catálogo (una composición `Kit-<id>` por pieza) + `Showroom` (mundos) + `examples.tsx`. `docs/kit/`: guía generada con imágenes.
- `src/KitShowcase.tsx`: catálogo antiguo (5 piezas); usa `src/catalog`.
- `src/episodes.ts`: registro de episodios.
- `docs/EMPEZAR.md`: guía de instalación desde cero (Claude Code + repo) con el prompt para médicos nuevos.
- `episodes/<slug>/`: idea.md, evidence.md, guion.md, narracion.txt, voice.wav, words.json, episode.tsx, post.md.
  - `_template/` es la plantilla.
  - Doctor principal en todos los episodios: el Dr. Vic (`Cast.DrVic`; `Cast.Doctor` es el mismo).
  - `demo/`, `apendicitis/` e `infarto/` (cierra con el avatar `Cast.DrVic`) son ejemplos, con voz provisional de macOS (`.voz-apple` marca que la voz es sintética).
- `tools/`: setup.sh, new-episode.sh, pubmed.py, molecule.py, importar-voz.sh, voz-apple.sh, transcribe.sh (+ words.py), mix.sh, srt.py, make-sfx.sh, make-music.sh, stills.mjs, validar.mjs, draft.sh, render.sh, export-capcut.sh, qa.py, clean-tmp.sh.
- `public/`: `ep/<slug>/audio.wav` (mezcla), `sfx/`, `music/`, `models/`. Mantenerlo pequeño.
- `out/`: renders (ignorado). `.tmp/`: temporales de Remotion y whisper (ignorado). `.models/`: modelo de whisper.

## Comandos
- `npx remotion studio`: previsualizar.
- `npx tsc --noEmit`: typecheck.
- `node tools/stills.mjs <slug|KitShowcase> 30,120,240`: fotogramas de prueba.
- `node tools/catalogo.mjs [--cat X | --id Y | --check]`: catálogo, guía `docs/kit/` y verificación.
- `node tools/validar.mjs <slug>` (o `--catalogo personas`): validación automática (brazos que atraviesan el cuerpo, texto que tapa caras o se encima o se sale). Sale con error si hay problemas; `render.sh` la corre antes de renderizar.
- `tools/render.sh <slug>`: validación, video-voz/-musica/-sin-audio, capcut/, portada, QA y limpieza.
- Composición `Ep-<slug>` acepta props `captions` (bool) y `audio` (`all`|`sfx`|`none`) para exportar capas.

## Reglas técnicas
- Versiones fijadas (no subir sin probar): `three@0.180.0`, `postprocessing@6.37.8`, `@react-three/postprocessing@3.0.4`, `@react-three/fiber@9.3.0`, `@react-three/drei@10.7.9`, `remotion` y `@remotion/*` en 4.0.549. `overrides` fuerza una sola copia de three.
- Todo lo animado depende del frame (sin `Math.random`, `Date`, `useFrame` con delta). Así cada render es idéntico.
- Las composiciones reciben solo `{ slug }`: las props se serializan y las funciones de escenas se perderían.
- Modo validación: las composiciones aceptan `qa: true` (`src/engine/qa.tsx`, `withQA` en `Root.tsx`). En ese modo reportan por consola lo que se ve en cada fotograma; sin `qa` no cambian el render.
- Disco con poco espacio (~13 GB libres): los temporales van a `.tmp/` y se limpian con `tools/clean-tmp.sh`.
