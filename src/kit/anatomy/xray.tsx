import React from "react";
import { Heart } from "../Organ";
import { Gut } from "../Gut";
import { Brain, Lungs, Stomach, Liver, Pancreas, Kidneys, Intestines, Thyroid, Spleen } from "./organs";
import { Spine } from "./skeleton";
import { Uterus } from "./organs2";

/**
 * Órganos en miniatura en su lugar anatómico, para el modo rayos X de Human:
 *   <Human xray={1} inside={<XrayOrgans f={f} show={["corazon", "pulmones"]} highlight={{ corazon: 1 }} />} />
 * Coordenadas: cintura en y = 0 (marco del tronco de Human, adulto). Para niños usa scale≈0.66.
 * Cada órgano acepta su patología: pathology={{ estomago: "ulcera" }} level={{ estomago: 0.8 }}.
 */
export type OrganId = "cerebro" | "tiroides" | "pulmones" | "corazon" | "higado" | "estomago" | "pancreas" | "bazo" | "rinones" | "intestinos" | "apendice" | "utero" | "columna";
export const ALL_ORGANS: OrganId[] = ["pulmones", "corazon", "higado", "estomago", "pancreas", "bazo", "rinones", "intestinos", "columna"];

export const XrayOrgans: React.FC<{
  f: number;
  show?: OrganId[];
  highlight?: Partial<Record<OrganId, number>>;
  pathology?: Partial<Record<OrganId, string>>;
  level?: Partial<Record<OrganId, number>>;
  scale?: number;
}> = ({ f, show = ALL_ORGANS, highlight = {}, pathology = {}, level = {}, scale = 1 }) => {
  const has = (id: OrganId) => show.includes(id);
  const p = (id: OrganId) => ({ highlight: highlight[id] ?? 0, pathology: pathology[id], level: level[id] ?? 1 });
  // la persona mira a +z y su izquierda está en +x (el corazón va ligeramente a +x)
  return (
    <group scale={scale}>
      {has("cerebro") ? <Brain f={f} {...p("cerebro")} position={[0, 0.73, 0.0]} scale={0.2} /> : null}
      {has("tiroides") ? <Thyroid f={f} {...p("tiroides")} position={[0, 0.5, 0.04]} scale={0.09} /> : null}
      {has("pulmones") ? <Lungs f={f} {...p("pulmones")} position={[0, 0.33, -0.01]} scale={0.24} breath={1} /> : null}
      {has("corazon") ? <Heart f={f} blockage={pathology.corazon === "infarto" ? level.corazon ?? 1 : 0} position={[0.035, 0.31, 0.04]} scale={0.072} /> : null}
      {has("higado") ? <Liver f={f} {...p("higado")} position={[-0.045, 0.19, 0.03]} scale={0.15} rotation={[0, 0, -0.1]} /> : null}
      {has("estomago") ? <Stomach f={f} {...p("estomago")} position={[0.05, 0.16, 0.05]} scale={0.12} /> : null}
      {has("pancreas") ? <Pancreas f={f} {...p("pancreas")} position={[0.01, 0.11, 0.0]} scale={0.12} /> : null}
      {has("bazo") ? <Spleen f={f} {...p("bazo")} position={[0.1, 0.17, -0.03]} scale={0.12} /> : null}
      {has("rinones") ? <Kidneys f={f} {...p("rinones")} position={[0, 0.12, -0.05]} scale={0.14} /> : null}
      {has("intestinos") ? <Intestines f={f} {...p("intestinos")} position={[0, -0.02, 0.04]} scale={0.18} /> : null}
      {has("apendice") ? <Gut f={f} inflame={pathology.apendice ? level.apendice ?? 1 : 0} position={[-0.075, -0.03, 0.06]} scale={0.022} /> : null}
      {has("utero") ? <Uterus f={f} {...p("utero")} position={[0, -0.09, 0.03]} scale={0.12} /> : null}
      {has("columna") ? <Spine f={f} {...p("columna")} position={[0, 0.22, -0.09]} scale={0.33} /> : null}
    </group>
  );
};
