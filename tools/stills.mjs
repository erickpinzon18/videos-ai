// Renderiza fotogramas sueltos para revisar el look sin hacer el video completo.
// Uso: node tools/stills.mjs <composición|slug> <f1,f2,...> [escala=0.5]
//   node tools/stills.mjs demo 30,150,300        → out/demo/stills/f0030.jpg ...
//   node tools/stills.mjs KitShowcase 45,135,225,315
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
// los bundles de Remotion se copian al temporal y nunca se borran: los mandamos a .tmp del proyecto
const tmp = path.join(root, ".tmp");
fs.mkdirSync(tmp, { recursive: true });
process.env.TMPDIR = tmp + "/";

const { bundle } = await import("@remotion/bundler");
const { renderStill, selectComposition } = await import("@remotion/renderer");

const [name, frames, scale = "0.5"] = process.argv.slice(2);
if (!name || !frames) {
  console.log("uso: node tools/stills.mjs <composición|slug> <f1,f2,...> [escala]");
  process.exit(1);
}
const id = /^(Ep|Cover)-|^KitShowcase$/.test(name) ? name : `Ep-${name}`;
const outDir = path.join(root, "out", name.replace(/^(Ep|Cover)-/, ""), "stills");
fs.mkdirSync(outDir, { recursive: true });

const t0 = Date.now();
const serveUrl = await bundle({ entryPoint: path.join(root, "src/index.ts"), publicDir: path.join(root, "public") });
const chromiumOptions = { gl: "angle" };
const onBrowserLog = (l) => {
  if (l.type === "error") console.log("[navegador]", l.text.slice(0, 600));
};
const composition = await selectComposition({ serveUrl, id, chromiumOptions, onBrowserLog });
console.log(`bundle listo (${((Date.now() - t0) / 1000).toFixed(0)} s), ${composition.durationInFrames} frames`);
for (const f of frames.split(",").map(Number)) {
  const t = Date.now();
  const output = path.join(outDir, `f${String(f).padStart(4, "0")}.jpg`);
  await renderStill({ composition, serveUrl, frame: f, output, imageFormat: "jpeg", jpegQuality: 88, scale: Number(scale), chromiumOptions, timeoutInMilliseconds: 120000, onBrowserLog });
  console.log(`  ${path.relative(root, output)} (${((Date.now() - t) / 1000).toFixed(1)} s)`);
}
