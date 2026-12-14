import React from "react";
import { Composition, Folder, Still } from "remotion";
import { Episode, resolveEpisode } from "./engine/Episode";
import type { AudioLayer } from "./engine/Episode";
import { Cover } from "./engine/Cover";
import { FPS, WIDTH, HEIGHT } from "./engine/timing";
import { EPISODES } from "./episodes";
import { KitShowcase, SHOWCASE_FRAMES } from "./KitShowcase";
import { CATALOG } from "./catalog";
import { KitComp as KitCompRaw } from "./catalog/KitComp";
import { withQA } from "./engine/qa";

// Las props de una composición se serializan a JSON al renderizar (se pierden las funciones de escenas),
// así que solo pasamos el slug y buscamos el episodio en el registro.
const bySlug = (slug: string) => {
  const ep = EPISODES.find((e) => e.slug === slug);
  if (!ep) throw new Error(`Episodio "${slug}" no está en src/episodes.ts`);
  return ep;
};
// captions=false y audio="sfx"|"none" sirven para exportar capas separadas (tools/export-capcut.sh)
// qa=true: modo validación (tools/validar.mjs), reporta por consola lo que se ve en cada fotograma
const EpisodeComp = withQA<{ slug: string; captions?: boolean; audio?: AudioLayer }>(({ slug, captions = true, audio = "all" }) => (
  <Episode ep={bySlug(slug)} hideCaptions={!captions} audio={audio} />
));
const KitComp = withQA(KitCompRaw);
const CoverComp: React.FC<{ slug: string }> = ({ slug }) => <Cover ep={bySlug(slug)} />;

// Por episodio: "Ep-<slug>" (video) y "Cover-<slug>" (portada). "KitShowcase" muestra todas las piezas del kit.
export const RemotionRoot: React.FC = () => (
  <>
    {EPISODES.map((ep) => (
      <Folder key={ep.slug} name={ep.slug}>
        <Composition id={`Ep-${ep.slug}`} component={EpisodeComp} defaultProps={{ slug: ep.slug }} durationInFrames={resolveEpisode(ep).total} fps={FPS} width={WIDTH} height={HEIGHT} />
        <Still id={`Cover-${ep.slug}`} component={CoverComp} defaultProps={{ slug: ep.slug }} width={WIDTH} height={HEIGHT} />
      </Folder>
    ))}
    {/* catálogo: una composición por pieza, con sus datos en defaultProps.meta (los lee tools/catalogo.mjs) */}
    <Folder name="Catalogo">
      {CATALOG.map((e) => (
        <Composition
          key={e.id}
          id={`Kit-${e.id}`}
          component={KitComp}
          defaultProps={{ id: e.id, meta: { cat: e.cat, name: e.name, desc: e.desc, usage: e.usage } }}
          durationInFrames={e.dur ?? 120}
          fps={FPS}
          width={WIDTH}
          height={HEIGHT}
        />
      ))}
    </Folder>
    <Composition id="KitShowcase" component={KitShowcase} durationInFrames={SHOWCASE_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
  </>
);
