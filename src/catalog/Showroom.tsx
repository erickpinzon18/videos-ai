import React from "react";
import { Stage } from "../engine/Stage";
import type { CamKey } from "../engine/Stage";
import { StudioLights, HomeLights, ClinicLights, BodyLights, MicroLights } from "../kit/lights";

/** Mundos visuales: fondo + luces + reflejos. Úsalos también en episodios para mantener el estilo. */
export const WORLDS = {
  studio: { bg: "#0b1233", Lights: StudioLights, env: 0.35 },
  home: { bg: "#1f1712", Lights: HomeLights, env: 0.3 },
  night: { bg: "#0a0e22", Lights: () => <HomeLights night />, env: 0.2 },
  outdoor: { bg: "#8fc4f2", Lights: HomeLights, env: 0.45 },
  clinic: { bg: "#13233a", Lights: ClinicLights, env: 0.45 },
  body: { bg: "#1c0508", Lights: BodyLights, env: 0.25 },
  micro: { bg: "#060b2e", Lights: MicroLights, env: 0.3 },
} as const;
export type World = keyof typeof WORLDS;

/** Escenario listo: Stage + luces del mundo + reflejos. */
export const Showroom: React.FC<{ f: number; world?: World; cam?: CamKey[]; post?: React.ComponentProps<typeof Stage>["post"]; children: React.ReactNode }> = ({ f, world = "studio", cam, post, children }) => {
  const w = WORLDS[world];
  const L = w.Lights as React.FC;
  return (
    <Stage f={f} bg={w.bg} env={w.env} post={post} creep={0} cam={cam ?? [{ f: 0, pos: [0, 0.2, 6], look: [0, 0, 0], fov: 35 }]}>
      <L />
      {children}
    </Stage>
  );
};
