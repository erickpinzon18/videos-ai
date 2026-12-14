import React, { useMemo } from "react";
import * as THREE from "three";
import { MarchingCubes } from "three/examples/jsm/objects/MarchingCubes.js";
import { useGLTF } from "@react-three/drei";
import { staticFile } from "remotion";
import { C } from "../engine/theme";
import { rimMaterial } from "./materials";

const BODY_SCALE = 1.45;
const BODY_Y = -0.05;

/**
 * Corazón estilizado procedural (metaballs + tubos): ventrículos, aurículas, aorta, tronco pulmonar y
 * coronarias. `beat` usa el frame para latir. `highlight` ilumina una coronaria (p. ej. donde está el infarto).
 */
export const Heart: React.FC<{ f: number; bpm?: number; position?: [number, number, number]; rotation?: [number, number, number]; scale?: number; blockage?: number }> = ({
  f,
  bpm = 66,
  position,
  rotation,
  scale = 1,
  blockage = 0,
}) => {
  const muscle = useMemo(() => rimMaterial({ color: "#7a1222", rim: "#ff6f6f", rimStrength: 0.35, roughness: 0.45, clearcoat: 0.6 }), []);
  const artery = useMemo(() => rimMaterial({ color: "#b0222e", rim: "#ffb0a0", rimStrength: 0.5, roughness: 0.35, clearcoat: 0.8 }), []);
  const vein = useMemo(() => rimMaterial({ color: "#4a3f96", rim: "#c8c0ff", rimStrength: 0.5, roughness: 0.4, clearcoat: 0.6 }), []);
  const coronary = useMemo(() => rimMaterial({ color: C.platelet, rim: C.plateletLight, rimStrength: 0.6, emissive: "#5a3500", emissiveIntensity: 0.5 }), []);
  const dead = useMemo(() => new THREE.MeshStandardMaterial({ color: "#2a0a14", roughness: 0.8, transparent: true, opacity: 0.85 }), []);

  const body = useMemo(() => {
    const mc = new MarchingCubes(56, muscle, false, false, 60000);
    mc.reset();
    // [x, y, z, fuerza] en el cubo 0..1
    const balls: [number, number, number, number][] = [
      [0.52, 0.42, 0.5, 1.05], // ventrículo izquierdo
      [0.4, 0.46, 0.56, 0.8], // ventrículo derecho
      [0.5, 0.3, 0.5, 0.55], // ápex
      [0.47, 0.22, 0.5, 0.25],
      [0.58, 0.62, 0.46, 0.5], // aurícula izquierda
      [0.36, 0.62, 0.52, 0.5], // aurícula derecha
    ];
    for (const [x, y, z, s] of balls) mc.addBall(x, y, z, s, 12);
    mc.update();
    return mc;
  }, [muscle]);

  const tubes = useMemo(() => {
    const T = (pts: THREE.Vector3[], r: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 96, r, 16, false);
    const V = (p: [number, number, number][]) => p.map((x) => new THREE.Vector3(...x));
    // las coronarias se trazan por direcciones (azimut desde +z, elevación) y se pegan a la superficie con raycast
    const mesh = body as unknown as THREE.Mesh;
    mesh.scale.setScalar(BODY_SCALE);
    mesh.position.set(0, BODY_Y, 0);
    mesh.updateMatrixWorld(true);
    const ray = new THREE.Raycaster();
    const center = new THREE.Vector3(0, BODY_Y, 0);
    const onSurface = (path: [number, number][]) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i < path.length - 1; i++) {
        for (let k = 0; k < 8; k++) {
          const t = k / 8;
          const az = path[i][0] + (path[i + 1][0] - path[i][0]) * t;
          const el = path[i][1] + (path[i + 1][1] - path[i][1]) * t;
          const dir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
          ray.set(center.clone().addScaledVector(dir, 4), dir.clone().negate());
          const hit = ray.intersectObject(mesh, false)[0];
          if (hit) pts.push(hit.point.clone().addScaledVector(dir, 0.025));
        }
      }
      return pts.length > 1 ? pts : V([[0, 0, 0], [0, 0.01, 0]]);
    };
    return {
      aorta: T(V([[0.05, 0.3, -0.05], [0.05, 0.7, 0], [-0.08, 0.92, -0.02], [-0.35, 0.9, -0.12], [-0.45, 0.6, -0.25], [-0.45, 0.1, -0.35]]), 0.1),
      pulmonary: T(V([[-0.12, 0.3, 0.2], [-0.1, 0.62, 0.2], [0.12, 0.76, 0.15], [0.38, 0.72, 0.05]]), 0.085),
      cava: T(V([[-0.3, 0.85, -0.1], [-0.3, 0.35, -0.05]]), 0.075),
      lad: T(onSurface([[0.05, 0.75], [0.15, 0.35], [0.25, -0.1], [0.3, -0.55], [0.25, -1.1]]), 0.035),
      lcx: T(onSurface([[0.2, 0.7], [0.7, 0.55], [1.2, 0.35], [1.7, 0.1]]), 0.032),
      rca: T(onSurface([[-0.15, 0.7], [-0.7, 0.5], [-1.2, 0.2], [-1.6, -0.2]]), 0.032),
    };
  }, [body]);

  // latido: contracción rápida + relajación lenta
  const ph = ((f / 30) * bpm) / 60;
  const beat = Math.pow(Math.max(0, Math.sin(ph * Math.PI * 2)), 6);
  const s = scale * (1 - 0.045 * beat);

  return (
    <group position={position} rotation={rotation} scale={[s, s * (1 - 0.02 * beat), s]}>
      <primitive object={body} />
      <mesh geometry={tubes.aorta} material={artery} />
      <mesh geometry={tubes.pulmonary} material={vein} />
      <mesh geometry={tubes.cava} material={vein} />
      <mesh geometry={tubes.lad} material={coronary} />
      <mesh geometry={tubes.lcx} material={coronary} />
      <mesh geometry={tubes.rca} material={coronary} />
      {/* zona sin riego bajo una obstrucción de la descendente anterior */}
      {blockage > 0 ? (
        <mesh material={dead} position={[0.12, -0.3, 0.3]} scale={[0.16 * blockage, 0.2 * blockage, 0.1 * blockage]}>
          <sphereGeometry args={[1, 24, 16]} />
        </mesh>
      ) : null}
    </group>
  );
};

/**
 * Modelo GLTF/GLB desde public/models (órganos, huesos, etc.). Anota fuente y licencia en public/models/CREDITS.md.
 * Remotion espera la carga gracias al Suspense de ThreeCanvas.
 */
export const Model: React.FC<{ file: string; position?: [number, number, number]; rotation?: [number, number, number]; scale?: number; tint?: string }> = ({ file, position, rotation, scale = 1, tint }) => {
  const gltf = useGLTF(staticFile(`models/${file}`));
  const scene = useMemo(() => {
    const s = gltf.scene.clone(true);
    if (tint)
      s.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh) m.material = rimMaterial({ color: tint, rim: "#ffffff", rimStrength: 0.4 });
      });
    return s;
  }, [gltf, tint]);
  return <primitive object={scene} position={position} rotation={rotation} scale={scale} />;
};
