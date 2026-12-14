import React, { useMemo } from "react";
import * as THREE from "three";
import { clamp01, rng, smootherstep } from "../../engine/timing";
import { rimMaterial } from "../materials";
import { cached, lumpyGeometry, branchTree, treeGeometry, latheProfile } from "../geometry";
import { M } from "../mats";
import { Halo } from "../anatomy/common";

/**
 * Mundo microscópico: células, microbios, estructuras y moléculas. Escala libre (~1 unidad por pieza).
 * Usa <Showroom world="micro"> (azul) o "body" (rojo). Todas: f, position, rotation, scale.
 */
type G = { f: number; position?: [number, number, number]; rotation?: [number, number, number]; scale?: number };
const mat = (color: string, o: { rim?: string; e?: number; op?: number; rough?: number } = {}) =>
  rimMaterial({ color, rim: o.rim ?? "#ffffff", rimStrength: 0.45, rimPower: 2.6, roughness: o.rough ?? 0.35, clearcoat: 0.6, emissive: color, emissiveIntensity: o.e ?? 0.12, transparent: (o.op ?? 1) < 1, opacity: o.op ?? 1 });
const useMat = (color: string, o: Parameters<typeof mat>[1] = {}) => useMemo(() => mat(color, o), [color, o.rim, o.e, o.op, o.rough]);

// ───────────────────────────── neurona y sinapsis ─────────────────────────────
/** Neuron: soma, dendritas, axón con mielina; `fire` hace viajar un impulso (en bucle si no se da `progress`). */
export const Neuron: React.FC<G & { fire?: number; progress?: number; color?: string }> = ({ f, fire = 1, progress, color = "#7ac8ff", position, rotation, scale = 1 }) => {
  const body = useMat(color, { e: 0.25 });
  const myelin = useMat("#eef0f6", { e: 0.05 });
  const dend = useMemo(() => {
    const parts = Array.from({ length: 6 }, (_, i) => branchTree(20 + i, 3, { len: 0.28, r: 0.035, spread: 0.6, dir: new THREE.Vector3(Math.cos((i / 6) * Math.PI * 2) * 0.8, Math.sin((i / 6) * Math.PI * 2) * 0.8, 0.2).add(new THREE.Vector3(-0.5, 0, 0)).normalize(), start: new THREE.Vector3(0, 0, 0) }));
    return treeGeometry("neuron-dend", parts.flat(), 6);
  }, []);
  const term = useMemo(() => treeGeometry("neuron-term", branchTree(40, 2, { len: 0.2, r: 0.025, spread: 0.7, dir: new THREE.Vector3(1, 0, 0), start: new THREE.Vector3(1.6, 0, 0) }), 6), []);
  const p = progress ?? ((f / 40) % 1.2);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={lumpyGeometry(5, 0.12, 4)} material={body} scale={0.2} />
      <mesh geometry={dend} material={body} />
      <mesh material={body} position={[0.8, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.025, 0.03, 1.6, 10]} /></mesh>
      {Array.from({ length: 5 }, (_, i) => <mesh key={i} material={myelin} position={[0.3 + i * 0.27, 0, 0]} rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[0.06, 0.12, 6, 14]} /></mesh>)}
      <mesh geometry={term} material={body} />
      {fire > 0 && p <= 1 ? <Halo color="#ffffff" s={0.35 * fire} o={0.95} p={[p * 1.7, 0, 0.05]} /> : null}
      {fire > 0 && p <= 1 ? <Halo color={color} s={0.6 * fire} o={0.6} p={[p * 1.7, 0, 0.05]} /> : null}
    </group>
  );
};

/** Synapse: botón presináptico con vesículas que liberan neurotransmisor hacia receptores. `release` 0..1, `block` 0..1 (fármaco que bloquea la recaptura). */
export const Synapse: React.FC<G & { release?: number; block?: number; nt?: string }> = ({ f, release = 1, block = 0, nt = "#ffd84a", position, rotation, scale = 1 }) => {
  const pre = useMat("#7ac8ff", { op: 0.75 });
  const post = useMat("#b07aff", { op: 0.9 });
  const ves = useMat("#e8f4ff", { op: 0.6 });
  const ntm = useMemo(() => M.glow(nt), [nt]);
  const rec = useMat("#5affb0", { e: 0.3 });
  const drug = useMat("#ff6a8a", { e: 0.3 });
  const r = useMemo(() => rng(3), []);
  const mols = useMemo(() => Array.from({ length: 40 }, () => ({ x: (r() - 0.5) * 0.8, ph: r(), z: (r() - 0.5) * 0.5 })), [r]);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh material={pre} position={[0, 0.55, 0]} scale={[0.75, 0.5, 0.5]}><sphereGeometry args={[1, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.75]} /></mesh>
      {Array.from({ length: 9 }, (_, i) => <mesh key={i} material={ves} position={[-0.45 + (i % 5) * 0.22, 0.45 + Math.floor(i / 5) * 0.18, 0.1]} scale={0.08}><sphereGeometry args={[1, 14, 10]} /></mesh>)}
      <mesh material={post} position={[0, -0.6, 0]} scale={[1, 0.3, 0.6]}><sphereGeometry args={[1, 32, 20, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5]} /></mesh>
      {Array.from({ length: 7 }, (_, i) => <mesh key={i} material={rec} position={[-0.6 + i * 0.2, -0.32, 0.1]} scale={[0.05, 0.07, 0.05]}><sphereGeometry args={[1, 10, 8]} /></mesh>)}
      {mols.map((m, i) => {
        const c = ((f / 60 + m.ph) % 1);
        const y = 0.2 - c * 0.5;
        return release > 0 ? <mesh key={i} material={ntm} position={[m.x, y, m.z]} scale={0.022 * release}><sphereGeometry args={[1, 6, 5]} /></mesh> : null;
      })}
      {/* bloqueo de recaptura (antidepresivos): pastillitas en la bomba */}
      {block > 0 ? [-0.55, 0.55].map((x) => <mesh key={x} material={drug} position={[x, 0.08, 0.1]} scale={0.07 * block}><capsuleGeometry args={[0.5, 0.8, 6, 10]} /></mesh>) : null}
    </group>
  );
};

// ───────────────────────────── células del sistema inmune y otras ─────────────────────────────
/** ImmuneCell — kind: "neutrofilo" (núcleo lobulado) | "macrofago" (seudópodos; `engulf` 0..1 se come una bacteria) | "linfocito_t" | "linfocito_b". */
export const ImmuneCell: React.FC<G & { kind?: "neutrofilo" | "macrofago" | "linfocito_t" | "linfocito_b"; engulf?: number }> = ({ f, kind = "macrofago", engulf = 0, position, rotation, scale = 1 }) => {
  const colors = { neutrofilo: "#bfe0ff", macrofago: "#ffb0c8", linfocito_t: "#8ad8ff", linfocito_b: "#c8a8ff" };
  const mem = useMat(colors[kind], { op: 0.6, e: 0.15 });
  const nuc = useMat("#6a3fc8", { e: 0.3 });
  const geo = lumpyGeometry(kind === "macrofago" ? 33 : 12, kind === "macrofago" ? 0.25 : 0.08, 5);
  const bug = useMat("#6ad86a", { e: 0.2 });
  const w = 1 + 0.03 * Math.sin(f * 0.07);
  const e = smootherstep(engulf);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={geo} material={mem} scale={[0.5 * w, 0.5 / w, 0.5]} />
      {kind === "neutrofilo" ? [-0.12, 0, 0.12].map((x, i) => <mesh key={i} material={nuc} position={[x, 0.03 * (i % 2), 0]} scale={0.09}><sphereGeometry args={[1, 14, 10]} /></mesh>) : <mesh material={nuc} scale={kind.startsWith("linfocito") ? 0.33 : 0.2}><icosahedronGeometry args={[1, 3]} /></mesh>}
      {kind === "macrofago"
        ? Array.from({ length: 5 }, (_, i) => {
            const a = (i / 5) * Math.PI * 2 + 0.3;
            return <mesh key={i} material={mem} position={[Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0]} rotation={[0, 0, a - Math.PI / 2]} scale={[0.08, 0.25 + 0.05 * Math.sin(f * 0.1 + i), 0.08]}><capsuleGeometry args={[1, 1, 6, 10]} /></mesh>;
          })
        : null}
      {kind === "linfocito_b" ? Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return <group key={i} position={[Math.cos(a) * 0.52, Math.sin(a) * 0.52, 0]} rotation={[0, 0, a - Math.PI / 2]} scale={0.06}><Antibody f={f} /></group>; }) : null}
      {kind === "macrofago" && engulf > 0 ? <mesh material={bug} position={[0.9 - 0.9 * e, 0, 0]} scale={0.1 * (1 - 0.5 * e)}><capsuleGeometry args={[0.5, 1, 6, 10]} /></mesh> : null}
    </group>
  );
};

/** Antibody (Y). */
export const Antibody: React.FC<G & { color?: string }> = ({ color = "#ffd84a", position, rotation, scale = 1 }) => {
  const m = useMat(color, { e: 0.3 });
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh material={m} position={[0, -0.4, 0]}><capsuleGeometry args={[0.15, 0.6, 6, 10]} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} material={m} position={[s * 0.3, 0.3, 0]} rotation={[0, 0, -s * 0.7]}><capsuleGeometry args={[0.15, 0.6, 6, 10]} /></mesh>)}
    </group>
  );
};

/** FatCell (adipocito) que crece con `fill` 0..1. */
export const FatCell: React.FC<G & { fill?: number }> = ({ f, fill = 0.5, position, rotation, scale = 1 }) => {
  const mem = useMat("#ffe8a0", { op: 0.45 });
  const lip = useMat("#f2c84a", { e: 0.2 });
  const s = 0.55 + 0.45 * smootherstep(fill);
  return (
    <group position={position} rotation={rotation} scale={(scale ?? 1) * s}>
      <mesh material={mem} scale={0.55}><sphereGeometry args={[1, 32, 24]} /></mesh>
      <mesh material={lip} scale={0.5 * (0.6 + 0.4 * fill)}><sphereGeometry args={[1, 32, 24]} /></mesh>
      <mesh material={M.tissue("#6a3fc8")} position={[0.42, 0.25, 0.1]} scale={[0.06, 0.1, 0.05]}><sphereGeometry args={[1, 10, 8]} /></mesh>
      {void f}
    </group>
  );
};

/** CancerCell: forma irregular que se divide rápido (`divide` 0..1) y atrae vasos. */
export const CancerCell: React.FC<G & { divide?: number }> = ({ f, divide = 0, position, rotation, scale = 1 }) => {
  const mem = useMat("#c84a8a", { op: 0.85, e: 0.25 });
  const nuc = useMat("#3a0a4a", { e: 0.2 });
  const d = smootherstep(divide);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.32 * d, 0, 0]}>
          <mesh geometry={lumpyGeometry(s > 0 ? 61 : 62, 0.35, 5)} material={mem} scale={0.45 * (1 - 0.15 * d)} rotation={[0, f * 0.01 * s, 0]} />
          <mesh geometry={lumpyGeometry(s > 0 ? 63 : 64, 0.25, 4)} material={nuc} scale={0.2} />
        </group>
      ))}
      <Halo color="#ff5aa8" s={1.5} o={0.2 + 0.1 * Math.sin(f * 0.15)} />
    </group>
  );
};

// ───────────────────────────── microbios ─────────────────────────────
/** Bacterium — shape: "bacilo" | "coco" | "espiral" | "estafilococo" (racimo) | "estreptococo" (cadena). `divide` 0..1, `resistant` 0..1 (escudo). */
export const Bacterium: React.FC<G & { shape?: "bacilo" | "coco" | "espiral" | "estafilococo" | "estreptococo"; color?: string; divide?: number; resistant?: number; flagella?: boolean }> = ({ f, shape = "bacilo", color = "#6ad86a", divide = 0, resistant = 0, flagella = true, position, rotation, scale = 1 }) => {
  const m = useMat(color, { e: 0.2 });
  const shield = useMat("#7ae8ff", { op: 0.3, e: 0.5 });
  const flag = useMemo(() => cached(`flag`, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 12 }, (_, i) => new THREE.Vector3(-i * 0.06, 0.04 * Math.sin(i * 1.4), 0.04 * Math.cos(i * 1.4)))), 40, 0.008, 5, false)), []);
  const d = smootherstep(divide);
  const body = (() => {
    switch (shape) {
      case "coco":
        return <mesh material={m} scale={0.25}><sphereGeometry args={[1, 24, 18]} /></mesh>;
      case "espiral":
        return <mesh material={m} rotation={[0, 0, Math.PI / 2]}><primitive object={cached("spiro", () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 30 }, (_, i) => new THREE.Vector3(0.08 * Math.cos(i * 0.9), -0.5 + i * 0.035, 0.08 * Math.sin(i * 0.9)))), 120, 0.035, 8, false))} attach="geometry" /></mesh>;
      case "estafilococo":
        return <group>{Array.from({ length: 9 }, (_, i) => <mesh key={i} material={m} position={[Math.cos(i * 2.4) * 0.18 * Math.sqrt(i / 9), Math.sin(i * 2.4) * 0.18 * Math.sqrt(i / 9), (i % 3) * 0.06]} scale={0.1}><sphereGeometry args={[1, 16, 12]} /></mesh>)}</group>;
      case "estreptococo":
        return <group>{Array.from({ length: 7 }, (_, i) => <mesh key={i} material={m} position={[-0.42 + i * 0.14, 0.05 * Math.sin(i + f * 0.05), 0]} scale={0.07}><sphereGeometry args={[1, 14, 10]} /></mesh>)}</group>;
      default:
        return (
          <group>
            {[-1, 1].map((s) => (
              <mesh key={s} material={m} position={[s * 0.18 * d, 0, 0]} rotation={[0, 0, Math.PI / 2]} scale={d > 0 ? [1, 0.6 + 0.4 * (1 - d), 1] : 1}>
                <capsuleGeometry args={[0.13, 0.35 * (d > 0 ? 0.55 : 1), 8, 16]} />
              </mesh>
            ))}
          </group>
        );
    }
  })();
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {body}
      {flagella && (shape === "bacilo" || shape === "espiral")
        ? [0, 1, 2].map((i) => <mesh key={i} geometry={flag} material={m} position={[-0.3, 0, 0]} rotation={[0.3 * Math.sin(f * 0.4 + i * 2), (i - 1) * 0.5, 0.3 * Math.cos(f * 0.4 + i)]} />)
        : null}
      {resistant > 0 ? <mesh material={shield} scale={[0.42 * resistant, 0.3 * resistant, 0.3 * resistant]}><sphereGeometry args={[1, 24, 16]} /></mesh> : null}
    </group>
  );
};

/** Virus — kind: "gripe" | "corona" | "vih" | "herpes" | "rotavirus" | "generico". `attach` 0..1 (se pega), `inject` 0..1 (suelta su material genético). */
export const Virus: React.FC<G & { kind?: "gripe" | "corona" | "vih" | "herpes" | "rotavirus" | "generico"; inject?: number }> = ({ f, kind = "corona", inject = 0, position, rotation, scale = 1 }) => {
  const cfg = {
    gripe: { body: "#8ad8a8", spike: "#ffd84a", n: 60, len: 0.1, head: 0.025 },
    corona: { body: "#b8c8d8", spike: "#e84a4a", n: 40, len: 0.13, head: 0.045 },
    vih: { body: "#f2a85a", spike: "#7a4aff", n: 24, len: 0.08, head: 0.04 },
    herpes: { body: "#c8a0ff", spike: "#ffffff", n: 70, len: 0.05, head: 0.02 },
    rotavirus: { body: "#ffb0c8", spike: "#ff6a9a", n: 50, len: 0.06, head: 0.03 },
    generico: { body: "#7ac8ff", spike: "#ffffff", n: 40, len: 0.1, head: 0.03 },
  }[kind];
  const body = useMat(cfg.body, { e: 0.2 });
  const sp = useMat(cfg.spike, { e: 0.35 });
  const rna = useMat("#ffe86a", { e: 0.6 });
  const pts = useMemo(() => Array.from({ length: cfg.n }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / cfg.n;
    const r = Math.sqrt(1 - y * y);
    const a = i * 2.39996;
    const dv = new THREE.Vector3(r * Math.cos(a), y, r * Math.sin(a));
    return { d: dv, q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dv) };
  }), [cfg.n]);
  const rnaGeo = useMemo(() => cached("rna", () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 24 }, (_, i) => new THREE.Vector3(0.1 * Math.sin(i * 1.1), -i * 0.04, 0.1 * Math.cos(i * 1.7)))), 80, 0.012, 6, false)), []);
  const inj = smootherstep(inject);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={kind === "herpes" ? cached("ico-virus", () => new THREE.IcosahedronGeometry(0.3, 0)) : lumpyGeometry(17, 0.04, 4)} material={body} scale={kind === "herpes" ? 1 : 0.3} rotation={[f * 0.004, f * 0.006, 0]} />
      {pts.map((p, i) => (
        <group key={i} position={p.d.clone().multiplyScalar(0.3)} quaternion={p.q}>
          <mesh material={sp} position={[0, cfg.len / 2, 0]}><cylinderGeometry args={[0.008, 0.012, cfg.len, 6]} /></mesh>
          <mesh material={sp} position={[0, cfg.len, 0]} scale={cfg.head}><sphereGeometry args={[1, 8, 6]} /></mesh>
        </group>
      ))}
      {inj > 0 ? <mesh geometry={rnaGeo} material={rna} position={[0, -0.28 - 0.3 * inj, 0]} scale={[1, inj, 1]} /> : null}
    </group>
  );
};

/** Fungus: hifas ramificadas + levaduras gemando. */
export const Fungus: React.FC<G> = ({ f, position, rotation, scale = 1 }) => {
  const m = useMat("#e8e0a8", { e: 0.15 });
  const hy = useMemo(() => treeGeometry("hyphae", branchTree(77, 4, { len: 0.3, r: 0.03, spread: 0.5, dir: new THREE.Vector3(0.3, 1, 0), start: new THREE.Vector3(0, -0.6, 0), children: 2, shrink: 0.85 }), 6), []);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={hy} material={m} />
      {[0, 1, 2].map((i) => <group key={i} position={[0.5, -0.3 + i * 0.3, 0]}><mesh material={m} scale={0.1}><sphereGeometry args={[1, 14, 10]} /></mesh><mesh material={m} position={[0.1, 0.05, 0]} scale={0.05 + 0.02 * Math.sin(f * 0.05 + i)}><sphereGeometry args={[1, 10, 8]} /></mesh></group>)}
    </group>
  );
};

/** Parasite — kind: "piojo" | "acaro" (ácaro del polvo) | "lombriz" | "giardia". */
export const Parasite: React.FC<G & { kind?: "piojo" | "acaro" | "lombriz" | "giardia" }> = ({ f, kind = "acaro", position, rotation, scale = 1 }) => {
  const m = useMat(kind === "lombriz" ? "#f0b0a0" : kind === "giardia" ? "#a8e0f0" : "#d8c0a0", { e: 0.12, rough: 0.5 });
  if (kind === "lombriz") {
    const g = cached("worm", () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 10 }, (_, i) => new THREE.Vector3(-0.6 + i * 0.13, 0.08 * Math.sin(i), 0))), 60, 0.06, 10, false));
    return <mesh geometry={g} material={m} position={position} rotation={[(rotation?.[0] ?? 0), (rotation?.[1] ?? 0), (rotation?.[2] ?? 0) + 0.1 * Math.sin(f * 0.1)]} scale={scale} />;
  }
  if (kind === "giardia") {
    return (
      <group position={position} rotation={rotation} scale={scale}>
        <mesh material={m} scale={[0.25, 0.35, 0.1]}><sphereGeometry args={[1, 24, 16]} /></mesh>
        {[-1, 1].map((s) => <mesh key={s} material={M.glow("#1a3a6a")} position={[s * 0.08, 0.12, 0.09]} scale={0.05}><sphereGeometry args={[1, 10, 8]} /></mesh>)}
        {[0, 1, 2, 3].map((i) => <mesh key={i} material={m} position={[(i - 1.5) * 0.08, -0.45, 0]} rotation={[0, 0, 0.2 * Math.sin(f * 0.3 + i)]}><cylinderGeometry args={[0.006, 0.006, 0.3, 4]} /></mesh>)}
      </group>
    );
  }
  // piojo / ácaro: cuerpo + 6/8 patas
  const legs = kind === "piojo" ? 6 : 8;
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={lumpyGeometry(kind === "piojo" ? 81 : 82, 0.08, 4)} material={m} scale={kind === "piojo" ? [0.2, 0.32, 0.12] : [0.3, 0.3, 0.18]} />
      <mesh material={m} position={[0, kind === "piojo" ? 0.36 : 0.32, 0]} scale={0.09}><sphereGeometry args={[1, 12, 10]} /></mesh>
      {Array.from({ length: legs }, (_, i) => {
        const s = i % 2 ? 1 : -1;
        const y = 0.15 - Math.floor(i / 2) * (0.3 / (legs / 2));
        return <mesh key={i} material={m} position={[s * 0.25, y, 0]} rotation={[0, 0, s * (1.1 + 0.15 * Math.sin(f * 0.3 + i))]}><capsuleGeometry args={[0.02, 0.2, 4, 6]} /></mesh>;
      })}
    </group>
  );
};

/** Pollen: grano con espinas (alergias). */
export const Pollen: React.FC<G & { color?: string }> = ({ f, color = "#ffd84a", position, rotation, scale = 1 }) => {
  const m = useMat(color, { e: 0.3 });
  const spikes = useMemo(() => Array.from({ length: 50 }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / 50, r = Math.sqrt(1 - y * y), a = i * 2.39996; const d = new THREE.Vector3(r * Math.cos(a), y, r * Math.sin(a)); return { d, q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d) }; }), []);
  return (
    <group position={position} rotation={[(rotation?.[0] ?? 0) + f * 0.005, (rotation?.[1] ?? 0) + f * 0.008, 0]} scale={scale}>
      <mesh geometry={lumpyGeometry(91, 0.05, 4)} material={m} scale={0.3} />
      {spikes.map((s, i) => <mesh key={i} material={m} position={s.d.clone().multiplyScalar(0.31)} quaternion={s.q}><coneGeometry args={[0.025, 0.08, 6]} /></mesh>)}
    </group>
  );
};

// ───────────────────────────── estructuras ─────────────────────────────
/** Alveolus: racimo de sacos con capilares; O2 entra y CO2 sale. `damage` 0..1 (enfisema: sacos rotos/fusionados), `fluid` 0..1 (neumonía). */
export const Alveolus: React.FC<G & { damage?: number; fluid?: number }> = ({ f, damage = 0, fluid = 0, position, rotation, scale = 1 }) => {
  const sac = useMat("#f2a8b8", { op: 0.75, e: 0.1 });
  const cap = useMat("#d8303e", { e: 0.2 });
  const o2 = useMemo(() => M.glow("#7ac8ff"), []);
  const co2 = useMemo(() => M.glow("#b8b8b8"), []);
  const fl = useMemo(() => M.liquid("#f0e08a", 0.75), []);
  const sacs = useMemo(() => { const r = rng(4); return Array.from({ length: 14 }, (_, i) => ({ p: new THREE.Vector3(Math.cos(i * 2.4) * 0.35 * Math.sqrt(i / 14), 0.3 + (r() - 0.5) * 0.4, Math.sin(i * 2.4) * 0.35 * Math.sqrt(i / 14)), s: 0.15 + r() * 0.05 })); }, []);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh material={sac} position={[0, -0.25, 0]}><cylinderGeometry args={[0.06, 0.08, 0.5, 12]} /></mesh>
      {sacs.map((s, i) => (
        <group key={i} position={s.p}>
          <mesh material={sac} scale={s.s * (damage > 0 && i % 3 === 0 ? 1 + 0.8 * damage : 1)}><sphereGeometry args={[1, 18, 14]} /></mesh>
          {fluid > 0 && i % 2 === 0 ? <mesh material={fl} scale={s.s * 0.9 * fluid}><sphereGeometry args={[1, 14, 10]} /></mesh> : null}
        </group>
      ))}
      <mesh material={cap} rotation={[0.3, 0, 0.2]}><torusGeometry args={[0.38, 0.02, 8, 40]} /></mesh>
      <mesh material={cap} rotation={[1.2, 0.4, 0]} position={[0, 0.3, 0]}><torusGeometry args={[0.32, 0.02, 8, 40]} /></mesh>
      {Array.from({ length: 10 }, (_, i) => {
        const c = ((f / 50 + i / 10) % 1);
        const a = i * 0.63;
        return (
          <group key={i}>
            <mesh material={o2} position={[Math.cos(a) * 0.4 * (1 - c), 0.3 + 0.4 * (1 - c), Math.sin(a) * 0.4 * (1 - c)]} scale={0.022 * (1 - fluid)}><sphereGeometry args={[1, 8, 6]} /></mesh>
            <mesh material={co2} position={[Math.cos(a + 1) * 0.4 * c, 0.3 + 0.4 * c, Math.sin(a + 1) * 0.4 * c]} scale={0.02}><sphereGeometry args={[1, 8, 6]} /></mesh>
          </group>
        );
      })}
    </group>
  );
};

/** IntestinalVilli: vellosidades que absorben (partículas que entran) y microbiota. `damage` 0..1 (celiaquía: se aplanan). */
export const IntestinalVilli: React.FC<G & { damage?: number }> = ({ f, damage = 0, position, rotation, scale = 1 }) => {
  const m = useMat("#f0a0a8", { e: 0.12 });
  const nut = useMemo(() => M.glow("#ffe86a"), []);
  const bugs = useMat("#7ad8a8", { e: 0.2 });
  const h = 1 - 0.75 * smootherstep(damage);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh material={m} position={[0, -0.05, 0]} scale={[1.2, 0.1, 0.8]}><boxGeometry args={[1, 1, 1]} /></mesh>
      {Array.from({ length: 20 }, (_, i) => {
        const x = -0.5 + (i % 5) * 0.25, z = -0.3 + Math.floor(i / 5) * 0.2;
        return <mesh key={i} material={m} position={[x, 0.2 * h, z]} scale={[1, h, 1]}><capsuleGeometry args={[0.05, 0.35, 6, 10]} /></mesh>;
      })}
      {Array.from({ length: 12 }, (_, i) => { const c = ((f / 60 + i / 12) % 1); return <mesh key={i} material={nut} position={[-0.5 + (i % 5) * 0.25, 0.7 - c * 0.6, -0.3 + (i % 4) * 0.2]} scale={0.018}><sphereGeometry args={[1, 6, 5]} /></mesh>; })}
      {Array.from({ length: 8 }, (_, i) => <mesh key={`b${i}`} material={bugs} position={[-0.55 + i * 0.16, 0.55 + 0.05 * Math.sin(f * 0.05 + i), 0.35]} rotation={[0, 0, i]}><capsuleGeometry args={[0.02, 0.06, 4, 6]} /></mesh>)}
    </group>
  );
};

/** Cilia: tapete de cilios que barre el moco; `smoke` 0..1 los paraliza (fumar). */
export const Cilia: React.FC<G & { smoke?: number }> = ({ f, smoke = 0, position, rotation, scale = 1 }) => {
  const m = useMat("#f0b8c8", { e: 0.1 });
  const mucus = useMemo(() => M.liquid("#e8e08a", 0.8), []);
  const smk = useMemo(() => M.glow("#6a6a72"), []);
  const k = 1 - smootherstep(smoke);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh material={m} position={[0, -0.05, 0]} scale={[1.4, 0.1, 0.6]}><boxGeometry args={[1, 1, 1]} /></mesh>
      {Array.from({ length: 40 }, (_, i) => {
        const x = -0.65 + (i % 10) * 0.145, z = -0.22 + Math.floor(i / 10) * 0.15;
        const b = Math.sin(f * 0.35 - x * 6) * 0.5 * k + (1 - k) * 0.9;
        return <mesh key={i} material={m} position={[x, 0, z]} rotation={[0, 0, b]}><capsuleGeometry args={[0.012, 0.22, 4, 6]} /></mesh>;
      })}
      {Array.from({ length: 6 }, (_, i) => <mesh key={i} material={mucus} position={[((i * 0.4 + f * 0.01 * k) % 1.4) - 0.7, 0.28, -0.1 + (i % 3) * 0.1]} scale={[0.12, 0.05, 0.1]}><sphereGeometry args={[1, 12, 8]} /></mesh>)}
      {smoke > 0 ? Array.from({ length: 14 }, (_, i) => <mesh key={`s${i}`} material={smk} position={[-0.6 + i * 0.09, 0.35 + 0.05 * Math.sin(i + f * 0.05), 0.1]} scale={0.03 * smoke}><sphereGeometry args={[1, 6, 5]} /></mesh>) : null}
    </group>
  );
};

/** Nephron (filtro del riñón): glomérulo + túbulo; la sangre entra, sale orina amarilla. `damage` 0..1. */
export const Nephron: React.FC<G & { damage?: number }> = ({ f, damage = 0, position, rotation, scale = 1 }) => {
  const tub = useMat("#f0c0a0", { e: 0.1 });
  const glo = useMat("#d8303e", { e: 0.25 });
  const urine = useMemo(() => M.glow("#ffe46a"), []);
  const pts = useMemo(() => [[-0.4, 0.4, 0], [-0.1, 0.5, 0], [0.2, 0.3, 0], [0.1, 0.0, 0], [0.15, -0.5, 0], [0.3, -0.6, 0], [0.4, -0.1, 0], [0.55, 0.3, 0], [0.7, -0.7, 0]].map((p) => new THREE.Vector3(...(p as [number, number, number]))), []);
  const curve = useMemo(() => new THREE.CatmullRomCurve3(pts), [pts]);
  const g = useMemo(() => cached("nephron", () => new THREE.TubeGeometry(curve, 100, 0.045, 10, false)), [curve]);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={lumpyGeometry(101, 0.2, 4)} material={glo} position={[-0.45, 0.4, 0]} scale={0.14} />
      <mesh material={tub} position={[-0.45, 0.4, 0]} scale={0.2}><sphereGeometry args={[1, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.7]} /></mesh>
      <mesh geometry={g} material={tub} />
      {damage < 1 ? Array.from({ length: 8 }, (_, i) => { const c = ((f / 80 + i / 8) % 1); return <mesh key={i} material={urine} position={curve.getPointAt(c)} scale={0.025 * (1 - damage)}><sphereGeometry args={[1, 6, 5]} /></mesh>; }) : null}
    </group>
  );
};

// ───────────────────────────── moléculas y partículas ─────────────────────────────
/** DNA: doble hélice; `unzip` 0..1 separa las hebras. */
export const DNA: React.FC<G & { unzip?: number; turns?: number }> = ({ f, unzip = 0, turns = 3, position, rotation, scale = 1 }) => {
  const a = useMat("#5a8cff", { e: 0.2 });
  const b = useMat("#ff6a8a", { e: 0.2 });
  const pairs = useMemo(() => ["#ffd84a", "#5ad08a", "#ff9a3a", "#b07aff"].map((c) => mat(c, { e: 0.2 })), []);
  const n = turns * 10;
  const u = smootherstep(unzip);
  return (
    <group position={position} rotation={[(rotation?.[0] ?? 0), (rotation?.[1] ?? 0) + f * 0.01, rotation?.[2] ?? 0]} scale={scale}>
      {Array.from({ length: n }, (_, i) => {
        const y = -1 + (i / (n - 1)) * 2;
        const t = (i / 10) * Math.PI * 2;
        const open = u * clamp01((n - i) / n * 2);
        const pa = new THREE.Vector3(Math.cos(t) * (0.25 + 0.3 * open), y, Math.sin(t) * 0.25);
        const pb = new THREE.Vector3(Math.cos(t + Math.PI) * (0.25 + 0.3 * open), y, Math.sin(t + Math.PI) * 0.25);
        return (
          <group key={i}>
            <mesh material={a} position={pa} scale={0.05}><sphereGeometry args={[1, 10, 8]} /></mesh>
            <mesh material={b} position={pb} scale={0.05}><sphereGeometry args={[1, 10, 8]} /></mesh>
            {open < 0.5 ? <mesh material={pairs[i % 4]} position={pa.clone().lerp(pb, 0.5)} quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), pb.clone().sub(pa).normalize())} scale={[1, 1 - open, 1]}><cylinderGeometry args={[0.018, 0.018, 0.48, 6]} /></mesh> : null}
          </group>
        );
      })}
    </group>
  );
};

/** Chromosome (X). */
export const Chromosome: React.FC<G & { color?: string }> = ({ f, color = "#b07aff", position, rotation, scale = 1 }) => {
  const m = useMat(color, { e: 0.2 });
  return (
    <group position={position} rotation={[(rotation?.[0] ?? 0), (rotation?.[1] ?? 0) + f * 0.01, rotation?.[2] ?? 0]} scale={scale}>
      {[-1, 1].map((s) => <mesh key={s} material={m} rotation={[0, 0, s * 0.35]}><capsuleGeometry args={[0.12, 0.9, 8, 16]} /></mesh>)}
      <mesh material={M.glow("#ffe86a")} scale={0.09}><sphereGeometry args={[1, 12, 10]} /></mesh>
    </group>
  );
};

/** Receptor de insulina (cerradura) + Insulin (llave) + Glucose (hexágono): `bind` 0..1 la llave entra y la puerta deja pasar glucosa; `resistance` 0..1 la cerradura no abre (diabetes tipo 2). */
export const InsulinLock: React.FC<G & { bind?: number; resistance?: number }> = ({ f, bind = 0, resistance = 0, position, rotation, scale = 1 }) => {
  const mem = useMat("#f2a8c0", { op: 0.8 });
  const rec = useMat("#5ad08a", { e: 0.25 });
  const ins = useMat("#ffd84a", { e: 0.35 });
  const glu = useMat("#7ac8ff", { e: 0.3 });
  const b = smootherstep(bind);
  const open = b * (1 - resistance);
  const hex = useMemo(() => cached("hex", () => { const g = new THREE.CylinderGeometry(0.08, 0.08, 0.03, 6); g.rotateX(Math.PI / 2); return g; }), []);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh material={mem} position={[0, -0.4, 0]} scale={[1.6, 0.12, 0.8]}><boxGeometry args={[1, 1, 1]} /></mesh>
      <group position={[-0.3, -0.28, 0]}>
        <mesh material={rec} position={[-0.07, 0.15, 0]}><boxGeometry args={[0.06, 0.3, 0.1]} /></mesh>
        <mesh material={rec} position={[0.07, 0.15, 0]}><boxGeometry args={[0.06, 0.3, 0.1]} /></mesh>
        <mesh material={ins} position={[0, 0.55 - 0.3 * b, 0]} rotation={[0, 0, Math.PI]}><coneGeometry args={[0.06, 0.18, 4]} /></mesh>
      </group>
      {/* canal de glucosa */}
      <mesh material={rec} position={[0.35, -0.4, 0]} scale={[1, 1, 1]}><torusGeometry args={[0.1 + 0.05 * open, 0.03, 8, 20]} /></mesh>
      {Array.from({ length: 8 }, (_, i) => {
        const c = ((f / 60 + i / 8) % 1);
        const y = 0.6 - c * (open > 0.5 ? 1.6 : 0.8);
        const stuck = open < 0.5 && y < -0.2;
        return <mesh key={i} geometry={hex} material={glu} position={[0.35 + (stuck ? (i % 3 - 1) * 0.12 : 0.05 * Math.sin(i)), stuck ? -0.2 + (i % 2) * 0.1 : y, 0]} rotation={[0, 0, i]} />;
      })}
    </group>
  );
};

/** LipoParticle — LDL (grande, amarillo, "malo") o HDL (pequeño, azul, "bueno"). */
export const LipoParticle: React.FC<G & { kind?: "ldl" | "hdl" }> = ({ f, kind = "ldl", position, rotation, scale = 1 }) => {
  const shell = useMat(kind === "ldl" ? "#f2c84a" : "#7ac8ff", { op: 0.65, e: 0.2 });
  const core = useMat(kind === "ldl" ? "#d8902a" : "#3a6ad8", { e: 0.3 });
  const s = kind === "ldl" ? 0.3 : 0.18;
  return (
    <group position={position} rotation={[f * 0.01, f * 0.013, 0]} scale={scale}>
      <mesh material={shell} scale={s}><icosahedronGeometry args={[1, 3]} /></mesh>
      <mesh material={core} scale={s * 0.6}><icosahedronGeometry args={[1, 2]} /></mesh>
      {Array.from({ length: 12 }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / 12, r = Math.sqrt(1 - y * y), a = i * 2.39996; return <mesh key={i} material={core} position={[r * Math.cos(a) * s, y * s, r * Math.sin(a) * s]} scale={s * 0.12}><sphereGeometry args={[1, 8, 6]} /></mesh>; })}
    </group>
  );
};

/** Crystal — kind: "urato" (agujas, gota) | "calculo" (piedra de riñón) | "colesterol" (placas planas). */
export const Crystal: React.FC<G & { kind?: "urato" | "calculo" | "colesterol" }> = ({ f, kind = "urato", position, rotation, scale = 1 }) => {
  const m = useMemo(() => new THREE.MeshPhysicalMaterial({ color: kind === "urato" ? "#e8f0ff" : kind === "calculo" ? "#d8b86a" : "#f2e8c8", roughness: kind === "calculo" ? 0.9 : 0.1, transmission: 0, clearcoat: 1, emissive: kind === "urato" ? "#4a5aa8" : "#000", emissiveIntensity: 0.3, flatShading: true }), [kind]);
  const r = useMemo(() => rng(kind.length * 13), [kind]);
  const items = useMemo(() => Array.from({ length: kind === "calculo" ? 1 : 14 }, () => ({ rot: [r() * 3, r() * 3, r() * 3] as [number, number, number], p: [(r() - 0.5) * 0.4, (r() - 0.5) * 0.4, (r() - 0.5) * 0.4] as [number, number, number] })), [r, kind]);
  return (
    <group position={position} rotation={[(rotation?.[0] ?? 0), (rotation?.[1] ?? 0) + f * 0.008, 0]} scale={scale}>
      {kind === "calculo" ? <mesh material={m} scale={0.35}><dodecahedronGeometry args={[1, 1]} /></mesh> : items.map((it, i) => (
        <mesh key={i} material={m} position={it.p} rotation={it.rot} scale={kind === "urato" ? [0.025, 0.4, 0.025] : [0.18, 0.02, 0.14]}>
          {kind === "urato" ? <octahedronGeometry args={[1, 0]} /> : <boxGeometry args={[1, 1, 1]} />}
        </mesh>
      ))}
    </group>
  );
};

/** Particles: nube de partículas de un tipo (ácido H+, toxina, O2, CO2, glucosa...) que flota. */
export const Particles: React.FC<G & { kind?: "acido" | "toxina" | "o2" | "co2" | "glucosa" | "agua"; n?: number; spread?: number }> = ({ f, kind = "acido", n = 30, spread = 1, position, rotation, scale = 1 }) => {
  const color = { acido: "#c8ff3a", toxina: "#a84aff", o2: "#7ac8ff", co2: "#b8b8c8", glucosa: "#ffd84a", agua: "#9fd4ff" }[kind];
  const m = useMemo(() => M.glow(color), [color]);
  const r = useMemo(() => rng(kind.length * 7), [kind]);
  const pts = useMemo(() => Array.from({ length: n }, () => ({ p: [(r() - 0.5) * spread, (r() - 0.5) * spread, (r() - 0.5) * spread * 0.5] as [number, number, number], ph: r() * 10 })), [r, n, spread]);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {pts.map((p, i) => <mesh key={i} material={m} position={[p.p[0] + 0.03 * Math.sin(f * 0.05 + p.ph), p.p[1] + 0.03 * Math.cos(f * 0.04 + p.ph), p.p[2]]} scale={kind === "co2" || kind === "o2" ? 0.025 : 0.02}>{kind === "toxina" ? <octahedronGeometry args={[1, 0]} /> : <sphereGeometry args={[1, 8, 6]} />}</mesh>)}
      <Halo color={color} s={spread * 1.4} o={0.15} />
    </group>
  );
};

/** DrugDissolve: pastilla que se disuelve (`t` 0..1) en partículas que viajan hacia +x (absorción). */
export const DrugDissolve: React.FC<G & { t?: number; color?: string }> = ({ f, t = 0, color = "#ff6a8a", position, rotation, scale = 1 }) => {
  const pill = useMat("#f4f4f6", { e: 0.05 });
  const p2 = useMat(color, { e: 0.2 });
  const dot = useMemo(() => M.glow(color), [color]);
  const k = smootherstep(t);
  const geo = useMemo(() => latheProfile([[0.0001, -0.12], [0.3, -0.1], [0.35, 0], [0.3, 0.1], [0.0001, 0.12]], 32, 16), []);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={geo} material={k < 0.5 ? pill : p2} scale={1 - k} rotation={[Math.PI / 2, 0, f * 0.01]} />
      {Array.from({ length: 30 }, (_, i) => { const c = clamp01(k * 1.3 - (i / 30) * 0.3); const a = i * 2.4; return c > 0 ? <mesh key={i} material={dot} position={[c * (0.4 + (i % 5) * 0.25), Math.sin(a) * 0.3 * c, Math.cos(a) * 0.3 * c]} scale={0.025}><sphereGeometry args={[1, 6, 5]} /></mesh> : null; })}
    </group>
  );
};
