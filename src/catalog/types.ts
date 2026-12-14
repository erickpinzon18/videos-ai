import type React from "react";

/** Una pieza del catálogo: cómo se ve (render) y cómo se documenta (meta). */
export type CatalogEntry = {
  /** identificador único en kebab-case: compone el id "Kit-<id>" */
  id: string;
  /** categoría: personas, sintomas, escenarios, utileria, anatomia, micro, overlays, kit-base */
  cat: string;
  /** nombre legible */
  name: string;
  /** qué es y qué estados tiene */
  desc: string;
  /** ejemplo mínimo de uso (JSX) */
  usage: string;
  /** duración en frames (por defecto 120 = 4 s) */
  dur?: number;
  render: (f: number) => React.ReactNode;
};
