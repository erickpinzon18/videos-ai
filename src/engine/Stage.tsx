import React, { useLayoutEffect } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { EffectComposer, Bloom, Vignette, DepthOfField, Noise, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { useVideoConfig } from "remotion";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { lerp, smootherstep } from "./timing";

export type V3 = [number, number, number];

/** Una toma de cámara: en el frame f la cámara está en pos mirando a look. */
export type CamKey = { f: number; pos: V3; look?: V3; fov?: number; roll?: number; cut?: boolean };

/**
 * Interpola entre tomas con smootherstep (glide). `cut: true` en una toma hace corte seco al llegar a ella.
 * Además aplica un push-in lento constante (`creep`, fracción por frame) para que ninguna toma quede congelada.
 */
export const camAt = (keys: CamKey[], f: number, creep = 0.0018) => {
  const ks = [...keys].sort((a, b) => a.f - b.f);
  let i = 0;
  while (i < ks.length - 1 && f >= ks[i + 1].f) i++;
  const a = ks[i];
  const b = ks[i + 1];
  let k = 0;
  if (b && !b.cut && f > a.f) k = smootherstep((f - a.f) / (b.f - a.f));
  const mix = (x: V3, y: V3): V3 => [lerp(x[0], y[0], k), lerp(x[1], y[1], k), lerp(x[2], y[2], k)];
  const look = mix(a.look ?? [0, 0, 0], (b && !b.cut ? b.look : a.look) ?? [0, 0, 0]);
  let pos = b && !b.cut ? mix(a.pos, b.pos) : a.pos;
  // push-in: acerca la cámara hacia el punto que mira, proporcional al tiempo transcurrido en la escena
  const push = Math.min(0.35, f * creep);
  pos = [lerp(pos[0], look[0], push), lerp(pos[1], look[1], push), lerp(pos[2], look[2], push)];
  const fov = lerp(a.fov ?? 35, (b && !b.cut ? b.fov : a.fov) ?? a.fov ?? 35, k);
  const roll = lerp(a.roll ?? 0, (b && !b.cut ? b.roll : a.roll) ?? 0, k);
  return { pos, look, fov, roll };
};

const Rig: React.FC<{ keys: CamKey[]; f: number; creep?: number }> = ({ keys, f, creep }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    const c = camAt(keys, f, creep);
    camera.position.set(...c.pos);
    camera.up.set(Math.sin((c.roll * Math.PI) / 180), Math.cos((c.roll * Math.PI) / 180), 0);
    camera.lookAt(...c.look);
    camera.fov = c.fov;
    camera.near = 0.05;
    camera.far = 400;
    camera.updateProjectionMatrix();
  });
  return null;
};

// reflejos suaves (vidrio, metal, piel) con un cuarto virtual de three: determinista y sin archivos
const envCache = new WeakMap<THREE.WebGLRenderer, THREE.Texture>();
const EnvMap: React.FC<{ intensity: number }> = ({ intensity }) => {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useLayoutEffect(() => {
    let tex = envCache.get(gl);
    if (!tex) {
      const pm = new THREE.PMREMGenerator(gl);
      tex = pm.fromScene(new RoomEnvironment(), 0.04).texture;
      pm.dispose();
      envCache.set(gl, tex);
    }
    scene.environment = tex;
    scene.environmentIntensity = intensity;
  }, [gl, scene, intensity]);
  return null;
};

export type PostOpts = {
  bloom?: number; // intensidad (0 = sin bloom)
  bloomThreshold?: number;
  vignette?: number;
  /** desenfoque de fondo: distancia de foco en unidades del mundo (desde la cámara) */
  focus?: number;
  /** cantidad de bokeh (0 = sin DOF) */
  bokeh?: number;
  grain?: number;
};

/**
 * Escenario 3D de una escena: lienzo a pantalla completa, cámara animada por tomas, fondo, niebla y postproceso
 * (bloom suave + viñeta + DOF opcional). Todo depende del frame, así cada render es idéntico.
 */
export const Stage: React.FC<{
  f: number;
  cam: CamKey[];
  creep?: number;
  bg?: string;
  fog?: [string, number, number];
  post?: PostOpts;
  /** intensidad de reflejos del entorno (0 = sin entorno, como antes; 0.3-0.6 recomendado en piezas nuevas) */
  env?: number;
  children: React.ReactNode;
}> = ({ f, cam, creep, bg = "#000000", fog, post = {}, env = 0, children }) => {
  const { width, height } = useVideoConfig();
  const { bloom = 0.4, bloomThreshold = 0.9, vignette = 0.55, focus, bokeh = 0, grain = 0 } = post;
  const c0 = camAt(cam, f, creep);
  return (
    <ThreeCanvas
      width={width}
      height={height}
      gl={{ antialias: true, toneMapping: THREE.NoToneMapping, outputColorSpace: THREE.SRGBColorSpace, preserveDrawingBuffer: true }}
      camera={{ fov: c0.fov, position: c0.pos, near: 0.05, far: 400 }}
      dpr={1}
    >
      <color attach="background" args={[bg]} />
      {fog ? <fog attach="fog" args={fog} /> : null}
      <Rig keys={cam} f={f} creep={creep} />
      {env > 0 ? <EnvMap intensity={env} /> : null}
      {children}
      <EffectComposer multisampling={4} enableNormalPass={false}>
        <>{bokeh > 0 && focus !== undefined ? <DepthOfField target={undefined} focusDistance={0} focalLength={0.02} bokehScale={bokeh} worldFocusDistance={focus} worldFocusRange={focus * 0.35} /> : null}</>
        <>{bloom > 0 ? <Bloom intensity={bloom} luminanceThreshold={bloomThreshold} luminanceSmoothing={0.2} mipmapBlur /> : null}</>
        <>{grain > 0 ? <Noise opacity={grain} premultiply /> : null}</>
        <Vignette offset={0.28} darkness={vignette} />
        {/* el composer renderiza a texturas y se salta el tone mapping del renderer: lo aplicamos aquí (NEUTRAL conserva el color) */}
        <ToneMapping mode={ToneMappingMode.NEUTRAL} />
      </EffectComposer>
    </ThreeCanvas>
  );
};
