import React, { useMemo } from "react";
import * as THREE from "three";
import { clamp01, lerp, smootherstep } from "../engine/timing";
import { rimMaterial, softDot } from "./materials";

/**
 * Persona estilizada (maniquí sin rasgos) para ilustrar síntomas. Mide ~1.9 de alto, pies en y=0, mira a +z.
 * Su derecha está en -x (la izquierda de la pantalla si mira a cámara), como en anatomía.
 *
 * pose: "stand" | "hunch" (encorvada con la mano en la panza) | "cough" | "hop" | "walk" (ciclos según f).
 * pain: punto de dolor pulsante; `painMove` 0..1 lo lleva del ombligo a la fosa ilíaca derecha dejando estela.
 * nausea / fever 0..1: espirales verdes sobre la cabeza / cabeza roja, sudor y termómetro.
 */
export type Pose = "stand" | "hunch" | "cough" | "hop" | "walk";

type Angles = {
  y: number; // subir/bajar todo el cuerpo
  spine: number;
  head: number;
  rSh: [number, number]; // hombro derecho [x, z]
  rEl: [number, number]; // codo [flexión, giro hacia dentro]
  lSh: [number, number];
  lEl: [number, number];
  rHip: number;
  rKnee: number;
  lHip: number;
  lKnee: number;
};

const BASE: Angles = { y: 0, spine: 0, head: 0, rSh: [0, -0.12], rEl: [-0.15, 0], lSh: [0, 0.12], lEl: [-0.15, 0], rHip: 0, rKnee: 0, lHip: 0, lKnee: 0 };

// mano derecha (y a veces la izquierda) sobre la parte baja derecha del abdomen
const BELLY_R: Partial<Angles> = { rSh: [0.1, 0.12], rEl: [-1.0, 0.4] };
const BELLY_L: Partial<Angles> = { lSh: [0.1, -0.12], lEl: [-1.05, -0.8] };

const poseAt = (pose: Pose, f: number): Angles => {
  const ph = (f / 30) * Math.PI * 2;
  switch (pose) {
    case "hunch": {
      const breathe = 0.03 * Math.sin(ph * 0.4);
      return { ...BASE, ...BELLY_R, ...BELLY_L, spine: 0.32 + breathe, head: 0.12, rHip: -0.12, lHip: -0.12, rKnee: 0.22, lKnee: 0.22, y: -0.03 };
    }
    case "cough": {
      // golpe de tos cada ~1 s: el tronco se dobla rápido y vuelve lento
      const c = Math.pow(Math.max(0, Math.sin(ph * 0.95)), 8);
      return { ...BASE, ...BELLY_R, spine: 0.15 + 0.38 * c, head: 0.1 + 0.35 * c, lSh: [-0.45 - 0.1 * c, -0.35], lEl: [-2.1, -0.55], rHip: -0.1 * c, lHip: -0.1 * c, rKnee: 0.15 * c, lKnee: 0.15 * c, y: -0.02 * c };
    }
    case "hop": {
      // brinco cada ~0.8 s; en el aterrizaje se encoge (dolor)
      const s = (f % 24) / 24;
      const air = Math.sin(Math.PI * clamp01(s / 0.55));
      const land = s > 0.55 ? Math.sin(Math.PI * (s - 0.55) / 0.45) : 0;
      return { ...BASE, ...BELLY_R, lSh: [-0.2, 0.5 + 0.4 * air], spine: 0.05 + 0.3 * land, head: 0.15 * land, y: 0.22 * air - 0.08 * land, rHip: -0.3 * air - 0.35 * land, lHip: -0.3 * air - 0.35 * land, rKnee: 0.5 * air + 0.6 * land, lKnee: 0.5 * air + 0.6 * land };
    }
    case "walk": {
      const sw = Math.sin(ph * 0.9);
      return { ...BASE, ...BELLY_R, spine: 0.18, head: 0.05, lSh: [0.4 * sw, 0.1], lEl: [-0.3, 0], rHip: -0.45 * sw, lHip: 0.45 * sw, rKnee: 0.5 * Math.max(0, -Math.cos(ph * 0.9)), lKnee: 0.5 * Math.max(0, Math.cos(ph * 0.9)), y: 0.02 * Math.abs(Math.cos(ph * 0.9)) };
    }
    default:
      return { ...BASE, spine: 0.01 * Math.sin(ph * 0.3), lSh: [0, 0.12 + 0.02 * Math.sin(ph * 0.3)] };
  }
};

const mixAngles = (a: Angles, b: Angles, k: number): Angles => ({
  y: lerp(a.y, b.y, k),
  spine: lerp(a.spine, b.spine, k),
  head: lerp(a.head, b.head, k),
  rSh: [lerp(a.rSh[0], b.rSh[0], k), lerp(a.rSh[1], b.rSh[1], k)],
  rEl: [lerp(a.rEl[0], b.rEl[0], k), lerp(a.rEl[1], b.rEl[1], k)],
  lSh: [lerp(a.lSh[0], b.lSh[0], k), lerp(a.lSh[1], b.lSh[1], k)],
  lEl: [lerp(a.lEl[0], b.lEl[0], k), lerp(a.lEl[1], b.lEl[1], k)],
  rHip: lerp(a.rHip, b.rHip, k),
  rKnee: lerp(a.rKnee, b.rKnee, k),
  lHip: lerp(a.lHip, b.lHip, k),
  lKnee: lerp(a.lKnee, b.lKnee, k),
});

// medidas
const HIP_Y = 0.95;
const TORSO = 0.5;
const UPPER = 0.29;
const FORE = 0.27;
const THIGH = 0.44;
const SHIN = 0.44;
// en coordenadas de la pelvis: ombligo → fosa ilíaca derecha
const NAVEL = new THREE.Vector3(0, 0.2, 0.15);
const RLQ = new THREE.Vector3(-0.1, 0.05, 0.14);

const Limb: React.FC<{ len: number; r: number; mat: THREE.Material }> = ({ len, r, mat }) => (
  <mesh material={mat} position={[0, -len / 2, 0]}>
    <capsuleGeometry args={[r, Math.max(0.01, len - r), 8, 16]} />
  </mesh>
);

export const Person: React.FC<{
  f: number;
  pose?: Pose;
  /** pose anterior y mezcla 0..1 para transiciones suaves (from → pose) */
  from?: Pose;
  blend?: number;
  pain?: number;
  painMove?: number;
  nausea?: number;
  fever?: number;
  shirt?: string;
  pants?: string;
  skin?: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
}> = ({ f, pose = "stand", from, blend = 1, pain = 0, painMove = 0, nausea = 0, fever = 0, shirt = "#2f7fa6", pants = "#283a63", skin = "#e3a98c", position, rotation, scale = 1 }) => {
  const mats = useMemo(
    () => ({
      skin: rimMaterial({ color: skin, rim: "#ffe9dc", rimStrength: 0.35, roughness: 0.55, clearcoat: 0.2 }),
      head: rimMaterial({ color: skin, rim: "#ffe9dc", rimStrength: 0.35, roughness: 0.55, clearcoat: 0.2 }),
      shirt: rimMaterial({ color: shirt, rim: "#bfefff", rimStrength: 0.2, roughness: 0.7 }),
      pants: rimMaterial({ color: pants, rim: "#a9c0ff", rimStrength: 0.18, roughness: 0.75 }),
      pain: new THREE.MeshBasicMaterial({ color: "#ff2a2a", toneMapped: false }),
      halo: new THREE.SpriteMaterial({ map: softDot(), color: "#ff3b2f", transparent: true, depthTest: false, blending: THREE.AdditiveBlending, toneMapped: false }),
      trail: new THREE.SpriteMaterial({ map: softDot(), color: "#ff6a4a", transparent: true, depthTest: false, blending: THREE.AdditiveBlending, toneMapped: false }),
      nausea: rimMaterial({ color: "#7be08a", rim: "#e6ffe9", rimStrength: 0.6, emissive: "#2f8a3c", emissiveIntensity: 0.6 }),
      sweat: rimMaterial({ color: "#bfe8ff", rim: "#ffffff", rimStrength: 0.8, roughness: 0.1, clearcoat: 1, transparent: true, opacity: 0.85 }),
      glass: rimMaterial({ color: "#eef4ff", rim: "#ffffff", rimStrength: 0.6, roughness: 0.15, clearcoat: 1 }),
      mercury: new THREE.MeshBasicMaterial({ color: "#ff2b2b", toneMapped: false }),
    }),
    [skin, shirt, pants],
  );
  // cabeza: tinte verde con náusea, rojo con fiebre
  const headMat = mats.head as THREE.MeshPhysicalMaterial;
  headMat.color.set(skin).lerp(new THREE.Color("#9fd39a"), 0.45 * nausea).lerp(new THREE.Color("#ff5a4a"), 0.55 * fever);
  headMat.emissive.set("#ff2000").multiplyScalar(0.25 * fever * (0.8 + 0.2 * Math.sin(f * 0.2)));

  const a = from && blend < 1 ? mixAngles(poseAt(from, f), poseAt(pose, f), smootherstep(blend)) : poseAt(pose, f);

  // dolor: pulso tipo latido y recorrido ombligo → fosa ilíaca derecha
  const pulse = 0.75 + 0.25 * Math.pow(Math.max(0, Math.sin(f * 0.22)), 4);
  const pm = smootherstep(painMove);
  const painPos = NAVEL.clone().lerp(RLQ, pm);
  // la estela sólo se ve mientras el dolor se mueve
  mats.trail.opacity = 0.7 * Math.sin(Math.PI * clamp01(painMove));
  const trail = painMove > 0.02 && painMove < 0.98 ? Array.from({ length: 10 }, (_, i) => NAVEL.clone().lerp(RLQ, (pm * i) / 10)) : [];

  const drops = Array.from({ length: 5 }, (_, i) => {
    const s = ((f + i * 11) % 40) / 40;
    const side = i % 2 ? 1 : -1;
    return { p: [side * (0.08 + 0.03 * (i % 3)), 0.12 - s * 0.25, 0.08] as [number, number, number], o: 1 - s };
  });

  return (
    <group position={position} rotation={rotation} scale={scale}>
      {/* pelvis */}
      <group position={[0, HIP_Y + a.y, 0]}>
        <mesh material={mats.pants} position={[0, 0.02, 0]} scale={[0.17, 0.1, 0.12]}>
          <sphereGeometry args={[1, 24, 16]} />
        </mesh>
        {/* piernas */}
        {([[-0.09, a.rHip, a.rKnee], [0.09, a.lHip, a.lKnee]] as const).map(([x, hip, knee], i) => (
          <group key={i} position={[x, 0, 0]} rotation={[hip, 0, 0]}>
            <Limb len={THIGH} r={0.075} mat={mats.pants} />
            <group position={[0, -THIGH, 0]} rotation={[knee, 0, 0]}>
              <Limb len={SHIN} r={0.06} mat={mats.pants} />
              <mesh material={mats.shirt} position={[0, -SHIN - 0.01, 0.05]} scale={[0.06, 0.04, 0.11]}>
                <sphereGeometry args={[1, 16, 10]} />
              </mesh>
            </group>
          </group>
        ))}
        {/* tronco */}
        <group rotation={[a.spine, 0, 0]}>
          <mesh material={mats.shirt} position={[0, TORSO / 2, 0]} scale={[1, 1, 0.78]}>
            <capsuleGeometry args={[0.16, TORSO - 0.2, 10, 24]} />
          </mesh>
          {/* cuello y cabeza */}
          <group position={[0, TORSO + 0.06, 0]} rotation={[a.head, 0, 0]}>
            <mesh material={mats.skin} position={[0, 0.03, 0]}>
              <cylinderGeometry args={[0.05, 0.055, 0.1, 12]} />
            </mesh>
            <mesh material={mats.head} position={[0, 0.2, 0.01]} scale={[1, 1.12, 1.02]}>
              <sphereGeometry args={[0.135, 32, 24]} />
            </mesh>
            {fever > 0.01 ? (
              <group position={[0, 0.2, 0]}>
                {drops.map((d, i) => (
                  <mesh key={i} material={mats.sweat} position={d.p} scale={[0.018 * fever, 0.028 * fever * d.o, 0.018 * fever]}>
                    <sphereGeometry args={[1, 10, 8]} />
                  </mesh>
                ))}
                {/* termómetro en la boca */}
                <group position={[0.03, -0.07, 0.12]} rotation={[1.25, 0, -0.5]} scale={fever}>
                  <mesh material={mats.glass} position={[0, 0.1, 0]}>
                    <capsuleGeometry args={[0.012, 0.2, 6, 12]} />
                  </mesh>
                  <mesh material={mats.mercury} position={[0, 0.06 + 0.04 * Math.sin(f * 0.1), 0]}>
                    <capsuleGeometry args={[0.007, 0.1 + 0.04 * Math.sin(f * 0.1), 6, 8]} />
                  </mesh>
                  <mesh material={mats.mercury}>
                    <sphereGeometry args={[0.02, 12, 10]} />
                  </mesh>
                </group>
              </group>
            ) : null}
            {nausea > 0.01 ? (
              <group position={[0, 0.48, 0]} rotation={[0, f * 0.08, 0]} scale={nausea}>
                {[0, 1, 2].map((i) => (
                  <mesh key={i} material={mats.nausea} position={[0, i * 0.06, 0]} rotation={[Math.PI / 2 + 0.25 * Math.sin(f * 0.1 + i), 0, i * 1.3]}>
                    <torusGeometry args={[0.1 - i * 0.022, 0.012, 8, 32, Math.PI * 1.5]} />
                  </mesh>
                ))}
              </group>
            ) : null}
          </group>
          {/* brazos */}
          {([[-0.215, a.rSh, a.rEl], [0.215, a.lSh, a.lEl]] as const).map(([x, sh, el], i) => (
            <group key={i} position={[x, TORSO - 0.04, 0]} rotation={[sh[0], 0, sh[1]]}>
              <Limb len={UPPER} r={0.058} mat={mats.shirt} />
              <group position={[0, -UPPER, 0]} rotation={[el[0], 0, el[1]]}>
                <Limb len={FORE} r={0.047} mat={mats.skin} />
                <mesh material={mats.skin} position={[0, -FORE - 0.02, 0]} scale={[0.05, 0.065, 0.035]}>
                  <sphereGeometry args={[1, 14, 10]} />
                </mesh>
              </group>
            </group>
          ))}
        </group>
        {/* dolor (encima de todo, se ve aunque la mano lo tape) */}
        {pain > 0.01 ? (
          <group>
            {trail.map((p, i) => (
              <sprite key={i} material={mats.trail} position={p} scale={0.05 + 0.006 * i} renderOrder={9} />
            ))}
            <mesh material={mats.pain} position={painPos} scale={0.035 * pain * pulse}>
              <sphereGeometry args={[1, 16, 12]} />
            </mesh>
            <sprite material={mats.halo} position={painPos} scale={0.3 * pain * pulse} renderOrder={10} />
          </group>
        ) : null}
      </group>
      {/* sombra en el piso */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]}>
        <circleGeometry args={[0.45, 32]} />
        <meshBasicMaterial color="#000" transparent opacity={0.35 - 0.15 * Math.min(1, a.y * 5)} />
      </mesh>
    </group>
  );
};

/** Plato con comida (para "sin hambre"); `push` 0..1 lo aleja. */
export const Plate: React.FC<{ position?: [number, number, number]; scale?: number; push?: number }> = ({ position = [0, 0, 0], scale = 1, push = 0 }) => {
  const m = useMemo(
    () => ({
      plate: rimMaterial({ color: "#f2f2f4", rim: "#ffffff", rimStrength: 0.3, roughness: 0.3, clearcoat: 0.8 }),
      a: rimMaterial({ color: "#e8a03c", rim: "#ffe0a0", rimStrength: 0.4 }),
      b: rimMaterial({ color: "#5fbf4a", rim: "#d8ffd0", rimStrength: 0.4 }),
      c: rimMaterial({ color: "#c8452e", rim: "#ffc0b0", rimStrength: 0.4 }),
    }),
    [],
  );
  const lathe = useMemo(
    () => new THREE.LatheGeometry([new THREE.Vector2(0, 0), new THREE.Vector2(0.7, 0), new THREE.Vector2(0.95, 0.06), new THREE.Vector2(1.1, 0.14), new THREE.Vector2(1.05, 0.15), new THREE.Vector2(0.9, 0.08), new THREE.Vector2(0, 0.05)], 64),
    [],
  );
  const p = smootherstep(push);
  return (
    <group position={[position[0] + 0.6 * p, position[1], position[2] - 0.3 * p]} rotation={[0, 0.4 * p, 0]} scale={scale}>
      <mesh geometry={lathe} material={m.plate} />
      <mesh material={m.a} position={[-0.3, 0.15, 0.1]} scale={[0.35, 0.16, 0.28]}>
        <sphereGeometry args={[1, 20, 14]} />
      </mesh>
      <mesh material={m.b} position={[0.3, 0.13, -0.15]} scale={[0.25, 0.14, 0.22]}>
        <icosahedronGeometry args={[1, 2]} />
      </mesh>
      <mesh material={m.c} position={[0.25, 0.12, 0.35]} scale={[0.2, 0.1, 0.18]}>
        <sphereGeometry args={[1, 16, 12]} />
      </mesh>
    </group>
  );
};

/** Letrero de urgencias: panel blanco con cruz roja luminosa sobre un poste. `glow` 0..1. */
export const HospitalSign: React.FC<{ f: number; glow?: number; position?: [number, number, number]; scale?: number; rotation?: [number, number, number] }> = ({ f, glow = 1, position, scale = 1, rotation }) => {
  const m = useMemo(
    () => ({
      panel: rimMaterial({ color: "#f4f6fa", rim: "#ffffff", rimStrength: 0.3, roughness: 0.4, clearcoat: 0.6 }),
      post: rimMaterial({ color: "#5b6378", rim: "#c8d0e8", rimStrength: 0.3, roughness: 0.6 }),
      cross: new THREE.MeshBasicMaterial({ color: "#ff2a2a", toneMapped: false }),
      halo: new THREE.SpriteMaterial({ map: softDot(), color: "#ff3a30", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
    }),
    [],
  );
  const g = glow * (0.85 + 0.15 * Math.sin(f * 0.15));
  (m.cross as THREE.MeshBasicMaterial).color.setRGB(1 * (0.4 + 0.6 * g), 0.16 * g, 0.16 * g);
  m.halo.opacity = 0.8 * g;
  return (
    <group position={position} scale={scale} rotation={rotation}>
      <mesh material={m.post} position={[0, 0.9, -0.05]}>
        <cylinderGeometry args={[0.05, 0.05, 1.8, 12]} />
      </mesh>
      <mesh material={m.panel} position={[0, 2.1, 0]}>
        <boxGeometry args={[0.9, 0.9, 0.12]} />
      </mesh>
      <mesh material={m.cross} position={[0, 2.1, 0.07]}>
        <boxGeometry args={[0.6, 0.18, 0.04]} />
      </mesh>
      <mesh material={m.cross} position={[0, 2.1, 0.07]}>
        <boxGeometry args={[0.18, 0.6, 0.04]} />
      </mesh>
      <sprite material={m.halo} position={[0, 2.1, 0.15]} scale={1.8} />
    </group>
  );
};
