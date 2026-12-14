// Validación automática de un episodio (o de piezas del catálogo): busca lo que se ve raro antes de renderizar.
// La composición se renderiza en modo `qa` (rápido, a baja resolución) y en cada fotograma reporta qué hay en pantalla;
// aquí se revisan las reglas:
//   ERRORES (hay que corregir)
//     choque         una mano, antebrazo o brazo atraviesa el tronco, o una mano se mete en la cabeza
//     encimadas      dos personas ocupan el mismo lugar
//     tapa-cara      un texto (subtítulo, etiqueta, gráfico) tapa la cara de una persona en primer plano
//     texto-encimado dos textos se enciman (p. ej. una etiqueta sobre los subtítulos)
//     texto-fuera    un texto se sale de la pantalla
//   AVISOS (revisar)
//     cara-cortada   una cara grande queda cortada por el borde de la pantalla
//     zona-botones   un texto queda donde TikTok/Reels ponen sus botones (columna derecha) o la descripción (abajo)
//
// Uso:
//   node tools/validar.mjs <slug>                  episodio (Ep-<slug>), revisa 1 de cada 3 fotogramas
//   node tools/validar.mjs <slug> --cada 1         todos los fotogramas
//   node tools/validar.mjs --catalogo [categoria]  piezas del catálogo (por defecto: personas; "todo" = todas)
//   node tools/validar.mjs Kit-dr-vic              una pieza
// Sale con código 1 si hay errores. Reporte en out/<slug>/validacion.md
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const tmp = path.join(root, ".tmp");
fs.mkdirSync(tmp, { recursive: true });
process.env.TMPDIR = tmp + "/";

const args = process.argv.slice(2);
const opt = (k, def) => (args.includes(k) ? args[args.indexOf(k) + 1] : def);
const step = Number(opt("--cada", "3"));
const catalogo = args.includes("--catalogo");
const name = args.find((a, i) => !a.startsWith("--") && args[i - 1] !== "--cada" && args[i - 1] !== "--catalogo");
if (!name && !catalogo) {
  console.log("uso: node tools/validar.mjs <slug|Kit-id> [--cada N]  |  --catalogo [categoria]");
  process.exit(1);
}

const { bundle } = await import("@remotion/bundler");
const { renderFrames, getCompositions } = await import("@remotion/renderer");
const chromiumOptions = { gl: "angle" };
const serveUrl = await bundle({ entryPoint: path.join(root, "src/index.ts"), publicDir: path.join(root, "public") });
const all = await getCompositions(serveUrl, { chromiumOptions, inputProps: { qa: true } });
let comps;
if (catalogo) {
  const cat = args[args.indexOf("--catalogo") + 1];
  const want = cat && !cat.startsWith("--") ? cat : "personas";
  comps = all.filter((c) => c.id.startsWith("Kit-") && (want === "todo" || c.props.meta?.cat === want));
} else {
  const id = /^(Ep|Kit)-/.test(name) ? name : `Ep-${name}`;
  comps = all.filter((c) => c.id === id);
}
if (!comps.length) {
  console.log("No encontré la composición");
  process.exit(1);
}

// ─────────────────────────── reglas ───────────────────────────
const area = (b) => Math.max(0, b.x1 - b.x0) * Math.max(0, b.y1 - b.y0);
const inter = (a, b) => area({ x0: Math.max(a.x0, b.x0), y0: Math.max(a.y0, b.y0), x1: Math.min(a.x1, b.x1), y1: Math.min(a.y1, b.y1) });
const short = (s) => (s.length > 28 ? s.slice(0, 27) + "…" : s);

// las piezas del catálogo son hojas de contacto (rótulos en rejilla): en ellas sólo cuentan las reglas 3D
const RULES_3D = new Set(["choque", "encimadas"]);
const check = (frames, only3d) => {
  const issues = []; // { f, rule, level, key, msg }
  // la clave ignora números (un contador que sube no es un problema distinto en cada fotograma)
  const add = (f, rule, level, key, msg) => issues.push({ f, rule, level, key: `${rule}|${key.replace(/\d+/g, "#")}`, msg });
  for (const [f, fr] of frames) {
    const boxes = (fr.box ?? []).filter((b) => [b.x0, b.y0, b.x1, b.y1].every(Number.isFinite));
    const faces = (fr.cara ?? []).filter((c) => c.x > -0.05 && c.x < 1.05 && c.y > -0.05 && c.y < 1.05);
    for (const h of fr.choque ?? []) add(f, "choque", "error", `${h.part}>${h.into}`, `${h.part} atraviesa ${h.into === "cabeza" ? "la cabeza" : "el tronco"} (${h.cm} cm)`);
    const bodies = fr.cuerpo ?? [];
    for (let i = 0; i < bodies.length; i++)
      for (let j = i + 1; j < bodies.length; j++) {
        const a = bodies[i], b = bodies[j];
        if (a.canvas !== b.canvas) continue;
        if (Math.hypot(a.x - b.x, a.z - b.z) < (a.r + b.r) * 0.8 && Math.abs(a.y - b.y) < 0.5) add(f, "encimadas", "error", `${i}-${j}`, "dos personas en el mismo lugar");
      }
    for (const b of boxes) {
      if (b.x0 < 0.01 || b.x1 > 0.99 || b.y0 < 0.005 || b.y1 > 0.995) add(f, "texto-fuera", "error", b.text, `"${short(b.text)}" se sale de la pantalla`);
      if (b.kind !== "subtitulo" && ((b.x1 > 0.86 && b.y1 > 0.38 && b.y0 < 0.85) || b.y1 > 0.9)) add(f, "zona-botones", "aviso", b.text, `"${short(b.text)}" queda bajo los botones/descripción de la app`);
      for (const c of faces) {
        if (c.rx < 0.045) continue; // caras pequeñas (fondo, grupos): no importa
        // ojos, nariz y boca (desde un poco arriba de los ojos hasta la barbilla); el pelo y la frente sí se pueden tapar
        const fb = { x0: c.x - c.rx * 0.75, x1: c.x + c.rx * 0.75, y0: c.y - c.ry * 0.35, y1: c.y + c.ry * 0.9 };
        if (inter(b, fb) > 0.18 * area(fb)) add(f, "tapa-cara", "error", b.text, `"${short(b.text)}" tapa la cara`);
      }
    }
    for (let i = 0; i < boxes.length; i++)
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i], b = boxes[j];
        if (inter(a, b) > 0.08 * Math.min(area(a), area(b))) add(f, "texto-encimado", "error", `${a.text}|${b.text}`, `"${short(a.text)}" se encima con "${short(b.text)}"`);
      }
    for (const c of faces) {
      if (c.rx < 0.08) continue;
      const cut = c.y - c.ry < -0.01 || c.x - c.rx < -0.03 || c.x + c.rx > 1.03 || c.y + c.ry > 1.01;
      if (cut && c.x > 0 && c.x < 1 && c.y > 0 && c.y < 1) add(f, "cara-cortada", "aviso", "", "una cara grande queda cortada por el borde");
    }
  }
  // agrupa fotogramas seguidos del mismo problema en rangos
  const byKey = new Map();
  for (const it of issues.sort((a, b) => a.f - b.f)) {
    const list = byKey.get(it.key) ?? [];
    const last = list[list.length - 1];
    if (last && it.f - last.b <= step) last.b = it.f;
    else list.push({ a: it.f, b: it.f, level: it.level, rule: it.rule, msg: it.msg });
    byKey.set(it.key, list);
  }
  return [...byKey.values()].flat().filter((x) => !only3d || RULES_3D.has(x.rule)).sort((x, y) => x.a - y.a);
};

// ─────────────────────────── render en modo qa ───────────────────────────
let errors = 0;
const report = [];
for (const comp of comps) {
  const t0 = Date.now();
  const frames = new Map();
  const browserErrors = [];
  const outDir = fs.mkdtempSync(path.join(tmp, "validar-"));
  await renderFrames({
    composition: comp,
    serveUrl,
    inputProps: { ...comp.props, qa: true },
    outputDir: outDir,
    imageFormat: "jpeg",
    jpegQuality: 30,
    scale: 0.25,
    everyNthFrame: step,
    chromiumOptions,
    timeoutInMilliseconds: 120000,
    onStart: () => undefined,
    onFrameUpdate: () => undefined,
    onBrowserLog: (l) => {
      if (l.type === "error") browserErrors.push(l.text.slice(0, 200));
      const m = /^QA\|(\w+)\|(.*)$/s.exec(l.text);
      if (!m) return;
      const d = JSON.parse(m[2]);
      if (d.f < 0) return;
      const fr = frames.get(d.f) ?? {};
      (fr[m[1]] ??= []).push(d);
      frames.set(d.f, fr);
    },
  });
  fs.rmSync(outDir, { recursive: true, force: true });
  // una persona puede reportar varias veces el mismo fotograma (el primero, antes de colocar la cámara): vale el último
  for (const fr of frames.values())
    for (const k of Object.keys(fr)) fr[k] = [...new Map(fr[k].map((x) => [`${x.who ?? ""}|${x.part ?? ""}|${x.text ?? ""}|${x.kind ?? ""}`, x])).values()];
  if (args.includes("--debug")) fs.writeFileSync(path.join(tmp, `validar-${comp.id}.json`), JSON.stringify([...frames], null, 1));
  const found = check(frames, comp.id.startsWith("Kit-"));
  const nErr = found.filter((x) => x.level === "error").length;
  errors += nErr;
  const fps = comp.fps;
  const ts = (f) => `${(f / fps).toFixed(1)} s`;
  report.push(`## ${comp.id}`, "");
  report.push(`${frames.size} fotogramas revisados (1 de cada ${step}) en ${((Date.now() - t0) / 1000).toFixed(0)} s · ${nErr} errores · ${found.length - nErr} avisos`, "");
  for (const x of found) report.push(`- ${x.level === "error" ? "ERROR" : "aviso"} [${x.rule}] f${x.a}${x.b > x.a ? `-${x.b}` : ""} (${ts(x.a)}): ${x.msg}`);
  for (const e of [...new Set(browserErrors)].slice(0, 5)) report.push(`- ERROR [navegador] ${e}`);
  errors += Math.min(1, browserErrors.length);
  report.push("");
  console.log(`${comp.id}: ${nErr ? `${nErr} errores` : "sin errores"}${found.length - nErr ? `, ${found.length - nErr} avisos` : ""}`);
  for (const x of found.slice(0, 12)) console.log(`  ${x.level === "error" ? "ERROR" : "aviso"} [${x.rule}] f${x.a}${x.b > x.a ? `-${x.b}` : ""}: ${x.msg}`);
  if (found.length > 12) console.log(`  … y ${found.length - 12} más`);
}

const outName = catalogo ? "catalogo" : name.replace(/^(Ep|Kit)-/, "");
const out = path.join(root, "out", outName, "validacion.md");
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, `# Validación\n\n${report.join("\n")}\n`);
console.log(`→ ${path.relative(root, out)}`);
process.exit(errors ? 1 : 0);
