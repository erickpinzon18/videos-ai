import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame } from "remotion";
import { ramp } from "../engine/timing";
import * as K from "../kit";
import { Cast } from "../kit";
import { Showroom } from "./Showroom";
import type { CatalogEntry } from "./types";

/**
 * Escenas de ejemplo (8 s, dos tomas cada una) que combinan la biblioteca. Cópialas a un episodio:
 * cada toma = una escena; los gráficos 2D van en `overlay`.
 */
const Shot: React.FC<{ from: number; dur: number; children: (f: number) => React.ReactNode }> = ({ from, dur, children }) => (
  <Sequence from={from} durationInFrames={dur}>
    <ShotInner>{children}</ShotInner>
  </Sequence>
);
const ShotInner: React.FC<{ children: (f: number) => React.ReactNode }> = ({ children }) => {
  const f = useCurrentFrame();
  return <AbsoluteFill>{children(f)}</AbsoluteFill>;
};

const ex = (id: string, name: string, desc: string, usage: string, a: (f: number) => React.ReactNode, b: (f: number) => React.ReactNode): CatalogEntry => ({
  id,
  cat: "ejemplos",
  name,
  desc,
  usage,
  dur: 240,
  render: () => (
    <AbsoluteFill>
      <Shot from={0} dur={120}>{a}</Shot>
      <Shot from={120} dur={120}>{b}</Shot>
    </AbsoluteFill>
  ),
});

export const EXAMPLES: CatalogEntry[] = [
  ex(
    "ej-infarto",
    "Ejemplo: infarto",
    "Toma 1: persona con dolor opresivo en el pecho que se irradia al brazo izquierdo + ECG de infarto y signos vitales. Toma 2: rayos X, el corazón con la zona sin riego.",
    `<Cast.Abuelo pose="heart_attack" face="dolor_fuerte" symptoms={[{ kind: "dolor", type: "opresivo", at: "pecho_centro" }, { kind: "dolor", type: "irradiado", path: "pecho_brazo_izq" }]} />  overlay: <ECGLine type="infarto" />`,
    (f) => (
      <>
        <Showroom f={f} world="studio" cam={[{ f: 0, pos: [0.6, 1.35, 3.1], look: [0, 1.15, 0], fov: 36 }, { f: 120, pos: [0.3, 1.3, 2.5], look: [0, 1.15, 0], fov: 34 }]}>
          <K.Estudio />
          <Cast.Abuelo f={f} pose="heart_attack" face="dolor_fuerte" faceFrom="preocupacion" faceBlend={ramp(f, 10, 30)} symptoms={[{ kind: "dolor", type: "opresivo", at: "pecho_centro" }, { kind: "dolor", type: "irradiado", path: "pecho_brazo_izq" }]} rotation={[0, 0.3, 0]} />
        </Showroom>
        <K.ECGLine at={20} y={16} type="infarto" label="ECG" bpm={118} color="#ff5a5a" />
        <K.VitalsHud at={45} y={88} hr={118} spo2={93} bp="90/60" temp={36.7} alarm />
      </>
    ),
    (f) => (
      <>
        <Showroom f={f} world="studio" cam={[{ f: 0, pos: [0.3, 1.3, 2.2], look: [0, 1.25, 0], fov: 34 }, { f: 120, pos: [0.15, 1.3, 1.6], look: [0.02, 1.25, 0], fov: 32 }]}>
          <Cast.Abuelo f={f + 120} pose="heart_attack" face="dolor" xray={ramp(f, 0, 25)} inside={<K.XrayOrgans f={f} show={["corazon", "pulmones"]} pathology={{ corazon: "infarto" }} level={{ corazon: ramp(f, 30, 100) }} />} rotation={[0, 0.3, 0]} />
        </Showroom>
        <K.Source at={40} text="Ejemplo de composición · usa tus fuentes (PMID)" />
      </>
    ),
  ),
  ex(
    "ej-migrana",
    "Ejemplo: migraña",
    "Toma 1: de noche en la recámara, persona sosteniéndose la sien con dolor pulsátil. Toma 2: el cerebro con la onda de la migraña recorriendo la corteza.",
    `<Recamara time="noche" />  <Cast.Pacienta pose="hold_temple" face="dolor" symptoms={[{ kind: "dolor", type: "pulsatil", at: "sien_der" }]} />  <Brain pathology="migrana" />`,
    (f) => (
      <Showroom f={f} world="night" cam={[{ f: 0, pos: [1.6, 1.6, 2.6], look: [0, 1.1, -0.6], fov: 40 }, { f: 120, pos: [0.9, 1.5, 1.6], look: [0.1, 1.3, -0.5], fov: 36 }]}>
        <K.Recamara f={f} time="noche" />
        <Cast.Pacienta f={f} pose="sit_bed" outfit="pijama" position={[0.1, 0, -0.35]} rotation={[0, 0.5, 0]} face="dolor" angles={{ ...K.poseAngles("hold_temple", f), y: -0.47, rHip: [-1.5, 0.05], lHip: [-1.5, -0.05], rKnee: 1.5, lKnee: 1.5 }} symptoms={[{ kind: "dolor", type: "pulsatil", at: "sien_der" }]} />
      </Showroom>
    ),
    (f) => (
      <Showroom f={f} world="body" cam={[{ f: 0, pos: [1.6, 0.6, 2.4], look: [0, 0, 0], fov: 38 }, { f: 120, pos: [1.0, 0.5, 2.0], look: [0, 0.05, 0], fov: 36 }]}>
        <K.Brain f={f} pathology="migrana" level={ramp(f, 10, 40)} rotation={[0, 0.6, 0]} />
      </Showroom>
    ),
  ),
  ex(
    "ej-calculo-renal",
    "Ejemplo: cálculo renal",
    "Toma 1: dolor en el flanco que se irradia a la ingle (cólico). Toma 2: riñón en corte y la piedra bajando por el uréter.",
    `<Human pose="hold_flank" symptoms={[{ kind: "dolor", type: "colico", at: "flanco_der" }, { kind: "dolor", type: "irradiado", path: "lumbar_ingle_der" }]} />  <Kidneys pathology="calculo_renal" level={ramp(...)} />`,
    (f) => (
      <Showroom f={f} world="studio" cam={[{ f: 0, pos: [-1.6, 1.2, 2.6], look: [0, 1.0, 0], fov: 36 }]}>
        <K.Estudio />
        <Cast.Paciente f={f} pose="hold_flank" face="dolor_fuerte" symptoms={[{ kind: "dolor", type: "colico", at: "flanco_der" }, { kind: "dolor", type: "irradiado", path: "lumbar_ingle_der" }]} rotation={[0, -0.9, 0]} />
      </Showroom>
    ),
    (f) => (
      <Showroom f={f} world="body" cam={[{ f: 0, pos: [0, -0.3, 3.4], look: [0, -0.4, 0], fov: 40 }]}>
        <K.Kidneys f={f} pathology="calculo_renal" level={ramp(f, 10, 110)} cutaway={0.5} />
      </Showroom>
    ),
  ),
  ex(
    "ej-gripe-resfriado",
    "Ejemplo: gripe vs resfriado",
    "Toma 1: pantalla dividida (Comparison): gripe con fiebre y malestar vs resfriado con estornudos. Toma 2: el virus de la gripe se pega a una célula y suelta su material genético.",
    `overlay: <Comparison left={{ title: "Gripe", icon: "virus" }} right={{ title: "Resfriado", icon: "drop" }} />  <Virus kind="gripe" inject={ramp(...)} />`,
    (f) => (
      <>
        <Showroom f={f} world="studio" cam={[{ f: 0, pos: [0, 1.3, 4.4], look: [0, 1.0, 0], fov: 38 }]}>
          <K.Estudio />
          <Cast.Pacienta f={f} pose="hug_self" face="fiebre" symptoms={[{ kind: "fiebre" }, { kind: "escalofrio" }]} position={[-0.6, 0, 0]} />
          <Cast.Paciente f={f} pose="sneeze" poseStart={30} face="estornudo" faceFrom="neutral" faceBlend={ramp(f, 40, 48)} symptoms={[{ kind: "estornudo", start: 48 }]} position={[0.6, 0, 0]} rotation={[0, -0.4, 0]} />
        </Showroom>
        <K.Comparison at={0} y={16} left={{ title: "Gripe", color: "#ff8a5a", icon: "virus" }} right={{ title: "Resfriado", color: "#7ac8ff", icon: "drop" }} />
      </>
    ),
    (f) => (
      <Showroom f={f} world="micro" cam={[{ f: 0, pos: [0.5, 0.2, 3.4], look: [0, -0.3, 0], fov: 38 }]}>
        <K.Cell f={f} position={[0, -1.6, 0]} scale={1.5} />
        <K.Virus f={f} kind="gripe" position={[0, 0.6 - 0.45 * ramp(f, 0, 50), 0]} inject={ramp(f, 55, 110)} scale={1.2} />
      </Showroom>
    ),
  ),
  ex(
    "ej-lavado-manos",
    "Ejemplo: lavado de manos",
    "Toma 1: niña lavándose las manos con espuma en el baño. Toma 2: bacterias que desaparecen entre burbujas de jabón.",
    `<Bano foam={1} water={1} />  <Cast.Nina pose="wash_hands" poseStart={0} />  <Bacterium scale={1 - ramp(...)} />  <Soap bubbles={1} />`,
    (f) => (
      <Showroom f={f} world="home" cam={[{ f: 0, pos: [1.2, 1.4, 0.8], look: [0, 0.9, -1.6], fov: 38 }]}>
        <K.Bano f={f} foam={ramp(f, 20, 60)} water={1} />
        <Cast.Nina f={f} pose="wash_hands" poseStart={0} position={[0.0, 0, -1.25]} rotation={[0, Math.PI, 0]} />
      </Showroom>
    ),
    (f) => (
      <Showroom f={f} world="micro" cam={[{ f: 0, pos: [0, 0, 4], look: [0, 0, 0], fov: 40 }]}>
        {Array.from({ length: 7 }, (_, i) => (
          <K.Bacterium key={i} f={f} shape={(["bacilo", "coco", "estafilococo"] as const)[i % 3]} color={["#6ad86a", "#ffb04a", "#ffd84a"][i % 3]} position={[Math.cos(i * 0.9) * 1.1, Math.sin(i * 0.9) * 1.6, 0]} scale={Math.max(0.001, 1 - ramp(f, 20 + i * 8, 60 + i * 8))} />
        ))}
        {Array.from({ length: 14 }, (_, i) => (
          <mesh key={`b${i}`} position={[Math.cos(i * 2.1) * 1.3, -2 + ((f * 0.02 + i * 0.3) % 4), Math.sin(i) * 0.5]} scale={0.12 + (i % 4) * 0.05}>
            <sphereGeometry args={[1, 20, 14]} />
            <meshPhysicalMaterial color="#e8f4ff" transparent opacity={0.3} roughness={0.05} clearcoat={1} />
          </mesh>
        ))}
      </Showroom>
    ),
  ),
  ex(
    "ej-diabetes",
    "Ejemplo: diabetes",
    "Toma 1: comida con azúcar y el glucómetro que sube. Toma 2: la insulina como llave; con resistencia la puerta no abre y la glucosa se queda afuera.",
    `<Glucometer value={100 + 140 * ramp(...)} />  <InsulinLock bind={ramp(...)} resistance={1} />`,
    (f) => (
      <Showroom f={f} world="home" cam={[{ f: 0, pos: [0, 0.35, 0.6], look: [0, 0.05, 0], fov: 38 }]}>
        <K.Table w={1.2} d={0.8} h={0.0} position={[0, -0.02, 0]} color="#c8b49a" />
        <K.Burger position={[-0.12, 0.01, 0.05]} />
        <K.Can position={[0.0, 0.01, -0.06]} />
        <K.Candy position={[0.05, 0.01, 0.1]} />
        <K.SugarCubes position={[-0.06, 0.01, 0.15]} />
        <K.Glucometer value={95 + 150 * ramp(f, 30, 100)} position={[0.14, 0.01, 0.06]} rotation={[-0.5, -0.3, 0]} scale={1.3} />
      </Showroom>
    ),
    (f) => (
      <Showroom f={f} world="micro" cam={[{ f: 0, pos: [0, 0, 2.6], look: [0, 0, 0], fov: 40 }]}>
        <K.InsulinLock f={f} bind={ramp(f, 10, 50)} resistance={f > 60 ? 1 : 0} />
      </Showroom>
    ),
  ),
  ex(
    "ej-asma",
    "Ejemplo: asma",
    "Toma 1: persona con falta de aire usando el inhalador. Toma 2: el bronquiolo se cierra (asma) y se vuelve a abrir con el medicamento.",
    `<Human pose="breathe_fast" symptoms={[{ kind: "falta_aire" }]} />  <Human pose="inhaler" holdR={<Inhaler puff={1} />} />  <Airway pathology="inhalador" level={ramp(...)} />`,
    (f) => (
      <Showroom f={f} world="studio" cam={[{ f: 0, pos: [0.5, 1.5, 2.2], look: [0, 1.4, 0], fov: 34 }]}>
        <K.Estudio />
        <Cast.Deportista f={f} pose={f < 60 ? "breathe_fast" : "inhaler"} from={f < 60 ? undefined : "breathe_fast"} blend={ramp(f, 60, 72)} face={f < 60 ? "preocupacion" : "alivio"} symptoms={f < 60 ? [{ kind: "falta_aire" }] : []} holdR={f >= 60 ? <K.Inhaler f={f} puff={ramp(f, 75, 85)} rotation={[0, 0, Math.PI]} scale={1} /> : undefined} rotation={[0, 0.3, 0]} />
      </Showroom>
    ),
    (f) => (
      <Showroom f={f} world="body" cam={[{ f: 0, pos: [0, 0, 3.2], look: [0, 0, 0], fov: 38 }]}>
        <K.Airway f={f} pathology={f < 60 ? "asma" : "inhalador"} level={f < 60 ? ramp(f, 0, 50) : ramp(f, 60, 110)} />
      </Showroom>
    ),
  ),
  ex(
    "ej-consulta",
    "Ejemplo: consulta (presentadora)",
    "Toma 1: la doctora saluda y explica en el estudio. Toma 2: en el consultorio cuenta 3 señales de alarma con los dedos mientras aparece la checklist.",
    `<Cast.Doctora pose="explain" talk={1} face="hablar" />  angles={withHands(poseAngles("count", f), "n3")}  overlay: <Checklist items={[...]} />`,
    (f) => (
      <Showroom f={f} world="studio" cam={[{ f: 0, pos: [0.3, 1.45, 2.4], look: [0, 1.35, 0], fov: 34 }]}>
        <K.Estudio />
        <Cast.Doctora f={f} pose={f < 50 ? "wave_hand" : "explain"} from={f < 50 ? undefined : "wave_hand"} blend={ramp(f, 50, 62)} talk={1} face="hablar" rotation={[0, 0.15, 0]} />
      </Showroom>
    ),
    (f) => (
      <>
        <Showroom f={f} world="clinic" cam={[{ f: 0, pos: [1.2, 1.45, 1.6], look: [0.3, 1.3, -0.9], fov: 36 }]}>
          <K.Consultorio f={f} />
          <Cast.Doctora f={f} angles={K.withHands(K.poseAngles("count", f), f < 40 ? "n1" : f < 75 ? "n2" : "n3")} talk={1} face="hablar" position={[0.3, 0, -0.95]} rotation={[0, 0.5, 0]} />
        </Showroom>
        <K.Checklist y={10} title="Ve a urgencias si:" items={[{ text: "El dolor no se quita", at: 5 }, { text: "Tienes fiebre", at: 40, icon: "fire" }, { text: "Vomitas todo", at: 75 }]} />
      </>
    ),
  ),
];
