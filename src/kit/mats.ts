import * as THREE from "three";
import { rimMaterial } from "./materials";

/**
 * Presets de material con nombre, para que todas las piezas del kit se vean de la misma familia.
 * Cada llamada con los mismos argumentos devuelve el MISMO material (caché): no crear materiales por frame.
 * Si una pieza necesita animar el color de un material, que cree el suyo con rimMaterial dentro de useMemo.
 */
const cache = new Map<string, THREE.Material>();
const memo = <T extends THREE.Material>(key: string, make: () => T): T => {
  const hit = cache.get(key);
  if (hit) return hit as T;
  const m = make();
  cache.set(key, m);
  return m;
};

/** Tonos de piel (de claro a oscuro), pensados para representar a Latinoamérica con respeto. */
export const SKIN = {
  s1: "#f3cfb3",
  s2: "#e6b391",
  s3: "#d39a74",
  s4: "#b97c56",
  s5: "#8f5a3a",
  s6: "#623b25",
} as const;
export type SkinTone = keyof typeof SKIN;

/** Paleta de ropa y objetos: saturada pero no chillona, legible sobre azul marino. */
export const CLOTH = {
  teal: "#2f8fa6",
  blue: "#3a63c9",
  navy: "#283a63",
  purple: "#7b4fb5",
  green: "#3a9a6a",
  olive: "#6f7d3a",
  orange: "#d0703a",
  red: "#c43c3c",
  pink: "#d9739a",
  yellow: "#e2b33c",
  white: "#eef1f6",
  gray: "#7d8597",
  charcoal: "#3a3f4b",
  denim: "#3d5a8a",
  brown: "#7a5236",
  scrubs: "#3fa39a",
} as const;

export const M = {
  /** Piel con "subsuperficie" falsa: borde cálido y un poco de emisión rojiza. */
  skin: (tone: string) =>
    memo(`skin|${tone}`, () => {
      const c = new THREE.Color(tone);
      const warm = c.clone().lerp(new THREE.Color("#ff9a7a"), 0.5);
      return rimMaterial({ color: tone, rim: `#${warm.getHexString()}`, rimStrength: 0.35, rimPower: 2.6, roughness: 0.55, clearcoat: 0.15, emissive: "#3a0e05", emissiveIntensity: 0.12 });
    }),
  /** Tela: mate, sin clearcoat, borde suave. */
  fabric: (color: string) => memo(`fabric|${color}`, () => rimMaterial({ color, rim: "#ffffff", rimStrength: 0.12, rimPower: 3, roughness: 0.85, clearcoat: 0 })),
  /** Plástico de juguete / aparatos. */
  plastic: (color: string) => memo(`plastic|${color}`, () => rimMaterial({ color, rim: "#ffffff", rimStrength: 0.15, rimPower: 3, roughness: 0.35, clearcoat: 0.6 })),
  /** Metal satinado (instrumental, patas de cama). */
  metal: (color = "#b9c0cc") => memo(`metal|${color}`, () => {
    const m = new THREE.MeshPhysicalMaterial({ color, metalness: 0.85, roughness: 0.3, clearcoat: 0.3, envMapIntensity: 1 });
    return m;
  }),
  /** Vidrio estilizado: transparente con borde brillante (sin transmisión real, que es cara). */
  glass: (tint = "#dfefff", opacity = 0.28) =>
    memo(`glass|${tint}|${opacity}`, () => {
      const m = rimMaterial({ color: tint, rim: "#ffffff", rimStrength: 0.9, rimPower: 2.2, roughness: 0.05, clearcoat: 1, transparent: true, opacity });
      m.depthWrite = false;
      return m;
    }),
  /** Tejido húmedo (órganos): clearcoat alto. */
  tissue: (color: string, rim = "#ffd0d4") => memo(`tissue|${color}|${rim}`, () => rimMaterial({ color, rim, rimStrength: 0.25, rimPower: 3.2, roughness: 0.42, clearcoat: 0.7 })),
  muscle: () => memo("muscle", () => rimMaterial({ color: "#9b2433", rim: "#ff8a8a", rimStrength: 0.25, rimPower: 3, roughness: 0.5, clearcoat: 0.5 })),
  fat: () => memo("fat", () => rimMaterial({ color: "#e8c062", rim: "#fff1c4", rimStrength: 0.2, rimPower: 3, roughness: 0.6, clearcoat: 0.3 })),
  bone: () => memo("bone", () => rimMaterial({ color: "#e9dfc8", rim: "#fffaf0", rimStrength: 0.22, rimPower: 3, roughness: 0.6, clearcoat: 0.2 })),
  cartilage: () => memo("cartilage", () => rimMaterial({ color: "#bfe2e6", rim: "#ffffff", rimStrength: 0.35, rimPower: 2.6, roughness: 0.3, clearcoat: 0.8, transparent: true, opacity: 0.9 })),
  mucosa: () => memo("mucosa", () => rimMaterial({ color: "#d9707e", rim: "#ffc8d0", rimStrength: 0.25, rimPower: 3, roughness: 0.4, clearcoat: 0.8 })),
  nerve: () => memo("nerve", () => rimMaterial({ color: "#f2d16b", rim: "#fff5c0", rimStrength: 0.4, rimPower: 2.6, roughness: 0.4, clearcoat: 0.5, emissive: "#4a3500", emissiveIntensity: 0.3 })),
  /** Líquidos: sangre, pus, moco, agua. */
  liquid: (color: string, opacity = 0.85) =>
    memo(`liquid|${color}|${opacity}`, () => rimMaterial({ color, rim: "#ffffff", rimStrength: 0.5, rimPower: 2.4, roughness: 0.08, clearcoat: 1, transparent: opacity < 1, opacity })),
  /** Brillo puro (dolor, señales, pantallas): no le afecta la luz ni el tone mapping. */
  glow: (color: string) => memo(`glow|${color}`, () => new THREE.MeshBasicMaterial({ color, toneMapped: false })),
  /** Sombra de contacto suave (textura radial negra). */
  shadow: () => memo("shadow", () => new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false })),
};

let _shadowTex: THREE.Texture | null = null;
/** Textura radial negra para sombras de contacto. */
export const shadowTexture = () => {
  if (_shadowTex) return _shadowTex;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, "rgba(0,0,0,0.55)");
  grd.addColorStop(0.6, "rgba(0,0,0,0.25)");
  grd.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  _shadowTex = new THREE.CanvasTexture(c);
  return _shadowTex;
};
