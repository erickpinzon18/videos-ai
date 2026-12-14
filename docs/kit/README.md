# Catálogo del kit 3D

> Generado por `node tools/catalogo.mjs`. No editar a mano: cambia la descripción en `src/catalog/*.tsx`.

Cada pieza es una composición `Kit-<id>` (ábrela en `npx remotion studio`, carpeta *Catalogo*). Las imágenes muestran 3 momentos de su animación.

Mundos (fondo + luces + reflejos) para mantener el estilo: `<Showroom world="studio|home|night|clinic|body|micro">` en `src/catalog/Showroom.tsx`.

## Índice

- [kit-base](#kit-base)

## kit-base

![kit-base](kit-base-1.jpg)

![kit-base](kit-base-2.jpg)

| Pieza | Qué es | Uso |
|---|---|---|
| **Interior de arteria** (`Kit-vaso`) | VesselWalls + RedCellFlow + PlateletFlow + Bokeh: corte de arteria con sangre fluyendo en +x. | `<Stage f={f} bg={C.bloodDeep} cam={...}><VesselLights /><VesselWalls f={f} /><RedCellFlow f={f} /><PlateletFlow f={f} /><Bokeh f={f} /></Stage>` |
| **Plaqueta / tapón / placa** (`Kit-plaqueta`) | Platelet (active 0..1 saca espículas), PlateletPlug (progress 0..1), Plaque (grow, rupture). | `<Platelet active={ramp(abs, a, b)} scale={0.5} />  <PlateletPlug progress={p} />  <Plaque f={f} grow={1} rupture={r} />` |
| **Corazón** (`Kit-corazon`) | Heart: late a bpm; blockage 0..1 muestra la zona sin riego (infarto). | `<Heart f={f} bpm={66} blockage={ramp(abs, a, b)} />` |
| **Colon y apéndice** (`Kit-intestino-apendice`) | Gut: ciego, colon, íleon y apéndice. inflame 0..1 (se hincha, enrojece, pus), rupture 0..1. | `<GutLights /><Gut f={f} inflame={ramp(abs, a, b)} rupture={r} />` |
| **Proteína y molécula** (`Kit-proteina-molecula`) | Protein (cúmulo de esferas con canal; blocked 0..1) y Molecule (datos de PubChem; build, highlight, hideH). | `<Protein f={f} blocked={b} />  <Molecule data={cafeina} f={f} build={ramp(f,0,50)} />` |
| **Célula y virus** (`Kit-celula-virus`) | Cell: membrana, núcleo, orgánulos; receptors>0 la convierte en virus/linfocito. | `<Cell f={f} />  <Cell f={f} nucleus={false} organelles={0} receptors={40} color="#7fd2ff" />` |
| **Pastillas** (`Kit-pastillas`) | Pill: tableta ranurada o cápsula bicolor. | `<Pill />  <Pill kind="capsule" color2="#e8423b" />` |
