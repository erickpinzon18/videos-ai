import * as THREE from "three";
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
