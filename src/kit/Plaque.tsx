import React, { useMemo } from "react";
import * as THREE from "three";
import { C } from "../engine/theme";
import { clamp01, easeOutBack, rng, smootherstep } from "../engine/timing";
import { domePacking, lumpyGeometry } from "./geometry";
import { rimMaterial } from "./materials";

/**
 * Placa de ateroma pegada a la pared inferior del vaso (en y = -R).
 * grow 0..1: crece desde la pared. rupture 0..1: la capa fibrosa se abre y suelta material.
 */
export const Plaque: React.FC<{ R?: number; x?: number; width?: number; height?: number; grow?: number; rupture?: number; f: number }> = ({
  R = 3,
  x = 0,
  width = 5,
  height = 1.9,
  grow = 1,
  rupture = 0,
  f,
}) => {
  const core = useMemo(() => rimMaterial({ color: C.plaque, rim: "#ffe3a0", rimStrength: 0.35, roughness: 0.7, emissive: "#2a1a00", emissiveIntensity: 0.4 }), []);
  const dark = useMemo(() => new THREE.MeshStandardMaterial({ color: C.plaqueCore, roughness: 0.9 }), []);
  const cap = useMemo(() => rimMaterial({ color: C.endothelium, rim: "#ffffff", rimStrength: 0.4, roughness: 0.4, clearcoat: 0.8 }), []);
  const coreGeo = useMemo(() => lumpyGeometry(21, 0.12, 4), []);
  const debris = useMemo(() => {
    const r = rng(9);
    return Array.from({ length: 26 }, () => ({ dir: new THREE.Vector3(r() - 0.3, 0.6 + r(), (r() - 0.5) * 0.8).normalize(), sp: 0.5 + r() * 1.5, s: 0.05 + r() * 0.1 }));
  }, []);
  const g = smootherstep(grow);
  const open = smootherstep(rupture);
  const hy = height * g;
  return (
    <group position={[x, -R, 0]}>
      {/* núcleo lipídico */}
      <mesh geometry={coreGeo} material={core} scale={[width / 2, Math.max(0.01, hy), 1.6]} position={[0, 0, -0.4]} />
      <mesh geometry={coreGeo} material={dark} scale={[width / 3.6, Math.max(0.01, hy * 0.55), 1.0]} position={[0, hy * 0.1, 0.1]} />
      {/* capa fibrosa en dos mitades que se separan al romperse */}
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          material={cap}
          position={[side * (width / 4) + side * open * 0.5, hy * 0.92, 0.2]}
          rotation={[0, 0, -side * (0.35 + open * 0.6)]}
          scale={[width / 3.6, 0.09 + 0.04 * g, 0.9]}
        >
          <sphereGeometry args={[1, 32, 16]} />
        </mesh>
      ))}
      {/* material que sale de la ruptura */}
      {rupture > 0
        ? debris.map((d, i) => {
            const k = clamp01(rupture * 1.3 - i * 0.01);
            const p = d.dir.clone().multiplyScalar(k * d.sp * 2.2);
            return (
              <mesh key={i} material={core} position={[p.x, hy + p.y, 0.3 + p.z]} scale={d.s * (1 - k * 0.4)}>
                <sphereGeometry args={[1, 10, 8]} />
              </mesh>
            );
          })
        : null}
    </group>
  );
};

/** Plaqueta activada: cuerpo dorado con espículas que salen según `active` 0..1. */
export const Platelet: React.FC<{ active?: number; seed?: number; position?: [number, number, number]; scale?: number; rotation?: [number, number, number] }> = ({
  active = 1,
  seed = 1,
  position = [0, 0, 0],
  scale = 0.35,
  rotation = [0, 0, 0],
}) => {
  const body = lumpyGeometry(seed, 0.22, 5, active > 0.5 ? [1, 0.95, 0.85] : [1, 0.6, 0.85]);
  const mat = useMemo(() => rimMaterial({ color: C.platelet, rim: C.plateletLight, rimStrength: 0.4, emissive: "#3a2000", emissiveIntensity: 0.25, roughness: 0.45 }), []);
  const spikes = useMemo(() => {
    const r = rng(seed * 13 + 1);
    return Array.from({ length: 9 }, () => {
      const d = new THREE.Vector3(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize();
      return { q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d), d, l: 0.5 + r() * 0.6 };
    });
  }, [seed]);
  const a = smootherstep(active);
  return (
    <group position={position} scale={scale} rotation={rotation}>
      <mesh geometry={body} material={mat} />
      {a > 0.02
        ? spikes.map((s, i) => (
            <mesh key={i} material={mat} quaternion={s.q} position={s.d.clone().multiplyScalar(0.8)} scale={[0.18, s.l * a, 0.18]}>
              <coneGeometry args={[1, 1.6, 8]} />
            </mesh>
          ))
        : null}
    </group>
  );
};

/**
 * Tapón de plaquetas que se forma sobre un punto (p. ej. la ruptura): `progress` 0..1 hace llegar y pegarse
 * las plaquetas una a una (cada una con un pequeño rebote).
 */
export const PlateletPlug: React.FC<{ progress: number; count?: number; radius?: number; height?: number; position?: [number, number, number]; seed?: number }> = ({
  progress,
  count = 90,
  radius = 2.4,
  height = 2.2,
  position = [0, 0, 0],
  seed = 7,
}) => {
  const slots = useMemo(() => domePacking(count, radius, height, seed), [count, radius, height, seed]);
  const r = useMemo(() => rng(seed + 100), [seed]);
  const rots = useMemo(() => slots.map(() => [r() * 6, r() * 6, r() * 6] as [number, number, number]), [slots, r]);
  return (
    <group position={position}>
      {slots.map((s, i) => {
        const t0 = (i / count) * 0.85;
        const k = clamp01((progress - t0) / 0.15);
        if (k <= 0) return null;
        // llega desde arriba-izquierda (con el flujo) y rebota al pegarse
        const from = new THREE.Vector3(-3, 2.5, 0.5);
        const land = easeOutBack(k, 1.4);
        const p = from.clone().lerp(s.p, land);
        return <Platelet key={i} seed={(i % 6) + 1} active={k} position={[p.x, p.y, p.z]} rotation={rots[i]} scale={0.2 + 0.05 * (i % 3)} />;
      })}
    </group>
  );
};
