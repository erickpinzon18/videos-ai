# Catálogo del kit 3D

> Generado por `node tools/catalogo.mjs`. No editar a mano: cambia la descripción en `src/catalog/*.tsx`.

Cada pieza es una composición `Kit-<id>` (ábrela en `npx remotion studio`, carpeta *Catalogo*). Las imágenes muestran 3 momentos de su animación.

Mundos (fondo + luces + reflejos) para mantener el estilo: `<Showroom world="studio|home|night|clinic|body|micro">` en `src/catalog/Showroom.tsx`.

## Índice

- [personas](#personas)
- [sintomas](#sintomas)
- [escenarios](#escenarios)
- [utileria](#utileria)
- [anatomia](#anatomia)
- [esqueleto](#esqueleto)
- [vasos](#vasos)
- [micro](#micro)
- [graficos](#graficos)
- [ejemplos](#ejemplos)
- [kit-base](#kit-base)

## personas

![personas](personas-1.jpg)

![personas](personas-2.jpg)

![personas](personas-3.jpg)

![personas](personas-4.jpg)

![personas](personas-5.jpg)

![personas](personas-6.jpg)

| Pieza | Qué es | Uso |
|---|---|---|
| **Dr. Vic Armenta** (`Kit-dr-vic`) | Cast.DrVic: avatar del Dr. Vic Armenta (cabello rizado con volumen, barba completa, filipina gris con V y bolsillo, estetoscopio negro, reloj). Poses típicas: steth_hold (foto de perfil), explain, thumbs_up; face sonrisa / hablar con talk. | `<Cast.DrVic f={f} pose="explain" talk={1} face="hablar" />  <Cast.DrVic f={f} pose="steth_hold" face="sonrisa" />` |
| **Primer plano** (`Kit-human-primer-plano`) | Cómo se ve una persona en plano medio (el encuadre típico de un episodio): la doctora explica y cuenta con los dedos. | `<Cast.Doctora f={f} pose="count" angles={withHands(poseAngles("count", f), "n3")} talk={1} face="hablar" />` |
| **Paciente con dolor (plano medio)** (`Kit-human-paciente-dolor`) | Persona con dolor abdominal: pose hunch + cara dolor_fuerte + dolor pulsátil en fosa ilíaca derecha. | `<Cast.Paciente f={f} pose="hunch" face="dolor_fuerte" symptoms={[{ kind: "dolor", type: "pulsatil", at: "fosa_iliaca_der" }]} />` |
| **Tipos de cuerpo** (`Kit-human-cuerpos`) | Human body: adulto, adulta, embarazada (weeks), nino, nina, adulto_mayor, adulta_mayor. build: delgada \| media \| robusta. skin: s1..s6. | `<Human f={f} body="embarazada" weeks={30} skin="s4" build="media" />` |
| **Complexión y piel** (`Kit-human-complexion`) | build delgada/media/robusta y los 6 tonos de piel (SKIN s1..s6). | `<Human f={f} build="robusta" skin="s5" />` |
| **Expresiones** (`Kit-human-caras`) | face: neutral, feliz, dolor, dolor_fuerte, nausea, mareo, cansancio, preocupacion, alivio, sorpresa, tos, estornudo, fiebre, frio, dormido, hablar, sonrisa. Mezcla con faceFrom + faceBlend. talk 0..1 mueve la boca. Parpadeo automático. | `<Human f={f} face="dolor" faceFrom="neutral" faceBlend={ramp(abs, a, a + 8)} />` |
| **Ropa** (`Kit-human-ropa`) | outfit: casual, pijama, deportiva, bata_paciente, bata_medica (con estetoscopio), enfermeria, oficina, escolar, vestido. colors={{top, bottom, accent}}. | `<Human f={f} outfit="bata_medica" colors={{ top: "#5a8fd6", bottom: "#2b3550" }} />` |
| **Peinados y accesorios** (`Kit-human-peinados`) | hair: corto, largo, recogido, rizado, calvo, canas_lados. glasses, beard, mask (0..1), cane (bastón). | `<Human f={f} hair="rizado" glasses beard mask={ramp(abs, a, b)} />` |
| **Elenco fijo** (`Kit-elenco`) | Cast: personajes listos que se ven igual en todos los episodios: Doctora, Doctor, Enfermera, Enfermero, Paciente, Pacienta, Nino, Nina, Abuelo, Abuela, Embarazada, Deportista, Oficinista. | `<Cast.Doctora f={f} pose="explain" talk={1} />  <Cast.Abuelo f={f} pose="hold_chest" face="dolor" />` |
| **Poses: estar** (`Kit-poses-estar`) | Poses para estar: de pie, sentado en silla o cama, en cuclillas, de rodillas, acostado de lado. También lie_back, fetal, sleep. | `<Human f={f} pose="stand" />  ·  transición: <Human f={f} from="stand" pose="stand" blend={ramp(abs, a, a + 10)} />  ·  varias en el tiempo: angles={poseTrack(abs, [[0,"stand"],[t.w("tose"),"cough"]])}` |
| **Poses: moverse** (`Kit-poses-moverse`) | Ciclos de movimiento (dependen de f): caminar, caminar adolorido (cojea), correr, subir escalera, trotar, sentadillas. | `<Human f={f} pose="walk" />  ·  transición: <Human f={f} from="stand" pose="walk" blend={ramp(abs, a, a + 10)} />  ·  varias en el tiempo: angles={poseTrack(abs, [[0,"stand"],[t.w("tose"),"cough"]])}` |
| **Poses: síntomas 1** (`Kit-poses-sintomas-1`) | Encorvado con manos en el abdomen, cefalea, sien, mano en el pecho, infarto (puño en el pecho, brazo izquierdo caído), lumbalgia. | `<Human f={f} pose="hunch" />  ·  transición: <Human f={f} from="stand" pose="hunch" blend={ramp(abs, a, a + 10)} />  ·  varias en el tiempo: angles={poseTrack(abs, [[0,"stand"],[t.w("tose"),"cough"]])}` |
| **Poses: síntomas 2** (`Kit-poses-sintomas-2`) | Flanco (cólico renal), garganta, rodilla, oído, tallarse los ojos, abrazarse (frío). | `<Human f={f} pose="hold_flank" />  ·  transición: <Human f={f} from="stand" pose="hold_flank" blend={ramp(abs, a, a + 10)} />  ·  varias en el tiempo: angles={poseTrack(abs, [[0,"stand"],[t.w("tose"),"cough"]])}` |
| **Poses: síntomas 3** (`Kit-poses-sintomas-3`) | Tos, respiración agitada, rascarse, abanicarse (calor), en el inodoro, cojear. | `<Human f={f} pose="cough" />  ·  transición: <Human f={f} from="stand" pose="cough" blend={ramp(abs, a, a + 10)} />  ·  varias en el tiempo: angles={poseTrack(abs, [[0,"stand"],[t.w("tose"),"cough"]])}` |
| **Poses: cuidado** (`Kit-poses-cuidado`) | Llamar por teléfono (911), inhalador, medir glucosa, aplicar insulina, comer (sentado), estirarse. | `<Human f={f} pose="phone" />  ·  transición: <Human f={f} from="stand" pose="phone" blend={ramp(abs, a, a + 10)} />  ·  varias en el tiempo: angles={poseTrack(abs, [[0,"stand"],[t.w("tose"),"cough"]])}` |
| **Poses: presentador** (`Kit-poses-presentador`) | Para el doctor/a que explica: manos abiertas, señalar, pulgar arriba, negar con el dedo, contar (cambia la mano con withHands(angles, 'n3')). | `<Human f={f} pose="explain" />  ·  transición: <Human f={f} from="stand" pose="explain" blend={ramp(abs, a, a + 10)} />  ·  varias en el tiempo: angles={poseTrack(abs, [[0,"stand"],[t.w("tose"),"cough"]])}` |
| **Poses: presentador 2** (`Kit-poses-presentador-2`) | Brazos cruzados, encogerse de hombros, saludar, manos en la cadera, auscultar, tomar el pulso. | `<Human f={f} pose="arms_crossed" />  ·  transición: <Human f={f} from="stand" pose="arms_crossed" blend={ramp(abs, a, a + 10)} />  ·  varias en el tiempo: angles={poseTrack(abs, [[0,"stand"],[t.w("tose"),"cough"]])}` |
| **Acciones (clips)** (`Kit-poses-clips`) | Clips con principio y fin (usa poseStart = frame en que empieza): estornudar, vomitar, desmayarse, tomar pastilla con agua, lavarse las manos, levantarse. También drink, put_mask, sit_down, thumbs_up_pop. | `<Human f={f} pose="sneeze" />  ·  transición: <Human f={f} from="stand" pose="sneeze" blend={ramp(abs, a, a + 10)} />  ·  varias en el tiempo: angles={poseTrack(abs, [[0,"stand"],[t.w("tose"),"cough"]])}` |
| **Poses: ayuda y emergencia** (`Kit-poses-interaccion`) | Cargar bebé, ayudar a levantarse, RCP (compresiones), mano en el hombro, acostado boca arriba, posición fetal (dolor abdominal). | `<Human f={f} pose="carry_baby" />  ·  transición: <Human f={f} from="stand" pose="carry_baby" blend={ramp(abs, a, a + 10)} />  ·  varias en el tiempo: angles={poseTrack(abs, [[0,"stand"],[t.w("tose"),"cough"]])}` |
| **Rayos X con órganos** (`Kit-rayos-x-organos`) | XrayOrgans dentro de Human: cerebro, tiroides, pulmones, corazón, hígado, estómago, páncreas, bazo, riñones, intestinos, apéndice, útero, columna en su lugar. highlight / pathology / level por órgano. | `<Human f={f} xray={1} inside={<XrayOrgans f={f} show={["estomago", "intestinos"]} highlight={{ estomago: 1 }} pathology={{ estomago: "ulcera" }} />} />` |
| **Rayos X** (`Kit-rayos-x`) | xray 0..1: la persona se vuelve translúcida y muestra `inside` (órganos en coordenadas de la cintura: y=0 cintura). Úsalo para ligar síntoma ↔ órgano. | `<Human f={f} xray={ramp(abs, a, a + 20)} inside={<Heart f={f} scale={0.07} position={[0.03, 0.36, 0.02]} />} />` |

## sintomas

![sintomas](sintomas-1.jpg)

![sintomas](sintomas-2.jpg)

| Pieza | Qué es | Uso |
|---|---|---|
| **Tipos de dolor** (`Kit-dolor-tipos`) | symptoms={[{ kind: 'dolor', type, at }]}: punzante (agujas), opresivo (anillos que aprietan), ardor (llamas), colico (oleadas cada ~8 s), pulsatil (late), sordo (mancha difusa), electrico (rayos), calambre (tensión). Se anclan a una zona y siguen la pose. | `<Human f={f} pose="hold_chest" symptoms={[{ kind: "dolor", type: "opresivo", at: "pecho_centro" }]} />` |
| **Dolor irradiado** (`Kit-dolor-irradiado`) | { kind: 'dolor', type: 'irradiado', path }: pecho_brazo_izq (infarto), pecho_mandibula, lumbar_ingle_der (cálculo renal), ombligo_fid (apendicitis), ciatica_der, epigastrio_espalda (pancreatitis). progress 0..1 o en bucle. | `<Human f={f} pose="heart_attack" symptoms={[{ kind: "dolor", type: "opresivo", at: "pecho_centro" }, { kind: "dolor", type: "irradiado", path: "pecho_brazo_izq" }]} />` |
| **Síntomas 1** (`Kit-sintomas-1`) | fiebre (ondas de calor y sudor), escalofrio (copos y temblor), nausea (espirales), mareo (estrellas), cansancio (Zzz), falta_aire (aire hacia la boca). Combínalos con face y pose. | `<Human f={f} face="fiebre" symptoms={[{ kind: "fiebre" }]} />` |
| **Síntomas 2** (`Kit-sintomas-2`) | palpitaciones, tos (gotas en ráfagas), estornudo (cono de gotas desde start), zumbido (ondas en el oído), ansiedad, deshidratacion. | `<Human f={f} pose="sneeze" poseStart={a} symptoms={[{ kind: "estornudo", start: a + 18 }]} />` |
| **Síntomas en piel** (`Kit-sintomas-piel`) | sarpullido (manchas en el tronco), comezon, hinchazon, moreton, sangrado, entumecimiento: en cualquier zona con at. | `<Human f={f} pose="scratch" symptoms={[{ kind: "comezon", at: "brazo_izq" }, { kind: "sarpullido", intensity: 0.8 }]} />` |

## escenarios

![escenarios](escenarios-1.jpg)

![escenarios](escenarios-2.jpg)

![escenarios](escenarios-3.jpg)

![escenarios](escenarios-4.jpg)

![escenarios](escenarios-5.jpg)

| Pieza | Qué es | Uso |
|---|---|---|
| **Recámara (noche)** (`Kit-esc-recamara`) | Recamara: cama, buró, lámpara (lamp 0..1), ventana con luna, reloj, tapete. time dia\|tarde\|noche. breathe anima la cobija. | `<Showroom world="night"><Recamara f={f} time="noche" /><Cast.Paciente f={f} pose="sit_bed" face="dolor" position={[0, 0, -0.6]} /></Showroom>` |
| **Recámara (día)** (`Kit-esc-recamara-dia`) | La misma recámara de día, con alguien durmiendo (lie_side). | `<Recamara f={f} time="dia" />` |
| **Baño** (`Kit-esc-bano`) | Bano: inodoro, lavabo con espejo (foam, water 0..1), regadera, toalla, botiquín, jabón. | `<Bano f={f} foam={ramp(abs,a,b)} water={1} />` |
| **Cocina** (`Kit-esc-cocina`) | Cocina: barra, estufa (fire 0..1), refri (fridge 0..1 abre), mesa con sillas, fruta, café. | `<Cocina f={f} fire={1} />` |
| **Sala** (`Kit-esc-sala`) | Sala: sofá, mesa de centro, TV encendida, librero, planta. | `<Sala f={f} />` |
| **Oficina** (`Kit-esc-oficina`) | Oficina: escritorio, monitor, silla, librero, ventana. Para postura, estrés, lumbalgia, ojo seco. | `<Oficina f={f} />` |
| **Consultorio** (`Kit-esc-consultorio`) | Consultorio: escritorio, monitor, camilla de exploración, cartel de agudeza visual, póster, lavabo, gel. | `<Showroom world="clinic"><Consultorio f={f} /><Cast.Doctora f={f} pose="explain" talk={1} /></Showroom>` |
| **Urgencias** (`Kit-esc-urgencias`) | Urgencias: letrero, recepción, sillas de espera, camilla, puerta TRIAGE, silla de ruedas. | `<Urgencias f={f} />` |
| **Cuarto de hospital** (`Kit-esc-hospital`) | CuartoHospital: cama articulada (incline), monitor de signos vitales (hr, ecg), suero con goteo, ventana. | `<CuartoHospital f={f} hr={110} ecg="taqui" />` |
| **Quirófano** (`Kit-esc-quirofano`) | Quirofano: mesa, lámpara cialítica, monitor. Estilizado, sin sangre. | `<Quirofano f={f} />` |
| **Farmacia** (`Kit-esc-farmacia`) | Farmacia: anaqueles, mostrador, frascos, jarabe, gel, póster. | `<Farmacia f={f} />` |
| **Calle y hospital** (`Kit-esc-calle`) | Calle: banqueta, fachada de hospital con letrero URGENCIAS, ambulancia con luces (lights). Usa world="outdoor". | `<Showroom world="outdoor"><Calle f={f} ambulance={1} /></Showroom>` |
| **Ambulancia (interior)** (`Kit-esc-ambulancia`) | AmbulanciaInterior: camilla, monitor, suero, luces rojo/azul. | `<AmbulanciaInterior f={f} />` |
| **Parque** (`Kit-esc-parque`) | Parque: pasto, camino, árbol, banca, sol. pollen 0..1 (alergias). Usa world="outdoor". | `<Showroom world="outdoor"><Parque f={f} pollen={1} /></Showroom>` |
| **Gimnasio** (`Kit-esc-gimnasio`) | Gimnasio: caminadora con pantalla, pesas, tapete, agua. | `<Gimnasio f={f} />` |
| **Salón de clases** (`Kit-esc-escuela`) | Escuela: pizarrón, pupitres, ventana. | `<Escuela f={f} />` |
| **Estudio (presentador)** (`Kit-esc-estudio`) | Estudio: piso infinito azul marino con reflejo. El fondo por defecto para la doctora que explica. | `<Showroom world="studio"><Estudio /><Cast.Doctora f={f} pose="explain" talk={1} /></Showroom>` |

## utileria

![utileria](utileria-1.jpg)

![utileria](utileria-2.jpg)

| Pieza | Qué es | Uso |
|---|---|---|
| **Muebles** (`Kit-props-muebles`) | Bed (hospital, incline, breathe), Sofa, Chair, Table, Desk, Nightstand, Lamp (on), Shelf, Plant, Fridge (open), Stove (fire), Counter. | `<Bed f={f} hospital incline={0.5} />  <Lamp on={1} />  <Fridge open={ramp(...)} />` |
| **Casa y baño** (`Kit-props-casa`) | Toilet (lid), Sink (foam, water, mirror), Shower (on), Towel, Door (open, sign), Window (time), WallClock (hours), Calendar (day), Phone (ring, text), TV, Monitor. | `<WallClock hours={ramp(abs,a,b) * 6} />  <Calendar day={1 + ramp(...)*3} />  <Phone ring={1} text="911" />` |
| **Comida y bebida** (`Kit-props-comida`) | Glass (level), Bottle, Mug (steam), Can, WineGlass, Beer, Cigarette (humo), Apple, Banana, Orange, Broccoli, Burger, Pizza, Fries, Bread, Candy, SaltShaker, SugarCubes, Plate (push). | `<Glass level={1 - ramp(abs,a,b)} />  <Cigarette f={f} />  <Burger />` |
| **Objetos médicos 1** (`Kit-props-medicos-1`) | Thermometer (temp), BloodPressure (sys, dia, inflate), Glucometer (value), InsulinPen, Syringe (push), Vial, Inhaler (puff), PulseOximeter (spo2), PillBottle (open), Blister, Syrup, Stethoscope. | `<Thermometer temp={39.4} />  <Syringe push={ramp(...)} />  <PillBottle open={ramp(...)} />` |
| **Objetos médicos 2** (`Kit-props-medicos-2`) | VitalsMonitor (hr, spo2, bp, ecg normal\|taqui\|fibrilacion\|infarto\|plano, alarm), IVStand (goteo), Stretcher, Wheelchair, Crutch, Ultrasound, XRayFilm (torax\|rodilla), FirstAidKit, HospitalSign, Ambulance (lights). | `<VitalsMonitor f={f} hr={130} ecg="infarto" alarm />  <IVStand f={f} />` |
| **Higiene y prevención** (`Kit-props-higiene`) | Soap (bubbles), Sanitizer, Toothbrush, Sunscreen, Repellent, Condom, MaskObj (cubrebocas), Bandaid, BandageRoll, Ointment, Drops. | `<Soap f={f} bubbles={1} />  <Sanitizer />` |

## anatomia

![anatomia](anatomia-1.jpg)

![anatomia](anatomia-2.jpg)

![anatomia](anatomia-3.jpg)

![anatomia](anatomia-4.jpg)

![anatomia](anatomia-5.jpg)

| Pieza | Qué es | Uso |
|---|---|---|
| **Brain (cerebro)** (`Kit-org-cerebro`) | Brain: hemisferios con surcos, cerebelo y tronco. pathology migrana \| evc \| convulsion \| demencia. lobes 0..1 colorea los lóbulos; glowLobe enciende uno. | `<Brain f={f} pathology="migrana" level={ramp(abs, a, b)} highlight={h} />` |
| **Lungs (pulmones)** (`Kit-org-pulmones`) | Lungs: tráquea con anillos, árbol bronquial, respiran. pathology asma \| neumonia \| epoc \| fumador \| covid. cutaway 0..1 los vuelve translúcidos y deja ver los bronquios. | `<Lungs f={f} pathology="asma" level={ramp(abs, a, b)} highlight={h} />` |
| **Airway (bronquiolo)** (`Kit-org-bronquiolo`) | Airway: bronquiolo en corte con músculo liso y moco. asma = se cierra; inhalador = se vuelve a abrir (level). | `<Airway f={f} pathology="asma" level={ramp(abs, a, b)} highlight={h} />` |
| **Stomach (estómago)** (`Kit-org-estomago`) | Stomach con esófago y duodeno; cutaway abre la cara frontal y deja ver los pliegues. gastritis \| ulcera \| reflujo \| helicobacter. | `<Stomach f={f} pathology="gastritis" level={ramp(abs, a, b)} highlight={h} />` |
| **Liver (hígado y vesícula)** (`Kit-org-higado`) | Liver + vesícula biliar. higado_graso \| cirrosis \| calculos (piedras en la vesícula) \| colecistitis. | `<Liver f={f} pathology="higado_graso" level={ramp(abs, a, b)} highlight={h} />` |
| **Pancreas y Spleen** (`Kit-org-pancreas-bazo`) | Pancreas (cabeza→cola, lobulado): pancreatitis \| insulina (islotes). Spleen (bazo): pathology crecido. | `<Pancreas f={f} pathology="pancreatitis" level={ramp(abs, a, b)} highlight={h} />` |
| **Kidneys (riñones y vías urinarias)** (`Kit-org-rinones`) | Kidneys + uréteres + vejiga. calculo_renal (piedra que baja; level = recorrido) \| infeccion (vejiga) \| insuficiencia. cutaway abre el riñón derecho. | `<Kidneys f={f} pathology="calculo_renal" level={ramp(abs, a, b)} highlight={h} />` |
| **Intestines (intestinos)** (`Kit-org-intestinos`) | Intestines: delgado en serpentina + marco del colon. diarrea \| estrenimiento \| colitis \| diverticulos. Para apendicitis en detalle usa Gut. | `<Intestines f={f} pathology="diarrea" level={ramp(abs, a, b)} highlight={h} />` |
| **Uterus (útero y ovarios)** (`Kit-org-utero`) | Uterus con trompas y ovarios: endometriosis \| quistes \| embarazo (crece y aparece el feto con level). | `<Uterus f={f} pathology="endometriosis" level={ramp(abs, a, b)} highlight={h} />` |
| **Prostate (próstata)** (`Kit-org-prostata`) | Prostate bajo la vejiga: crecida aprieta la uretra. | `<Prostate f={f} pathology="crecida" level={ramp(abs, a, b)} highlight={h} />` |
| **Breast (mama en corte)** (`Kit-org-mama`) | Breast en corte (educativo): lóbulos, conductos y grasa. nodulo aparece con level (autoexploración). | `<Breast f={f} pathology="nodulo" level={ramp(abs, a, b)} highlight={h} />` |
| **Skin (piel por capas)** (`Kit-org-piel`) | Skin: epidermis, dermis, grasa, pelos, glándula sudorípara y vaso. quemadura (level → grado 1, 2, 3) \| herida (cicatriza) \| acne \| melanoma \| alergia. | `<Skin f={f} pathology="quemadura" level={ramp(abs, a, b)} highlight={h} />` |
| **Eye (ojo en corte)** (`Kit-org-ojo`) | Eye en corte (eje en +x, corte hacia la cámara): córnea, iris, cristalino, retina y nervio óptico. catarata \| glaucoma \| conjuntivitis \| retinopatia. | `<Eye f={f} pathology="catarata" level={ramp(abs, a, b)} highlight={h} />` |
| **Ear (oído)** (`Kit-org-oido`) | Ear: pabellón, conducto, tímpano, huesecillos, cóclea y canales. otitis \| tapon. | `<Ear f={f} pathology="otitis" level={ramp(abs, a, b)} highlight={h} />` |
| **Tooth (muela en corte)** (`Kit-org-diente`) | Tooth: esmalte, dentina, pulpa, raíces, encía y hueso. caries (avanza a la pulpa) \| gingivitis. | `<Tooth f={f} pathology="caries" level={ramp(abs, a, b)} highlight={h} />` |
| **Sinuses (senos paranasales)** (`Kit-org-senos-garganta`) | Sinuses: cara translúcida con senos frontales y maxilares: sinusitis \| rinitis. Throat (garganta) aparte: faringitis \| amigdalitis. | `<Sinuses f={f} pathology="sinusitis" level={ramp(abs, a, b)} highlight={h} />` |
| **Throat (garganta)** (`Kit-org-garganta`) | Throat: faringe con amígdalas y úvula: faringitis \| amigdalitis (placas). | `<Throat f={f} pathology="faringitis" level={ramp(abs, a, b)} highlight={h} />` |
| **Thyroid (tiroides)** (`Kit-org-tiroides`) | Thyroid (mariposa sobre la tráquea): hipo \| hiper \| bocio. | `<Thyroid f={f} pathology="hipo" level={ramp(abs, a, b)} highlight={h} />` |

## esqueleto

![esqueleto](esqueleto-1.jpg)

![esqueleto](esqueleto-2.jpg)

| Pieza | Qué es | Uso |
|---|---|---|
| **Spine (columna)** (`Kit-esq-columna`) | Spine: vértebras, discos y médula. hernia (disco que presiona el nervio) \| escoliosis \| postura. | `<Spine f={f} pathology="hernia" level={ramp(abs, a, b)} highlight={h} />` |
| **Knee (rodilla en corte)** (`Kit-esq-rodilla`) | Knee: fémur, tibia, peroné, rótula, cartílago y meniscos. artrosis \| ligamento_roto \| inflamacion. | `<Knee f={f} pathology="artrosis" level={ramp(abs, a, b)} highlight={h} />` |
| **Bone (hueso en corte)** (`Kit-esq-hueso`) | Bone: cortical, esponjoso y médula. osteoporosis (poros crecen) \| fractura (level: 0 rota → 1 consolidada). | `<Bone f={f} pathology="osteoporosis" level={ramp(abs, a, b)} highlight={h} />` |
| **Muscle (músculo)** (`Kit-esq-musculo`) | Muscle: haz de fibras con tendones. contractura \| desgarro \| calambre. | `<Muscle f={f} pathology="contractura" level={ramp(abs, a, b)} highlight={h} />` |
| **Nerve (nervio)** (`Kit-esq-nervio`) | Nerve: axón con mielina e impulso. dano (mielina rota) \| presion (pinzado, p. ej. ciática). | `<Nerve f={f} pathology="dano" level={ramp(abs, a, b)} highlight={h} />` |
| **Ribcage, Pelvis, Skull** (`Kit-esq-huesos`) | Huesos estilizados: Ribcage (costillas y esternón), Pelvis, Skull (jaw 0..1 abre la mandíbula). | `<Ribcage f={f} />  <Pelvis f={f} />  <Skull f={f} jaw={0.5} />` |

## vasos

![vasos](vasos.jpg)

| Pieza | Qué es | Uso |
|---|---|---|
| **ArteryCross (arteria en corte)** (`Kit-vaso-arteria`) | ArteryCross: corte de arteria. placa (crece y cierra la luz, LDL alrededor) \| trombo. Ideal para colesterol. | `<ArteryCross f={f} pathology="placa" level={ramp(abs, a, b)} highlight={h} />` |
| **Vein (vena con válvulas)** (`Kit-vaso-vena`) | Vein con válvulas y flujo: varices (se dilata, se tuerce, la sangre regresa). | `<Vein f={f} pathology="varices" level={ramp(abs, a, b)} highlight={h} />` |
| **CapillaryBed y Aneurysm** (`Kit-vaso-capilares-aneurisma`) | CapillaryBed: red entre arteriola (roja) y vénula (azul) con oxígeno saliendo. Aneurysm: level = tamaño; late y brilla cuando es grande. | `<CapillaryBed f={f} />  <Aneurysm f={f} level={ramp(abs, a, b)} />` |

## micro

![micro](micro-1.jpg)

![micro](micro-2.jpg)

| Pieza | Qué es | Uso |
|---|---|---|
| **Neurona y sinapsis** (`Kit-mic-neuronas`) | Neuron (impulso que viaja; fire, progress) y Synapse (release 0..1 neurotransmisor; block 0..1 bloqueo de recaptura, p. ej. antidepresivos). | `<Neuron f={f} />  <Synapse f={f} release={1} block={ramp(...)} />` |
| **Sistema inmune** (`Kit-mic-inmune`) | ImmuneCell kind: neutrofilo \| macrofago (engulf 0..1 se come una bacteria) \| linfocito_t \| linfocito_b (con anticuerpos). Antibody (Y). | `<ImmuneCell f={f} kind="macrofago" engulf={ramp(...)} />` |
| **Bacterias** (`Kit-mic-bacterias`) | Bacterium shape: bacilo \| coco \| espiral \| estafilococo \| estreptococo. divide 0..1 (bipartición), resistant 0..1 (escudo de resistencia a antibióticos), flagella. | `<Bacterium f={f} shape="bacilo" divide={ramp(...)} resistant={1} />` |
| **Virus** (`Kit-mic-virus`) | Virus kind: gripe \| corona \| vih \| herpes \| rotavirus \| generico. inject 0..1 suelta su material genético (dentro de una célula). | `<Virus f={f} kind="gripe" inject={ramp(...)} />` |
| **Hongos, parásitos y alérgenos** (`Kit-mic-otros-microbios`) | Fungus (hifas y levaduras), Parasite kind: piojo \| acaro \| lombriz \| giardia, Pollen. | `<Parasite f={f} kind="piojo" />  <Pollen f={f} />` |
| **Otras células** (`Kit-mic-celulas`) | FatCell (fill 0..1 crece), CancerCell (divide 0..1), y el Cell del kit base. | `<FatCell f={f} fill={ramp(...)} />  <CancerCell f={f} divide={ramp(...)} />` |
| **Estructuras** (`Kit-mic-estructuras`) | Alveolus (O2 entra, CO2 sale; damage enfisema, fluid neumonía), IntestinalVilli (damage celiaquía), Cilia (smoke paraliza), Nephron (filtra; damage). | `<Alveolus f={f} />  <Cilia f={f} smoke={ramp(...)} />` |
| **Moléculas** (`Kit-mic-moleculas`) | DNA (unzip), Chromosome, InsulinLock (bind la insulina abre la puerta a la glucosa; resistance = diabetes tipo 2), LipoParticle (ldl \| hdl), Crystal (urato \| calculo \| colesterol), Particles (acido \| toxina \| o2 \| co2 \| glucosa \| agua), DrugDissolve (t). | `<InsulinLock f={f} bind={ramp(...)} resistance={0.8} />  <DNA f={f} unzip={ramp(...)} />` |

## graficos

![graficos](graficos-1.jpg)

![graficos](graficos-2.jpg)

| Pieza | Qué es | Uso |
|---|---|---|
| **ECG y signos vitales** (`Kit-ov-ecg-vitales`) | ECGLine type normal \| taqui \| fibrilacion \| infarto \| plano (label, bpm). VitalsHud hr, spo2, bp, temp, alarm. En episodios van en el campo `overlay` de la escena. | `overlay: () => <><ECGLine at={t.w("corazón")} type="infarto" label="ECG" bpm={118} /><VitalsHud at={t.w("presión")} hr={118} spo2={91} bp="90/60" alarm /></>` |
| **Barras y contador (CountUp)** (`Kit-ov-datos`) | BarChart (bars [{label, value, color}], unit, title) y CountUp (from → to, unit, prefix, label, decimals). | `<BarChart at={a} title="Riesgo" bars={[{ label: "<24 h", value: 15 }, { label: ">24 h", value: 35, color: "#ff5a5a" }]} unit="%" />  <CountUp at={a} to={32} unit="%" label="se perforan" />` |
| **Checklist y línea de tiempo** (`Kit-ov-listas`) | Checklist (items [{text, at, ok?, icon?}]) para señales de alarma o pasos. Timeline (steps [{label, at}]) para horas, días o etapas. | `<Checklist title="Señales de alarma" items={[{ text: "Dolor abajo a la derecha", at: t.w("dolor") }, ...]} />  <Timeline steps={[{ label: "0 h", at: a }, { label: "24 h", at: b }]} />` |
| **Mito vs realidad y comparación** (`Kit-ov-mito-comparacion`) | MythFact (myth, fact, flipAt: el mito se tacha y aparece la realidad). Comparison: pantalla dividida con títulos e íconos (pon dos escenas debajo). | `<MythFact at={a} flipAt={b} myth="Los antibióticos curan la gripe" fact="La gripe es un virus: no sirven" />  <Comparison left={{ title: "Gripe", icon: "virus" }} right={{ title: "Resfriado" }} />` |
| **Escala de dolor y mapa del cuerpo** (`Kit-ov-dolor-cuerpo`) | PainScale (value 0..10 animable, con caritas). BodyMap2D: silueta con puntos de dolor (pts x,y 0..1, label). | `<PainScale at={a} value={ramp(abs, a, b) * 8} />  <BodyMap2D pts={[{ x: 0.38, y: 0.46, label: "Fosa ilíaca der." }]} />` |
| **Señalar, íconos, titular y fuente** (`Kit-ov-senalar-iconos`) | ArrowPointer (from → to en %, label), Highlight (círculo que pulsa), Headline (titular con líneas * en dorado), Source (cita PMID abajo), IconPop/Icon: heart, lung, drop, bolt, moon, sun, plate, pill, syringe, virus, bacteria, alert, phone, calendar, brain, stomach, check, cross, clock, fire, snow, water, walk, bed, food, no-smoking. | `<ArrowPointer at={a} from={[20, 30]} to={[48, 52]} label="Apéndice" />  <Highlight at={a} x={48} y={52} />  <Source text="PMID 30215950" />` |

## ejemplos

![ejemplos](ejemplos-1.jpg)

![ejemplos](ejemplos-2.jpg)

| Pieza | Qué es | Uso |
|---|---|---|
| **Ejemplo: infarto** (`Kit-ej-infarto`) | Toma 1: persona con dolor opresivo en el pecho que se irradia al brazo izquierdo + ECG de infarto y signos vitales. Toma 2: rayos X, el corazón con la zona sin riego. | `<Cast.Abuelo pose="heart_attack" face="dolor_fuerte" symptoms={[{ kind: "dolor", type: "opresivo", at: "pecho_centro" }, { kind: "dolor", type: "irradiado", path: "pecho_brazo_izq" }]} />  overlay: <ECGLine type="infarto" />` |
| **Ejemplo: migraña** (`Kit-ej-migrana`) | Toma 1: de noche en la recámara, persona sosteniéndose la sien con dolor pulsátil. Toma 2: el cerebro con la onda de la migraña recorriendo la corteza. | `<Recamara time="noche" />  <Cast.Pacienta pose="hold_temple" face="dolor" symptoms={[{ kind: "dolor", type: "pulsatil", at: "sien_der" }]} />  <Brain pathology="migrana" />` |
| **Ejemplo: cálculo renal** (`Kit-ej-calculo-renal`) | Toma 1: dolor en el flanco que se irradia a la ingle (cólico). Toma 2: riñón en corte y la piedra bajando por el uréter. | `<Human pose="hold_flank" symptoms={[{ kind: "dolor", type: "colico", at: "flanco_der" }, { kind: "dolor", type: "irradiado", path: "lumbar_ingle_der" }]} />  <Kidneys pathology="calculo_renal" level={ramp(...)} />` |
| **Ejemplo: gripe vs resfriado** (`Kit-ej-gripe-resfriado`) | Toma 1: pantalla dividida (Comparison): gripe con fiebre y malestar vs resfriado con estornudos. Toma 2: el virus de la gripe se pega a una célula y suelta su material genético. | `overlay: <Comparison left={{ title: "Gripe", icon: "virus" }} right={{ title: "Resfriado", icon: "drop" }} />  <Virus kind="gripe" inject={ramp(...)} />` |
| **Ejemplo: lavado de manos** (`Kit-ej-lavado-manos`) | Toma 1: niña lavándose las manos con espuma en el baño. Toma 2: bacterias que desaparecen entre burbujas de jabón. | `<Bano foam={1} water={1} />  <Cast.Nina pose="wash_hands" poseStart={0} />  <Bacterium scale={1 - ramp(...)} />  <Soap bubbles={1} />` |
| **Ejemplo: diabetes** (`Kit-ej-diabetes`) | Toma 1: comida con azúcar y el glucómetro que sube. Toma 2: la insulina como llave; con resistencia la puerta no abre y la glucosa se queda afuera. | `<Glucometer value={100 + 140 * ramp(...)} />  <InsulinLock bind={ramp(...)} resistance={1} />` |
| **Ejemplo: asma** (`Kit-ej-asma`) | Toma 1: persona con falta de aire usando el inhalador. Toma 2: el bronquiolo se cierra (asma) y se vuelve a abrir con el medicamento. | `<Human pose="breathe_fast" symptoms={[{ kind: "falta_aire" }]} />  <Human pose="inhaler" holdR={<Inhaler puff={1} />} />  <Airway pathology="inhalador" level={ramp(...)} />` |
| **Ejemplo: consulta (presentadora)** (`Kit-ej-consulta`) | Toma 1: la doctora saluda y explica en el estudio. Toma 2: en el consultorio cuenta 3 señales de alarma con los dedos mientras aparece la checklist. | `<Cast.Doctora pose="explain" talk={1} face="hablar" />  angles={withHands(poseAngles("count", f), "n3")}  overlay: <Checklist items={[...]} />` |

## kit-base

![kit-base](kit-base-1.jpg)

![kit-base](kit-base-2.jpg)

| Pieza | Qué es | Uso |
|---|---|---|
| **Interior de arteria** (`Kit-vaso`) | VesselWalls + RedCellFlow + PlateletFlow + Bokeh: corte de arteria con sangre fluyendo en +x. | `<Stage f={f} bg={C.bloodDeep} cam={...}><VesselLights /><VesselWalls f={f} /><RedCellFlow f={f} /><PlateletFlow f={f} /><Bokeh f={f} /></Stage>` |
| **Plaqueta / tapón / placa** (`Kit-plaqueta`) | Platelet (active 0..1 saca espículas), PlateletPlug (progress 0..1), Plaque (grow, rupture). | `<Platelet active={ramp(abs, a, b)} scale={0.5} />  <PlateletPlug progress={p} />  <Plaque f={f} grow={1} rupture={r} />` |
| **Corazón** (`Kit-corazon`) | Heart: late a bpm; blockage 0..1 muestra la zona sin riego (infarto). | `<Heart f={f} bpm={66} blockage={ramp(abs, a, b)} />` |
| **Colon y apéndice** (`Kit-intestino-apendice`) | Gut: ciego, colon, íleon y apéndice. inflame 0..1 (se hincha, enrojece, pus), rupture 0..1. | `<GutLights /><Gut f={f} inflame={ramp(abs, a, b)} rupture={r} />` |
| **Proteína y molécula** (`Kit-proteina-molecula`) | Protein (cúmulo de esferas con canal; blocked 0..1) y Molecule (datos de PubChem; build, highlight, hideH). | `<Protein f={f} blocked={b} />  <Molecule data={cafeina} f={f} build={ramp(f,0,50)} />` |
| **Célula y virus** (`Kit-celula-virus`) | Cell: membrana, núcleo, orgánulos; receptors>0 la convierte en virus/linfocito. | `<Cell f={f} />  <Cell f={f} nucleus={false} organelles={0} receptors={40} color="#7fd2ff" />` |
| **Pastillas** (`Kit-pastillas`) | Pill: tableta ranurada o cápsula bicolor. | `<Pill />  <Pill kind="capsule" color2="#e8423b" />` |
