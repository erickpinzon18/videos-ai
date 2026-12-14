import React, { useMemo } from "react";
import * as THREE from "three";
import { ATOM, C } from "../engine/theme";
import { rng, smootherstep } from "../engine/timing";
import { rimMaterial } from "./materials";

/**
 * Proteína/enzima estilizada como cúmulo de esferas (como COX-1 en la referencia), con un canal oscuro
 * opcional que la atraviesa. `open` 0..1 abre el cúmulo; `breathe` añade un leve movimiento.
 */
export const Protein: React.FC<{
  f: number;
  color?: string;
  rim?: string;
  count?: number;
  size?: [number, number, number];
  channel?: boolean;
  /** 0..1 tapa el canal (p. ej. un fármaco bloqueándolo) */
  blocked?: number;
  seed?: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  breathe?: number;
}> = ({ f, color = C.proteinBlue, rim = "#bcd0ff", count = 90, size = [3, 3.6, 2.6], channel = true, blocked = 0, seed = 4, position, rotation, scale = 1, breathe = 1 }) => {
  const mat = useMemo(() => rimMaterial({ color, rim, rimStrength: 0.45, rimPower: 2.5, roughness: 0.35, clearcoat: 0.7 }), [color, rim]);
  const chMat = useMemo(() => new THREE.MeshStandardMaterial({ color: C.channel, roughness: 0.25, metalness: 0.1, emissive: "#1a2060", emissiveIntensity: 0.25 }), []);
  const blobs = useMemo(() => {
    const r = rng(seed);
    const out: { p: THREE.Vector3; s: number; ph: number }[] = [];
    let guard = 0;
    while (out.length < count && guard++ < count * 40) {
      const p = new THREE.Vector3(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1);
      if (p.lengthSq() > 1) continue;
      p.multiply(new THREE.Vector3(...size));
      // deja libre el canal central (cilindro vertical)
      if (channel && Math.hypot(p.x, p.z) < 0.9) continue;
      out.push({ p, s: 0.55 + r() * 0.55, ph: r() * 6.28 });
    }
    return out;
  }, [count, seed, size[0], size[1], size[2], channel]);
  const geo = useMemo(() => new THREE.SphereGeometry(1, 28, 20), []);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {blobs.map((b, i) => (
        <mesh key={i} geometry={geo} material={mat} position={b.p} scale={b.s * (1 + 0.025 * breathe * Math.sin(f * 0.06 + b.ph))} />
      ))}
      {channel ? (
        <mesh material={chMat}>
          <capsuleGeometry args={[0.75, size[1] * 1.5, 8, 24]} />
        </mesh>
      ) : null}
      {blocked > 0 ? (
        <mesh position={[0, size[1] * 0.2, 0]} scale={0.6 * smootherstep(blocked)}>
          <sphereGeometry args={[1, 24, 16]} />
          <meshStandardMaterial color="#ffd23a" emissive="#ffae00" emissiveIntensity={1.4} />
        </mesh>
      ) : null}
    </group>
  );
};

/** Formato de src/kit/molecules/*.json: átomos con posición en Å y enlaces [i, j, orden]. */
export type MoleculeData = { name?: string; atoms: { el: string; p: number[] }[]; bonds: number[][] };

/** Molécula de bolas y palitos. Datos desde src/kit/molecules/*.json (tools/molecule.py los baja de PubChem). */
export const Molecule: React.FC<{
  data: MoleculeData;
  f: number;
  spin?: number;
  scale?: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  hideH?: boolean;
  /** 0..1 hace aparecer los átomos en orden */
  build?: number;
  /** índices de átomos a resaltar (brillo) */
  highlight?: number[];
}> = ({ data, f, spin = 0.006, scale = 1, position, rotation = [0, 0, 0], hideH = false, build = 1, highlight = [] }) => {
  const atomGeo = useMemo(() => new THREE.SphereGeometry(1, 28, 20), []);
  const bondGeo = useMemo(() => new THREE.CylinderGeometry(0.09, 0.09, 1, 14), []);
  const mats = useMemo(() => {
    const m: Record<string, THREE.Material> = {};
    for (const [el, v] of Object.entries(ATOM)) m[el] = rimMaterial({ color: v.color, rim: "#ffffff", rimStrength: 0.35, roughness: 0.25, clearcoat: 1 });
    m.hi = rimMaterial({ color: C.gold, rim: "#fff6c8", rimStrength: 0.9, emissive: "#ffb000", emissiveIntensity: 0.8 });
    return m;
  }, []);
  const bondMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#d9d9e0", roughness: 0.35 }), []);
  const center = useMemo(() => {
    const c = new THREE.Vector3();
    data.atoms.forEach((a) => c.add(new THREE.Vector3().fromArray(a.p)));
    return c.divideScalar(data.atoms.length);
  }, [data]);
  const visible = (i: number) => !(hideH && data.atoms[i].el === "H") && i / data.atoms.length <= build;
  return (
    <group position={position} rotation={[rotation[0], rotation[1] + f * spin, rotation[2]]} scale={scale}>
      <group position={center.clone().negate()}>
        {data.atoms.map((a, i) =>
          visible(i) ? (
            <mesh key={i} geometry={atomGeo} material={highlight.includes(i) ? mats.hi : mats[a.el] ?? mats.C} position={a.p as [number, number, number]} scale={(ATOM[a.el]?.r ?? 0.38) * 1.1} />
          ) : null,
        )}
        {data.bonds.map(([i, j], k) => {
          if (!visible(i) || !visible(j)) return null;
          const A = new THREE.Vector3().fromArray(data.atoms[i].p);
          const B = new THREE.Vector3().fromArray(data.atoms[j].p);
          const mid = A.clone().add(B).multiplyScalar(0.5);
          const dir = B.clone().sub(A);
          const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
          return <mesh key={`b${k}`} geometry={bondGeo} material={bondMat} position={mid} quaternion={q} scale={[1, dir.length(), 1]} />;
        })}
      </group>
    </group>
  );
};

/** Luces y fondo para la vista molecular (azul marino). */
export const MolecularLights: React.FC = () => (
  <>
    <ambientLight intensity={0.25} color="#8fa6ff" />
    <directionalLight position={[5, 8, 6]} intensity={1.8} color="#ffffff" />
    <directionalLight position={[-6, -2, -4]} intensity={0.9} color="#6f7dff" />
  </>
);
