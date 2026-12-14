import React, { useMemo } from "react";
import * as THREE from "three";
import { clamp01, rng, smootherstep } from "../../engine/timing";
import { cached, metaballs, noise3, latheProfile, branchTree, treeGeometry } from "../geometry";
import { shapedTube } from "../Gut";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { M } from "../mats";
import { useTissue, tint, useClipping, cutPlane, Halo, Specks } from "./common";
import type { OrganProps } from "./common";

/**
 * Órganos procedurales (escala ~1 unidad = órgano completo, centrados en el origen, de frente a +z).
 * Todos aceptan OrganProps: f, highlight, pathology, level (0..1), cutaway (0..1), position, rotation, scale.
 */

// ── superficie con surcos (cerebro): desplaza hacia adentro con |ruido| → crestas y valles ──
const sulci = (g: THREE.BufferGeometry, amp: number, freq: number, seed: number) => {
  const out = g.clone();
  const n = noise3(seed);
  const p = out.attributes.position as THREE.BufferAttribute;
  out.computeVertexNormals();
  const nr = out.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    // surcos = líneas donde el ruido cruza cero (estrechas), más una ondulación suave de giros
    const v = Math.abs(n.noise3d(x * freq, y * freq, z * freq));
    const groove = 1 - Math.min(1, v / 0.13);
    const d = -amp * groove * groove * (3 - 2 * groove) + 0.25 * amp * n.noise3d(x * freq * 0.5, y * freq * 0.5, z * freq * 0.5);
    p.setXYZ(i, x + nr.getX(i) * d, y + nr.getY(i) * d, z + nr.getZ(i) * d);
  }
  out.computeVertexNormals();
  return out;
};

const ellipsoid = (rx: number, ry: number, rz: number, detail = 6) => {
  // vértices compartidos: si no, las normales salen planas y la superficie se ve facetada
  const g = mergeVertices(new THREE.IcosahedronGeometry(1, detail).deleteAttribute("normal").deleteAttribute("uv"));
  g.scale(rx, ry, rz);
  g.computeVertexNormals();
  return g;
};

// ───────────────────────────── CEREBRO ─────────────────────────────
/** Lóbulos: frontal (azul), parietal (amarillo), temporal (verde), occipital (morado), cerebelo (rosa). */
const LOBE_COLORS = { frontal: "#5a8cff", parietal: "#ffd04a", temporal: "#5ad08a", occipital: "#b07aff" };
type Lobe = keyof typeof LOBE_COLORS | "cerebelo";

/**
 * Brain — pathology: "migrana" (onda de luz que recorre la corteza) | "evc" (zona oscura + coágulo) |
 * "convulsion" (destellos eléctricos) | "demencia" (se encoge, surcos más abiertos). `lobes` colorea los lóbulos.
 * `glowLobe` enciende uno ("frontal"...).
 */
export const Brain: React.FC<OrganProps & { lobes?: number; glowLobe?: Lobe }> = ({ f, highlight = 0, pathology: pathRaw, level = 1, lobes = 0, glowLobe, position, rotation, scale = 1 }) => {
  const hemi = useMemo(
    () =>
      cached("brain-hemi", () => {
        const g = sulci(ellipsoid(0.44, 0.4, 0.62, 48), 0.05, 6.2, 7);
        // color por vértice para los lóbulos (posición → lóbulo)
        const p = g.attributes.position as THREE.BufferAttribute;
        const col = new Float32Array(p.count * 3);
        const c = new THREE.Color();
        for (let i = 0; i < p.count; i++) {
          const y = p.getY(i), z = p.getZ(i);
          const lobe = z > 0.18 ? "frontal" : z < -0.38 ? "occipital" : y < -0.08 ? "temporal" : "parietal";
          c.set(LOBE_COLORS[lobe as keyof typeof LOBE_COLORS]);
          col.set([c.r, c.g, c.b], i * 3);
        }
        g.setAttribute("lobeColor", new THREE.BufferAttribute(col, 3));
        g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(p.count * 3).fill(1), 3));
        return g;
      }),
    [],
  );
  const cereb = useMemo(
    () =>
      cached("brain-cereb", () => {
        const g = ellipsoid(0.34, 0.2, 0.22, 32);
        const p = g.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < p.count; i++) {
          const y = p.getY(i);
          const k = 1 - 0.04 * Math.abs(Math.sin(y * 70));
          p.setXYZ(i, p.getX(i) * k, y, p.getZ(i) * k);
        }
        g.computeVertexNormals();
        return g;
      }),
    [],
  );
  const pathology = pathRaw === "lobulos" ? undefined : pathRaw;
  if (pathRaw === "lobulos") lobes = level;
  const mat = useTissue("#e8a2aa", { rim: "#ffe0e4", rough: 0.5, clear: 0.5 });
  const cmat = useTissue("#d88a94", { rim: "#ffd0d8", rough: 0.5, clear: 0.5 });
  mat.vertexColors = lobes > 0;
  // mezcla colores de lóbulo con el rosa según `lobes`
  const colAttr = hemi.attributes.color as THREE.BufferAttribute;
  const lobeAttr = hemi.attributes.lobeColor as THREE.BufferAttribute;
  if (lobes > 0) {
    for (let i = 0; i < colAttr.count; i++) colAttr.setXYZ(i, 1 - lobes + lobes * lobeAttr.getX(i) * 1.4, 1 - lobes + lobes * lobeAttr.getY(i) * 1.4, 1 - lobes + lobes * lobeAttr.getZ(i) * 1.4);
    colAttr.needsUpdate = true;
  }
  const k = pathology ? level : 0;
  tint(mat as THREE.MeshPhysicalMaterial, "#e8a2aa", pathology === "demencia" ? "#c8a0a0" : null, k * 0.6, highlight);
  const shrink = pathology === "demencia" ? 1 - 0.1 * k : 1;
  const wave = ((f / 70) % 1);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <group scale={shrink}>
        {[-1, 1].map((s) => (
          <mesh key={s} geometry={hemi} material={mat} position={[s * (0.235 + 0.02 * (1 - shrink) * 4), 0.08, 0]} scale={[s, 1, 1]} />
        ))}
        <mesh geometry={cereb} material={cmat} position={[0, -0.28, -0.42]} />
        <mesh material={cmat} position={[0, -0.42, -0.2]} rotation={[0.35, 0, 0]}>
          <cylinderGeometry args={[0.09, 0.07, 0.38, 20]} />
        </mesh>
      </group>
      {glowLobe ? <Halo color={glowLobe === "cerebelo" ? "#ff8ac0" : LOBE_COLORS[glowLobe]} s={0.9} o={0.7} p={glowLobe === "frontal" ? [0, 0.15, 0.5] : glowLobe === "occipital" ? [0, 0.1, -0.6] : glowLobe === "temporal" ? [0.45, -0.15, 0.05] : glowLobe === "parietal" ? [0, 0.42, -0.1] : [0, -0.3, -0.45]} /> : null}
      {pathology === "migrana" ? (
        // frente de onda (depresión cortical propagada) que viaja de atrás hacia adelante
        <group>
          {Array.from({ length: 14 }, (_, i) => {
            const a = (i / 14) * Math.PI;
            const z = -0.55 + wave * 1.1;
            const rr = Math.sqrt(Math.max(0, 1 - (z / 0.62) ** 2));
            return <Halo key={i} color="#9fd8ff" s={0.22 * level} o={0.75 * Math.sin(wave * Math.PI)} p={[Math.cos(a) * 0.75 * rr * (i % 2 ? 1 : -1), 0.1 + Math.sin(a) * 0.52 * rr, z]} />;
          })}
        </group>
      ) : null}
      {pathology === "evc" ? (
        <group>
          <mesh position={[0.52, 0.12, 0.22]} scale={[0.16 * level, 0.15 * level, 0.16 * level]}>
            <sphereGeometry args={[1, 20, 14]} />
            <meshStandardMaterial color="#3a0a2a" transparent opacity={0.85} roughness={0.7} />
          </mesh>
          <mesh material={M.liquid("#5a0010", 1)} position={[0.62, -0.02, 0.32]} scale={0.05 * level}>
            <icosahedronGeometry args={[1, 2]} />
          </mesh>
          <Halo color="#ff3040" s={0.5 * level} o={0.5 + 0.3 * Math.sin(f * 0.2)} p={[0.6, 0.05, 0.35]} />
        </group>
      ) : null}
      {pathology === "convulsion"
        ? Array.from({ length: 10 }, (_, i) => {
            const r = rng(i * 7 + Math.floor(f / 3));
            return <Halo key={i} color="#ffe86a" s={0.18 * level} o={r() > 0.4 ? 0.9 : 0} p={[(r() - 0.5) * 0.9, r() * 0.5 - 0.05, (r() - 0.5) * 1.1]} />;
          })
        : null}
    </group>
  );
};

// ───────────────────────────── PULMONES ─────────────────────────────
const lungGeo = (side: 1 | -1) =>
  cached(`lung|${side}`, () => {
    // cúpula alargada con la cara medial aplanada (muesca del corazón en el izquierdo)
    const g = latheProfile([[0.0001, -0.55], [0.22, -0.5], [0.33, -0.3], [0.34, 0.0], [0.28, 0.3], [0.16, 0.5], [0.0001, 0.58]], 40, 40);
    const p = g.attributes.position as THREE.BufferAttribute;
    const n = noise3(side > 0 ? 11 : 13);
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i);
      const y = p.getY(i);
      let z = p.getZ(i) * 0.85;
      // aplana el lado que mira al corazón (medial = −side*x)
      if (x * -side > 0.05) x = x * 0.45 + -side * 0.03;
      if (side > 0 && x < -0.0 && y < 0.05 && y > -0.4 && z > -0.05) x += 0.06 * Math.sin(((y + 0.4) / 0.45) * Math.PI);
      const d = 0.012 * n.noise3d(x * 4, y * 4, z * 4);
      p.setXYZ(i, x * (1 + d), y, z * (1 + d));
    }
    g.computeVertexNormals();
    return g;
  });

/**
 * Lungs — respiran (breath 0..1 amplitud). pathology: "asma" | "neumonia" (manchas blancas, lóbulo inferior) |
 * "epoc" (gris, hiperinflado) | "fumador" (manchas negras) | "covid" (vidrio esmerilado en ambos). cutaway muestra los bronquios.
 */
export const Lungs: React.FC<OrganProps & { breath?: number }> = ({ f, highlight = 0, pathology, level = 1, cutaway = 0, breath = 1, position, rotation, scale = 1 }) => {
  const k = pathology ? level : 0;
  const mat = useTissue("#e88a96", { rim: "#ffe0e8", rough: 0.55, clear: 0.4, opacity: 1 });
  const pm = mat as THREE.MeshPhysicalMaterial;
  pm.transparent = cutaway > 0;
  pm.opacity = 1 - 0.65 * cutaway;
  pm.depthWrite = cutaway < 0.5;
  tint(pm, "#e88a96", pathology === "epoc" ? "#8a7a80" : pathology === "fumador" ? "#6a5a5e" : null, k * 0.8, highlight);
  const tree = useMemo(() => {
    const L = branchTree(4, 4, { len: 0.22, r: 0.035, spread: 0.55, dir: new THREE.Vector3(-0.6, -1, 0), start: new THREE.Vector3(-0.05, 0.25, 0) });
    const R = branchTree(5, 4, { len: 0.22, r: 0.035, spread: 0.55, dir: new THREE.Vector3(0.6, -1, 0), start: new THREE.Vector3(0.05, 0.25, 0) });
    return treeGeometry("bronchi", [...L, ...R], 8);
  }, []);
  const bronchiMat = useTissue("#f2d4c4", { rim: "#ffffff", rough: 0.4, clear: 0.6 });
  tint(bronchiMat as THREE.MeshPhysicalMaterial, "#f2d4c4", pathology === "asma" ? "#e0505a" : null, k, 0);
  const b = 1 + 0.035 * breath * Math.sin((f / 120) * Math.PI * 2) * (pathology === "asma" ? 0.4 : 1);
  const infl = pathology === "epoc" ? 1 + 0.08 * k : 1;
  const white = useMemo(() => new THREE.MeshStandardMaterial({ color: "#f4f0ea", transparent: true, opacity: 0.55, roughness: 0.9, depthWrite: false }), []);
  const black = useMemo(() => new THREE.MeshStandardMaterial({ color: "#1a1414", roughness: 0.9 }), []);
  const mucus = useMemo(() => M.liquid("#e8d86a", 0.9), []);
  const rings = useMemo(() => Array.from({ length: 9 }, (_, i) => i), []);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {/* tráquea con anillos de cartílago */}
      <mesh material={M.cartilage()} position={[0, 0.58, 0]}>
        <cylinderGeometry args={[0.055, 0.055, 0.45, 20]} />
      </mesh>
      {rings.map((i) => (
        <mesh key={i} material={M.bone()} position={[0, 0.4 + i * 0.045, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.058, 0.009, 6, 24]} />
        </mesh>
      ))}
      <mesh geometry={tree} material={bronchiMat} scale={pathology === "asma" ? [1, 1, 1] : 1} />
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.3, -0.05, 0]} scale={[b * infl, b * infl, b * infl]}>
          <mesh geometry={lungGeo(s as 1 | -1)} material={mat} />
          {/* cisuras entre lóbulos */}
          <mesh position={[0, s < 0 ? 0.05 : -0.05, 0]} rotation={[Math.PI / 2 - 0.35, 0, 0]} scale={[0.3, 0.29, 1]}>
            <torusGeometry args={[1, 0.012, 6, 40, Math.PI]} />
            <meshStandardMaterial color="#b85a68" />
          </mesh>
        </group>
      ))}
      {pathology === "neumonia" ? <Specks n={18} seed={3} r={[0.18, 0.18, 0.16]} center={[-0.3, -0.3, 0.05]} size={0.07} k={k} mat={white} /> : null}
      {pathology === "covid" ? (
        <>
          <Specks n={16} seed={5} r={[0.2, 0.4, 0.16]} center={[-0.3, -0.1, 0.06]} size={0.08} k={k} mat={white} surface />
          <Specks n={16} seed={6} r={[0.2, 0.4, 0.16]} center={[0.3, -0.1, 0.06]} size={0.08} k={k} mat={white} surface />
        </>
      ) : null}
      {pathology === "fumador" ? (
        <>
          <Specks n={40} seed={8} r={[0.28, 0.45, 0.24]} center={[-0.3, -0.05, 0]} size={0.025} k={k} mat={black} surface />
          <Specks n={40} seed={9} r={[0.28, 0.45, 0.24]} center={[0.3, -0.05, 0]} size={0.025} k={k} mat={black} surface />
        </>
      ) : null}
      {pathology === "asma" ? <Specks n={20} seed={2} r={[0.35, 0.3, 0.1]} center={[0, 0.0, 0.02]} size={0.018} k={k} mat={mucus} /> : null}
      {highlight > 0 ? <Halo color="#ffe08a" s={1.8} o={0.25 * highlight} /> : null}
    </group>
  );
};

/** Bronquiolo en corte (para asma): luz, músculo liso y moco. pathology "asma": se cierra; "inhalador": se vuelve a abrir. */
export const Airway: React.FC<OrganProps> = ({ f, highlight = 0, pathology, level = 1, position, rotation, scale = 1 }) => {
  const asthma = pathology === "asma" ? level : pathology === "inhalador" ? 1 - level : 0;
  const rIn = 0.45 - 0.3 * smootherstep(asthma);
  const wall = useMemo(() => cached(`airway|${rIn.toFixed(3)}`, () => {
    const g = new THREE.LatheGeometry([new THREE.Vector2(rIn, -0.6), new THREE.Vector2(0.75, -0.6), new THREE.Vector2(0.75, 0.6), new THREE.Vector2(rIn, 0.6), new THREE.Vector2(rIn, -0.6)], 64);
    g.rotateX(Math.PI / 2);
    g.computeVertexNormals();
    return g;
  }), [rIn]);
  const mucosa = useTissue("#e8909a", { rim: "#ffd8de", side: THREE.DoubleSide });
  tint(mucosa as THREE.MeshPhysicalMaterial, "#e8909a", "#d8303e", asthma, highlight, "#ff2a1a", 0.25 * asthma);
  const muscle = useTissue("#a8283a", { rim: "#ff9a9a" });
  const mucus = useMemo(() => M.liquid("#e8d86a", 0.92), []);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={wall} material={mucosa} />
      {/* músculo liso: banda que se aprieta */}
      {[-0.35, 0, 0.35].map((z) => (
        <mesh key={z} material={muscle} position={[0, 0, z]} scale={1 - 0.12 * asthma}>
          <torusGeometry args={[0.78, 0.06 + 0.03 * asthma, 10, 48]} />
        </mesh>
      ))}
      <Specks n={14} seed={4} r={[rIn * 0.8, rIn * 0.8, 0.5]} size={0.05} k={asthma} mat={mucus} />
      {pathology === "inhalador" ? <Halo color="#9fd8ff" s={1.4} o={0.4 * level * (0.7 + 0.3 * Math.sin(f * 0.15))} /> : null}
    </group>
  );
};

// ───────────────────────────── DIGESTIVO ─────────────────────────────
const STOMACH_PTS = [[-0.05, 0.75, 0], [-0.02, 0.45, 0.02], [0.1, 0.3, 0.05], [0.32, 0.18, 0.05], [0.38, -0.1, 0.05], [0.22, -0.38, 0.05], [-0.08, -0.42, 0.05], [-0.32, -0.28, 0.05], [-0.45, -0.12, 0.04]].map((p) => new THREE.Vector3(...(p as [number, number, number])));
const stomachR = (t: number) => (t < 0.18 ? 0.07 : 0.07 + 0.25 * Math.sin(Math.min(1, (t - 0.18) / 0.62) * Math.PI) ** 0.8 + (t > 0.85 ? -0.02 : 0));

/**
 * Stomach (con esófago y duodeno). pathology: "gastritis" (mucosa roja) | "ulcera" (cráter) | "reflujo" (ácido sube) |
 * "helicobacter" (bacterias en la mucosa). cutaway abre la cara frontal para ver los pliegues.
 */
export const Stomach: React.FC<OrganProps> = ({ f, highlight = 0, pathology, level = 1, cutaway = 0, position, rotation, scale = 1 }) => {
  useClipping();
  const outer = useMemo(() => cached("stomach-out", () => shapedTube(STOMACH_PTS, stomachR, 120, 40).g), []);
  const inner = useMemo(
    () =>
      cached("stomach-in", () => {
        // pliegues gástricos: ondulación del radio a lo largo
        return shapedTube(STOMACH_PTS, (t) => stomachR(t) * (0.92 - 0.04 * Math.abs(Math.sin(t * 60))), 160, 40).g;
      }),
    [],
  );
  const k = pathology ? level : 0;
  const clip = cutPlane(cutaway, 0.4);
  const om = useTissue("#e0a0a0", { rim: "#ffe0e0" });
  const im = useTissue("#d86a7a", { rim: "#ffb0b8", side: THREE.BackSide });
  (om as THREE.MeshPhysicalMaterial).clippingPlanes = clip;
  (im as THREE.MeshPhysicalMaterial).clippingPlanes = clip;
  tint(om as THREE.MeshPhysicalMaterial, "#e0a0a0", pathology === "gastritis" ? "#e05a5a" : null, k * 0.5, highlight);
  tint(im as THREE.MeshPhysicalMaterial, "#d86a7a", pathology === "gastritis" || pathology === "ulcera" ? "#e0202e" : null, k, 0, "#ff1a00", pathology === "gastritis" ? 0.35 * k : 0);
  const acid = useMemo(() => M.glow("#c8ff3a"), []);
  const bact = useMemo(() => M.plastic("#6ad86a"), []);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={outer} material={om} />
      <mesh geometry={inner} material={im} />
      {pathology === "ulcera" ? (
        <group position={[0.36, -0.05, 0.05]} rotation={[0, 0, -0.2]}>
          <mesh position={[-0.27, 0, 0]} rotation={[0, Math.PI / 2, 0]} scale={[0.07 * k, 0.05 * k, 0.02]}>
            <sphereGeometry args={[1, 20, 12]} />
            <meshStandardMaterial color="#5a0a14" roughness={0.8} />
          </mesh>
          <Halo color="#ff3a2a" s={0.35 * k} o={0.6} p={[-0.25, 0, 0]} />
        </group>
      ) : null}
      {pathology === "reflujo"
        ? Array.from({ length: 12 }, (_, i) => {
            const c = ((f / 40 + i / 12) % 1) * level;
            return (
              <mesh key={i} material={acid} position={[-0.04 + 0.02 * Math.sin(i * 2 + f * 0.1), 0.3 + c * 0.5, 0.0]} scale={0.018 * (1 - c * 0.5)}>
                <sphereGeometry args={[1, 8, 6]} />
              </mesh>
            );
          })
        : null}
      {pathology === "reflujo" ? <Halo color="#c8ff3a" s={0.5 * level} o={0.5} p={[-0.03, 0.55, 0]} /> : null}
      {pathology === "helicobacter"
        ? Array.from({ length: 16 }, (_, i) => {
            const t = 0.3 + (i / 16) * 0.6;
            const c = new THREE.CatmullRomCurve3(STOMACH_PTS).getPointAt(t);
            const a = i * 2.3;
            return (
              <mesh key={i} material={bact} position={[c.x + Math.cos(a) * stomachR(t) * 0.85, c.y + Math.sin(a) * stomachR(t) * 0.85, c.z]} rotation={[0, 0, a + f * 0.05]} scale={0.02 * k}>
                <torusKnotGeometry args={[1, 0.3, 32, 6, 1, 3]} />
              </mesh>
            );
          })
        : null}
    </group>
  );
};

/**
 * Liver + vesícula. pathology: "higado_graso" (amarillento con gotas) | "cirrosis" (nódulos, se encoge) |
 * "calculos" (piedras en la vesícula) | "colecistitis" (vesícula roja e inflamada).
 */
export const Liver: React.FC<OrganProps> = ({ f, highlight = 0, pathology, level = 1, position, rotation, scale = 1 }) => {
  const k = pathology ? level : 0;
  const geo = useMemo(
    () =>
      cached("liver", () => {
        const g = metaballs("liver-mb", [[-0.25, 0.05, 0, 0.42], [0.05, 0.12, 0.02, 0.36], [0.35, 0.12, 0.0, 0.24], [0.55, 0.16, -0.02, 0.15], [-0.35, -0.15, 0.02, 0.3]], 56);
        g.scale(1, 0.62, 0.7);
        return g;
      }),
    [],
  );
  const nod = useMemo(() => cached("liver-nod", () => {
    const g = geo.clone();
    const n = noise3(21);
    const p = g.attributes.position as THREE.BufferAttribute, nr = g.attributes.normal as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const d = 0.03 * Math.max(0, n.noise3d(p.getX(i) * 14, p.getY(i) * 14, p.getZ(i) * 14)); p.setXYZ(i, p.getX(i) + nr.getX(i) * d, p.getY(i) + nr.getY(i) * d, p.getZ(i) + nr.getZ(i) * d); }
    g.computeVertexNormals();
    return g;
  }), [geo]);
  const mat = useTissue("#8a2a30", { rim: "#ff9a9a", rough: 0.35, clear: 0.8 });
  tint(mat as THREE.MeshPhysicalMaterial, "#8a2a30", pathology === "higado_graso" ? "#c89a4a" : pathology === "cirrosis" ? "#a8683a" : null, k, highlight);
  const gb = useTissue("#4a8a3a", { rim: "#c8ffb0", opacity: pathology === "calculos" ? 0.7 : 1 });
  tint(gb as THREE.MeshPhysicalMaterial, "#4a8a3a", pathology === "colecistitis" ? "#c8303a" : null, k, 0, "#ff2a1a", pathology === "colecistitis" ? 0.3 * k : 0);
  const fatMat = useMemo(() => M.fat(), []);
  const stone = useMemo(() => new THREE.MeshStandardMaterial({ color: "#c8a85a", roughness: 0.9 }), []);
  const gbGeo = useMemo(() => latheProfile([[0.0001, -0.18], [0.07, -0.15], [0.09, -0.05], [0.06, 0.08], [0.025, 0.14], [0.0001, 0.16]], 24, 24), []);
  const sw = pathology === "colecistitis" ? 1 + 0.3 * k : 1;
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={pathology === "cirrosis" && k > 0.3 ? nod : geo} material={mat} scale={pathology === "cirrosis" ? 1 - 0.15 * k : 1} />
      <group position={[-0.1, -0.22, 0.12]} rotation={[0.4, 0, 0.2]} scale={sw}>
        <mesh geometry={gbGeo} material={gb} />
        {pathology === "calculos" ? <Specks n={6} seed={4} r={[0.05, 0.1, 0.05]} center={[0, -0.06, 0]} size={0.025} k={k} mat={stone} /> : null}
        {pathology === "colecistitis" ? <Halo color="#ff3a2a" s={0.4 * k} o={0.5 + 0.2 * Math.sin(f * 0.2)} /> : null}
      </group>
      {pathology === "higado_graso" ? <Specks n={45} seed={7} r={[0.6, 0.22, 0.25]} center={[0, 0.03, 0]} size={0.03} k={k} mat={fatMat} surface /> : null}
    </group>
  );
};

/** Pancreas — pathology "pancreatitis" (rojo, hinchado, brillo) | "insulina" (islotes que brillan). */
export const Pancreas: React.FC<OrganProps> = ({ f, highlight = 0, pathology, level = 1, position, rotation, scale = 1 }) => {
  const k = pathology ? level : 0;
  const pts = useMemo(() => [[-0.45, -0.05, 0.02], [-0.2, 0.02, 0.05], [0.1, 0.06, 0.0], [0.35, 0.12, -0.05], [0.55, 0.2, -0.08]].map((p) => new THREE.Vector3(...(p as [number, number, number]))), []);
  const geo = useMemo(() => cached("pancreas", () => {
    const g = shapedTube(pts, (t) => 0.13 * (1 - 0.65 * t) * (0.85 + 0.15 * Math.sin(t * 40)) * Math.min(1, Math.sqrt(t / 0.05)) * Math.min(1, Math.sqrt((1 - t) / 0.04) + 0.2), 80, 24).g;
    return g;
  }), [pts]);
  const mat = useTissue("#e8b07a", { rim: "#fff0d0", rough: 0.6, clear: 0.4 });
  tint(mat as THREE.MeshPhysicalMaterial, "#e8b07a", pathology === "pancreatitis" ? "#d8403a" : null, k, highlight, "#ff2a1a", pathology === "pancreatitis" ? 0.3 * k : 0);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={geo} material={mat} scale={pathology === "pancreatitis" ? 1 + 0.2 * k : 1} />
      {pathology === "pancreatitis" ? <Halo color="#ff3a2a" s={1.0 * k} o={0.45 + 0.15 * Math.sin(f * 0.2)} /> : null}
      {pathology === "insulina" ? Array.from({ length: 10 }, (_, i) => <Halo key={i} color="#6affc8" s={0.12} o={k * (0.5 + 0.5 * Math.sin(f * 0.15 + i))} p={[-0.4 + i * 0.09, 0.0 + i * 0.022, 0.08]} />) : null}
    </group>
  );
};

/** Spleen — pathology "crecido". */
export const Spleen: React.FC<OrganProps> = ({ highlight = 0, pathology, level = 1, position, rotation, scale = 1 }) => {
  const geo = useMemo(() => cached("spleen", () => metaballs("spleen-mb", [[0, 0.1, 0, 0.22], [0.02, -0.12, 0.02, 0.2]], 40)), []);
  const mat = useTissue("#7a2a5a", { rim: "#ff9ad8" });
  tint(mat as THREE.MeshPhysicalMaterial, "#7a2a5a", null, 0, highlight);
  return <mesh position={position} rotation={rotation} scale={(scale ?? 1) * (pathology === "crecido" ? 1 + 0.6 * level : 1)} geometry={geo} material={mat} />;
};

/**
 * Kidneys + uréteres + vejiga. pathology: "calculo_renal" (piedra que baja por el uréter derecho; progress = level) |
 * "infeccion" (vejiga roja) | "insuficiencia" (riñones pequeños y grises). cutaway muestra corteza, médula y pelvis.
 */
export const Kidneys: React.FC<OrganProps> = ({ f, highlight = 0, pathology, level = 1, cutaway = 0, position, rotation, scale = 1 }) => {
  useClipping();
  const kid = useMemo(() => cached("kidney", () => {
    const g = metaballs("kidney-mb", [[0, 0.16, 0, 0.17], [0.02, -0.16, 0, 0.17], [0.06, 0, 0, 0.18]], 44);
    // muesca del hilio (lado medial, +x): empuja hacia adentro
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); if (x > 0.1) p.setX(i, x - 0.08 * Math.exp(-(y * y) / 0.01)); }
    g.computeVertexNormals();
    return g;
  }), []);
  const clip = cutPlane(cutaway, 0.2);
  const k = pathology ? level : 0;
  const mat = useTissue("#9a3038", { rim: "#ff9a9a" });
  const matL = useTissue("#9a3038", { rim: "#ff9a9a" });
  tint(matL as THREE.MeshPhysicalMaterial, "#9a3038", pathology === "insuficiencia" ? "#7a6a6a" : null, pathology ? level : 0, highlight);
  (mat as THREE.MeshPhysicalMaterial).clippingPlanes = clip;
  (mat as THREE.MeshPhysicalMaterial).side = cutaway > 0 ? THREE.DoubleSide : THREE.FrontSide;
  tint(mat as THREE.MeshPhysicalMaterial, "#9a3038", pathology === "insuficiencia" ? "#7a6a6a" : null, k, highlight);
  const med = useTissue("#6a1a22", { rim: "#ff8080" });
  const bl = useTissue("#e8c0a0", { rim: "#fff0e0", opacity: 0.9 });
  tint(bl as THREE.MeshPhysicalMaterial, "#e8c0a0", pathology === "infeccion" ? "#e04a4a" : null, k, 0, "#ff1a00", pathology === "infeccion" ? 0.3 * k : 0);
  const ureter = useMemo(() => [-1, 1].map((s) => new THREE.CatmullRomCurve3([[s * 0.32, -0.02, 0.02], [s * 0.3, -0.4, 0.06], [s * 0.2, -0.85, 0.08], [s * 0.08, -1.05, 0.08]].map((p) => new THREE.Vector3(...(p as [number, number, number]))))), []);
  const urGeo = useMemo(() => ureter.map((c, i) => cached(`ureter${i}`, () => new THREE.TubeGeometry(c, 40, 0.018, 8, false))), [ureter]);
  const stoneP = pathology === "calculo_renal" ? ureter[0].getPointAt(Math.min(1, level)) : null;
  const shrink = pathology === "insuficiencia" ? 1 - 0.25 * k : 1;
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.45, 0.15, 0]} rotation={[0, s > 0 ? Math.PI : 0, 0]} scale={shrink}>
          <mesh geometry={kid} material={s < 0 ? mat : matL} />
          {cutaway > 0.2 && s < 0
            ? Array.from({ length: 6 }, (_, i) => {
                const a = -1.2 + (i / 5) * 2.4;
                return (
                  <mesh key={i} material={med} position={[Math.cos(a) * -0.08 + 0.02, Math.sin(a) * 0.17, 0]} rotation={[0, 0, a + Math.PI / 2]}>
                    <coneGeometry args={[0.05, 0.12, 12]} />
                  </mesh>
                );
              })
            : null}
        </group>
      ))}
      {urGeo.map((g, i) => (
        <mesh key={i} geometry={g} material={bl} />
      ))}
      <mesh material={bl} position={[0, -1.15, 0.08]} scale={[0.2, 0.17 + (pathology === "infeccion" ? 0.02 * k : 0), 0.17]}>
        <sphereGeometry args={[1, 28, 20]} />
      </mesh>
      {pathology === "infeccion" ? <Halo color="#ff3a2a" s={0.6 * k} o={0.4 + 0.2 * Math.sin(f * 0.2)} p={[0, -1.15, 0.1]} /> : null}
      {stoneP ? (
        <group position={stoneP}>
          <mesh scale={0.035}>
            <icosahedronGeometry args={[1, 1]} />
            <meshStandardMaterial color="#d8b86a" roughness={0.9} flatShading />
          </mesh>
          <Halo color="#ff3a2a" s={0.3} o={0.6 + 0.3 * Math.sin(f * 0.4)} />
        </group>
      ) : null}
    </group>
  );
};

// ── intestinos: delgado en serpentina + marco del colon ──
const snakePath = () => {
  const pts: THREE.Vector3[] = [];
  const r = rng(31);
  for (let row = 0; row < 6; row++) {
    const y = 0.3 - row * 0.12;
    for (let i = 0; i <= 6; i++) {
      const x = (row % 2 ? 1 - i / 6 : i / 6) * 0.6 - 0.3;
      pts.push(new THREE.Vector3(x + (r() - 0.5) * 0.05, y + (r() - 0.5) * 0.05, 0.08 + 0.06 * Math.sin(i + row)));
    }
  }
  return pts;
};
const COLON = [[-0.42, -0.5, 0.05], [-0.45, -0.25, 0.05], [-0.45, 0.25, 0.05], [-0.4, 0.45, 0.06], [0, 0.48, 0.1], [0.4, 0.45, 0.06], [0.45, 0.2, 0.05], [0.45, -0.3, 0.05], [0.35, -0.5, 0.08], [0.1, -0.55, 0.1], [0.02, -0.7, 0.05]].map((p) => new THREE.Vector3(...(p as [number, number, number])));

/**
 * Intestines — pathology: "diarrea" (peristalsis rápida) | "estrenimiento" (masas en el colon) | "colitis" (colon rojo) |
 * "diverticulos" (bolsitas en el sigmoides). Para apendicitis usa Gut (detalle) o highlight="apendice".
 */
export const Intestines: React.FC<OrganProps> = ({ f, highlight = 0, pathology, level = 1, position, rotation, scale = 1 }) => {
  const k = pathology ? level : 0;
  const small = useMemo(() => cached("small-int", () => shapedTube(snakePath(), () => 0.045, 400, 12).g), []);
  const colon = useMemo(() => cached("colon-frame", () => shapedTube(COLON, (t) => 0.075 * (0.86 + 0.14 * Math.abs(Math.sin(t * Math.PI * 22)) ** 0.6) * Math.min(1, Math.sqrt(t / 0.03) + 0.3), 220, 20).g), []);
  const sm = useTissue("#e8a088", { rim: "#ffe0d0" });
  const cm = useTissue("#c87a84", { rim: "#ffd0d8" });
  const speed = pathology === "diarrea" ? 1 + 3 * k : 1;
  // peristalsis: escala que late a lo largo
  tint(sm as THREE.MeshPhysicalMaterial, "#e8a088", null, 0, highlight);
  tint(cm as THREE.MeshPhysicalMaterial, "#c87a84", pathology === "colitis" ? "#e0303a" : null, k, highlight, "#ff1a00", pathology === "colitis" ? 0.25 * k : 0);
  const stool = useMemo(() => new THREE.MeshStandardMaterial({ color: "#5a3a1e", roughness: 0.9 }), []);
  const pulse = 1 + 0.03 * Math.sin(f * 0.15 * speed);
  const curve = useMemo(() => new THREE.CatmullRomCurve3(COLON), []);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={small} material={sm} scale={[pulse, 1, pulse]} />
      <mesh geometry={colon} material={cm} />
      {pathology === "estrenimiento"
        ? Array.from({ length: 8 }, (_, i) => {
            const p = curve.getPointAt(0.55 + i * 0.05);
            return (
              <mesh key={i} material={stool} position={p} scale={0.06 * k}>
                <icosahedronGeometry args={[1, 1]} />
              </mesh>
            );
          })
        : null}
      {pathology === "diverticulos"
        ? Array.from({ length: 7 }, (_, i) => {
            const t = 0.72 + i * 0.03;
            const p = curve.getPointAt(t);
            return (
              <mesh key={i} material={cm} position={[p.x + 0.07 * (i % 2 ? 1 : -1), p.y, p.z + 0.04]} scale={0.035 * k}>
                <sphereGeometry args={[1, 12, 10]} />
              </mesh>
            );
          })
        : null}
      {pathology === "diarrea" ? <Halo color="#ffd84a" s={1.1} o={0.2 + 0.15 * Math.sin(f * 0.5)} /> : null}
    </group>
  );
};

/** Thyroid (mariposa sobre la tráquea). pathology: "hipo" (pequeña, pálida) | "hiper" (roja, late) | "bocio" (grande). */
export const Thyroid: React.FC<OrganProps> = ({ f, highlight = 0, pathology, level = 1, position, rotation, scale = 1 }) => {
  const k = pathology ? level : 0;
  const mat = useTissue("#b83a4a", { rim: "#ff9aa8" });
  tint(mat as THREE.MeshPhysicalMaterial, "#b83a4a", pathology === "hipo" ? "#d8a0a0" : pathology === "hiper" ? "#ff3040" : null, k, highlight, "#ff1a1a", pathology === "hiper" ? 0.3 * k * (0.7 + 0.3 * Math.sin(f * 0.3)) : 0);
  const size = pathology === "bocio" ? 1 + 0.8 * k : pathology === "hipo" ? 1 - 0.3 * k : 1;
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh material={M.cartilage()} position={[0, 0, -0.08]}>
        <cylinderGeometry args={[0.12, 0.12, 0.8, 24]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} material={mat} position={[s * 0.16 * size, 0, 0.04]} rotation={[0, 0, s * 0.15]} scale={[0.1 * size, 0.22 * size, 0.09 * size]}>
          <sphereGeometry args={[1, 24, 18]} />
        </mesh>
      ))}
      <mesh material={mat} position={[0, -0.06, 0.08]} scale={[0.1, 0.05, 0.05]}>
        <sphereGeometry args={[1, 16, 10]} />
      </mesh>
    </group>
  );
};
