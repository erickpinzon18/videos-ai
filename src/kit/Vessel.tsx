import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { C } from "../engine/theme";
import { rng } from "../engine/timing";
import { rbcGeometry, lumpyGeometry } from "./geometry";
import { rimMaterial, softDot } from "./materials";

/** Ruido simple en GLSL (value noise + fbm) compartido por los shaders del kit. */
export const GLSL_NOISE = /* glsl */ `
float hash(vec3 p){ p = fract(p*0.3183099+.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){ vec3 i=floor(x); vec3 f=fract(x); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(hash(i+vec3(0,0,0)),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=0.5, s=0.0; for(int i=0;i<5;i++){ s+=a*noise(p); p*=2.03; a*=0.5; } return s; }
`;

/**
 * Corte longitudinal de una arteria (como la referencia): pared del fondo curva, y arriba/abajo el corte de la pared
 * con sus capas (endotelio rosa, media roja, adventicia oscura). El flujo va en +x. Radio de la luz = R.
 */
export const VesselWalls: React.FC<{ R?: number; length?: number; wall?: number; f: number; pulse?: number }> = ({
  R = 3,
  length = 60,
  wall = 2.2,
  f,
  pulse = 0.02,
}) => {
  const back = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        uniforms: { uT: { value: 0 }, uDeep: { value: new THREE.Color(C.bloodDeep) }, uWall: { value: new THREE.Color(C.wall) }, uLight: { value: new THREE.Color(C.wallLight) } },
        vertexShader: `varying vec3 vP; varying vec3 vN; void main(){ vP = position; vN = normalMatrix*normal; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: `${GLSL_NOISE}
          uniform float uT; uniform vec3 uDeep, uWall, uLight; varying vec3 vP; varying vec3 vN;
          void main(){
            float n = fbm(vec3(vP.x*0.35, vP.y*0.6, vP.z*0.6) + vec3(uT*0.01,0.,0.));
            float folds = smoothstep(0.35, 0.75, fbm(vec3(vP.x*0.18 + n, vP.y*1.4, vP.z*1.4)));
            vec3 col = mix(uDeep, uWall, 0.35 + 0.65*n);
            col = mix(col, uLight, folds*0.35);
            // más oscuro al fondo de la luz (profundidad)
            float depth = smoothstep(-3.5, 1.0, vP.z);
            col *= 0.45 + 0.75*depth;
            gl_FragColor = vec4(col, 1.0);
            #include <colorspace_fragment>
          }`,
      }),
    [],
  );
  const cut = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        uniforms: {
          uT: { value: 0 },
          uSign: { value: 1 },
          uEndo: { value: new THREE.Color(C.endothelium) },
          uMedia: { value: new THREE.Color(C.wall) },
          uAdv: { value: new THREE.Color("#3a0a10") },
        },
        vertexShader: `varying vec2 vUv; varying vec3 vP; void main(){ vUv = uv; vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: `${GLSL_NOISE}
          uniform float uT, uSign; uniform vec3 uEndo, uMedia, uAdv; varying vec2 vUv; varying vec3 vP;
          void main(){
            // d = distancia desde la luz hacia afuera (0 en el endotelio, 1 en el exterior)
            float d = uSign > 0.0 ? vUv.y : 1.0 - vUv.y;
            float wave = 0.03*sin(vP.x*0.9 + uT*0.03) + 0.02*fbm(vec3(vP.x*0.8, 0., uT*0.005));
            if (d < wave) discard;
            float dd = d - wave;
            float n = fbm(vec3(vP.x*0.6, vP.y*2.5, 0.));
            vec3 col = mix(uMedia*0.9, uMedia*1.25, n);
            col = mix(uEndo, col, smoothstep(0.02, 0.09, dd));
            col = mix(col, uAdv, smoothstep(0.55, 0.95, dd));
            // estrías de músculo liso
            col *= 0.9 + 0.12*sin(vP.x*3.0 + n*6.0);
            gl_FragColor = vec4(col, 1.0);
            #include <colorspace_fragment>
          }`,
      }),
    [],
  );
  const cutBottom = useMemo(() => {
    const m = cut.clone();
    m.uniforms.uSign.value = -1;
    return m;
  }, [cut]);

  back.uniforms.uT.value = f;
  cut.uniforms.uT.value = f;
  cutBottom.uniforms.uT.value = f;
  const s = 1 + pulse * Math.sin((f / 30) * Math.PI * 2 * 1.1); // latido ~66 lpm

  return (
    <group scale={[1, s, 1]}>
      {/* medio cilindro del fondo (z<0), eje a lo largo de x */}
      <mesh rotation={[0, 0, Math.PI / 2]} material={back}>
        <cylinderGeometry args={[R, R, length, 96, 1, true, Math.PI / 2, Math.PI]} />
      </mesh>
      {/* caras de corte arriba y abajo, en el plano z=0 */}
      <mesh position={[0, R + wall / 2, 0.01]} material={cut}>
        <planeGeometry args={[length, wall, 200, 1]} />
      </mesh>
      <mesh position={[0, -R - wall / 2, 0.01]} material={cutBottom}>
        <planeGeometry args={[length, wall, 200, 1]} />
      </mesh>
    </group>
  );
};

type FlowOpts = {
  f: number;
  count?: number;
  R?: number;
  length?: number;
  /** unidades por frame */
  speed?: number;
  seed?: number;
  size?: number;
  /** solo la mitad trasera de la luz (z<0.8) para no tapar la cámara */
  zRange?: [number, number];
  /** 0..1: frena el flujo (p. ej. cuando el coágulo tapa) */
  slow?: number;
};

const useFlow = (o: FlowOpts, geo: THREE.BufferGeometry, mat: THREE.Material) => {
  const { f, count = 120, R = 3, length = 40, speed = 0.12, seed = 1, size = 0.45, zRange = [-2.6, 1.0], slow = 0 } = o;
  const ref = useRef<THREE.InstancedMesh>(null);
  const data = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: count }, () => ({
      x: r() * length - length / 2,
      y: (r() * 2 - 1) * R * 0.8,
      z: zRange[0] + r() * (zRange[1] - zRange[0]),
      v: 0.6 + r() * 0.8,
      rx: r() * Math.PI,
      ry: r() * Math.PI,
      w: (r() * 2 - 1) * 0.04,
      s: size * (0.85 + r() * 0.3),
      ph: r() * 6.28,
    }));
  }, [count, R, length, seed, size, zRange[0], zRange[1]]);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o3 = new THREE.Object3D();
    const k = speed * (1 - slow);
    data.forEach((d, i) => {
      // centro más rápido que los bordes (flujo laminar)
      const lam = 1 - 0.6 * (d.y / R) ** 2;
      let x = d.x + f * k * d.v * lam;
      x = ((((x + length / 2) % length) + length) % length) - length / 2;
      o3.position.set(x, d.y + 0.15 * Math.sin(f * 0.03 + d.ph), d.z);
      o3.rotation.set(d.rx + f * d.w, d.ry + f * d.w * 0.7, 0);
      o3.scale.setScalar(d.s);
      o3.updateMatrix();
      m.setMatrixAt(i, o3.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[geo, mat, count]} frustumCulled={false} />;
};

/** Glóbulos rojos fluyendo por la luz del vaso. */
export const RedCellFlow: React.FC<FlowOpts> = (o) => {
  const mat = useMemo(() => rimMaterial({ color: C.rbc, rim: C.rbcRim, rimStrength: 0.3, roughness: 0.4, clearcoat: 0.5 }), []);
  return useFlow(o, rbcGeometry(), mat);
};

/** Plaquetas en reposo (discos dorados irregulares) fluyendo. */
export const PlateletFlow: React.FC<FlowOpts> = (o) => {
  const geo = useMemo(() => lumpyGeometry(11, 0.2, 4, [1, 0.45, 0.8]), []);
  const mat = useMemo(() => rimMaterial({ color: C.platelet, rim: C.plateletLight, rimStrength: 0.35, roughness: 0.5 }), []);
  return useFlow({ size: 0.22, count: 30, seed: 5, ...o }, geo, mat);
};

/** Partículas desenfocadas (bokeh) delante y detrás: dan profundidad aunque no haya DOF real. */
export const Bokeh: React.FC<{ f: number; count?: number; color?: string; area?: [number, number, number]; z?: [number, number]; size?: number; seed?: number; drift?: number; opacity?: number }> = ({
  f,
  count = 60,
  color = "#ffb3a8",
  area = [30, 14, 0],
  z = [1.5, 6],
  size = 0.9,
  seed = 3,
  drift = 0.02,
  opacity = 0.35,
}) => {
  const ref = useRef<THREE.Points>(null);
  const base = useMemo(() => {
    const r = rng(seed);
    const a = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      a[i * 3] = (r() - 0.5) * area[0];
      a[i * 3 + 1] = (r() - 0.5) * area[1];
      a[i * 3 + 2] = z[0] + r() * (z[1] - z[0]);
    }
    return a;
  }, [count, seed, area[0], area[1], z[0], z[1]]);
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(base.slice(), 3));
    return g;
  }, [base]);
  useLayoutEffect(() => {
    const p = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < count; i++) {
      let x = base[i * 3] + f * drift * (1 + (i % 5) * 0.2);
      x = ((((x + area[0] / 2) % area[0]) + area[0]) % area[0]) - area[0] / 2;
      p.setX(i, x);
      p.setY(i, base[i * 3 + 1] + 0.2 * Math.sin(f * 0.02 + i));
    }
    p.needsUpdate = true;
  });
  return (
    <points ref={ref} geometry={geo} frustumCulled={false}>
      <pointsMaterial map={softDot()} color={color} size={size} sizeAttenuation transparent opacity={opacity} depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
};

/** Luces estándar para escenas dentro del vaso. */
export const VesselLights: React.FC = () => (
  <>
    <ambientLight intensity={0.3} color="#ff9a8a" />
    <directionalLight position={[-4, 6, 8]} intensity={1.6} color="#fff0e6" />
    <directionalLight position={[6, -3, 4]} intensity={0.6} color="#ff5040" />
    <pointLight position={[0, 0, 4]} intensity={5} distance={14} color="#ffd2c4" />
  </>
);
