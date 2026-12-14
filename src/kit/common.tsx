import React from "react";
import { shadowTexture } from "./mats";

/** Sombra de contacto suave bajo un objeto apoyado en el piso (y = 0). */
export const GroundShadow: React.FC<{ r?: number; opacity?: number; position?: [number, number, number]; squash?: number }> = ({ r = 0.5, opacity = 1, position = [0, 0, 0], squash = 1 }) => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[position[0], position[1] + 0.003, position[2]]} scale={[r * 2, r * 2 * squash, 1]} renderOrder={-1}>
    <planeGeometry args={[1, 1]} />
    <meshBasicMaterial map={shadowTexture()} transparent opacity={opacity} depthWrite={false} />
  </mesh>
);

/** Gira su contenido una vuelta completa cada `period` frames (catálogo, vitrinas). */
export const Turntable: React.FC<{ f: number; period?: number; tilt?: number; children: React.ReactNode }> = ({ f, period = 240, tilt = 0, children }) => (
  <group rotation={[tilt, (f / period) * Math.PI * 2, 0]}>{children}</group>
);
