/**
 * Proporciones de cada tipo de cuerpo (unidades ≈ metros). Todo el cuerpo se construye a partir de esto,
 * así un niño o una persona mayor usan la misma pose sin ajustes.
 */
export type BodyType = "adulto" | "adulta" | "nino" | "nina" | "adulto_mayor" | "adulta_mayor" | "embarazada";
export type Build = "delgada" | "media" | "robusta";

export type Dims = {
  hipY: number; // altura de la cadera con las piernas rectas
  pelvisR: number;
  torso: number; // largo del tronco (cintura → hombros)
  waist: number;
  chest: number;
  hipW: number; // ancho de cadera (radio)
  bust: number; // 0 = sin busto
  belly: number; // panza (0 = plana)
  shoulderX: number;
  neck: number;
  headR: number;
  upper: number;
  fore: number;
  armR: number;
  thigh: number;
  shin: number;
  legR: number;
  legX: number;
  foot: number;
  stoop: number; // encorvado base (adultos mayores)
};

const ADULT: Dims = {
  hipY: 0.92,
  pelvisR: 0.155,
  torso: 0.52,
  waist: 0.135,
  chest: 0.165,
  hipW: 0.155,
  bust: 0,
  belly: 0,
  shoulderX: 0.19,
  neck: 0.08,
  headR: 0.135,
  upper: 0.29,
  fore: 0.26,
  armR: 0.052,
  thigh: 0.44,
  shin: 0.42,
  legR: 0.078,
  legX: 0.085,
  foot: 0.22,
  stoop: 0,
};

export const dimsFor = (body: BodyType, build: Build = "media", weeks = 30): Dims => {
  let d: Dims = { ...ADULT };
  if (body === "adulta" || body === "adulta_mayor" || body === "embarazada" || body === "nina") {
    d = { ...d, waist: 0.12, chest: 0.15, hipW: 0.165, bust: body === "nina" ? 0 : 1, shoulderX: 0.172, hipY: 0.88, torso: 0.5, armR: 0.046, legR: 0.075, headR: 0.13 };
  }
  if (body === "nino" || body === "nina") {
    // cabeza relativamente grande (1/5 de la altura), extremidades cortas
    const k = 0.6;
    d = { ...d, hipY: d.hipY * k, pelvisR: d.pelvisR * 0.75, torso: d.torso * 0.66, waist: d.waist * 0.82, chest: d.chest * 0.78, hipW: d.hipW * 0.75, shoulderX: d.shoulderX * 0.75, neck: 0.05, headR: d.headR * 0.95, upper: d.upper * k, fore: d.fore * k, armR: d.armR * 0.75, thigh: d.thigh * k, shin: d.shin * k, legR: d.legR * 0.75, legX: d.legX * 0.8, foot: d.foot * 0.68, bust: 0 };
  }
  if (body === "adulto_mayor" || body === "adulta_mayor") d = { ...d, stoop: 0.18, belly: d.belly + 0.25, hipY: d.hipY - 0.02 };
  if (body === "embarazada") d = { ...d, belly: 0.35 + 1.0 * Math.min(1, Math.max(0, (weeks - 12) / 28)) };
  if (build === "delgada") d = { ...d, waist: d.waist * 0.88, chest: d.chest * 0.9, hipW: d.hipW * 0.9, armR: d.armR * 0.88, legR: d.legR * 0.88 };
  if (build === "robusta") d = { ...d, waist: d.waist * 1.3, chest: d.chest * 1.15, hipW: d.hipW * 1.15, armR: d.armR * 1.2, legR: d.legR * 1.18, belly: d.belly + 0.45, shoulderX: d.shoulderX * 1.08 };
  return d;
};

/** Ropa: qué material lleva cada parte del cuerpo. "skin" = piel descubierta. */
export type Outfit = "casual" | "pijama" | "deportiva" | "bata_paciente" | "bata_medica" | "enfermeria" | "scrubs" | "oficina" | "escolar" | "vestido";
export type OutfitParts = {
  torso: string;
  upper: string; // brazo superior
  fore: string | "skin"; // antebrazo
  pelvis: string;
  thigh: string;
  shin: string | "skin";
  shoe: string;
  coat?: string; // bata/abrigo encima (faldón hasta la rodilla)
  skirt?: string; // falda / vestido
  tie?: string;
  collar?: string;
  stethoscope?: boolean;
  vneck?: boolean; // filipina con cuello en V
  pocket?: boolean; // bolsillo en el pecho izquierdo
};

export const outfitParts = (o: Outfit, c: { top: string; bottom: string; accent: string }): OutfitParts => {
  switch (o) {
    case "pijama":
      return { torso: c.top, upper: c.top, fore: c.top, pelvis: c.top, thigh: c.top, shin: c.top, shoe: "#d9c4b0", collar: c.accent };
    case "deportiva":
      return { torso: c.top, upper: c.top, fore: "skin", pelvis: c.bottom, thigh: c.bottom, shin: "skin", shoe: "#f2f2f2" };
    case "bata_paciente":
      return { torso: "#a9c8e8", upper: "#a9c8e8", fore: "skin", pelvis: "#a9c8e8", thigh: "skin", shin: "skin", shoe: "#e8e8e8", skirt: "#a9c8e8" };
    case "bata_medica":
      return { torso: "#dfe4ec", upper: "#dfe4ec", fore: "#dfe4ec", pelvis: c.bottom, thigh: c.bottom, shin: c.bottom, shoe: "#2e2f36", coat: "#dfe4ec", collar: c.top, stethoscope: true };
    case "enfermeria":
      return { torso: c.top, upper: c.top, fore: "skin", pelvis: c.top, thigh: c.top, shin: c.top, shoe: "#f2f2f2", collar: c.top };
    case "scrubs":
      // filipina quirúrgica (pijama médica) con cuello en V, bolsillo y estetoscopio al cuello
      return { torso: c.top, upper: c.top, fore: "skin", pelvis: c.top, thigh: c.top, shin: c.top, shoe: "#22252e", stethoscope: true, vneck: true, pocket: true };
    case "oficina":
      return { torso: "#eef1f6", upper: "#eef1f6", fore: "#eef1f6", pelvis: c.bottom, thigh: c.bottom, shin: c.bottom, shoe: "#2a2420", tie: c.accent, collar: "#eef1f6" };
    case "escolar":
      return { torso: "#f4f6fa", upper: "#f4f6fa", fore: "skin", pelvis: c.bottom, thigh: c.bottom, shin: "skin", shoe: "#2a2420", collar: "#f4f6fa" };
    case "vestido":
      return { torso: c.top, upper: c.top, fore: "skin", pelvis: c.top, thigh: "skin", shin: "skin", shoe: c.accent, skirt: c.top };
    default:
      return { torso: c.top, upper: c.top, fore: "skin", pelvis: c.bottom, thigh: c.bottom, shin: c.bottom, shoe: "#efefef" };
  }
};

export type Hair = "corto" | "largo" | "recogido" | "rizado" | "rizado_alto" | "calvo" | "canas_lados" | "bebe";
