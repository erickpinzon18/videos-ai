import React from "react";
import { ramp } from "../engine/timing";
import * as K from "../kit";
import { Cast } from "../kit";
import { Showroom } from "./Showroom";
import type { World } from "./Showroom";
import { Lineup } from "./Lineup";
import type { CatalogEntry } from "./types";

const room = (id: string, name: string, desc: string, usage: string, world: World, node: (f: number) => React.ReactNode, cam = K.CAMS.room): CatalogEntry => ({
  id,
  cat: "escenarios",
  name,
  desc,
  usage,
  dur: 150,
  render: (f) => (
    <Showroom f={f} world={world} cam={[{ ...cam.general[0], f: 0 }, { ...(cam.cerca ?? cam.general)[0], f: 150 }]}>
      {node(f)}
    </Showroom>
  ),
});

export const SCENES: CatalogEntry[] = [
  room("esc-recamara", "Recámara (noche)", "Recamara: cama, buró, lámpara (lamp 0..1), ventana con luna, reloj, tapete. time dia|tarde|noche. breathe anima la cobija.", `<Showroom world="night"><Recamara f={f} time="noche" /><Cast.Paciente f={f} pose="sit_bed" face="dolor" position={[0, 0, -0.6]} /></Showroom>`, "night", (f) => (
    <>
      <K.Recamara f={f} time="noche" />
      <Cast.Paciente f={f} pose="sit_bed" face="dolor" outfit="pijama" position={[0.2, 0, -0.35]} rotation={[0, 0.5, 0]} symptoms={[{ kind: "dolor", type: "colico", at: "flanco_der" }]} />
    </>
  )),
  room("esc-recamara-dia", "Recámara (día)", "La misma recámara de día, con alguien durmiendo (lie_side).", `<Recamara f={f} time="dia" />`, "home", (f) => (
    <>
      <K.Recamara f={f} time="dia" breathe={1} />
      <Cast.Pacienta f={f} pose="sleep" face="dormido" outfit="pijama" position={[-0.3, 0.5, -0.95]} rotation={[0, -Math.PI / 2, 0]} shadow={false} />
    </>
  )),
  room("esc-bano", "Baño", "Bano: inodoro, lavabo con espejo (foam, water 0..1), regadera, toalla, botiquín, jabón.", `<Bano f={f} foam={ramp(abs,a,b)} water={1} />`, "home", (f) => (
    <>
      <K.Bano f={f} foam={ramp(f, 30, 80)} water={1} />
      <Cast.Nina f={f} pose="wash_hands" poseStart={0} position={[0.0, 0, -1.25]} rotation={[0, Math.PI, 0]} />
    </>
  )),
  room("esc-cocina", "Cocina", "Cocina: barra, estufa (fire 0..1), refri (fridge 0..1 abre), mesa con sillas, fruta, café.", `<Cocina f={f} fire={1} />`, "home", (f) => (
    <>
      <K.Cocina f={f} fire={1} fridge={ramp(f, 40, 90)} />
      <Cast.Abuela f={f} pose="eat" position={[-0.9, 0, 0.1]} rotation={[0, Math.PI / 2, 0]} />
    </>
  )),
  room("esc-sala", "Sala", "Sala: sofá, mesa de centro, TV encendida, librero, planta.", `<Sala f={f} />`, "home", (f) => (
    <>
      <K.Sala f={f} />
      <Cast.Paciente f={f} pose="sit_chair" face="cansancio" position={[-0.3, 0.02, -1.25]} symptoms={[{ kind: "cansancio" }]} />
    </>
  )),
  room("esc-oficina", "Oficina", "Oficina: escritorio, monitor, silla, librero, ventana. Para postura, estrés, lumbalgia, ojo seco.", `<Oficina f={f} />`, "home", (f) => (
    <>
      <K.Oficina f={f} />
      <Cast.Oficinista f={f} pose="hold_back" face="dolor" position={[0.6, 0, -0.4]} rotation={[0, -0.6, 0]} symptoms={[{ kind: "dolor", type: "sordo", at: "lumbar" }]} />
    </>
  )),
  room("esc-consultorio", "Consultorio", "Consultorio: escritorio, monitor, camilla de exploración, cartel de agudeza visual, póster, lavabo, gel.", `<Showroom world="clinic"><Consultorio f={f} /><Cast.Doctora f={f} pose="explain" talk={1} /></Showroom>`, "clinic", (f) => (
    <>
      <K.Consultorio f={f} />
      <Cast.Doctora f={f} pose="explain" talk={1} face="hablar" position={[0.4, 0, -0.95]} rotation={[0, 0.3, 0]} />
      <Cast.Paciente f={f} pose="sit_chair" position={[0.45, 0.02, -0.5]} rotation={[0, Math.PI, 0]} />
    </>
  ), { ...K.CAMS.room, general: [{ f: 0, pos: [2.6, 1.9, 3.2], look: [0, 0.9, -0.9], fov: 42 }] }),
  room("esc-urgencias", "Urgencias", "Urgencias: letrero, recepción, sillas de espera, camilla, puerta TRIAGE, silla de ruedas.", `<Urgencias f={f} />`, "clinic", (f) => (
    <>
      <K.Urgencias f={f} />
      <Cast.Enfermero f={f} pose="explain" position={[0.6, 0, -1.0]} rotation={[0, 0.2, 0]} />
      <Cast.Paciente f={f} pose="walk_pain" face="dolor" position={[0.2, 0, 0.5]} rotation={[0, -2.4, 0]} symptoms={[{ kind: "dolor", type: "pulsatil", at: "fosa_iliaca_der" }]} />
    </>
  )),
  room("esc-hospital", "Cuarto de hospital", "CuartoHospital: cama articulada (incline), monitor de signos vitales (hr, ecg), suero con goteo, ventana.", `<CuartoHospital f={f} hr={110} ecg="taqui" />`, "clinic", (f) => (
    <>
      <K.CuartoHospital f={f} hr={88} />
      <Cast.Abuelo f={f} pose="lie_back" face="cansancio" outfit="bata_paciente" position={[0, 0.62, -0.75]} rotation={[0.45, 0, 0]} shadow={false} />
    </>
  )),
  room("esc-quirofano", "Quirófano", "Quirofano: mesa, lámpara cialítica, monitor. Estilizado, sin sangre.", `<Quirofano f={f} />`, "clinic", (f) => (
    <>
      <K.Quirofano f={f} />
      <Cast.Doctor f={f} pose="take_pulse" outfit="enfermeria" colors={{ top: "#3a8a9a" }} mask={1} position={[0.7, 0, -0.6]} rotation={[0, -Math.PI / 2, 0]} />
    </>
  )),
  room("esc-farmacia", "Farmacia", "Farmacia: anaqueles, mostrador, frascos, jarabe, gel, póster.", `<Farmacia f={f} />`, "clinic", (f) => (
    <>
      <K.Farmacia f={f} />
      <Cast.Enfermera f={f} pose="explain" position={[0, 0, -1.05]} />
    </>
  )),
  room("esc-calle", "Calle y hospital", "Calle: banqueta, fachada de hospital con letrero URGENCIAS, ambulancia con luces (lights). Usa world=\"outdoor\".", `<Showroom world="outdoor"><Calle f={f} ambulance={1} /></Showroom>`, "outdoor", (f) => (
    <>
      <K.Calle f={f} />
      <Cast.Pacienta f={f} pose="walk_pain" face="dolor" position={[1.0 - Math.min(f, 100) * 0.004, 0.15, -1.8 - Math.min(f, 100) * 0.008]} rotation={[0, Math.PI, 0]} />
    </>
  ), K.CAMS.calle),
  room("esc-ambulancia", "Ambulancia (interior)", "AmbulanciaInterior: camilla, monitor, suero, luces rojo/azul.", `<AmbulanciaInterior f={f} />`, "clinic", (f) => (
    <>
      <K.AmbulanciaInterior f={f} />
      <Cast.Paciente f={f} pose="lie_back" face="dolor" position={[0.2, 0.88, -0.6]} shadow={false} />
    </>
  ), { general: [{ f: 0, pos: [1.6, 1.6, 2.6], look: [-0.1, 0.8, -0.7], fov: 44 }] }),
  room("esc-parque", "Parque", "Parque: pasto, camino, árbol, banca, sol. pollen 0..1 (alergias). Usa world=\"outdoor\".", `<Showroom world="outdoor"><Parque f={f} pollen={1} /></Showroom>`, "outdoor", (f) => (
    <>
      <K.Parque f={f} pollen={1} />
      <Cast.Deportista f={f} pose="jog" position={[0.2, 0, 0.6 - (f % 150) * 0.01]} rotation={[0, Math.PI, 0]} />
      <Cast.Nino f={f} pose="sneeze" poseStart={30} face="estornudo" position={[0.9, 0, -0.8]} symptoms={[{ kind: "estornudo", start: 48 }]} />
    </>
  ), K.CAMS.parque),
  room("esc-gimnasio", "Gimnasio", "Gimnasio: caminadora con pantalla, pesas, tapete, agua.", `<Gimnasio f={f} />`, "home", (f) => (
    <>
      <K.Gimnasio f={f} />
      <Cast.Deportista f={f} pose="squat_exercise" position={[0.6, 0, 0.2]} rotation={[0, -0.4, 0]} />
    </>
  )),
  room("esc-escuela", "Salón de clases", "Escuela: pizarrón, pupitres, ventana.", `<Escuela f={f} />`, "home", (f) => (
    <>
      <K.Escuela f={f} />
      <Cast.Nino f={f} pose="cough" face="tos" position={[0.3, 0, 0.1]} symptoms={[{ kind: "tos" }]} scale={1} />
    </>
  )),
  room("esc-estudio", "Estudio (presentador)", "Estudio: piso infinito azul marino con reflejo. El fondo por defecto para la doctora que explica.", `<Showroom world="studio"><Estudio /><Cast.Doctora f={f} pose="explain" talk={1} /></Showroom>`, "studio", (f) => (
    <>
      <K.Estudio />
      <Cast.Doctora f={f} pose={f < 75 ? "wave_hand" : "explain"} talk={1} face="feliz" position={[0, 0, -0.5]} />
    </>
  ), { general: [{ f: 0, pos: [0.4, 1.4, 3.0], look: [0, 1.1, -0.5], fov: 38 }], cerca: [{ f: 0, pos: [0.2, 1.5, 2.0], look: [0, 1.35, -0.5], fov: 34 }] }),
];

// ───────── utilería en vitrina ─────────
type Item = { label: string; s?: number; node: React.ReactNode };
const shelf = (id: string, name: string, desc: string, usage: string, items: (f: number) => Item[], cell = 0.7, focusY = 0.25): CatalogEntry => ({
  id,
  cat: "utileria",
  name,
  desc,
  usage,
  render: (f) => (
    <Lineup
      f={f}
      cols={3}
      dx={cell}
      dy={cell * 1.1}
      dz={0.25}
      focusY={focusY}
      dist={cell * 7.6}
      fov={34}
      labelDy={-cell * 0.42}
      items={items(f).map((it) => ({ label: it.label, node: (pos) => <group position={pos} rotation={[0.25, -0.5 + f * 0.01, 0]} scale={it.s ?? 1}>{it.node}</group> }))}
    />
  ),
});

export const PROPS: CatalogEntry[] = [
  shelf("props-muebles", "Muebles", "Bed (hospital, incline, breathe), Sofa, Chair, Table, Desk, Nightstand, Lamp (on), Shelf, Plant, Fridge (open), Stove (fire), Counter.", `<Bed f={f} hospital incline={0.5} />  <Lamp on={1} />  <Fridge open={ramp(...)} />`, (f) => [
    { label: "Bed", s: 0.3, node: <K.Bed f={f} /> },
    { label: "Bed hospital", s: 0.3, node: <K.Bed f={f} hospital incline={0.6} color="#a9c8e8" /> },
    { label: "Sofa", s: 0.3, node: <K.Sofa /> },
    { label: "Chair / Table", s: 0.45, node: <><K.Table w={0.7} d={0.5} /><K.Chair position={[0, 0, 0.45]} rotation={[0, Math.PI, 0]} /></> },
    { label: "Lamp / Nightstand", s: 0.7, node: <><K.Nightstand /><K.Lamp position={[0, 0.5, 0]} on={0.5 + 0.5 * Math.sin(f * 0.1)} /></> },
    { label: "Fridge", s: 0.3, node: <K.Fridge open={ramp(f, 20, 80)} /> },
    { label: "Stove", s: 0.5, node: <K.Stove f={f} fire={1} /> },
    { label: "Shelf", s: 0.3, node: <K.Shelf /> },
    { label: "Plant", s: 0.6, node: <K.Plant /> },
  ], 0.75, 0.15),
  shelf("props-casa", "Casa y baño", "Toilet (lid), Sink (foam, water, mirror), Shower (on), Towel, Door (open, sign), Window (time), WallClock (hours), Calendar (day), Phone (ring, text), TV, Monitor.", `<WallClock hours={ramp(abs,a,b) * 6} />  <Calendar day={1 + ramp(...)*3} />  <Phone ring={1} text="911" />`, (f) => [
    { label: "Toilet", s: 0.7, node: <K.Toilet lid={ramp(f, 20, 60)} /> },
    { label: "Sink", s: 0.4, node: <K.Sink f={f} foam={1} water={1} /> },
    { label: "Door", s: 0.25, node: <K.Door open={ramp(f, 20, 80)} sign="URGENCIAS" /> },
    { label: "Window noche", s: 0.4, node: <K.Window time="noche" position={[0, 0.6, 0]} /> },
    { label: "WallClock", s: 1.2, node: <K.WallClock f={f} hours={f / 20} position={[0, 0.2, 0]} /> },
    { label: "Calendar", s: 1.2, node: <K.Calendar day={1 + f / 40} position={[0, 0.2, 0]} /> },
    { label: "Phone 911", s: 2.5, node: <K.Phone f={f} ring={1} text="911" position={[0, 0.08, 0]} /> },
    { label: "Monitor", s: 0.8, node: <K.Monitor f={f} /> },
    { label: "TV", s: 0.3, node: <K.TV f={f} /> },
  ], 0.75, 0.15),
  shelf("props-comida", "Comida y bebida", "Glass (level), Bottle, Mug (steam), Can, WineGlass, Beer, Cigarette (humo), Apple, Banana, Orange, Broccoli, Burger, Pizza, Fries, Bread, Candy, SaltShaker, SugarCubes, Plate (push).", `<Glass level={1 - ramp(abs,a,b)} />  <Cigarette f={f} />  <Burger />`, (f) => [
    { label: "Glass", s: 3, node: <K.Glass level={1 - ramp(f, 10, 110)} /> },
    { label: "Mug", s: 3, node: <K.Mug f={f} /> },
    { label: "Can / Bottle", s: 2.2, node: <><K.Can position={[-0.05, 0, 0]} /><K.Bottle position={[0.05, 0, 0]} /></> },
    { label: "Wine / Beer", s: 2.2, node: <><K.WineGlass position={[-0.05, 0, 0]} /><K.Beer position={[0.06, 0, 0]} /></> },
    { label: "Cigarette", s: 4, node: <K.Cigarette f={f} position={[0, 0.03, 0]} /> },
    { label: "Fruta", s: 2.6, node: <><K.Apple position={[-0.06, 0, 0]} /><K.Orange position={[0.04, 0, 0.03]} /><K.Banana position={[0, 0, -0.06]} /></> },
    { label: "Comida rápida", s: 2.4, node: <><K.Burger position={[-0.06, 0, 0]} /><K.Fries position={[0.07, 0, 0]} /><K.Pizza position={[0, 0, 0.08]} /></> },
    { label: "Sal y azúcar", s: 3, node: <><K.SaltShaker position={[-0.04, 0, 0]} /><K.SugarCubes position={[0.04, 0, 0]} /></> },
    { label: "Verdura / pan / dulce", s: 2.6, node: <><K.Broccoli position={[-0.06, 0, 0]} /><K.Bread position={[0.05, 0, 0]} /><K.Candy position={[0, 0, 0.06]} /></> },
  ], 0.75, 0.1),
  shelf("props-medicos-1", "Objetos médicos 1", "Thermometer (temp), BloodPressure (sys, dia, inflate), Glucometer (value), InsulinPen, Syringe (push), Vial, Inhaler (puff), PulseOximeter (spo2), PillBottle (open), Blister, Syrup, Stethoscope.", `<Thermometer temp={39.4} />  <Syringe push={ramp(...)} />  <PillBottle open={ramp(...)} />`, (f) => [
    { label: "Thermometer", s: 4, node: <K.Thermometer temp={36.5 + 3 * ramp(f, 10, 90)} /> },
    { label: "BloodPressure", s: 2.6, node: <K.BloodPressure sys={110 + 50 * ramp(f, 10, 90)} dia={75 + 20 * ramp(f, 10, 90)} inflate={ramp(f, 0, 60)} /> },
    { label: "Glucometer", s: 4, node: <K.Glucometer value={95 + 150 * ramp(f, 10, 90)} /> },
    { label: "Syringe / Vial", s: 3.5, node: <><K.Syringe push={ramp(f, 20, 90)} position={[-0.03, 0, 0]} /><K.Vial position={[0.04, 0, 0]} /></> },
    { label: "Inhaler", s: 3.5, node: <K.Inhaler f={f} puff={ramp(f, 30, 50)} /> },
    { label: "PulseOximeter", s: 5, node: <K.PulseOximeter f={f} spo2={98 - 10 * ramp(f, 20, 100)} /> },
    { label: "PillBottle", s: 3.5, node: <K.PillBottle open={ramp(f, 10, 100)} /> },
    { label: "Blister / Syrup", s: 3, node: <><K.Blister taken={f / 12} position={[-0.04, 0, 0.03]} /><K.Syrup position={[0.04, 0, -0.03]} /></> },
    { label: "InsulinPen / Steth", s: 2.4, node: <><K.InsulinPen press={ramp(f, 40, 60)} position={[-0.12, 0, 0]} /><K.Stethoscope position={[0.05, 0, -0.05]} /></> },
  ], 0.75, 0.08),
  shelf("props-medicos-2", "Objetos médicos 2", "VitalsMonitor (hr, spo2, bp, ecg normal|taqui|fibrilacion|infarto|plano, alarm), IVStand (goteo), Stretcher, Wheelchair, Crutch, Ultrasound, XRayFilm (torax|rodilla), FirstAidKit, HospitalSign, Ambulance (lights).", `<VitalsMonitor f={f} hr={130} ecg="infarto" alarm />  <IVStand f={f} />`, (f) => [
    { label: "Monitor normal", s: 0.65, node: <K.VitalsMonitor f={f} /> },
    { label: "Monitor infarto", s: 0.65, node: <K.VitalsMonitor f={f} hr={124} spo2={91} bp="90/60" ecg="infarto" alarm /> },
    { label: "IVStand", s: 0.45, node: <K.IVStand f={f} /> },
    { label: "Stretcher", s: 0.32, node: <K.Stretcher /> },
    { label: "Wheelchair / Crutch", s: 0.6, node: <><K.Wheelchair position={[-0.2, 0, 0]} /><K.Crutch position={[0.45, 0, 0]} rotation={[0, 0, 0.1]} /></> },
    { label: "Ultrasound", s: 0.55, node: <K.Ultrasound f={f} /> },
    { label: "XRayFilm", s: 1.1, node: <K.XRayFilm position={[0, 0.3, 0]} /> },
    { label: "FirstAidKit / Sign", s: 0.35, node: <><K.FirstAidKit scale={2.5} position={[-0.5, 0, 0]} /><K.HospitalSign f={f} position={[0.5, 0, 0]} scale={0.6} /></> },
    { label: "Ambulance", s: 0.13, node: <K.Ambulance f={f} /> },
  ], 0.75, 0.35),
  shelf("props-higiene", "Higiene y prevención", "Soap (bubbles), Sanitizer, Toothbrush, Sunscreen, Repellent, Condom, MaskObj (cubrebocas), Bandaid, BandageRoll, Ointment, Drops.", `<Soap f={f} bubbles={1} />  <Sanitizer />`, (f) => [
    { label: "Soap", s: 3, node: <K.Soap f={f} /> },
    { label: "Sanitizer", s: 3, node: <K.Sanitizer /> },
    { label: "Toothbrush", s: 3, node: <K.Toothbrush /> },
    { label: "Sunscreen", s: 3, node: <K.Sunscreen /> },
    { label: "Repellent", s: 3, node: <K.Repellent /> },
    { label: "Cubrebocas", s: 3.5, node: <K.MaskObj /> },
    { label: "Bandaid / Venda", s: 3.5, node: <><K.Bandaid position={[-0.04, 0, 0]} /><K.BandageRoll position={[0.04, 0, 0]} /></> },
    { label: "Pomada / Gotas", s: 3.5, node: <><K.Ointment position={[-0.03, 0, 0]} /><K.Drops position={[0.06, 0, 0]} /></> },
    { label: "Condón", s: 5, node: <K.Condom /> },
  ], 0.75, 0.08),
];
