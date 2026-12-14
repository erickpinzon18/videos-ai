import type { CatalogEntry } from "./types";
import { BASE } from "./base";
import { PEOPLE } from "./people";

/** Catálogo completo: cada pieza se registra como composición "Kit-<id>" (ver tools/catalogo.mjs). */
export const CATALOG: CatalogEntry[] = [...PEOPLE, ...BASE];
export type { CatalogEntry };
