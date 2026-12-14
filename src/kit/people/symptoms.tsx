import React, { useMemo } from "react";
import * as THREE from "three";
import { clamp01, rng } from "../../engine/timing";
import { softDot } from "../materials";
import { cached } from "../geometry";
import type { Dims } from "./body";

/**
 * Síntomas visibles sobre una persona. Cada uno se ancla a una zona del cuerpo y sigue la pose.
 *   { kind: "dolor", type: "opresivo", at: "pecho_centro", intensity: 1 }
 *   { kind: "dolor", type: "irradiado", path: "pecho_brazo_izq" }
 *   { kind: "fiebre" }  { kind: "mareo" }  { kind: "tos" }  { kind: "sarpullido", intensity: 0.7 }
 */
export type PainType = "punzante" | "opresivo" | "ardor" | "colico" | "pulsatil" | "irradiado" | "sordo" | "electrico" | "calambre";
export type Anchor =
  | "cabeza" | "frente" | "sien_der" | "sien_izq" | "ojo_der" | "ojo_izq" | "oido_der" | "oido_izq" | "boca" | "nariz" | "mandibula"
  | "garganta"
  | "pecho_izq" | "pecho_der" | "pecho_centro" | "epigastrio" | "hipocondrio_der" | "hipocondrio_izq" | "ombligo" | "flanco_der" | "flanco_izq" | "lumbar" | "espalda"
  | "fosa_iliaca_der" | "fosa_iliaca_izq" | "vejiga" | "ingle_der" | "ingle_izq"
  | "rodilla_der" | "rodilla_izq" | "tobillo_der" | "tobillo_izq" | "pie_der" | "pie_izq"
  | "hombro_der" | "hombro_izq" | "brazo_der" | "brazo_izq" | "mano_der" | "mano_izq";
export type PainPath = "pecho_brazo_izq" | "pecho_mandibula" | "lumbar_ingle_der" | "ombligo_fid" | "ciatica_der" | "epigastrio_espalda";
export type SymptomKind =
  | "dolor" | "fiebre" | "escalofrio" | "nausea" | "mareo" | "cansancio" | "falta_aire" | "palpitaciones" | "tos" | "estornudo"
  | "comezon" | "sarpullido" | "hinchazon" | "moreton" | "sangrado" | "entumecimiento" | "zumbido" | "ansiedad" | "deshidratacion";

export type Symptom = {
  kind: SymptomKind;
  type?: PainType;
  at?: Anchor;
  path?: PainPath;
  intensity?: number;
  /** recorrido 0..1 del dolor irradiado (si falta, viaja en bucle) */
  progress?: number;
  /** frame de inicio (estornudo, tos en ráfaga) */
  start?: number;
  color?: string;
  seed?: number;
};

export type Bone = "cabeza" | "cuello" | "torso" | "pelvis" | "brazo_der" | "brazo_izq" | "antebrazo_der" | "antebrazo_izq" | "pierna_der" | "pierna_izq";

/** Dónde está cada zona: hueso + posición local (calculada con las medidas del cuerpo). */
export const anchorOf = (a: Anchor, d: Dims): { bone: Bone; p: [number, number, number] } => {
  const R = d.headR, T = d.torso, zc = 0.74; // el tronco está aplastado en z
  const bz = d.belly > 0 ? d.waist * (0.75 + 0.55 * d.belly) * 0.6 : 0;
  const map: Record<Anchor, { bone: Bone; p: [number, number, number] }> = {
    cabeza: { bone: "cabeza", p: [0, R * 1.25, 0] },
    frente: { bone: "cabeza", p: [0, R * 0.5, R * 0.92] },
    sien_der: { bone: "cabeza", p: [-R * 0.9, R * 0.22, R * 0.35] },
    sien_izq: { bone: "cabeza", p: [R * 0.9, R * 0.22, R * 0.35] },
    ojo_der: { bone: "cabeza", p: [-R * 0.36, R * 0.08, R * 0.98] },
    ojo_izq: { bone: "cabeza", p: [R * 0.36, R * 0.08, R * 0.98] },
    oido_der: { bone: "cabeza", p: [-R * 1.05, 0, 0] },
    oido_izq: { bone: "cabeza", p: [R * 1.05, 0, 0] },
    boca: { bone: "cabeza", p: [0, -R * 0.42, R * 1.0] },
    nariz: { bone: "cabeza", p: [0, -R * 0.1, R * 1.1] },
    mandibula: { bone: "cabeza", p: [R * 0.45, -R * 0.65, R * 0.6] },
    garganta: { bone: "cuello", p: [0, d.neck * 0.5, 0.055] },
    pecho_izq: { bone: "torso", p: [d.chest * 0.42, T * 0.66, d.chest * zc * 0.98] },
    pecho_der: { bone: "torso", p: [-d.chest * 0.42, T * 0.66, d.chest * zc * 0.98] },
    pecho_centro: { bone: "torso", p: [0, T * 0.6, d.chest * zc * 1.02] },
    epigastrio: { bone: "torso", p: [0, T * 0.38, d.waist * zc * 1.08 + bz] },
    hipocondrio_der: { bone: "torso", p: [-d.waist * 0.6, T * 0.32, d.waist * zc * 0.95 + bz * 0.6] },
    hipocondrio_izq: { bone: "torso", p: [d.waist * 0.6, T * 0.32, d.waist * zc * 0.95 + bz * 0.6] },
    ombligo: { bone: "torso", p: [0, T * 0.1, d.waist * zc * 1.05 + bz] },
    flanco_der: { bone: "torso", p: [-d.waist * 1.0, T * 0.18, 0] },
    flanco_izq: { bone: "torso", p: [d.waist * 1.0, T * 0.18, 0] },
    lumbar: { bone: "torso", p: [0, T * 0.14, -d.waist * zc * 1.05] },
    espalda: { bone: "torso", p: [0, T * 0.6, -d.chest * zc * 1.02] },
    fosa_iliaca_der: { bone: "pelvis", p: [-d.hipW * 0.5, 0.0, d.hipW * 0.78] },
    fosa_iliaca_izq: { bone: "pelvis", p: [d.hipW * 0.5, 0.0, d.hipW * 0.78] },
    vejiga: { bone: "pelvis", p: [0, -0.04, d.hipW * 0.76] },
    ingle_der: { bone: "pelvis", p: [-d.hipW * 0.55, -0.08, d.hipW * 0.62] },
    ingle_izq: { bone: "pelvis", p: [d.hipW * 0.55, -0.08, d.hipW * 0.62] },
    rodilla_der: { bone: "pierna_der", p: [0, 0, d.legR * 0.85] },
    rodilla_izq: { bone: "pierna_izq", p: [0, 0, d.legR * 0.85] },
    tobillo_der: { bone: "pierna_der", p: [0, -d.shin, d.legR * 0.6] },
    tobillo_izq: { bone: "pierna_izq", p: [0, -d.shin, d.legR * 0.6] },
    pie_der: { bone: "pierna_der", p: [0, -d.shin - 0.05, d.foot * 0.55] },
    pie_izq: { bone: "pierna_izq", p: [0, -d.shin - 0.05, d.foot * 0.55] },
    hombro_der: { bone: "brazo_der", p: [0, 0, d.armR] },
    hombro_izq: { bone: "brazo_izq", p: [0, 0, d.armR] },
    brazo_der: { bone: "brazo_der", p: [0, -d.upper * 0.5, d.armR] },
    brazo_izq: { bone: "brazo_izq", p: [0, -d.upper * 0.5, d.armR] },
    mano_der: { bone: "antebrazo_der", p: [0, -d.fore - 0.05, 0] },
    mano_izq: { bone: "antebrazo_izq", p: [0, -d.fore - 0.05, 0] },
  };
  return map[a];
};

/** Trayectos del dolor irradiado: tramos en distintos huesos (el pulso pasa de uno a otro). */
const pathOf = (p: PainPath, d: Dims): { bone: Bone; a: [number, number, number]; b: [number, number, number] }[] => {
  const T = d.torso, zc = 0.74, R = d.headR;
  switch (p) {
    case "pecho_brazo_izq":
      return [
        { bone: "torso", a: [0, T * 0.6, d.chest * zc], b: [d.shoulderX * 0.9, T * 0.84, d.chest * zc * 0.6] },
        { bone: "brazo_izq", a: [0, 0, d.armR], b: [0, -d.upper, d.armR * 0.9] },
        { bone: "antebrazo_izq", a: [0, 0, d.armR * 0.8], b: [0, -d.fore - 0.06, 0.01] },
      ];
    case "pecho_mandibula":
      return [
        { bone: "torso", a: [0, T * 0.6, d.chest * zc], b: [0, T * 1.0, d.chest * zc * 0.4] },
        { bone: "cuello", a: [0, 0, 0.05], b: [0, d.neck, 0.05] },
        { bone: "cabeza", a: [0, -R * 0.85, R * 0.3], b: [R * 0.5, -R * 0.62, R * 0.65] },
      ];
    case "lumbar_ingle_der":
      return [
        { bone: "torso", a: [-d.waist * 0.4, T * 0.22, -d.waist * zc], b: [-d.waist * 1.0, T * 0.05, 0] },
        { bone: "pelvis", a: [-d.hipW * 0.9, 0.04, d.hipW * 0.2], b: [-d.hipW * 0.55, -0.08, d.hipW * 0.65] },
      ];
    case "ombligo_fid":
      return [
        { bone: "torso", a: [0, T * 0.1, d.waist * zc * 1.05], b: [-d.waist * 0.35, -0.01, d.waist * zc * 1.02] },
        { bone: "pelvis", a: [-d.hipW * 0.3, 0.04, d.hipW * 0.8], b: [-d.hipW * 0.5, 0.0, d.hipW * 0.78] },
      ];
    case "ciatica_der":
      return [
        { bone: "torso", a: [-d.waist * 0.2, T * 0.1, -d.waist * zc], b: [-d.waist * 0.5, -0.02, -d.waist * zc * 0.8] },
        { bone: "pelvis", a: [-d.hipW * 0.55, -0.06, -d.hipW * 0.6], b: [-d.legX, -0.12, -d.legR] },
        { bone: "pierna_der", a: [0, d.thigh * 0.9, -d.legR], b: [0, -d.shin, -d.legR * 0.5] },
      ];
    case "epigastrio_espalda":
      return [{ bone: "torso", a: [0, T * 0.38, d.waist * zc * 1.05], b: [0, T * 0.4, -d.waist * zc * 1.05] }];
  }
};

// ───────── formas extruidas (estrella, corazón, Z, gota, rayo) ─────────
const shape = (name: "star" | "heart" | "z" | "drop" | "flake") =>
  cached(`shape|${name}`, () => {
    const s = new THREE.Shape();
    if (name === "star") {
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 0.45 : 1;
        const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
        i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      }
    } else if (name === "heart") {
      s.moveTo(0, -0.9);
      s.bezierCurveTo(-1.2, 0, -0.9, 1.1, 0, 0.45);
      s.bezierCurveTo(0.9, 1.1, 1.2, 0, 0, -0.9);
    } else if (name === "z") {
      s.moveTo(-0.6, 0.6); s.lineTo(0.6, 0.6); s.lineTo(0.6, 0.35); s.lineTo(-0.15, -0.35); s.lineTo(0.6, -0.35); s.lineTo(0.6, -0.6);
      s.lineTo(-0.6, -0.6); s.lineTo(-0.6, -0.35); s.lineTo(0.15, 0.35); s.lineTo(-0.6, 0.35); s.lineTo(-0.6, 0.6);
    } else if (name === "drop") {
      s.moveTo(0, 1);
      s.bezierCurveTo(0.2, 0.55, 0.7, 0.1, 0.7, -0.3);
      s.bezierCurveTo(0.7, -0.75, 0.35, -1, 0, -1);
      s.bezierCurveTo(-0.35, -1, -0.7, -0.75, -0.7, -0.3);
      s.bezierCurveTo(-0.7, 0.1, -0.2, 0.55, 0, 1);
    } else {
      // copo: 6 brazos
      for (let i = 0; i < 12; i++) {
        const r = i % 2 ? 0.25 : 1;
        const a = (i / 12) * Math.PI * 2;
        i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      }
    }
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.25, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 3, curveSegments: 16 });
    g.center();
    return g;
  });

/** Materiales brillantes transparentes por instancia (cada efecto anima su opacidad). */
const useGlow = (color: string, n = 1) =>
  useMemo(
    () => Array.from({ length: n }, () => new THREE.MeshBasicMaterial({ color, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })),
    [color, n],
  );
const useHalo = (color: string) =>
  useMemo(() => new THREE.SpriteMaterial({ map: softDot(), color, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), [color]);
const SOLID = (color: string, opacity = 1) => new THREE.MeshStandardMaterial({ color, roughness: 0.35, transparent: opacity < 1, opacity, emissive: color, emissiveIntensity: 0.35 });

const beat = (f: number, bpm = 72) => Math.pow(Math.max(0, Math.sin(((f / 30) * bpm) / 60 * Math.PI * 2)), 6);

// ───────── dolor ─────────
const Pain: React.FC<{ f: number; type: PainType; k: number; color?: string; seed: number }> = ({ f, type, k, color, seed }) => {
  const red = color ?? (type === "ardor" ? "#ff7a1a" : type === "electrico" ? "#ffe66a" : type === "sordo" ? "#b0182a" : "#ff2a2a");
  const halo = useHalo(red);
  const mats = useGlow(red, 6);
  const core = mats[0];
  const fl = useMemo(() => SOLID("#ffb020"), []);
  const r = useMemo(() => rng(seed * 31 + 7), [seed]);
  const dirs = useMemo(() => Array.from({ length: 7 }, () => new THREE.Vector3(r() - 0.5, r() - 0.5, r() * 0.6 + 0.2).normalize()), [r]);
  core.opacity = 1;
  const H = (s: number, o = 1) => {
    halo.opacity = clamp01(o) * k;
    return <sprite material={halo} scale={s * k} renderOrder={20} />;
  };
  switch (type) {
    case "punzante": {
      const flick = 0.6 + 0.4 * Math.abs(Math.sin(f * 0.9));
      return (
        <group>
          {H(0.22 * flick, 0.9)}
          {dirs.map((dv, i) => {
            const len = 0.05 + 0.05 * Math.abs(Math.sin(f * 0.7 + i * 1.7));
            const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dv);
            return (
              <mesh key={i} material={core} quaternion={q} position={dv.clone().multiplyScalar(len * 0.6 * k)} scale={[0.008 * k, len * k, 0.008 * k]} renderOrder={21}>
                <coneGeometry args={[1, 1, 6]} />
              </mesh>
            );
          })}
          <mesh material={core} scale={0.018 * k} renderOrder={21}>
            <sphereGeometry args={[1, 12, 10]} />
          </mesh>
        </group>
      );
    }
    case "opresivo": {
      return (
        <group>
          {H(0.3, 0.8)}
          {[0, 1, 2].map((i) => {
            const c = ((f / 40 + i / 3) % 1);
            const rr = 0.16 * (1 - c) + 0.02;
            mats[i + 1].opacity = Math.sin(c * Math.PI) * k;
            return (
              <mesh key={i} material={mats[i + 1]} renderOrder={21}>
                <torusGeometry args={[rr, 0.007 + 0.006 * (1 - c), 8, 40]} />
              </mesh>
            );
          })}
        </group>
      );
    }
    case "ardor": {
      return (
        <group>
          {H(0.22 * (0.85 + 0.15 * Math.sin(f * 0.6)), 0.9)}
          {Array.from({ length: 10 }, (_, i) => {
            const c = ((f / 26 + i / 10) % 1);
            const x = Math.sin(i * 2.4) * 0.05 + 0.015 * Math.sin(f * 0.3 + i);
            return (
              <mesh key={i} material={fl} position={[x, c * 0.16, Math.cos(i * 1.3) * 0.02]} scale={[0.016 * (1 - c) * k, 0.034 * (1 - c) * k, 0.016 * (1 - c) * k]} renderOrder={21}>
                <sphereGeometry args={[1, 8, 6]} />
              </mesh>
            );
          })}
        </group>
      );
    }
    case "colico": {
      // oleadas: se intensifica y calma cada ~8 s
      const env = 0.25 + 0.75 * Math.pow(Math.max(0, Math.sin((f / 240) * Math.PI * 2)), 2);
      return (
        <group>
          {H(0.28 * (0.6 + 0.4 * env), env)}
          {[0, 1, 2].map((i) => {
            const c = ((f / 30 + i / 3) % 1);
            mats[i + 1].opacity = (1 - c) * env * k;
            return (
              <mesh key={i} material={mats[i + 1]} renderOrder={21}>
                <torusGeometry args={[0.03 + 0.2 * c, 0.006, 8, 40]} />
              </mesh>
            );
          })}
        </group>
      );
    }
    case "pulsatil": {
      const b = beat(f, 72);
      return (
        <group>
          {H(0.16 + 0.16 * b, 0.6 + 0.4 * b)}
          <mesh material={core} scale={(0.022 + 0.012 * b) * k} renderOrder={21}>
            <sphereGeometry args={[1, 12, 10]} />
          </mesh>
        </group>
      );
    }
    case "sordo": {
      const b = 0.5 + 0.5 * Math.sin((f / 90) * Math.PI * 2);
      return H(0.34 + 0.06 * b, 0.55 + 0.2 * b);
    }
    case "electrico": {
      // rayos en zigzag que cambian cada 3 frames
      const rr = rng(seed * 101 + Math.floor(f / 3));
      const bolts = [0, 1, 2].map(() => {
        const pts: THREE.Vector3[] = [new THREE.Vector3()];
        const dir = new THREE.Vector3(rr() - 0.5, rr() - 0.5, 0.3).normalize();
        for (let i = 1; i <= 5; i++) pts.push(dir.clone().multiplyScalar(i * 0.03).add(new THREE.Vector3((rr() - 0.5) * 0.03, (rr() - 0.5) * 0.03, 0)));
        return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0), 10, 0.004, 4, false);
      });
      return (
        <group>
          {H(0.2 * (0.7 + 0.3 * rr()), 0.9)}
          {bolts.map((g, i) => (
            <mesh key={i} geometry={g} material={core} scale={k} renderOrder={21} />
          ))}
        </group>
      );
    }
    case "calambre": {
      return (
        <group>
          {H(0.2, 0.8)}
          {[0, 1, 2, 3, 4].map((i) => (
            <mesh key={i} material={core} position={[(i - 2) * 0.022 + 0.004 * Math.sin(f * 2.3 + i), 0.002 * Math.sin(f * 3.1 + i), 0.01]} scale={[0.004 * k, (0.05 + 0.01 * Math.sin(f * 1.7 + i)) * k, 0.004 * k]} renderOrder={21}>
              <capsuleGeometry args={[1, 1, 4, 8]} />
            </mesh>
          ))}
        </group>
      );
    }
    default:
      return H(0.25, 1);
  }
};

// ───────── otros síntomas ─────────
const Fever: React.FC<{ f: number; k: number }> = ({ f, k }) => {
  const mats = useGlow("#ff9a3a", 3);
  const drop = useMemo(() => SOLID("#bfe8ff", 0.85), []);
  const waves = useMemo(
    () => [0, 1, 2].map((i) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 8 }, (_, j) => new THREE.Vector3(Math.sin(j * 1.3 + i) * 0.02, j * 0.03, 0))), 24, 0.006, 6, false)),
    [],
  );
  return (
    <group>
      {waves.map((g, i) => {
        const c = ((f / 45 + i / 3) % 1);
        mats[i].opacity = Math.sin(c * Math.PI) * 0.8 * k;
        return <mesh key={i} geometry={g} material={mats[i]} position={[(i - 1) * 0.07, 0.02 + c * 0.1, 0]} renderOrder={21} />;
      })}
      {[0, 1, 2, 3].map((i) => {
        const c = ((f / 40 + i * 0.27) % 1);
        const side = i % 2 ? 1 : -1;
        return (
          <mesh key={`d${i}`} material={drop} position={[side * (0.09 + 0.02 * (i % 3)), -0.1 - c * 0.12, 0.07]} rotation={[0, 0, Math.PI]} scale={0.014 * k * (1 - 0.3 * c)} geometry={shape("drop")} />
        );
      })}
    </group>
  );
};

const Orbit: React.FC<{ f: number; k: number; kind: "star" | "flake"; color: string; n?: number; r?: number; speed?: number }> = ({ f, k, kind, color, n = 4, r = 0.13, speed = 0.08 }) => {
  const mat = useMemo(() => SOLID(color), [color]);
  return (
    <group rotation={[0.25, 0, 0]}>
      {Array.from({ length: n }, (_, i) => {
        const a = f * speed + (i / n) * Math.PI * 2;
        return (
          <mesh key={i} material={mat} position={[Math.cos(a) * r, 0.02 * Math.sin(a * 2), Math.sin(a) * r]} rotation={[0, -a, f * 0.05]} scale={0.025 * k} geometry={shape(kind)} />
        );
      })}
    </group>
  );
};

const Floaters: React.FC<{ f: number; k: number; kind: "z" | "heart" | "drop"; color: string; n?: number; period?: number }> = ({ f, k, kind, color, n = 3, period = 60 }) => {
  const mat = useMemo(() => SOLID(color), [color]);
  return (
    <group>
      {Array.from({ length: n }, (_, i) => {
        const c = ((f / period + i / n) % 1);
        return (
          <mesh key={i} material={mat} position={[0.05 * i + 0.03 * Math.sin(f * 0.05 + i), c * 0.2, 0]} scale={(0.02 + 0.015 * c) * k * (c < 0.85 ? 1 : (1 - c) / 0.15)} geometry={shape(kind)} />
        );
      })}
    </group>
  );
};

const Droplets: React.FC<{ f: number; k: number; start?: number; burst?: boolean; period?: number; spread?: number; n?: number }> = ({ f, k, start = 0, burst = false, period = 32, spread = 0.35, n = 24 }) => {
  const mat = useMemo(() => SOLID("#cfeaff", 0.75), []);
  const r = useMemo(() => rng(77), []);
  const dirs = useMemo(() => Array.from({ length: n }, () => ({ d: new THREE.Vector3((r() - 0.5) * spread, (r() - 0.5) * spread * 0.8 - 0.05, 1).normalize(), sp: 0.5 + r(), s: 0.4 + r() * 0.8 })), [r, n, spread]);
  // tos: ráfagas cada `period`; estornudo: una sola ráfaga desde `start`
  const t = burst ? (f - start) / 30 : ((f % period) / period) * 1.1 - 0.15;
  if (t < 0 || t > 1.2) return null;
  return (
    <group>
      {dirs.map((x, i) => (
        <mesh key={i} material={mat} position={x.d.clone().multiplyScalar(t * x.sp * (burst ? 0.9 : 0.35)).add(new THREE.Vector3(0, -0.15 * t * t, 0))} scale={0.006 * x.s * k * (1 - 0.5 * t)}>
          <sphereGeometry args={[1, 6, 5]} />
        </mesh>
      ))}
    </group>
  );
};

const Rash: React.FC<{ d: Dims; k: number; seed: number }> = ({ d, k, seed }) => {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#d8324a", roughness: 0.6, emissive: "#5a0010", emissiveIntensity: 0.3 }), []);
  const spots = useMemo(() => {
    const r = rng(seed * 13 + 3);
    return Array.from({ length: 70 }, () => {
      const y = r() * d.torso * 0.9;
      const prof = d.waist + (d.chest - d.waist) * Math.min(1, y / (d.torso * 0.62));
      const a = (r() - 0.5) * Math.PI * 1.1;
      return { p: [Math.sin(a) * prof * 1.01, y, Math.cos(a) * prof * 0.74 * 1.01] as [number, number, number], s: 0.006 + r() * 0.01 };
    });
  }, [d, seed]);
  return (
    <group>
      {spots.map((s, i) => (
        <mesh key={i} material={mat} position={s.p} scale={[s.s * k, s.s * k, s.s * 0.4 * k]}>
          <sphereGeometry args={[1, 8, 6]} />
        </mesh>
      ))}
    </group>
  );
};

const Arcs: React.FC<{ f: number; k: number; color: string; dir?: 1 | -1 }> = ({ f, k, color, dir = 1 }) => {
  const mats = useGlow(color, 3);
  return (
    <group rotation={[0, (dir * Math.PI) / 2, 0]}>
      {[0, 1, 2].map((i) => {
        const c = ((f / 30 + i / 3) % 1);
        mats[i].opacity = (1 - c) * k;
        return (
          <mesh key={i} material={mats[i]} position={[0, 0, 0.02 + c * 0.08]} rotation={[0, 0, Math.PI * 0.75]} renderOrder={21}>
            <torusGeometry args={[0.03 + c * 0.07, 0.005, 6, 24, Math.PI / 2]} />
          </mesh>
        );
      })}
    </group>
  );
};

const AirLines: React.FC<{ f: number; k: number }> = ({ f, k }) => {
  const mats = useGlow("#bfe0ff", 4);
  return (
    <group>
      {[0, 1, 2, 3].map((i) => {
        const c = ((f / 18 + i / 4) % 1);
        mats[i].opacity = Math.sin(c * Math.PI) * 0.8 * k;
        return (
          <mesh key={i} material={mats[i]} position={[(i - 1.5) * 0.025, (i % 2 ? 1 : -1) * 0.02, 0.22 - c * 0.2]} rotation={[Math.PI / 2, 0, 0]} renderOrder={21}>
            <capsuleGeometry args={[0.003, 0.05, 4, 6]} />
          </mesh>
        );
      })}
    </group>
  );
};

const Sparkles: React.FC<{ f: number; k: number; color: string; n?: number; r?: number; seed?: number }> = ({ f, k, color, n = 12, r = 0.07, seed = 5 }) => {
  const halo = useHalo(color);
  const pts = useMemo(() => {
    const rr = rng(seed);
    return Array.from({ length: n }, () => ({ p: [(rr() - 0.5) * r * 2, (rr() - 0.5) * r * 2, rr() * r * 0.5] as [number, number, number], ph: rr() * 10 }));
  }, [n, r, seed]);
  halo.opacity = k;
  return (
    <group>
      {pts.map((p, i) => (
        <sprite key={i} material={halo} position={p.p} scale={0.05 * Math.max(0, Math.sin(f * 0.35 + p.ph))} renderOrder={21} />
      ))}
    </group>
  );
};

const Scribble: React.FC<{ f: number; k: number }> = ({ f, k }) => {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#5a6070", roughness: 0.5, emissive: "#202430", emissiveIntensity: 0.4 }), []);
  return (
    <mesh material={mat} rotation={[f * 0.05, f * 0.08, 0]} scale={0.07 * k}>
      <torusKnotGeometry args={[0.8, 0.06, 120, 8, 3, 5]} />
    </mesh>
  );
};

const Blob: React.FC<{ color: string; k: number; s?: [number, number, number]; emissive?: number; pulse?: number }> = ({ color, k, s = [0.05, 0.04, 0.02], emissive = 0.2, pulse = 0 }) => {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color, roughness: 0.5, emissive: color, emissiveIntensity: emissive, transparent: true, opacity: 0.9 }), [color, emissive]);
  const p = 1 + pulse;
  return (
    <mesh material={mat} scale={[s[0] * k * p, s[1] * k * p, s[2] * k * p]}>
      <sphereGeometry args={[1, 16, 12]} />
    </mesh>
  );
};

/** Un síntoma ya ubicado: elige su efecto. */
const FX: React.FC<{ f: number; s: Symptom; d: Dims }> = ({ f, s, d }) => {
  const k = s.intensity ?? 1;
  const seed = s.seed ?? 1;
  switch (s.kind) {
    case "dolor":
      return <Pain f={f} type={s.type ?? "pulsatil"} k={k} color={s.color} seed={seed} />;
    case "fiebre":
      return <Fever f={f} k={k} />;
    case "escalofrio":
      return <Orbit f={f} k={k} kind="flake" color="#9fd0ff" n={5} r={0.17} speed={0.05} />;
    case "nausea":
      return (
        <group rotation={[0, f * 0.08, 0]}>
          {[0, 1, 2].map((i) => (
            <mesh key={i} position={[0, i * 0.035, 0]} rotation={[Math.PI / 2 + 0.25 * Math.sin(f * 0.1 + i), 0, i * 1.3]} scale={k}>
              <torusGeometry args={[0.07 - i * 0.016, 0.008, 8, 32, Math.PI * 1.5]} />
              <meshStandardMaterial color="#7be08a" emissive="#2f8a3c" emissiveIntensity={0.6} />
            </mesh>
          ))}
        </group>
      );
    case "mareo":
      return <Orbit f={f} k={k} kind="star" color="#ffd84a" />;
    case "cansancio":
      return <Floaters f={f} k={k} kind="z" color="#cfd8ff" />;
    case "falta_aire":
      return <AirLines f={f} k={k} />;
    case "palpitaciones": {
      const b = beat(f, 130);
      return (
        <group>
          <mesh scale={(0.035 + 0.015 * b) * k} position={[0, 0, 0.03]} geometry={shape("heart")}>
            <meshStandardMaterial color="#ff3a4a" emissive="#ff1a2a" emissiveIntensity={0.5 + b} />
          </mesh>
        </group>
      );
    }
    case "tos":
      return <Droplets f={f} k={k} period={32} />;
    case "estornudo":
      return <Droplets f={f} k={k} burst start={s.start ?? 0} spread={0.9} n={60} />;
    case "comezon":
      return (
        <group>
          <Blob color="#e0505a" k={k} s={[0.035, 0.025, 0.01]} />
          <Sparkles f={f} k={k} color="#ff8a8a" n={6} r={0.05} seed={seed} />
        </group>
      );
    case "sarpullido":
      return <Rash d={d} k={k} seed={seed} />;
    case "hinchazon":
      return <Blob color="#e06a5a" k={k} s={[0.085, 0.07, 0.06]} emissive={0.25} pulse={0.06 * Math.sin(f * 0.12)} />;
    case "moreton":
      return <Blob color="#5a3a8a" k={k} s={[0.065, 0.05, 0.012]} emissive={0.1} />;
    case "sangrado":
      return <Floaters f={-f} k={k * 1.6} kind="drop" color="#c8102e" n={3} period={40} />;
    case "entumecimiento":
      return <Sparkles f={f} k={k} color="#aee4ff" seed={seed} />;
    case "zumbido":
      return <Arcs f={f} k={k} color="#ffe08a" dir={s.at === "oido_izq" ? 1 : -1} />;
    case "ansiedad":
      return (
        <group>
          <Scribble f={f} k={k} />
          <Sparkles f={f} k={k * 0.6} color="#ff7a7a" n={6} r={0.1} seed={seed} />
        </group>
      );
    case "deshidratacion":
      return (
        <mesh scale={0.05 * k} position={[0, 0.03, 0]} geometry={shape("drop")}>
          <meshStandardMaterial color="#7fb8ff" transparent opacity={0.45} emissive="#1a3a6a" emissiveIntensity={0.4} />
        </mesh>
      );
  }
};

/** Dónde va cada síntoma por defecto si no se indica `at`. */
const DEFAULT_AT: Partial<Record<SymptomKind, Anchor>> = {
  fiebre: "cabeza", escalofrio: "cabeza", nausea: "cabeza", mareo: "cabeza", cansancio: "cabeza", ansiedad: "cabeza", deshidratacion: "cabeza",
  falta_aire: "boca", tos: "boca", estornudo: "nariz", palpitaciones: "pecho_izq", zumbido: "oido_der", sarpullido: "ombligo",
};

/** Capa de síntomas de un hueso: Human la pone dentro de cada parte del cuerpo para que siga la pose. */
export const SymptomLayer: React.FC<{ f: number; symptoms: Symptom[]; bone: Bone; d: Dims }> = ({ f, symptoms, bone, d }) => {
  if (!symptoms.length) return null;
  const out: React.ReactNode[] = [];
  symptoms.forEach((s, i) => {
    if (s.kind === "dolor" && s.type === "irradiado" && s.path) {
      // pulso que recorre el trayecto (todos los tramos comparten el mismo progreso global)
      const segs = pathOf(s.path, d);
      const prog = s.progress ?? ((f / 50) % 1.25);
      segs.forEach((seg, j) => {
        if (seg.bone !== bone) return;
        const local = prog * segs.length - j;
        out.push(<Trail key={`${i}-${j}`} f={f} a={seg.a} b={seg.b} t={local} k={s.intensity ?? 1} color={s.color} />);
      });
      return;
    }
    if (s.kind === "sarpullido") {
      if (bone === "torso") out.push(<FX key={i} f={f} s={s} d={d} />);
      return;
    }
    const at = s.at ?? DEFAULT_AT[s.kind] ?? "pecho_centro";
    const an = anchorOf(at, d);
    if (an.bone !== bone) return;
    out.push(
      <group key={i} position={an.p}>
        <FX f={f} s={s} d={d} />
      </group>,
    );
  });
  return <>{out}</>;
};

/** Tramo de dolor irradiado: estela de puntos encendidos hasta `t` (0..1 dentro del tramo). */
const Trail: React.FC<{ f: number; a: [number, number, number]; b: [number, number, number]; t: number; k: number; color?: string }> = ({ f, a, b, t, k, color = "#ff3a2a" }) => {
  const halo = useHalo(color);
  if (t <= 0) return null;
  const tt = Math.min(1, t);
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const n = 10;
  halo.opacity = 0.85 * k * (t > 1.6 ? Math.max(0, 1 - (t - 1.6) * 2) : 1);
  return (
    <group>
      {Array.from({ length: n }, (_, i) => {
        const u = (i / (n - 1)) * tt;
        const head = i === n - 1 && t < 1;
        return <sprite key={i} material={halo} position={A.clone().lerp(B, u)} scale={(head ? 0.12 : 0.05) * k * (0.85 + 0.15 * Math.sin(f * 0.4 + i))} renderOrder={20} />;
      })}
    </group>
  );
};
