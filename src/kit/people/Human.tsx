import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { rimMaterial } from "../materials";
import { smootherstep } from "../../engine/timing";
const smoothK = (k: number) => smootherstep(k);
import { latheProfile, roundedBox } from "../geometry";
import { SKIN } from "../mats";
import type { SkinTone } from "../mats";
import { GroundShadow } from "../common";
import { dimsFor, outfitParts } from "./body";
import type { BodyType, Build, Dims, Hair, Outfit } from "./body";
import { Face } from "./face";
import type { Expression } from "./face";
import { poseAngles, mixAngles, BASE } from "./rig";
import type { Angles, Fingers, PoseName } from "./rig";
import { SymptomLayer } from "./symptoms";
import { armTarget, solveArm } from "./ik";
import type { Symptom } from "./symptoms";
import { qaLog, qaOn, shownInPage } from "../../engine/qa";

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

/** Tronco aplastado en z (escala de la malla). */
const TORSO_Z = 0.74;

/**
 * Superficie del tronco (mismo perfil suavizado que la malla): sirve para pegar al pecho ropa y accesorios
 * (escote, bolsillo, estetoscopio) sin que floten ni se hundan.
 */
const torsoSurface = (pts: [number, number][]) => {
  const curve = new THREE.CatmullRomCurve3(pts.map(([r, y]) => new THREE.Vector3(r, y, 0)), false, "centripetal");
  const s = curve.getPoints(240).map((p) => [Math.max(0, p.x), p.y] as const);
  const yMax = s[s.length - 1][1];
  const rAt = (y: number) => {
    if (y >= yMax) return 0;
    for (let i = 1; i < s.length; i++) {
      const [r0, y0] = s[i - 1];
      const [r1, y1] = s[i];
      if (y <= y1) return y1 === y0 ? r1 : r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
    }
    return 0;
  };
  // z del frente del pecho en (x, y)
  const z = (x: number, y: number) => TORSO_Z * Math.sqrt(Math.max(0, rAt(y) ** 2 - x * x));
  // altura del hombro (parte de arriba del tronco) a una distancia horizontal ρ del eje
  const top = (rho: number) => {
    for (let i = s.length - 1; i > 0; i--) if (s[i][0] >= rho) return s[i][1];
    return s[0][1];
  };
  // punto sobre la superficie en dirección horizontal (x, z) desde el eje (para rodear el cuello por arriba)
  const ring = (x: number, zz: number, lift: number) => new THREE.Vector3(x, top(Math.hypot(x, zz / TORSO_Z)) + lift, zz);
  return { rAt, z, top, ring };
};
type TorsoSurface = ReturnType<typeof torsoSurface>;

/** Parche pegado al pecho: (u, v) ∈ [0,1]² → (x, y); z sigue la superficie + `lift`. */
const chestPatch = (surf: TorsoSurface, xy: (u: number, v: number) => [number, number], lift: number, nu = 8, nv = 10, minZ?: (x: number) => number) => {
  const pos: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const [x, y] = xy(i / nu, j / nv);
      pos.push(x, y, Math.max(surf.z(x, y) + lift, minZ ? minZ(x) : 0));
    }
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i;
      idx.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

/** Cuello en V de filipina: piel del escote, ribete (V + cuello por detrás) y bolsillo, todo pegado al pecho. */
const scrubsGeo = (surf: TorsoSurface, T: number, neckR: number) => {
  const apex = T * 0.72;
  const w = neckR + 0.012; // el ribete abraza la base del cuello
  const topL = surf.ring(-w * 0.9, w * 0.45, 0);
  const topR = surf.ring(w * 0.9, w * 0.45, 0);
  // piel del escote: triángulo entre las dos orillas de la V
  const skin = chestPatch(
    surf,
    (u, v) => {
      const y = apex + (Math.min(topL.y, topR.y) + 0.01 - apex) * v;
      const half = (w * 0.9 - 0.006) * v;
      return [(u * 2 - 1) * half, y];
    },
    0.0025,
    8,
    12,
    // arriba, donde el hombro ya se curva hacia atrás, el escote se apoya en el frente del cuello
    (x) => 0.9 * Math.sqrt(Math.max(0, neckR * neckR - x * x)),
  );
  // ribete: por detrás del cuello y luego en V por el frente
  const pts: THREE.Vector3[] = [];
  for (let k = 0; k <= 10; k++) {
    const ph = THREE.MathUtils.lerp(-0.47, Math.PI + 0.47, k / 10);
    pts.push(surf.ring(Math.cos(ph) * w, -Math.sin(ph) * w * 0.95, 0.009));
  }
  const vLine = (from: THREE.Vector3, n: number, out: THREE.Vector3[]) => {
    for (let k = 1; k <= n; k++) {
      const v = 1 - k / n;
      const x = from.x * v;
      const y = apex + (from.y - apex) * v;
      out.push(new THREE.Vector3(x, y, surf.z(x, y) + 0.005));
    }
  };
  // termina en el lado izquierdo (x<0): baja al vértice y sube al derecho
  vLine(pts[pts.length - 1], 5, pts);
  const back: THREE.Vector3[] = [];
  vLine(pts[0], 5, back);
  pts.push(...back.reverse().slice(1));
  const trim = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, "centripetal"), 120, 0.0085, 8, true);
  // bolsillo en el pecho izquierdo de la persona (+x)
  const pocket = chestPatch(surf, (u, v) => [0.035 + 0.085 * u, T * 0.5 + T * 0.19 * v], 0.004, 6, 6);
  return { skin, trim, pocket };
};

/** Estetoscopio colgado del cuello: la manguera rodea la nuca y baja pegada al pecho por los dos lados. */
const stethGeo = (surf: TorsoSurface, T: number, neckR: number, lift: number) => {
  const tubeR = 0.0085;
  const w = neckR + 0.03;
  const yEnd = T * 0.4;
  const side = (s: number, outward: boolean) => {
    const out: THREE.Vector3[] = [];
    for (let k = 0; k <= 6; k++) {
      const v = k / 6;
      const y = yEnd + (T * 0.9 - yEnd) * v;
      const x = s * (0.08 + 0.004 * v);
      out.push(new THREE.Vector3(x, y, surf.z(x, y) + lift + tubeR));
    }
    return outward ? out.reverse() : out;
  };
  const neck: THREE.Vector3[] = [];
  for (let k = 0; k <= 10; k++) {
    const ph = THREE.MathUtils.lerp(-0.35, Math.PI + 0.35, k / 10);
    neck.push(surf.ring(Math.cos(ph) * w, -Math.sin(ph) * w * 0.9, tubeR + 0.003));
  }
  const pts = [...side(1, false), ...neck, ...side(-1, true)];
  const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, "centripetal"), 140, tubeR, 8, false);
  const end = (s: number) => {
    const y = yEnd;
    const x = s * 0.08;
    const z = surf.z(x, y) + lift;
    // inclinación del pecho en ese punto (para que la pieza quede plana sobre la tela)
    const tilt = Math.atan2(surf.z(x, y + 0.01) - surf.z(x, y - 0.01), 0.02);
    return { p: [x, y, z] as [number, number, number], tilt };
  };
  return { tube, bell: end(1), ears: end(-1) };
};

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
/**
 * Anti-choque de brazos: si con estos ángulos la mano, el antebrazo o el brazo quedarían dentro del tronco,
 * adelanta y abre el hombro lo mínimo necesario (busca en una rejilla pequeña). Todo en el marco del tronco.
 * Así ninguna pose (ni la mezcla entre dos poses) hace que el brazo atraviese el cuerpo.
 */
const _m = new THREE.Matrix4();
const _v = new THREE.Vector3();
const _e = new THREE.Euler();
const _q = new THREE.Quaternion();
const ONE = new THREE.Vector3(1, 1, 1);
const fixArm = (d: Dims, surf: TorsoSurface, handS: number, s: number, qSh: THREE.Quaternion, qEl: THREE.Quaternion, wr: readonly [number, number]) => {
  const shPos = new THREE.Vector3(s * (d.shoulderX - d.armR * 0.45), d.torso * 0.86, 0);
  const wrQ = new THREE.Quaternion().setFromEuler(_e.set(wr[0], -s * Math.PI * 0.5, wr[1]));
  // puntos a revisar: [hueso (0 brazo, 1 antebrazo, 2 mano), y local, margen permitido]
  const probes: [number, number, number][] = [
    [0, -d.upper * 0.55, d.armR * 0.45],
    [0, -d.upper * 0.95, d.armR * 0.45],
    [1, -d.fore * 0.3, d.armR * 0.35],
    [1, -d.fore * 0.6, d.armR * 0.35],
    [1, -d.fore * 0.9, d.armR * 0.35],
    [2, -0.05 * handS, 0.012],
  ];
  const worst = (q: THREE.Quaternion) => {
    const mSh = new THREE.Matrix4().compose(shPos, q, ONE);
    const mEl = mSh.clone().multiply(_m.compose(_v.set(0, -d.upper, 0), qEl, ONE));
    const mWr = mEl.clone().multiply(_m.compose(_v.set(0, -d.fore - 0.005, 0), wrQ, ONE));
    let w = 0;
    for (const [bone, y, tol] of probes) {
      const p = new THREE.Vector3(0, y, bone === 2 ? 0.01 : 0).applyMatrix4(bone === 0 ? mSh : bone === 1 ? mEl : mWr);
      if (p.y < 0.03 || p.y > d.torso * 0.97) continue;
      w = Math.max(w, surf.rAt(p.y) - Math.hypot(p.x, p.z / TORSO_Z) - tol);
    }
    return w;
  };
  if (worst(qSh) <= 0) return qSh;
  // primero lo más pequeño: adelantar (x<0) y abrir hacia afuera (z con el signo del lado)
  let best = qSh;
  let bestW = Infinity;
  for (let k = 1; k <= 12; k++)
    for (let j = 0; j <= k; j++) {
      const fwd = 0.06 * (k - j);
      const out = 0.06 * j;
      const q = _q.setFromEuler(_e.set(-fwd, 0, s * out)).clone().multiply(qSh);
      const w = worst(q);
      if (w <= 0) return q;
      if (w < bestW) (bestW = w), (best = q);
    }
  return best;
};

/** Partes que revisa la validación (refs a los grupos del esqueleto). */
type QARefs = {
  root: React.RefObject<THREE.Group | null>;
  torso: React.RefObject<THREE.Group | null>;
  head: React.RefObject<THREE.Group | null>;
  upper: React.RefObject<THREE.Group | null>[];
  fore: React.RefObject<THREE.Group | null>[];
  wrist: React.RefObject<THREE.Group | null>[];
};
let canvasIds = 0;
let humanIds = 0;
const canvasId = (el: HTMLCanvasElement) => ((el as unknown as { __qaId?: number }).__qaId ??= ++canvasIds);

/**
 * Validación (sólo con la prop `qa` de la composición, ver engine/qa.tsx): cada fotograma reporta
 * - "choque": mano, antebrazo o brazo metido en el tronco, o mano metida en la cabeza;
 * - "cara": dónde queda la cara en pantalla (para no taparla con texto ni cortarla con el borde);
 * - "cuerpo": dónde está la persona (dos personas en el mismo lugar = encimadas).
 */
const useBodyQA = (refs: QARefs, d: Dims, surf: TorsoSurface, R: number, handS: number) => {
  const who = useRef(0);
  if (!who.current) who.current = ++humanIds;
  useFrame((state) => {
    if (!qaOn()) return;
    const canvas = state.gl.domElement;
    const { root, torso, head } = refs;
    if (!root.current || !torso.current || !head.current || !shownInPage(canvas)) return;
    root.current.updateWorldMatrix(true, true);
    const inv = torso.current.matrixWorld.clone().invert();
    const world = (o: THREE.Object3D, x: number, y: number, z = 0) => new THREE.Vector3(x, y, z).applyMatrix4(o.matrixWorld);
    // cuánto se mete un punto en el tronco (en metros, >0 = adentro)
    const depthInTorso = (p: THREE.Vector3) => {
      const q = p.clone().applyMatrix4(inv);
      if (q.y < 0.03 || q.y > d.torso * 0.97) return -1;
      return surf.rAt(q.y) - Math.hypot(q.x, q.z / TORSO_Z);
    };
    const headC = world(head.current, 0, 0);
    const scale = new THREE.Vector3().setFromMatrixScale(root.current.matrixWorld).x;
    const hits: { part: string; into: string; depth: number }[] = [];
    ([0, 1] as const).forEach((i) => {
      const side = i === 0 ? "derecha" : "izquierda";
      const up = refs.upper[i].current;
      const fo = refs.fore[i].current;
      const wr = refs.wrist[i].current;
      if (!up || !fo || !wr) return;
      // la palma (centro de la mano) puede tocar el cuerpo, pero no hundirse
      const palm = world(wr, 0, -0.05 * handS, 0.01);
      const dp = depthInTorso(palm);
      if (dp > 0.012) hits.push({ part: `mano ${side}`, into: "tronco", depth: dp });
      const dh = R * 0.85 - palm.distanceTo(headC) / scale;
      if (dh > 0) hits.push({ part: `mano ${side}`, into: "cabeza", depth: dh });
      for (const t of [0.3, 0.6, 0.9]) {
        const df = depthInTorso(world(fo, 0, -d.fore * t));
        if (df > d.armR * 0.35) hits.push({ part: `antebrazo ${side}`, into: "tronco", depth: df });
      }
      for (const t of [0.55, 0.95]) {
        const du = depthInTorso(world(up, 0, -d.upper * t));
        if (du > d.armR * 0.45) hits.push({ part: `brazo ${side}`, into: "tronco", depth: du });
      }
    });
    // un reporte por parte (el punto más hundido)
    const worst = new Map<string, (typeof hits)[number]>();
    for (const h of hits) if ((worst.get(h.part)?.depth ?? 0) < h.depth) worst.set(h.part, h);
    for (const h of worst.values()) qaLog("choque", { who: who.current, part: h.part, into: h.into, cm: Math.round(h.depth * 1000) / 10 });

    // cara en pantalla, en fracción de la composición
    const rootEl = document.querySelector("[data-qa-root]");
    if (!rootEl) return;
    const RR = rootEl.getBoundingClientRect();
    const CR = canvas.getBoundingClientRect();
    const cam = state.camera;
    const toScreen = (p: THREE.Vector3) => {
      const n = p.clone().project(cam);
      return { x: (CR.left - RR.left + ((n.x + 1) / 2) * CR.width) / RR.width, y: (CR.top - RR.top + ((1 - n.y) / 2) * CR.height) / RR.height, z: n.z };
    };
    const c = toScreen(headC);
    if (c.z > -1 && c.z < 1) {
      const rightV = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0).multiplyScalar(R * scale * 1.05);
      const upV = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1).multiplyScalar(R * scale * 1.1);
      const e = toScreen(headC.clone().add(rightV));
      const t = toScreen(headC.clone().add(upV));
      qaLog("cara", { who: who.current, canvas: canvasId(canvas), x: c.x, y: c.y, rx: Math.abs(e.x - c.x), ry: Math.abs(t.y - c.y) });
    }
    const hip = world(root.current, 0, 0);
    qaLog("cuerpo", { who: who.current, canvas: canvasId(canvas), x: hip.x, y: hip.y, z: hip.z, r: 0.17 * scale });
  });
};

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
      // ribete y bolsillo de la filipina: el mismo color un poco más oscuro
      trim: cloth(`#${new THREE.Color(parts.torso).multiplyScalar(0.82).getHexString()}`),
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

  // cuello: grueso para que se lea como cuello y no como palito
  const neckR = 0.058 * (isKid ? 0.8 : 1);
  // geometrías (cacheadas por medida)
  const g = useMemo(() => {
    const T = d.torso;
    // tronco: cintura → pecho → hombros, perfil de revolución aplastado en z
    const torsoPts = (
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
      ] as [number, number][]
    ).map(([x, y]) => [Math.round(x * 1e4) / 1e4, Math.round(y * 1e4) / 1e4] as [number, number]);
    const torso = latheProfile(torsoPts, 40, 48);
    const surf = torsoSurface(torsoPts);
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
      surf,
      scrubs: parts.vneck ? scrubsGeo(surf, T, neckR) : null,
      steth: parts.stethoscope ? stethGeo(surf, T, neckR, parts.coat ? 0.03 : 0.002) : null,
    };
  }, [d, parts.coat, parts.vneck, parts.stethoscope, neckR]);

  const R = d.headR;
  const handS = isKid ? 0.7 : body === "adulta" || body === "embarazada" || body === "adulta_mayor" ? 0.92 : 1;
  const qa: QARefs = {
    root: useRef<THREE.Group>(null),
    torso: useRef<THREE.Group>(null),
    head: useRef<THREE.Group>(null),
    upper: [useRef<THREE.Group>(null), useRef<THREE.Group>(null)],
    fore: [useRef<THREE.Group>(null), useRef<THREE.Group>(null)],
    wrist: [useRef<THREE.Group>(null), useRef<THREE.Group>(null)],
  };
  useBodyQA(qa, d, g.surf, R, handS);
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

  // brazos: rotación final de hombro y codo (IK o ángulos de la pose) + anti-choque con el tronco
  const arms = ([
    [-1, a.rSh, a.rEl, a.rWr, ik[0]],
    [1, a.lSh, a.lEl, a.lWr, ik[1]],
  ] as const).map(([s, sh, el, wr, sol]) => {
    const qSh = sol ? sol.qSh : new THREE.Quaternion().setFromEuler(new THREE.Euler(sh[0], sh[1], sh[2]));
    const qEl = sol ? sol.qEl : new THREE.Quaternion().setFromEuler(new THREE.Euler(el[0], 0, el[1]));
    return { qSh: fixArm(d, g.surf, handS, s, qSh, qEl, wr), qEl };
  });

  // sombrero de pelo en adultos mayores: canas
  return (
    <group ref={qa.root} position={position} rotation={rotation} scale={scale}>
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
        <group ref={qa.torso} rotation={[a.spine[0], a.spine[2], a.spine[1]]}>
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
          {g.scrubs ? (
            <group>
              <mesh geometry={g.scrubs.skin} material={mats.skin} />
              <mesh geometry={g.scrubs.trim} material={mats.trim} />
              <mesh geometry={g.scrubs.pocket} material={mats.trim} />
            </group>
          ) : null}
          {g.steth ? (
            <group>
              <mesh geometry={g.steth.tube} material={mats.steth} />
              {/* campana (lado izquierdo de la persona) y olivas (lado derecho), planas sobre el pecho */}
              <group position={g.steth.bell.p} rotation={[-g.steth.bell.tilt, 0, 0]}>
                <mesh material={mats.metal} position={[0, -0.03, 0.009]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.03, 0.03, 0.014, 24]} />
                </mesh>
                <mesh material={mats.steth} position={[0, -0.03, 0.017]}>
                  <torusGeometry args={[0.022, 0.004, 6, 20]} />
                </mesh>
              </group>
              <group position={g.steth.ears.p} rotation={[-g.steth.ears.tilt, 0, 0]}>
                {[-1, 1].map((s) => (
                  <group key={s}>
                    <mesh material={mats.metal} position={[s * 0.018, -0.03, 0.008]} rotation={[0, 0, s * 0.3]}>
                      <cylinderGeometry args={[0.0045, 0.0045, 0.06, 8]} />
                    </mesh>
                    <mesh material={mats.steth} position={[s * 0.027, -0.061, 0.008]} scale={[0.009, 0.011, 0.009]}>
                      <sphereGeometry args={[1, 10, 8]} />
                    </mesh>
                  </group>
                ))}
              </group>
            </group>
          ) : null}
          {/* contenido en rayos X (órganos) */}
          {xray > 0.01 && inside ? <group>{inside}</group> : null}
          <SymptomLayer f={f} symptoms={symptoms} bone="torso" d={d} />

          {/* ── cuello y cabeza ── */}
          <group position={[0, d.torso * 0.98, 0]}>
            <mesh material={mats.skin} position={[0, d.neck * 0.5, 0]} scale={[1, 1, 0.92]}>
              <cylinderGeometry args={[neckR * 0.92, neckR, d.neck + 0.06, 20]} />
            </mesh>
            <SymptomLayer f={f} symptoms={symptoms} bone="cuello" d={d} />
            <group ref={qa.head} position={[0, d.neck + R * 0.92, 0]} rotation={[a.head[0], a.head[1], a.head[2]]}>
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
            [-1, a.rWr, a.rHand, holdR, arms[0]],
            [1, a.lWr, a.lHand, holdL, arms[1]],
          ] as const).map(([s, wr, hand, hold, arm]) => (
            <group key={s} ref={qa.upper[s < 0 ? 0 : 1]} position={[s * (d.shoulderX - d.armR * 0.45), d.torso * 0.86, 0]} quaternion={arm.qSh}>
              <mesh material={mats.upper} scale={d.armR * 0.98}>
                <sphereGeometry args={[1, 16, 12]} />
              </mesh>
              <mesh geometry={g.upper} material={mats.upper} />
              <group ref={qa.fore[s < 0 ? 0 : 1]} position={[0, -d.upper, 0]} quaternion={arm.qEl}>
                <mesh material={mats.fore} scale={d.armR * 0.86}>
                  <sphereGeometry args={[1, 14, 10]} />
                </mesh>
                <mesh geometry={g.fore} material={mats.fore} />
                <group ref={qa.wrist[s < 0 ? 0 : 1]} position={[0, -d.fore - 0.005, 0]} rotation={[wr[0], -s * Math.PI * 0.5, wr[1]]}>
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
