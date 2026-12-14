import React from "react";
import { defineEpisode } from "../../src/engine/types";
import { ramp } from "../../src/engine/timing";
import { Stage, VesselWalls, RedCellFlow, PlateletFlow, Bokeh, VesselLights, Platelet, PlateletPlug, Plaque } from "../../src/kit";
import { C } from "../../src/engine/theme";
import words from "./words.json";

/**
 * Episodio de prueba del motor: "cómo una plaqueta tapa una herida" (voz provisional de macOS).
 * Sirve de ejemplo para copiar: cada escena = rango de palabras + cámara + piezas del kit + etiquetas.
 */
export default defineEpisode({
  slug: "demo",
  title: "Cómo una plaqueta tapa una herida",
  words,
  audio: "ep/demo/audio.wav",
  tail: 1.2,
  cover: { frame: (t) => t.w("tapón") + 20, lines: ["Cuando te cortas", "*¿quién tapa", "*la herida?"] },
  sfx: (t) => [{ at: t.w("despiertan") - 2, src: "sfx/pop.wav", volume: 0.5 }],
  scenes: (t) => [
    {
      // GANCHO: plano general del vaso con la sangre corriendo
      id: "gancho",
      from: 0,
      render: ({ f }) => (
        <Stage f={f} bg={C.bloodDeep} cam={[{ f: 0, pos: [-6, 0.5, 13], look: [0, 0, 0], fov: 40 }, { f: 110, pos: [2, 0, 9], look: [1, -0.3, 0], fov: 36 }]}>
          <VesselLights />
          <VesselWalls f={f} />
          <RedCellFlow f={f} count={140} />
          <PlateletFlow f={f} count={24} />
          <Bokeh f={f} />
        </Stage>
      ),
    },
    {
      // plaquetas viajando "dormidas": cámara cerca que acompaña el flujo
      id: "plaquetas",
      from: t.w("Las") - 2,
      flash: true,
      render: ({ f }) => (
        <Stage
          f={f}
          bg={C.bloodDeep}
          cam={[{ f: 0, pos: [-2, -0.6, 4.2], look: [0, -0.4, -0.6], fov: 34, roll: 4 }, { f: 120, pos: [1.5, -0.4, 3.6], look: [2.5, -0.3, -0.6], fov: 32, roll: 2 }]}
          post={{ focus: 4, bokeh: 3 }}
        >
          <VesselLights />
          <VesselWalls f={f} />
          <RedCellFlow f={f} count={90} speed={0.06} />
          <PlateletFlow f={f} count={40} speed={0.05} size={0.32} seed={8} zRange={[-1.2, 0.8]} />
          <Bokeh f={f} count={40} />
        </Stage>
      ),
      labels: [{ text: "Plaqueta", at: t.w("plaquetas") - 2, until: t.w("Al"), x: 50, y: 62, tone: "gold" }],
    },
    {
      // primer plano de una plaqueta que se activa al tocar la pared rota
      id: "activacion",
      from: t.w("Al") - 2,
      render: ({ f, abs }) => (
        <Stage f={f} bg={C.bloodDeep} cam={[{ f: 0, pos: [0, 0.6, 5.5], look: [0, 0, 0], fov: 30 }, { f: 150, pos: [0.8, 0.3, 4.2], look: [0, 0, 0], fov: 30 }]}>
          <VesselLights />
          <group position={[0, 2.6, -3]}>
            <VesselWalls f={f} />
          </group>
          <Platelet active={ramp(abs, t.w("despiertan") - 4, t.w("brazos") + 6)} seed={3} scale={0.5} rotation={[0.4, f * 0.01, 0.2]} />
          <Bokeh f={f} count={50} z={[2, 5]} />
        </Stage>
      ),
      labels: [{ text: "Plaqueta activada", at: t.w("brazos") - 2, x: 50, y: 70, tone: "gold" }],
    },
    {
      // se forma el tapón sobre la lesión y el flujo se frena
      id: "tapon",
      from: t.w("pocos") - 6,
      fadeIn: 8,
      render: ({ f, abs }) => {
        const plug = ramp(abs, t.w("pocos"), t.w("tapón") + 10);
        return (
          <Stage f={f} bg={C.bloodDeep} cam={[{ f: 0, pos: [-1.5, 0.2, 9], look: [0, -1.2, 0], fov: 38 }, { f: 160, pos: [0.5, -0.4, 7], look: [0, -1.5, 0], fov: 36 }]}>
            <VesselLights />
            <VesselWalls f={f} />
            <Plaque f={f} height={0.6} width={3.5} rupture={1} />
            <PlateletPlug progress={plug} position={[0, -2.6, 0]} radius={2} height={1.8} />
            <RedCellFlow f={f} count={110} slow={plug * 0.7} />
            <Bokeh f={f} />
          </Stage>
        );
      },
      labels: [{ text: "Tapón plaquetario", at: t.w("tapón") - 2, x: 50, y: 66, tone: "gold" }],
      callouts: [{ at: t.w("minutos") - 2, until: t.w("tapón") - 4, x: 50, y: 34, icon: "clock" }],
    },
  ],
});
