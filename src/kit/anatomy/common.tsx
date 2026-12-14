import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { rimMaterial, softDot } from "../materials";
import { clamp01 } from "../../engine/timing";

/** Props comunes de los órganos. */
export type OrganProps = {
  f: number;
  /** brillo de borde para señalar el órgano (0..1) */
  highlight?: number;
  /** estado patológico (cada órgano documenta los suyos) */
  pathology?: string;
  /** cuánto avanza la patología 0..1 */
  level?: number;
  /** corte que muestra el interior 0..1 (plano que avanza desde +z) */
  cutaway?: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
};

/**
 * Material de tejido propio de la instancia: color base que puede virar a `to` (patología),
 * resaltarse (highlight → borde y emisión) y cortarse (clipping).
 */
export const useTissue = (color: string, opts: { rim?: string; rough?: number; clear?: number; opacity?: number; side?: THREE.Side } = {}) =>
  useMemo(() => {
    const m = rimMaterial({ color, rim: opts.rim ?? "#ffd0d4", rimStrength: 0.25, rimPower: 3, roughness: opts.rough ?? 0.42, clearcoat: opts.clear ?? 0.6, transparent: (opts.opacity ?? 1) < 1, opacity: opts.opacity ?? 1 });
    if (opts.side !== undefined) m.side = opts.side;
    return m;
  }, [color, opts.rim, opts.rough, opts.clear, opts.opacity, opts.side]);

const tmpC = new THREE.Color();
/** Aplica estado al material en cada frame: color base→patológico, resaltado y emisión. */
export const tint = (m: THREE.MeshPhysicalMaterial, base: string, to: string | null, k: number, highlight = 0, emissive = "#000000", ek = 0) => {
  m.color.set(base);
  if (to && k > 0) m.color.lerp(tmpC.set(to), clamp01(k));
  m.emissive.set(emissive).multiplyScalar(ek);
  if (highlight > 0) m.emissive.lerp(tmpC.set("#ffe08a"), 0.35 * highlight).multiplyScalar(1 + highlight);
};

/** Habilita el clipping local del renderer (necesario para cutaway). */
export const useClipping = () => {
  const gl = useThree((s) => s.gl);
  useLayoutEffect(() => {
    gl.localClippingEnabled = true;
  }, [gl]);
};

/** Plano de corte: deja ver lo que está detrás de z = z0 (en coordenadas del mundo). */
export const cutPlane = (cut: number, depth: number) => (cut > 0.001 ? [new THREE.Plane(new THREE.Vector3(0, 0, -1), depth * (1 - 2 * clamp01(cut)) )] : []);

/** Halo aditivo (inflamación, señales). */
export const Halo: React.FC<{ color: string; s: number; o?: number; p?: [number, number, number] }> = ({ color, s, o = 1, p = [0, 0, 0] }) => {
  const m = useMemo(() => new THREE.SpriteMaterial({ map: softDot(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), [color]);
  m.opacity = o;
  return o > 0.002 ? <sprite material={m} position={p} scale={s} /> : null;
};

/** Pequeñas esferas (piedras, gotas de grasa, pus, nódulos) repartidas en un volumen elipsoidal. */
export const Specks: React.FC<{ n: number; seed?: number; r: [number, number, number]; size: number; k: number; mat: THREE.Material; center?: [number, number, number]; surface?: boolean }> = ({ n, seed = 1, r, size, k, mat, center = [0, 0, 0], surface = false }) => {
  const pts = useMemo(() => {
    let s = seed * 9301 + 49297;
    const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    return Array.from({ length: n }, () => {
      const th = rnd() * Math.PI * 2, ph = Math.acos(2 * rnd() - 1), rr = surface ? 1 : Math.cbrt(rnd());
      return { p: [center[0] + r[0] * rr * Math.sin(ph) * Math.cos(th), center[1] + r[1] * rr * Math.cos(ph), center[2] + r[2] * rr * Math.sin(ph) * Math.sin(th)] as [number, number, number], s: 0.6 + rnd() * 0.8, d: rnd() };
    });
  }, [n, seed, r[0], r[1], r[2], center[0], center[1], center[2], surface]);
  return (
    <group>
      {pts.map((p, i) => {
        const kk = clamp01((k - p.d * 0.6) * 2.5);
        return kk > 0 ? (
          <mesh key={i} material={mat} position={p.p} scale={size * p.s * kk}>
            <icosahedronGeometry args={[1, 2]} />
          </mesh>
        ) : null;
      })}
    </group>
  );
};
