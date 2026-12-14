import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { FONT } from "../engine/theme";
import { CATALOG } from "./index";

/** Composición de una pieza del catálogo: la pieza + su nombre abajo (para las hojas de contacto). */
export const KitComp: React.FC<{ id: string; meta?: { cat: string; name: string; desc: string; usage: string } }> = ({ id }) => {
  const f = useCurrentFrame();
  const e = CATALOG.find((x) => x.id === id);
  if (!e) throw new Error(`Pieza "${id}" no está en el catálogo`);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill>{e.render(f)}</AbsoluteFill>
      <div data-qa-ignore style={{ position: "absolute", bottom: "4%", width: "100%", textAlign: "center", fontFamily: FONT, color: "#fff", textShadow: "0 4px 18px rgba(0,0,0,0.8)" }}>
        <div style={{ fontSize: 64, fontWeight: 800 }}>{e.name}</div>
        <div style={{ fontSize: 34, fontWeight: 500, opacity: 0.65 }}>{e.cat}</div>
      </div>
    </AbsoluteFill>
  );
};
