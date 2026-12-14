import React from "react";
import { ramp } from "../engine/timing";
import * as K from "../kit";
import { Lineup } from "./Lineup";
import type { CatalogEntry } from "./types";

type Item = { label: string; node: (f: number) => React.ReactNode };
const grid = (id: string, name: string, desc: string, usage: string, items: Item[], cols = 2, cell = 1.3, world: "micro" | "body" = "micro"): CatalogEntry => ({
  id,
  cat: "micro",
  name,
  desc,
  usage,
  dur: 150,
  render: (f) => (
    <Lineup f={f} world={world} cols={cols} dx={cell} dy={cell * 1.05} dist={cell * (cols === 2 ? 5.6 : 6.8)} fov={34} labelDy={-cell * 0.46} items={items.map((it) => ({ label: it.label, node: (pos) => <group position={pos}>{it.node(f)}</group> }))} />
  ),
});

export const MICRO: CatalogEntry[] = [
  grid("mic-neuronas", "Neurona y sinapsis", "Neuron (impulso que viaja; fire, progress) y Synapse (release 0..1 neurotransmisor; block 0..1 bloqueo de recaptura, p. ej. antidepresivos).", `<Neuron f={f} />  <Synapse f={f} release={1} block={ramp(...)} />`, [
    { label: "Neuron", node: (f) => <K.Neuron f={f} scale={0.55} position={[-0.45, 0, 0]} /> },
    { label: "Synapse", node: (f) => <K.Synapse f={f} block={ramp(f, 60, 110)} scale={0.6} /> },
  ], 1, 1.6),
  grid("mic-inmune", "Sistema inmune", "ImmuneCell kind: neutrofilo | macrofago (engulf 0..1 se come una bacteria) | linfocito_t | linfocito_b (con anticuerpos). Antibody (Y).", `<ImmuneCell f={f} kind="macrofago" engulf={ramp(...)} />`, [
    { label: "macrófago", node: (f) => <K.ImmuneCell f={f} kind="macrofago" engulf={ramp(f, 30, 120)} /> },
    { label: "neutrófilo", node: (f) => <K.ImmuneCell f={f} kind="neutrofilo" /> },
    { label: "linfocito T", node: (f) => <K.ImmuneCell f={f} kind="linfocito_t" /> },
    { label: "linfocito B", node: (f) => <K.ImmuneCell f={f} kind="linfocito_b" /> },
  ], 2, 1.4),
  grid("mic-bacterias", "Bacterias", "Bacterium shape: bacilo | coco | espiral | estafilococo | estreptococo. divide 0..1 (bipartición), resistant 0..1 (escudo de resistencia a antibióticos), flagella.", `<Bacterium f={f} shape="bacilo" divide={ramp(...)} resistant={1} />`, [
    { label: "bacilo (divide)", node: (f) => <K.Bacterium f={f} divide={ramp(f, 30, 110)} scale={1.4} /> },
    { label: "coco", node: (f) => <K.Bacterium f={f} shape="coco" color="#ffb04a" scale={1.4} /> },
    { label: "espiral", node: (f) => <K.Bacterium f={f} shape="espiral" color="#ff7a9a" scale={1.2} /> },
    { label: "estafilococo", node: (f) => <K.Bacterium f={f} shape="estafilococo" color="#ffd84a" scale={1.4} /> },
    { label: "estreptococo", node: (f) => <K.Bacterium f={f} shape="estreptococo" color="#7ac8ff" scale={1.2} /> },
    { label: "resistente", node: (f) => <K.Bacterium f={f} resistant={ramp(f, 20, 80)} scale={1.4} /> },
  ], 2, 1.1),
  grid("mic-virus", "Virus", "Virus kind: gripe | corona | vih | herpes | rotavirus | generico. inject 0..1 suelta su material genético (dentro de una célula).", `<Virus f={f} kind="gripe" inject={ramp(...)} />`, [
    { label: "corona", node: (f) => <K.Virus f={f} kind="corona" scale={1.5} /> },
    { label: "gripe", node: (f) => <K.Virus f={f} kind="gripe" scale={1.5} /> },
    { label: "vih", node: (f) => <K.Virus f={f} kind="vih" scale={1.5} /> },
    { label: "herpes", node: (f) => <K.Virus f={f} kind="herpes" scale={1.5} /> },
    { label: "rotavirus", node: (f) => <K.Virus f={f} kind="rotavirus" scale={1.5} /> },
    { label: "inyecta", node: (f) => <K.Virus f={f} kind="generico" inject={ramp(f, 30, 110)} scale={1.5} /> },
  ], 2, 1.1),
  grid("mic-otros-microbios", "Hongos, parásitos y alérgenos", "Fungus (hifas y levaduras), Parasite kind: piojo | acaro | lombriz | giardia, Pollen.", `<Parasite f={f} kind="piojo" />  <Pollen f={f} />`, [
    { label: "hongo", node: (f) => <K.Fungus f={f} scale={0.9} /> },
    { label: "piojo", node: (f) => <K.Parasite f={f} kind="piojo" scale={1.3} /> },
    { label: "ácaro", node: (f) => <K.Parasite f={f} kind="acaro" scale={1.2} /> },
    { label: "giardia", node: (f) => <K.Parasite f={f} kind="giardia" scale={1.2} /> },
    { label: "lombriz", node: (f) => <K.Parasite f={f} kind="lombriz" scale={1.1} /> },
    { label: "polen", node: (f) => <K.Pollen f={f} scale={1.5} /> },
  ], 2, 1.1),
  grid("mic-celulas", "Otras células", "FatCell (fill 0..1 crece), CancerCell (divide 0..1), y el Cell del kit base.", `<FatCell f={f} fill={ramp(...)} />  <CancerCell f={f} divide={ramp(...)} />`, [
    { label: "adipocito", node: (f) => <K.FatCell f={f} fill={ramp(f, 10, 120)} /> },
    { label: "célula cancerosa", node: (f) => <K.CancerCell f={f} divide={ramp(f, 40, 120)} /> },
  ], 1, 1.5),
  grid("mic-estructuras", "Estructuras", "Alveolus (O2 entra, CO2 sale; damage enfisema, fluid neumonía), IntestinalVilli (damage celiaquía), Cilia (smoke paraliza), Nephron (filtra; damage).", `<Alveolus f={f} />  <Cilia f={f} smoke={ramp(...)} />`, [
    { label: "alvéolos", node: (f) => <K.Alveolus f={f} fluid={0} /> },
    { label: "vellosidades", node: (f) => <K.IntestinalVilli f={f} damage={ramp(f, 60, 130)} /> },
    { label: "cilios + humo", node: (f) => <K.Cilia f={f} smoke={ramp(f, 50, 110)} /> },
    { label: "nefrona", node: (f) => <K.Nephron f={f} /> },
  ], 2, 1.4, "body"),
  grid("mic-moleculas", "Moléculas", "DNA (unzip), Chromosome, InsulinLock (bind la insulina abre la puerta a la glucosa; resistance = diabetes tipo 2), LipoParticle (ldl | hdl), Crystal (urato | calculo | colesterol), Particles (acido | toxina | o2 | co2 | glucosa | agua), DrugDissolve (t).", `<InsulinLock f={f} bind={ramp(...)} resistance={0.8} />  <DNA f={f} unzip={ramp(...)} />`, [
    { label: "ADN", node: (f) => <K.DNA f={f} unzip={ramp(f, 60, 130)} scale={0.5} /> },
    { label: "cromosoma", node: (f) => <K.Chromosome f={f} scale={0.6} /> },
    { label: "insulina → glucosa", node: (f) => <K.InsulinLock f={f} bind={ramp(f, 20, 60)} scale={0.6} /> },
    { label: "resistencia", node: (f) => <K.InsulinLock f={f} bind={ramp(f, 20, 60)} resistance={1} scale={0.6} /> },
    { label: "LDL / HDL", node: (f) => <><K.LipoParticle f={f} kind="ldl" position={[-0.25, 0, 0]} /><K.LipoParticle f={f} kind="hdl" position={[0.3, 0, 0]} /></> },
    { label: "cristales", node: (f) => <><K.Crystal f={f} kind="urato" position={[-0.25, 0, 0]} scale={0.6} /><K.Crystal f={f} kind="calculo" position={[0.3, 0, 0]} scale={0.6} /></> },
    { label: "ácido / toxina", node: (f) => <><K.Particles f={f} kind="acido" spread={0.4} position={[-0.25, 0, 0]} /><K.Particles f={f} kind="toxina" spread={0.4} position={[0.3, 0, 0]} /></> },
    { label: "pastilla se disuelve", node: (f) => <K.DrugDissolve f={f} t={ramp(f, 20, 120)} scale={0.6} position={[-0.25, 0, 0]} /> },
  ], 2, 1.0),
];
