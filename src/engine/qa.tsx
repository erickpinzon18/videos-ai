import React, { useEffect, useRef } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";

/**
 * Validación automática (tools/validar.mjs). Con la prop `qa` la composición reporta por consola, en cada fotograma,
 * lo que se ve en pantalla: cajas de texto (subtítulos, etiquetas, gráficos), caras proyectadas de las personas y
 * choques del cuerpo (mano o brazo que atraviesa el tronco o la cabeza). El script decide qué está mal.
 * Sin `qa` no hace nada (no cambia el render).
 */
type QAWindow = Window & { __videoQA?: boolean; __qaFrame?: number };
const w = () => (typeof window === "undefined" ? undefined : (window as QAWindow));

export const qaOn = () => w()?.__videoQA === true;
export const qaLog = (kind: string, data: Record<string, unknown>) => {
  // console.log con prefijo fijo: tools/validar.mjs lo recoge con onBrowserLog
  console.log(`QA|${kind}|${JSON.stringify({ f: w()?.__qaFrame ?? -1, ...data })}`);
};

/** ¿El elemento se ve? (no está oculto por premontaje, fundido o visibility). */
export const shownInPage = (el: Element | null, minOpacity = 0.5) => {
  let op = 1;
  for (let e: Element | null = el; e; e = e.parentElement) {
    const cs = getComputedStyle(e);
    if (cs.display === "none" || cs.visibility === "hidden") return false;
    op *= Number(cs.opacity);
  }
  return op >= minOpacity;
};

const r4 = (x: number) => Math.round(x * 1e4) / 1e4;

/** Mide las cajas de texto visibles (en fracción de pantalla 0..1). */
const measureText = (root: HTMLElement) => {
  const R = root.getBoundingClientRect();
  const norm = (b: DOMRect) => ({ x0: r4((b.left - R.left) / R.width), y0: r4((b.top - R.top) / R.height), x1: r4((b.right - R.left) / R.width), y1: r4((b.bottom - R.top) / R.height) });
  const boxes = new Map<Element, { kind: string; text: string; rect: DOMRect }>();
  const full = (b: DOMRect) => b.width * b.height > 0.85 * R.width * R.height;
  // subtítulos: la unión de las palabras (el contenedor ocupa todo el ancho)
  root.querySelectorAll("[data-qa=caption]").forEach((cap) => {
    const spans = Array.from(cap.querySelectorAll("span")).filter((s) => s.textContent?.trim() && getComputedStyle(s).visibility !== "hidden");
    if (!spans.length || !shownInPage(cap)) return;
    const rs = spans.map((s) => s.getBoundingClientRect());
    const u = new DOMRect(Math.min(...rs.map((r) => r.left)), Math.min(...rs.map((r) => r.top)), 0, 0);
    u.width = Math.max(...rs.map((r) => r.right)) - u.left;
    u.height = Math.max(...rs.map((r) => r.bottom)) - u.top;
    boxes.set(cap, { kind: "subtitulo", text: cap.textContent ?? "", rect: u });
  });
  // el resto: cada texto pertenece a su contenedor posicionado más externo (etiqueta, tarjeta, gráfico)
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const txt = n.textContent?.trim();
    const el = n.parentElement;
    if (!txt || !el || el.closest("[data-qa=caption]") || el.closest("[data-qa-ignore]")) continue;
    if (!shownInPage(el)) continue;
    let box: Element | null = null;
    for (let e: Element | null = el; e && e !== root; e = e.parentElement) {
      const pos = getComputedStyle(e).position;
      if ((pos === "absolute" || pos === "fixed") && !full(e.getBoundingClientRect())) box = e;
    }
    box = box ?? el;
    const prev = boxes.get(box);
    if (prev) continue;
    const kind = (box as HTMLElement).dataset?.qa ?? "texto";
    boxes.set(box, { kind, text: (box.textContent ?? txt).replace(/\s+/g, " ").trim().slice(0, 40), rect: box.getBoundingClientRect() });
  }
  for (const b of boxes.values()) if (b.rect.width > 1 && b.rect.height > 1) qaLog("box", { kind: b.kind, text: b.text, ...norm(b.rect) });
};

/** Envuelve una composición: guarda el frame absoluto y, en modo qa, mide el texto en cada fotograma. */
export const withQA = <P extends object>(Comp: React.FC<P>) => {
  const Wrapped: React.FC<P & { qa?: boolean }> = (props) => {
    const frame = useCurrentFrame();
    const ref = useRef<HTMLDivElement>(null);
    const win = w();
    if (win) {
      if (props.qa) win.__videoQA = true;
      win.__qaFrame = frame;
    }
    useEffect(() => {
      if (props.qa && ref.current) measureText(ref.current);
    });
    return (
      <AbsoluteFill ref={ref} data-qa-root>
        <Comp {...props} />
      </AbsoluteFill>
    );
  };
  return Wrapped;
};
