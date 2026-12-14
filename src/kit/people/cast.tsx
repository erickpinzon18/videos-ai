import React from "react";
import { Human } from "./Human";
import type { HumanProps } from "./Human";

/**
 * Elenco fijo: personajes que se ven IGUAL en todos los episodios (misma piel, pelo y ropa).
 * <Cast.Doctora f={f} pose="explain" talk={1} />  ·  cualquier prop de Human se puede sobrescribir.
 */
type P = Omit<HumanProps, "body"> & Partial<Pick<HumanProps, "body">>;
const make = (base: Partial<HumanProps>) => {
  const C: React.FC<P> = (p) => <Human {...(base as HumanProps)} {...p} />;
  return C;
};

/** Dr. Vic Armenta: cabello negro rizado con volumen arriba, barba completa, filipina gris, estetoscopio negro y reloj. */
const drVic: Partial<HumanProps> = { body: "adulto", build: "media", skin: "#cf9a76", hair: "rizado_alto", hairColor: "#17100c", beard: "completa", brow: 1.5, eyeColor: "#2a1a10", outfit: "scrubs", colors: { top: "#7c7f87" }, watch: "#141414" };

export const Cast = {
  Doctora: make({ body: "adulta", skin: "s3", hair: "recogido", hairColor: "#2a1a12", outfit: "bata_medica", colors: { top: "#5a8fd6", bottom: "#2b3550" } }),
  /** El doctor principal de todos los episodios es el Dr. Vic (Cast.Doctor y Cast.DrVic son el mismo). */
  Doctor: make(drVic),
  Enfermera: make({ body: "adulta", skin: "s2", hair: "recogido", hairColor: "#4a2e1e", outfit: "enfermeria", colors: { top: "#3fa39a" } }),
  Enfermero: make({ body: "adulto", skin: "s5", hair: "corto", hairColor: "#140e0c", outfit: "enfermeria", colors: { top: "#3a63c9" } }),
  Paciente: make({ body: "adulto", skin: "s3", hair: "corto", hairColor: "#2a1d16", outfit: "casual", colors: { top: "#2f8fa6", bottom: "#3d5a8a" } }),
  Pacienta: make({ body: "adulta", skin: "s4", hair: "largo", hairColor: "#24160f", outfit: "casual", colors: { top: "#c4566e", bottom: "#3d5a8a" } }),
  Nino: make({ body: "nino", skin: "s3", hair: "corto", hairColor: "#24180f", outfit: "casual", colors: { top: "#e2b33c", bottom: "#3d5a8a" } }),
  Nina: make({ body: "nina", skin: "s2", hair: "recogido", hairColor: "#5a3420", outfit: "vestido", colors: { top: "#7b4fb5", accent: "#e8e8e8" } }),
  Abuelo: make({ body: "adulto_mayor", skin: "s3", hair: "canas_lados", hairColor: "#d9d9dd", outfit: "casual", glasses: true, colors: { top: "#7a5236", bottom: "#4a4f5c" } }),
  Abuela: make({ body: "adulta_mayor", skin: "s2", hair: "recogido", hairColor: "#dcdce2", outfit: "vestido", glasses: true, colors: { top: "#6f7d3a", accent: "#3a3f4b" } }),
  Embarazada: make({ body: "embarazada", skin: "s4", hair: "largo", hairColor: "#2a1a10", outfit: "vestido", weeks: 32, colors: { top: "#d9739a", accent: "#f2f2f2" } }),
  Deportista: make({ body: "adulto", skin: "s5", hair: "rizado", hairColor: "#120c0a", outfit: "deportiva", colors: { top: "#d0703a", bottom: "#283a63" } }),
  DrVic: make(drVic),
  Oficinista: make({ body: "adulta", skin: "s1", hair: "largo", hairColor: "#6a4026", outfit: "oficina", colors: { bottom: "#3a3f4b", accent: "#3a63c9" } }),
};
export type CastName = keyof typeof Cast;
