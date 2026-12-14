import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { MarchingCubes } from "three/examples/jsm/objects/MarchingCubes.js";
import { SimplexNoise } from "three/examples/jsm/math/SimplexNoise.js";
import { rng } from "../engine/timing";

/** Glóbulo rojo: disco bicóncavo por revolución de un perfil (radio 1). */
export const rbcGeometry = (() => {
  let g: THREE.BufferGeometry | null = null;
  return () => {
    if (g) return g;
    const pts: THREE.Vector2[] = [];
    const n = 40;
    // perfil clásico de Evans-Fung: grosor según la distancia al centro
    for (let i = 0; i <= n; i++) {
      const r = (i / n) * 0.999;
      const r2 = r * r;
      const h = 0.5 * Math.sqrt(1 - r2) * (0.21 + 2.0 * r2 - 1.12 * r2 * r2);
      pts.push(new THREE.Vector2(r, h));
    }
    for (let i = n; i >= 0; i--) {
      const r = (i / n) * 0.999;
      const r2 = r * r;
      const h = 0.5 * Math.sqrt(1 - r2) * (0.21 + 2.0 * r2 - 1.12 * r2 * r2);
      pts.push(new THREE.Vector2(r, -h));
    }
    g = new THREE.LatheGeometry(pts, 48);
    g.rotateX(Math.PI / 2);
    g.computeVertexNormals();
    return g;
  };
})();

const lumpyCache = new Map<string, THREE.BufferGeometry>();

/** Esfera deformada con ruido suave (plaquetas, células, placa). Determinista por semilla y cacheada. */
export const lumpyGeometry = (seed: number, amount = 0.18, detail = 4, scale: [number, number, number] = [1, 1, 1]) => {
  const key = `${seed}|${amount}|${detail}|${scale.join(",")}`;
  const hit = lumpyCache.get(key);
  if (hit) return hit;
  const g = new THREE.IcosahedronGeometry(1, detail);
  lumpyCache.set(key, g);
  const r = rng(seed);
  // suma de 6 "bultos" gaussianos en direcciones aleatorias
  const bumps = Array.from({ length: 6 }, () => ({
    d: new THREE.Vector3(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize(),
    a: (r() * 2 - 1) * amount,
    w: 1.5 + r() * 2.5,
  }));
  const p = g.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    let k = 1;
    for (const b of bumps) k += b.a * Math.exp(-b.w * (1 - v.dot(b.d)) * 2);
    p.setXYZ(i, v.x * k * scale[0], v.y * k * scale[1], v.z * k * scale[2]);
  }
  g.computeVertexNormals();
  return g;
};

/** Puntos repartidos en una semiesfera/domo apilados (para tapones de plaquetas). */
export const domePacking = (count: number, radius: number, height: number, seed = 7) => {
  const r = rng(seed);
  const out: { p: THREE.Vector3; order: number }[] = [];
  for (let i = 0; i < count; i++) {
    // espiral de Fibonacci en el disco, alzada por un perfil de domo
    const t = (i + 0.5) / count;
    const rad = radius * Math.sqrt(t);
    const ang = i * 2.39996;
    const x = rad * Math.cos(ang);
    const z = rad * Math.sin(ang) * 0.6;
    const layerMax = height * (1 - (rad / radius) ** 2);
    const y = layerMax * (0.25 + 0.75 * r());
    out.push({ p: new THREE.Vector3(x, y, z), order: rad / radius + r() * 0.15 });
  }
  // las del borde llegan primero, el centro se tapa al final
  return out.sort((a, b) => b.order - a.order);
};

// ───────────────────────── utilidades para construir piezas ─────────────────────────

const geoCache = new Map<string, THREE.BufferGeometry>();
/** Cachea una geometría por clave (las piezas se reconstruyen en cada frame: la geometría NO). */
export const cached = <T extends THREE.BufferGeometry>(key: string, make: () => T): T => {
  const hit = geoCache.get(key);
  if (hit) return hit as T;
  const g = make();
  geoCache.set(key, g);
  return g;
};

/** Caja con esquinas redondeadas (muebles, aparatos, pantallas). */
export const roundedBox = (w: number, h: number, d: number, r = 0.05, seg = 4) =>
  cached(`rbox|${w}|${h}|${d}|${r}|${seg}`, () => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2, h / 2, d / 2)));

/**
 * Sólido de revolución a partir de un perfil [radio, altura] suavizado con Catmull-Rom.
 * Ideal para cuerpos, botellas, frascos, lámparas, vértebras.
 */
export const latheProfile = (pts: [number, number][], segments = 48, samples = 64) =>
  cached(`lathe|${pts.flat().join(",")}|${segments}|${samples}`, () => {
    const curve = new THREE.CatmullRomCurve3(pts.map(([r, y]) => new THREE.Vector3(r, y, 0)), false, "centripetal");
    const prof = curve.getPoints(samples).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y));
    const g = new THREE.LatheGeometry(prof, segments);
    g.computeVertexNormals();
    return g;
  });

/** Ruido 3D determinista (simplex con semilla). */
const simplexCache = new Map<number, SimplexNoise>();
export const noise3 = (seed: number) => {
  let s = simplexCache.get(seed);
  if (!s) {
    const r = rng(seed);
    s = new SimplexNoise({ random: r });
    simplexCache.set(seed, s);
  }
  return s;
};

/** Desplaza los vértices a lo largo de la normal con ruido (superficies orgánicas: órganos, rocas, piedras). */
export const displaceNoise = (base: THREE.BufferGeometry, amp: number, freq: number, seed = 1, octaves = 2) => {
  const g = base.clone();
  const n = noise3(seed);
  const p = g.attributes.position as THREE.BufferAttribute;
  if (!g.attributes.normal) g.computeVertexNormals();
  const nr = g.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    let d = 0, a = 1, fr = freq;
    for (let o = 0; o < octaves; o++) {
      d += a * n.noise3d(x * fr, y * fr, z * fr);
      a *= 0.5;
      fr *= 2;
    }
    p.setXYZ(i, x + nr.getX(i) * d * amp, y + nr.getY(i) * d * amp, z + nr.getZ(i) * d * amp);
  }
  g.computeVertexNormals();
  return g;
};

/**
 * Superficie suave de metaesferas (MarchingCubes) convertida a geometría normal.
 * balls: [x, y, z, radio] en unidades del mundo. Útil para órganos, cuerpos, gotas.
 */
export const metaballs = (key: string, balls: [number, number, number, number][], res = 48) =>
  cached(`meta|${key}|${res}`, () => {
    let min = new THREE.Vector3(Infinity, Infinity, Infinity), max = new THREE.Vector3(-Infinity, -Infinity, -Infinity);
    for (const [x, y, z, r] of balls) {
      min.min(new THREE.Vector3(x - r * 1.6, y - r * 1.6, z - r * 1.6));
      max.max(new THREE.Vector3(x + r * 1.6, y + r * 1.6, z + r * 1.6));
    }
    const size = Math.max(max.x - min.x, max.y - min.y, max.z - min.z);
    const center = min.clone().add(max).multiplyScalar(0.5);
    const mc = new MarchingCubes(res, new THREE.MeshBasicMaterial(), false, false, 200000);
    mc.reset();
    for (const [x, y, z, r] of balls) {
      const u = (x - center.x) / size + 0.5, v = (y - center.y) / size + 0.5, w = (z - center.z) / size + 0.5;
      const rr = r / size;
      // MarchingCubes: campo = strength/d² − subtract, superficie en isolation (80) → radio = √(strength/(80+subtract))
      mc.addBall(u, v, w, rr * rr * (mc.isolation + 12), 12);
    }
    mc.update();
    const pos = new Float32Array(mc.positionArray.slice(0, mc.count * 3));
    const nor = new Float32Array(mc.normalArray.slice(0, mc.count * 3));
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
    // de coordenadas de la caja (-1..1) al mundo
    g.scale(size / 2, size / 2, size / 2);
    g.translate(center.x, center.y, center.z);
    return g;
  });

/** Puntos (y normales) repartidos sobre una geometría, deterministas por semilla. */
export const pointsOnSurface = (geo: THREE.BufferGeometry, count: number, seed = 1) => {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const p = g.attributes.position as THREE.BufferAttribute;
  const tris = p.count / 3;
  const areas: number[] = [];
  let total = 0;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < tris; i++) {
    a.fromBufferAttribute(p, i * 3); b.fromBufferAttribute(p, i * 3 + 1); c.fromBufferAttribute(p, i * 3 + 2);
    total += new THREE.Triangle(a, b, c).getArea();
    areas.push(total);
  }
  const r = rng(seed);
  const out: { p: THREE.Vector3; n: THREE.Vector3 }[] = [];
  for (let k = 0; k < count; k++) {
    const t = r() * total;
    let lo = 0, hi = areas.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (areas[mid] < t) lo = mid + 1; else hi = mid; }
    a.fromBufferAttribute(p, lo * 3); b.fromBufferAttribute(p, lo * 3 + 1); c.fromBufferAttribute(p, lo * 3 + 2);
    let u = r(), v = r();
    if (u + v > 1) { u = 1 - u; v = 1 - v; }
    const pt = a.clone().addScaledVector(b.clone().sub(a), u).addScaledVector(c.clone().sub(a), v);
    const n = new THREE.Triangle(a, b, c).getNormal(new THREE.Vector3());
    out.push({ p: pt, n });
  }
  return out;
};

/**
 * Árbol ramificado (bronquios, vasos, dendritas, nervios). Devuelve segmentos con radio, para hacer tubos.
 * dir inicial hacia -y (como la tráquea); spread controla la apertura de las ramas.
 */
export type Branch = { pts: THREE.Vector3[]; r: number; depth: number };
export const branchTree = (seed: number, depth = 4, opts: { len?: number; r?: number; spread?: number; dir?: THREE.Vector3; start?: THREE.Vector3; children?: number; shrink?: number } = {}) => {
  const rnd = rng(seed);
  const { len = 1, r = 0.12, spread = 0.7, dir = new THREE.Vector3(0, -1, 0), start = new THREE.Vector3(), children = 2, shrink = 0.72 } = opts;
  const out: Branch[] = [];
  const grow = (p0: THREE.Vector3, d: THREE.Vector3, l: number, rad: number, lvl: number) => {
    // rama ligeramente curva: 4 puntos con desvío
    const pts = [p0.clone()];
    const side = new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(0.25 * l);
    for (let i = 1; i <= 3; i++) pts.push(p0.clone().addScaledVector(d, (l * i) / 3).addScaledVector(side, Math.sin((i / 3) * Math.PI)));
    out.push({ pts, r: rad, depth: depth - lvl });
    if (lvl <= 0) return;
    const end = pts[pts.length - 1];
    for (let k = 0; k < children; k++) {
      const axis = new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).cross(d).normalize();
      const ang = spread * (k % 2 ? 1 : -1) * (0.6 + 0.5 * rnd());
      const nd = d.clone().applyAxisAngle(axis, ang).normalize();
      grow(end, nd, l * (0.7 + 0.15 * rnd()), rad * shrink, lvl - 1);
    }
  };
  grow(start, dir.clone().normalize(), len, r, depth);
  return out;
};

/** Junta todas las ramas de branchTree en una sola geometría de tubos (un draw call). */
export const treeGeometry = (key: string, branches: Branch[], radial = 8) =>
  cached(`tree|${key}`, () => {
    const parts = branches.map((b) => {
      const curve = new THREE.CatmullRomCurve3(b.pts);
      const g = new THREE.TubeGeometry(curve, 8, b.r, radial, false);
      // tapa la punta con una esfera para que no se vea el hueco
      const cap = new THREE.SphereGeometry(b.r, radial, 6);
      const e = b.pts[b.pts.length - 1];
      cap.translate(e.x, e.y, e.z);
      return mergeGeos([g, cap]);
    });
    return mergeGeos(parts);
  });

/** Une geometrías (posición + normal + uv) sin dependencias extra. */
export const mergeGeos = (geos: THREE.BufferGeometry[]) => {
  const ng = geos.map((g) => (g.index ? g.toNonIndexed() : g));
  let n = 0;
  for (const g of ng) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  let o = 0;
  for (const g of ng) {
    if (!g.attributes.normal) g.computeVertexNormals();
    pos.set(g.attributes.position.array as Float32Array, o * 3);
    nor.set(g.attributes.normal.array as Float32Array, o * 3);
    if (g.attributes.uv) uv.set(g.attributes.uv.array as Float32Array, o * 2);
    o += g.attributes.position.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  out.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return out;
};
