import React from "react";
import { defineEpisode } from "../../src/engine/types";
import { ramp } from "../../src/engine/timing";
import { C } from "../../src/engine/theme";
import { Stage, VesselWalls, RedCellFlow, Bokeh, VesselLights } from "../../src/kit";
import words from "./words.json";

/**
 * __TITLE__
 * Escenas: una por idea del guion. Usa t.w("palabra") para que cada cosa caiga 0-3 frames antes de decirse.
 * Ejemplos: episodes/apendicitis/episode.tsx y episodes/demo/episode.tsx · Catálogo de piezas: composición KitShowcase.
 */
export default defineEpisode({
  slug: "__SLUG__",
  title: "__TITLE__",
  words,
  audio: "ep/__SLUG__/audio.wav",
  tail: 1.2,
  cover: { frame: (t) => Math.round(t.end * 0.6), lines: ["Titular", "*en dorado", "*¿por qué?"] },
  scenes: (t) => [
    {
      id: "gancho",
      from: 0,
      render: ({ f }) => (
        <Stage f={f} bg={C.bloodDeep} cam={[{ f: 0, pos: [-4, 0.4, 12], look: [0, 0, 0], fov: 40 }, { f: 120, pos: [1, 0, 9], look: [0.5, -0.2, 0], fov: 36 }]}>
          <VesselLights />
          <VesselWalls f={f} />
          <RedCellFlow f={f} />
          <Bokeh f={f} />
        </Stage>
      ),
      // labels: [{ text: "Etiqueta", at: t.w("palabra") - 2, x: 50, y: 65, tone: "gold" }],
      // callouts: [{ at: t.w("dosis") - 2, x: 50, y: 34, value: "100", unit: "mg" }],
    },
  ],
});

// evita la advertencia de import sin uso mientras la plantilla está vacía
void ramp;
