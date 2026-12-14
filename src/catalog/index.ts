import type { CatalogEntry } from "./types";
import { BASE } from "./base";
import { PEOPLE } from "./people";
import { SCENES, PROPS } from "./scenes";
import { ANATOMY } from "./anatomy";
import { MICRO } from "./micro";

/** Catálogo completo: cada pieza se registra como composición "Kit-<id>" (ver tools/catalogo.mjs). */
export const CATALOG: CatalogEntry[] = [...PEOPLE, ...SCENES, ...PROPS, ...ANATOMY, ...MICRO, ...BASE];
export type { CatalogEntry };
