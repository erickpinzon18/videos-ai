import React, { useMemo } from "react";
import * as THREE from "three";
import { C } from "../engine/theme";
import { rng } from "../engine/timing";
import { lumpyGeometry } from "./geometry";
import { rimMaterial } from "./materials";

/**
 * Célula genérica: membrana translúcida con borde brillante, núcleo y orgánulos. Sirve para leucocitos,
 * células del cuerpo, bacterias (nucleus=false) o virus (con receptores).
 */
export const Cell: React.FC<{
  f: number;
  color?: string;
  nucleusColor?: string;
  nucleus?: boolean;
  organelles?: number;
  /** espículas/receptores en la superficie (virus, linfocitos) */
  receptors?: number;
  receptorColor?: string;
  seed?: number;
  position?: [number, number, number];
  scale?: number | [number, number, number];
  wobble?: number;
}> = ({ f, color = C.membrane, nucleusColor = C.nucleus, nucleus = true, organelles = 10, receptors = 0, receptorColor = "#7fe0ff", seed = 2, position, scale = 1, wobble = 1 }) => {
  const membrane = useMemo(() => rimMaterial({ color, rim: "#ffd6e2", rimStrength: 0.55, rimPower: 3, roughness: 0.3, transparent: true, opacity: 0.45, clearcoat: 0.8 }), [color]);
  const nuc = useMemo(() => rimMaterial({ color: nucleusColor, rim: "#d8c8ff", rimStrength: 0.7, emissive: nucleusColor, emissiveIntensity: 0.25 }), [nucleusColor]);
  const orgMat = useMemo(() => rimMaterial({ color: "#ffd0e0", rim: "#ffffff", rimStrength: 0.5 }), []);
  const recMat = useMemo(() => rimMaterial({ color: receptorColor, rim: "#ffffff", rimStrength: 0.6, emissive: receptorColor, emissiveIntensity: 0.25 }), [receptorColor]);
  const geo = lumpyGeometry(seed, 0.08, 5);
  const items = useMemo(() => {
    const r = rng(seed + 50);
    const org = Array.from({ length: organelles }, () => ({ p: new THREE.Vector3(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize().multiplyScalar(0.45 + r() * 0.3), s: 0.06 + r() * 0.07 }));
    const rec = Array.from({ length: receptors }, (_, i) => {
      const y = 1 - (2 * (i + 0.5)) / receptors;
      const rad = Math.sqrt(1 - y * y);
      const a = i * 2.39996;
      const d = new THREE.Vector3(rad * Math.cos(a), y, rad * Math.sin(a));
      return { d, q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d) };
    });
    return { org, rec };
  }, [seed, organelles, receptors]);
  const w = 1 + 0.02 * wobble * Math.sin(f * 0.05);
  return (
    <group position={position} scale={scale}>
      <group scale={[w, 2 - w, w]}>
        {nucleus ? <mesh geometry={lumpyGeometry(seed + 1, 0.12, 4)} material={nuc} scale={0.42} position={[0.08, 0.05, 0]} /> : null}
        {items.org.map((o, i) => (
          <mesh key={i} material={orgMat} position={o.p} scale={o.s}>
            <sphereGeometry args={[1, 12, 10]} />
          </mesh>
        ))}
        <mesh geometry={geo} material={membrane} renderOrder={2} />
        {items.rec.map((r, i) => (
          <group key={`r${i}`} position={r.d.clone().multiplyScalar(1.0)} quaternion={r.q}>
            <mesh material={recMat} position={[0, 0.09, 0]} scale={[0.03, 0.18, 0.03]}>
              <cylinderGeometry args={[1, 1, 1, 8]} />
            </mesh>
            <mesh material={recMat} position={[0, 0.2, 0]} scale={0.06}>
              <sphereGeometry args={[1, 12, 10]} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
};

/** Pastilla/tableta redonda con ranura, o cápsula bicolor. */
export const Pill: React.FC<{ kind?: "tablet" | "capsule"; color?: string; color2?: string; position?: [number, number, number]; rotation?: [number, number, number]; scale?: number }> = ({
  kind = "tablet",
  color = "#f4f4f6",
  color2 = "#e8423b",
  position,
  rotation,
  scale = 1,
}) => {
  const m1 = useMemo(() => rimMaterial({ color, rim: "#ffffff", rimStrength: 0.25, roughness: 0.55, clearcoat: 0.3 }), [color]);
  const m2 = useMemo(() => rimMaterial({ color: color2, rim: "#ffffff", rimStrength: 0.3, roughness: 0.3, clearcoat: 1 }), [color2]);
  const tablet = useMemo(() => {
    // perfil biselado de tableta por revolución
    const pts = [
      new THREE.Vector2(0, -0.22),
      new THREE.Vector2(0.85, -0.18),
      new THREE.Vector2(0.98, -0.08),
      new THREE.Vector2(1, 0),
      new THREE.Vector2(0.98, 0.08),
      new THREE.Vector2(0.85, 0.18),
      new THREE.Vector2(0, 0.22),
    ];
    return new THREE.LatheGeometry(pts, 64);
  }, []);
  if (kind === "capsule")
    return (
      <group position={position} rotation={rotation} scale={scale}>
        <mesh material={m1} position={[0, -0.45, 0]}>
          <capsuleGeometry args={[0.45, 0.9, 12, 32]} />
        </mesh>
        <mesh material={m2} position={[0, 0.45, 0]}>
          <capsuleGeometry args={[0.46, 0.9, 12, 32]} />
        </mesh>
      </group>
    );
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={tablet} material={m1} />
      <mesh position={[0, 0.215, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.5, 0.06]} />
        <meshStandardMaterial color="#c9c9cf" />
      </mesh>
    </group>
  );
};
