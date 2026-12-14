import * as THREE from "three";

/**
 * Material con brillo de borde (fresnel) encima de un MeshPhysical: da el look "orgánico translúcido"
 * de las animaciones médicas sin el costo de la transmisión real.
 */
export const rimMaterial = (opts: {
  color: string;
  rim?: string;
  rimPower?: number;
  rimStrength?: number;
  roughness?: number;
  clearcoat?: number;
  emissive?: string;
  emissiveIntensity?: number;
  transparent?: boolean;
  opacity?: number;
}) => {
  const m = new THREE.MeshPhysicalMaterial({
    color: opts.color,
    roughness: opts.roughness ?? 0.45,
    metalness: 0,
    clearcoat: opts.clearcoat ?? 0.3,
    clearcoatRoughness: 0.4,
    emissive: new THREE.Color(opts.emissive ?? "#000000"),
    emissiveIntensity: opts.emissiveIntensity ?? 1,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
  });
  const rim = new THREE.Color(opts.rim ?? "#ffffff");
  const power = opts.rimPower ?? 2.5;
  const strength = opts.rimStrength ?? 0.6;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uRim = { value: rim };
    sh.uniforms.uRimPower = { value: power };
    sh.uniforms.uRimStrength = { value: strength };
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 uRim; uniform float uRimPower; uniform float uRimStrength;")
      .replace(
        "#include <opaque_fragment>",
        `// vViewPosition apunta del fragmento a la cámara: fr = 0 de frente, 1 en el borde
         float fr = pow(1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0), uRimPower);
         outgoingLight += uRim * fr * uRimStrength;
         #include <opaque_fragment>`,
      );
  };
  // clave de caché distinta por combinación, si no three reutiliza el programa del primer material
  m.customProgramCacheKey = () => `rim-${power}-${strength}`;
  return m;
};

/** Textura radial suave (círculo difuso) para partículas tipo bokeh. */
let _soft: THREE.Texture | null = null;
export const softDot = () => {
  if (_soft) return _soft;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, "rgba(255,255,255,1)");
  grd.addColorStop(0.45, "rgba(255,255,255,0.55)");
  grd.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  _soft = new THREE.CanvasTexture(c);
  _soft.colorSpace = THREE.SRGBColorSpace;
  return _soft;
};
