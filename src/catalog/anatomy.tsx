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
  organ("org-utero", "Uterus (útero y ovarios)", K.Uterus as OrganC, ["endometriosis", "quistes", "embarazo"], "Uterus con trompas y ovarios: endometriosis | quistes | embarazo (crece y aparece el feto con level).", { cell: 1.5 }),
  organ("org-prostata", "Prostate (próstata)", K.Prostate as OrganC, ["crecida"], "Prostate bajo la vejiga: crecida aprieta la uretra.", { cell: 1.1 }),
  organ("org-mama", "Breast (mama en corte)", K.Breast as OrganC, ["nodulo"], "Breast en corte (educativo): lóbulos, conductos y grasa. nodulo aparece con level (autoexploración).", { cell: 1.3, extra: { rotation: [0, -0.9, 0] } }),
  organ("org-piel", "Skin (piel por capas)", K.Skin as OrganC, ["quemadura", "herida", "acne", "melanoma", "alergia"], "Skin: epidermis, dermis, grasa, pelos, glándula sudorípara y vaso. quemadura (level → grado 1, 2, 3) | herida (cicatriza) | acne | melanoma | alergia.", { cell: 2.0, extra: { rotation: [0.5, -0.5, 0] } }),
  organ("org-ojo", "Eye (ojo en corte)", K.Eye as OrganC, ["catarata", "glaucoma", "conjuntivitis", "retinopatia"], "Eye en corte (eje en +x, corte hacia la cámara): córnea, iris, cristalino, retina y nervio óptico. catarata | glaucoma | conjuntivitis | retinopatia.", { cell: 1.3, spin: false, extra: { rotation: [0.2, -0.35, 0] } }),
  organ("org-oido", "Ear (oído)", K.Ear as OrganC, ["otitis", "tapon"], "Ear: pabellón, conducto, tímpano, huesecillos, cóclea y canales. otitis | tapon.", { cell: 1.5, extra: { scale: 1.6 } }),
  organ("org-diente", "Tooth (muela en corte)", K.Tooth as OrganC, ["caries", "gingivitis"], "Tooth: esmalte, dentina, pulpa, raíces, encía y hueso. caries (avanza a la pulpa) | gingivitis.", { cell: 1.1 }),
  organ("org-senos-garganta", "Sinuses (senos paranasales)", K.Sinuses as OrganC, ["sinusitis", "rinitis"], "Sinuses: cara translúcida con senos frontales y maxilares: sinusitis | rinitis. Throat (garganta) aparte: faringitis | amigdalitis.", { cell: 1.3, cols: 3 }),
  organ("org-garganta", "Throat (garganta)", K.Throat as OrganC, ["faringitis", "amigdalitis"], "Throat: faringe con amígdalas y úvula: faringitis | amigdalitis (placas).", { cell: 1.2, cols: 3 }),
  organ("esq-columna", "Spine (columna)", K.Spine as OrganC, ["hernia", "escoliosis", "postura"], "Spine: vértebras, discos y médula. hernia (disco que presiona el nervio) | escoliosis | postura.", { cell: 1.4, cols: 2, cat: "esqueleto", extra: { rotation: [0, -1.1, 0], scale: 0.7 } }),
  organ("esq-rodilla", "Knee (rodilla en corte)", K.Knee as OrganC, ["artrosis", "ligamento_roto", "inflamacion"], "Knee: fémur, tibia, peroné, rótula, cartílago y meniscos. artrosis | ligamento_roto | inflamacion.", { cell: 1.3, cat: "esqueleto", extra: { scale: 0.8 } }),
  organ("esq-hueso", "Bone (hueso en corte)", K.Bone as OrganC, ["osteoporosis", "fractura"], "Bone: cortical, esponjoso y médula. osteoporosis (poros crecen) | fractura (level: 0 rota → 1 consolidada).", { cell: 1.2, cols: 3, cat: "esqueleto" }),
  organ("esq-musculo", "Muscle (músculo)", K.Muscle as OrganC, ["contractura", "desgarro", "calambre"], "Muscle: haz de fibras con tendones. contractura | desgarro | calambre.", { cell: 1.2, cat: "esqueleto", extra: { scale: 0.8 } }),
  organ("esq-nervio", "Nerve (nervio)", K.Nerve as OrganC, ["dano", "presion"], "Nerve: axón con mielina e impulso. dano (mielina rota) | presion (pinzado, p. ej. ciática).", { cell: 1.4, cols: 1, cat: "esqueleto", spin: false, extra: { scale: 0.75 } }),
  {
    id: "esq-huesos",
    cat: "esqueleto",
    name: "Ribcage, Pelvis, Skull",
    desc: "Huesos estilizados: Ribcage (costillas y esternón), Pelvis, Skull (jaw 0..1 abre la mandíbula).",
    usage: `<Ribcage f={f} />  <Pelvis f={f} />  <Skull f={f} jaw={0.5} />`,
    render: (f) => (
      <Lineup f={f} world="body" cols={1} dx={1.4} dy={1.3} dist={8.5} fov={34} labelDy={-0.6} items={[
        { label: "Skull", node: (p) => <group position={p} rotation={[0, Math.sin(f * 0.02) * 0.6, 0]}><K.Skull f={f} jaw={0.5 + 0.5 * Math.sin(f * 0.1)} scale={1.1} /></group> },
        { label: "Ribcage", node: (p) => <group position={p} rotation={[0, Math.sin(f * 0.02) * 0.6, 0]}><K.Ribcage f={f} scale={0.95} /></group> },
        { label: "Pelvis", node: (p) => <group position={p} rotation={[0, Math.sin(f * 0.02) * 0.6, 0]}><K.Pelvis f={f} scale={1.4} /></group> },
      ]} />
    ),
  },
  organ("vaso-arteria", "ArteryCross (arteria en corte)", K.ArteryCross as OrganC, ["placa", "trombo"], "ArteryCross: corte de arteria. placa (crece y cierra la luz, LDL alrededor) | trombo. Ideal para colesterol.", { cell: 1.5, cols: 3, cat: "vasos", spin: false }),
  organ("vaso-vena", "Vein (vena con válvulas)", K.Vein as OrganC, ["varices"], "Vein con válvulas y flujo: varices (se dilata, se tuerce, la sangre regresa).", { cell: 1.3, cols: 2, cat: "vasos" }),
  {
    id: "vaso-capilares-aneurisma",
    cat: "vasos",
    name: "CapillaryBed y Aneurysm",
    desc: "CapillaryBed: red entre arteriola (roja) y vénula (azul) con oxígeno saliendo. Aneurysm: level = tamaño; late y brilla cuando es grande.",
    usage: `<CapillaryBed f={f} />  <Aneurysm f={f} level={ramp(abs, a, b)} />`,
    render: (f) => (
      <Lineup f={f} world="body" cols={1} dx={2} dy={1.8} dist={7} fov={34} labelDy={-0.8} items={[
        { label: "CapillaryBed", node: (p) => <K.CapillaryBed f={f} position={p} /> },
        { label: "Aneurysm", node: (p) => <K.Aneurysm f={f} level={ramp(f, 10, 100)} position={p} /> },
      ]} />
    ),
  },
  organ("org-tiroides", "Thyroid (tiroides)", K.Thyroid as OrganC, ["hipo", "hiper", "bocio"], "Thyroid (mariposa sobre la tráquea): hipo | hiper | bocio.", { cell: 1.0 }),
];
