import React, { useMemo } from "react";
import { AbsoluteFill, Sequence } from "remotion";
import { Episode, resolveEpisode } from "./Episode";
import { FONT, C } from "./theme";
import type { EpisodeDef } from "./types";

/**
 * Portada vertical: un fotograma del episodio congelado + titular grande.
 * En `cover.lines`, una línea que empieza con * se pinta resaltada (dorado).
 */
export const Cover: React.FC<{ ep: EpisodeDef }> = ({ ep }) => {
  const { t } = useMemo(() => resolveEpisode(ep), [ep]);
  const frame = ep.cover.frame(t);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {/* Sequence con from negativo adelanta el reloj del episodio hasta `frame` (Freeze no llega a las escenas anidadas) */}
      <Sequence from={-frame} layout="none">
        <Episode ep={ep} hideCaptions />
      </Sequence>
      <AbsoluteFill
        style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.78) 0%, rgba(0,0,0,0.35) 38%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)" }}
      />
      <div
        style={{
          position: "absolute",
          top: "9%",
          left: "6%",
          right: "6%",
          textAlign: "center",
          fontFamily: FONT,
          fontWeight: 900,
          textTransform: "uppercase",
          lineHeight: 1.02,
          letterSpacing: "-0.01em",
        }}
      >
        {ep.cover.lines.map((line, i) => {
          const hi = line.startsWith("*");
          const text = hi ? line.slice(1) : line;
          return (
            <div
              key={i}
              style={{
                fontSize: hi ? 124 : 84,
                color: hi ? C.gold : "#fff",
                textShadow: "0 6px 30px rgba(0,0,0,0.8)",
                margin: hi ? "6px 0" : 0,
              }}
            >
              {text}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
