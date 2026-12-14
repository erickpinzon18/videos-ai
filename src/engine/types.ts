import type React from "react";

/** Una palabra de la narración con sus tiempos en segundos (salida de tools/transcribe.sh). */
export type Word = { w: string; s: number; e: number };

/** Herramientas de tiempo que recibe cada episodio para ubicar escenas sobre la voz. */
export type Timing = {
  fps: number;
  words: Word[];
  /** frame en que empieza la palabra (n = ocurrencia, 1 = la primera). Lanza error si no existe. */
  w: (word: string, n?: number) => number;
  /** frame en que termina la palabra */
  we: (word: string, n?: number) => number;
  /** segundos → frame */
  sec: (s: number) => number;
  /** frame final de la narración */
  end: number;
};

export type LabelSpec = {
  text: string;
  /** frame (absoluto) en que aparece; usa t.w("palabra") - 2 */
  at: number;
  /** frame en que desaparece (por defecto, fin de la escena) */
  until?: number;
  /** posición en % de la pantalla (0-100) */
  x: number;
  y: number;
  tone?: "gold" | "light" | "red" | "blue";
};

export type CalloutSpec = {
  at: number;
  until?: number;
  x: number;
  y: number;
  /** texto grande, p. ej. "162-325" */
  value?: string;
  /** unidad pequeña junto al número, p. ej. "mg" */
  unit?: string;
  /** ícono animado opcional */
  icon?: "clock" | "check" | "cross" | "warning" | "thermometer" | "hospital";
};

/** Contexto que recibe el render de cada escena. */
export type SceneCtx = {
  /** frame local dentro de la escena (0 = inicio de la escena) */
  f: number;
  /** frame absoluto del episodio */
  abs: number;
  /** duración de la escena en frames */
  dur: number;
  /** progreso 0..1 de la escena */
  p: number;
  t: Timing;
};

export type Scene = {
  id: string;
  /** frame absoluto de inicio */
  from: number;
  /** frame absoluto de fin (exclusivo). Si falta, dura hasta el inicio de la siguiente escena. */
  to?: number;
  /** frames de fundido de entrada desde la escena anterior (0 = corte seco) */
  fadeIn?: number;
  /** destello blanco al entrar (típico después del gancho) */
  flash?: boolean;
  render: (ctx: SceneCtx) => React.ReactNode;
  labels?: LabelSpec[];
  /** gráficos 2D encima de la escena (ECGLine, Checklist, CountUp...). Usan frames absolutos (at = t.w(...)). */
  overlay?: (ctx: SceneCtx) => React.ReactNode;
  callouts?: CalloutSpec[];
};

export type SfxSpec = { at: number; src: string; volume?: number };

export type EpisodeDef = {
  slug: string;
  title: string;
  /** narración con tiempos por palabra */
  words: Word[];
  /** audio final (mezcla de voz + música) dentro de public/, p. ej. "ep/demo/audio.wav" */
  audio?: string;
  /** segundos extra al final después de la última palabra */
  tail?: number;
  scenes: (t: Timing) => Scene[];
  sfx?: (t: Timing) => SfxSpec[];
  /** ocultar subtítulos (por defecto se muestran) */
  noCaptions?: boolean;
  cover: {
    /** frame del episodio que se usa de fondo para la portada */
    frame: (t: Timing) => number;
    /** líneas del titular; la línea marcada con * se resalta */
    lines: string[];
  };
};

export const defineEpisode = (e: EpisodeDef) => e;
