import React from "react";
import { AbsoluteFill } from "remotion";
import { FONT } from "../engine/theme";
import { Showroom } from "./Showroom";
import type { World } from "./Showroom";

/**
 * Cuadrícula de variantes con etiqueta (para el catálogo): cada celda recibe su posición en el mundo.
 * Cámara frontal; filas de abajo más cerca para que tapen el cuerpo de las de arriba (útil en caras).
 */
export const Lineup: React.FC<{
  f: number;
  items: { label: string; node: (pos: [number, number, number]) => React.ReactNode }[];
  cols?: number;
  dx?: number; // separación horizontal
  dy?: number; // separación vertical entre filas
  dz?: number; // cada fila más cerca de cámara
  focusY?: number; // altura del objeto que queda centrada en su celda
  dist?: number; // distancia de cámara a la primera fila
  fov?: number;
  world?: World;
  labelDy?: number; // dónde va la etiqueta respecto al centro de la celda (en unidades del mundo)
}> = ({ f, items, cols = 3, dx = 0.9, dy = 2.0, dz = 0, focusY = 0.95, dist = 9, fov = 30, world = "studio", labelDy = -1.0 }) => {
  const rows = Math.ceil(items.length / cols);
  const cell = (i: number) => {
    const r = Math.floor(i / cols);
    const c = i % cols;
    const n = Math.min(cols, items.length - r * cols);
    const x = (c - (n - 1) / 2) * dx;
    const y = ((rows - 1) / 2 - r) * dy;
    const z = r * dz;
    return { x, y, z };
  };
  // proyección simple (cámara en z = dist mirando a -z) para colocar las etiquetas en pantalla
  const tanH = Math.tan(((fov / 2) * Math.PI) / 180);
  const toScreen = (x: number, y: number, z: number) => {
    const depth = dist - z;
    const hh = tanH * depth;
    const hw = hh * (1080 / 1920);
    return { left: 50 + (x / hw) * 50, top: 50 - (y / hh) * 50 };
  };
  return (
    <AbsoluteFill>
      <Showroom f={f} world={world} cam={[{ f: 0, pos: [0, 0, dist], look: [0, 0, 0], fov }]}>
        {items.map((it, i) => {
          const { x, y, z } = cell(i);
          return <React.Fragment key={i}>{it.node([x, y - focusY, z])}</React.Fragment>;
        })}
      </Showroom>
      {items.map((it, i) => {
        const { x, y, z } = cell(i);
        const s = toScreen(x, y + labelDy, z);
        return (
          <div
            key={i}
            style={{ position: "absolute", left: `${s.left}%`, top: `${s.top}%`, transform: "translate(-50%,-50%)", fontFamily: FONT, fontWeight: 700, fontSize: 30, color: "#fff", background: "rgba(0,0,0,0.45)", padding: "4px 12px", borderRadius: 10, whiteSpace: "nowrap" }}
          >
            {it.label}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
