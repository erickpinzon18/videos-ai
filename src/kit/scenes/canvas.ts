import { useMemo } from "react";
import * as THREE from "three";
import { FONT } from "../../engine/theme";

/**
 * Textura dibujada con canvas 2D (pantallas, letreros, números). Se redibuja en cada render con `draw`,
 * así un monitor puede mostrar un ECG que avanza con el frame y sigue siendo determinista.
 */
export const useCanvasTexture = (w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) => {
  const { canvas, tex } = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return { canvas: c, tex: t };
  }, [w, h]);
  const g = canvas.getContext("2d")!;
  g.clearRect(0, 0, w, h);
  draw(g, w, h);
  tex.needsUpdate = true;
  return tex;
};

/** Fuente del proyecto para textos dibujados en canvas. */
export const canvasFont = (px: number, weight = 800) => `${weight} ${px}px ${FONT}, Arial, sans-serif`;

/** Trazo de ECG (latido estilizado) que avanza con f. type: normal | taqui | fibrilacion | infarto (ST elevado) | plano */
export const drawECG = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, f: number, type: "normal" | "taqui" | "fibrilacion" | "infarto" | "plano" = "normal", color = "#3dff7a") => {
  const period = type === "taqui" ? 26 : 48; // px por latido
  const beat = (u: number) => {
    // u 0..1 dentro de un latido
    if (type === "plano") return 0;
    if (type === "fibrilacion") return 0.25 * Math.sin(u * 37) * Math.sin(u * 13 + 1) + 0.12 * Math.sin(u * 91);
    const p = 0.12 * Math.exp(-((u - 0.18) ** 2) / 0.002);
    const q = -0.15 * Math.exp(-((u - 0.34) ** 2) / 0.0003);
    const r = 1.0 * Math.exp(-((u - 0.37) ** 2) / 0.0004);
    const sW = -0.25 * Math.exp(-((u - 0.4) ** 2) / 0.0004);
    const st = type === "infarto" ? 0.32 * (u > 0.41 && u < 0.6 ? 1 : 0) : 0;
    const t = (type === "infarto" ? 0.45 : 0.25) * Math.exp(-((u - 0.62) ** 2) / 0.004);
    return p + q + r + sW + st + t;
  };
  g.save();
  g.strokeStyle = color;
  g.lineWidth = Math.max(2, h * 0.04);
  g.shadowColor = color;
  g.shadowBlur = h * 0.12;
  g.beginPath();
  const offset = f * 4;
  const head = (offset % w);
  for (let i = 0; i <= w; i += 2) {
    const u = (((i + offset) % period) + period) % period / period;
    const yy = y + h * 0.62 - beat(u) * h * 0.5;
    if (i === 0) g.moveTo(x + i, yy);
    else g.lineTo(x + i, yy);
  }
  g.stroke();
  void head;
  g.restore();
};
