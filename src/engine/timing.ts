import type { Timing, Word } from "./types";

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;

/** minúsculas, sin acentos ni signos: "¡Rompe!" → "rompe" */
export const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9ñ%-]/g, "");

export const makeTiming = (words: Word[], fps = FPS): Timing => {
  const find = (word: string, n = 1) => {
    const key = norm(word);
    let k = 0;
    for (const x of words) {
      if (norm(x.w) === key && ++k === n) return x;
    }
    throw new Error(`La palabra "${word}" (ocurrencia ${n}) no está en words.json`);
  };
  const sec = (s: number) => Math.round(s * fps);
  return {
    fps,
    words,
    w: (word, n) => sec(find(word, n).s),
    we: (word, n) => sec(find(word, n).e),
    sec,
    end: words.length ? sec(words[words.length - 1].e) : 0,
  };
};

// ---------- curvas y utilidades deterministas (nada de Math.random ni relojes: cada frame debe ser reproducible)

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const smoothstep = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};
export const smootherstep = (x: number) => {
  const t = clamp01(x);
  return t * t * t * (t * (t * 6 - 15) + 10);
};
/** 0→1 entre los frames a y b con smootherstep */
export const ramp = (f: number, a: number, b: number) => smootherstep((f - a) / Math.max(1, b - a));
export const easeOutBack = (x: number, k = 1.7) => {
  const t = clamp01(x) - 1;
  return 1 + t * t * ((k + 1) * t + k);
};
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** generador pseudoaleatorio con semilla (mulberry32) */
export const rng = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
