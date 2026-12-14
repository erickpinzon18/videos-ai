// Catálogo del kit: renderiza cada pieza (composiciones "Kit-<id>"), arma hojas de contacto y la guía docs/kit/README.md.
//
// Uso:
//   node tools/catalogo.mjs                    todas las piezas → docs/kit/<categoria>.jpg + docs/kit/README.md
//   node tools/catalogo.mjs --cat personas     sólo una categoría
//   node tools/catalogo.mjs --id human-cara    sólo una pieza (3 fotogramas en out/catalogo/<id>/ para revisar)
//   node tools/catalogo.mjs --check            mide tiempo por fotograma (1080x1920) y que el render sea idéntico 2 veces
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const tmp = path.join(root, ".tmp");
fs.mkdirSync(tmp, { recursive: true });
process.env.TMPDIR = tmp + "/";

const args = process.argv.slice(2);
const opt = (k) => (args.includes(k) ? args[args.indexOf(k) + 1] : undefined);
const onlyCat = opt("--cat");
const onlyId = opt("--id");
const check = args.includes("--check");

const { bundle } = await import("@remotion/bundler");
const { renderStill, getCompositions } = await import("@remotion/renderer");

const t0 = Date.now();
const serveUrl = await bundle({ entryPoint: path.join(root, "src/index.ts"), publicDir: path.join(root, "public") });
const chromiumOptions = { gl: "angle" };
const errors = [];
const onBrowserLog = (l) => {
  if (l.type === "error") errors.push(l.text.slice(0, 300));
};
let comps = (await getCompositions(serveUrl, { chromiumOptions, onBrowserLog })).filter((c) => c.id.startsWith("Kit-"));
if (onlyCat) comps = comps.filter((c) => c.props.meta.cat === onlyCat);
if (onlyId) comps = comps.filter((c) => c.id === `Kit-${onlyId}`);
console.log(`bundle listo (${((Date.now() - t0) / 1000).toFixed(0)} s): ${comps.length} piezas`);
if (!comps.length) process.exit(1);

const still = async (c, frame, output, scale) => {
  const t = Date.now();
  await renderStill({ composition: c, serveUrl, frame, output, imageFormat: "jpeg", jpegQuality: 85, scale, chromiumOptions, timeoutInMilliseconds: 120000, onBrowserLog });
  return Date.now() - t;
};

if (check) {
  const rows = [];
  for (const c of comps) {
    const f = Math.floor(c.durationInFrames / 2);
    const a = path.join(tmp, `chk-a.jpg`), b = path.join(tmp, `chk-b.jpg`);
    const ms = await still(c, f, a, 1);
    await still(c, f, b, 1);
    const h = (p) => crypto.createHash("md5").update(fs.readFileSync(p)).digest("hex");
    const same = h(a) === h(b);
    rows.push({ id: c.id, ms, same });
    console.log(`${same ? "✅" : "❌ NO determinista"} ${ms > 1200 ? "🐢" : "  "} ${String(ms).padStart(5)} ms  ${c.id}`);
  }
  const bad = rows.filter((r) => !r.same || r.ms > 1200);
  console.log(bad.length ? `\n${bad.length} piezas a revisar` : "\nTodo dentro del presupuesto");
  process.exit(0);
}

// fotogramas por pieza: inicio de la animación, mitad y final (estados distintos)
const picks = (c) => [0.12, 0.5, 0.88].map((k) => Math.floor(c.durationInFrames * k));
const shotDir = path.join(tmp, "catalogo");
fs.mkdirSync(shotDir, { recursive: true });
const byCat = new Map();
for (const c of comps) {
  const shots = [];
  for (const [i, f] of picks(c).entries()) {
    const out = onlyId ? path.join(root, "out", "catalogo", onlyId, `f${String(f).padStart(4, "0")}.jpg`) : path.join(shotDir, `${c.id}-${i}.jpg`);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    await still(c, f, out, onlyId ? 0.5 : 0.25);
    shots.push(out);
  }
  if (!byCat.has(c.props.meta.cat)) byCat.set(c.props.meta.cat, []);
  byCat.get(c.props.meta.cat).push({ c, shots });
  console.log(`  ${c.id}`);
}
if (errors.length) console.log("\nErrores del navegador:\n" + [...new Set(errors)].slice(0, 10).join("\n"));
if (onlyId) {
  console.log(`→ out/catalogo/${onlyId}/`);
  process.exit(0);
}

// hojas de contacto: una fila por pieza con sus 3 estados, en bloques de 4 piezas por imagen
const docs = path.join(root, "docs", "kit");
fs.mkdirSync(docs, { recursive: true });
const sheets = {};
for (const [cat, items] of byCat) {
  sheets[cat] = [];
  for (let k = 0; k < items.length; k += 4) {
    const chunk = items.slice(k, k + 4);
    const inputs = chunk.flatMap((x) => x.shots);
    const n = inputs.length;
    const name = `${cat}${items.length > 4 ? `-${k / 4 + 1}` : ""}.jpg`;
    // cada pieza = 3 imágenes en fila; las piezas se apilan en columnas de 2 (6 imágenes de ancho)
    const cols = Math.min(6, n);
    const rows = Math.ceil(n / cols);
    const filter = inputs.map((_, i) => `[${i}:v]scale=200:-1[v${i}]`).join(";") + ";" + inputs.map((_, i) => `[v${i}]`).join("") + `xstack=inputs=${n}:layout=${Array.from({ length: n }, (_, i) => `${(i % cols) * 200}_${Math.floor(i / cols) * 356}`).join("|")}:fill=black`;
    execFileSync("ffmpeg", ["-v", "error", "-y", ...inputs.flatMap((p) => ["-i", p]), "-filter_complex", n > 1 ? filter : "[0:v]scale=200:-1", "-q:v", "6", path.join(docs, name)]);
    sheets[cat].push({ name, ids: chunk.map((x) => x.c.id) });
    void rows;
  }
}

// guía en Markdown (se regenera: no editar a mano)
const allComps = comps;
const L = [
  "# Catálogo del kit 3D",
  "",
  "> Generado por `node tools/catalogo.mjs`. No editar a mano: cambia la descripción en `src/catalog/*.tsx`.",
  "",
  "Cada pieza es una composición `Kit-<id>` (ábrela en `npx remotion studio`, carpeta *Catalogo*). Las imágenes muestran 3 momentos de su animación.",
  "",
  "Mundos (fondo + luces + reflejos) para mantener el estilo: `<Showroom world=\"studio|home|night|clinic|body|micro\">` en `src/catalog/Showroom.tsx`.",
  "",
];
const cats = [...new Set(allComps.map((c) => c.props.meta.cat))];
L.push("## Índice", "", ...cats.map((c) => `- [${c}](#${c})`), "");
for (const cat of cats) {
  L.push(`## ${cat}`, "");
  for (const s of sheets[cat] ?? []) L.push(`![${cat}](${s.name})`, "");
  L.push("| Pieza | Qué es | Uso |", "|---|---|---|");
  for (const c of allComps.filter((x) => x.props.meta.cat === cat)) {
    const m = c.props.meta;
    L.push(`| **${m.name}** (\`${c.id}\`) | ${m.desc.replace(/\|/g, "\\|")} | \`${m.usage.replace(/\|/g, "\\|").replace(/`/g, "")}\` |`);
  }
  L.push("");
}
if (!onlyCat) fs.writeFileSync(path.join(docs, "README.md"), L.join("\n"));
console.log(`\n→ docs/kit/ (${Object.values(sheets).flat().length} hojas)${onlyCat ? " (README sin regenerar: corre sin --cat)" : ""}`);
