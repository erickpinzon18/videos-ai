import React, { useMemo } from "react";
import * as THREE from "three";
import { clamp01, smootherstep } from "../../engine/timing";
import { M } from "../mats";
import { roundedBox, latheProfile } from "../geometry";
import { softDot } from "../materials";
import { GroundShadow } from "../common";
import { useCanvasTexture, canvasFont } from "./canvas";

/**
 * Muebles y objetos de casa. Medidas en metros, apoyados en y = 0, de frente a +z.
 * Todos aceptan position / rotation / scale.
 */
type G = { position?: [number, number, number]; rotation?: [number, number, number]; scale?: number };
const Box: React.FC<{ s: [number, number, number]; p?: [number, number, number]; r?: number; mat: THREE.Material; rot?: [number, number, number] }> = ({ s, p = [0, 0, 0], r = 0.03, mat, rot }) => (
  <mesh geometry={roundedBox(s[0], s[1], s[2], r)} material={mat} position={p} rotation={rot} />
);
const Cyl: React.FC<{ r: number; h: number; p?: [number, number, number]; mat: THREE.Material; r2?: number; rot?: [number, number, number]; seg?: number }> = ({ r, h, p = [0, 0, 0], mat, r2, rot, seg = 24 }) => (
  <mesh material={mat} position={p} rotation={rot}>
    <cylinderGeometry args={[r2 ?? r, r, h, seg]} />
  </mesh>
);
const Glow: React.FC<{ color: string; s: number; p?: [number, number, number]; o?: number }> = ({ color, s, p = [0, 0, 0], o = 1 }) => {
  const m = useMemo(() => new THREE.SpriteMaterial({ map: softDot(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), [color]);
  m.opacity = o;
  return <sprite material={m} position={p} scale={s} />;
};

const WOOD = "#9a6a44";
const WOOD_D = "#6e4a30";

/** Cama: cabecera, colchón, almohada y cobija (la cobija respira con `breathe` 0..1 si hay alguien). */
export const Bed: React.FC<G & { f?: number; color?: string; breathe?: number; hospital?: boolean; incline?: number; blanket?: number }> = ({ f = 0, color = "#5a7fc4", breathe = 0, hospital = false, incline = 0, blanket = 1, ...g }) => {
  const frame = hospital ? M.metal("#c9ced8") : M.plastic(WOOD);
  const b = 1 + 0.02 * breathe * Math.sin((f / 120) * Math.PI * 2);
  return (
    <group {...g}>
      <GroundShadow r={1.2} squash={0.6} opacity={0.8} />
      {/* base */}
      <Box s={[1.0, 0.3, 2.0]} p={[0, 0.25, 0]} mat={frame} r={0.04} />
      {hospital ? (
        [-0.45, 0.45].map((x) => [-0.9, 0.9].map((z) => <Cyl key={`${x}${z}`} r={0.035} h={0.12} p={[x, 0.06, z]} mat={M.plastic("#3a3f4b")} />))
      ) : null}
      {/* cabecera */}
      {hospital ? <Box s={[1.04, 0.5, 0.06]} p={[0, 0.55, -1.0]} mat={M.plastic("#e8ecf3")} /> : <Box s={[1.1, 0.75, 0.08]} p={[0, 0.65, -1.02]} mat={M.plastic(WOOD_D)} r={0.04} />}
      {/* colchón (parte de la cabeza se puede inclinar en cama de hospital) */}
      <Box s={[0.94, 0.18, 1.3]} p={[0, 0.48, 0.33]} mat={M.fabric("#eef1f6")} r={0.07} />
      <group position={[0, 0.48, -0.32]} rotation={[-incline, 0, 0]}>
        <Box s={[0.94, 0.18, 0.7]} p={[0, 0, -0.33]} mat={M.fabric("#eef1f6")} r={0.07} />
        <Box s={[0.62, 0.13, 0.32]} p={[0, 0.14, -0.5]} mat={M.fabric("#f8f8fb")} r={0.06} />
      </group>
      {/* cobija */}
      {blanket > 0 ? <Box s={[1.0, 0.08, 1.35 * blanket]} p={[0, 0.6, 1.0 - 0.675 * blanket]} mat={M.fabric(color)} r={0.04} rot={[0, 0, 0]} /> : null}
      {blanket > 0 ? <mesh material={M.fabric(color)} position={[0, 0.6, 0.35]} scale={[0.5, 0.06 * b, 0.4]}><sphereGeometry args={[1, 20, 12]} /></mesh> : null}
      {hospital ? [-1, 1].map((s) => <Box key={s} s={[0.04, 0.22, 0.9]} p={[s * 0.52, 0.72, -0.2]} mat={M.metal("#c9ced8")} r={0.015} />) : null}
    </group>
  );
};

export const Nightstand: React.FC<G> = (g) => (
  <group {...g}>
    <GroundShadow r={0.35} />
    <Box s={[0.45, 0.5, 0.4]} p={[0, 0.25, 0]} mat={M.plastic(WOOD)} />
    <Box s={[0.38, 0.14, 0.02]} p={[0, 0.32, 0.2]} mat={M.plastic(WOOD_D)} r={0.01} />
    <Cyl r={0.015} h={0.03} p={[0, 0.32, 0.215]} mat={M.metal()} rot={[Math.PI / 2, 0, 0]} />
  </group>
);

/** Lámpara de buró: `on` 0..1 enciende la pantalla y el halo. */
export const Lamp: React.FC<G & { on?: number }> = ({ on = 1, ...g }) => {
  const shade = useMemo(() => new THREE.MeshStandardMaterial({ color: "#f3e3c3", roughness: 0.8, emissive: "#ffc27a", side: THREE.DoubleSide }), []);
  shade.emissiveIntensity = 0.1 + 1.2 * on;
  return (
    <group {...g}>
      <Cyl r={0.08} h={0.03} p={[0, 0.015, 0]} mat={M.plastic("#3a3f4b")} />
      <Cyl r={0.012} h={0.3} p={[0, 0.17, 0]} mat={M.metal("#b9a07a")} />
      <mesh material={shade} position={[0, 0.36, 0]}>
        <cylinderGeometry args={[0.08, 0.13, 0.16, 28, 1, true]} />
      </mesh>
      {on > 0.01 ? <Glow color="#ffc27a" s={0.9} p={[0, 0.36, 0]} o={0.5 * on} /> : null}
      {on > 0.01 ? <pointLight position={[0, 0.36, 0.1]} intensity={2.5 * on} distance={3} color="#ffc98a" /> : null}
    </group>
  );
};

export const Chair: React.FC<G & { color?: string }> = ({ color = WOOD, ...g }) => (
  <group {...g}>
    <GroundShadow r={0.35} />
    <Box s={[0.45, 0.05, 0.45]} p={[0, 0.45, 0]} mat={M.plastic(color)} />
    <Box s={[0.45, 0.45, 0.04]} p={[0, 0.7, -0.21]} mat={M.plastic(color)} />
    {[-0.19, 0.19].map((x) => [-0.19, 0.19].map((z) => <Cyl key={`${x}${z}`} r={0.02} h={0.45} p={[x, 0.225, z]} mat={M.plastic(WOOD_D)} />))}
  </group>
);

export const Table: React.FC<G & { w?: number; d?: number; h?: number; color?: string }> = ({ w = 1.2, d = 0.7, h = 0.75, color = WOOD, ...g }) => (
  <group {...g}>
    <GroundShadow r={Math.max(w, d) * 0.6} squash={d / w} />
    <Box s={[w, 0.05, d]} p={[0, h, 0]} mat={M.plastic(color)} />
    {[-1, 1].map((sx) => [-1, 1].map((sz) => <Cyl key={`${sx}${sz}`} r={0.025} h={h} p={[sx * (w / 2 - 0.07), h / 2, sz * (d / 2 - 0.07)]} mat={M.plastic(WOOD_D)} />))}
  </group>
);

export const Sofa: React.FC<G & { color?: string }> = ({ color = "#4a6aa8", ...g }) => (
  <group {...g}>
    <GroundShadow r={1.1} squash={0.5} />
    <Box s={[1.9, 0.4, 0.85]} p={[0, 0.25, 0]} mat={M.fabric(color)} r={0.1} />
    <Box s={[1.9, 0.5, 0.25]} p={[0, 0.65, -0.32]} mat={M.fabric(color)} r={0.1} />
    {[-1, 1].map((s) => <Box key={s} s={[0.22, 0.55, 0.85]} p={[s * 0.88, 0.4, 0]} mat={M.fabric(color)} r={0.1} />)}
    {[-0.42, 0.42].map((x) => <Box key={x} s={[0.8, 0.12, 0.6]} p={[x, 0.5, 0.08]} mat={M.fabric(color)} r={0.06} />)}
  </group>
);

export const Desk: React.FC<G> = (g) => (
  <group {...g}>
    <Table w={1.4} d={0.7} h={0.74} color="#e8e2d8" />
    <Box s={[0.4, 0.6, 0.65]} p={[0.48, 0.32, 0]} mat={M.plastic("#d8d0c4")} />
  </group>
);

/** Pantalla con contenido dibujado (monitor, TV, celular). draw(g, w, h) recibe el canvas. */
export const Screen: React.FC<G & { w?: number; h?: number; draw: (g: CanvasRenderingContext2D, w: number, h: number) => void; px?: number; frame?: string; glow?: number }> = ({ w = 0.55, h = 0.34, draw, px = 512, frame = "#22252e", glow = 1, ...g }) => {
  const tex = useCanvasTexture(px, Math.round((px * h) / w), draw);
  return (
    <group {...g}>
      <Box s={[w + 0.03, h + 0.03, 0.03]} mat={M.plastic(frame)} r={0.012} />
      <mesh position={[0, 0, 0.0155]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial map={tex} toneMapped={false} color={new THREE.Color(glow, glow, glow)} />
      </mesh>
    </group>
  );
};

export const Monitor: React.FC<G & { f?: number; draw?: (g: CanvasRenderingContext2D, w: number, h: number) => void }> = ({ f = 0, draw, ...g }) => (
  <group {...g}>
    <Cyl r={0.1} h={0.015} p={[0, 0.008, 0]} mat={M.plastic("#2a2d36")} />
    <Cyl r={0.018} h={0.2} p={[0, 0.1, -0.02]} mat={M.plastic("#2a2d36")} />
    <Screen
      position={[0, 0.36, 0]}
      draw={
        draw ??
        ((c, w, h) => {
          c.fillStyle = "#1d3a6a";
          c.fillRect(0, 0, w, h);
          c.fillStyle = "#e8eefc";
          for (let i = 0; i < 6; i++) c.fillRect(w * 0.08, h * (0.15 + i * 0.12), w * (0.5 + 0.3 * Math.sin(i * 2.1 + f * 0.01)), h * 0.05);
        })
      }
    />
    <Box s={[0.45, 0.02, 0.15]} p={[0, 0.01, 0.25]} mat={M.plastic("#d8dbe2")} r={0.008} />
  </group>
);

export const TV: React.FC<G & { f?: number }> = ({ f = 0, ...g }) => (
  <group {...g}>
    <Screen
      w={1.2}
      h={0.68}
      position={[0, 1.2, 0]}
      draw={(c, w, h) => {
        const grd = c.createLinearGradient(0, 0, w, h);
        grd.addColorStop(0, `hsl(${(f * 2) % 360},60%,45%)`);
        grd.addColorStop(1, `hsl(${(f * 2 + 120) % 360},60%,30%)`);
        c.fillStyle = grd;
        c.fillRect(0, 0, w, h);
      }}
      glow={0.85}
    />
    <Box s={[1.4, 0.45, 0.4]} p={[0, 0.225, 0]} mat={M.plastic(WOOD_D)} />
  </group>
);

export const Shelf: React.FC<G & { items?: number; seed?: number }> = ({ items = 12, seed = 3, ...g }) => {
  const cols = ["#d0703a", "#3a63c9", "#3a9a6a", "#e2b33c", "#c43c3c", "#7b4fb5", "#eef1f6"];
  return (
    <group {...g}>
      <Box s={[1.2, 1.8, 0.35]} p={[0, 0.9, -0.02]} mat={M.plastic(WOOD)} />
      {[0.35, 0.85, 1.35].map((y) => <Box key={y} s={[1.12, 0.03, 0.33]} p={[0, y, 0.02]} mat={M.plastic(WOOD_D)} r={0.01} />)}
      {Array.from({ length: items }, (_, i) => {
        const row = i % 3;
        const x = -0.45 + Math.floor(i / 3) * (0.9 / Math.max(1, Math.ceil(items / 3) - 1));
        return <Box key={i} s={[0.12, 0.22 + ((i * seed) % 3) * 0.04, 0.2]} p={[x, 0.48 + row * 0.5, 0.05]} mat={M.plastic(cols[(i * seed) % cols.length])} r={0.015} />;
      })}
    </group>
  );
};

export const Plant: React.FC<G> = (g) => (
  <group {...g}>
    <GroundShadow r={0.25} />
    <mesh geometry={latheProfile([[0.0001, 0], [0.15, 0], [0.19, 0.32], [0.2, 0.34], [0.0001, 0.34]], 28, 16)} material={M.plastic("#c9714a")} />
    {Array.from({ length: 9 }, (_, i) => {
      const a = (i / 9) * Math.PI * 2;
      return (
        <mesh key={i} material={M.plastic("#3a9a5a")} position={[Math.cos(a) * 0.1, 0.55 + (i % 3) * 0.08, Math.sin(a) * 0.1]} rotation={[Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6]} scale={[0.07, 0.25, 0.03]}>
          <sphereGeometry args={[1, 12, 10]} />
        </mesh>
      );
    })}
  </group>
);

export const Fridge: React.FC<G & { open?: number }> = ({ open = 0, ...g }) => (
  <group {...g}>
    <GroundShadow r={0.5} />
    <Box s={[0.75, 1.8, 0.7]} p={[0, 0.9, 0]} mat={M.plastic("#e8ecf3")} r={0.05} />
    <group position={[0.37, 0, 0.35]} rotation={[0, (smootherstep(open) * Math.PI) / 2, 0]}>
      <Box s={[0.75, 1.1, 0.06]} p={[-0.375, 1.25, 0.03]} mat={M.plastic("#f2f4f8")} r={0.04} />
      <Box s={[0.03, 0.4, 0.04]} p={[-0.7, 1.25, 0.08]} mat={M.metal()} r={0.01} />
    </group>
    <Box s={[0.75, 0.66, 0.06]} p={[0, 0.34, 0.38]} mat={M.plastic("#f2f4f8")} r={0.04} />
  </group>
);

export const Stove: React.FC<G & { fire?: number; f?: number }> = ({ fire = 0, f = 0, ...g }) => (
  <group {...g}>
    <Box s={[0.75, 0.9, 0.65]} p={[0, 0.45, 0]} mat={M.plastic("#d9dde4")} />
    <Box s={[0.75, 0.02, 0.65]} p={[0, 0.91, 0]} mat={M.plastic("#22252e")} r={0.01} />
    {[-0.18, 0.18].map((x) => [-0.15, 0.15].map((z) => (
      <group key={`${x}${z}`} position={[x, 0.93, z]}>
        <mesh material={M.metal("#555a66")} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.08, 0.012, 8, 24]} /></mesh>
        {fire > 0 ? <Glow color="#4a8cff" s={0.25 * fire * (0.9 + 0.1 * Math.sin(f * 0.7 + x * 9))} p={[0, 0.02, 0]} o={0.9} /> : null}
      </group>
    )))}
  </group>
);

export const Counter: React.FC<G & { w?: number }> = ({ w = 1.6, ...g }) => (
  <group {...g}>
    <Box s={[w, 0.88, 0.6]} p={[0, 0.44, 0]} mat={M.plastic("#c8b49a")} />
    <Box s={[w + 0.04, 0.04, 0.64]} p={[0, 0.9, 0]} mat={M.plastic("#eae6df")} r={0.01} />
  </group>
);

export const Toilet: React.FC<G & { lid?: number }> = ({ lid = 0, ...g }) => (
  <group {...g}>
    <GroundShadow r={0.3} />
    <mesh geometry={latheProfile([[0.0001, 0], [0.13, 0], [0.12, 0.2], [0.2, 0.38], [0.0001, 0.38]], 28, 20)} material={M.plastic("#f4f6fa")} scale={[1, 1, 1.25]} />
    <mesh material={M.plastic("#f4f6fa")} position={[0, 0.4, 0.02]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1.25, 1]}><torusGeometry args={[0.16, 0.03, 10, 28]} /></mesh>
    <Box s={[0.4, 0.4, 0.18]} p={[0, 0.62, -0.26]} mat={M.plastic("#f4f6fa")} r={0.04} />
    <group position={[0, 0.43, -0.16]} rotation={[-lid * 1.6, 0, 0]}>
      <mesh material={M.plastic("#e8ecf3")} position={[0, 0, 0.2]} scale={[0.19, 0.02, 0.24]}><sphereGeometry args={[1, 20, 10]} /></mesh>
    </group>
  </group>
);

/** Lavabo con espejo opcional; `foam` 0..1 muestra espuma (lavado de manos), `water` 0..1 chorro. */
export const Sink: React.FC<G & { f?: number; foam?: number; water?: number; mirror?: boolean }> = ({ f = 0, foam = 0, water = 0, mirror = true, ...g }) => (
  <group {...g}>
    <Cyl r={0.08} h={0.8} p={[0, 0.4, -0.05]} mat={M.plastic("#f4f6fa")} r2={0.12} />
    <mesh geometry={latheProfile([[0.0001, -0.12], [0.2, -0.1], [0.27, 0.02], [0.28, 0.04], [0.0001, 0.04]], 32, 20)} material={M.plastic("#f4f6fa")} position={[0, 0.82, 0]} scale={[1, 1, 0.75]} />
    <Cyl r={0.015} h={0.16} p={[0, 0.94, -0.16]} mat={M.metal()} />
    <Cyl r={0.012} h={0.12} p={[0, 1.01, -0.11]} mat={M.metal()} rot={[Math.PI / 2, 0, 0]} />
    {water > 0 ? (
      <mesh material={M.liquid("#bfe4ff", 0.6)} position={[0, 0.93, -0.05]} scale={[1, water, 1]}>
        <cylinderGeometry args={[0.008, 0.012, 0.14, 10]} />
      </mesh>
    ) : null}
    {foam > 0
      ? Array.from({ length: 14 }, (_, i) => (
          <mesh key={i} material={M.liquid("#ffffff", 0.85)} position={[Math.sin(i * 2.4) * 0.12, 0.87 + (i % 3) * 0.02 + 0.01 * Math.sin(f * 0.2 + i), Math.cos(i * 1.7) * 0.07]} scale={0.03 * foam * (0.6 + 0.4 * ((i * 7) % 5) / 5)}>
            <sphereGeometry args={[1, 10, 8]} />
          </mesh>
        ))
      : null}
    {mirror ? (
      <group position={[0, 1.55, -0.2]}>
        <Box s={[0.6, 0.75, 0.03]} mat={M.plastic("#c9ced8")} r={0.02} />
        <mesh position={[0, 0, 0.017]}><planeGeometry args={[0.54, 0.69]} /><meshPhysicalMaterial color="#a9c4dd" metalness={0.9} roughness={0.08} /></mesh>
      </group>
    ) : null}
  </group>
);

export const Shower: React.FC<G & { f?: number; on?: number }> = ({ f = 0, on = 0, ...g }) => (
  <group {...g}>
    <Box s={[0.9, 0.08, 0.9]} p={[0, 0.04, 0]} mat={M.plastic("#e8ecf3")} />
    <Cyl r={0.015} h={2.0} p={[0.38, 1.0, -0.42]} mat={M.metal()} />
    <Cyl r={0.08} h={0.03} p={[0.3, 2.0, -0.34]} mat={M.metal()} rot={[0.6, 0, 0]} />
    <mesh material={M.glass("#dfefff", 0.18)} position={[0, 1.0, 0.45]}><planeGeometry args={[0.9, 2]} /></mesh>
    {on > 0 ? Array.from({ length: 18 }, (_, i) => <mesh key={i} material={M.liquid("#bfe4ff", 0.5)} position={[0.3 + Math.sin(i) * 0.06, 2 - ((f * 0.05 + i * 0.11) % 1.9), -0.3 + Math.cos(i * 1.3) * 0.06]} scale={[0.006, 0.05, 0.006]}><sphereGeometry args={[1, 6, 4]} /></mesh>) : null}
  </group>
);

export const Towel: React.FC<G & { color?: string }> = ({ color = "#7fb0d6", ...g }) => (
  <group {...g}>
    <Cyl r={0.012} h={0.5} p={[0, 0, 0]} mat={M.metal()} rot={[0, 0, Math.PI / 2]} />
    <Box s={[0.4, 0.6, 0.03]} p={[0, -0.28, 0.02]} mat={M.fabric(color)} r={0.012} />
  </group>
);

/** Puerta con marco; `open` 0..1. */
export const Door: React.FC<G & { open?: number; color?: string; sign?: string }> = ({ open = 0, color = "#b88a5e", sign, ...g }) => {
  const tex = useCanvasTexture(256, 96, (c, w, h) => {
    if (!sign) return;
    c.fillStyle = "#c8102e";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#fff";
    c.font = canvasFont(46);
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(sign, w / 2, h / 2 + 2);
  });
  return (
    <group {...g}>
      <Box s={[1.0, 2.15, 0.08]} p={[0, 1.075, -0.02]} mat={M.plastic("#e8e2d8")} r={0.01} />
      <group position={[-0.45, 0, 0.03]} rotation={[0, -smootherstep(open) * 1.4, 0]}>
        <Box s={[0.88, 2.05, 0.05]} p={[0.44, 1.03, 0]} mat={M.plastic(color)} r={0.015} />
        <mesh material={M.metal("#d9c08a")} position={[0.8, 1.0, 0.04]}><sphereGeometry args={[0.03, 12, 10]} /></mesh>
      </group>
      {sign ? (
        <mesh position={[0, 2.35, 0.03]}>
          <planeGeometry args={[0.8, 0.3]} />
          <meshBasicMaterial map={tex} toneMapped={false} />
        </mesh>
      ) : null}
    </group>
  );
};

/** Ventana: cielo de día (azul), tarde (naranja) o noche (con luna). */
export const Window: React.FC<G & { time?: "dia" | "tarde" | "noche"; w?: number; h?: number }> = ({ time = "dia", w = 1.1, h = 1.2, ...g }) => {
  const sky = useCanvasTexture(256, 256, (c, W, H) => {
    const grd = c.createLinearGradient(0, 0, 0, H);
    if (time === "noche") { grd.addColorStop(0, "#0a1240"); grd.addColorStop(1, "#24306a"); }
    else if (time === "tarde") { grd.addColorStop(0, "#f29a5a"); grd.addColorStop(1, "#ffd59a"); }
    else { grd.addColorStop(0, "#5aa8ff"); grd.addColorStop(1, "#c8e6ff"); }
    c.fillStyle = grd;
    c.fillRect(0, 0, W, H);
    if (time === "noche") {
      c.fillStyle = "#fff6d8";
      c.beginPath(); c.arc(W * 0.7, H * 0.28, W * 0.09, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#24306a"; c.beginPath(); c.arc(W * 0.74, H * 0.25, W * 0.08, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#ffffff"; for (let i = 0; i < 25; i++) c.fillRect((i * 97) % W, (i * 53) % (H * 0.7), 2, 2);
    } else {
      c.fillStyle = "rgba(255,255,255,0.9)";
      for (const [x, y, r] of [[0.25, 0.3, 0.08], [0.33, 0.28, 0.1], [0.42, 0.31, 0.07], [0.7, 0.55, 0.07], [0.78, 0.53, 0.09]]) { c.beginPath(); c.arc(W * x, H * y, W * r, 0, Math.PI * 2); c.fill(); }
    }
  });
  return (
    <group {...g}>
      <mesh position={[0, 0, -0.01]}><planeGeometry args={[w, h]} /><meshBasicMaterial map={sky} toneMapped={false} /></mesh>
      <Box s={[w + 0.12, 0.06, 0.1]} p={[0, h / 2 + 0.03, 0]} mat={M.plastic("#f2f2f2")} r={0.01} />
      <Box s={[w + 0.12, 0.06, 0.16]} p={[0, -h / 2 - 0.03, 0.03]} mat={M.plastic("#f2f2f2")} r={0.01} />
      {[-1, 1].map((s) => <Box key={s} s={[0.06, h, 0.1]} p={[s * (w / 2 + 0.03), 0, 0]} mat={M.plastic("#f2f2f2")} r={0.01} />)}
      <Box s={[0.04, h, 0.06]} mat={M.plastic("#f2f2f2")} r={0.01} />
      <Box s={[w, 0.04, 0.06]} mat={M.plastic("#f2f2f2")} r={0.01} />
    </group>
  );
};

/** Reloj de pared: `hours` adelanta las manecillas (para "pasan las horas" usa hours={ramp(...) * 6}). */
export const WallClock: React.FC<G & { f?: number; hours?: number }> = ({ f = 0, hours, ...g }) => {
  const h = hours ?? f / 30 / 3600;
  const min = (h % 1) * Math.PI * 2;
  const hr = ((h % 12) / 12) * Math.PI * 2 + 3;
  return (
    <group {...g}>
      <Cyl r={0.2} h={0.04} rot={[Math.PI / 2, 0, 0]} mat={M.plastic("#f4f6fa")} seg={40} />
      <mesh material={M.plastic("#3a3f4b")} rotation={[0, 0, 0]} position={[0, 0, 0.005]}><torusGeometry args={[0.2, 0.015, 8, 40]} /></mesh>
      {Array.from({ length: 12 }, (_, i) => <Box key={i} s={[0.012, i % 3 ? 0.025 : 0.04, 0.01]} p={[Math.sin((i / 12) * Math.PI * 2) * 0.16, Math.cos((i / 12) * Math.PI * 2) * 0.16, 0.022]} rot={[0, 0, -(i / 12) * Math.PI * 2]} mat={M.plastic("#3a3f4b")} r={0.003} />)}
      <group position={[0, 0, 0.03]} rotation={[0, 0, -hr]}><Box s={[0.016, 0.1, 0.008]} p={[0, 0.045, 0]} mat={M.plastic("#22252e")} r={0.004} /></group>
      <group position={[0, 0, 0.035]} rotation={[0, 0, -min]}><Box s={[0.01, 0.15, 0.008]} p={[0, 0.07, 0]} mat={M.plastic("#c8102e")} r={0.004} /></group>
    </group>
  );
};

/** Calendario: `day` cambia el número (las hojas pasan si animas day). */
export const Calendar: React.FC<G & { day?: number; month?: string }> = ({ day = 1, month = "ENE", ...g }) => {
  const d = Math.max(1, Math.floor(day));
  const flip = clamp01(day - Math.floor(day));
  const tex = useCanvasTexture(256, 300, (c, w, h) => {
    c.fillStyle = "#ffffff"; c.fillRect(0, 0, w, h);
    c.fillStyle = "#c8102e"; c.fillRect(0, 0, w, 80);
    c.fillStyle = "#fff"; c.font = canvasFont(46); c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(month, w / 2, 42);
    c.fillStyle = "#22252e"; c.font = canvasFont(150, 900); c.fillText(String(d), w / 2, 190);
  });
  return (
    <group {...g}>
      <Box s={[0.32, 0.38, 0.02]} mat={M.plastic("#f4f6fa")} r={0.01} />
      <mesh position={[0, 0, 0.012]}><planeGeometry args={[0.3, 0.35]} /><meshBasicMaterial map={tex} /></mesh>
      {flip > 0.02 ? (
        <group position={[0, 0.175, 0.02]} rotation={[-flip * Math.PI * 0.9, 0, 0]}>
          <mesh position={[0, -0.17, 0]}><planeGeometry args={[0.3, 0.34]} /><meshStandardMaterial color="#ffffff" side={THREE.DoubleSide} /></mesh>
        </group>
      ) : null}
    </group>
  );
};

/** Celular: `ring` 0..1 vibra y muestra ondas; `text` en pantalla (ej. "911"). */
export const Phone: React.FC<G & { f?: number; ring?: number; text?: string }> = ({ f = 0, ring = 0, text = "", ...g }) => {
  const tex = useCanvasTexture(160, 320, (c, w, h) => {
    const grd = c.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, "#2a3a8a"); grd.addColorStop(1, "#5a2a8a");
    c.fillStyle = grd; c.fillRect(0, 0, w, h);
    if (text) { c.fillStyle = "#fff"; c.font = canvasFont(54, 900); c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(text, w / 2, h * 0.4); }
    c.fillStyle = "#3dd16a"; c.beginPath(); c.arc(w / 2, h * 0.8, 22, 0, Math.PI * 2); c.fill();
  });
  const shake = ring * 0.08 * Math.sin(f * 2.2);
  return (
    <group {...g}>
      <group rotation={[0, 0, shake]}>
        <Box s={[0.075, 0.15, 0.01]} mat={M.plastic("#1a1c22")} r={0.01} />
        <mesh position={[0, 0, 0.0055]}><planeGeometry args={[0.066, 0.135]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
      </group>
      {ring > 0 ? [0, 1].map((i) => <mesh key={i} position={[0.06, 0.06, 0]} rotation={[0, 0, 0.2]}><torusGeometry args={[0.03 + i * 0.025 + 0.01 * Math.sin(f * 0.5), 0.004, 6, 20, Math.PI / 2]} /><meshBasicMaterial color="#ffe08a" toneMapped={false} transparent opacity={ring} /></mesh>) : null}
    </group>
  );
};
