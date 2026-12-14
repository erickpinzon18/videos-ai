import React from "react";
import * as THREE from "three";
import { M } from "../mats";
import { roundedBox } from "../geometry";
import type { CamKey } from "../../engine/Stage";
import { useCanvasTexture, canvasFont } from "./canvas";
import { Bed, Nightstand, Lamp, Chair, Table, Sofa, Desk, Monitor, TV, Shelf, Plant, Fridge, Stove, Counter, Toilet, Sink, Shower, Towel, Door, Window, WallClock, Calendar, Screen } from "./furniture";
import { Mug, Glass, Apple, Banana, Bread, Bottle } from "./food";
import { VitalsMonitor, IVStand, Stretcher, Ultrasound, XRayFilm, FirstAidKit, Ambulance, PillBottle, Syrup, Sanitizer, Soap, Wheelchair } from "./medical";
import { HospitalSign } from "../Person";

/**
 * Escenarios tipo diorama: piso + pared del fondo + pared izquierda (cuarto abierto hacia la cámara).
 * El cuarto mide 4 m (x −2..2) por 3.5 m (z −2..1.5). Cada escenario exporta cámaras en `CAMS`.
 * time: "dia" | "tarde" | "noche" (ventanas y lámparas). Úsalos con <Showroom world="home|night|clinic">.
 */
export type Time = "dia" | "tarde" | "noche";
type S = { f?: number; time?: Time; position?: [number, number, number]; rotation?: [number, number, number]; scale?: number };

const B: React.FC<{ s: [number, number, number]; p?: [number, number, number]; r?: number; mat: THREE.Material }> = ({ s, p = [0, 0, 0], r = 0.02, mat }) => (
  <mesh geometry={roundedBox(s[0], s[1], s[2], r)} material={mat} position={p} />
);

/** Cuarto base: piso (con tablones o loseta) + 2 paredes con zoclo. */
export const Room: React.FC<{ wall?: string; wall2?: string; floor?: string; tiles?: boolean; w?: number; d?: number; h?: number; children?: React.ReactNode } & S> = ({ wall = "#c9d6e8", wall2, floor = "#b88a5e", tiles = false, w = 4, d = 3.5, h = 2.8, children, f: _f, time: _t, ...g }) => {
  const floorTex = useCanvasTexture(512, 512, (c, W, H) => {
    c.fillStyle = floor; c.fillRect(0, 0, W, H);
    c.strokeStyle = "rgba(0,0,0,0.12)"; c.lineWidth = 3;
    if (tiles) { for (let i = 0; i <= 8; i++) { c.beginPath(); c.moveTo((i * W) / 8, 0); c.lineTo((i * W) / 8, H); c.stroke(); c.beginPath(); c.moveTo(0, (i * H) / 8); c.lineTo(W, (i * H) / 8); c.stroke(); } }
    else { for (let i = 0; i <= 10; i++) { c.beginPath(); c.moveTo(0, (i * H) / 10); c.lineTo(W, (i * H) / 10); c.stroke(); for (let j = 0; j < 3; j++) { const x = ((i * 137 + j * 211) % W); c.beginPath(); c.moveTo(x, (i * H) / 10); c.lineTo(x, ((i + 1) * H) / 10); c.stroke(); } } }
  });
  return (
    <group {...g}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, (d / 2 - 2) + 0.0]} receiveShadow>
        <planeGeometry args={[w, d]} />
        <meshStandardMaterial map={floorTex} roughness={0.7} />
      </mesh>
      <B s={[w, h, 0.12]} p={[0, h / 2, -2.06]} mat={M.plastic(wall)} r={0.03} />
      <B s={[0.12, h, d]} p={[-w / 2 - 0.06, h / 2, d / 2 - 2]} mat={M.plastic(wall2 ?? wall)} r={0.03} />
      <B s={[w, 0.1, 0.03]} p={[0, 0.05, -1.99]} mat={M.plastic("#f2f2f2")} r={0.01} />
      <B s={[0.03, 0.1, d]} p={[-w / 2 + 0.01, 0.05, d / 2 - 2]} mat={M.plastic("#f2f2f2")} r={0.01} />
      {children}
    </group>
  );
};

const Poster: React.FC<{ text: string; sub?: string; p: [number, number, number]; color?: string; rot?: [number, number, number]; w?: number; h?: number }> = ({ text, sub, p, color = "#3a63c9", rot, w = 0.6, h = 0.8 }) => {
  const tex = useCanvasTexture(300, 400, (c, W, H) => {
    c.fillStyle = "#f8f8fb"; c.fillRect(0, 0, W, H);
    c.fillStyle = color; c.fillRect(0, 0, W, H * 0.25);
    c.fillStyle = "#fff"; c.font = canvasFont(46); c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(text, W / 2, H * 0.13);
    if (sub) { c.fillStyle = "#3a3f4b"; c.font = canvasFont(30, 700); sub.split("\n").forEach((l, i) => c.fillText(l, W / 2, H * 0.4 + i * 44)); }
  });
  return <mesh position={p} rotation={rot}><planeGeometry args={[w, h]} /><meshStandardMaterial map={tex} roughness={0.8} /></mesh>;
};

/** Cartel de agudeza visual (Snellen). */
const EyeChart: React.FC<{ p: [number, number, number] }> = ({ p }) => {
  const tex = useCanvasTexture(240, 400, (c, W, H) => {
    c.fillStyle = "#fbfbfb"; c.fillRect(0, 0, W, H);
    c.fillStyle = "#111"; c.textAlign = "center"; c.textBaseline = "middle";
    ["E", "F P", "T O Z", "L P E D", "P E C F D"].forEach((l, i) => { c.font = canvasFont(110 - i * 22, 900); c.fillText(l, W / 2, 60 + i * 72); });
  });
  return <mesh position={p}><planeGeometry args={[0.36, 0.6]} /><meshStandardMaterial map={tex} /></mesh>;
};

// ───────────────────────────── escenarios ─────────────────────────────

export const Recamara: React.FC<S & { lamp?: number; breathe?: number }> = ({ f = 0, time = "noche", lamp, breathe = 0, ...g }) => (
  <Room wall={time === "noche" ? "#7a86b8" : "#c9d6e8"} wall2={time === "noche" ? "#6a76a8" : "#b8c8de"} floor="#a87a52" {...g}>
    <Bed f={f} position={[-0.3, 0, -0.95]} breathe={breathe} />
    <Nightstand position={[0.75, 0, -1.7]} />
    <Lamp position={[0.75, 0.5, -1.75]} on={lamp ?? (time === "noche" ? 1 : 0)} />
    <Window position={[-1.93, 1.55, -0.6]} rotation={[0, Math.PI / 2, 0]} time={time} />
    <WallClock f={f} position={[0.9, 2.1, -1.98]} scale={0.8} />
    <Plant position={[1.6, 0, -1.6]} scale={1.1} />
    <mesh position={[-0.3, 0.004, 0.4]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.8, 40]} /><meshStandardMaterial color="#d9739a" roughness={0.9} /></mesh>
  </Room>
);

export const Bano: React.FC<S & { foam?: number; water?: number }> = ({ f = 0, foam = 0, water = 0, ...g }) => (
  <Room wall="#bfe0ea" wall2="#a8d4e0" floor="#e8ecf3" tiles {...g}>
    <Toilet position={[-1.4, 0, -1.55]} rotation={[0, 0.5, 0]} />
    <Sink f={f} position={[0.0, 0, -1.75]} foam={foam} water={water} />
    <Shower f={f} position={[1.45, 0, -1.5]} />
    <Towel position={[-1.92, 1.3, -0.4]} rotation={[0, Math.PI / 2, 0]} />
    <FirstAidKit position={[0.85, 1.4, -1.94]} />
    <Soap f={f} position={[0.22, 0.87, -1.75]} bubbles={foam} />
  </Room>
);

export const Cocina: React.FC<S & { fire?: number; fridge?: number }> = ({ f = 0, fire = 0, fridge = 0, ...g }) => (
  <Room wall="#f2e2c8" wall2="#e8d4b4" floor="#c8b49a" tiles {...g}>
    <Counter position={[-0.4, 0, -1.65]} w={1.8} />
    <Stove f={f} position={[0.88, 0, -1.65]} fire={fire} />
    <Fridge position={[1.55, 0, -1.6]} open={fridge} />
    <Table position={[-0.4, 0, 0.1]} w={1.1} d={0.75} />
    <Chair position={[-0.9, 0, 0.1]} rotation={[0, Math.PI / 2, 0]} />
    <Chair position={[0.1, 0, 0.1]} rotation={[0, -Math.PI / 2, 0]} />
    <Mug f={f} position={[-0.55, 0.775, 0.15]} />
    <Apple position={[-0.25, 0.775, 0.0]} />
    <Banana position={[-0.3, 0.775, 0.25]} />
    <Bread position={[-1.0, 0.92, -1.6]} />
    <Bottle position={[-0.2, 0.92, -1.65]} />
    <Window position={[-1.93, 1.5, -0.6]} rotation={[0, Math.PI / 2, 0]} time="dia" />
  </Room>
);

export const Sala: React.FC<S> = ({ f = 0, ...g }) => (
  <Room wall="#d8c8e8" wall2="#c8b8dc" floor="#9a6a44" {...g}>
    <Sofa position={[-0.3, 0, -1.4]} />
    <Table position={[-0.3, 0, -0.35]} w={0.9} d={0.5} h={0.4} />
    <TV f={f} position={[1.5, 0, -0.4]} rotation={[0, -Math.PI / 2, 0]} scale={0.85} />
    <Shelf position={[-1.85, 0, 0.3]} rotation={[0, Math.PI / 2, 0]} />
    <Plant position={[1.6, 0, -1.65]} />
    <Mug f={f} position={[-0.2, 0.425, -0.35]} />
  </Room>
);

export const Oficina: React.FC<S> = ({ f = 0, ...g }) => (
  <Room wall="#d6dde6" wall2="#c6cfda" floor="#8a95a8" tiles {...g}>
    <Desk position={[0, 0, -1.4]} />
    <Monitor f={f} position={[-0.15, 0.765, -1.5]} />
    <Chair position={[-0.15, 0, -0.75]} rotation={[0, Math.PI, 0]} color="#3a3f4b" />
    <Mug f={f} position={[0.3, 0.765, -1.3]} steam={0} />
    <Shelf position={[-1.85, 0, -0.6]} rotation={[0, Math.PI / 2, 0]} items={15} />
    <Window position={[1.0, 1.6, -1.99]} time="dia" w={1.3} />
    <Plant position={[1.65, 0, -1.6]} />
  </Room>
);

export const Consultorio: React.FC<S> = ({ f = 0, ...g }) => (
  <Room wall="#dff0f2" wall2="#cfe6ea" floor="#c8d4de" tiles {...g}>
    <Desk position={[0.55, 0, -1.3]} />
    <Monitor f={f} position={[0.45, 0.765, -1.45]} />
    <Chair position={[0.45, 0, -1.85]} color="#3a3f4b" />
    <Chair position={[0.45, 0, -0.55]} rotation={[0, Math.PI, 0]} color="#3a63c9" />
    {/* camilla de exploración con papel */}
    <group position={[-1.3, 0, -1.1]}>
      <B s={[0.7, 0.7, 1.8]} p={[0, 0.35, 0]} mat={M.plastic("#e8ecf3")} />
      <B s={[0.72, 0.12, 1.82]} p={[0, 0.76, 0]} mat={M.fabric("#3fa39a")} r={0.05} />
      <B s={[0.5, 0.01, 1.82]} p={[0, 0.825, 0]} mat={M.fabric("#ffffff")} r={0.003} />
    </group>
    <EyeChart p={[-0.2, 1.6, -1.99]} />
    <Poster text="SALUD" sub={"Lávate\nlas manos"} p={[1.4, 1.6, -1.99]} color="#3fa39a" />
    <Sanitizer position={[0.95, 0.765, -1.25]} />
    <Sink f={f} position={[-1.85, 0, 0.6]} rotation={[0, Math.PI / 2, 0]} mirror={false} />
  </Room>
);

export const Urgencias: React.FC<S> = ({ f = 0, ...g }) => {
  const sign = useCanvasTexture(512, 128, (c, w, h) => {
    c.fillStyle = "#c8102e"; c.fillRect(0, 0, w, h);
    c.fillStyle = "#fff"; c.font = canvasFont(78, 900); c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("URGENCIAS", w / 2, h / 2 + 4);
  });
  return (
    <Room wall="#e8f0f6" wall2="#d6e4ee" floor="#cdd8e2" tiles {...g}>
      <mesh position={[0.6, 2.35, -1.99]}><planeGeometry args={[1.6, 0.4]} /><meshBasicMaterial map={sign} toneMapped={false} /></mesh>
      {/* recepción */}
      <B s={[1.8, 1.05, 0.6]} p={[0.6, 0.525, -1.55]} mat={M.plastic("#3a63c9")} />
      <B s={[1.9, 0.05, 0.7]} p={[0.6, 1.07, -1.55]} mat={M.plastic("#f2f4f8")} r={0.01} />
      <Monitor f={f} position={[0.9, 1.095, -1.6]} scale={0.8} />
      {/* sillas de espera */}
      {[-1.6, -1.15, -0.7].map((x) => <Chair key={x} position={[-1.7, 0, x + 1.4]} rotation={[0, Math.PI / 2, 0]} color="#3fa39a" />)}
      <Stretcher position={[1.3, 0, 0.4]} rotation={[0, 0.3, 0]} />
      <Door position={[-1.2, 0, -2.0]} sign="TRIAGE" open={0} />
      <Wheelchair position={[-0.9, 0, 0.8]} rotation={[0, 0.6, 0]} />
    </Room>
  );
};

export const CuartoHospital: React.FC<S & { incline?: number; hr?: number; ecg?: "normal" | "taqui" | "fibrilacion" | "infarto" | "plano" }> = ({ f = 0, time = "dia", incline = 0.5, hr = 78, ecg = "normal", ...g }) => (
  <Room wall="#dfeef0" wall2="#cfe2e6" floor="#c8d4de" tiles {...g}>
    <Bed f={f} hospital incline={incline} color="#a9c8e8" position={[0, 0, -0.95]} />
    <VitalsMonitor f={f} hr={hr} ecg={ecg} position={[0.95, 0, -1.6]} rotation={[0, -0.4, 0]} />
    <IVStand f={f} position={[-0.85, 0, -1.4]} />
    <Window position={[-1.93, 1.5, -0.3]} rotation={[0, Math.PI / 2, 0]} time={time} />
    <Chair position={[1.4, 0, 0.2]} rotation={[0, -2.2, 0]} color="#3fa39a" />
    <Table position={[1.0, 0, -0.3]} w={0.6} d={0.45} h={0.85} color="#e8ecf3" />
    <Glass position={[1.0, 0.875, -0.3]} level={0.6} />
    <PillBottle position={[1.15, 0.875, -0.25]} />
  </Room>
);

export const Quirofano: React.FC<S> = ({ f = 0, ...g }) => (
  <Room wall="#a9d6d0" wall2="#98ccc6" floor="#8fb8b4" tiles {...g}>
    <group position={[0, 0, -0.7]}>
      <B s={[0.6, 0.9, 1.9]} p={[0, 0.45, 0]} mat={M.metal("#9aa4b4")} />
      <B s={[0.65, 0.1, 1.95]} p={[0, 0.95, 0]} mat={M.fabric("#3a8a9a")} r={0.04} />
      <B s={[0.9, 0.02, 1.2]} p={[0, 1.02, 0.2]} mat={M.fabric("#5ab0c0")} r={0.005} />
    </group>
    {/* lámpara cialítica */}
    <group position={[0, 2.3, -0.6]}>
      <mesh material={M.metal()} position={[0, 0.25, 0]}><cylinderGeometry args={[0.03, 0.03, 0.5, 8]} /></mesh>
      <mesh material={M.plastic("#e8ecf3")} scale={[0.55, 0.12, 0.55]}><sphereGeometry args={[1, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
      <mesh material={M.glow("#fffdf0")} position={[0, -0.005, 0]} rotation={[Math.PI / 2, 0, 0]}><circleGeometry args={[0.45, 32]} /></mesh>
      <pointLight position={[0, -0.3, 0]} intensity={6} distance={3} color="#fffaf0" />
    </group>
    <VitalsMonitor f={f} position={[1.2, 0, -1.4]} rotation={[0, -0.5, 0]} />
    <group position={[-1.0, 0, -1.3]}>
      <Table w={0.8} d={0.5} h={0.9} color="#c9ced8" />
    </group>
  </Room>
);

export const Farmacia: React.FC<S> = ({ f: _f, ...g }) => (
  <Room wall="#e8f6ee" wall2="#d6eee0" floor="#d8dde4" tiles {...g}>
    <Shelf position={[-0.8, 0, -1.78]} items={18} seed={5} />
    <Shelf position={[0.6, 0, -1.78]} items={18} seed={7} />
    <B s={[2.6, 1.0, 0.6]} p={[0, 0.5, -0.4]} mat={M.plastic("#3a9a6a")} />
    <B s={[2.7, 0.05, 0.7]} p={[0, 1.02, -0.4]} mat={M.plastic("#f4f6fa")} r={0.01} />
    <PillBottle position={[-0.5, 1.045, -0.4]} />
    <Syrup position={[0.0, 1.045, -0.4]} />
    <Sanitizer position={[0.6, 1.045, -0.4]} />
    <Poster text="FARMACIA" sub={"Sin receta\nno hay\nantibióticos"} p={[1.75, 1.6, -1.99]} color="#3a9a6a" />
  </Room>
);

/** Exterior: banqueta, fachada de hospital con letrero y ambulancia. */
export const Calle: React.FC<S & { ambulance?: number; lights?: number }> = ({ f = 0, ambulance = 1, lights = 1, ...g }) => {
  const sign = useCanvasTexture(512, 128, (c, w, h) => {
    c.fillStyle = "#c8102e"; c.fillRect(0, 0, w, h);
    c.fillStyle = "#fff"; c.font = canvasFont(78, 900); c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("URGENCIAS", w / 2, h / 2 + 4);
  });
  return (
    <group {...g}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}><planeGeometry args={[14, 10]} /><meshStandardMaterial color="#3a3f4b" roughness={0.9} /></mesh>
      <B s={[14, 0.15, 3]} p={[0, 0.075, -2.5]} mat={M.plastic("#b8bcc8")} r={0.02} />
      {Array.from({ length: 6 }, (_, i) => <B key={i} s={[0.8, 0.01, 0.12]} p={[-5 + i * 2, 0.005, 1.0]} mat={M.plastic("#f2f2f2")} r={0.002} />)}
      {/* hospital */}
      <B s={[8, 5, 1]} p={[0, 2.5, -4.5]} mat={M.plastic("#e8ecf3")} r={0.05} />
      {Array.from({ length: 10 }, (_, i) => <B key={i} s={[0.9, 0.9, 0.05]} p={[-3.2 + (i % 5) * 1.6, 2.4 + Math.floor(i / 5) * 1.5, -3.98]} mat={M.glass("#8ab8e0", 0.85)} r={0.02} />)}
      <mesh position={[0, 1.35, -3.97]}><planeGeometry args={[2.4, 0.6]} /><meshBasicMaterial map={sign} toneMapped={false} /></mesh>
      <B s={[2.2, 1.0, 0.05]} p={[0, 0.55, -3.97]} mat={M.glass("#a8d0f0", 0.7)} r={0.01} />
      <HospitalSign f={f} position={[3.0, 0.15, -2.6]} scale={0.8} />
      {ambulance > 0 ? <Ambulance f={f} lights={lights} position={[-1.6, 0, -0.1]} rotation={[0, Math.PI / 2 - 0.25, 0]} scale={0.75} /> : null}
    </group>
  );
};

/** Interior de ambulancia: camilla, monitor y luces que parpadean. */
export const AmbulanciaInterior: React.FC<S> = ({ f = 0, ...g }) => {
  const on = Math.floor(f / 8) % 2;
  return (
    <Room wall="#e8ecf3" wall2="#dfe6ee" floor="#9aa4b4" tiles w={2.4} d={3.5} h={2.0} {...g}>
      <Stretcher position={[0.2, 0, -0.5]} scale={0.95} />
      <VitalsMonitor f={f} position={[-1.0, 0.9, -1.2]} rotation={[0, 0.6, 0]} stand={false} />
      <B s={[0.4, 0.5, 1.6]} p={[-1.0, 0.25, -0.2]} mat={M.plastic("#3a63c9")} />
      <IVStand f={f} position={[0.75, 0.0, -1.5]} scale={0.85} />
      <mesh position={[0, 1.95, -0.5]}><boxGeometry args={[1.6, 0.04, 0.2]} /><meshBasicMaterial color={on ? "#ff3a3a" : "#3a6aff"} toneMapped={false} /></mesh>
      <pointLight position={[0, 1.8, -0.5]} intensity={2} distance={4} color={on ? "#ff3a3a" : "#3a6aff"} />
    </Room>
  );
};

/** Exterior: pasto, árbol, banca y sol; `pollen` 0..1 polen flotando (alergias). */
export const Parque: React.FC<S & { pollen?: number }> = ({ f = 0, pollen = 0, ...g }) => (
  <group {...g}>
    <mesh rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[6, 48]} /><meshStandardMaterial color="#5aa84a" roughness={0.95} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0.6]}><planeGeometry args={[1.2, 12]} /><meshStandardMaterial color="#d8c8a0" roughness={0.95} /></mesh>
    {/* árbol */}
    <group position={[-1.6, 0, -1.8]}>
      <mesh material={M.plastic("#7a5236")} position={[0, 0.9, 0]}><cylinderGeometry args={[0.12, 0.18, 1.8, 12]} /></mesh>
      {[[0, 2.2, 0, 0.9], [0.5, 1.9, 0.2, 0.6], [-0.5, 2.0, -0.1, 0.65], [0.1, 2.7, 0, 0.6]].map(([x, y, z, r], i) => <mesh key={i} material={M.plastic("#3a8a3a")} position={[x, y, z]} scale={r}><icosahedronGeometry args={[1, 2]} /></mesh>)}
    </group>
    {/* banca */}
    <group position={[0.9, 0, -1.4]}>
      <B s={[1.4, 0.06, 0.45]} p={[0, 0.45, 0]} mat={M.plastic("#9a6a44")} />
      <B s={[1.4, 0.4, 0.06]} p={[0, 0.72, -0.2]} mat={M.plastic("#9a6a44")} />
      {[-0.6, 0.6].map((x) => <B key={x} s={[0.06, 0.45, 0.4]} p={[x, 0.225, 0]} mat={M.metal("#3a3f4b")} />)}
    </group>
    <mesh position={[3, 4.5, -6]} material={M.glow("#fff2a8")}><sphereGeometry args={[0.6, 24, 16]} /></mesh>
    {pollen > 0 ? Array.from({ length: 40 }, (_, i) => <mesh key={i} material={M.glow("#ffe46a")} position={[((i * 1.37) % 6) - 3 + 0.2 * Math.sin(f * 0.02 + i), 0.5 + ((i * 0.73 + f * 0.004) % 2.2), ((i * 2.11) % 4) - 2.5]} scale={0.02 * pollen}><icosahedronGeometry args={[1, 1]} /></mesh>) : null}
  </group>
);

export const Gimnasio: React.FC<S> = ({ f = 0, ...g }) => (
  <Room wall="#d8d0c8" wall2="#cac0b6" floor="#3a3f4b" tiles {...g}>
    {/* caminadora */}
    <group position={[-0.8, 0, -1.2]}>
      <B s={[0.7, 0.18, 1.7]} p={[0, 0.09, 0]} mat={M.plastic("#22252e")} />
      <B s={[0.56, 0.02, 1.5]} p={[0, 0.19, 0]} mat={M.plastic("#3a3f4b")} r={0.005} />
      {[-1, 1].map((s) => <B key={s} s={[0.05, 1.1, 0.05]} p={[s * 0.32, 0.65, -0.75]} mat={M.metal()} />)}
      <Screen w={0.4} h={0.22} position={[0, 1.25, -0.75]} draw={(c, w, h) => { c.fillStyle = "#0a0f1a"; c.fillRect(0, 0, w, h); c.fillStyle = "#3dff7a"; c.font = canvasFont(h * 0.45, 900); c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(`${(6 + Math.sin(f * 0.02)).toFixed(1)} km/h`, w / 2, h / 2); }} />
    </group>
    {/* pesas */}
    {[0, 1, 2].map((i) => (
      <group key={i} position={[0.8 + i * 0.35, 0.08, -1.7]}>
        <mesh material={M.metal("#555a66")} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.015, 0.015, 0.3, 8]} /></mesh>
        {[-1, 1].map((s) => <mesh key={s} material={M.plastic("#22252e")} position={[s * 0.12, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.07 + i * 0.01, 0.07 + i * 0.01, 0.05, 16]} /></mesh>)}
      </group>
    ))}
    <mesh position={[0.6, 0.005, 0.2]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.7, 1.8]} /><meshStandardMaterial color="#7b4fb5" roughness={0.8} /></mesh>
    <Glass position={[1.6, 0, 0.6]} level={0.9} scale={1.5} />
  </Room>
);

export const Escuela: React.FC<S> = ({ f: _f, ...g }) => {
  const board = useCanvasTexture(512, 256, (c, w, h) => {
    c.fillStyle = "#1e4a3a"; c.fillRect(0, 0, w, h);
    c.strokeStyle = "rgba(255,255,255,0.8)"; c.lineWidth = 4; c.font = canvasFont(48, 700); c.fillStyle = "rgba(255,255,255,0.85)";
    c.fillText("2 + 2 = 4", 40, 80); c.fillText("Lávate las manos", 40, 170);
  });
  return (
    <Room wall="#f2e8c8" wall2="#e8dcb4" floor="#b88a5e" {...g}>
      <mesh position={[0, 1.5, -1.99]}><planeGeometry args={[2.4, 1.1]} /><meshStandardMaterial map={board} roughness={0.9} /></mesh>
      {[-1, 0.3].map((x) => [-0.7, 0.5].map((z) => (
        <group key={`${x}${z}`} position={[x, 0, z]}>
          <Table w={0.7} d={0.5} h={0.68} color="#e2b33c" />
          <Chair position={[0, 0, 0.45]} rotation={[0, Math.PI, 0]} color="#3a63c9" scale={0.85} />
        </group>
      )))}
      <Window position={[-1.93, 1.5, -0.4]} rotation={[0, Math.PI / 2, 0]} time="dia" />
    </Room>
  );
};

/** Estudio: piso infinito azul marino con reflejo suave (default del presentador). */
export const Estudio: React.FC<S & { color?: string }> = ({ color = "#0f1840", ...g }) => (
  <group {...g}>
    <mesh rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[8, 64]} /><meshPhysicalMaterial color={color} roughness={0.35} metalness={0.1} clearcoat={0.6} /></mesh>
  </group>
);

/** Cámaras sugeridas por escenario (pásalas a Stage/Showroom `cam`). */
export const CAMS: Record<string, Record<string, CamKey[]>> = {
  room: {
    general: [{ f: 0, pos: [2.4, 2.1, 4.2], look: [-0.2, 0.9, -0.8], fov: 42 }],
    cerca: [{ f: 0, pos: [1.2, 1.5, 2.2], look: [-0.2, 0.9, -0.9], fov: 36 }],
    frente: [{ f: 0, pos: [0, 1.4, 3.6], look: [0, 1.0, -1], fov: 40 }],
  },
  calle: {
    general: [{ f: 0, pos: [2.6, 1.7, 5.2], look: [-0.3, 1.1, -2], fov: 44 }],
  },
  parque: {
    general: [{ f: 0, pos: [2.4, 1.8, 4.5], look: [0, 0.9, -1], fov: 42 }],
  },
};

export const SCENARIOS = { Recamara, Bano, Cocina, Sala, Oficina, Consultorio, Urgencias, CuartoHospital, Quirofano, Farmacia, Calle, AmbulanciaInterior, Parque, Gimnasio, Escuela, Estudio };
void Lamp; void Calendar; void Door; void Ultrasound; void XRayFilm;
