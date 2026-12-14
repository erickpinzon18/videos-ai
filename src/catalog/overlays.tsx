import React from "react";
import { AbsoluteFill } from "remotion";
import { ramp } from "../engine/timing";
import * as K from "../kit";
import { Showroom } from "./Showroom";
import type { CatalogEntry } from "./types";

const bg = (f: number, children: React.ReactNode, world: "studio" | "body" = "studio") => (
  <AbsoluteFill>
    <Showroom f={f} world={world} cam={[{ f: 0, pos: [0, 1.2, 4], look: [0, 1, 0], fov: 40 }]}>
      <K.Estudio />
    </Showroom>
    {children}
  </AbsoluteFill>
);

export const OVERLAYS: CatalogEntry[] = [
  {
    id: "ov-ecg-vitales",
    cat: "graficos",
    name: "ECG y signos vitales",
    desc: "ECGLine type normal | taqui | fibrilacion | infarto | plano (label, bpm). VitalsHud hr, spo2, bp, temp, alarm. En episodios van en el campo `overlay` de la escena.",
    usage: `overlay: () => <><ECGLine at={t.w("corazón")} type="infarto" label="ECG" bpm={118} /><VitalsHud at={t.w("presión")} hr={118} spo2={91} bp="90/60" alarm /></>`,
    dur: 150,
    render: (f) => bg(f, <>
      <K.ECGLine at={0} y={20} type="normal" label="Normal" bpm={72} />
      <K.ECGLine at={10} y={40} type="infarto" label="Infarto (ST elevado)" bpm={118} color="#ff5a5a" />
      <K.ECGLine at={20} y={60} type="fibrilacion" label="Fibrilación" color="#ffd84a" />
      <K.VitalsHud at={30} y={80} hr={72 + 50 * ramp(f, 60, 120)} spo2={98 - 8 * ramp(f, 60, 120)} bp="90/60" temp={36.8 + 2 * ramp(f, 60, 120)} alarm={f > 100} />
    </>),
  },
  {
    id: "ov-datos",
    cat: "graficos",
    name: "Barras y contador (CountUp)",
    desc: "BarChart (bars [{label, value, color}], unit, title) y CountUp (from → to, unit, prefix, label, decimals).",
    usage: `<BarChart at={a} title="Riesgo" bars={[{ label: "<24 h", value: 15 }, { label: ">24 h", value: 35, color: "#ff5a5a" }]} unit="%" />  <CountUp at={a} to={32} unit="%" label="se perforan" />`,
    dur: 150,
    render: (f) => bg(f, <>
      <K.CountUp at={0} to={1} from={0} y={18} prefix="" unit=" de cada 3" label="apendicitis se complican" size={120} />
      <K.BarChart at={20} y={55} title="Perforación según horas" unit="%" bars={[{ label: "< 24 h", value: 15, color: "#3dd16a" }, { label: "24-48 h", value: 28, color: "#f2b33a" }, { label: "> 48 h", value: 45, color: "#ff5a5a" }]} />
    </>),
  },
  {
    id: "ov-listas",
    cat: "graficos",
    name: "Checklist y línea de tiempo",
    desc: "Checklist (items [{text, at, ok?, icon?}]) para señales de alarma o pasos. Timeline (steps [{label, at}]) para horas, días o etapas.",
    usage: `<Checklist title="Señales de alarma" items={[{ text: "Dolor abajo a la derecha", at: t.w("dolor") }, ...]} />  <Timeline steps={[{ label: "0 h", at: a }, { label: "24 h", at: b }]} />`,
    dur: 150,
    render: (f) => bg(f, <>
      <K.Checklist y={12} title="Señales de alarma" items={[{ text: "Dolor abajo a la derecha", at: 5 }, { text: "Fiebre", at: 25, icon: "fire" }, { text: "Vómito", at: 45 }, { text: "Automedicarte", at: 65, ok: false }]} />
      <K.Timeline y={80} steps={[{ label: "0 h", at: 40 }, { label: "12 h", at: 70 }, { label: "24 h", at: 100, color: "#ff8a3a" }, { label: "48 h", at: 125, color: "#ff3a3a" }]} />
    </>),
  },
  {
    id: "ov-mito-comparacion",
    cat: "graficos",
    name: "Mito vs realidad y comparación",
    desc: "MythFact (myth, fact, flipAt: el mito se tacha y aparece la realidad). Comparison: pantalla dividida con títulos e íconos (pon dos escenas debajo).",
    usage: `<MythFact at={a} flipAt={b} myth="Los antibióticos curan la gripe" fact="La gripe es un virus: no sirven" />  <Comparison left={{ title: "Gripe", icon: "virus" }} right={{ title: "Resfriado" }} />`,
    dur: 150,
    render: (f) => bg(f, <>
      <K.Comparison at={0} y={14} left={{ title: "Gripe", color: "#ff8a5a", icon: "virus" }} right={{ title: "Resfriado", color: "#7ac8ff", icon: "drop" }} />
      <K.MythFact at={20} flipAt={70} y={58} myth="Los antibióticos curan la gripe" fact="La gripe es un virus: no sirven" />
    </>),
  },
  {
    id: "ov-dolor-cuerpo",
    cat: "graficos",
    name: "Escala de dolor y mapa del cuerpo",
    desc: "PainScale (value 0..10 animable, con caritas). BodyMap2D: silueta con puntos de dolor (pts x,y 0..1, label).",
    usage: `<PainScale at={a} value={ramp(abs, a, b) * 8} />  <BodyMap2D pts={[{ x: 0.38, y: 0.46, label: "Fosa ilíaca der." }]} />`,
    dur: 150,
    render: (f) => bg(f, <>
      <K.PainScale at={0} y={14} value={1 + 7 * ramp(f, 20, 110)} />
      <K.BodyMap2D at={10} x={45} y={60} pts={[{ x: 0.5, y: 0.42, at: 20, label: "Ombligo", color: "#ffd84a" }, { x: 0.38, y: 0.48, at: 70, label: "Abajo a la derecha" }]} />
    </>),
  },
  {
    id: "ov-senalar-iconos",
    cat: "graficos",
    name: "Señalar, íconos, titular y fuente",
    desc: "ArrowPointer (from → to en %, label), Highlight (círculo que pulsa), Headline (titular con líneas * en dorado), Source (cita PMID abajo), IconPop/Icon: heart, lung, drop, bolt, moon, sun, plate, pill, syringe, virus, bacteria, alert, phone, calendar, brain, stomach, check, cross, clock, fire, snow, water, walk, bed, food, no-smoking.",
    usage: `<ArrowPointer at={a} from={[20, 30]} to={[48, 52]} label="Apéndice" />  <Highlight at={a} x={48} y={52} />  <Source text="PMID 30215950" />`,
    dur: 150,
    render: (f) => bg(f, <>
      <K.Headline at={0} y={12} lines={["¿Dolor de panza?", "*¿Es el apéndice?"]} size={70} />
      <div style={{ position: "absolute", top: "28%", left: "5%", right: "5%", display: "flex", flexWrap: "wrap", gap: 14, justifyContent: "center" }}>
        {(["heart", "lung", "drop", "bolt", "moon", "sun", "plate", "pill", "syringe", "virus", "bacteria", "alert", "phone", "calendar", "brain", "stomach", "check", "cross", "clock", "fire", "snow", "water", "walk", "bed", "food", "no-smoking"] as K.IconName[]).map((n) => <K.Icon key={n} name={n} size={130} f={f} />)}
      </div>
      <K.ArrowPointer at={60} from={[25, 75]} to={[62, 86]} label="Aquí" />
      <K.Highlight at={70} x={70} y={86} />
      <K.Source at={30} text="Fuente: Snyder et al., Am Fam Physician 2018 · PMID 30215950" />
    </>),
  },
];
