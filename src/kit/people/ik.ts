import * as THREE from "three";
import { lerp } from "../../engine/timing";
import type { Dims } from "./body";
import type { Angles, Reach } from "./rig";
import { anchorOf } from "./symptoms";
import type { Bone } from "./symptoms";

/**
 * Cinemática directa (FK) e inversa (IK) de Human.
 * Marco "raíz" = el grupo de la cadera (después de rx/ry/rz y de la altura). Todas las matrices son relativas a él.
 */
const E = (x: number, y: number, z: number) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(x, y, z, "XYZ"));
const T = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z);

export type Frames = Record<Bone | "mano_der" | "mano_izq", THREE.Matrix4>;

export const fk = (a: Angles, d: Dims): Frames => {
  const pelvis = E(a.pelvis, 0, 0);
  const torso = E(a.spine[0], a.spine[2], a.spine[1]);
  const neck = torso.clone().multiply(T(0, d.torso * 0.98, 0));
  const head = neck.clone().multiply(T(0, d.neck + d.headR * 0.92, 0)).multiply(E(a.head[0], a.head[1], a.head[2])).multiply(new THREE.Matrix4().makeScale(1, 1.06, 1));
  const leg = (s: number, hip: [number, number], knee: number) =>
    pelvis.clone().multiply(T(s * d.legX, -0.03, 0)).multiply(E(hip[0], 0, hip[1])).multiply(T(0, -d.thigh, 0)).multiply(E(knee, 0, 0));
  const arm = (s: number, sh: [number, number, number]) => torso.clone().multiply(T(s * (d.shoulderX - d.armR * 0.45), d.torso * 0.86, 0)).multiply(E(sh[0], sh[1], sh[2]));
  const fore = (armM: THREE.Matrix4, el: [number, number]) => armM.clone().multiply(T(0, -d.upper, 0)).multiply(E(el[0], 0, el[1]));
  const rArm = arm(-1, a.rSh), lArm = arm(1, a.lSh);
  const rFore = fore(rArm, a.rEl), lFore = fore(lArm, a.lEl);
  return {
    pelvis,
    torso,
    cuello: neck,
    cabeza: head,
    pierna_der: leg(-1, a.rHip, a.rKnee),
    pierna_izq: leg(1, a.lHip, a.lKnee),
    brazo_der: rArm,
    brazo_izq: lArm,
    antebrazo_der: rFore,
    antebrazo_izq: lFore,
    mano_der: rFore.clone().multiply(T(0, -d.fore - 0.055, 0)),
    mano_izq: lFore.clone().multiply(T(0, -d.fore - 0.055, 0)),
  };
};

/** Posición (marco raíz) a la que debe llegar la palma según el `reach` de una pose. */
const reachTarget = (r: Reach, fr: Frames, d: Dims, side: -1 | 1): THREE.Vector3 => {
  const fkHand = new THREE.Vector3().setFromMatrixPosition(side < 0 ? fr.mano_der : fr.mano_izq);
  let p: THREE.Vector3;
  if (typeof r.to === "string") {
    const an = anchorOf(r.to, d);
    const local = new THREE.Vector3(...an.p);
    // empuja la palma fuera de la superficie (grosor de la mano)
    const n = an.bone === "cabeza" ? local.clone().normalize() : new THREE.Vector3(local.x, 0, local.z).normalize();
    if (n.lengthSq() < 0.01) n.set(0, 0, 1);
    local.addScaledVector(n, r.push ?? 0.04);
    if (r.offset) local.add(new THREE.Vector3(...r.offset));
    p = local.applyMatrix4(fr[an.bone]);
  } else {
    // coordenadas en el marco del tronco
    p = new THREE.Vector3(...r.to).applyMatrix4(fr.torso);
  }
  return fkHand.lerp(p, r.w ?? 1);
};

/** Mano en el marco raíz para una pose (FK, o el objetivo de su reach). */
export const handPos = (a: Angles, d: Dims, side: -1 | 1) => {
  const fr = fk(a, d);
  const r = side < 0 ? a.rReach : a.lReach;
  return r ? reachTarget(r, fr, d, side) : new THREE.Vector3().setFromMatrixPosition(side < 0 ? fr.mano_der : fr.mano_izq);
};

/**
 * IK de dos huesos: devuelve los cuaterniones de hombro y codo (en sus marcos locales) para que la palma
 * llegue a `target` (marco raíz). El codo se abre hacia `pole` (dirección en el marco del tronco).
 */
export const solveArm = (a: Angles, d: Dims, side: -1 | 1, target: THREE.Vector3, pole?: [number, number, number]) => {
  const torsoInv = fk(a, d).torso.clone().invert();
  const P = target.clone().applyMatrix4(torsoInv);
  const S = new THREE.Vector3(side * (d.shoulderX - d.armR * 0.45), d.torso * 0.86, 0);
  const L1 = d.upper;
  const L2 = d.fore + 0.055;
  const SP = P.clone().sub(S);
  const D = THREE.MathUtils.clamp(SP.length(), Math.abs(L1 - L2) + 1e-3, L1 + L2 - 1e-3);
  const dir = SP.normalize();
  // polo: por defecto el codo sale hacia afuera y abajo; si la mano va atrás, hacia afuera
  // polo por defecto: mano atrás → codo afuera; mano arriba (cara/cabeza) → codo abajo y al frente; si no → afuera, abajo y atrás
  const def: [number, number, number] = P.z < -0.02 ? [side * 0.8, -0.1, 0.1] : P.y > S.y ? [side * 0.45, -0.7, 0.5] : [side * 0.5, -0.35, -0.35];
  const poleDir = new THREE.Vector3(...(pole ?? def)).normalize();
  const perp = poleDir.clone().sub(dir.clone().multiplyScalar(poleDir.dot(dir)));
  if (perp.lengthSq() < 1e-6) perp.set(side, 0, 0);
  perp.normalize();
  const along = (L1 * L1 - L2 * L2 + D * D) / (2 * D);
  const h = Math.sqrt(Math.max(0, L1 * L1 - along * along));
  const Elb = S.clone().addScaledVector(dir, along).addScaledVector(perp, h);
  const down = new THREE.Vector3(0, -1, 0);
  const qSh = new THREE.Quaternion().setFromUnitVectors(down, Elb.clone().sub(S).normalize());
  const Pend = S.clone().addScaledVector(dir, D);
  const localFore = Pend.sub(Elb).normalize().applyQuaternion(qSh.clone().invert());
  const qEl = new THREE.Quaternion().setFromUnitVectors(down, localFore);
  return { qSh, qEl };
};

/** Mezcla de dos fuentes de pose para un brazo: ¿hay que usar IK? y ¿a dónde? */
export const armTarget = (A: Angles, B: Angles | undefined, k: number, d: Dims, side: -1 | 1) => {
  const rA = side < 0 ? A.rReach : A.lReach;
  const rB = B ? (side < 0 ? B.rReach : B.lReach) : undefined;
  if (!rA && !rB) return null;
  const pA = handPos(A, d, side);
  if (!B) return { target: pA, pole: rA?.pole };
  const pB = handPos(B, d, side);
  return { target: pA.lerp(pB, k), pole: k < 0.5 ? rA?.pole ?? rB?.pole : rB?.pole ?? rA?.pole };
};

export { lerp };
