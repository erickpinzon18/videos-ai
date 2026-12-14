import React, { useMemo } from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Captions } from "./Captions";
import { Callout, Label } from "./Overlays";
import { makeTiming, FPS } from "./timing";
import type { EpisodeDef, Scene } from "./types";

/** Resuelve `to` de cada escena (si falta, termina donde empieza la siguiente) y la duración total. */
export const resolveEpisode = (ep: EpisodeDef) => {
  const t = makeTiming(ep.words, FPS);
  const total = Math.max(t.end + Math.round((ep.tail ?? 1.2) * FPS), FPS * 2);
  const raw = ep.scenes(t);
  const scenes: (Scene & { to: number })[] = raw.map((s, i) => ({ ...s, to: s.to ?? raw[i + 1]?.from ?? total }));
  for (const s of scenes) {
    // error claro en vez de un "durationInFrames must be positive" críptico
    if (s.to - s.from + (s.fadeIn ?? 0) <= 0)
      throw new Error(`Escena "${s.id}": termina (${s.to}) antes de empezar (${s.from}). ¿Usaste la ocurrencia correcta de la palabra en t.w()?`);
  }
  return { t, total, scenes };
};

const SceneLayer: React.FC<{ scene: Scene & { to: number }; t: ReturnType<typeof makeTiming> }> = ({ scene, t }) => {
  const local = useCurrentFrame();
  const dur = scene.to - scene.from;
  const fadeIn = scene.fadeIn ?? 0;
  const opacity = fadeIn > 0 ? interpolate(local, [0, fadeIn], [0, 1], { extrapolateRight: "clamp" }) : 1;
  const flash = scene.flash ? interpolate(local, [0, 2, 9], [0.95, 0.7, 0], { extrapolateRight: "clamp" }) : 0;
  return (
    <AbsoluteFill style={{ opacity }}>
      {scene.render({ f: local, abs: local + scene.from, dur, p: local / dur, t })}
      {/* etiquetas/cifras usan frames absolutos: las corremos al tiempo local */}
      <Sequence from={-scene.from} layout="none">
        {(scene.labels ?? []).map((l, i) => (
          <Label key={`l${i}`} {...l} until={l.until ?? scene.to} />
        ))}
        {(scene.callouts ?? []).map((c, i) => (
          <Callout key={`c${i}`} {...c} until={c.until ?? scene.to} />
        ))}
        {scene.overlay ? scene.overlay({ f: local, abs: local + scene.from, dur, p: local / dur, t }) : null}
      </Sequence>
      {flash > 0 ? <AbsoluteFill style={{ background: "#fff", opacity: flash }} /> : null}
    </AbsoluteFill>
  );
};

/** Qué audio suena: todo (voz mezclada + efectos), sólo efectos (pista para CapCut) o nada. */
export type AudioLayer = "all" | "sfx" | "none";

/** Ensambla un episodio: escenas en secuencia (con fundidos opcionales), subtítulos, audio y efectos. */
export const Episode: React.FC<{ ep: EpisodeDef; hideCaptions?: boolean; audio?: AudioLayer }> = ({ ep, hideCaptions, audio = "all" }) => {
  const { t, scenes } = useMemo(() => resolveEpisode(ep), [ep]);
  const sfx = useMemo(() => (ep.sfx ? ep.sfx(t) : []), [ep, t]);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {scenes.map((s, i) => {
        // con fundido, la escena arranca antes y se superpone a la anterior
        const from = s.from - (s.fadeIn ?? 0);
        return (
          <Sequence key={s.id} name={s.id} from={from} durationInFrames={s.to - from} premountFor={15}>
            <SceneLayer scene={{ ...s, from }} t={t} />
          </Sequence>
        );
      })}
      {!hideCaptions && !ep.noCaptions ? <Captions words={ep.words} /> : null}
      {ep.audio && audio === "all" ? <Audio src={staticFile(ep.audio)} /> : null}
      {(audio === "none" ? [] : sfx).map((s, i) => (
        <Sequence key={`sfx${i}`} from={s.at} layout="none">
          <Audio src={staticFile(s.src)} volume={s.volume ?? 0.6} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
