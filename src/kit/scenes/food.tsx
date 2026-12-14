import React, { useMemo } from "react";
import * as THREE from "three";
import { M } from "../mats";
import { latheProfile, roundedBox, displaceNoise } from "../geometry";
import { softDot } from "../materials";

/** Comida y bebida (escala real, ~centímetros). Apoyados en y = 0. */
type G = { position?: [number, number, number]; rotation?: [number, number, number]; scale?: number };

const Smoke: React.FC<{ f: number; color?: string; n?: number; rise?: number; spread?: number }> = ({ f, color = "#d8dde8", n = 6, rise = 0.25, spread = 0.03 }) => {
  const mat = useMemo(() => new THREE.SpriteMaterial({ map: softDot(), color, transparent: true, depthWrite: false, opacity: 0.35 }), [color]);
  return (
    <group>
      {Array.from({ length: n }, (_, i) => {
        const c = ((f / 50 + i / n) % 1);
        return <sprite key={i} material={mat} position={[Math.sin(c * 6 + i) * spread, c * rise, 0]} scale={0.04 + 0.08 * c} />;
      })}
    </group>
  );
};

/** Vaso con agua; `level` 0..1. */
export const Glass: React.FC<G & { level?: number; color?: string }> = ({ level = 0.8, color = "#9fd4ff", ...g }) => (
  <group {...g}>
    <mesh geometry={latheProfile([[0.0001, 0], [0.032, 0], [0.04, 0.12], [0.038, 0.12], [0.03, 0.005], [0.0001, 0.005]], 28, 16)} material={M.glass("#e6f4ff", 0.3)} />
    {level > 0.02 ? (
      <mesh material={M.liquid(color, 0.65)} position={[0, (0.11 * level) / 2 + 0.005, 0]}>
        <cylinderGeometry args={[0.031 + 0.006 * level, 0.03, 0.11 * level, 24]} />
      </mesh>
    ) : null}
  </group>
);

export const Bottle: React.FC<G & { color?: string; label?: string }> = ({ color = "#7fd0ff", label = "#3a63c9", ...g }) => (
  <group {...g}>
    <mesh geometry={latheProfile([[0.0001, 0], [0.035, 0], [0.037, 0.15], [0.015, 0.2], [0.014, 0.23], [0.0001, 0.23]], 28, 24)} material={M.glass(color, 0.45)} />
    <mesh material={M.plastic(label)} position={[0, 0.08, 0]}><cylinderGeometry args={[0.0375, 0.0375, 0.06, 24, 1, true]} /></mesh>
    <mesh material={M.plastic("#3a63c9")} position={[0, 0.24, 0]}><cylinderGeometry args={[0.016, 0.016, 0.02, 16]} /></mesh>
  </group>
);

export const Mug: React.FC<G & { f?: number; color?: string; steam?: number }> = ({ f = 0, color = "#c43c3c", steam = 1, ...g }) => (
  <group {...g}>
    <mesh geometry={latheProfile([[0.0001, 0], [0.04, 0], [0.042, 0.1], [0.038, 0.1], [0.036, 0.01], [0.0001, 0.01]], 28, 16)} material={M.plastic(color)} />
    <mesh material={M.plastic(color)} position={[0.045, 0.05, 0]} rotation={[0, 0, 0]}><torusGeometry args={[0.025, 0.007, 8, 20]} /></mesh>
    <mesh material={M.liquid("#4a2a18", 1)} position={[0, 0.09, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.037, 24]} /></mesh>
    {steam > 0 ? <group position={[0, 0.11, 0]}><Smoke f={f} color="#ffffff" n={5} rise={0.15} spread={0.015} /></group> : null}
  </group>
);

export const Can: React.FC<G & { color?: string }> = ({ color = "#c8102e", ...g }) => (
  <group {...g}>
    <mesh geometry={latheProfile([[0.0001, 0], [0.03, 0], [0.033, 0.01], [0.033, 0.11], [0.027, 0.122], [0.0001, 0.122]], 28, 16)} material={M.plastic(color)} />
    <mesh material={M.metal()} position={[0, 0.122, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.027, 20]} /></mesh>
  </group>
);

export const WineGlass: React.FC<G & { level?: number }> = ({ level = 0.6, ...g }) => (
  <group {...g}>
    <mesh geometry={latheProfile([[0.0001, 0], [0.04, 0], [0.006, 0.01], [0.005, 0.09], [0.035, 0.12], [0.042, 0.17], [0.04, 0.17], [0.0001, 0.1]], 28, 30)} material={M.glass("#f0f4ff", 0.3)} />
    {level > 0 ? <mesh material={M.liquid("#7a0a20", 0.85)} position={[0, 0.115, 0]} scale={[1, level, 1]}><sphereGeometry args={[0.036, 20, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} /></mesh> : null}
  </group>
);

export const Beer: React.FC<G> = (g) => (
  <group {...g}>
    <mesh geometry={latheProfile([[0.0001, 0], [0.035, 0], [0.036, 0.13], [0.015, 0.19], [0.013, 0.23], [0.0001, 0.23]], 28, 24)} material={M.glass("#c8801a", 0.75)} />
    <mesh material={M.plastic("#eae2c4")} position={[0, 0.08, 0]}><cylinderGeometry args={[0.0365, 0.0365, 0.05, 24, 1, true]} /></mesh>
  </group>
);

/** Cigarro encendido con humo. */
export const Cigarette: React.FC<G & { f?: number; lit?: number }> = ({ f = 0, lit = 1, ...g }) => (
  <group {...g}>
    <mesh material={M.plastic("#f4f2ea")} rotation={[0, 0, Math.PI / 2]} position={[0.03, 0, 0]}><cylinderGeometry args={[0.0045, 0.0045, 0.06, 12]} /></mesh>
    <mesh material={M.plastic("#d9a050")} rotation={[0, 0, Math.PI / 2]} position={[-0.012, 0, 0]}><cylinderGeometry args={[0.0046, 0.0046, 0.024, 12]} /></mesh>
    {lit ? <mesh material={M.glow("#ff5a1a")} position={[0.061, 0, 0]}><sphereGeometry args={[0.0048, 10, 8]} /></mesh> : null}
    {lit ? <group position={[0.062, 0.005, 0]}><Smoke f={f} color="#b8bcc8" n={7} rise={0.3} spread={0.04} /></group> : null}
  </group>
);

export const Apple: React.FC<G & { color?: string }> = ({ color = "#d22a2a", ...g }) => (
  <group {...g}>
    <mesh geometry={latheProfile([[0.0001, 0.005], [0.03, 0.01], [0.042, 0.04], [0.036, 0.07], [0.01, 0.075], [0.0001, 0.068]], 32, 24)} material={M.plastic(color)} />
    <mesh material={M.plastic("#5a3a1e")} position={[0, 0.08, 0]} rotation={[0, 0, 0.2]}><cylinderGeometry args={[0.002, 0.002, 0.02, 6]} /></mesh>
    <mesh material={M.plastic("#3a9a4a")} position={[0.01, 0.085, 0]} rotation={[0, 0, -0.8]} scale={[0.012, 0.006, 0.003]}><sphereGeometry args={[1, 10, 6]} /></mesh>
  </group>
);

export const Banana: React.FC<G> = (g) => {
  const geo = useMemo(() => {
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.08, 0.03, 0), new THREE.Vector3(0, -0.02, 0), new THREE.Vector3(0.08, 0.03, 0));
    return new THREE.TubeGeometry(curve, 24, 0.017, 8, false);
  }, []);
  return (
    <group {...g}>
      <mesh geometry={geo} material={M.plastic("#f2d03a")} position={[0, 0.02, 0]} />
    </group>
  );
};

export const Orange: React.FC<G> = (g) => {
  const geo = useMemo(() => displaceNoise(new THREE.IcosahedronGeometry(0.04, 4), 0.0015, 120, 3, 1), []);
  return <mesh {...g} geometry={geo} material={M.plastic("#f29a1a")} position={[g.position?.[0] ?? 0, (g.position?.[1] ?? 0) + 0.04, g.position?.[2] ?? 0]} />;
};

export const Broccoli: React.FC<G> = (g) => (
  <group {...g}>
    <mesh material={M.plastic("#9ac46a")} position={[0, 0.03, 0]}><cylinderGeometry args={[0.012, 0.018, 0.06, 10]} /></mesh>
    {Array.from({ length: 7 }, (_, i) => <mesh key={i} material={M.plastic("#2f8a3a")} position={[Math.cos(i) * 0.025 * (i ? 1 : 0), 0.07 + (i ? 0 : 0.01), Math.sin(i) * 0.025 * (i ? 1 : 0)]} scale={0.024}><sphereGeometry args={[1, 10, 8]} /></mesh>)}
  </group>
);

export const Burger: React.FC<G> = (g) => (
  <group {...g}>
    <mesh material={M.plastic("#d9973a")} position={[0, 0.012, 0]} scale={[0.06, 0.012, 0.06]}><sphereGeometry args={[1, 24, 10]} /></mesh>
    <mesh material={M.plastic("#5a2e1a")} position={[0, 0.03, 0]}><cylinderGeometry args={[0.058, 0.058, 0.018, 24]} /></mesh>
    <mesh material={M.plastic("#f2c43a")} position={[0, 0.042, 0]} rotation={[0, 0.4, 0]}><boxGeometry args={[0.09, 0.004, 0.09]} /></mesh>
    <mesh material={M.plastic("#4aa03a")} position={[0, 0.047, 0]} scale={[0.064, 0.005, 0.064]}><sphereGeometry args={[1, 20, 6]} /></mesh>
    <mesh material={M.plastic("#d9973a")} position={[0, 0.05, 0]} scale={[0.062, 0.04, 0.062]}><sphereGeometry args={[1, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
  </group>
);

export const Pizza: React.FC<G> = (g) => {
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0); s.lineTo(0.09, 0.035); s.quadraticCurveTo(0.1, 0, 0.09, -0.035); s.lineTo(0, 0);
    const e = new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 2 });
    e.rotateX(-Math.PI / 2);
    return e;
  }, []);
  return (
    <group {...g}>
      <mesh geometry={geo} material={M.plastic("#f2c45a")} />
      {[[0.04, 0.008], [0.065, -0.012], [0.07, 0.015]].map(([x, z], i) => <mesh key={i} material={M.plastic("#c8302a")} position={[x, 0.013, z]} scale={[0.009, 0.003, 0.009]}><sphereGeometry args={[1, 10, 6]} /></mesh>)}
    </group>
  );
};

export const Fries: React.FC<G> = (g) => (
  <group {...g}>
    <mesh geometry={roundedBox(0.07, 0.08, 0.04, 0.008)} material={M.plastic("#c8102e")} position={[0, 0.04, 0]} />
    {Array.from({ length: 9 }, (_, i) => <mesh key={i} material={M.plastic("#f2c43a")} position={[(i % 3 - 1) * 0.018, 0.09 + (i % 2) * 0.01, (Math.floor(i / 3) - 1) * 0.01]} rotation={[0, 0, (i % 3 - 1) * 0.15]}><boxGeometry args={[0.008, 0.06, 0.008]} /></mesh>)}
  </group>
);

export const Bread: React.FC<G> = (g) => (
  <mesh {...g} material={M.plastic("#c88a3a")} scale={[0.08, 0.035, 0.045]} position={[g.position?.[0] ?? 0, (g.position?.[1] ?? 0) + 0.03, g.position?.[2] ?? 0]}>
    <sphereGeometry args={[1, 24, 16]} />
  </mesh>
);

export const Candy: React.FC<G & { color?: string }> = ({ color = "#e84a9a", ...g }) => (
  <group {...g}>
    <mesh material={M.plastic(color)} position={[0, 0.015, 0]} scale={[0.02, 0.015, 0.015]}><sphereGeometry args={[1, 16, 12]} /></mesh>
    {[-1, 1].map((s) => <mesh key={s} material={M.plastic(color)} position={[s * 0.027, 0.015, 0]} rotation={[0, 0, (-s * Math.PI) / 2]}><coneGeometry args={[0.012, 0.016, 10]} /></mesh>)}
  </group>
);

export const SaltShaker: React.FC<G> = (g) => (
  <group {...g}>
    <mesh geometry={latheProfile([[0.0001, 0], [0.022, 0], [0.024, 0.07], [0.018, 0.085], [0.0001, 0.09]], 24, 20)} material={M.glass("#ffffff", 0.5)} />
    <mesh material={M.plastic("#fafafa")} position={[0, 0.03, 0]}><cylinderGeometry args={[0.02, 0.021, 0.05, 20]} /></mesh>
    <mesh material={M.metal()} position={[0, 0.085, 0]} scale={[0.019, 0.012, 0.019]}><sphereGeometry args={[1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
  </group>
);

export const SugarCubes: React.FC<G & { n?: number }> = ({ n = 5, ...g }) => (
  <group {...g}>
    {Array.from({ length: n }, (_, i) => <mesh key={i} geometry={roundedBox(0.02, 0.02, 0.02, 0.003)} material={M.plastic("#ffffff")} position={[(i % 3) * 0.024 - 0.024, 0.01 + Math.floor(i / 3) * 0.021, (i % 2) * 0.01]} rotation={[0, i * 0.3, 0]} />)}
  </group>
);

/** Plato con comida; push 0..1 lo aleja (rechazo / sin hambre). */
export { Plate } from "../Person";
