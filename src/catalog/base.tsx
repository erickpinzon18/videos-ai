import React from "react";
import { ramp } from "../engine/timing";
import { C } from "../engine/theme";
import { Heart, Protein, Molecule, Cell, Pill, VesselWalls, RedCellFlow, PlateletFlow, Bokeh, Platelet, PlateletPlug, Plaque, Gut } from "../kit";
import { Showroom } from "./Showroom";
import { Turntable } from "../kit/common";
import { Stage } from "../engine/Stage";
import { VesselLights } from "../kit";
import cafeina from "../kit/molecules/caffeine.json";
import type { CatalogEntry } from "./types";

/** Piezas que ya existían antes de la biblioteca grande. */
export const BASE: CatalogEntry[] = [
  {
    id: "vaso",
    cat: "kit-base",
    name: "Interior de arteria",
    desc: "VesselWalls + RedCellFlow + PlateletFlow + Bokeh: corte de arteria con sangre fluyendo en +x.",
    usage: `<Stage f={f} bg={C.bloodDeep} cam={...}><VesselLights /><VesselWalls f={f} /><RedCellFlow f={f} /><PlateletFlow f={f} /><Bokeh f={f} /></Stage>`,
    render: (f) => (
      <Stage f={f} bg={C.bloodDeep} cam={[{ f: 0, pos: [-5, 0.5, 12], look: [0, 0, 0], fov: 40 }]}>
        <VesselLights />
        <VesselWalls f={f} />
        <RedCellFlow f={f} count={120} />
        <PlateletFlow f={f} count={20} />
        <Bokeh f={f} />
      </Stage>
    ),
  },
  {
    id: "plaqueta",
    cat: "kit-base",
    name: "Plaqueta / tapón / placa",
    desc: "Platelet (active 0..1 saca espículas), PlateletPlug (progress 0..1), Plaque (grow, rupture).",
    usage: `<Platelet active={ramp(abs, a, b)} scale={0.5} />  <PlateletPlug progress={p} />  <Plaque f={f} grow={1} rupture={r} />`,
    render: (f) => (
      <Stage f={f} bg={C.bloodDeep} cam={[{ f: 0, pos: [0, 0.4, 7], look: [0, -0.6, 0], fov: 36 }]}>
        <VesselLights />
        <Platelet active={ramp(f, 10, 60)} scale={0.45} position={[-1.4, 1.3, 0]} rotation={[0.3, f * 0.02, 0]} />
        <group position={[1.3, 3.2, 0]} scale={0.6}>
          <Plaque f={f} rupture={ramp(f, 60, 110)} />
        </group>
        <group position={[0, -1, 0]} scale={0.7}>
          <PlateletPlug progress={ramp(f, 0, 100)} />
        </group>
      </Stage>
    ),
  },
  {
    id: "corazon",
    cat: "kit-base",
    name: "Corazón",
    desc: "Heart: late a bpm; blockage 0..1 muestra la zona sin riego (infarto).",
    usage: `<Heart f={f} bpm={66} blockage={ramp(abs, a, b)} />`,
    render: (f) => (
      <Showroom f={f} world="body" cam={[{ f: 0, pos: [0, 0.15, 4.6], look: [0, 0.1, 0], fov: 35 }]}>
        <Turntable f={f}>
          <Heart f={f} blockage={ramp(f, 30, 90)} />
        </Turntable>
      </Showroom>
    ),
  },
  {
    id: "intestino-apendice",
    cat: "kit-base",
    name: "Colon y apéndice",
    desc: "Gut: ciego, colon, íleon y apéndice. inflame 0..1 (se hincha, enrojece, pus), rupture 0..1.",
    usage: `<GutLights /><Gut f={f} inflame={ramp(abs, a, b)} rupture={r} />`,
    render: (f) => (
      <Showroom f={f} world="body" cam={[{ f: 0, pos: [0.8, -0.2, 12.5], look: [0.6, -0.4, 0], fov: 40 }]}>
        <Gut f={f} inflame={ramp(f, 20, 70)} rupture={ramp(f, 85, 115)} position={[-0.6, 0.6, 0]} />
      </Showroom>
    ),
  },
  {
    id: "proteina-molecula",
    cat: "kit-base",
    name: "Proteína y molécula",
    desc: "Protein (cúmulo de esferas con canal; blocked 0..1) y Molecule (datos de PubChem; build, highlight, hideH).",
    usage: `<Protein f={f} blocked={b} />  <Molecule data={cafeina} f={f} build={ramp(f,0,50)} />`,
    render: (f) => (
      <Showroom f={f} world="micro" cam={[{ f: 0, pos: [0, 0, 16], look: [0, 0, 0], fov: 38 }]}>
        <Protein f={f} position={[0, 2.2, 0]} scale={0.5} blocked={ramp(f, 30, 70)} />
        <Molecule data={cafeina} f={f} position={[0, -3.2, 0]} scale={0.55} build={ramp(f, 0, 50)} />
      </Showroom>
    ),
  },
  {
    id: "celula-virus",
    cat: "kit-base",
    name: "Célula y virus",
    desc: "Cell: membrana, núcleo, orgánulos; receptors>0 la convierte en virus/linfocito.",
    usage: `<Cell f={f} />  <Cell f={f} nucleus={false} organelles={0} receptors={40} color="#7fd2ff" />`,
    render: (f) => (
      <Showroom f={f} world="micro" cam={[{ f: 0, pos: [0, 0, 7], look: [0, 0, 0], fov: 38 }]}>
        <Cell f={f} position={[-0.2, 0.6, 0]} scale={0.95} />
        <Cell f={f} position={[0.6, -1.4, 0.3]} scale={0.45} nucleus={false} organelles={0} receptors={40} color="#7fd2ff" seed={9} />
      </Showroom>
    ),
  },
  {
    id: "pastillas",
    cat: "kit-base",
    name: "Pastillas",
    desc: "Pill: tableta ranurada o cápsula bicolor.",
    usage: `<Pill />  <Pill kind="capsule" color2="#e8423b" />`,
    render: (f) => (
      <Showroom f={f} world="studio" cam={[{ f: 0, pos: [0, 2.2, 5], look: [0, 0, 0], fov: 35 }]}>
        <Pill position={[-0.8, 0, 0]} rotation={[0.5, f * 0.02, 0]} scale={0.5} />
        <Pill kind="capsule" position={[0.9, 0, 0]} rotation={[0.3, 0, 0.9 + f * 0.01]} scale={0.45} />
      </Showroom>
    ),
  },
];
