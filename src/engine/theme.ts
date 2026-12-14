import { loadFont } from "@remotion/google-fonts/Montserrat";

export const { fontFamily: FONT } = loadFont("normal", {
  weights: ["500", "700", "800", "900"],
  subsets: ["latin", "latin-ext"],
});

/** Paleta común del kit (estilo "dentro del cuerpo", oscuro y saturado). */
export const C = {
  // sangre / vaso
  bloodDeep: "#2a0407",
  blood: "#5c0a12",
  wall: "#8e1f2a",
  wallLight: "#c4505a",
  endothelium: "#f0a3a8",
  rbc: "#c81d25",
  rbcRim: "#ff6b5e",
  // plaquetas / placa
  platelet: "#e8b03c",
  plateletLight: "#ffd77a",
  plaque: "#b9902f",
  plaqueCore: "#3a2410",
  // vista molecular
  navyDeep: "#060b2e",
  navy: "#101a5c",
  proteinBlue: "#3d63e6",
  proteinOrange: "#f08a1c",
  channel: "#0b0f2b",
  // texto
  text: "#ffffff",
  textDim: "rgba(255,255,255,0.55)",
  gold: "#f3c34d",
  // células
  membrane: "#ff9ab3",
  nucleus: "#6a3fc8",
};

/** colores CPK para átomos */
export const ATOM: Record<string, { color: string; r: number }> = {
  H: { color: "#f2f2f2", r: 0.25 },
  C: { color: "#3a3a3a", r: 0.36 },
  N: { color: "#3657ff", r: 0.35 },
  O: { color: "#e8322b", r: 0.34 },
  S: { color: "#f2c82e", r: 0.42 },
  P: { color: "#ff8c1a", r: 0.42 },
  Cl: { color: "#38d14a", r: 0.42 },
  F: { color: "#8ee05a", r: 0.3 },
  Na: { color: "#a35cf2", r: 0.48 },
  K: { color: "#8f40d4", r: 0.55 },
  Ca: { color: "#3dff7a", r: 0.5 },
  Fe: { color: "#e06633", r: 0.45 },
};
