// Kit 3D médico: importa todo desde aquí en los episodios.
export { VesselWalls, RedCellFlow, PlateletFlow, Bokeh, VesselLights } from "./Vessel";
export { Plaque, Platelet, PlateletPlug } from "./Plaque";
export { Protein, Molecule, MolecularLights } from "./Molecular";
export type { MoleculeData } from "./Molecular";
export { Cell, Pill } from "./Cell";
export { Heart, Model } from "./Organ";
export { Person, Plate, HospitalSign } from "./Person";
export type { Pose } from "./Person";
export { Gut, GutLights, shapedTube } from "./Gut";
export { Stage } from "../engine/Stage";
export type { CamKey } from "../engine/Stage";
export * from "./people";
export { M, SKIN, CLOTH } from "./mats";
export { StudioLights, HomeLights, ClinicLights, BodyLights, MicroLights } from "./lights";
export { GroundShadow, Turntable } from "./common";
export { roundedBox, latheProfile, displaceNoise, metaballs, pointsOnSurface, branchTree, treeGeometry, mergeGeos, noise3, cached } from "./geometry";
export * from "./scenes";
export * from "./anatomy";
