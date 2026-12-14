import React, { useMemo } from "react";
import * as THREE from "three";
import { rimMaterial } from "../materials";
import { smootherstep } from "../../engine/timing";
const smoothK = (k: number) => smootherstep(k);
import { latheProfile, roundedBox } from "../geometry";
import { SKIN } from "../mats";
import type { SkinTone } from "../mats";
import { GroundShadow } from "../common";
import { dimsFor, outfitParts } from "./body";
import type { BodyType, Build, Hair, Outfit } from "./body";
import { Face } from "./face";
import type { Expression } from "./face";
import { poseAngles, mixAngles, BASE } from "./rig";
import type { Angles, Fingers, PoseName } from "./rig";
import { SymptomLayer } from "./symptoms";
import { armTarget, solveArm } from "./ik";
import type { Symptom } from "./symptoms";

/** Extremidad con forma (más gruesa arriba, punta redondeada), colgando hacia −y desde el origen. */
const limbGeo = (len: number, r0: number, r1: number) =>
  latheProfile(
    [
      [0.0001, r0 * 0.95],
      [r0 * 0.72, r0 * 0.62],
      [r0, 0],
      [(r0 + r1) / 2 * 1.02, -len * 0.5],
      [r1, -len],
      [r1 * 0.72, -len - r1 * 0.6],
      [0.0001, -len - r1 * 0.95],
    ].map(([a, b]) => [Math.round(a * 1e4) / 1e4, Math.round(b * 1e4) / 1e4] as [number, number]),
    28,
    40,
  );

export type HumanProps = {
  f: number;
  body?: BodyType;
  build?: Build;
  weeks?: number;
  skin?: SkinTone | string;
  hair?: Hair;
  hairColor?: string;
  outfit?: Outfit;
  /** colores de ropa: top (playera/bata), bottom (pantalón), accent (corbata, cuello, zapatos) */
  colors?: { top?: string; bottom?: string; accent?: string };
  glasses?: boolean;
  mask?: number; // cubrebocas 0..1 (aparece)
  /** barba: true (banda en la mandíbula) o "completa" (barba cerrada con bigote y patillas) */
  beard?: boolean | "completa";
  /** reloj en la muñeca izquierda (color de la correa) */
  watch?: string;
  /** grosor de cejas (1 normal) */
  brow?: number;
  eyeColor?: string;
  cane?: boolean;
  /** pose actual; con `from`+`blend` se mezcla desde la anterior. `poseStart` = frame en que empezó (clips). */
  pose?: PoseName;
  from?: PoseName;
  blend?: number;
  poseStart?: number;
  /** ángulos ya calculados (poseTrack): tiene prioridad sobre pose/from/blend */
  angles?: Angles;
  face?: Expression;
  faceFrom?: Expression;
  faceBlend?: number;
  talk?: number;
  /** mirar hacia un punto (giro de cabeza sumado a la pose), en grados [yaw, pitch] */
  look?: [number, number];
  symptoms?: Symptom[];
  /** rayos X 0..1: la ropa y la piel se vuelven translúcidas y se ve `inside` */
  xray?: number;
  /** contenido dentro del tronco (órganos), en coordenadas de la cintura: y=0 cintura, y≈torso hombros */
  inside?: React.ReactNode;
  /** objeto en la mano derecha / izquierda (pastilla, teléfono, vaso...) */
  holdR?: React.ReactNode;
  holdL?: React.ReactNode;
  shadow?: boolean;
  seed?: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
};

/** Mano con 4 dedos + pulgar (cada dedo en 2 falanges). Cuelga hacia −y; la palma mira a +z. */
const Hand: React.FC<{ fingers: Fingers; mat: THREE.Material; s: number; side: 1 | -1 }> = ({ fingers, mat, s, side }) => {
  const seg = 0.026 * s;
  const fr = 0.0105 * s;
  const fingerGeo = limbGeo(seg, fr, fr * 0.92);
  return (
    <group>
      <mesh material={mat} position={[0, -0.04 * s, 0]} scale={[0.048 * s, 0.05 * s, 0.024 * s]}>
        <sphereGeometry args={[1, 18, 14]} />
      </mesh>
      {[1, 2, 3, 4].map((i) => {
        const x = (-0.027 + (i - 1) * 0.018) * s * side;
        const len = i === 2 ? 1.08 : i === 4 ? 0.82 : 1;
        const c = fingers[i];
        return (
          <group key={i} position={[x, -0.078 * s, 0]} rotation={[-1.25 * c, 0, 0]} scale={[1, len, 1]}>
            <mesh geometry={fingerGeo} material={mat} />
            <group position={[0, -seg, 0]} rotation={[-1.35 * c, 0, 0]}>
              <mesh geometry={fingerGeo} material={mat} />
            </group>
          </group>
        );
      })}
      {/* pulgar: c > 0 se cierra sobre la palma, c < 0 apunta hacia arriba (pulgar arriba) */}
      <group position={[0.04 * s * side, -0.035 * s, 0.012 * s]} rotation={[-0.5 - 0.9 * fingers[0], 0, side * (0.7 + 0.6 * fingers[0] - (fingers[0] < 0 ? 2.6 * -fingers[0] : 0))]}>
        <mesh geometry={fingerGeo} material={mat} scale={[1.15, 1, 1.15]} />
        <group position={[0, -seg, 0]} rotation={[-0.6 * Math.max(0, fingers[0]), 0, 0]}>
          <mesh geometry={fingerGeo} material={mat} scale={[1.1, 0.9, 1.1]} />
        </group>
      </group>
    </group>
  );
};

/**
 * Persona estilizada tipo juguete de vinil (pies en y = 0, mira a +z, su derecha en −x).
 * Ver ejemplos en src/catalog/people.tsx. Poses: src/kit/people/rig.ts. Síntomas: ./symptoms.tsx.
 */
export const Human: React.FC<HumanProps> = (props) => {
  const {
    f,
    body = "adulto",
    build = "media",
    weeks = 30,
    skin = "s3",
    hair = "corto",
    hairColor = "#2a1d16",
    outfit = "casual",
    colors = {},
    glasses = false,
    mask = 0,
    beard = false,
    watch,
    brow = 1,
    eyeColor,
    cane = false,
    pose = "stand",
    from,
    blend = 1,
    poseStart = 0,
    angles,
    face = "neutral",
    faceFrom,
    faceBlend = 1,
    talk = 0,
    look,
    symptoms = [],
    xray = 0,
    inside,
    holdR,
    holdL,
    shadow = true,
    seed = 1,
    position,
    rotation,
    scale = 1,
  } = props;
  const skinHex = (SKIN as Record<string, string>)[skin] ?? skin;
  const d = useMemo(() => dimsFor(body, build, weeks), [body, build, weeks]);
  const top = colors.top ?? (outfit === "enfermeria" ? "#3fa39a" : outfit === "pijama" ? "#7f9ad6" : "#2f8fa6");
  const bottom = colors.bottom ?? (outfit === "escolar" ? "#283a63" : "#3d5a8a");
  const accent = colors.accent ?? "#c43c3c";
  const parts = useMemo(() => outfitParts(outfit, { top, bottom, accent }), [outfit, top, bottom, accent]);
  const isKid = body === "nino" || body === "nina";

  // materiales propios de esta persona (para poder volverlos translúcidos en rayos X sin afectar a otras)
  const mats = useMemo(() => {
    const cloth = (c: string) => rimMaterial({ color: c, rim: "#ffffff", rimStrength: 0.14, rimPower: 3, roughness: 0.82, clearcoat: 0 });
    const skinM = () => {
      const warm = new THREE.Color(skinHex).lerp(new THREE.Color("#ff9a7a"), 0.5);
      return rimMaterial({ color: skinHex, rim: `#${warm.getHexString()}`, rimStrength: 0.3, rimPower: 2.6, roughness: 0.55, clearcoat: 0.12, emissive: "#3a0e05", emissiveIntensity: 0.12 });
    };
    const pick = (c: string) => (c === "skin" ? skinM() : cloth(c));
    return {
      skin: skinM(),
      head: skinM(),
      torso: cloth(parts.torso),
      upper: cloth(parts.upper),
      fore: pick(parts.fore),
      pelvis: cloth(parts.pelvis),
      thigh: pick(parts.thigh),
      shin: pick(parts.shin),
      shoe: rimMaterial({ color: parts.shoe, rim: "#ffffff", rimStrength: 0.15, roughness: 0.45, clearcoat: 0.4 }),
      coat: parts.coat ? cloth(parts.coat) : null,
      skirt: parts.skirt ? cloth(parts.skirt) : null,
      tie: parts.tie ? rimMaterial({ color: parts.tie, rim: "#ffffff", rimStrength: 0.15, roughness: 0.5, clearcoat: 0.3 }) : null,
      collar: parts.collar ? cloth(parts.collar) : null,
      hair: rimMaterial({ color: hairColor, rim: "#c8a888", rimStrength: 0.25, rimPower: 2.4, roughness: 0.55, clearcoat: 0.35 }),
      // barba un poco más clara y mate que el pelo para que se lea como vello, no como un hueco
      beard: rimMaterial({ color: `#${new THREE.Color(hairColor).lerp(new THREE.Color("#6a4a36"), 0.35).getHexString()}`, rim: "#a88a70", rimStrength: 0.3, rimPower: 2.2, roughness: 0.9, clearcoat: 0 }),
      steth: rimMaterial({ color: "#2b2f3a", rim: "#8a90a8", rimStrength: 0.3, roughness: 0.35, clearcoat: 0.6 }),
      metal: rimMaterial({ color: "#c9ced8", rim: "#ffffff", rimStrength: 0.5, roughness: 0.2, clearcoat: 1 }),
      glass: rimMaterial({ color: "#1d2230", rim: "#9aa4c0", rimStrength: 0.4, roughness: 0.3, clearcoat: 0.8 }),
      mask: rimMaterial({ color: "#8fc6ea", rim: "#ffffff", rimStrength: 0.2, roughness: 0.8 }),
      cane: rimMaterial({ color: "#6a4a32", rim: "#c8a080", rimStrength: 0.2, roughness: 0.5, clearcoat: 0.4 }),
    };
  }, [skinHex, parts, hairColor]);

  // rayos X: todo se vuelve vidrio azulado con borde brillante
  const ghost = xray > 0.001;
  for (const m of Object.values(mats)) {
    if (!m) continue;
    const pm = m as THREE.MeshPhysicalMaterial;
    pm.transparent = ghost;
    pm.opacity = 1 - 0.82 * xray;
    pm.depthWrite = xray < 0.5;
    pm.emissive.set("#3a0e05").lerp(new THREE.Color("#4a7cff"), xray).multiplyScalar(0.12 + 0.25 * xray);
  }

  let a = angles ?? (from && blend < 1 ? mixAngles(poseAngles(from, f, f - poseStart), poseAngles(pose, f, f - poseStart), blend) : poseAngles(pose, f, f - poseStart));
  if (d.stoop) a = { ...a, spine: [a.spine[0] + d.stoop, a.spine[1], a.spine[2]], head: [a.head[0] - d.stoop * 0.6, a.head[1], a.head[2]] };
  // escalofrío: temblor fino de todo el cuerpo
  const chills = symptoms.find((x) => x.kind === "escalofrio");
  if (chills) a = { ...a, rz: a.rz + 0.012 * (chills.intensity ?? 1) * Math.sin(f * 1.9), ry: a.ry + 0.01 * (chills.intensity ?? 1) * Math.sin(f * 2.3) };
  // IK de brazos: si alguna pose de la mezcla "alcanza" una zona, la mano va ahí (hombro y codo calculados)
  const src = a._src;
  const ik = ([-1, 1] as const).map((side) => {
    const tg = src ? armTarget(src.A, src.B, smoothK(src.k), d, side) : armTarget(a, undefined, 1, d, side);
    return tg ? solveArm(a, d, side, tg.target, tg.pole) : null;
  });
  if (look) a = { ...a, head: [a.head[0] + (look[1] * Math.PI) / 180, a.head[1] + (look[0] * Math.PI) / 180, a.head[2]] };
  void BASE;

  // geometrías (cacheadas por medida)
  const g = useMemo(() => {
    const T = d.torso;
    // tronco: cintura → pecho → hombros, perfil de revolución aplastado en z
    const torso = latheProfile(
      [
        [0.0001, -0.03],
        [d.waist * 0.95, -0.02],
        [d.waist, 0.06],
        [(d.waist + d.chest) / 2 + 0.005, T * 0.35],
        [d.chest, T * 0.62],
        [Math.max(d.chest, d.shoulderX * 0.97), T * 0.83],
        [d.shoulderX * 0.82, T * 0.95],
        [0.06, T * 1.02],
        [0.0001, T * 1.03],
      ].map(([x, y]) => [Math.round(x * 1e4) / 1e4, Math.round(y * 1e4) / 1e4] as [number, number]),
      40,
      48,
    );
    const pelvis = latheProfile(
      [
        [0.0001, 0.06],
        [d.waist * 0.98, 0.06],
        [d.hipW, -0.02],
        [d.hipW * 0.92, -0.09],
        [0.0001, -0.12],
      ].map(([x, y]) => [Math.round(x * 1e4) / 1e4, Math.round(y * 1e4) / 1e4] as [number, number]),
      36,
      32,
    );
    // faldón de bata o falda: cono abierto de cintura a rodilla
    const skirtLen = parts.coat ? d.thigh + 0.08 : d.thigh * 0.85;
    const skirt = new THREE.CylinderGeometry(d.waist * 1.12, d.hipW * 1.55, skirtLen, 32, 1, true, parts.coat ? Math.PI * 0.08 : 0, parts.coat ? Math.PI * 1.84 : Math.PI * 2);
    skirt.translate(0, -skirtLen / 2, 0);
    return {
      torso,
      pelvis,
      skirt,
      skirtLen,
      upper: limbGeo(d.upper, d.armR, d.armR * 0.85),
      fore: limbGeo(d.fore, d.armR * 0.85, d.armR * 0.68),
      thigh: limbGeo(d.thigh, d.legR, d.legR * 0.74),
      shin: limbGeo(d.shin, d.legR * 0.74, d.legR * 0.56),
      shoe: roundedBox(d.foot * 0.5, d.legR * 0.85, d.foot, d.legR * 0.38),
    };
  }, [d, parts.coat]);

  const R = d.headR;
  const handS = isKid ? 0.7 : body === "adulta" || body === "embarazada" || body === "adulta_mayor" ? 0.92 : 1;
  const bellyR = d.belly > 0 ? d.waist * (0.75 + 0.55 * d.belly) : 0;

  // ─── cabello ───
  const hairNode = (() => {
    // casquete de pelo: inclinado hacia atrás para dejar ver la frente y las cejas
    const cap = (k = 1.07, tl = 1.5) => (
      <mesh material={mats.hair} rotation={[-0.64, 0, 0]} scale={[R * k, R * k * 1.02, R * k]}>
        <sphereGeometry args={[1, 32, 20, 0, Math.PI * 2, 0, tl]} />
      </mesh>
    );
    switch (hair) {
      case "calvo":
        return null;
      case "canas_lados":
        return (
          <mesh material={mats.hair} position={[0, R * 0.05, -R * 0.05]} rotation={[-Math.PI / 2 + 0.2, 0, -Math.PI * 0.1]} scale={[R * 1.0, R * 1.0, R * 0.7]}>
            <torusGeometry args={[0.93, 0.16, 10, 30, Math.PI * 1.2]} />
          </mesh>
        );
      case "largo":
        return (
          <group>
            {cap(1.08, 1.55)}
            {/* melena: cilindro abierto por delante (theta 0 = frente) */}
            <mesh material={mats.hair} position={[0, -R * 0.45, -R * 0.05]}>
              <cylinderGeometry args={[R * 1.05, R * 1.22, R * 1.45, 28, 1, true, Math.PI * 0.32, Math.PI * 1.36]} />
            </mesh>
          </group>
        );
      case "recogido":
        return (
          <group>
            {cap(1.07, 1.55)}
            <mesh material={mats.hair} position={[0, R * 0.62, -R * 0.82]} scale={R * 0.4}>
              <sphereGeometry args={[1, 18, 14]} />
            </mesh>
          </group>
        );
      case "rizado":
        return (
          <group>
            {cap(1.1, 1.6)}
            {Array.from({ length: 16 }, (_, i) => {
              const th = (i / 16) * Math.PI * 2;
              const el = 0.3 + 0.5 * ((i * 7) % 5) / 5;
              return (
                <mesh key={i} material={mats.hair} position={[Math.cos(th) * R * 0.95 * Math.cos(el), R * (0.35 + 0.6 * Math.sin(el)), Math.sin(th) * R * 0.95 * Math.cos(el) - R * 0.15]} scale={R * 0.32}>
                  <sphereGeometry args={[1, 12, 10]} />
                </mesh>
              );
            })}
          </group>
        );
      case "rizado_alto": {
        // lados cortos y rizos con volumen arriba (un mechón hacia el frente)
        const curls = Array.from({ length: 60 }, (_, i) => {
          const a = i * 2.39996;
          const r = Math.sqrt((i + 0.5) / 60);
          const x = Math.cos(a) * r * 0.78;
          const z = Math.sin(a) * r * 0.72 + 0.02;
          const y = 0.82 + 0.28 * Math.sqrt(Math.max(0, 1 - r * r)) + 0.04 * ((i * 5) % 3);
          return { p: [x * R, y * R, z * R] as [number, number, number], s: R * (0.15 + 0.04 * ((i * 7) % 4) / 3) };
        });
        return (
          <group>
            {cap(1.03, 1.3)}
            {curls.map((c, i) => (
              <mesh key={i} material={mats.hair} position={c.p} scale={c.s}>
                <icosahedronGeometry args={[1, 2]} />
              </mesh>
            ))}
            <mesh material={mats.hair} position={[R * 0.1, R * 0.86, R * 0.62]} rotation={[0.6, 0, -0.3]} scale={[R * 0.24, R * 0.16, R * 0.2]}>
              <icosahedronGeometry args={[1, 2]} />
            </mesh>
          </group>
        );
      }
      case "bebe":
        return (
          <mesh material={mats.hair} position={[0, R * 0.95, R * 0.1]} rotation={[0.4, 0, 0]} scale={[R * 0.1, R * 0.25, R * 0.1]}>
            <sphereGeometry args={[1, 10, 8]} />
          </mesh>
        );
      default:
        return cap(1.06, 1.5);
    }
  })();

  // sombrero de pelo en adultos mayores: canas
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <group rotation={[a.rx, a.ry, a.rz]} position={[0, d.hipY + a.y, 0]}>
        {/* ── pelvis ── */}
        <group rotation={[a.pelvis, 0, 0]}>
          <mesh geometry={g.pelvis} material={mats.pelvis} scale={[1, 1, 0.78]} />
          {mats.skirt ? <mesh geometry={g.skirt} material={mats.skirt} position={[0, 0.03, 0]} scale={[1, 1, 0.82]} /> : null}
          {/* piernas */}
          {([
            [-1, a.rHip, a.rKnee],
            [1, a.lHip, a.lKnee],
          ] as const).map(([s, hip, knee]) => (
            <group key={s} position={[s * d.legX, -0.03, 0]} rotation={[hip[0], 0, hip[1]]}>
              <mesh geometry={g.thigh} material={mats.thigh} />
              <group position={[0, -d.thigh, 0]} rotation={[knee, 0, 0]}>
                <mesh material={mats.shin} scale={d.legR * 0.72}>
                  <sphereGeometry args={[1, 16, 12]} />
                </mesh>
                <mesh geometry={g.shin} material={mats.shin} />
                {/* zapato: siempre plano respecto a la pierna */}
                <mesh geometry={g.shoe} material={mats.shoe} position={[0, -d.shin - d.legR * 0.35, d.foot * 0.28]} />
                <SymptomLayer f={f} symptoms={symptoms} bone={s < 0 ? "pierna_der" : "pierna_izq"} d={d} />
              </group>
            </group>
          ))}
          <SymptomLayer f={f} symptoms={symptoms} bone="pelvis" d={d} />
        </group>

        {/* ── tronco ── */}
        <group rotation={[a.spine[0], a.spine[2], a.spine[1]]}>
          <mesh geometry={g.torso} material={mats.torso} scale={[1, 1, 0.74]} />
          {bellyR > 0 ? (
            <mesh material={mats.torso} position={[0, d.torso * 0.12, d.waist * 0.25 + bellyR * 0.25]} scale={[bellyR * 1.05, bellyR * 1.05, bellyR]}>
              <sphereGeometry args={[1, 28, 20]} />
            </mesh>
          ) : null}
          {/* bata médica: faldón abierto + solapas */}
          {mats.coat ? (
            <group>
              <mesh geometry={g.skirt} material={mats.coat} position={[0, 0.04, 0]} scale={[1.04, 1, 0.86]} />
              {[-1, 1].map((s) => (
                <mesh key={`lap${s}`} material={mats.coat!} position={[s * d.chest * 0.35, d.torso * 0.7, d.chest * 0.66]} rotation={[0.1, 0, s * 0.35]} scale={[d.chest * 0.32, d.torso * 0.3, 0.02]}>
                  <boxGeometry args={[1, 1, 1]} />
                </mesh>
              ))}
              {mats.collar ? (
                <mesh material={mats.collar} position={[0, d.torso * 0.72, d.chest * 0.62]} scale={[d.chest * 0.38, d.torso * 0.26, 0.015]}>
                  <boxGeometry args={[1, 1, 1]} />
                </mesh>
              ) : null}
            </group>
          ) : null}
          {mats.tie ? (
            <mesh material={mats.tie} position={[0, d.torso * 0.55, d.chest * 0.76]} rotation={[0.12, 0, 0]} scale={[0.04, d.torso * 0.5, 0.012]}>
              <boxGeometry args={[1, 1, 1]} />
            </mesh>
          ) : null}
          {mats.collar && !mats.coat ? (
            <mesh material={mats.collar} position={[0, d.torso * 0.96, 0]} rotation={[Math.PI / 2 - 0.25, 0, 0]} scale={[1, 0.78, 1]}>
              <torusGeometry args={[d.neck * 0.55 + 0.03, 0.014, 8, 24]} />
            </mesh>
          ) : null}
          {parts.vneck ? (
            <group position={[0, d.torso * 0.8, d.chest * 0.735]}>
              {/* piel del escote en V */}
              <mesh material={mats.skin} position={[0, 0.03, 0]} rotation={[0.18, 0, Math.PI]} scale={[1, 1, 0.25]}>
                <coneGeometry args={[0.06, 0.13, 3]} />
              </mesh>
              {[-1, 1].map((s) => (
                <mesh key={s} material={mats.torso} position={[s * 0.033, 0.03, 0.006]} rotation={[0.1, 0, s * 0.42]} scale={[0.012, 0.14, 0.012]}>
                  <boxGeometry args={[1, 1, 1]} />
                </mesh>
              ))}
            </group>
          ) : null}
          {parts.pocket ? (
            <mesh material={mats.torso} position={[d.chest * 0.42, d.torso * 0.6, d.chest * 0.71]} rotation={[0.08, 0.32, 0]} scale={[0.1, 0.11, 0.012]}>
              <boxGeometry args={[1, 1, 1]} />
            </mesh>
          ) : null}
          {parts.stethoscope ? (
            <group position={[0, d.torso * 0.92, 0]}>
              <mesh material={mats.steth} rotation={[Math.PI / 2 - 0.5, 0, 0]} scale={[1, 1.25, 1]}>
                <torusGeometry args={[0.085, 0.008, 8, 32, Math.PI * 1.4]} />
              </mesh>
              {[-1, 1].map((s) => (
                <mesh key={s} material={mats.steth} position={[s * 0.075, -0.15, d.chest * 0.72]} rotation={[0.12, 0, s * 0.06]}>
                  <cylinderGeometry args={[0.009, 0.009, 0.26, 8]} />
                </mesh>
              ))}
              {/* campana (lado izquierdo de la persona) y olivas (lado derecho) */}
              <mesh material={mats.metal} position={[0.085, -0.29, d.chest * 0.76]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.03, 0.03, 0.014, 24]} />
              </mesh>
              <mesh material={mats.steth} position={[0.085, -0.29, d.chest * 0.76 + 0.008]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.022, 0.004, 6, 20]} />
              </mesh>
              <mesh material={mats.metal} position={[-0.075, -0.3, d.chest * 0.74]} rotation={[0, 0, Math.PI / 2]}>
                <torusGeometry args={[0.03, 0.006, 6, 20, Math.PI]} />
              </mesh>
            </group>
          ) : null}
          {/* contenido en rayos X (órganos) */}
          {xray > 0.01 && inside ? <group>{inside}</group> : null}
          <SymptomLayer f={f} symptoms={symptoms} bone="torso" d={d} />

          {/* ── cuello y cabeza ── */}
          <group position={[0, d.torso * 0.98, 0]}>
            <mesh material={mats.skin} position={[0, d.neck * 0.5, 0]}>
              <cylinderGeometry args={[0.042 * (isKid ? 0.8 : 1), 0.05 * (isKid ? 0.8 : 1), d.neck + 0.04, 16]} />
            </mesh>
            <SymptomLayer f={f} symptoms={symptoms} bone="cuello" d={d} />
            <group position={[0, d.neck + R * 0.92, 0]} rotation={[a.head[0], a.head[1], a.head[2]]}>
              <group scale={[1, 1.06, 1]}>
                <mesh material={mats.head} scale={R}>
                  <sphereGeometry args={[1, 40, 30]} />
                </mesh>
                <Face f={f} R={R} skin={skinHex} face={face} from={faceFrom} blend={faceBlend} talk={talk} seed={seed} headMat={mats.head as THREE.MeshPhysicalMaterial} brow={brow} browColor={hair !== "canas_lados" ? hairColor : undefined} eyeColor={eyeColor} mouthLift={beard === "completa" ? R * 0.075 : 0} />
                {hairNode}
                {beard === "completa" ? (
                  <group>
                    {/* barba cerrada con la boca libre: dos laterales (mejilla baja → mandíbula), mentón, bigote y patillas.
                        En la esfera de la cabeza: y = cos(theta); la boca está en theta ≈ 0.64π, el frente en phi = π/2 */}
                    {/* anillo de barba: desde el pómulo (theta 0.6π) hasta debajo del mentón, por todo el frente y los lados */}
                    <mesh material={mats.beard} scale={[R * 1.06, R * 1.03, R * 1.08]}>
                      <sphereGeometry args={[1, 40, 20, -Math.PI * 0.1, Math.PI * 1.2, Math.PI * 0.6, Math.PI * 0.34]} />
                    </mesh>
                    <mesh material={mats.beard} position={[0, -R * 0.8, R * 0.42]} scale={[R * 0.34, R * 0.24, R * 0.3]}>
                      <sphereGeometry args={[1, 20, 14]} />
                    </mesh>
                    {[-1, 1].map((s) => (
                      <mesh key={s} material={mats.beard} position={[s * R * 0.93, -R * 0.12, R * 0.05]} scale={[R * 0.12, R * 0.3, R * 0.2]}>
                        <sphereGeometry args={[1, 14, 10]} />
                      </mesh>
                    ))}
                    {[-1, 1].map((s) => (
                      <mesh key={`m${s}`} material={mats.beard} position={[s * R * 0.12, -R * 0.29, R * 1.03]} rotation={[0, 0, s * 0.3]} scale={[R * 0.15, R * 0.05, R * 0.06]}>
                        <sphereGeometry args={[1, 14, 10]} />
                      </mesh>
                    ))}
                  </group>
                ) : beard ? (
                  // barba: banda por la mandíbula (deja libre la boca)
                  <mesh material={mats.hair} position={[0, -R * 0.08, 0]} scale={R * 1.03}>
                    <sphereGeometry args={[1, 28, 16, -Math.PI * 0.05, Math.PI * 1.1, Math.PI * 0.66, Math.PI * 0.24]} />
                  </mesh>
                ) : null}
                {glasses ? (
                  <group position={[0, R * 0.08, R * 0.98]}>
                    {[-1, 1].map((s) => (
                      <mesh key={s} material={mats.glass} position={[s * R * 0.36, 0, 0]}>
                        <torusGeometry args={[R * 0.19, R * 0.025, 8, 24]} />
                      </mesh>
                    ))}
                    <mesh material={mats.glass} position={[0, R * 0.02, 0]}>
                      <boxGeometry args={[R * 0.32, R * 0.03, R * 0.03]} />
                    </mesh>
                  </group>
                ) : null}
                {mask > 0.01 ? (
                  <mesh material={mats.mask} position={[0, -R * 0.32, R * 0.12]} scale={[R * 0.98 * mask, R * 0.6 * mask, R * 0.95]}>
                    <sphereGeometry args={[1, 24, 16, -Math.PI * 0.35, Math.PI * 0.7, Math.PI * 0.3, Math.PI * 0.42]} />
                  </mesh>
                ) : null}
                <SymptomLayer f={f} symptoms={symptoms} bone="cabeza" d={d} />
              </group>
            </group>
          </group>

          {/* ── brazos ── */}
          {([
            [-1, a.rSh, a.rEl, a.rWr, a.rHand, holdR, ik[0]],
            [1, a.lSh, a.lEl, a.lWr, a.lHand, holdL, ik[1]],
          ] as const).map(([s, sh, el, wr, hand, hold, sol]) => (
            <group key={s} position={[s * (d.shoulderX - d.armR * 0.45), d.torso * 0.86, 0]} {...(sol ? { quaternion: sol.qSh } : { rotation: [sh[0], sh[1], sh[2]] as [number, number, number] })}>
              <mesh material={mats.upper} scale={d.armR * 0.98}>
                <sphereGeometry args={[1, 16, 12]} />
              </mesh>
              <mesh geometry={g.upper} material={mats.upper} />
              <group position={[0, -d.upper, 0]} {...(sol ? { quaternion: sol.qEl } : { rotation: [el[0], 0, el[1]] as [number, number, number] })}>
                <mesh material={mats.fore} scale={d.armR * 0.86}>
                  <sphereGeometry args={[1, 14, 10]} />
                </mesh>
                <mesh geometry={g.fore} material={mats.fore} />
                <group position={[0, -d.fore - 0.005, 0]} rotation={[wr[0], -s * Math.PI * 0.5, wr[1]]}>
                  <Hand fingers={hand} mat={mats.skin} s={handS} side={s} />
                  {hold ? <group position={[0, -0.07 * handS, 0.03]}>{hold}</group> : null}
                  {watch && s > 0 ? (
                    <group position={[0, 0.03, 0]}>
                      <mesh material={mats.steth} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.8]}>
                        <torusGeometry args={[d.armR * 0.72, 0.008, 8, 24]} />
                      </mesh>
                      <mesh material={mats.steth} position={[0, 0, d.armR * 0.72]} rotation={[Math.PI / 2, 0, 0]}>
                        <cylinderGeometry args={[0.019, 0.019, 0.01, 20]} />
                      </mesh>
                    </group>
                  ) : null}
                  {cane && s < 0 ? (
                    <mesh material={mats.cane} position={[0, -0.42, 0.02]}>
                      <cylinderGeometry args={[0.014, 0.014, 0.82, 10]} />
                    </mesh>
                  ) : null}
                </group>
                <SymptomLayer f={f} symptoms={symptoms} bone={s < 0 ? "antebrazo_der" : "antebrazo_izq"} d={d} />
              </group>
              <SymptomLayer f={f} symptoms={symptoms} bone={s < 0 ? "brazo_der" : "brazo_izq"} d={d} />
            </group>
          ))}
        </group>
      </group>
      {shadow ? <GroundShadow r={0.42 * (isKid ? 0.7 : 1)} opacity={Math.max(0, 1 - Math.max(0, a.y) * 6)} /> : null}
    </group>
  );
};
