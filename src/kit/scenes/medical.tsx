import React, { useMemo } from "react";
import * as THREE from "three";
import { clamp01, smootherstep } from "../../engine/timing";
import { M } from "../mats";
import { latheProfile, roundedBox } from "../geometry";
import { softDot } from "../materials";
import { GroundShadow } from "../common";
import { Pill } from "../Cell";
import { useCanvasTexture, canvasFont, drawECG } from "./canvas";
import { Screen } from "./furniture";

/** Objetos médicos e higiene (escala real). Apoyados en y = 0 salvo que se indique. */
type G = { position?: [number, number, number]; rotation?: [number, number, number]; scale?: number };
const B: React.FC<{ s: [number, number, number]; p?: [number, number, number]; r?: number; mat: THREE.Material; rot?: [number, number, number] }> = ({ s, p = [0, 0, 0], r = 0.01, mat, rot }) => (
  <mesh geometry={roundedBox(s[0], s[1], s[2], r)} material={mat} position={p} rotation={rot} />
);
const Label: React.FC<{ text: string; w: number; h: number; p: [number, number, number]; bg?: string; fg?: string; rot?: [number, number, number]; px?: number }> = ({ text, w, h, p, bg = "#ffffff", fg = "#22252e", rot, px = 256 }) => {
  const tex = useCanvasTexture(px, Math.round((px * h) / w), (c, W, H) => {
    c.fillStyle = bg; c.fillRect(0, 0, W, H);
    c.fillStyle = fg; c.font = canvasFont(Math.round(H * 0.55)); c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(text, W / 2, H / 2 + 2);
  });
  return <mesh position={p} rotation={rot}><planeGeometry args={[w, h]} /><meshBasicMaterial map={tex} /></mesh>;
};
const Puff: React.FC<{ f: number; k: number; color?: string; dir?: [number, number, number] }> = ({ f, k, color = "#e8f4ff", dir = [0, 0, 1] }) => {
  const mat = useMemo(() => new THREE.SpriteMaterial({ map: softDot(), color, transparent: true, depthWrite: false }), [color]);
  mat.opacity = 0.6 * k;
  return (
    <group>
      {Array.from({ length: 8 }, (_, i) => {
        const c = ((f / 20 + i / 8) % 1) * k;
        return <sprite key={i} material={mat} position={[dir[0] * c * 0.2 + Math.sin(i) * 0.02, dir[1] * c * 0.2 + Math.cos(i * 1.7) * 0.02, dir[2] * c * 0.2]} scale={0.03 + 0.08 * c} />;
      })}
    </group>
  );
};

/** Estetoscopio suelto (sobre una mesa). */
export const Stethoscope: React.FC<G> = (g) => {
  const geo = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.08, 0.005, -0.06], [-0.1, 0.005, 0.05], [0, 0.005, 0.12], [0.1, 0.005, 0.05], [0.08, 0.005, -0.06], [0.0, 0.005, -0.02], [0.02, 0.005, 0.2]].map((p) => new THREE.Vector3(...(p as [number, number, number])))), 64, 0.006, 8, false), []);
  return (
    <group {...g}>
      <mesh geometry={geo} material={M.plastic("#2b2f3a")} />
      <mesh material={M.metal()} position={[0.02, 0.008, 0.21]}><cylinderGeometry args={[0.022, 0.022, 0.012, 24]} /></mesh>
    </group>
  );
};

/** Termómetro digital con número (temperatura sube con `temp`). */
export const Thermometer: React.FC<G & { temp?: number }> = ({ temp = 39.2, ...g }) => (
  <group {...g}>
    <B s={[0.03, 0.13, 0.015]} p={[0, 0.065, 0]} mat={M.plastic("#f4f6fa")} r={0.007} />
    <mesh material={M.metal()} position={[0, -0.01, 0]}><cylinderGeometry args={[0.003, 0.004, 0.03, 10]} /></mesh>
    <Label text={`${temp.toFixed(1)}°`} w={0.024} h={0.014} p={[0, 0.095, 0.0078]} bg="#bfe8c8" fg={temp >= 38 ? "#c8102e" : "#22252e"} />
  </group>
);

/** Baumanómetro digital + brazalete; `sys`/`dia` números, `inflate` 0..1. */
export const BloodPressure: React.FC<G & { sys?: number; dia?: number; inflate?: number }> = ({ sys = 120, dia = 80, inflate = 0, ...g }) => (
  <group {...g}>
    <B s={[0.12, 0.05, 0.1]} p={[0, 0.025, 0]} mat={M.plastic("#f4f6fa")} r={0.012} />
    <Label text={`${Math.round(sys)}/${Math.round(dia)}`} w={0.08} h={0.035} p={[0, 0.051, 0.0]} rot={[-Math.PI / 2, 0, 0]} bg="#bfe8c8" fg={sys >= 140 ? "#c8102e" : "#22252e"} />
    <mesh material={M.fabric("#2b3a6a")} position={[-0.16, 0.04, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 1 + 0.25 * inflate]}><cylinderGeometry args={[0.045 + 0.01 * inflate, 0.045 + 0.01 * inflate, 0.12, 24, 1, true]} /></mesh>
    <mesh material={M.plastic("#3a3f4b")} position={[-0.08, 0.03, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.004, 0.004, 0.08, 8]} /></mesh>
  </group>
);

/** Glucómetro con tira; `value` mg/dL (rojo si ≥ 180). */
export const Glucometer: React.FC<G & { value?: number }> = ({ value = 110, ...g }) => (
  <group {...g}>
    <B s={[0.055, 0.09, 0.018]} p={[0, 0.045, 0]} mat={M.plastic("#3a63c9")} r={0.01} />
    <Label text={`${Math.round(value)}`} w={0.04} h={0.028} p={[0, 0.06, 0.0095]} bg="#d8f0dc" fg={value >= 180 || value < 70 ? "#c8102e" : "#22252e"} />
    <B s={[0.012, 0.035, 0.002]} p={[0, -0.012, 0]} mat={M.plastic("#f2f2f2")} r={0.001} />
  </group>
);

export const InsulinPen: React.FC<G & { press?: number }> = ({ press = 0, ...g }) => (
  <group {...g}>
    <mesh material={M.plastic("#e8ecf3")} position={[0, 0.07, 0]}><cylinderGeometry args={[0.008, 0.008, 0.12, 16]} /></mesh>
    <mesh material={M.plastic("#e2b33c")} position={[0, 0.14 - 0.01 * press, 0]}><cylinderGeometry args={[0.009, 0.009, 0.025, 16]} /></mesh>
    <mesh material={M.glass("#ffe6a0", 0.5)} position={[0, 0.03, 0]}><cylinderGeometry args={[0.0075, 0.0075, 0.04, 16]} /></mesh>
    <mesh material={M.metal()} position={[0, 0.003, 0]}><cylinderGeometry args={[0.0008, 0.0008, 0.012, 6]} /></mesh>
  </group>
);

/** Jeringa: `push` 0..1 baja el émbolo (el líquido se vacía). */
export const Syringe: React.FC<G & { push?: number; color?: string }> = ({ push = 0, color = "#7fd0ff", ...g }) => {
  const p = smootherstep(push);
  return (
    <group {...g}>
      <mesh material={M.glass("#eef6ff", 0.35)} position={[0, 0.06, 0]}><cylinderGeometry args={[0.009, 0.009, 0.09, 20, 1, true]} /></mesh>
      <mesh material={M.liquid(color, 0.7)} position={[0, 0.02 + 0.035 * (1 - p), 0]}><cylinderGeometry args={[0.0085, 0.0085, 0.07 * (1 - p) + 0.001, 16]} /></mesh>
      <mesh material={M.plastic("#3a3f4b")} position={[0, 0.056 + 0.07 * (1 - p) - 0.035, 0]}><cylinderGeometry args={[0.0085, 0.0085, 0.006, 16]} /></mesh>
      <mesh material={M.plastic("#f4f6fa")} position={[0, 0.1 + 0.07 * (1 - p) - 0.035, 0]}><cylinderGeometry args={[0.002, 0.002, 0.08, 8]} /></mesh>
      <mesh material={M.plastic("#f4f6fa")} position={[0, 0.14 + 0.07 * (1 - p) - 0.035, 0]}><cylinderGeometry args={[0.012, 0.012, 0.003, 16]} /></mesh>
      <mesh material={M.plastic("#f4f6fa")} position={[0, 0.105, 0]}><boxGeometry args={[0.035, 0.003, 0.008]} /></mesh>
      <mesh material={M.metal()} position={[0, 0.0, 0]}><cylinderGeometry args={[0.0006, 0.0008, 0.035, 6]} /></mesh>
    </group>
  );
};

export const Vial: React.FC<G & { color?: string; label?: string }> = ({ color = "#bfe4ff", label = "VACUNA", ...g }) => (
  <group {...g}>
    <mesh geometry={latheProfile([[0.0001, 0], [0.012, 0], [0.012, 0.035], [0.007, 0.042], [0.0001, 0.042]], 20, 12)} material={M.glass(color, 0.45)} />
    <mesh material={M.plastic("#c8102e")} position={[0, 0.047, 0]}><cylinderGeometry args={[0.009, 0.009, 0.01, 16]} /></mesh>
    <Label text={label} w={0.02} h={0.012} p={[0, 0.018, 0.0122]} px={128} />
  </group>
);

/** Suero con goteo; `f` anima las gotas. Mide ~1.9 m con el poste. */
export const IVStand: React.FC<G & { f?: number; color?: string; level?: number }> = ({ f = 0, color = "#dff2ff", level = 0.8, ...g }) => (
  <group {...g}>
    <GroundShadow r={0.25} />
    {[0, 1, 2, 3].map((i) => <mesh key={i} material={M.metal()} position={[Math.cos((i * Math.PI) / 2) * 0.13, 0.03, Math.sin((i * Math.PI) / 2) * 0.13]} rotation={[0, (-i * Math.PI) / 2, Math.PI / 2]}><cylinderGeometry args={[0.008, 0.008, 0.26, 8]} /></mesh>)}
    <mesh material={M.metal()} position={[0, 0.95, 0]}><cylinderGeometry args={[0.01, 0.01, 1.9, 10]} /></mesh>
    <mesh material={M.metal()} position={[0, 1.88, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.006, 0.006, 0.3, 8]} /></mesh>
    <group position={[0.12, 1.68, 0]}>
      <mesh material={M.glass("#f4faff", 0.4)} scale={[0.06, 0.12, 0.025]}><sphereGeometry args={[1, 20, 14]} /></mesh>
      <mesh material={M.liquid(color, 0.55)} position={[0, -0.12 * (1 - level), 0]} scale={[0.055, 0.11 * level, 0.022]}><sphereGeometry args={[1, 18, 12]} /></mesh>
      <mesh material={M.glass("#f4faff", 0.5)} position={[0, -0.16, 0]}><cylinderGeometry args={[0.008, 0.008, 0.05, 10]} /></mesh>
      <mesh material={M.liquid(color, 0.9)} position={[0, -0.155 - ((f % 20) / 20) * 0.03, 0]} scale={0.004}><sphereGeometry args={[1, 8, 6]} /></mesh>
      <mesh material={M.plastic("#e8ecf3")} position={[-0.05, -0.55, 0.05]} rotation={[0.1, 0, 0.12]}><cylinderGeometry args={[0.003, 0.003, 0.75, 6]} /></mesh>
    </group>
  </group>
);

/** Inhalador; `puff` 0..1 suelta la nube. */
export const Inhaler: React.FC<G & { f?: number; puff?: number }> = ({ f = 0, puff = 0, ...g }) => (
  <group {...g}>
    <B s={[0.03, 0.08, 0.025]} p={[0, 0.06, 0]} mat={M.plastic("#3a63c9")} r={0.01} />
    <B s={[0.03, 0.025, 0.04]} p={[0, 0.012, 0.012]} mat={M.plastic("#3a63c9")} r={0.008} />
    <mesh material={M.metal()} position={[0, 0.11, 0]}><cylinderGeometry args={[0.011, 0.011, 0.04, 16]} /></mesh>
    {puff > 0 ? <group position={[0, 0.012, 0.035]}><Puff f={f} k={puff} /></group> : null}
  </group>
);

/** Oxímetro de dedo con SpO2. */
export const PulseOximeter: React.FC<G & { spo2?: number; f?: number }> = ({ spo2 = 97, f = 0, ...g }) => (
  <group {...g}>
    <B s={[0.04, 0.03, 0.06]} p={[0, 0.015, 0]} mat={M.plastic("#e8ecf3")} r={0.012} />
    <Label text={`${Math.round(spo2)}%`} w={0.03} h={0.016} p={[0, 0.0305, 0.005]} rot={[-Math.PI / 2, 0, 0]} bg="#0a0f1a" fg={spo2 < 92 ? "#ff4a4a" : "#3dff7a"} />
    <mesh material={M.glow("#ff3a3a")} position={[0.012, 0.031, -0.018]} scale={0.002 + 0.0015 * Math.max(0, Math.sin(f * 0.25))}><sphereGeometry args={[1, 8, 6]} /></mesh>
  </group>
);

export const MaskObj: React.FC<G> = (g) => (
  <group {...g}>
    <mesh material={M.fabric("#8fc6ea")} scale={[0.09, 0.05, 0.03]} position={[0, 0.03, 0]}><sphereGeometry args={[1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
    {[-1, 1].map((s) => <mesh key={s} material={M.fabric("#f2f2f2")} position={[s * 0.09, 0.01, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.025, 0.002, 6, 16]} /></mesh>)}
  </group>
);

export const Bandaid: React.FC<G> = (g) => (
  <group {...g}>
    <B s={[0.07, 0.003, 0.02]} p={[0, 0.002, 0]} mat={M.plastic("#e8b88a")} r={0.0015} />
    <B s={[0.022, 0.004, 0.016]} p={[0, 0.003, 0]} mat={M.plastic("#f4e6d6")} r={0.0015} />
  </group>
);

export const BandageRoll: React.FC<G> = (g) => (
  <group {...g}>
    <mesh material={M.fabric("#f4f2ea")} position={[0, 0.03, 0]}><cylinderGeometry args={[0.03, 0.03, 0.06, 24]} /></mesh>
    <B s={[0.05, 0.06, 0.002]} p={[0.04, 0.03, 0.02]} mat={M.fabric("#f4f2ea")} rot={[0, 0.5, 0]} />
  </group>
);

/** Frasco de pastillas: `open` 0..1 quita la tapa y salen pastillas. */
export const PillBottle: React.FC<G & { open?: number; label?: string; color?: string }> = ({ open = 0, label = "Rx", color = "#e8902a", ...g }) => {
  const o = smootherstep(clamp01(open * 2));
  const out = smootherstep(clamp01(open * 2 - 1));
  return (
    <group {...g}>
      <mesh geometry={latheProfile([[0.0001, 0], [0.025, 0], [0.026, 0.08], [0.02, 0.085], [0.0001, 0.085]], 24, 12)} material={M.glass(color, 0.75)} />
      <mesh material={M.plastic("#f4f6fa")} position={[0.03 * o, 0.095 + 0.03 * o, 0]} rotation={[0, 0, -o * 1.2]}><cylinderGeometry args={[0.027, 0.027, 0.02, 24]} /></mesh>
      <Label text={label} w={0.03} h={0.025} p={[0, 0.04, 0.0262]} px={128} />
      {out > 0 ? [0, 1, 2].map((i) => <group key={i} position={[0.04 + i * 0.022 * out, 0.006, 0.02 + (i % 2) * 0.015]} rotation={[0.2, i, 0]}><Pill scale={0.012} /></group>) : null}
    </group>
  );
};

export const Blister: React.FC<G & { taken?: number }> = ({ taken = 0, ...g }) => (
  <group {...g}>
    <B s={[0.1, 0.003, 0.05]} p={[0, 0.0015, 0]} mat={M.metal("#d9dde4")} r={0.002} />
    {Array.from({ length: 10 }, (_, i) => (i < 10 - Math.round(taken) ? <mesh key={i} material={M.glass("#ffffff", 0.6)} position={[-0.04 + (i % 5) * 0.02, 0.005, i < 5 ? -0.012 : 0.012]} scale={[0.007, 0.004, 0.007]}><sphereGeometry args={[1, 12, 8]} /></mesh> : null))}
  </group>
);

export const Syrup: React.FC<G & { color?: string }> = ({ color = "#7a1a30", ...g }) => (
  <group {...g}>
    <mesh geometry={latheProfile([[0.0001, 0], [0.03, 0], [0.031, 0.09], [0.012, 0.11], [0.011, 0.12], [0.0001, 0.12]], 24, 16)} material={M.glass(color, 0.8)} />
    <mesh material={M.plastic("#f4f6fa")} position={[0, 0.13, 0]}><cylinderGeometry args={[0.014, 0.014, 0.025, 16]} /></mesh>
    <Label text="JARABE" w={0.04} h={0.025} p={[0, 0.05, 0.0312]} px={128} />
    <group position={[0.07, 0.005, 0.02]} rotation={[0, 0.6, 0]}>
      <mesh material={M.metal()} scale={[0.012, 0.004, 0.017]}><sphereGeometry args={[1, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} /></mesh>
      <B s={[0.006, 0.003, 0.06]} p={[0, 0.003, 0.045]} mat={M.metal()} r={0.0015} />
    </group>
  </group>
);

export const Drops: React.FC<G> = (g) => (
  <group {...g}>
    <mesh geometry={latheProfile([[0.0001, 0], [0.012, 0], [0.013, 0.04], [0.004, 0.06], [0.0001, 0.065]], 20, 16)} material={M.plastic("#f4f6fa")} />
  </group>
);

export const Ointment: React.FC<G> = (g) => (
  <group {...g}>
    <mesh material={M.plastic("#f4f6fa")} rotation={[0, 0, Math.PI / 2]} position={[0, 0.015, 0]} scale={[1, 1, 0.6]}><cylinderGeometry args={[0.015, 0.018, 0.1, 16]} /></mesh>
    <mesh material={M.plastic("#3a9a6a")} rotation={[0, 0, Math.PI / 2]} position={[0.06, 0.015, 0]}><cylinderGeometry args={[0.008, 0.008, 0.02, 12]} /></mesh>
  </group>
);

export const Wheelchair: React.FC<G> = (g) => (
  <group {...g}>
    <GroundShadow r={0.45} />
    {[-1, 1].map((s) => (
      <group key={s}>
        <mesh material={M.plastic("#22252e")} position={[s * 0.3, 0.3, -0.05]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.28, 0.02, 10, 40]} /></mesh>
        <mesh material={M.metal()} position={[s * 0.32, 0.3, -0.05]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.24, 0.006, 6, 40]} /></mesh>
        <mesh material={M.plastic("#22252e")} position={[s * 0.22, 0.07, 0.35]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.06, 0.015, 8, 20]} /></mesh>
      </group>
    ))}
    <B s={[0.5, 0.05, 0.45]} p={[0, 0.48, 0.05]} mat={M.fabric("#2b3a6a")} r={0.02} />
    <B s={[0.5, 0.45, 0.04]} p={[0, 0.78, -0.18]} mat={M.fabric("#2b3a6a")} r={0.02} rot={[-0.1, 0, 0]} />
    {[-1, 1].map((s) => <mesh key={s} material={M.metal()} position={[s * 0.26, 0.65, 0.02]}><boxGeometry args={[0.02, 0.02, 0.45]} /></mesh>)}
  </group>
);

export const Crutch: React.FC<G> = (g) => (
  <group {...g}>
    {[-1, 1].map((s) => <mesh key={s} material={M.metal()} position={[s * 0.03, 0.65, 0]} rotation={[0, 0, s * 0.03]}><cylinderGeometry args={[0.008, 0.008, 1.2, 8]} /></mesh>)}
    <B s={[0.12, 0.03, 0.04]} p={[0, 1.27, 0]} mat={M.plastic("#3a3f4b")} r={0.012} />
    <B s={[0.08, 0.02, 0.03]} p={[0, 0.85, 0]} mat={M.plastic("#3a3f4b")} r={0.008} />
  </group>
);

/** Camilla (gurney) con ruedas. */
export const Stretcher: React.FC<G> = (g) => (
  <group {...g}>
    <GroundShadow r={1.0} squash={0.45} />
    <B s={[0.7, 0.12, 1.9]} p={[0, 0.8, 0]} mat={M.fabric("#e8ecf3")} r={0.05} />
    <B s={[0.74, 0.04, 1.94]} p={[0, 0.72, 0]} mat={M.metal()} r={0.01} />
    {[-0.3, 0.3].map((x) => [-0.8, 0.8].map((z) => (
      <group key={`${x}${z}`} position={[x, 0, z]}>
        <mesh material={M.metal()} position={[0, 0.38, 0]}><cylinderGeometry args={[0.015, 0.015, 0.7, 8]} /></mesh>
        <mesh material={M.plastic("#22252e")} position={[0, 0.05, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.05, 0.05, 0.03, 16]} /></mesh>
      </group>
    )))}
    <B s={[0.5, 0.08, 0.3]} p={[0, 0.9, -0.75]} mat={M.fabric("#ffffff")} r={0.04} />
  </group>
);

/** Monitor de signos vitales: ECG en vivo + FC, SpO2, PA. ecg: normal | taqui | fibrilacion | infarto | plano. */
export const VitalsMonitor: React.FC<G & { f?: number; hr?: number; spo2?: number; bp?: string; ecg?: "normal" | "taqui" | "fibrilacion" | "infarto" | "plano"; alarm?: boolean; stand?: boolean }> = ({ f = 0, hr = 78, spo2 = 98, bp = "120/80", ecg = "normal", alarm = false, stand = true, ...g }) => (
  <group {...g}>
    {stand ? <mesh material={M.metal()} position={[0, 0.65, -0.03]}><cylinderGeometry args={[0.015, 0.015, 1.3, 8]} /></mesh> : null}
    <Screen
      w={0.5}
      h={0.36}
      position={[0, stand ? 1.45 : 0.2, 0]}
      px={640}
      frame="#3a3f4b"
      draw={(c, w, h) => {
        c.fillStyle = alarm && Math.floor(f / 10) % 2 ? "#3a0a10" : "#05080f";
        c.fillRect(0, 0, w, h);
        drawECG(c, 0, 0, w * 0.68, h * 0.5, f, ecg, "#3dff7a");
        c.fillStyle = "#3dff7a"; c.font = canvasFont(h * 0.2, 900); c.textAlign = "right"; c.fillText(String(Math.round(hr)), w * 0.97, h * 0.27);
        c.font = canvasFont(h * 0.07, 700); c.fillText("FC", w * 0.97, h * 0.07 + 6);
        c.fillStyle = "#5ad8ff"; c.font = canvasFont(h * 0.16, 900); c.fillText(`${Math.round(spo2)}%`, w * 0.97, h * 0.6);
        c.font = canvasFont(h * 0.07, 700); c.fillText("SpO2", w * 0.97, h * 0.42);
        c.fillStyle = "#ffd84a"; c.font = canvasFont(h * 0.13, 900); c.textAlign = "left"; c.fillText(bp, w * 0.04, h * 0.88);
        c.font = canvasFont(h * 0.07, 700); c.fillText("PA", w * 0.04, h * 0.7);
      }}
    />
  </group>
);

/** Ultrasonido: carrito con pantalla (imagen en abanico) y transductor. */
export const Ultrasound: React.FC<G & { f?: number }> = ({ f = 0, ...g }) => (
  <group {...g}>
    <GroundShadow r={0.35} />
    <B s={[0.5, 0.8, 0.45]} p={[0, 0.4, 0]} mat={M.plastic("#e8ecf3")} r={0.04} />
    <B s={[0.55, 0.05, 0.4]} p={[0, 0.83, 0.05]} mat={M.plastic("#d8dde6")} r={0.02} />
    <Screen
      w={0.45}
      h={0.32}
      position={[0, 1.2, -0.05]}
      draw={(c, w, h) => {
        c.fillStyle = "#000"; c.fillRect(0, 0, w, h);
        c.save(); c.beginPath(); c.moveTo(w / 2, h * 0.08); c.arc(w / 2, h * 0.08, h * 0.85, Math.PI * 0.28, Math.PI * 0.72); c.closePath(); c.clip();
        for (let i = 0; i < 900; i++) { const x = (i * 97 + f * 3) % w, y = (i * 61) % h; c.fillStyle = `rgba(255,255,255,${0.15 + ((i * 13) % 7) / 14})`; c.fillRect(x, y, 2, 2); }
        c.fillStyle = "rgba(0,0,0,0.85)"; c.beginPath(); c.ellipse(w / 2, h * 0.55, w * 0.12, h * 0.1, 0, 0, Math.PI * 2); c.fill();
        c.restore();
      }}
    />
    <B s={[0.03, 0.08, 0.05]} p={[0.2, 0.9, 0.15]} mat={M.plastic("#3a3f4b")} r={0.012} rot={[0, 0, 0.4]} />
  </group>
);

/** Placa de rayos X en negatoscopio: silueta de tórax (o `kind` "rodilla"). */
export const XRayFilm: React.FC<G & { kind?: "torax" | "rodilla"; glow?: number }> = ({ kind = "torax", glow = 1, ...g }) => {
  const tex = useCanvasTexture(300, 360, (c, w, h) => {
    c.fillStyle = "#0a0f18"; c.fillRect(0, 0, w, h);
    c.strokeStyle = "rgba(230,240,255,0.85)"; c.fillStyle = "rgba(230,240,255,0.55)"; c.lineWidth = 8;
    if (kind === "torax") {
      c.fillRect(w / 2 - 8, 20, 16, h - 40);
      for (let i = 0; i < 9; i++) { const y = 70 + i * 26; c.beginPath(); c.ellipse(w / 2, y, w * 0.38 - Math.abs(i - 4) * 4, 20, 0, Math.PI * 1.05, Math.PI * 1.95); c.stroke(); }
      c.fillStyle = "rgba(230,240,255,0.18)"; c.beginPath(); c.ellipse(w * 0.33, h * 0.5, w * 0.16, h * 0.3, 0, 0, Math.PI * 2); c.fill(); c.beginPath(); c.ellipse(w * 0.67, h * 0.5, w * 0.16, h * 0.3, 0, 0, Math.PI * 2); c.fill();
    } else {
      c.fillRect(w * 0.4, 0, w * 0.2, h * 0.45); c.fillRect(w * 0.41, h * 0.52, w * 0.18, h * 0.48);
      c.beginPath(); c.ellipse(w / 2, h * 0.42, w * 0.08, h * 0.06, 0, 0, Math.PI * 2); c.fill();
    }
  });
  return (
    <group {...g}>
      <B s={[0.5, 0.6, 0.05]} mat={M.plastic("#d8dde6")} r={0.015} />
      <mesh position={[0, 0, 0.026]}><planeGeometry args={[0.42, 0.5]} /><meshBasicMaterial map={tex} toneMapped={false} color={new THREE.Color(0.6 + 0.4 * glow, 0.6 + 0.4 * glow, 0.6 + 0.4 * glow)} /></mesh>
    </group>
  );
};

export const FirstAidKit: React.FC<G> = (g) => (
  <group {...g}>
    <B s={[0.3, 0.2, 0.12]} p={[0, 0.1, 0]} mat={M.plastic("#e8ecf3")} r={0.03} />
    <B s={[0.1, 0.03, 0.01]} p={[0, 0.1, 0.062]} mat={M.plastic("#c8102e")} r={0.004} />
    <B s={[0.03, 0.1, 0.01]} p={[0, 0.1, 0.062]} mat={M.plastic("#c8102e")} r={0.004} />
    <B s={[0.1, 0.02, 0.02]} p={[0, 0.215, 0]} mat={M.plastic("#3a3f4b")} r={0.008} />
  </group>
);

/** Ambulancia (exterior) con luces que giran. */
export const Ambulance: React.FC<G & { f?: number; lights?: number }> = ({ f = 0, lights = 1, ...g }) => {
  const on = Math.floor(f / 6) % 2;
  return (
    <group {...g}>
      <GroundShadow r={2.2} squash={0.45} />
      <B s={[1.9, 1.7, 3.0]} p={[0, 1.15, -0.4]} mat={M.plastic("#f4f6fa")} r={0.12} />
      <B s={[1.9, 1.2, 1.3]} p={[0, 0.9, 1.6]} mat={M.plastic("#f4f6fa")} r={0.12} />
      <B s={[1.7, 0.55, 0.05]} p={[0, 1.15, 2.24]} mat={M.glass("#8ab8e0", 0.7)} r={0.02} rot={[-0.25, 0, 0]} />
      <B s={[1.92, 0.22, 4.3]} p={[0, 0.75, 0.25]} mat={M.plastic("#c8102e")} r={0.02} />
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.96, 1.4, -0.4]} rotation={[0, (s * Math.PI) / 2, 0]}>
          <B s={[0.5, 0.15, 0.02]} mat={M.plastic("#c8102e")} r={0.005} />
          <B s={[0.15, 0.5, 0.02]} mat={M.plastic("#c8102e")} r={0.005} />
        </group>
      ))}
      {[-1, 1].map((sx) => [-1.2, 1.4].map((z) => (
        <mesh key={`${sx}${z}`} material={M.plastic("#22252e")} position={[sx * 0.9, 0.35, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.35, 0.35, 0.25, 24]} /></mesh>
      )))}
      {[-0.5, 0.5].map((x, i) => (
        <group key={x} position={[x, 2.05, 0.9]}>
          <mesh material={M.glow((i === on) && lights ? "#ff2a2a" : (i !== on) && lights ? "#2a6aff" : "#555")} scale={[0.25, 0.1, 0.18]}><sphereGeometry args={[1, 16, 10]} /></mesh>
        </group>
      ))}
    </group>
  );
};

// ───────── higiene y prevención ─────────
/** Jabón con burbujas que suben (`bubbles` 0..1). */
export const Soap: React.FC<G & { f?: number; bubbles?: number }> = ({ f = 0, bubbles = 1, ...g }) => (
  <group {...g}>
    <mesh geometry={roundedBox(0.09, 0.035, 0.06, 0.015)} material={M.plastic("#ffb8d8")} position={[0, 0.0175, 0]} />
    {bubbles > 0 ? Array.from({ length: 6 }, (_, i) => { const c = ((f / 70 + i / 6) % 1); return <mesh key={i} material={M.glass("#e8f4ff", 0.35)} position={[Math.sin(i * 2.1) * 0.04, 0.04 + c * 0.2, Math.cos(i) * 0.02]} scale={(0.008 + 0.01 * ((i * 3) % 4) / 4) * bubbles * (1 - c * 0.3)}><sphereGeometry args={[1, 12, 10]} /></mesh>; }) : null}
  </group>
);

export const Sanitizer: React.FC<G> = (g) => (
  <group {...g}>
    <mesh geometry={latheProfile([[0.0001, 0], [0.03, 0], [0.031, 0.1], [0.01, 0.11], [0.0001, 0.11]], 24, 12)} material={M.glass("#bfe8ff", 0.6)} />
    <mesh material={M.plastic("#f4f6fa")} position={[0, 0.12, 0]}><cylinderGeometry args={[0.009, 0.009, 0.03, 12]} /></mesh>
    <B s={[0.05, 0.01, 0.015]} p={[0.015, 0.14, 0]} mat={M.plastic("#f4f6fa")} r={0.004} />
    <Label text="GEL" w={0.035} h={0.02} p={[0, 0.05, 0.0312]} px={128} />
  </group>
);

export const Toothbrush: React.FC<G & { color?: string }> = ({ color = "#3a9a6a", ...g }) => (
  <group {...g}>
    <B s={[0.012, 0.004, 0.17]} p={[0, 0.006, 0]} mat={M.plastic(color)} r={0.002} />
    {Array.from({ length: 8 }, (_, i) => <mesh key={i} material={M.plastic(i % 2 ? "#ffffff" : "#6ac8ff")} position={[0, 0.016, -0.075 + i * 0.005]}><boxGeometry args={[0.01, 0.014, 0.003]} /></mesh>)}
  </group>
);

export const Sunscreen: React.FC<G> = (g) => (
  <group {...g}>
    <B s={[0.05, 0.13, 0.025]} p={[0, 0.07, 0]} mat={M.plastic("#f2c43a")} r={0.012} />
    <B s={[0.03, 0.02, 0.02]} p={[0, 0.145, 0]} mat={M.plastic("#d0703a")} r={0.006} />
    <Label text="FPS 50" w={0.042} h={0.025} p={[0, 0.08, 0.0128]} bg="#f2c43a" px={128} />
  </group>
);

export const Repellent: React.FC<G> = (g) => (
  <group {...g}>
    <mesh material={M.plastic("#3a9a6a")} position={[0, 0.07, 0]}><cylinderGeometry args={[0.025, 0.025, 0.14, 20]} /></mesh>
    <mesh material={M.plastic("#f4f6fa")} position={[0, 0.155, 0]}><cylinderGeometry args={[0.02, 0.024, 0.03, 20]} /></mesh>
  </group>
);

export const Condom: React.FC<G> = (g) => (
  <group {...g}>
    <B s={[0.05, 0.004, 0.05]} p={[0, 0.002, 0]} mat={M.metal("#c8a0e8")} r={0.002} />
    <mesh material={M.metal("#b88ad8")} position={[0, 0.005, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.015, 0.002, 6, 20]} /></mesh>
  </group>
);
