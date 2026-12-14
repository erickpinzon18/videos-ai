import type { CatalogEntry } from "./types";
import { BASE } from "./base";

/** Catálogo completo: cada pieza se registra como composición "Kit-<id>" (ver tools/catalogo.mjs). */
export const CATALOG: CatalogEntry[] = [...BASE];
export type { CatalogEntry };
