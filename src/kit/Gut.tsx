import React, { useMemo } from "react";
import * as THREE from "three";
import { clamp01, rng, smoothstep, smootherstep } from "../engine/timing";

const band = (a: number, b: number, x: number) => smoothstep((x - a) / (b - a));
import { rimMaterial, softDot } from "./materials";

/**
 * Tubo con radio variable a lo largo del recorrido (TubeGeometry de radio 1 reescalado anillo por anillo).
 * `radius(t)` con t 0..1. Sirve para colon con haustras, intestino delgado y apéndice.
 */
export const shapedTube = (pts: THREE.Vector3[], radius: (t: number) => number, seg = 96, radial = 24) => {
  const curve = new THREE.CatmullRomCurve3(pts);
  const g = new THREE.TubeGeometry(curve, seg, 1, radial, false);
  const p = g.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    const c = curve.getPointAt(t);
    const r = radius(t);
    for (let j = 0; j <= radial; j++) {
      const k = i * (radial + 1) + j;
      v.fromBufferAttribute(p, k).sub(c).multiplyScalar(r).add(c);
      p.setXYZ(k, v.x, v.y, v.z);
    }
  }
  g.computeVertexNormals();
  return { g, curve };
};

const COLON_PTS = [
  new THREE.Vector3(0, -0.2, 0),
  new THREE.Vector3(-0.15, 1.2, -0.1),
  new THREE.Vector3(-0.05, 2.6, -0.25),
  new THREE.Vector3(0.2, 4.2, -0.5),
];
const ILEUM_PTS = [new THREE.Vector3(3.2, 0.2, -0.6), new THREE.Vector3(2, 0.9, 0.1), new THREE.Vector3(1.05, 0.45, 0.25), new THREE.Vector3(0.55, 0.3, 0.15)];
// apéndice: nace en la base del ciego y cuelga hacia abajo y al centro
const APPX_PTS = [new THREE.Vector3(0.15, -0.05, 0.2), new THREE.Vector3(0.25, -0.75, 0.3), new THREE.Vector3(0.45, -1.35, 0.45), new THREE.Vector3(0.85, -1.85, 0.55), new THREE.Vector3(1.05, -2.45, 0.5), new THREE.Vector3(0.9, -2.95, 0.45)];

/**
 * Ciego + colon ascendente + íleon terminal + apéndice.
 * inflame 0..1: el apéndice se hincha (más en la punta), enrojece, brilla, salen grumos y puntos de pus.
 * rupture 0..1: la punta se abre y sale material (pus) con brillo.
 */
export const Gut: React.FC<{ f: number; inflame?: number; rupture?: number; position?: [number, number, number]; rotation?: [number, number, number]; scale?: number }> = ({
  f,
  inflame = 0,
  rupture = 0,
  position,
  rotation,
  scale = 1,
}) => {
  const mats = useMemo(
    () => ({
      colon: rimMaterial({ color: "#b8606b", rim: "#ffc2c8", rimStrength: 0.22, rimPower: 3.2, roughness: 0.45, clearcoat: 0.5 }),
      ileum: rimMaterial({ color: "#c47466", rim: "#ffd0c4", rimStrength: 0.22, rimPower: 3.2, roughness: 0.45, clearcoat: 0.5 }),
      appx: rimMaterial({ color: "#d08a90", rim: "#ffd6da", rimStrength: 0.25, rimPower: 3.2, roughness: 0.4, clearcoat: 0.6 }),
      vessel: rimMaterial({ color: "#b3121f", rim: "#ff8a8a", rimStrength: 0.4, roughness: 0.3, clearcoat: 0.8 }),
      pus: rimMaterial({ color: "#e9d25a", rim: "#fff6b0", rimStrength: 0.5, emissive: "#6a5200", emissiveIntensity: 0.5, roughness: 0.3 }),
      glow: new THREE.SpriteMaterial({ map: softDot(), color: "#ff3020", opacity: 0.45, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
    }),
    [],
  );

  const colon = useMemo(() => {
    // haustras: anillos que estrangulan el tubo; el ciego (t=0) es un fondo de saco redondo
    const r = (t: number) => {
      const haustra = 0.86 + 0.14 * Math.pow(Math.abs(Math.sin(t * Math.PI * 7)), 0.6);
      // fondo de saco redondo (casquete) en el ciego
      const cap = Math.sqrt(1 - Math.pow(1 - clamp01(t / 0.1), 2));
      return 0.82 * haustra * (0.04 + 0.96 * cap);
    };
    return shapedTube(COLON_PTS, r, 160, 32).g;
  }, []);
  const ileum = useMemo(() => shapedTube(ILEUM_PTS, () => 0.33, 64, 20).g, []);

  const inf = smootherstep(inflame);
  const throb = 1 + 0.04 * inf * Math.pow(Math.max(0, Math.sin(f * 0.23)), 4);
  // se recalcula sólo cuando cambia la inflamación (redondeada) para no rehacer la malla cada frame
  const key = Math.round(inf * 50);
  const appx = useMemo(() => {
    const k = key / 50;
    const r = (t: number) => {
      const base = 0.2 - 0.04 * t;
      const swell = 1 + k * (0.7 + 1.6 * band(0.15, 0.8, t));
      const tip = Math.sqrt(clamp01((1 - t) / 0.06));
      const root = 0.75 + 0.25 * band(0, 0.12, t);
      return base * swell * root * (0.25 + 0.75 * tip);
    };
    return shapedTube(APPX_PTS, r, 96, 24);
  }, [key]);

  // color del apéndice: rosa sano → rojo encendido
  const am = mats.appx as THREE.MeshPhysicalMaterial;
  am.color.set("#d08a90").lerp(new THREE.Color("#3a0004"), inf);
  am.clearcoat = 0.6 * (1 - inf);
  am.roughness = 0.4 + 0.25 * inf;
  am.emissive.set("#d0000c").multiplyScalar(0.4 * inf * (0.85 + 0.15 * Math.sin(f * 0.23)));

  const pusDots = useMemo(() => {
    const r = rng(17);
    return Array.from({ length: 22 }, () => ({ t: 0.35 + r() * 0.6, a: r() * Math.PI * 2, s: 0.5 + r() * 0.8, d: r() }));
  }, []);
  const vessels = useMemo(() => {
    // arteria apendicular por el mesoapéndice: se marca más con la inflamación
    const pts = APPX_PTS.map((p, i) => p.clone().add(new THREE.Vector3(0.18 - i * 0.02, 0.05, -0.12)));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.035, 8, false);
  }, []);
  const debris = useMemo(() => {
    const r = rng(31);
    return Array.from({ length: 60 }, () => ({ dir: new THREE.Vector3(r() * 2 - 0.8, -0.2 - r(), (r() - 0.2) * 1.4).normalize(), sp: 0.3 + r() * 1.0, s: 0.04 + r() * 0.09 }));
  }, []);

  const tipT = 0.86;
  const tip = appx.curve.getPointAt(tipT);
  const tipR = 0.2 * (1 + (key / 50) * 2.1);
  const rup = smootherstep(rupture);

  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={colon} material={mats.colon} />
      <mesh geometry={ileum} material={mats.ileum} />
      <group scale={throb}>
        <mesh geometry={appx.g} material={mats.appx} />
        <mesh geometry={vessels} material={mats.vessel} scale={1} />
        {/* puntos de pus asomando en la pared */}
        {inf > 0.2
          ? pusDots.map((d, i) => {
              const k = clamp01((inf - 0.2 - d.d * 0.4) * 2.5);
              if (k <= 0) return null;
              const c = appx.curve.getPointAt(d.t);
              const rr = 0.2 * (1 + inf * (0.7 + 1.6 * band(0.15, 0.8, d.t)));
              const off = new THREE.Vector3(Math.cos(d.a), 0, Math.sin(d.a)).multiplyScalar(rr * 0.95);
              return (
                <mesh key={i} material={mats.pus} position={c.clone().add(off)} scale={0.05 * d.s * k}>
                  <sphereGeometry args={[1, 10, 8]} />
                </mesh>
              );
            })
          : null}
        {/* brillo rojo de inflamación */}
        {inf > 0.05 ? <sprite material={mats.glow} position={[tip.x, tip.y, tip.z + 0.3]} scale={(1.6 + 1.4 * rup) * inf} /> : null}
        {/* ruptura: material que sale de la punta */}
        {rupture > 0.01
          ? debris.map((d, i) => {
              const k = clamp01(rup * 1.4 - i * 0.006);
              const p = d.dir.clone().multiplyScalar(tipR + k * d.sp * 1.6);
              return (
                <mesh key={`d${i}`} material={mats.pus} position={[tip.x + p.x, tip.y + p.y, tip.z + p.z]} scale={d.s * (1 - 0.4 * k)}>
                  <sphereGeometry args={[1, 10, 8]} />
                </mesh>
              );
            })
          : null}
      </group>
    </group>
  );
};

/** Luces para la vista del abdomen: más suaves que las del vaso para que el rojo de la inflamación se lea. */
export const GutLights: React.FC = () => (
  <>
    <ambientLight intensity={0.22} color="#ffb0a0" />
    <directionalLight position={[-4, 6, 8]} intensity={1.25} color="#fff0e6" />
    <directionalLight position={[5, -2, -6]} intensity={0.9} color="#ff7a60" />
  </>
);
