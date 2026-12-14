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
   - **Valida** con `node tools/validar.mjs <slug>` (~20 s; reporte en `out/<slug>/validacion.md`). Es obligatorio y debe quedar **sin errores** antes del render (`render.sh` lo corre y se detiene si hay errores):
     - `choque`: un brazo o una mano atraviesa el cuerpo. `Human` ya corrige los brazos solo; si aun así sale, cambia la pose o usa `pole` en el `Reach`.
     - `tapa-cara`: un texto tapa ojos, nariz o boca. Mueve la etiqueta o el gráfico (arriba de la cabeza, y≈19, o a un lado).
     - `texto-encimado`: dos textos se enciman, p. ej. una etiqueta y los subtítulos (los subtítulos ocupan y≈7-12 %).
     - `texto-fuera`: un texto se sale de la pantalla. `encimadas`: dos personas en el mismo lugar.
     - Los avisos se revisan a ojo: `zona-botones` (texto en la columna derecha o abajo, donde la app pone botones y descripción) y `cara-cortada`.
     - Si cambias piezas del kit (`src/kit/people`), corre también `node tools/validar.mjs --catalogo personas`.
6. **Render**: `tools/draft.sh <slug>` para un borrador rápido. `tools/render.sh <slug> [--musica x.mp3] [--sin-capcut]` → `out/<slug>/`:
   - `video-voz.mp4`, `video-musica.mp4` (música como canción) y `video-sin-audio.mp4`;
   - `cover.png` y `qa/report.md`;
   - `capcut/`: video sin subtítulos, `subtitulos.srt`, voz, música y efectos por separado, más `LEEME.txt` (sólo esto: `tools/export-capcut.sh <slug>`).
   - En el QA, "POPS" en los inicios de escena y en el destello son cortes planeados. Cualquier otro, o "black"/"frozen", se corrige.
   - 🚦 **PUERTA VIDEO**: el usuario lo ve y aprueba.
7. **Post**: llena `post.md` (texto, referencias con PMID/enlace, aviso educativo, hashtags). La portada usa `cover.lines` (las líneas con `*` van en dorado) y `cover.frame`.

## Biblioteca 3D (`src/kit`, importar desde "../../src/kit")
**Antes de diseñar escenas, abre `docs/kit/README.md`**: catálogo con imágenes, props y ejemplo de uso de cada pieza (~100 entradas, ~250 recursos). Cada pieza también es una composición `Kit-<id>` en `npx remotion studio`. Para copiar escenas completas, mira `src/catalog/examples.tsx` (infarto, migraña, cálculo renal, gripe vs resfriado, lavado de manos, diabetes, asma, consulta).

- **Mundos** (fondo + luces + reflejos): `<Showroom f world="studio|home|night|outdoor|clinic|body|micro" cam={...}>` (`src/catalog/Showroom.tsx`). Úsalo en vez de armar Stage + luces a mano.
- **Personas** (`Human`, `Cast.*`): 7 tipos de cuerpo, complexión, 6 tonos de piel, 9 conjuntos de ropa, peinados, lentes/barba/cubrebocas/bastón, 16 expresiones (`face`, `faceFrom`, `faceBlend`, `talk`), ~60 poses y clips (`pose`, `from`+`blend`, `poseStart`; secuencias con `angles={poseTrack(abs, [[0,"stand"],[t.w("tose"),"cough"]])}`), manos (`withHands(angles, "n3")`), IK automático cuando la mano toca el cuerpo, `holdR`/`holdL` para objetos. Elenco fijo: `Cast.Doctora`, `Doctor` (= Dr. Vic), `Enfermera`, `Enfermero`, `Paciente`, `Pacienta`, `Nino`, `Nina`, `Abuelo`, `Abuela`, `Embarazada`, `Deportista`, `Oficinista`, y avatares de médicos reales: `Cast.DrVic` (Dr. Vic Armenta).
- **Doctor principal: el Dr. Vic (`Cast.DrVic`)**. Sale en TODOS los episodios: en la escena de cierre (explica el dato y pide compartir) y en cualquier papel de doctor (consulta, explicar, auscultar). No uses un doctor genérico; `Cast.Doctor` ya es el Dr. Vic. Solo si la historia pide una segunda médica, usa `Cast.Doctora` (ejemplo en `episodes/infarto/episode.tsx`, escena `dr-vic`: `explain` → `point_left` → `thumbs_up`, `talk={1}`, `face` de `hablar` a `sonrisa`, gráfico abajo en y≈72 para no tapar la cara). Para crear uno desde una foto, agrega un preset en `src/kit/people/cast.tsx` con `skin` (hex), `hair`/`hairColor`, `beard` (`true | "completa"`), `brow`, `eyeColor`, `glasses`, `outfit` (`scrubs`, `bata_medica`...), `colors`, `watch`. Si falta un peinado o prenda, agrégalo en `body.ts`/`Human.tsx`. Después agrega su entrada al catálogo (`src/catalog/people.tsx`), revisa con `node tools/catalogo.mjs --id <id>` y compara contra la foto. Pide permiso antes de usar la imagen de una persona real.
- **Síntomas** (`symptoms=[...]` en Human): dolor `punzante | opresivo | ardor | colico | pulsatil | sordo | electrico | calambre` en un ancla (`at`), dolor `irradiado` por un trayecto (`path`), y `fiebre, escalofrio, nausea, mareo, cansancio, falta_aire, palpitaciones, tos, estornudo, comezon, sarpullido, hinchazon, moreton, sangrado, entumecimiento, zumbido, ansiedad, deshidratacion`.
- **Rayos X**: `<Human xray={k} inside={<XrayOrgans f show={[...]} highlight pathology level />} />` muestra los órganos en su lugar.
- **Escenarios**: `Recamara, Bano, Cocina, Sala, Oficina, Consultorio, Urgencias, CuartoHospital, Quirofano, Farmacia, Calle, AmbulanciaInterior, Parque, Gimnasio, Escuela, Estudio` + `CAMS`. **Utilería** (~90): muebles, comida, objetos médicos (monitor de signos vitales con ECG, suero, glucómetro, baumanómetro, jeringa, inhalador...), higiene.
- **Órganos** (`OrganProps`: `highlight`, `pathology`, `level`, `cutaway`): Brain, Lungs, Airway, Stomach, Liver, Pancreas, Spleen, Kidneys, Intestines, Thyroid, Uterus, Prostate, Breast, Skin, Eye, Ear, Tooth, Sinuses, Throat, Heart, Gut (apéndice). **Esqueleto/vasos**: Spine, Ribcage, Pelvis, Skull, Knee, Bone, Muscle, Nerve, ArteryCross, Vein, CapillaryBed, Aneurysm, vaso por dentro (VesselWalls...).
- **Micro**: Neuron, Synapse, ImmuneCell, Antibody, FatCell, CancerCell, Bacterium, Virus, Fungus, Parasite, Pollen, Alveolus, IntestinalVilli, Cilia, Nephron, DNA, Chromosome, InsulinLock, LipoParticle, Crystal, Particles, DrugDissolve, Molecule (PubChem), Protein, Cell, plaquetas.
- **Gráficos 2D** (campo `overlay: (ctx) => <>...</>` de la escena, frames absolutos): ECGLine, VitalsHud, BarChart, CountUp, Checklist, Timeline, MythFact, Comparison, PainScale, BodyMap2D, ArrowPointer, Highlight, Headline, Source, Icon/IconPop (26 íconos). Además `labels` y `callouts` de siempre.
- Si falta una pieza, créala siguiendo el patrón (geometría procedural de `src/kit/geometry.ts` + materiales `M.*` / `useTissue`), agrégala a `src/catalog/*.tsx` y corre `node tools/catalogo.mjs --id <id>` para verla. `node tools/catalogo.mjs --check` verifica tiempo y determinismo.

### Síntoma → piezas recomendadas
| Tema | Personas / síntomas | Dentro del cuerpo | Gráficos |
|---|---|---|---|
| Infarto / dolor de pecho | `heart_attack`, `opresivo` en `pecho_centro`, `irradiado` `pecho_brazo_izq` | `XrayOrgans` corazón `infarto`, `Heart blockage`, `ArteryCross placa`, vaso + `Plaque` | `ECGLine infarto`, `VitalsHud` |
| Migraña / cefalea | `hold_temple` / `hold_head`, `pulsatil` en `sien_der` | `Brain migrana` | `PainScale` |
| EVC | `faint`, `mareo` | `Brain evc` | `Checklist` (señales) |
| Apendicitis / dolor abdominal | `hunch`, `walk_pain`, `irradiado` `ombligo_fid` | `Gut inflame/rupture`, `XrayOrgans apendice` | `BodyMap2D`, `Timeline` |
| Gastritis / reflujo / úlcera | `hunch`, `ardor` en `epigastrio` | `Stomach gastritis/reflujo/ulcera/helicobacter` | `MythFact` |
| Cálculo renal / IVU | `hold_flank`, `colico` + `irradiado` `lumbar_ingle_der` | `Kidneys calculo_renal/infeccion`, `Crystal calculo` | `PainScale` |
| Diabetes | `check_glucose`, `insulin`, `cansancio` | `InsulinLock resistance`, `Pancreas insulina`, `Glucometer` | `CountUp`, `BarChart` |
| Asma / EPOC / tabaco | `breathe_fast` + `falta_aire`, `inhaler` | `Airway asma/inhalador`, `Lungs`, `Cilia smoke`, `Alveolus` | `Checklist` |
| Gripe / COVID / infecciones | `cough` + `tos`, `sneeze` + `estornudo`, `fiebre`, `escalofrio` | `Virus`, `Bacterium`, `ImmuneCell`, `Lungs covid/neumonia` | `Comparison`, `MythFact` (antibióticos) |
| Colesterol / hipertensión | `Abuelo`, `Cocina` | `ArteryCross placa`, `LipoParticle ldl/hdl`, `Aneurysm` | `VitalsHud`, `BarChart` |
| Lumbalgia / hernia / ciática | `hold_back`, `sordo` en `lumbar`, `irradiado` `ciatica_der` | `Spine hernia`, `Nerve presion` | `BodyMap2D` |
| Artrosis / lesiones | `rub_knee`, `limp`, `hinchazon` | `Knee artrosis/ligamento_roto`, `Bone fractura`, `Muscle desgarro` | `Timeline` (recuperación) |
| Piel / quemaduras / alergias | `scratch`, `sarpullido`, `comezon` | `Skin quemadura/herida/acne/melanoma/alergia`, `Pollen`, `Parasite` | `Checklist` (ABCDE) |
| Salud mental / sueño | `ansiedad`, `cansancio`, `Recamara noche`, `sleep` | `Synapse block`, `Neuron` | `Timeline` |
| Embarazo / salud femenina | `Cast.Embarazada` | `Uterus embarazo/endometriosis/quistes`, `Breast nodulo` | `Timeline` (semanas) |
| Prevención / higiene | `wash_hands`, `put_mask`, `Bano` | `Bacterium`, `Soap` | `Checklist`, `IconPop` |

## Problemas conocidos
- **Disco**: Remotion copia `public/` en cada bundle. Los scripts usan `.tmp/` del proyecto y `render.sh` limpia al terminar. Manual: `tools/clean-tmp.sh`. Mantén `public/` pequeño.
- Las props de composición se serializan a JSON: las composiciones reciben solo `slug` y buscan el episodio en `src/episodes.ts`.
- La primera carga tras instalar puede pasar el timeout ("Waiting for root component"). Basta con reintentar.
- Colores lavados → bajar luces o `clearcoat` (el fresnel de `rimMaterial` ya sólo ilumina bordes). El tone mapping NEUTRAL va en el composer (`Stage`).
- Python de python.org no trae certificados en esta Mac: las herramientas descargan con `curl`.
