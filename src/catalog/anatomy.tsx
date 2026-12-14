import React from "react";
import { ramp } from "../engine/timing";
import * as K from "../kit";
import { Lineup } from "./Lineup";
import type { CatalogEntry } from "./types";

type OrganC = React.FC<K.OrganProps & Record<string, unknown>>;
/** Vitrina de un órgano: sano + cada patología (la patología avanza con el tiempo). */
export const organ = (id: string, name: string, C: OrganC, pathologies: string[], desc: string, opts: { cell?: number; focusY?: number; extra?: Record<string, unknown>; cols?: number; cat?: string; spin?: boolean } = {}): CatalogEntry => {
  const { cell = 1.6, focusY = 0, extra = {}, cols = 2, cat = "anatomia", spin = true } = opts;
  return {
    id,
    cat,
    name,
    desc,
    usage: `<${name.split(" ")[0]} f={f} pathology="${pathologies[0] ?? ""}" level={ramp(abs, a, b)} highlight={h} />`,
    dur: 150,
    render: (f) => (
      <Lineup
        f={f}
        world="body"
        cols={cols}
        dx={cell}
        dy={cell * 1.05}
        dz={0}
        focusY={focusY}
        dist={cell * (cols === 2 ? 4.6 : 6.4)}
        fov={34}
        labelDy={-cell * 0.46}
        items={["sano", ...pathologies].map((p) => ({
          label: p,
          node: (pos) => (
            <group position={pos} rotation={[0, spin ? Math.sin(f * 0.02) * 0.5 : 0, 0]}>
              <C f={f} pathology={p === "sano" ? undefined : p} level={ramp(f, 20, 90)} {...extra} />
            </group>
          ),
        }))}
      />
    ),
  };
};

export const ANATOMY: CatalogEntry[] = [
  organ("org-cerebro", "Brain (cerebro)", K.Brain as OrganC, ["migrana", "evc", "convulsion", "demencia", "lobulos"], "Brain: hemisferios con surcos, cerebelo y tronco. pathology migrana | evc | convulsion | demencia. lobes 0..1 colorea los lóbulos; glowLobe enciende uno.", { cell: 2.0, cols: 2, extra: { scale: 0.8 } }),
  organ("org-pulmones", "Lungs (pulmones)", K.Lungs as OrganC, ["asma", "neumonia", "epoc", "fumador", "covid"], "Lungs: tráquea con anillos, árbol bronquial, respiran. pathology asma | neumonia | epoc | fumador | covid. cutaway 0..1 los vuelve translúcidos y deja ver los bronquios.", { cell: 1.6, extra: { cutaway: 0.4 } }),
  organ("org-bronquiolo", "Airway (bronquiolo)", K.Airway as OrganC, ["asma", "inhalador"], "Airway: bronquiolo en corte con músculo liso y moco. asma = se cierra; inhalador = se vuelve a abrir (level).", { cell: 2.0, cols: 2 }),
  organ("org-estomago", "Stomach (estómago)", K.Stomach as OrganC, ["gastritis", "ulcera", "reflujo", "helicobacter"], "Stomach con esófago y duodeno; cutaway abre la cara frontal y deja ver los pliegues. gastritis | ulcera | reflujo | helicobacter.", { cell: 1.4, extra: { cutaway: 0.5 } }),
  organ("org-higado", "Liver (hígado y vesícula)", K.Liver as OrganC, ["higado_graso", "cirrosis", "calculos", "colecistitis"], "Liver + vesícula biliar. higado_graso | cirrosis | calculos (piedras en la vesícula) | colecistitis.", { cell: 1.6, extra: { scale: 0.7 } }),
  organ("org-pancreas-bazo", "Pancreas y Spleen", K.Pancreas as OrganC, ["pancreatitis", "insulina"], "Pancreas (cabeza→cola, lobulado): pancreatitis | insulina (islotes). Spleen (bazo): pathology crecido.", { cell: 1.4, cols: 1 }),
  organ("org-rinones", "Kidneys (riñones y vías urinarias)", K.Kidneys as OrganC, ["calculo_renal", "infeccion", "insuficiencia"], "Kidneys + uréteres + vejiga. calculo_renal (piedra que baja; level = recorrido) | infeccion (vejiga) | insuficiencia. cutaway abre el riñón derecho.", { cell: 1.6, focusY: -0.5 }),
  organ("org-intestinos", "Intestines (intestinos)", K.Intestines as OrganC, ["diarrea", "estrenimiento", "colitis", "diverticulos"], "Intestines: delgado en serpentina + marco del colon. diarrea | estrenimiento | colitis | diverticulos. Para apendicitis en detalle usa Gut.", { cell: 1.4 }),
  organ("org-tiroides", "Thyroid (tiroides)", K.Thyroid as OrganC, ["hipo", "hiper", "bocio"], "Thyroid (mariposa sobre la tráquea): hipo | hiper | bocio.", { cell: 1.0 }),
];
