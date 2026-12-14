import React from "react";
import { ramp } from "../engine/timing";
import { Human, Cast, EXPRESSIONS, Heart, withHands, poseAngles, XrayOrgans, ALL_ORGANS } from "../kit";
import type { BodyType, Expression, Outfit, Hair, PoseName, Symptom, PainType } from "../kit";
import { Lineup } from "./Lineup";
import { Showroom } from "./Showroom";
import type { CatalogEntry } from "./types";

const poseGrid = (id: string, name: string, poses: PoseName[], desc: string, extra: Partial<React.ComponentProps<typeof Human>> = {}): CatalogEntry => ({
  id,
  cat: "personas",
  name,
  desc,
  usage: `<Human f={f} pose="${poses[0]}" />  ·  transición: <Human f={f} from="stand" pose="${poses[0]}" blend={ramp(abs, a, a + 10)} />  ·  varias en el tiempo: angles={poseTrack(abs, [[0,"stand"],[t.w("tose"),"cough"]])}`,
  dur: 150,
  render: (f) => (
    <Lineup
      f={f}
      cols={3}
      dx={0.95}
      dy={2.35}
      dist={10.5}
      fov={34}
      items={poses.map((p) => ({ label: p, node: (pos) => <Human f={f} pose={p} poseStart={0} position={pos} rotation={[0, 0.35, 0]} {...extra} /> }))}
    />
  ),
});

const BODIES: [BodyType, string][] = [
  ["adulto", "adulto"],
  ["adulta", "adulta"],
  ["embarazada", "embarazada"],
  ["nino", "niño"],
  ["nina", "niña"],
  ["adulto_mayor", "adulto mayor"],
];

export const PEOPLE: CatalogEntry[] = [
  {
    id: "dr-vic",
    cat: "personas",
    name: "Dr. Vic Armenta",
    desc: "Cast.DrVic: avatar del Dr. Vic Armenta (cabello rizado con volumen, barba completa, filipina gris con V y bolsillo, estetoscopio negro, reloj). Poses típicas: steth_hold (foto de perfil), explain, thumbs_up; face sonrisa / hablar con talk.",
    usage: `<Cast.DrVic f={f} pose="explain" talk={1} face="hablar" />  <Cast.DrVic f={f} pose="steth_hold" face="sonrisa" />`,
    dur: 150,
    render: (f) => (
      <Showroom f={f} world="studio" cam={[{ f: 0, pos: [0, 1.35, 2.6], look: [0, 1.32, 0], fov: 34 }, { f: 150, pos: [0.25, 1.5, 1.6], look: [0, 1.5, 0], fov: 32 }]}>
        <Cast.DrVic f={f} pose={f < 90 ? "steth_hold" : "explain"} from="steth_hold" blend={ramp(f, 90, 102)} face={f < 90 ? "sonrisa" : "hablar"} talk={f < 90 ? 0 : 1} />
      </Showroom>
    ),
  },
  {
    id: "human-primer-plano",
    cat: "personas",
    name: "Primer plano",
    desc: "Cómo se ve una persona en plano medio (el encuadre típico de un episodio): la doctora explica y cuenta con los dedos.",
    usage: `<Cast.Doctora f={f} pose="count" angles={withHands(poseAngles("count", f), "n3")} talk={1} face="hablar" />`,
    render: (f) => (
      <Showroom f={f} world="studio" cam={[{ f: 0, pos: [0.35, 1.45, 2.3], look: [0, 1.35, 0], fov: 32 }]}>
        <Cast.Doctora f={f} angles={withHands(poseAngles(f < 60 ? "explain" : "count", f), f < 60 ? undefined : "n3")} talk={1} face="hablar" rotation={[0, 0.2, 0]} />
      </Showroom>
    ),
  },
  {
    id: "human-paciente-dolor",
    cat: "personas",
    name: "Paciente con dolor (plano medio)",
    desc: "Persona con dolor abdominal: pose hunch + cara dolor_fuerte + dolor pulsátil en fosa ilíaca derecha.",
    usage: `<Cast.Paciente f={f} pose="hunch" face="dolor_fuerte" symptoms={[{ kind: "dolor", type: "pulsatil", at: "fosa_iliaca_der" }]} />`,
    render: (f) => (
      <Showroom f={f} world="studio" cam={[{ f: 0, pos: [0.5, 1.25, 2.6], look: [0, 1.15, 0], fov: 34 }]}>
        <Cast.Paciente f={f} pose="hunch" face="dolor_fuerte" faceFrom="dolor" faceBlend={(f % 60) / 60} symptoms={[{ kind: "dolor", type: "pulsatil", at: "fosa_iliaca_der" }]} rotation={[0, 0.3, 0]} />
      </Showroom>
    ),
  },
  {
    id: "human-cuerpos",
    cat: "personas",
    name: "Tipos de cuerpo",
    desc: "Human body: adulto, adulta, embarazada (weeks), nino, nina, adulto_mayor, adulta_mayor. build: delgada | media | robusta. skin: s1..s6.",
    usage: `<Human f={f} body="embarazada" weeks={30} skin="s4" build="media" />`,
    render: (f) => (
      <Lineup
        f={f}
        cols={3}
        dx={0.95}
        dy={2.35}
        dist={10.5}
        fov={34}
        items={BODIES.map(([b, label], i) => ({ label, node: (pos) => <Human f={f} body={b} skin={(["s2", "s4", "s3", "s5", "s1", "s3"] as const)[i]} hair={b.includes("mayor") ? "canas_lados" : b === "adulta" || b === "embarazada" || b === "nina" ? "largo" : "corto"} hairColor={b.includes("mayor") ? "#d9d9dd" : "#2a1d16"} outfit={b === "nina" || b === "embarazada" ? "vestido" : "casual"} position={pos} rotation={[0, 0.3, 0]} /> }))}
      />
    ),
  },
  {
    id: "human-complexion",
    cat: "personas",
    name: "Complexión y piel",
    desc: "build delgada/media/robusta y los 6 tonos de piel (SKIN s1..s6).",
    usage: `<Human f={f} build="robusta" skin="s5" />`,
    render: (f) => (
      <Lineup
        f={f}
        cols={3}
        dx={0.95}
        dy={2.35}
        dist={10.5}
        fov={34}
        items={(["s1", "s2", "s3", "s4", "s5", "s6"] as const).map((s, i) => ({
          label: `${s} · ${(["delgada", "media", "robusta"] as const)[i % 3]}`,
          node: (pos) => <Human f={f} skin={s} build={(["delgada", "media", "robusta"] as const)[i % 3]} body={i % 2 ? "adulta" : "adulto"} hair={i % 2 ? "recogido" : "corto"} position={pos} rotation={[0, 0.3, 0]} colors={{ top: ["#2f8fa6", "#c4566e", "#3a9a6a", "#e2b33c", "#7b4fb5", "#d0703a"][i] }} />,
        }))}
      />
    ),
  },
  {
    id: "human-caras",
    cat: "personas",
    name: "Expresiones",
    desc: "face: " + Object.keys(EXPRESSIONS).join(", ") + ". Mezcla con faceFrom + faceBlend. talk 0..1 mueve la boca. Parpadeo automático.",
    usage: `<Human f={f} face="dolor" faceFrom="neutral" faceBlend={ramp(abs, a, a + 8)} />`,
    render: (f) => (
      <Lineup
        f={f}
        cols={3}
        dx={0.4}
        dy={0.44}
        dz={0.3}
        focusY={1.6}
        dist={4.6}
        fov={30}
        labelDy={-0.21}
        items={(Object.keys(EXPRESSIONS) as Expression[]).map((e, i) => ({ label: e, node: (pos) => <Human f={f + i * 13} face={e} skin={(["s2", "s3", "s4", "s5"] as const)[i % 4]} hair={i % 3 ? "corto" : "largo"} body={i % 2 ? "adulta" : "adulto"} position={pos} shadow={false} /> }))}
      />
    ),
  },
  {
    id: "human-ropa",
    cat: "personas",
    name: "Ropa",
    desc: "outfit: casual, pijama, deportiva, bata_paciente, bata_medica (con estetoscopio), enfermeria, oficina, escolar, vestido. colors={{top, bottom, accent}}.",
    usage: `<Human f={f} outfit="bata_medica" colors={{ top: "#5a8fd6", bottom: "#2b3550" }} />`,
    render: (f) => (
      <Lineup
        f={f}
        cols={3}
        dx={0.95}
        dy={2.35}
        dist={10.5}
        fov={34}
        items={(["casual", "pijama", "deportiva", "bata_paciente", "bata_medica", "enfermeria", "oficina", "escolar", "vestido"] as Outfit[]).slice(0, 9).map((o, i) => ({ label: o, node: (pos) => <Human f={f} outfit={o} body={o === "vestido" ? "adulta" : o === "escolar" ? "nino" : i % 2 ? "adulta" : "adulto"} hair={i % 2 ? "recogido" : "corto"} position={pos} rotation={[0, 0.3, 0]} /> }))}
      />
    ),
  },
  {
    id: "human-peinados",
    cat: "personas",
    name: "Peinados y accesorios",
    desc: "hair: corto, largo, recogido, rizado, calvo, canas_lados. glasses, beard, mask (0..1), cane (bastón).",
    usage: `<Human f={f} hair="rizado" glasses beard mask={ramp(abs, a, b)} />`,
    render: (f) => (
      <Lineup
        f={f}
        cols={3}
        dx={0.55}
        dy={0.62}
        dz={0.35}
        focusY={1.55}
        dist={4.4}
        fov={32}
        labelDy={-0.27}
        items={(
          [
            ["corto", {}],
            ["largo", { body: "adulta" }],
            ["recogido", { body: "adulta" }],
            ["rizado", { skin: "s5", hairColor: "#120c0a" }],
            ["calvo", { beard: true }],
            ["canas_lados", { hairColor: "#d9d9dd", glasses: true, body: "adulto_mayor" }],
            ["corto", { mask: 1, label: "cubrebocas" }],
            ["largo", { glasses: true, body: "adulta", hairColor: "#6a4026", label: "lentes" }],
            ["corto", { beard: true, hairColor: "#3a2a1e", label: "barba" }],
          ] as [Hair, Record<string, unknown>][]
        ).map(([h, o]) => ({ label: (o.label as string) ?? h, node: (pos) => <Human f={f} hair={h} {...(o as object)} position={pos} shadow={false} /> }))}
      />
    ),
  },
  {
    id: "elenco",
    cat: "personas",
    name: "Elenco fijo",
    desc: "Cast: personajes listos que se ven igual en todos los episodios: Doctora, Doctor (= Dr. Vic, el doctor principal), Enfermera, Enfermero, Paciente, Pacienta, Nino, Nina, Abuelo, Abuela, Embarazada, Deportista, Oficinista.",
    usage: `<Cast.Doctora f={f} pose="explain" talk={1} />  <Cast.Abuelo f={f} pose="hold_chest" face="dolor" />`,
    dur: 150,
    render: (f) => (
      <Lineup
        f={f}
        cols={4}
        dx={0.72}
        dy={1.95}
        dist={10.5}
        fov={34}
        items={(Object.keys(Cast) as (keyof typeof Cast)[]).slice(0, 12).map((k) => {
          const C = Cast[k];
          return { label: k, node: (pos) => <C f={f} position={pos} rotation={[0, 0.25, 0]} face="feliz" /> };
        })}
      />
    ),
  },
  poseGrid("poses-estar", "Poses: estar", ["stand", "sit_chair", "sit_bed", "squat", "kneel", "lie_side"], "Poses para estar: de pie, sentado en silla o cama, en cuclillas, de rodillas, acostado de lado. También lie_back, fetal, sleep."),
  poseGrid("poses-moverse", "Poses: moverse", ["walk", "walk_pain", "run", "stairs", "jog", "squat_exercise"], "Ciclos de movimiento (dependen de f): caminar, caminar adolorido (cojea), correr, subir escalera, trotar, sentadillas."),
  poseGrid("poses-sintomas-1", "Poses: síntomas 1", ["hunch", "hold_head", "hold_temple", "hold_chest", "heart_attack", "hold_back"], "Encorvado con manos en el abdomen, cefalea, sien, mano en el pecho, infarto (puño en el pecho, brazo izquierdo caído), lumbalgia.", { face: "dolor" }),
  poseGrid("poses-sintomas-2", "Poses: síntomas 2", ["hold_flank", "hold_throat", "rub_knee", "hold_ear", "rub_eyes", "hug_self"], "Flanco (cólico renal), garganta, rodilla, oído, tallarse los ojos, abrazarse (frío).", { face: "dolor" }),
  poseGrid("poses-sintomas-3", "Poses: síntomas 3", ["cough", "breathe_fast", "scratch", "fan", "toilet", "limp"], "Tos, respiración agitada, rascarse, abanicarse (calor), en el inodoro, cojear.", { face: "preocupacion" }),
  poseGrid("poses-cuidado", "Poses: cuidado", ["phone", "inhaler", "check_glucose", "insulin", "eat", "stretch"], "Llamar por teléfono (911), inhalador, medir glucosa, aplicar insulina, comer (sentado), estirarse."),
  poseGrid("poses-presentador", "Poses: presentador", ["explain", "point_right", "point_left", "thumbs_up", "wag_finger", "count"], "Para el doctor/a que explica: manos abiertas, señalar, pulgar arriba, negar con el dedo, contar (cambia la mano con withHands(angles, 'n3')).", { outfit: "bata_medica", body: "adulta", hair: "recogido", talk: 1 }),
  poseGrid("poses-presentador-2", "Poses: presentador 2", ["arms_crossed", "shrug", "wave_hand", "hands_on_hips", "auscultate", "take_pulse"], "Brazos cruzados, encogerse de hombros, saludar, manos en la cadera, auscultar, tomar el pulso.", { outfit: "bata_medica", talk: 0.6 }),
  poseGrid("poses-clips", "Acciones (clips)", ["sneeze", "vomit", "faint", "take_pill", "wash_hands", "get_up"], "Clips con principio y fin (usa poseStart = frame en que empieza): estornudar, vomitar, desmayarse, tomar pastilla con agua, lavarse las manos, levantarse. También drink, put_mask, sit_down, thumbs_up_pop."),
  poseGrid("poses-interaccion", "Poses: ayuda y emergencia", ["carry_baby", "help_up", "cpr", "hand_on_shoulder", "lie_back", "fetal"], "Cargar bebé, ayudar a levantarse, RCP (compresiones), mano en el hombro, acostado boca arriba, posición fetal (dolor abdominal)."),
  {
    id: "dolor-tipos",
    cat: "sintomas",
    name: "Tipos de dolor",
    desc: "symptoms={[{ kind: 'dolor', type, at }]}: punzante (agujas), opresivo (anillos que aprietan), ardor (llamas), colico (oleadas cada ~8 s), pulsatil (late), sordo (mancha difusa), electrico (rayos), calambre (tensión). Se anclan a una zona y siguen la pose.",
    usage: `<Human f={f} pose="hold_chest" symptoms={[{ kind: "dolor", type: "opresivo", at: "pecho_centro" }]} />`,
    dur: 240,
    render: (f) => (
      <Lineup
        f={f}
        cols={3}
        dx={0.5}
        dy={0.95}
        dz={0.3}
        focusY={1.2}
        dist={6.2}
        fov={32}
        labelDy={-0.46}
        items={(
          [
            ["punzante", "fosa_iliaca_der"],
            ["opresivo", "pecho_centro"],
            ["ardor", "epigastrio"],
            ["colico", "flanco_der"],
            ["pulsatil", "sien_der"],
            ["sordo", "epigastrio"],
            ["electrico", "rodilla_der"],
            ["calambre", "hipocondrio_izq"],
            ["pulsatil", "ombligo"],
          ] as [PainType, Symptom["at"]][]
        ).map(([type, at]) => ({ label: type, node: (pos) => <Human f={f} face="dolor" symptoms={[{ kind: "dolor", type, at }]} position={pos} shadow={false} /> }))}
      />
    ),
  },
  {
    id: "dolor-irradiado",
    cat: "sintomas",
    name: "Dolor irradiado",
    desc: "{ kind: 'dolor', type: 'irradiado', path }: pecho_brazo_izq (infarto), pecho_mandibula, lumbar_ingle_der (cálculo renal), ombligo_fid (apendicitis), ciatica_der, epigastrio_espalda (pancreatitis). progress 0..1 o en bucle.",
    usage: `<Human f={f} pose="heart_attack" symptoms={[{ kind: "dolor", type: "opresivo", at: "pecho_centro" }, { kind: "dolor", type: "irradiado", path: "pecho_brazo_izq" }]} />`,
    dur: 150,
    render: (f) => (
      <Lineup
        f={f}
        cols={3}
        dx={0.95}
        dy={2.35}
        dist={10.5}
        fov={34}
        items={(
          [
            ["pecho_brazo_izq", "heart_attack"],
            ["pecho_mandibula", "hold_chest"],
            ["lumbar_ingle_der", "hold_flank"],
            ["ombligo_fid", "hunch"],
            ["ciatica_der", "hold_back"],
            ["epigastrio_espalda", "hunch"],
          ] as const
        ).map(([path, pose]) => ({
          label: path,
          node: (pos) => <Human f={f} pose={pose} face="dolor" symptoms={[{ kind: "dolor", type: "irradiado", path }]} position={pos} rotation={[0, path === "ciatica_der" || path === "lumbar_ingle_der" ? 2.4 : 0.3, 0]} />,
        }))}
      />
    ),
  },
  {
    id: "sintomas-1",
    cat: "sintomas",
    name: "Síntomas 1",
    desc: "fiebre (ondas de calor y sudor), escalofrio (copos y temblor), nausea (espirales), mareo (estrellas), cansancio (Zzz), falta_aire (aire hacia la boca). Combínalos con face y pose.",
    usage: `<Human f={f} face="fiebre" symptoms={[{ kind: "fiebre" }]} />`,
    dur: 150,
    render: (f) => (
      <Lineup
        f={f}
        cols={3}
        dx={0.5}
        dy={0.8}
        dz={0.3}
        focusY={1.5}
        dist={5.8}
        fov={32}
        labelDy={-0.36}
        items={(
          [
            ["fiebre", "fiebre"],
            ["escalofrio", "frio"],
            ["nausea", "nausea"],
            ["mareo", "mareo"],
            ["cansancio", "cansancio"],
            ["falta_aire", "preocupacion"],
          ] as const
        ).map(([kind, face]) => ({ label: kind, node: (pos) => <Human f={f} face={face} symptoms={[{ kind }]} position={pos} shadow={false} /> }))}
      />
    ),
  },
  {
    id: "sintomas-2",
    cat: "sintomas",
    name: "Síntomas 2",
    desc: "palpitaciones, tos (gotas en ráfagas), estornudo (cono de gotas desde start), zumbido (ondas en el oído), ansiedad, deshidratacion.",
    usage: `<Human f={f} pose="sneeze" poseStart={a} symptoms={[{ kind: "estornudo", start: a + 18 }]} />`,
    dur: 150,
    render: (f) => (
      <Lineup
        f={f}
        cols={3}
        dx={0.5}
        dy={0.8}
        dz={0.3}
        focusY={1.5}
        dist={5.8}
        fov={32}
        labelDy={-0.36}
        items={(
          [
            ["palpitaciones", "preocupacion", "pecho_izq"],
            ["tos", "tos", undefined],
            ["estornudo", "estornudo", undefined],
            ["zumbido", "dolor", undefined],
            ["ansiedad", "preocupacion", undefined],
            ["deshidratacion", "cansancio", undefined],
          ] as const
        ).map(([kind, face, at]) => ({ label: kind, node: (pos) => <Human f={f} face={face} symptoms={[{ kind, at, start: 20 }]} position={pos} shadow={false} rotation={[0, kind === "tos" || kind === "estornudo" ? 0.8 : 0, 0]} /> }))}
      />
    ),
  },
  {
    id: "sintomas-piel",
    cat: "sintomas",
    name: "Síntomas en piel",
    desc: "sarpullido (manchas en el tronco), comezon, hinchazon, moreton, sangrado, entumecimiento: en cualquier zona con at.",
    usage: `<Human f={f} pose="scratch" symptoms={[{ kind: "comezon", at: "brazo_izq" }, { kind: "sarpullido", intensity: 0.8 }]} />`,
    render: (f) => (
      <Lineup
        f={f}
        cols={3}
        dx={0.95}
        dy={2.35}
        dist={10.5}
        fov={34}
        items={(
          [
            ["sarpullido", undefined, "stand", "deportiva"],
            ["comezon", "brazo_izq", "scratch", "deportiva"],
            ["hinchazon", "tobillo_der", "stand", "deportiva"],
            ["moreton", "brazo_der", "stand", "deportiva"],
            ["sangrado", "mano_der", "stand", "casual"],
            ["entumecimiento", "mano_izq", "stand", "casual"],
          ] as const
        ).map(([kind, at, pose, outfit]) => ({ label: kind, node: (pos) => <Human f={f} pose={pose} outfit={outfit} colors={kind === "sarpullido" ? { top: "#2f8fa6" } : undefined} symptoms={[{ kind, at, intensity: 1 }]} position={pos} rotation={[0, 0.2, 0]} /> }))}
      />
    ),
  },
  {
    id: "rayos-x-organos",
    cat: "personas",
    name: "Rayos X con órganos",
    desc: "XrayOrgans dentro de Human: cerebro, tiroides, pulmones, corazón, hígado, estómago, páncreas, bazo, riñones, intestinos, apéndice, útero, columna en su lugar. highlight / pathology / level por órgano.",
    usage: `<Human f={f} xray={1} inside={<XrayOrgans f={f} show={["estomago", "intestinos"]} highlight={{ estomago: 1 }} pathology={{ estomago: "ulcera" }} />} />`,
    dur: 180,
    render: (f) => (
      <Lineup
        f={f}
        cols={2}
        dx={0.95}
        dy={2.3}
        dist={7.6}
        fov={34}
        focusY={1.0}
        labelDy={-1.0}
        items={[
          { label: "todos", node: (pos) => <Human f={f} xray={1} position={pos} rotation={[0, Math.sin(f * 0.02) * 0.4, 0]} inside={<XrayOrgans f={f} show={["cerebro", "tiroides", ...ALL_ORGANS]} />} /> },
          { label: "corazón (infarto)", node: (pos) => <Human f={f} xray={ramp(f, 10, 40)} pose="heart_attack" face="dolor" position={pos} inside={<XrayOrgans f={f} show={["corazon", "pulmones"]} highlight={{ corazon: 1 }} pathology={{ corazon: "infarto" }} level={{ corazon: ramp(f, 40, 120) }} />} /> },
          { label: "apéndice", node: (pos) => <Human f={f} xray={ramp(f, 10, 40)} pose="hunch" face="dolor" position={pos} inside={<XrayOrgans f={f} show={["intestinos", "apendice"]} pathology={{ apendice: "apendicitis" }} level={{ apendice: ramp(f, 40, 120) }} />} /> },
          { label: "estómago (úlcera)", node: (pos) => <Human f={f} xray={ramp(f, 10, 40)} pose="hunch" body="adulta" face="dolor" position={pos} inside={<XrayOrgans f={f} show={["estomago", "higado"]} highlight={{ estomago: 1 }} pathology={{ estomago: "gastritis" }} level={{ estomago: ramp(f, 40, 120) }} />} /> },
        ]}
      />
    ),
  },
  {
    id: "rayos-x",
    cat: "personas",
    name: "Rayos X",
    desc: "xray 0..1: la persona se vuelve translúcida y muestra `inside` (órganos en coordenadas de la cintura: y=0 cintura). Úsalo para ligar síntoma ↔ órgano.",
    usage: `<Human f={f} xray={ramp(abs, a, a + 20)} inside={<Heart f={f} scale={0.07} position={[0.03, 0.36, 0.02]} />} />`,
    render: (f) => (
      <Showroom f={f} world="studio" cam={[{ f: 0, pos: [0, 1.25, 3.2], look: [0, 1.2, 0], fov: 34 }]}>
        <Human f={f} xray={ramp(f, 20, 60)} face="dolor" pose="hold_chest" symptoms={[{ kind: "dolor", type: "opresivo", at: "pecho_centro", intensity: ramp(f, 60, 80) }]} inside={<Heart f={f} scale={0.075} position={[0.03, 0.34, 0.02]} blockage={ramp(f, 70, 110)} />} />
      </Showroom>
    ),
  },
];
