import React, { useMemo } from "react";
import * as THREE from "three";
import { rng, smootherstep } from "../../engine/timing";
import { cached, latheProfile, metaballs, mergeGeos } from "../geometry";
import { M } from "../mats";
import { useTissue, tint, Halo, Specks } from "./common";
import type { OrganProps } from "./common";

/** Esqueleto, músculo, nervio y vasos (cortes educativos). */

const vertebra = () =>
  cached("vertebra", () => {
    const body = new THREE.CylinderGeometry(0.1, 0.1, 0.08, 24);
    const arch = new THREE.TorusGeometry(0.06, 0.02, 8, 20, Math.PI);
    arch.rotateX(Math.PI / 2);
    arch.translate(0, 0, -0.13);
    const spine = new THREE.ConeGeometry(0.025, 0.12, 8);
    spine.rotateX(-Math.PI / 2 - 0.4);
    spine.translate(0, -0.02, -0.24);
    const tr = [-1, 1].map((s) => {
      const g = new THREE.CylinderGeometry(0.018, 0.012, 0.12, 8);
      g.rotateZ(Math.PI / 2);
      g.translate(s * 0.11, 0, -0.13);
      return g;
    });
    return mergeGeos([body, arch, spine, ...tr]);
  });

/**
 * Spine (columna con vértebras, discos y médula). pathology: "hernia" (un disco lumbar sale y presiona el nervio) |
 * "escoliosis" (curva lateral) | "postura" (cifosis, encorvada). n = número de vértebras.
 */
export const Spine: React.FC<OrganProps & { n?: number }> = ({ f, highlight = 0, pathology, level = 1, n = 17, position, rotation, scale = 1 }) => {
  const k = pathology ? smootherstep(level) : 0;
  const bone = useTissue("#ece2c8", { rim: "#fffaf0", rough: 0.6, clear: 0.2 });
  tint(bone as THREE.MeshPhysicalMaterial, "#ece2c8", null, 0, highlight);
  const disc = useMemo(() => M.cartilage(), []);
  const hernia = useMemo(() => new THREE.MeshStandardMaterial({ color: "#bfe2e6", emissive: "#ff3a2a", emissiveIntensity: 0 }), []);
  hernia.emissiveIntensity = 0.4 * k * (0.7 + 0.3 * Math.sin(f * 0.25));
  const herniaIdx = n - 3;
  const items = Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1);
    const y = 1.0 - t * 2.0;
    // curva natural (lordosis/cifosis) + patología
    let z = 0.08 * Math.sin(t * Math.PI * 2);
    let x = 0;
    if (pathology === "escoliosis") x = 0.18 * k * Math.sin(t * Math.PI * 1.6 + 0.3);
    if (pathology === "postura") z += 0.18 * k * Math.sin(t * Math.PI);
    return { y, x, z, s: 0.85 + 0.35 * t };
  });
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {items.map((v, i) => (
        <group key={i}>
          <mesh geometry={vertebra()} material={bone} position={[v.x, v.y, v.z]} scale={v.s} />
          {i < n - 1 ? (
            <mesh material={i === herniaIdx && pathology === "hernia" ? hernia : disc} position={[(v.x + items[i + 1].x) / 2, v.y - 0.06, (v.z + items[i + 1].z) / 2 - (i === herniaIdx && pathology === "hernia" ? 0.06 * k : 0)]} scale={[v.s * (1 + (i === herniaIdx && pathology === "hernia" ? 0.25 * k : 0)), 1, v.s * (1 + (i === herniaIdx && pathology === "hernia" ? 0.5 * k : 0))]}>
              <cylinderGeometry args={[0.095, 0.095, 0.035, 20]} />
            </mesh>
          ) : null}
        </group>
      ))}
      {/* médula y raíz nerviosa */}
      <mesh material={M.nerve()} geometry={useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(items.map((v) => new THREE.Vector3(v.x, v.y, v.z - 0.13 * v.s))), 64, 0.03, 8, false), [pathology, k])} />
      {pathology === "hernia" ? (
        <group position={[items[herniaIdx].x + 0.07, items[herniaIdx].y - 0.06, items[herniaIdx].z - 0.14]}>
          <mesh material={M.nerve()} rotation={[0, 0, -0.9]} position={[0.15, -0.12, 0]}><cylinderGeometry args={[0.015, 0.012, 0.4, 8]} /></mesh>
          <Halo color="#ff3a2a" s={0.45 * k} o={0.7 * k} />
        </group>
      ) : null}
    </group>
  );
};

/** Ribcage: costillas, esternón y columna torácica (estilizado). */
export const Ribcage: React.FC<OrganProps> = ({ highlight = 0, position, rotation, scale = 1 }) => {
  const bone = useTissue("#ece2c8", { rim: "#fffaf0", rough: 0.6, clear: 0.2 });
  tint(bone as THREE.MeshPhysicalMaterial, "#ece2c8", null, 0, highlight);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {Array.from({ length: 10 }, (_, i) => {
        const y = 0.45 - i * 0.1;
        const w = 0.32 + 0.12 * Math.sin(((i + 1) / 11) * Math.PI);
        return (
          <mesh key={i} material={bone} position={[0, y, 0]} rotation={[Math.PI / 2 + 0.35, 0, 0]} scale={[w, w * 0.75, 1]}>
            <torusGeometry args={[1, 0.022 / w, 8, 40, Math.PI * (i < 7 ? 1.75 : 1.5)]} />
          </mesh>
        );
      })}
      <mesh material={bone} position={[0, 0.15, 0.3]} rotation={[-0.2, 0, 0]} scale={[0.05, 0.42, 0.02]}><sphereGeometry args={[1, 12, 10]} /></mesh>
      <mesh material={bone} position={[0, 0.05, -0.3]}><cylinderGeometry args={[0.04, 0.05, 1.1, 12]} /></mesh>
    </group>
  );
};

/** Pelvis estilizada (dos alas ilíacas + sacro). */
export const Pelvis: React.FC<OrganProps> = ({ highlight = 0, position, rotation, scale = 1 }) => {
  const geo = useMemo(() => cached("pelvis", () => metaballs("pelvis-mb", [[-0.3, 0.1, 0, 0.18], [-0.22, -0.05, 0.08, 0.12], [0.3, 0.1, 0, 0.18], [0.22, -0.05, 0.08, 0.12], [0, 0.0, -0.15, 0.13], [-0.12, -0.2, 0.15, 0.08], [0.12, -0.2, 0.15, 0.08]], 48)), []);
  const bone = useTissue("#ece2c8", { rim: "#fffaf0", rough: 0.6, clear: 0.2 });
  tint(bone as THREE.MeshPhysicalMaterial, "#ece2c8", null, 0, highlight);
  return <mesh geometry={geo} material={bone} position={position} rotation={rotation} scale={scale} />;
};

/** Skull estilizado (cráneo + mandíbula + órbitas). */
export const Skull: React.FC<OrganProps & { jaw?: number }> = ({ highlight = 0, jaw = 0, position, rotation, scale = 1 }) => {
  const geo = useMemo(() => cached("skull", () => metaballs("skull-mb", [[0, 0.15, -0.05, 0.42], [0, -0.05, 0.18, 0.28], [-0.2, -0.1, 0.18, 0.12], [0.2, -0.1, 0.18, 0.12]], 56)), []);
  const bone = useTissue("#ece2c8", { rim: "#fffaf0", rough: 0.6, clear: 0.2 });
  tint(bone as THREE.MeshPhysicalMaterial, "#ece2c8", null, 0, highlight);
  const dark = useMemo(() => new THREE.MeshBasicMaterial({ color: "#1a1010" }), []);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={geo} material={bone} />
      {[-1, 1].map((s) => <mesh key={s} material={dark} position={[s * 0.15, 0.03, 0.43]} scale={[0.11, 0.1, 0.06]}><sphereGeometry args={[1, 16, 12]} /></mesh>)}
      <mesh material={dark} position={[0, -0.12, 0.45]} scale={[0.045, 0.065, 0.03]}><sphereGeometry args={[1, 12, 10]} /></mesh>
      <group position={[0, -0.25, 0.05]} rotation={[jaw * 0.4, 0, 0]}>
        <mesh material={bone} position={[0, -0.08, 0.12]} scale={[0.24, 0.1, 0.22]}><sphereGeometry args={[1, 24, 14, 0, Math.PI * 2, Math.PI * 0.3, Math.PI * 0.7]} /></mesh>
      </group>
      {Array.from({ length: 8 }, (_, i) => <mesh key={i} material={M.plastic("#fbf8f0")} position={[-0.12 + i * 0.034, -0.25, 0.32 - Math.abs(i - 3.5) * 0.012]} scale={[0.014, 0.025, 0.014]}><sphereGeometry args={[1, 8, 6]} /></mesh>)}
    </group>
  );
};

/**
 * Knee en corte frontal: fémur, tibia, peroné, rótula, cartílago y meniscos.
 * pathology: "artrosis" (el cartílago se adelgaza y aparecen espolones) | "ligamento_roto" (el ligamento cruzado se rompe) | "inflamacion" (líquido).
 */
export const Knee: React.FC<OrganProps> = ({ f, highlight = 0, pathology, level = 1, position, rotation, scale = 1 }) => {
  const k = pathology ? smootherstep(level) : 0;
  const bone = useTissue("#ece2c8", { rim: "#fffaf0", rough: 0.6, clear: 0.2 });
  tint(bone as THREE.MeshPhysicalMaterial, "#ece2c8", null, 0, highlight);
  const femur = useMemo(() => latheProfile([[0.0001, -0.02], [0.2, 0.0], [0.25, 0.08], [0.16, 0.25], [0.1, 0.7], [0.0001, 0.72]], 32, 30), []);
  const tibia = useMemo(() => latheProfile([[0.0001, 0.02], [0.22, 0.0], [0.2, -0.1], [0.1, -0.3], [0.08, -0.72], [0.0001, -0.74]], 32, 30), []);
  const cart = useMemo(() => M.cartilage(), []);
  const lig = useMemo(() => M.tissue("#f2e6d0", "#ffffff"), []);
  const thin = pathology === "artrosis" ? 1 - 0.85 * k : 1;
  const torn = pathology === "ligamento_roto" ? k : 0;
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={femur} material={bone} position={[0, 0.1, 0]} scale={[1, 1, 0.8]} />
      <mesh geometry={tibia} material={bone} position={[0, -0.1, 0]} scale={[1, 1, 0.8]} />
      <mesh material={bone} position={[0.24, -0.35, -0.02]}><cylinderGeometry args={[0.035, 0.03, 0.5, 10]} /></mesh>
      <mesh material={bone} position={[0, 0.08, 0.24]} scale={[0.1, 0.13, 0.05]}><sphereGeometry args={[1, 16, 12]} /></mesh>
      {/* cartílago (se adelgaza en artrosis) */}
      <mesh material={cart} position={[0, 0.09, 0]} scale={[0.22, 0.03 * thin + 0.002, 0.17]}><sphereGeometry args={[1, 24, 10]} /></mesh>
      <mesh material={cart} position={[0, -0.09, 0]} scale={[0.22, 0.025 * thin + 0.002, 0.17]}><sphereGeometry args={[1, 24, 10]} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} material={cart} position={[s * 0.15, -0.06, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.5]}><torusGeometry args={[0.06, 0.022, 8, 20, Math.PI]} /></mesh>)}
      {/* ligamento cruzado */}
      {torn > 0.5 ? (
        <>
          <mesh material={lig} position={[-0.02, 0.05, 0]} rotation={[0, 0, 0.6]}><cylinderGeometry args={[0.018, 0.012, 0.06, 8]} /></mesh>
          <mesh material={lig} position={[0.03, -0.06, 0]} rotation={[0, 0, 0.6]}><cylinderGeometry args={[0.012, 0.018, 0.06, 8]} /></mesh>
          <Halo color="#ff3a2a" s={0.5} o={0.6 + 0.2 * Math.sin(f * 0.3)} />
        </>
      ) : (
        <mesh material={lig} rotation={[0, 0, 0.6]}><cylinderGeometry args={[0.018, 0.018, 0.2, 8]} /></mesh>
      )}
      {pathology === "artrosis" ? (
        <>
          <Specks n={6} seed={4} r={[0.22, 0.02, 0.15]} size={0.025} k={k} mat={bone} surface />
          <Halo color="#ff5a3a" s={0.7 * k} o={0.4} />
        </>
      ) : null}
      {pathology === "inflamacion" ? (
        <mesh material={M.liquid("#f0e08a", 0.4)} scale={[0.32 * (1 + 0.2 * k), 0.24, 0.26]}><sphereGeometry args={[1, 24, 16]} /></mesh>
      ) : null}
    </group>
  );
};

/** Bone en corte (hueso largo): cortical, esponjoso, médula. pathology "osteoporosis" (poros crecen) | "fractura" (level: 0 rota → 1 consolidada). */
export const Bone: React.FC<OrganProps> = ({ f, highlight = 0, pathology, level = 1, position, rotation, scale = 1 }) => {
  const k = pathology ? level : 0;
  const bone = useTissue("#ece2c8", { rim: "#fffaf0", rough: 0.6, clear: 0.2, side: THREE.DoubleSide });
  tint(bone as THREE.MeshPhysicalMaterial, "#ece2c8", null, 0, highlight);
  const marrow = useMemo(() => M.tissue("#d8604a"), []);
  const pores = useMemo(() => {
    const r = rng(9);
    return Array.from({ length: 60 }, () => ({ p: [(r() - 0.5) * 0.26, (r() - 0.5) * 1.2, 0.02 + r() * 0.08] as [number, number, number], s: 0.5 + r() }));
  }, []);
  const holes = pathology === "osteoporosis" ? 0.012 + 0.03 * k : 0.012;
  const frac = pathology === "fractura";
  const gap = frac ? 0.12 * (1 - smootherstep(k)) : 0;
  const halfBone = (s: number) => (
    <group position={[0, s * (0.35 + gap / 2), 0]}>
      <mesh material={bone} scale={[1, s, 1]}>
        <cylinderGeometry args={[0.16, 0.16, 0.7, 32, 1, true, 0, Math.PI]} />
      </mesh>
      <mesh material={marrow} position={[0, 0, -0.01]} rotation={[0, Math.PI, 0]}><planeGeometry args={[0.18, 0.68]} /></mesh>
    </group>
  );
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {halfBone(1)}
      {halfBone(-1)}
      {pores.map((p, i) => (
        <mesh key={i} position={[p.p[0], p.p[1] + Math.sign(p.p[1]) * gap / 2, p.p[2]]} scale={holes * p.s}>
          <sphereGeometry args={[1, 8, 6]} />
          <meshBasicMaterial color="#3a2018" />
        </mesh>
      ))}
      {frac && k > 0.3 ? <mesh material={bone} scale={[0.2, 0.06 * smootherstep(k), 0.2]}><sphereGeometry args={[1, 20, 10]} /></mesh> : null}
      {frac && k < 0.6 ? <Halo color="#ff3a2a" s={0.7} o={0.6 * (1 - k)} /> : null}
      {void f}
    </group>
  );
};

/** Muscle: haz de fibras. pathology "contractura" (nudo tenso que late) | "desgarro" (fibras rotas) | "calambre" (vibra). */
export const Muscle: React.FC<OrganProps> = ({ f, highlight = 0, pathology, level = 1, position, rotation, scale = 1 }) => {
  const k = pathology ? level : 0;
  const mat = useTissue("#b02a3a", { rim: "#ff9a9a" });
  tint(mat as THREE.MeshPhysicalMaterial, "#b02a3a", null, 0, highlight, "#ff2a1a", pathology === "contractura" ? 0.2 * k : 0);
  const fibers = useMemo(() => {
    const r = rng(5);
    return Array.from({ length: 22 }, () => ({ x: (r() - 0.5) * 0.3, z: (r() - 0.5) * 0.3, rr: 0.03 + r() * 0.015 }));
  }, []);
  const knot = pathology === "contractura" ? k : 0;
  const tear = pathology === "desgarro" ? k : 0;
  const shake = pathology === "calambre" ? 0.01 * k * Math.sin(f * 2.5) : 0;
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {fibers.map((fb, i) => {
        const broken = tear > 0 && i % 3 === 0;
        return broken ? (
          [-1, 1].map((s) => (
            <mesh key={`${i}${s}`} material={mat} position={[fb.x + shake, s * (0.3 + 0.08 * tear), fb.z]}>
              <capsuleGeometry args={[fb.rr, 0.5 - 0.1 * tear, 6, 10]} />
            </mesh>
          ))
        ) : (
          <mesh key={i} material={mat} position={[fb.x + shake, 0, fb.z]} scale={[1 + 0.6 * knot * Math.exp(-((fb.x * fb.x + fb.z * fb.z) / 0.02)), 1, 1 + 0.6 * knot]}>
            <capsuleGeometry args={[fb.rr, 1.1, 6, 10]} />
          </mesh>
        );
      })}
      {knot > 0 ? <Halo color="#ff3a2a" s={0.5 * knot} o={0.5 + 0.2 * Math.sin(f * 0.25)} /> : null}
      {tear > 0 ? <Halo color="#ff3a2a" s={0.6 * tear} o={0.6} /> : null}
      <mesh material={M.tissue("#f2e6d0", "#ffffff")} position={[0, 0.78, 0]}><cylinderGeometry args={[0.06, 0.16, 0.25, 16]} /></mesh>
      <mesh material={M.tissue("#f2e6d0", "#ffffff")} position={[0, -0.78, 0]}><cylinderGeometry args={[0.16, 0.06, 0.25, 16]} /></mesh>
    </group>
  );
};

/** Nerve: fibra con vainas de mielina (segmentos) y un impulso que viaja. pathology "dano" (mielina rota, impulso se corta) | "presion" (se estrecha). */
export const Nerve: React.FC<OrganProps> = ({ f, highlight = 0, pathology, level = 1, position, rotation, scale = 1 }) => {
  const k = pathology ? level : 0;
  const axon = useTissue("#f2d16b", { rim: "#fff5c0" });
  tint(axon as THREE.MeshPhysicalMaterial, "#f2d16b", null, 0, highlight);
  const myelin = useMemo(() => M.plastic("#eef0f6"), []);
  const pulse = (f / 45) % 1;
  const cut = pathology === "dano" ? 0.6 : 2;
  const px = -1 + pulse * 2;
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh material={axon} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.035, 0.035, 2.1, 12]} /></mesh>
      {Array.from({ length: 8 }, (_, i) => {
        const x = -0.88 + i * 0.25;
        const damaged = pathology === "dano" && i >= 4 && i <= 5;
        return (
          <mesh key={i} material={myelin} position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]} scale={damaged ? [1 - 0.6 * k, 1, 1 - 0.6 * k] : pathology === "presion" && (i === 3 || i === 4) ? [1 - 0.4 * k, 1, 1 - 0.4 * k] : 1}>
            <capsuleGeometry args={[0.08, 0.12, 8, 16]} />
          </mesh>
        );
      })}
      {px < cut * 0.5 ? <Halo color="#7ae8ff" s={0.35} o={0.9} p={[px, 0, 0.05]} /> : null}
      {pathology === "presion" ? (
        [-1, 1].map((s) => (
          <mesh key={s} material={M.bone()} position={[-0.12, s * (0.2 - 0.06 * k), 0]} scale={[0.2, 0.08, 0.15]}>
            <sphereGeometry args={[1, 16, 10]} />
          </mesh>
        ))
      ) : null}
    </group>
  );
};

// ───────────────────────────── vasos ─────────────────────────────
/** ArteryCross: corte transversal de arteria. pathology "placa" (la placa crece y cierra la luz; LDL alrededor) | "trombo". */
export const ArteryCross: React.FC<OrganProps> = ({ f, highlight = 0, pathology, level = 1, position, rotation, scale = 1 }) => {
  const k = pathology ? smootherstep(level) : 0;
  const wall = useTissue("#c83a4a", { rim: "#ffa0a8", side: THREE.DoubleSide });
  tint(wall as THREE.MeshPhysicalMaterial, "#c83a4a", null, 0, highlight);
  const geo = useMemo(() => cached("artery-ring", () => {
    const g = new THREE.LatheGeometry([new THREE.Vector2(0.5, -0.4), new THREE.Vector2(0.72, -0.4), new THREE.Vector2(0.72, 0.4), new THREE.Vector2(0.5, 0.4), new THREE.Vector2(0.5, -0.4)], 64);
    g.rotateX(Math.PI / 2);
    g.computeVertexNormals();
    return g;
  }), []);
  const plaque = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#e8c050", roughness: 0.6, clearcoat: 0.4 }), []);
  const ldl = useMemo(() => M.plastic("#f2d04a"), []);
  const blood = useMemo(() => M.liquid("#8a0a14", 0.9), []);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={geo} material={wall} />
      <mesh material={blood} position={[0, 0, -0.1]}><circleGeometry args={[0.5, 48]} /></mesh>
      {pathology === "placa" ? (
        <mesh material={plaque} position={[0, -0.5 + 0.18 * k, 0]} scale={[0.42 * k + 0.01, 0.35 * k + 0.01, 0.38]}>
          <sphereGeometry args={[1, 32, 20]} />
        </mesh>
      ) : null}
      {pathology === "trombo" ? <mesh material={M.liquid("#3a0008", 1)} scale={0.38 * k + 0.01}><icosahedronGeometry args={[1, 2]} /></mesh> : null}
      {pathology === "placa"
        ? Array.from({ length: 10 }, (_, i) => {
            const a = i * 0.63 + f * 0.01;
            const r = 0.3 * (1 - 0.6 * k);
            return (
              <mesh key={i} material={ldl} position={[Math.cos(a) * r, Math.sin(a) * r * 0.7 + 0.1 * k, 0.05 + 0.1 * Math.sin(i + f * 0.05)]} scale={0.04}>
                <sphereGeometry args={[1, 10, 8]} />
              </mesh>
            );
          })
        : null}
    </group>
  );
};

/** Vein con válvulas. pathology "varices" (se dilata, se tuerce y las válvulas no cierran: la sangre regresa). */
export const Vein: React.FC<OrganProps> = ({ f, highlight = 0, pathology, level = 1, position, rotation, scale = 1 }) => {
  const k = pathology === "varices" ? smootherstep(level) : 0;
  const wall = useTissue("#5a4aa8", { rim: "#c8c0ff", opacity: 0.55 });
  tint(wall as THREE.MeshPhysicalMaterial, "#5a4aa8", "#6a3a9a", k, highlight);
  const geo = useMemo(() => cached(`vein|${k.toFixed(2)}`, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 12 }, (_, i) => new THREE.Vector3(0.18 * k * Math.sin(i * 1.3), -1 + i * 0.18, 0.1 * k * Math.cos(i * 1.1)))), 120, 0.14 + 0.1 * k, 16, false)), [k]);
  const blood = useMemo(() => M.liquid("#6a0a20", 1), []);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={geo} material={wall} />
      {[-0.5, 0.1, 0.7].map((y, i) => (
        <group key={i} position={[0.18 * k * Math.sin(((y + 1) / 0.18) * 1.3), y, 0]}>
          {[-1, 1].map((s) => <mesh key={s} material={M.tissue("#c8c0ff")} position={[s * 0.06, 0, 0]} rotation={[0, 0, s * (0.5 + 0.6 * k)]} scale={[0.02, 0.13, 0.1]}><sphereGeometry args={[1, 10, 8]} /></mesh>)}
        </group>
      ))}
      {Array.from({ length: 10 }, (_, i) => {
        const c = ((f / 90 + i / 10) % 1);
        // flujo hacia arriba (sano) o que regresa (varices)
        const y = k > 0.5 ? 0.9 - c * 1.8 * (0.5 + 0.5 * Math.sin(i)) : -0.9 + c * 1.8;
        return <mesh key={i} material={blood} position={[0.05 * Math.sin(i), y, 0.05 * Math.cos(i)]} scale={0.04}><sphereGeometry args={[1, 8, 6]} /></mesh>;
      })}
    </group>
  );
};

/** CapillaryBed: red de capilares entre arteriola (roja) y vénula (azul), con oxígeno saliendo. */
export const CapillaryBed: React.FC<OrganProps> = ({ f, highlight = 0, position, rotation, scale = 1 }) => {
  const net = useMemo(() => cached("capillaries", () => {
    const r = rng(14);
    const parts: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 9; i++) {
      const y = -0.6 + i * 0.15;
      const pts = [new THREE.Vector3(-0.9, y + (r() - 0.5) * 0.1, 0), new THREE.Vector3(-0.3, y + (r() - 0.5) * 0.2, (r() - 0.5) * 0.2), new THREE.Vector3(0.3, y + (r() - 0.5) * 0.2, (r() - 0.5) * 0.2), new THREE.Vector3(0.9, y + (r() - 0.5) * 0.1, 0)];
      parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.018, 6, false));
    }
    return mergeGeos(parts);
  }), []);
  const art = useTissue("#d83040", { rim: "#ffa0a8" });
  tint(art as THREE.MeshPhysicalMaterial, "#d83040", null, 0, highlight);
  const vein = useTissue("#5a4ab8", { rim: "#c8c0ff" });
  const cap = useTissue("#a84a8a", { rim: "#ffc0f0" });
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh material={art} position={[-0.95, 0, 0]}><cylinderGeometry args={[0.09, 0.09, 1.5, 16]} /></mesh>
      <mesh material={vein} position={[0.95, 0, 0]}><cylinderGeometry args={[0.1, 0.1, 1.5, 16]} /></mesh>
      <mesh geometry={net} material={cap} />
      {Array.from({ length: 12 }, (_, i) => <Halo key={i} color="#7ac8ff" s={0.08} o={0.8 * Math.max(0, Math.sin(f * 0.1 + i))} p={[-0.6 + (i % 6) * 0.25, -0.5 + Math.floor(i / 6) * 0.6 + 0.05 * Math.sin(f * 0.05 + i), 0.15]} />)}
    </group>
  );
};

/** Aneurysm: arteria con dilatación que crece (level) y late; en level 1 brilla en rojo (riesgo de ruptura). */
export const Aneurysm: React.FC<OrganProps> = ({ f, highlight = 0, level = 1, position, rotation, scale = 1 }) => {
  const k = smootherstep(level);
  const beat = Math.pow(Math.max(0, Math.sin(f * 0.23)), 6);
  const wall = useTissue("#c83a4a", { rim: "#ffa0a8" });
  tint(wall as THREE.MeshPhysicalMaterial, "#c83a4a", "#e0505a", k * 0.4, highlight, "#ff1a1a", 0.3 * k * beat);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh material={wall} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.12, 0.12, 2, 24]} /></mesh>
      <mesh material={wall} scale={(0.12 + 0.3 * k) * (1 + 0.04 * beat)}><sphereGeometry args={[1, 32, 24]} /></mesh>
      {k > 0.7 ? <Halo color="#ff2a2a" s={1.2 * k} o={0.3 + 0.4 * beat} /> : null}
    </group>
  );
};

