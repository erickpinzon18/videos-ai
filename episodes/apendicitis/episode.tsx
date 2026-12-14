import React from "react";
import { defineEpisode } from "../../src/engine/types";
import type { Timing } from "../../src/engine/types";
import { ramp } from "../../src/engine/timing";
import { Stage, Bokeh, MolecularLights, Person, Plate, HospitalSign, Gut, GutLights } from "../../src/kit";
import type { Pose } from "../../src/kit";
import words from "./words.json";

/**
 * Apendicitis: síntomas y cuándo ir a urgencias (30 s).
 * Dos mundos: persona sobre azul marino (síntomas) y dentro del abdomen en rojo oscuro (el apéndice).
 * Fuentes en evidence.md (PMID 30215950, 28214369, 30323692, 32295644, 41233355, 26460662).
 */
const NAVY = "#0b1233";
const BELLY = "#1c0508";

// cambia de pose con una mezcla corta para que no salte
const poseSeq = (abs: number, seq: [number, Pose][]) => {
  let i = 0;
  while (i < seq.length - 1 && abs >= seq[i + 1][0]) i++;
  const [at, pose] = seq[i];
  return { pose, from: i > 0 ? seq[i - 1][1] : undefined, blend: i > 0 ? ramp(abs, at, at + 8) : 1 };
};

const People: React.FC<{ children: React.ReactNode; f: number; cam: React.ComponentProps<typeof Stage>["cam"] }> = ({ children, f, cam }) => (
  <Stage f={f} bg={NAVY} cam={cam}>
    <MolecularLights />
    {children}
    <Bokeh f={f} count={35} color="#7f9cff" opacity={0.25} area={[14, 10, 0]} z={[-6, -2]} />
  </Stage>
);

const Belly: React.FC<{ children: React.ReactNode; f: number; cam: React.ComponentProps<typeof Stage>["cam"]; focus?: number }> = ({ children, f, cam, focus }) => (
  <Stage f={f} bg={BELLY} cam={cam} post={focus ? { focus, bokeh: 2.5 } : undefined}>
    <GutLights />
    {children}
    <Bokeh f={f} count={45} color="#ff9a8a" opacity={0.25} z={[-6, -1]} />
  </Stage>
);

export default defineEpisode({
  slug: "apendicitis",
  title: "Apendicitis: cuándo ir a urgencias",
  words,
  audio: "ep/apendicitis/audio.wav",
  tail: 1.2,
  cover: { frame: (t: Timing) => t.w("pus") - 4, lines: ["¿Dolor de panza?", "*¿Es el", "*apéndice?"] },
  sfx: (t) => [
    { at: 0, src: "sfx/heartbeat.wav", volume: 0.35 },
    { at: t.w("Ojo") - 4, src: "sfx/whoosh.wav", volume: 0.5 },
    { at: t.w("toser") - 2, src: "sfx/pop.wav", volume: 0.4 },
    { at: t.w("urgencias") - 2, src: "sfx/chime.wav", volume: 0.45 },
    { at: t.w("reviente") - 2, src: "sfx/thump.wav", volume: 0.6 },
  ],
  scenes: (t) => [
    {
      // GANCHO: dolor que empieza en el ombligo y baja a la derecha
      id: "gancho",
      from: 0,
      render: ({ f, abs }) => (
        <People f={f} cam={[{ f: 0, pos: [0.6, 1.35, 3.6], look: [-0.05, 1.15, 0], fov: 36 }, { f: 115, pos: [0.2, 1.15, 2.7], look: [-0.06, 1.05, 0], fov: 34 }]}>
          <Person f={f} pose="hunch" from="stand" blend={ramp(abs, 0, 18)} pain={ramp(abs, 4, 16)} painMove={ramp(abs, t.w("baja") - 4, t.w("derecha") + 4)} rotation={[0, 0.25, 0]} />
        </People>
      ),
      labels: [
        { text: "Ombligo", at: t.w("ombligo") - 2, until: t.w("baja"), x: 50, y: 66, tone: "light" },
        { text: "Abajo a la derecha", at: t.w("derecha") - 2, x: 50, y: 70, tone: "red" },
      ],
    },
    {
      // entramos al abdomen: colon, íleon y apéndice
      id: "abdomen",
      from: t.w("Ojo") - 2,
      flash: true,
      render: ({ f }) => (
        <Belly f={f} cam={[{ f: 0, pos: [0.8, 0.4, 16], look: [0.5, 0.2, 0], fov: 40 }, { f: 70, pos: [1.2, -0.6, 10], look: [0.6, -0.8, 0], fov: 38 }, { f: 160, pos: [2.0, -1.2, 7.2], look: [0.7, -1.4, 0.4], fov: 36 }]}>
          <Gut f={f} />
        </Belly>
      ),
      labels: [{ text: "Apéndice", at: t.w("apendicitis") - 2, x: 50, y: 70, tone: "gold" }],
    },
    {
      // se inflama: se hincha, se pone rojo, pus
      id: "inflama",
      from: t.w("Cuando") - 2,
      render: ({ f, abs }) => (
        <Belly f={f} cam={[{ f: 0, pos: [-1.6, -0.8, 8.4], look: [0.6, -1.5, 0.4], fov: 36, roll: -3 }, { f: 140, pos: [-0.9, -1.3, 7.6], look: [0.7, -1.7, 0.4], fov: 35, roll: -1 }]}>
          <Gut f={f} inflame={ramp(abs, t.w("inflama"), t.w("pus") + 6)} />
        </Belly>
      ),
      labels: [{ text: "Apéndice inflamado", at: t.w("hincha") - 2, x: 50, y: 72, tone: "red" }],
    },
    {
      // señales: dolor abajo a la derecha, peor al toser o brincar
      id: "senales",
      from: t.w("Las") - 2,
      fadeIn: 8,
      render: ({ f, abs }) => {
        const p = poseSeq(abs, [
          [0, "hunch"],
          [t.w("toser") - 4, "cough"],
          [t.w("brincar") - 2, "hop"],
        ]);
        const flare = abs > t.w("toser") - 4 ? 1.35 : 1;
        return (
          <People f={f} cam={[{ f: 0, pos: [0.7, 1.2, 5.2], look: [0, 1.05, 0], fov: 36 }, { f: 150, pos: [0.3, 1.1, 4.8], look: [0, 1.05, 0], fov: 35 }]}>
            <Person f={f} {...p} pain={flare} painMove={1} rotation={[0, 0.3, 0]} shirt="#8a4fb5" />
          </People>
        );
      },
      labels: [
        { text: "Abajo a la derecha", at: t.w("dolor") - 2, until: t.w("toser") - 4, x: 50, y: 72, tone: "red" },
        { text: "Duele al toser o brincar", at: t.w("toser") - 2, x: 50, y: 72, tone: "red" },
      ],
    },
    {
      // náuseas, sin hambre y fiebre
      id: "nausea-fiebre",
      from: t.w("náuseas") - 2,
      render: ({ f, abs }) => (
        <People f={f} cam={[{ f: 0, pos: [0.4, 1.45, 3.1], look: [0, 1.25, 0], fov: 36 }, { f: 80, pos: [0.1, 1.45, 2.6], look: [0, 1.3, 0], fov: 34 }]}>
          <Person f={f} pose="hunch" nausea={ramp(abs, t.w("náuseas") - 4, t.w("náuseas") + 8)} fever={ramp(abs, t.w("fiebre") - 6, t.w("fiebre") + 6)} pain={0.8} painMove={1} shirt="#3a9a6a" />
          <Plate position={[0.05, 0.85, 0.75]} scale={0.22} push={ramp(abs, t.w("hambre") - 2, t.w("hambre") + 12)} />
        </People>
      ),
      callouts: [
        { at: t.w("hambre") - 2, until: t.w("fiebre") - 2, x: 72, y: 72, icon: "cross" },
        { at: t.w("fiebre") - 2, x: 18, y: 36, icon: "thermometer" },
      ],
      labels: [
        { text: "Náuseas", at: t.w("náuseas") - 2, until: t.w("hambre") - 2, x: 50, y: 86, tone: "light" },
        { text: "Sin hambre", at: t.w("hambre") - 2, until: t.w("fiebre") - 2, x: 50, y: 86, tone: "light" },
        { text: "Fiebre", at: t.w("fiebre") - 2, x: 50, y: 86, tone: "red" },
      ],
    },
    {
      // si dura horas y empeora: a urgencias
      id: "urgencias",
      from: t.w("Si") - 2,
      fadeIn: 6,
      render: ({ f }) => (
        <People f={f} cam={[{ f: 0, pos: [-0.2, 1.5, 8.2], look: [0.15, 1.15, 0], fov: 38 }, { f: 95, pos: [0.3, 1.4, 7.0], look: [0.4, 1.15, 0], fov: 36 }]}>
          <Person f={f} pose="walk" pain={1} painMove={1} position={[-0.95 + Math.min(f, 95) * 0.011, 0, 0]} rotation={[0, 1.0, 0]} shirt="#c0603a" />
          <HospitalSign f={f} glow={ramp(f, 30, 60)} position={[1.05, 0, -0.6]} scale={0.6} rotation={[0, -0.35, 0]} />
        </People>
      ),
      labels: [{ text: "Ve a urgencias", at: t.w("urgencias") - 2, x: 50, y: 72, tone: "red" }],
      callouts: [{ at: t.w("horas") - 2, until: t.w("urgencias") - 2, x: 50, y: 30, icon: "clock" }],
    },
    {
      // esperar aumenta el riesgo de que se reviente (perforación)
      id: "ruptura",
      from: t.w("Mientras") - 2,
      fadeIn: 8,
      render: ({ f, abs }) => (
        <Belly f={f} cam={[{ f: 0, pos: [3.4, -1.0, 11], look: [0.9, -2.2, 0.4], fov: 36 }, { f: 120, pos: [2.6, -1.5, 9.6], look: [0.9, -2.4, 0.4], fov: 35 }]}>
          <Gut f={f} inflame={1} rupture={ramp(abs, t.w("reviente") - 2, t.w("reviente") + 26)} />
        </Belly>
      ),
      callouts: [
        { at: t.w("esperas") - 2, until: t.w("riesgo") - 2, x: 50, y: 30, value: "+24", unit: "h", icon: "clock" },
        { at: t.w("riesgo") - 2, x: 50, y: 30, value: "17-32", unit: "%" },
      ],
      labels: [{ text: "se perfora", at: t.w("riesgo") + 4, x: 50, y: 40, tone: "red" }],
    },
  ],
});
