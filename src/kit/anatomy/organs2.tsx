import React, { useMemo } from "react";
import * as THREE from "three";
import { clamp01, rng, smootherstep } from "../../engine/timing";
import { cached, latheProfile, metaballs, roundedBox } from "../geometry";
import { shapedTube } from "../Gut";
import { M } from "../mats";
import { useTissue, tint, Halo, Specks } from "./common";
import type { OrganProps } from "./common";

/** Órganos 2: reproductor, mama, piel, ojo, oído, diente, senos paranasales, garganta. */

const tube = (key: string, pts: [number, number, number][], r: number, seg = 40) => cached(`t|${key}`, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, 10, false));

/**
 * Uterus (útero, trompas y ovarios). pathology: "endometriosis" (focos rojos fuera del útero) | "quistes" (bolsas en el ovario) |
 * "embarazo" (el útero crece y aparece el feto; level = 0..1 del embarazo).
 */
export const Uterus: React.FC<OrganProps> = ({ f, highlight = 0, pathology, level = 1, position, rotation, scale = 1 }) => {
  const k = pathology ? level : 0;
  const preg = pathology === "embarazo" ? smootherstep(k) : 0;
  const body = useMemo(() => latheProfile([[0.0001, -0.42], [0.08, -0.4], [0.1, -0.2], [0.22, 0.02], [0.26, 0.2], [0.2, 0.32], [0.0001, 0.36]], 32, 32), []);
  const mat = useTissue("#e07a8a", { rim: "#ffd0d8", opacity: preg > 0 ? 0.55 : 1 });
  tint(mat as THREE.MeshPhysicalMaterial, "#e07a8a", null, 0, highlight);
  (mat as THREE.MeshPhysicalMaterial).transparent = preg > 0;
  (mat as THREE.MeshPhysicalMaterial).opacity = 1 - 0.45 * preg;
  const ov = useTissue("#f0b0a0", { rim: "#fff0e8" });
  const lesion = useMemo(() => new THREE.MeshStandardMaterial({ color: "#5a0a1a", roughness: 0.7, emissive: "#3a0010", emissiveIntensity: 0.4 }), []);
  const cyst = useMemo(() => M.liquid("#e8f0ff", 0.6), []);
  const fetus = useTissue("#f2b8a0", { rim: "#fff0e8" });
  const tubes = [tube("fal-l", [[0.2, 0.22, 0], [0.4, 0.3, 0], [0.55, 0.2, 0.02], [0.62, 0.05, 0.05]], 0.022), tube("fal-r", [[-0.2, 0.22, 0], [-0.4, 0.3, 0], [-0.55, 0.2, 0.02], [-0.62, 0.05, 0.05]], 0.022)];
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={body} material={mat} scale={[1 + 1.3 * preg, 1 + 1.1 * preg, 0.75 + 1.3 * preg]} position={[0, 0.25 * preg, 0]} />
      {tubes.map((g, i) => (
        <mesh key={i} geometry={g} material={mat} />
      ))}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.5, 0.02, 0.05]}>
          <mesh material={ov} scale={[0.09, 0.06, 0.06]}>
            <sphereGeometry args={[1, 20, 14]} />
          </mesh>
          {pathology === "quistes" && s > 0 ? <Specks n={4} seed={3} r={[0.07, 0.05, 0.05]} size={0.04} k={k} mat={cyst} surface /> : null}
        </group>
      ))}
      {pathology === "endometriosis" ? <Specks n={14} seed={5} r={[0.55, 0.35, 0.2]} center={[0, 0.05, 0.05]} size={0.025} k={k} mat={lesion} surface /> : null}
      {preg > 0.05 ? (
        // feto estilizado: cabeza + cuerpo enroscado
        <group position={[0, 0.3 * preg, 0.02]} scale={0.18 * preg + 0.02} rotation={[0, 0, 0.3]}>
          <mesh material={fetus} position={[0.25, 0.55, 0]} scale={0.55}><sphereGeometry args={[1, 24, 18]} /></mesh>
          <mesh material={fetus} position={[0, -0.1, 0]} scale={[0.6, 0.75, 0.55]}><sphereGeometry args={[1, 24, 18]} /></mesh>
          <mesh material={fetus} position={[-0.35, -0.6, 0.25]} rotation={[0, 0, 1.2]} scale={[0.18, 0.45, 0.18]}><sphereGeometry args={[1, 12, 10]} /></mesh>
          <Halo color="#ffd0c0" s={2.5} o={0.25} />
        </group>
      ) : null}
      {highlight > 0 ? <Halo color="#ffe08a" s={1.4} o={0.3 * highlight} /> : null}
      {pathology === "endometriosis" ? <Halo color="#ff3a5a" s={1.2 * k} o={0.25 + 0.1 * Math.sin(f * 0.15)} /> : null}
    </group>
  );
};

/** Prostate bajo la vejiga, rodeando la uretra. pathology "crecida" (aprieta la uretra). */
export const Prostate: React.FC<OrganProps> = ({ highlight = 0, pathology, level = 1, position, rotation, scale = 1 }) => {
  const k = pathology === "crecida" ? level : 0;
  const bl = useTissue("#e8c0a0", { rim: "#fff0e0", opacity: 0.75 });
  const pr = useTissue("#c87a6a", { rim: "#ffd0c0" });
  tint(pr as THREE.MeshPhysicalMaterial, "#c87a6a", "#d84a4a", k * 0.5, highlight);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh material={bl} position={[0, 0.3, 0]} scale={[0.32, 0.26, 0.28]}><sphereGeometry args={[1, 28, 20]} /></mesh>
      <mesh material={pr} position={[0, -0.05, 0]} scale={[0.17 * (1 + 0.7 * k), 0.13 * (1 + 0.6 * k), 0.14 * (1 + 0.7 * k)]}><sphereGeometry args={[1, 24, 18]} /></mesh>
      <mesh material={bl} position={[0, -0.25, 0]}><cylinderGeometry args={[0.02 * (1 - 0.5 * k), 0.02, 0.45, 12]} /></mesh>
    </group>
  );
};

/** Breast en corte sagital (educativo): lóbulos, conductos y grasa. pathology "nodulo" (bolita que aparece). */
export const Breast: React.FC<OrganProps> = ({ f, highlight = 0, pathology, level = 1, position, rotation, scale = 1 }) => {
  const k = pathology === "nodulo" ? level : 0;
  const skin = useTissue("#f0c0a8", { rim: "#fff0e8", opacity: 0.45 });
  tint(skin as THREE.MeshPhysicalMaterial, "#f0c0a8", null, 0, highlight);
  const lob = useTissue("#e88a9a", { rim: "#ffd8e0" });
  const fat = useMemo(() => M.fat(), []);
  const lobes = useMemo(() => {
    const r = rng(11);
    return Array.from({ length: 9 }, (_, i) => {
      const a = -1.1 + (i / 8) * 2.2;
      return { a, len: 0.35 + r() * 0.1, end: new THREE.Vector3(Math.cos(a) * -0.05, Math.sin(a) * 0.4, -0.25) };
    });
  }, []);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh material={skin} scale={[0.25, 0.5, 0.5]} position={[0, 0, 0]}><sphereGeometry args={[1, 32, 24, 0, Math.PI]} /></mesh>
      <Specks n={30} seed={4} r={[0.15, 0.38, 0.3]} center={[0, 0, 0.05]} size={0.05} k={1} mat={fat} />
      {lobes.map((l, i) => (
        <group key={i}>
          <mesh geometry={tube(`duct${i}`, [[0, 0, 0.48], [0, Math.sin(l.a) * 0.15, 0.25], [l.end.x, l.end.y, l.end.z]], 0.012, 20)} material={lob} />
          <mesh material={lob} position={l.end} scale={0.07}><icosahedronGeometry args={[1, 2]} /></mesh>
        </group>
      ))}
      <mesh material={M.tissue("#b8606a")} position={[0, 0, 0.5]} scale={[0.06, 0.06, 0.03]}><sphereGeometry args={[1, 16, 12]} /></mesh>
      {k > 0 ? (
        <group position={[0, 0.18, 0.15]}>
          <mesh scale={0.07 * k}><icosahedronGeometry args={[1, 2]} /><meshStandardMaterial color="#a8303a" roughness={0.6} /></mesh>
          <Halo color="#ff5a6a" s={0.4 * k} o={0.5 + 0.2 * Math.sin(f * 0.2)} />
        </group>
      ) : null}
    </group>
  );
};

/**
 * Skin — bloque en corte con capas (epidermis, dermis, grasa), folículos con pelo, glándula sudorípara y vasos.
 * pathology: "quemadura" (level 0..1 → grados 1, 2, 3) | "herida" (corte que cicatriza: level 0 abierta → 1 cerrada) |
 * "acne" (poro tapado e inflamado) | "melanoma" (lunar irregular) | "alergia" (ronchas).
 */
export const Skin: React.FC<OrganProps> = ({ f, highlight = 0, pathology, level = 1, position, rotation, scale = 1 }) => {
  const k = pathology ? level : 0;
  const epi = useTissue("#f2c4a8", { rim: "#fff0e8" });
  const der = useTissue("#e8949a", { rim: "#ffd8e0" });
  const fat = useMemo(() => M.fat(), []);
  const burn = pathology === "quemadura" ? k : 0;
  tint(epi as THREE.MeshPhysicalMaterial, "#f2c4a8", burn > 0.66 ? "#3a2a22" : burn > 0.33 ? "#e04a3a" : "#ff7a6a", burn, highlight, "#ff2a00", burn > 0 && burn < 0.66 ? 0.3 * burn : 0);
  tint(der as THREE.MeshPhysicalMaterial, "#e8949a", burn > 0.66 ? "#5a3a32" : null, burn > 0.66 ? (burn - 0.66) * 3 : 0, 0);
  const hair = useMemo(() => M.plastic("#3a2a22"), []);
  const vessel = useMemo(() => M.tissue("#c8202e"), []);
  const blister = useMemo(() => M.liquid("#fff4d8", 0.7), []);
  const welt = useMemo(() => new THREE.MeshStandardMaterial({ color: "#f08080", emissive: "#a02020", emissiveIntensity: 0.25 }), []);
  const gap = pathology === "herida" ? 0.12 * (1 - smootherstep(k)) : 0;
  const coil = useMemo(() => cached("sweat-coil", () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 30 }, (_, i) => new THREE.Vector3(0.04 * Math.cos(i * 1.2), -0.62 - 0.002 * i, 0.04 * Math.sin(i * 1.2))).concat([new THREE.Vector3(0, -0.4, 0), new THREE.Vector3(0, 0.1, 0)])), 80, 0.012, 6, false)), []);
  const half = (s: number) => (
    <group position={[s * (0.42 + gap), 0, 0]}>
      <mesh geometry={roundedBox(0.8, 0.1, 0.8, 0.02)} material={epi} position={[0, 0.05, 0]} />
      <mesh geometry={roundedBox(0.8, 0.42, 0.8, 0.02)} material={der} position={[0, -0.21, 0]} />
      <mesh geometry={roundedBox(0.8, 0.36, 0.8, 0.02)} material={fat} position={[0, -0.6, 0]} />
    </group>
  );
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {half(-1)}
      {half(1)}
      {/* pelos y folículos */}
      {[-0.55, -0.2, 0.35, 0.65].map((x, i) => (
        <group key={i} position={[x, 0, 0.1 * (i % 2)]}>
          <mesh material={hair} position={[0.03, 0.22, 0]} rotation={[0, 0, -0.3]}><cylinderGeometry args={[0.006, 0.008, 0.36, 6]} /></mesh>
          <mesh material={der} position={[0, -0.28, 0]} scale={[0.04, 0.09, 0.04]}><sphereGeometry args={[1, 12, 10]} /></mesh>
        </group>
      ))}
      <mesh geometry={coil} material={M.tissue("#f0d0a0")} position={[0.15, 0, 0.2]} />
      <mesh geometry={tube("skin-vessel", [[-0.8, -0.35, 0.4], [-0.3, -0.3, 0.42], [0.2, -0.38, 0.42], [0.8, -0.33, 0.41]], 0.018)} material={vessel} />
      {burn > 0.33 && burn < 0.8 ? <Specks n={3} seed={2} r={[0.3, 0.01, 0.25]} center={[0, 0.12, 0]} size={0.07} k={(burn - 0.33) * 3} mat={blister} /> : null}
      {burn > 0 ? <Halo color="#ff5a2a" s={1.2} o={0.35 * burn * (burn < 0.66 ? 1 : 0.3)} p={[0, 0.1, 0.3]} /> : null}
      {pathology === "acne" ? (
        <group position={[-0.2, 0.08, 0.1]}>
          <mesh scale={[0.06 * k, 0.05 * k, 0.06 * k]}><sphereGeometry args={[1, 16, 12]} /><meshStandardMaterial color="#e04a4a" emissive="#a01a1a" emissiveIntensity={0.3} /></mesh>
          <mesh position={[0, 0.03, 0]} scale={0.022 * k}><sphereGeometry args={[1, 10, 8]} /><meshStandardMaterial color="#f4ecc8" /></mesh>
        </group>
      ) : null}
      {pathology === "melanoma" ? (
        <mesh position={[0.15, 0.104, 0.05]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.12 * (0.5 + 0.5 * k), 0.09 * (0.5 + 0.5 * k), 1]}>
          <circleGeometry args={[1, 12]} />
          <meshStandardMaterial color={k > 0.5 ? "#2a1410" : "#6a4030"} roughness={0.8} />
        </mesh>
      ) : null}
      {pathology === "alergia" ? <Specks n={9} seed={7} r={[0.6, 0.01, 0.35]} center={[0, 0.11, 0]} size={0.05} k={k} mat={welt} /> : null}
      {pathology === "herida" && k < 0.9 ? <Halo color="#ff3a2a" s={0.6} o={0.4 * (1 - k)} p={[0, 0.05, 0.3]} /> : null}
      {void f}
    </group>
  );
};

/**
 * Eye en corte: esclera, córnea, iris, cristalino, retina y nervio óptico.
 * pathology: "catarata" (cristalino opaco) | "glaucoma" (presión: halo + nervio excavado) | "conjuntivitis" (ojo rojo) | "retinopatia" (manchas en la retina).
 */
export const Eye: React.FC<OrganProps> = ({ f, highlight = 0, pathology, level = 1, position, rotation, scale = 1 }) => {
  const k = pathology ? level : 0;
  const sclera = useTissue("#f4f2ee", { rim: "#ffffff", side: THREE.DoubleSide });
  tint(sclera as THREE.MeshPhysicalMaterial, "#f4f2ee", pathology === "conjuntivitis" ? "#f08a8a" : null, k * 0.8, highlight);
  const retina = useTissue("#d8604a", { rim: "#ffb090", side: THREE.BackSide });
  const lensMat = useMemo(() => M.glass("#e8f4ff", 0.35), []);
  const cata = useMemo(() => new THREE.MeshStandardMaterial({ color: "#f0ecd8", transparent: true, opacity: 0.85, roughness: 0.9 }), []);
  (cata as THREE.MeshStandardMaterial).opacity = 0.2 + 0.7 * (pathology === "catarata" ? k : 0);
  const iris = useMemo(() => M.plastic("#3a6a9a"), []);
  const dots = useMemo(() => M.glow("#8a0a1a"), []);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {/* media esfera (corte) para ver el interior */}
      {/* media esfera trasera (z ≤ 0): el corte mira a la cámara; la córnea apunta a +x */}
      <mesh material={sclera}><sphereGeometry args={[0.5, 48, 32, Math.PI, Math.PI]} /></mesh>
      <mesh material={retina} scale={0.96}><sphereGeometry args={[0.5, 48, 32, Math.PI * 1.15, Math.PI * 0.7]} /></mesh>
      <mesh material={M.glass("#dff0ff", 0.35)} position={[0.42, 0, 0]} rotation={[0, 0, -Math.PI / 2]} scale={[0.25, 0.12, 0.25]}><sphereGeometry args={[1, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
      <mesh material={iris} position={[0.4, 0, 0]} rotation={[0, Math.PI / 2, 0]}><ringGeometry args={[0.07, 0.22, 40]} /></mesh>
      <mesh material={pathology === "catarata" ? cata : lensMat} position={[0.33, 0, 0]} scale={[0.08, 0.17, 0.17]}><sphereGeometry args={[1, 28, 18]} /></mesh>
      <mesh material={M.nerve()} position={[-0.62, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.07, 0.08, 0.3, 16]} /></mesh>
      {pathology === "glaucoma" ? (
        <>
          <Halo color="#ff5a5a" s={1.2 * k} o={0.3 + 0.15 * Math.sin(f * 0.25)} />
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const a = (i / 6) * Math.PI * 2;
            return (
              <mesh key={i} position={[0, Math.cos(a) * 0.3, Math.sin(a) * 0.3 - 0.15]} rotation={[a + Math.PI / 2, 0, 0]} scale={0.04 * k}>
                <coneGeometry args={[0.6, 1.4, 8]} />
                <meshBasicMaterial color="#ffd84a" toneMapped={false} />
              </mesh>
            );
          })}
        </>
      ) : null}
      {pathology === "retinopatia" ? <Specks n={20} seed={3} r={[0.2, 0.42, 0.42]} center={[-0.28, 0, -0.05]} size={0.018} k={k} mat={dots} surface /> : null}
    </group>
  );
};

/** Ear (pabellón, conducto, tímpano, huesecillos, cóclea). pathology "otitis" (líquido detrás del tímpano) | "tapon" (cerumen). */
export const Ear: React.FC<OrganProps> = ({ f, highlight = 0, pathology, level = 1, position, rotation, scale = 1 }) => {
  const k = pathology ? level : 0;
  const skin = useTissue("#f0b89a", { rim: "#fff0e8" });
  tint(skin as THREE.MeshPhysicalMaterial, "#f0b89a", null, 0, highlight);
  const drum = useTissue("#f4d8c8", { rim: "#ffffff", side: THREE.DoubleSide });
  tint(drum as THREE.MeshPhysicalMaterial, "#f4d8c8", pathology === "otitis" ? "#e05a4a" : null, k, 0, "#ff2a1a", pathology === "otitis" ? 0.3 * k : 0);
  const coch = useMemo(() => cached("cochlea", () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 40 }, (_, i) => { const a = i * 0.45, r = 0.12 * (1 - i / 48); return new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, i * 0.004); })), 120, 0.03, 10, false)), []);
  const canal = tube("ear-canal", [[-0.5, 0, 0], [-0.3, 0.02, 0], [-0.1, -0.02, 0], [0, 0, 0]], 0.08);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh material={skin} position={[-0.6, 0.05, 0]} rotation={[0, Math.PI / 2, 0]} scale={[0.22, 0.38, 0.06]}><torusGeometry args={[0.8, 0.35, 16, 32]} /></mesh>
      <mesh geometry={canal} material={skin} />
      <mesh material={drum} position={[0.02, 0, 0]} rotation={[0, Math.PI / 2, 0]}><circleGeometry args={[0.09, 32]} /></mesh>
      {[[0.08, 0.02], [0.14, 0.05], [0.2, 0.02]].map(([x, y], i) => (
        <mesh key={i} material={M.bone()} position={[x, y, 0]} scale={[0.03, 0.05 - i * 0.008, 0.03]}><sphereGeometry args={[1, 12, 10]} /></mesh>
      ))}
      <mesh geometry={coch} material={M.tissue("#f2c8a8")} position={[0.38, -0.02, 0]} rotation={[0, Math.PI / 2, 0]} />
      {[0, 1, 2].map((i) => <mesh key={i} material={M.tissue("#f2c8a8")} position={[0.3, 0.14, 0]} rotation={[i * 1.0, i * 0.8, 0]}><torusGeometry args={[0.07, 0.012, 8, 24, Math.PI * 1.6]} /></mesh>)}
      {pathology === "otitis" ? <Specks n={10} seed={2} r={[0.08, 0.06, 0.06]} center={[0.13, -0.02, 0]} size={0.03} k={k} mat={M.liquid("#f0e08a", 0.85)} /> : null}
      {pathology === "tapon" ? <mesh material={M.plastic("#b8862a")} position={[-0.15, 0, 0]} scale={[0.12 * k, 0.07, 0.07]}><icosahedronGeometry args={[1, 2]} /></mesh> : null}
      {pathology === "otitis" ? <Halo color="#ff3a2a" s={0.5 * k} o={0.4 + 0.2 * Math.sin(f * 0.2)} p={[0.05, 0, 0.05]} /> : null}
    </group>
  );
};

/** Tooth (muela en corte): esmalte, dentina, pulpa, raíces y encía. pathology "caries" (avanza hacia la pulpa) | "gingivitis". */
export const Tooth: React.FC<OrganProps> = ({ f, highlight = 0, pathology, level = 1, position, rotation, scale = 1 }) => {
  const k = pathology ? level : 0;
  const crown = useMemo(() => cached("tooth2", () => metaballs("tooth-mb2", [[-0.1, 0.34, 0.08, 0.1], [0.1, 0.34, 0.08, 0.1], [-0.1, 0.34, -0.08, 0.1], [0.1, 0.34, -0.08, 0.1], [0, 0.2, 0, 0.21], [0, 0.03, 0, 0.15], [-0.09, -0.18, 0, 0.085], [0.09, -0.18, 0, 0.085], [-0.11, -0.38, 0, 0.06], [0.11, -0.38, 0, 0.06]], 56)), []);
  const enamel = useTissue("#f8f6f0", { rim: "#ffffff", rough: 0.25, clear: 1, opacity: 0.55 });
  tint(enamel as THREE.MeshPhysicalMaterial, "#f8f6f0", null, 0, highlight);
  const pulp = useTissue("#e8506a", { rim: "#ffb0c0" });
  tint(pulp as THREE.MeshPhysicalMaterial, "#e8506a", null, 0, 0, "#ff1a2a", pathology === "caries" && k > 0.7 ? 0.5 * (k - 0.7) * 3 : 0);
  const gum = useTissue("#e8808a", { rim: "#ffd0d8" });
  tint(gum as THREE.MeshPhysicalMaterial, "#e8808a", pathology === "gingivitis" ? "#d82a3a" : null, k, 0, "#ff1a1a", pathology === "gingivitis" ? 0.25 * k : 0);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={crown} material={enamel} />
      <mesh material={pulp} position={[0, 0.12, 0.02]} scale={[0.1, 0.12, 0.08]}><sphereGeometry args={[1, 16, 12]} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} material={pulp} position={[s * 0.12, -0.18, 0.02]} rotation={[0, 0, -s * 0.1]}><cylinderGeometry args={[0.02, 0.012, 0.3, 8]} /></mesh>)}
      <mesh geometry={roundedBox(0.62, 0.16, 0.42, 0.07)} material={gum} position={[0, -0.02, 0]} scale={[1 + (pathology === "gingivitis" ? 0.06 * k : 0), 1, 1]} />
      <mesh geometry={roundedBox(0.6, 0.36, 0.4, 0.05)} material={M.bone()} position={[0, -0.28, -0.02]} />
      {pathology === "caries" ? (
        <mesh position={[0.08, 0.38 - 0.2 * k, 0.12]} scale={[0.05 + 0.05 * k, 0.04 + 0.12 * k, 0.05]}>
          <sphereGeometry args={[1, 14, 10]} />
          <meshStandardMaterial color="#3a2a1a" roughness={0.9} />
        </mesh>
      ) : null}
      {pathology === "caries" && k > 0.7 ? <Halo color="#ff3a2a" s={0.4} o={0.5 + 0.3 * Math.sin(f * 0.3)} p={[0, 0.12, 0.1]} /> : null}
    </group>
  );
};

/** Sinuses: cara de frente translúcida con senos frontales y maxilares. pathology "sinusitis" (se llenan de moco) | "rinitis" (nariz roja). */
export const Sinuses: React.FC<OrganProps> = ({ f, highlight = 0, pathology, level = 1, position, rotation, scale = 1 }) => {
  const k = pathology ? level : 0;
  const head = useTissue("#f0c0a0", { rim: "#ffe8d8", opacity: 0.35 });
  const sinus = useTissue("#bfe0ff", { rim: "#ffffff", opacity: 0.7 });
  tint(sinus as THREE.MeshPhysicalMaterial, "#bfe0ff", pathology === "sinusitis" ? "#e8d050" : null, k, highlight, "#a08000", pathology === "sinusitis" ? 0.3 * k : 0);
  const nose = useTissue("#f0b090", { rim: "#ffe8d8" });
  tint(nose as THREE.MeshPhysicalMaterial, "#f0b090", pathology === "rinitis" ? "#e05050" : null, k, 0);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh material={head} scale={[0.5, 0.62, 0.5]}><sphereGeometry args={[1, 32, 24]} /></mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh material={sinus} position={[s * 0.1, 0.32, 0.36]} scale={[0.09, 0.07, 0.05]}><sphereGeometry args={[1, 16, 12]} /></mesh>
          <mesh material={sinus} position={[s * 0.2, -0.05, 0.3]} scale={[0.11, 0.13, 0.1]}><sphereGeometry args={[1, 16, 12]} /></mesh>
        </group>
      ))}
      <mesh material={nose} position={[0, 0.02, 0.5]} rotation={[0.2, 0, 0]} scale={[0.07, 0.15, 0.08]}><sphereGeometry args={[1, 16, 12]} /></mesh>
      {pathology === "sinusitis" ? <Halo color="#ffd84a" s={0.9 * k} o={0.25 + 0.1 * Math.sin(f * 0.2)} p={[0, 0.1, 0.4]} /> : null}
    </group>
  );
};

/** Throat: faringe con amígdalas y úvula (vista de frente, boca abierta). pathology "faringitis" (roja) | "amigdalitis" (amígdalas grandes con placas). */
export const Throat: React.FC<OrganProps> = ({ f, highlight = 0, pathology, level = 1, position, rotation, scale = 1 }) => {
  const k = pathology ? level : 0;
  const mucosa = useTissue("#e07a86", { rim: "#ffc8d0", side: THREE.DoubleSide });
  tint(mucosa as THREE.MeshPhysicalMaterial, "#e07a86", pathology ? "#d82a3a" : null, k * 0.8, highlight, "#ff1a1a", pathology ? 0.2 * k : 0);
  const tonsil = useTissue("#d86a78", { rim: "#ffc8d0" });
  tint(tonsil as THREE.MeshPhysicalMaterial, "#d86a78", pathology === "amigdalitis" ? "#e03040" : null, k, 0);
  const plaque = useMemo(() => new THREE.MeshStandardMaterial({ color: "#f4f0d8", roughness: 0.8 }), []);
  const ts = pathology === "amigdalitis" ? 1 + 0.6 * k : 1;
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {/* boca: cavidad */}
      <mesh material={mucosa} scale={[0.5, 0.4, 0.4]} rotation={[0, Math.PI, 0]}><sphereGeometry args={[1, 32, 24, 0, Math.PI]} /></mesh>
      <mesh material={mucosa} position={[0, 0.25, -0.2]} scale={[0.04, 0.1, 0.04]}><sphereGeometry args={[1, 12, 10]} /></mesh>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.25, 0.05, -0.18]} scale={ts}>
          <mesh material={tonsil} scale={[0.08, 0.12, 0.06]}><sphereGeometry args={[1, 16, 12]} /></mesh>
          {pathology === "amigdalitis" ? <Specks n={5} seed={s + 3} r={[0.07, 0.1, 0.05]} size={0.02} k={k} mat={plaque} surface /> : null}
        </group>
      ))}
      <mesh material={M.tissue("#e8909a")} position={[0, -0.25, -0.05]} scale={[0.35, 0.08, 0.3]}><sphereGeometry args={[1, 24, 12]} /></mesh>
      {pathology ? <Halo color="#ff3a2a" s={0.8 * k} o={0.3 + 0.1 * Math.sin(f * 0.2)} p={[0, 0.05, -0.1]} /> : null}
    </group>
  );
};

