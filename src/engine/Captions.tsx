import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FONT } from "./theme";
import type { Word } from "./types";

type Chunk = { words: Word[]; s: number; e: number };

/** Agrupa palabras en frases cortas: corta en puntuación, pausas o al pasar ~22 caracteres. */
export const chunkWords = (words: Word[], maxChars = 22, pause = 0.35): Chunk[] => {
  const out: Chunk[] = [];
  let cur: Word[] = [];
  const flush = () => {
    if (cur.length) out.push({ words: cur, s: cur[0].s, e: cur[cur.length - 1].e });
    cur = [];
  };
  words.forEach((w, i) => {
    const next = words[i + 1];
    cur.push(w);
    const chars = cur.map((x) => x.w).join(" ").length;
    const endsSentence = /[.!?…:;]$/.test(w.w);
    const comma = /,$/.test(w.w);
    const gap = next ? next.s - w.e : 99;
    if (endsSentence || gap > pause || chars >= maxChars || (comma && chars > 10)) flush();
  });
  flush();
  return out;
};

/**
 * Subtítulos estilo karaoke arriba (como la referencia): la palabra que se está diciendo va en blanco y negrita,
 * las ya dichas atenuadas y las que faltan reservan su espacio, así el texto no salta.
 */
export const Captions: React.FC<{ words: Word[]; top?: number; size?: number }> = ({ words, top = 7.5, size = 60 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const chunks = useMemo(() => chunkWords(words), [words]);

  const idx = chunks.findIndex((c, i) => {
    const nextS = chunks[i + 1]?.s ?? Infinity;
    return t >= c.s - 0.05 && t < Math.min(nextS - 0.05, c.e + 0.6);
  });
  if (idx < 0) return null;
  const chunk = chunks[idx];
  let currentI = -1;
  chunk.words.forEach((w, i) => {
    if (t >= w.s - 0.03) currentI = i;
  });

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        data-qa="caption"
        style={{
          position: "absolute",
          top: `${top}%`,
          left: "7%",
          right: "7%",
          textAlign: "center",
          fontFamily: FONT,
          fontSize: size,
          lineHeight: 1.18,
          letterSpacing: "0.005em",
        }}
      >
        {chunk.words.map((w, i) => {
          const shown = i <= currentI;
          const current = i === currentI;
          return (
            <span
              key={i}
              style={{
                fontWeight: current ? 800 : 500,
                color: current ? "#ffffff" : "rgba(255,255,255,0.62)",
                visibility: shown ? "visible" : "hidden",
                textShadow: current
                  ? "0 0 18px rgba(255,255,255,0.35), 0 3px 14px rgba(0,0,0,0.75)"
                  : "0 3px 14px rgba(0,0,0,0.75)",
              }}
            >
              {w.w}
              {i < chunk.words.length - 1 ? " " : ""}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
