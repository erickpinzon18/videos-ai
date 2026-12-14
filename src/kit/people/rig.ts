import { clamp01, lerp, smootherstep } from "../../engine/timing";
import type { Anchor } from "./symptoms";

/**
 * Esqueleto de Human: ángulos por articulación (radianes) + pose de cada mano.
 * Convenciones (persona mirando a +z, su derecha en -x):
 * - spine[0] > 0 dobla hacia adelante; spine[1] inclina al lado; spine[2] gira.
 * - head[0] > 0 asiente (mira abajo); head[1] gira; head[2] ladea.
 * - hombro [x, y, z]: x < 0 lleva el brazo al frente; z hacia el cuerpo = (+) en el derecho, (−) en el izquierdo.
 * - codo [flexión, giro]: flexión < 0 dobla el antebrazo al frente; giro hacia el cuerpo igual que el hombro.
 * - cadera [x, z]: x < 0 pierna al frente. rodilla > 0 dobla hacia atrás.
 * - root: y sube/baja todo; rx/rz/ry rotan el cuerpo entero sobre la pelvis (acostarse, caer).
 */
export type V3 = [number, number, number];
export type Fingers = [number, number, number, number, number]; // pulgar, índice, medio, anular, meñique (0 recto · 1 cerrado)

/**
 * "Alcanzar": la mano va a una zona del cuerpo (IK calcula hombro y codo). `to` = ancla (ver symptoms.tsx)
 * o un punto [x,y,z] en el marco del tronco. w 0..1 = cuánto se acerca. pole = hacia dónde sale el codo.
 */
export type Reach = { to: Anchor | V3; w?: number; pole?: V3; push?: number; offset?: V3 };

export type Angles = {
  y: number;
  rx: number;
  ry: number;
  rz: number;
  pelvis: number;
  spine: V3;
  head: V3;
  rSh: V3;
  rEl: [number, number];
  rWr: [number, number];
  lSh: V3;
  lEl: [number, number];
  lWr: [number, number];
  rHip: [number, number];
  rKnee: number;
  lHip: [number, number];
  lKnee: number;
  rHand: Fingers;
  lHand: Fingers;
  rReach?: Reach;
  lReach?: Reach;
  /** fuentes de una mezcla (las usa Human para mezclar posiciones de mano con IK) */
  _src?: { A: Angles; B: Angles; k: number };
};

export const HANDS = {
  relax: [0.25, 0.3, 0.35, 0.4, 0.45],
  open: [0, 0, 0, 0, 0],
  fist: [0.9, 1, 1, 1, 1],
  point: [0.8, 0, 1, 1, 1],
  thumb: [-0.4, 1, 1, 1, 1],
  hold: [0.55, 0.6, 0.65, 0.7, 0.7],
  n1: [0.9, 0, 1, 1, 1],
  n2: [0.9, 0, 0, 1, 1],
  n3: [0.9, 0, 0, 0, 1],
  n4: [0.9, 0, 0, 0, 0],
  n5: [0, 0, 0, 0, 0],
} satisfies Record<string, Fingers>;
export type HandShape = keyof typeof HANDS;

export const BASE: Angles = {
  y: 0,
  rx: 0,
  ry: 0,
  rz: 0,
  pelvis: 0,
  spine: [0, 0, 0],
  head: [0, 0, 0],
  rSh: [0.05, 0, 0.1],
  rEl: [-0.18, 0],
  rWr: [0, 0],
  lSh: [0.05, 0, -0.1],
  lEl: [-0.18, 0],
  lWr: [0, 0],
  rHip: [0, 0],
  rKnee: 0,
  lHip: [0, 0],
  lKnee: 0,
  rHand: HANDS.relax,
  lHand: HANDS.relax,
};

type P = Partial<Angles>;
const H = (k: HandShape) => HANDS[k];

/** Espejo izquierda ↔ derecha (para no escribir dos veces "mano izquierda en ..."). */
export const mirror = (a: P): P => {
  const o: P = { ...a };
  const flipSh = (v?: V3): V3 | undefined => (v ? [v[0], -v[1], -v[2]] : undefined);
  const flip2 = (v?: [number, number]): [number, number] | undefined => (v ? [v[0], -v[1]] : undefined);
  o.rSh = flipSh(a.lSh);
  o.lSh = flipSh(a.rSh);
  o.rEl = flip2(a.lEl);
  o.lEl = flip2(a.rEl);
  o.rWr = flip2(a.lWr);
  o.lWr = flip2(a.rWr);
  o.rHip = flip2(a.lHip);
  o.lHip = flip2(a.rHip);
  o.rKnee = a.lKnee;
  o.lKnee = a.rKnee;
  o.rHand = a.lHand;
  o.lHand = a.rHand;
  const flipReach = (r?: Reach): Reach | undefined => {
    if (!r) return undefined;
    const to = typeof r.to === "string" ? (r.to.replace(/_der$/, "_TMP").replace(/_izq$/, "_der").replace(/_TMP$/, "_izq") as Anchor) : ([-r.to[0], r.to[1], r.to[2]] as V3);
    return { ...r, to, pole: r.pole ? [-r.pole[0], r.pole[1], r.pole[2]] : undefined, offset: r.offset ? [-r.offset[0], r.offset[1], r.offset[2]] : undefined };
  };
  o.rReach = flipReach(a.lReach);
  o.lReach = flipReach(a.rReach);
  if (a.spine) o.spine = [a.spine[0], -a.spine[1], -a.spine[2]];
  if (a.head) o.head = [a.head[0], -a.head[1], -a.head[2]];
  if (a.ry !== undefined) o.ry = -a.ry;
  if (a.rz !== undefined) o.rz = -a.rz;
  for (const k of Object.keys(o) as (keyof P)[]) if (o[k] === undefined) delete o[k];
  return o;
};

// ── piezas reutilizables de pose ──
// manos que tocan el cuerpo: IK a una zona (ver Reach)
const BELLY_R: P = { rReach: { to: "fosa_iliaca_der" }, rHand: H("open") };
const BELLY_L: P = { lReach: { to: "ombligo", offset: [-0.03, 0.02, 0] }, lHand: H("open") };
const CHEST_R: P = { rReach: { to: "pecho_centro" }, rHand: H("open") };
const HEAD_R: P = { rReach: { to: "sien_der", push: 0.05 }, rHand: H("open") };
const HEAD_L: P = { lReach: { to: "sien_izq", push: 0.05 }, lHand: H("open") };
const SIT_LEGS: P = { rHip: [-1.5, 0.05], lHip: [-1.5, -0.05], rKnee: 1.5, lKnee: 1.5, y: -0.47 };

/** f = frame del episodio; t = frames desde que empezó la acción (para clips que no se repiten). */
type PoseFn = (f: number, t: number) => P;

const cyc = (f: number, frames: number) => (f % frames) / frames;
const wave = (f: number, frames: number) => Math.sin((f / frames) * Math.PI * 2);

export const POSES = {
  // ───────── estar ─────────
  stand: (f) => ({ spine: [0.01 * wave(f, 150), 0, 0], lSh: [0.05, 0, -0.1 - 0.02 * wave(f, 150)] }),
  sit_chair: () => ({ ...SIT_LEGS, spine: [0.05, 0, 0], rSh: [-0.15, 0, 0.15], lSh: [-0.15, 0, -0.15], rEl: [-0.9, 0.1], lEl: [-0.9, -0.1] }),
  sit_bed: (f) => ({ ...SIT_LEGS, rKnee: 1.45 + 0.08 * wave(f, 80), lKnee: 1.5 - 0.08 * wave(f, 80), spine: [0.15, 0, 0], head: [0.15, 0, 0], rSh: [-0.2, 0, 0.05], lSh: [-0.2, 0, -0.05], rEl: [-0.6, 0], lEl: [-0.6, 0] }),
  lie_back: () => ({ rx: -Math.PI / 2, y: -0.92, rSh: [0, 0, -0.15], lSh: [0, 0, 0.15], rEl: [-0.1, 0], lEl: [-0.1, 0], rHand: H("relax"), lHand: H("relax") }),
  lie_side: () => ({ rz: Math.PI / 2, y: -0.75, spine: [0.15, 0, 0], head: [0.1, 0, 0.3], rHip: [-0.5, 0], lHip: [-0.7, 0], rKnee: 0.8, lKnee: 1.0, rSh: [-1.2, 0, 0], rEl: [-0.6, 0], lSh: [-0.6, 0, 0], lEl: [-1.2, 0] }),
  fetal: () => ({ rz: Math.PI / 2, y: -0.72, spine: [0.7, 0, 0], head: [0.5, 0, 0.2], rHip: [-1.7, 0], lHip: [-1.6, 0], rKnee: 2.0, lKnee: 2.0, ...BELLY_R, ...BELLY_L }),
  squat: () => ({ y: -0.42, spine: [0.45, 0, 0], rHip: [-1.9, 0.15], lHip: [-1.9, -0.15], rKnee: 2.3, lKnee: 2.3, rSh: [-0.9, 0, 0.1], lSh: [-0.9, 0, -0.1], rEl: [-0.4, 0], lEl: [-0.4, 0] }),
  kneel: () => ({ y: -0.43, rHip: [-0.1, 0.05], lHip: [-0.1, -0.05], rKnee: 1.55, lKnee: 1.55, spine: [0.1, 0, 0] }),

  // ───────── moverse (ciclos) ─────────
  walk: (f) => {
    const w = wave(f, 34);
    const c = Math.cos((f / 34) * Math.PI * 2);
    return { y: 0.015 * Math.abs(c), spine: [0.04, 0, 0.04 * w], rHip: [-0.42 * w, 0], lHip: [0.42 * w, 0], rKnee: 0.55 * Math.max(0, c), lKnee: 0.55 * Math.max(0, -c), rSh: [0.35 * w, 0, 0.08], lSh: [-0.35 * w, 0, -0.08], rEl: [-0.35, 0], lEl: [-0.35, 0] };
  },
  walk_pain: (f) => {
    // cojea: el paso derecho es corto y se encorva, mano en la fosa ilíaca derecha
    const w = wave(f, 44);
    const c = Math.cos((f / 44) * Math.PI * 2);
    return { ...BELLY_R, y: 0.02 * Math.abs(c) - 0.02, spine: [0.28, 0.06, 0.05 * w], head: [0.1, 0, 0], rHip: [-0.22 * w, 0], lHip: [0.38 * w, 0], rKnee: 0.45 * Math.max(0, c), lKnee: 0.4 * Math.max(0, -c) + 0.1, lSh: [-0.25 * w, 0, -0.1], lEl: [-0.4, 0] };
  },
  run: (f) => {
    const w = wave(f, 20);
    const c = Math.cos((f / 20) * Math.PI * 2);
    return { y: 0.06 * Math.abs(w), spine: [0.18, 0, 0], rHip: [-0.8 * w - 0.1, 0], lHip: [0.8 * w - 0.1, 0], rKnee: 1.2 * Math.max(0, c) + 0.2, lKnee: 1.2 * Math.max(0, -c) + 0.2, rSh: [0.7 * w, 0, 0.1], lSh: [-0.7 * w, 0, -0.1], rEl: [-1.5, 0], lEl: [-1.5, 0], rHand: H("fist"), lHand: H("fist") };
  },
  stairs: (f) => {
    const w = wave(f, 40);
    const c = Math.cos((f / 40) * Math.PI * 2);
    return { y: 0.04 * Math.abs(c), spine: [0.15, 0, 0], rHip: [-0.9 * Math.max(0, w), 0], lHip: [-0.9 * Math.max(0, -w), 0], rKnee: 1.2 * Math.max(0, w), lKnee: 1.2 * Math.max(0, -w), rSh: [0.3 * w, 0, 0.1], lSh: [-0.3 * w, 0, -0.1], rEl: [-0.4, 0], lEl: [-0.4, 0] };
  },

  // ───────── síntomas ─────────
  hunch: (f) => ({ ...BELLY_R, ...BELLY_L, spine: [0.32 + 0.03 * wave(f, 75), 0, 0], head: [0.12, 0, 0], rHip: [-0.12, 0], lHip: [-0.12, 0], rKnee: 0.22, lKnee: 0.22, y: -0.03 }),
  hold_head: (f) => ({ ...HEAD_R, ...HEAD_L, spine: [0.15, 0, 0], head: [0.35 + 0.05 * wave(f, 60), 0.1 * wave(f, 90), 0] }),
  hold_temple: (f) => ({ ...HEAD_R, spine: [0.08, 0.05, 0], head: [0.2, 0, -0.18 + 0.04 * wave(f, 70)], lSh: [0.05, 0, -0.12] }),
  hold_chest: (f) => ({ ...CHEST_R, spine: [0.2 + 0.03 * wave(f, 40), 0, 0], head: [0.18, 0, 0], rKnee: 0.1, lKnee: 0.1 }),
  heart_attack: (f) => ({
    // puño en el pecho, brazo izquierdo caído y pesado, se encorva
    rReach: { to: "pecho_centro", push: 0.05 }, rHand: H("fist"),
    lSh: [0.1, 0, -0.05], lEl: [-0.2, 0], lHand: H("relax"),
    spine: [0.32 + 0.03 * wave(f, 30), 0.08, 0], head: [0.25, 0, 0.1], rKnee: 0.25, lKnee: 0.25, y: -0.04,
  }),
  hold_back: (f) => ({ rReach: { to: "lumbar", offset: [-0.06, 0, 0] }, lReach: { to: "lumbar", offset: [0.06, 0, 0] }, rHand: H("open"), lHand: H("open"), spine: [-0.12 + 0.03 * wave(f, 60), 0.1, 0], head: [-0.1, 0, 0], rKnee: 0.15, lKnee: 0.15 }),
  hold_flank: (f) => ({ rReach: { to: "flanco_der", push: 0.05 }, rHand: H("open"), spine: [0.15, 0.25 + 0.04 * wave(f, 50), 0], head: [0.1, 0, 0.15], rKnee: 0.2, lKnee: 0.1 }),
  hold_throat: (f) => ({ rReach: { to: "garganta", push: 0.09, offset: [0, -0.02, 0] }, rHand: H("open"), head: [-0.1 + 0.04 * wave(f, 50), 0, 0], spine: [0.05, 0, 0] }),
  rub_knee: (f) => ({ spine: [0.75, 0, 0], head: [-0.2, 0, 0], rHip: [-0.25, 0], rKnee: 0.4, lKnee: 0.15, rReach: { to: "rodilla_der", push: 0.05, offset: [0, 0.03 * wave(f, 20), 0] }, lReach: { to: "rodilla_der", push: 0.05, offset: [0.07, 0.06, 0] }, rHand: H("open"), lHand: H("open"), y: -0.04 }),
  hold_ear: (f) => ({ rReach: { to: "oido_der", push: 0.05 }, rHand: H("open"), head: [0.05, 0, -0.25 + 0.03 * wave(f, 60)] }),
  rub_eyes: (f) => ({ rReach: { to: "ojo_der", push: 0.05, offset: [0.01 * wave(f, 14), 0, 0] }, lReach: { to: "ojo_izq", push: 0.05, offset: [-0.01 * wave(f, 14), 0, 0] }, rHand: H("fist"), lHand: H("fist"), head: [0.2, 0, 0] }),
  hug_self: (f) => {
    const sh = 0.03 * Math.sin(f * 1.7);
    // codos al frente: los antebrazos cruzan por delante del pecho, no a través
    return { rReach: { to: "brazo_izq", push: 0.05, pole: [-0.15, -0.45, 1] }, lReach: { to: "brazo_der", push: 0.05, pole: [0.15, -0.45, 1] }, spine: [0.15, sh, 0], head: [0.15, sh, 0], rKnee: 0.1, lKnee: 0.1, rHand: H("open"), lHand: H("open") };
  },
  fan: (f) => ({ rSh: [-0.7, 0, 0.2], rEl: [-1.9 + 0.25 * wave(f, 10), 0.3], rWr: [0.4 * wave(f, 10), 0], rHand: H("open"), head: [-0.1, 0, 0.05], spine: [-0.05, 0, 0] }),
  cough: (f) => {
    const c = Math.pow(Math.max(0, Math.sin((f / 32) * Math.PI * 2)), 8);
    return { ...BELLY_R, spine: [0.15 + 0.38 * c, 0, 0], head: [0.1 + 0.35 * c, 0, 0], lReach: { to: "boca", push: 0.07 }, lHand: H("fist"), rKnee: 0.15 * c, lKnee: 0.15 * c, y: -0.02 * c };
  },
  breathe_fast: (f) => {
    const b = Math.sin((f / 14) * Math.PI * 2);
    return { ...CHEST_R, spine: [0.1 - 0.06 * b, 0, 0], head: [-0.1 - 0.06 * b, 0, 0], lSh: [0.05 - 0.04 * b, 0, -0.18], y: 0.008 * b };
  },
  shiver: (f) => ({ ...POSES_REF.hug_self(f, 0) }),
  scratch: (f) => ({ rReach: { to: "brazo_izq", push: 0.05, offset: [0, 0.04 * wave(f, 8), 0] }, rHand: H("hold"), lSh: [-0.2, 0, -0.25], lEl: [-1.5, -0.3], head: [0.25, 0, 0.1], spine: [0.08, 0, 0] }),
  toilet: () => ({ ...SIT_LEGS, y: -0.5, spine: [0.35, 0, 0], head: [0.2, 0, 0], rSh: [-0.4, 0, 0.1], lSh: [-0.4, 0, -0.1], rEl: [-0.9, 0.3], lEl: [-0.9, -0.3] }),
  limp: (f) => POSES_REF.walk_pain(f, 0),

  // ───────── cuidado ─────────
  phone: (f) => ({ rReach: { to: "oido_der", push: 0.06 }, rHand: H("hold"), head: [0.05, 0, -0.1], lSh: [0.05, 0, -0.15 - 0.03 * wave(f, 90)] }),
  inhaler: () => ({ rReach: { to: "boca", push: 0.09 }, rHand: H("hold"), head: [-0.05, 0, 0] }),
  check_glucose: () => ({ rSh: [-0.55, 0, 0.3], rEl: [-1.45, 0.5], rHand: H("hold"), lSh: [-0.55, 0, -0.3], lEl: [-1.4, -0.5], lHand: H("point"), head: [0.35, 0, 0], spine: [0.08, 0, 0] }),
  insulin: () => ({ rReach: { to: "ombligo", push: 0.05, offset: [-0.07, 0, 0] }, rHand: H("fist"), head: [0.35, 0, 0], spine: [0.12, 0, 0] }),
  eat: (f) => ({ ...SIT_LEGS, rSh: [-0.6, 0, 0.25], rEl: [-1.6 - 0.5 * Math.max(0, wave(f, 50)), 0.4], rHand: H("hold"), lSh: [-0.3, 0, -0.15], lEl: [-1.3, -0.2], spine: [0.15, 0, 0] }),
  stretch: (f) => ({ rSh: [-2.9, 0, -0.2 - 0.1 * wave(f, 60)], lSh: [-2.9, 0, 0.2 + 0.1 * wave(f, 60)], rEl: [-0.1, 0], lEl: [-0.1, 0], spine: [-0.15, 0, 0], head: [-0.2, 0, 0], rHand: H("open"), lHand: H("open") }),
  sleep: () => ({ ...POSES_REF.lie_side(0, 0), head: [0.15, 0, 0.35] }),
  jog: (f) => POSES_REF.run(f, 0),
  squat_exercise: (f) => {
    const k = (1 - Math.cos((f / 50) * Math.PI * 2)) / 2;
    return { y: -0.35 * k, spine: [0.35 * k, 0, 0], rHip: [-1.5 * k, 0.1], lHip: [-1.5 * k, -0.1], rKnee: 1.8 * k, lKnee: 1.8 * k, rSh: [-1.4, 0, 0.05], lSh: [-1.4, 0, -0.05], rEl: [-0.1, 0], lEl: [-0.1, 0], rHand: H("fist"), lHand: H("fist") };
  },

  // ───────── presentador (doctor/a) ─────────
  arms_crossed: (f) => ({ rReach: { to: [0.1, 0.36, 0.2] }, lReach: { to: [-0.1, 0.4, 0.24] }, rHand: H("relax"), lHand: H("relax"), head: [0.02 * wave(f, 120), 0, 0] }),
  explain: (f) => ({ rSh: [-0.45 - 0.12 * wave(f, 46), 0, -0.25], rEl: [-1.2, 0.2], lSh: [-0.45 + 0.12 * wave(f, 46), 0, 0.25], lEl: [-1.2, -0.2], rHand: H("open"), lHand: H("open"), head: [0.04 * wave(f, 60), 0.08 * wave(f, 92), 0] }),
  point_right: (f) => ({ rSh: [-1.35, 0, -0.75], rEl: [-0.15, 0], rHand: H("point"), head: [0, -0.35, 0], spine: [0, 0, -0.04], lSh: [0.05, 0, -0.1 - 0.02 * wave(f, 90)] }),
  point_left: (f) => mirror(POSES_REF.point_right(f, 0)),
  thumbs_up: () => ({ rSh: [-0.9, 0, 0.2], rEl: [-1.4, 0.3], rHand: H("thumb"), head: [0.05, 0, 0.08] }),
  shrug: (f) => {
    const s = 0.5 + 0.5 * wave(f, 60);
    return { rSh: [-0.25, 0, -0.45 * s], rEl: [-1.3, 0], lSh: [-0.25, 0, 0.45 * s], lEl: [-1.3, 0], rHand: H("open"), lHand: H("open"), head: [0, 0, 0.12 * s], spine: [-0.03, 0, 0] };
  },
  wave_hand: (f) => ({ rSh: [-0.5, 0, -1.5], rEl: [-1.3 + 0.0 * wave(f, 18), -0.45 * wave(f, 18)], rHand: H("open"), head: [0, 0, -0.06] }),
  wag_finger: (f) => ({ rSh: [-0.8, 0, -0.1], rEl: [-1.75, 0.35 * wave(f, 14)], rHand: H("point"), head: [0.05, 0, 0.06 * wave(f, 14)] }),
  hands_on_hips: () => ({ rReach: { to: "flanco_der", push: 0.05, offset: [0, -0.06, 0], pole: [-1, 0, -0.2] }, lReach: { to: "flanco_izq", push: 0.05, offset: [0, -0.06, 0], pole: [1, 0, -0.2] }, rHand: H("fist"), lHand: H("fist") }),
  /** sostiene el estetoscopio con ambas manos a la altura del pecho (pose de foto de perfil) */
  steth_hold: (f) => ({ rReach: { to: [-0.085, 0.36, 0.17] }, lReach: { to: [0.085, 0.31, 0.17] }, rHand: H("fist"), lHand: H("fist"), head: [0.02 * wave(f, 120), 0, 0.04] }),
  count: () => ({ rSh: [-1.0, 0, -0.35], rEl: [-1.45, 0.1], rHand: H("n1"), head: [0, 0, 0.05] }),

  // ───────── interacción ─────────
  auscultate: () => ({ rSh: [-1.3, 0, 0.1], rEl: [-0.45, 0.2], rHand: H("hold"), lSh: [-0.6, 0, -0.7], lEl: [-1.9, -0.5], lHand: H("hold"), spine: [0.2, 0, 0], head: [0.2, 0, 0] }),
  take_pulse: () => ({ rSh: [-0.9, 0, 0.2], rEl: [-0.9, 0.2], rHand: H("hold"), lSh: [-0.8, 0, -0.1], lEl: [-1.0, -0.2], lHand: H("hold"), head: [0.3, 0, 0], spine: [0.15, 0, 0] }),
  hand_on_shoulder: () => ({ lReach: { to: [0.28, 0.5, 0.35] }, lHand: H("open"), head: [0, 0.4, 0], spine: [0.05, 0, 0] }),
  carry_baby: (f) => ({ rReach: { to: [0.02, 0.3, 0.26] }, lReach: { to: [0.16, 0.42, 0.22] }, rHand: H("hold"), lHand: H("hold"), head: [0.35, 0, 0.05 * wave(f, 80)], spine: [-0.06 + 0.02 * wave(f, 80), 0, 0.03 * wave(f, 80)] }),
  help_up: () => ({ rSh: [-1.2, 0, 0.1], rEl: [-0.2, 0], rHand: H("hold"), lSh: [-1.1, 0, -0.1], lEl: [-0.25, 0], lHand: H("hold"), spine: [0.55, 0, 0], rKnee: 0.4, lKnee: 0.4, rHip: [-0.3, 0], lHip: [-0.3, 0], y: -0.06 }),
  cpr: (f) => {
    const p = Math.pow(Math.max(0, Math.sin((f / 15) * Math.PI * 2)), 2);
    return { y: -0.43, rHip: [-0.1, 0.12], lHip: [-0.1, -0.12], rKnee: 1.55, lKnee: 1.55, spine: [0.75 + 0.08 * p, 0, 0], head: [0.25, 0, 0], rSh: [-1.15 - 0.05 * p, 0, 0.32], lSh: [-1.15 - 0.05 * p, 0, -0.32], rEl: [-0.05, 0.25], lEl: [-0.05, -0.25], rHand: H("open"), lHand: H("open") };
  },
} satisfies Record<string, PoseFn>;
const POSES_REF = POSES as Record<string, PoseFn>;

/** Clips: acciones con principio y fin (t = frames desde que empezó). */
export const CLIPS = {
  sneeze: (f, t) => {
    // toma aire (se echa atrás) y ¡achú! (se dobla rápido)
    const inhale = smootherstep(clamp01(t / 18));
    const burst = t > 18 ? Math.exp(-(t - 18) / 8) : 0;
    const k = inhale - burst * 1.8;
    return { spine: [-0.2 * inhale + 0.55 * burst, 0, 0], head: [-0.3 * inhale + 0.7 * burst, 0, 0], rReach: { to: "boca", push: 0.08, w: Math.min(1, burst * 2) }, rHand: H("relax"), y: 0.01 * k };
  },
  vomit: (f, t) => {
    const k = smootherstep(clamp01(t / 14));
    const heave = k * (0.5 + 0.5 * Math.pow(Math.max(0, Math.sin((t / 20) * Math.PI * 2)), 3));
    return { ...BELLY_R, spine: [0.5 + 0.35 * heave, 0, 0], head: [0.3 + 0.2 * heave, 0, 0], rHip: [-0.3, 0], lHip: [-0.3, 0], rKnee: 0.35, lKnee: 0.35, lSh: [-0.6, 0, -0.1], lEl: [-0.5, 0], y: -0.06 };
  },
  faint: (f, t) => {
    // se tambalea 1 s y cae de lado
    const wob = t < 30 ? 0.12 * Math.sin(t * 0.4) : 0;
    const fall = smootherstep(clamp01((t - 30) / 22));
    return { spine: [0.1 + 0.2 * fall, wob, 0], head: [0.3, wob * 2, 0], rz: (Math.PI / 2) * fall, y: -0.75 * fall, rKnee: 0.4 * (1 - fall) + 0.6 * fall, lKnee: 0.3 + 0.4 * fall, rSh: [0, 0, -0.5 * fall], lSh: [0, 0, 0.6 * fall] };
  },
  take_pill: (f, t) => {
    // mano a la boca (0-25), luego vaso (25-60) y cabeza atrás
    const toMouth = smootherstep(clamp01(t / 20)) * (1 - smootherstep(clamp01((t - 22) / 10)));
    const drink = smootherstep(clamp01((t - 28) / 14));
    return { rReach: { to: "boca", push: 0.06, w: toMouth }, rHand: H("hold"), lReach: { to: "boca", push: 0.08, w: drink }, lHand: H("hold"), head: [-0.45 * drink, 0, 0] };
  },
  drink: (f, t) => {
    const d = smootherstep(clamp01(t / 16)) * (1 - smootherstep(clamp01((t - 70) / 14)));
    return { lReach: { to: "boca", push: 0.08, w: d }, lHand: H("hold"), head: [-0.4 * d, 0, 0] };
  },
  wash_hands: (f, t) => {
    const r = Math.sin(t * 0.55);
    return { rSh: [-0.75, 0, 0.32], rEl: [-0.85 - 0.1 * r, 0.6], lSh: [-0.75, 0, -0.32], lEl: [-0.85 + 0.1 * r, -0.6], rHand: H("open"), lHand: H("open"), spine: [0.25, 0, 0], head: [0.35, 0, 0] };
  },
  put_mask: (f, t) => {
    const up = smootherstep(clamp01(t / 18));
    const back = smootherstep(clamp01((t - 28) / 14));
    const h = up * (1 - back);
    return { rReach: { to: "oido_der", push: 0.05, w: h }, lReach: { to: "oido_izq", push: 0.05, w: h }, rHand: H("hold"), lHand: H("hold") };
  },
  get_up: (f, t) => {
    // de acostado a sentado (0-30) y de pie (30-60)
    const sit = smootherstep(clamp01(t / 30));
    const stand = smootherstep(clamp01((t - 30) / 30));
    return {
      rx: (-Math.PI / 2) * (1 - sit),
      y: -0.92 * (1 - sit) - 0.47 * sit * (1 - stand),
      rHip: [-1.5 * sit * (1 - stand), 0.05], lHip: [-1.5 * sit * (1 - stand), -0.05],
      rKnee: 1.5 * sit * (1 - stand), lKnee: 1.5 * sit * (1 - stand),
      spine: [0.3 * sit * (1 - stand), 0, 0],
    };
  },
  sit_down: (f, t) => {
    const s = smootherstep(clamp01(t / 26));
    return { y: -0.47 * s, rHip: [-1.5 * s, 0.05], lHip: [-1.5 * s, -0.05], rKnee: 1.5 * s, lKnee: 1.5 * s, spine: [0.25 * Math.sin(s * Math.PI) + 0.05 * s, 0, 0] };
  },
  thumbs_up_pop: (f, t) => {
    const k = smootherstep(clamp01(t / 10));
    return { rSh: [-0.9 * k, 0, 0.2 * k], rEl: [-1.4 * k, 0.3 * k], rHand: k > 0.5 ? H("thumb") : H("relax"), head: [0.05, 0, 0.08 * k] };
  },
} satisfies Record<string, PoseFn>;

export type PoseName = keyof typeof POSES | keyof typeof CLIPS;
export const POSE_NAMES = [...Object.keys(POSES), ...Object.keys(CLIPS)] as PoseName[];

/** Ángulos completos de una pose en el frame f (t = frames desde que empezó, para clips). */
export const poseAngles = (name: PoseName, f: number, t = f): Angles => {
  const fn = (POSES as Record<string, PoseFn>)[name] ?? (CLIPS as Record<string, PoseFn>)[name];
  if (!fn) throw new Error(`Pose desconocida: ${name}`);
  return { ...BASE, ...fn(f, t) };
};

const l2 = (a: [number, number], b: [number, number], k: number): [number, number] => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
const l3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const l5 = (a: Fingers, b: Fingers, k: number): Fingers => a.map((x, i) => lerp(x, b[i], k)) as Fingers;

export const mixAngles = (a: Angles, b: Angles, k: number): Angles => ({
  y: lerp(a.y, b.y, k),
  rx: lerp(a.rx, b.rx, k),
  ry: lerp(a.ry, b.ry, k),
  rz: lerp(a.rz, b.rz, k),
  pelvis: lerp(a.pelvis, b.pelvis, k),
  spine: l3(a.spine, b.spine, k),
  head: l3(a.head, b.head, k),
  rSh: l3(a.rSh, b.rSh, k),
  rEl: l2(a.rEl, b.rEl, k),
  rWr: l2(a.rWr, b.rWr, k),
  lSh: l3(a.lSh, b.lSh, k),
  lEl: l2(a.lEl, b.lEl, k),
  lWr: l2(a.lWr, b.lWr, k),
  rHip: l2(a.rHip, b.rHip, k),
  rKnee: lerp(a.rKnee, b.rKnee, k),
  lHip: l2(a.lHip, b.lHip, k),
  lKnee: lerp(a.lKnee, b.lKnee, k),
  rHand: l5(a.rHand, b.rHand, k),
  lHand: l5(a.lHand, b.lHand, k),
  rReach: k < 0.5 ? a.rReach ?? b.rReach : b.rReach ?? a.rReach,
  lReach: k < 0.5 ? a.lReach ?? b.lReach : b.lReach ?? a.lReach,
  _src: { A: a, B: b, k },
});

/**
 * Secuencia de poses en el tiempo: [[frame, pose], ...] → ángulos con mezcla suave de `blend` frames entre poses.
 * Ejemplo: poseTrack(abs, [[0, "stand"], [t.w("tose"), "cough"], [t.w("brinca"), "walk_pain"]])
 */
export const poseTrack = (f: number, seq: [number, PoseName][], blend = 10): Angles => {
  let i = 0;
  while (i < seq.length - 1 && f >= seq[i + 1][0]) i++;
  const [at, name] = seq[i];
  const cur = poseAngles(name, f, f - at);
  if (i === 0) return cur;
  const k = smootherstep(clamp01((f - at) / blend));
  if (k >= 1) return cur;
  const [pat, pname] = seq[i - 1];
  return mixAngles(poseAngles(pname, f, f - pat), cur, k);
};

/** Mezcla extra: cambia solo la mano (p. ej. contar 1..5 sobre la pose "count"). */
export const withHands = (a: Angles, r?: HandShape, l?: HandShape): Angles => ({ ...a, rHand: r ? HANDS[r] : a.rHand, lHand: l ? HANDS[l] : a.lHand });
