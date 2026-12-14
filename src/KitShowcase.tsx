import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame } from "remotion";
import { Stage, Heart, Protein, Molecule, MolecularLights, Cell, Pill, VesselLights, Person, Plate, HospitalSign, Gut, GutLights, Bokeh } from "./kit";
import { C, FONT } from "./engine/theme";
import { ramp } from "./engine/timing";
import cafeina from "./kit/molecules/caffeine.json";

const D = 90;
const Title: React.FC<{ text: string }> = ({ text }) => (
  <div style={{ position: "absolute", top: "7%", width: "100%", textAlign: "center", color: "#fff", fontFamily: FONT, fontWeight: 800, fontSize: 64 }}>{text}</div>
);

/** Catálogo visual del kit para revisar el look de cada pieza (no es un episodio). */
const PIECES: { name: string; node: (f: number) => React.ReactNode }[] = [
  {
    name: "Person (poses)",
    node: (f) => (
      <Stage f={f} bg="#0b1233" cam={[{ f: 0, pos: [0, 1.6, 9], look: [0, 0.9, 0], fov: 38 }]}>
        <MolecularLights />
        <Person f={f} pose="hunch" pain={1} painMove={ramp(f, 10, 60)} position={[-0.55, 0, 1.2]} scale={0.8} />
        <Person f={f} pose="cough" pain={1} painMove={1} position={[0.55, 0, 1.2]} scale={0.8} shirt="#8a4fb5" />
        <Person f={f} pose="hop" pain={1} painMove={1} position={[-0.55, 0, -1.2]} scale={0.8} shirt="#3a9a6a" />
        <Person f={f} pose="walk" pain={1} painMove={1} position={[0.55, 0, -1.2]} scale={0.8} rotation={[0, 0.6, 0]} shirt="#c0603a" />
      </Stage>
    ),
  },
  {
    name: "Person (náusea, fiebre)",
    node: (f) => (
      <Stage f={f} bg="#0b1233" cam={[{ f: 0, pos: [0, 1.4, 4.6], look: [0, 1.2, 0], fov: 38 }]}>
        <MolecularLights />
        <Person f={f} pose="hunch" nausea={1} position={[-0.7, 0, 0]} />
        <Plate position={[-0.4, 0.95, 0.9]} scale={0.25} push={ramp(f, 20, 60)} />
        <Person f={f} pose="stand" fever={1} position={[0.75, 0, 0]} shirt="#8a4fb5" />
      </Stage>
    ),
  },
  {
    name: "Gut (apéndice)",
    node: (f) => (
      <Stage f={f} bg="#1c0508" cam={[{ f: 0, pos: [0.8, -0.2, 12.5], look: [0.6, -0.4, 0], fov: 40 }]}>
        <GutLights />
        <Gut f={f} inflame={ramp(f, 10, 50)} rupture={ramp(f, 60, 88)} position={[-0.6, 0.6, 0]} />
        <HospitalSign f={f} position={[2.6, -4, -2]} scale={0.6} />
        <Bokeh f={f} count={40} color="#ffb0a0" />
      </Stage>
    ),
  },
  {
    name: "Heart",
    node: (f) => (
      <Stage f={f} bg="#14030a" cam={[{ f: 0, pos: [0, 0.15, 4.4], look: [0, 0.1, 0], fov: 35 }]}>
        <VesselLights />
        <Heart f={f} blockage={ramp(f, 20, 70)} rotation={[0, -0.3 + f * 0.004, 0]} />
      </Stage>
    ),
  },
  {
    name: "Protein + Molecule",
    node: (f) => (
      <Stage f={f} bg={C.navyDeep} cam={[{ f: 0, pos: [0, 0, 16], look: [0, 0, 0], fov: 38 }]}>
        <MolecularLights />
        <Protein f={f} position={[0, 2.2, 0]} scale={0.5} blocked={ramp(f, 30, 70)} />
        <Molecule data={cafeina} f={f} position={[0, -3.2, 0]} scale={0.55} build={ramp(f, 0, 50)} />
      </Stage>
    ),
  },
  {
    name: "Cell + virus",
    node: (f) => (
      <Stage f={f} bg={C.navyDeep} cam={[{ f: 0, pos: [0, 0, 7], look: [0, 0, 0], fov: 38 }]}>
        <MolecularLights />
        <Cell f={f} position={[-0.2, 0.6, 0]} scale={0.95} />
        <Cell f={f} position={[0.6, -1.4, 0.3]} scale={0.45} nucleus={false} organelles={0} receptors={40} color="#7fd2ff" seed={9} />
      </Stage>
    ),
  },
  {
    name: "Pill",
    node: (f) => (
      <Stage f={f} bg="#101018" cam={[{ f: 0, pos: [0, 2.2, 5], look: [0, 0, 0], fov: 35 }]}>
        <VesselLights />
        <Pill position={[-0.8, 0, 0]} rotation={[0.5, f * 0.02, 0]} scale={0.5} />
        <Pill kind="capsule" position={[0.9, 0, 0]} rotation={[0.3, 0, 0.9 + f * 0.01]} scale={0.45} />
      </Stage>
    ),
  },
];

export const SHOWCASE_FRAMES = PIECES.length * D;

export const KitShowcase: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {PIECES.map((p, i) => (
        <Sequence key={p.name} from={i * D} durationInFrames={D}>
          <AbsoluteFill>{p.node(frame - i * D)}</AbsoluteFill>
          <Title text={p.name} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
