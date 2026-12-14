import React, { useMemo } from "react";
import * as THREE from "three";
import { clamp01, lerp, smootherstep } from "../../engine/timing";
import { rimMaterial } from "../materials";
import { M } from "../mats";

/**
 * Cara de juguete de vinil: ojos ovalados brillantes, cejas, boca de arco, mejillas y nariz.
 * Cada expresión es un conjunto de números → se mezclan suavemente (faceFrom + faceBlend).
 */
export type Expression =
  | "neutral"
  | "feliz"
  | "dolor"
  | "dolor_fuerte"
  | "nausea"
  | "mareo"
  | "cansancio"
  | "preocupacion"
  | "alivio"
  | "sorpresa"
  | "tos"
  | "estornudo"
  | "fiebre"
  | "frio"
  | "dormido"
  | "hablar"
  | "sonrisa";

type FaceP = {
  eye: number; // apertura 0..1
  squeeze: number; // ojos ">  <" (dolor fuerte) 0..1
  spiral: number; // ojos en espiral (mareo) 0..1
  browY: number; // altura de cejas
  browA: number; // ángulo: + = interior arriba (preocupación), − = interior abajo (dolor/enojo)
  smile: number; // −1 triste .. 1 sonrisa
  open: number; // boca abierta 0..1
  wide: number; // ancho de boca
  cheek: number; // rubor 0..1
  tint: [string, number]; // tinte de la cara [color, cantidad]
  puff: number; // cachetes inflados (náusea)
  teeth?: number; // dientes visibles con la boca abierta 0..1
};

const N: FaceP = { eye: 1, squeeze: 0, spiral: 0, browY: 0, browA: 0, smile: 0.25, open: 0, wide: 1, cheek: 0.25, tint: ["#ffffff", 0], puff: 0 };
export const EXPRESSIONS: Record<Expression, FaceP> = {
  neutral: N,
  feliz: { ...N, smile: 1, cheek: 0.6, browY: 0.01, eye: 0.85 },
  dolor: { ...N, eye: 0.45, browA: -0.45, browY: -0.008, smile: -0.7, wide: 0.8, cheek: 0.3 },
  dolor_fuerte: { ...N, eye: 0, squeeze: 1, browA: -0.6, browY: -0.012, smile: -0.4, open: 0.55, wide: 1.25, cheek: 0.5 },
  nausea: { ...N, eye: 0.55, browA: 0.35, smile: -0.5, wide: 0.65, puff: 1, tint: ["#8fd18a", 0.45], cheek: 0 },
  mareo: { ...N, spiral: 1, eye: 1, browA: 0.3, smile: -0.3, open: 0.15, wide: 0.7, tint: ["#c9e6a8", 0.2] },
  cansancio: { ...N, eye: 0.3, browA: 0.15, browY: -0.006, smile: -0.25, wide: 0.7, cheek: 0, tint: ["#a8b4c8", 0.2] },
  preocupacion: { ...N, eye: 1, browA: 0.55, browY: 0.008, smile: -0.45, wide: 0.75 },
  alivio: { ...N, eye: 0.15, browA: 0.2, smile: 0.7, cheek: 0.45 },
  sorpresa: { ...N, eye: 1.25, browY: 0.02, browA: 0.1, smile: 0, open: 0.8, wide: 0.6 },
  tos: { ...N, eye: 0.15, squeeze: 0.6, browA: -0.3, open: 0.75, wide: 0.75, smile: 0, cheek: 0.5 },
  estornudo: { ...N, eye: 0, squeeze: 1, browA: -0.2, browY: 0.01, open: 0.9, wide: 0.9, smile: 0, cheek: 0.6 },
  fiebre: { ...N, eye: 0.55, browA: 0.3, smile: -0.35, wide: 0.75, cheek: 1, tint: ["#ff6a5a", 0.45] },
  frio: { ...N, eye: 0.8, browA: 0.45, smile: -0.5, open: 0.15, wide: 1.1, cheek: 0, tint: ["#9cc4ff", 0.4] },
  dormido: { ...N, eye: 0, browA: 0.05, smile: 0.1, wide: 0.6, cheek: 0.3 },
  hablar: { ...N, smile: 0.35, open: 0.35, teeth: 0.6 },
  sonrisa: { ...N, smile: 1, open: 0.34, wide: 1.25, teeth: 1, eye: 0.82, cheek: 0.55, browY: 0.006 },
};

const mixFace = (a: FaceP, b: FaceP, k: number): FaceP => ({
  eye: lerp(a.eye, b.eye, k),
  squeeze: lerp(a.squeeze, b.squeeze, k),
  spiral: lerp(a.spiral, b.spiral, k),
  browY: lerp(a.browY, b.browY, k),
  browA: lerp(a.browA, b.browA, k),
  smile: lerp(a.smile, b.smile, k),
  open: lerp(a.open, b.open, k),
  wide: lerp(a.wide, b.wide, k),
  cheek: lerp(a.cheek, b.cheek, k),
  tint: k < 0.5 ? [a.tint[0], a.tint[1] * (1 - k * 2)] : [b.tint[0], b.tint[1] * (k * 2 - 1)],
  puff: lerp(a.puff, b.puff, k),
  teeth: lerp(a.teeth ?? 0, b.teeth ?? 0, k),
});

/** Parpadeo determinista: ~cada 3-4 s, 5 frames, desfasado por semilla. */
const blink = (f: number, seed: number) => {
  const period = 97 + (seed % 5) * 11;
  const t = (f + seed * 37) % period;
  return t < 5 ? Math.sin((t / 5) * Math.PI) : 0;
};

/**
 * Cara sobre la cabeza (esfera de radio R centrada en el origen, mirando a +z).
 * `talk` 0..1 mueve la boca (presentador). `color` de piel para el tinte.
 */
export const Face: React.FC<{ f: number; R: number; skin: string; face: Expression; from?: Expression; blend?: number; talk?: number; seed?: number; headMat: THREE.MeshPhysicalMaterial; brow?: number; browColor?: string; eyeColor?: string; mouthLift?: number }> = ({
  f,
  R,
  skin,
  face,
  from,
  blend = 1,
  talk = 0,
  seed = 1,
  headMat,
  brow = 1,
  browColor,
  eyeColor,
  mouthLift = 0,
}) => {
  const mats = useMemo(
    () => ({
      eye: rimMaterial({ color: "#16131c", rim: "#6a6a8a", rimStrength: 0.3, roughness: 0.15, clearcoat: 1 }),
      shine: M.glow("#ffffff"),
      brow: rimMaterial({ color: "#3a2a22", rim: "#7a5a4a", rimStrength: 0.2, roughness: 0.7 }),
      mouth: rimMaterial({ color: "#5a1d24", rim: "#a04050", rimStrength: 0.2, roughness: 0.6 }),
      inside: new THREE.MeshBasicMaterial({ color: "#2a0a10" }),
      lips: rimMaterial({ color: "#b8706a", rim: "#e8a8a0", rimStrength: 0.2, roughness: 0.6 }),
      teeth: rimMaterial({ color: "#fbf8f2", rim: "#ffffff", rimStrength: 0.2, roughness: 0.25, clearcoat: 0.8 }),
      cheek: new THREE.MeshBasicMaterial({ color: "#ff7a7a", transparent: true, opacity: 0.3, depthWrite: false }),
      spiral: rimMaterial({ color: "#2a2a3a", rim: "#9a9ab0", rimStrength: 0.3 }),
    }),
    [],
  );
  if (browColor) (mats.brow as THREE.MeshPhysicalMaterial).color.set(browColor);
  if (eyeColor) (mats.eye as THREE.MeshPhysicalMaterial).color.set(eyeColor);
  const p = from && blend < 1 ? mixFace(EXPRESSIONS[from], EXPRESSIONS[face], smootherstep(blend)) : EXPRESSIONS[face];

  // tinte de la cara (náusea verde, fiebre roja, frío azul): se aplica al material de la cabeza
  headMat.color.set(skin).lerp(new THREE.Color(p.tint[0]), p.tint[1]);
  (mats.cheek as THREE.MeshBasicMaterial).opacity = 0.12 + 0.45 * p.cheek;

  // punto sobre la esfera (x, y) → z de la superficie
  const on = (x: number, y: number, lift = 0.004): [number, number, number] => [x, y, Math.sqrt(Math.max(0, R * R - x * x - y * y)) + lift];
  const ex = R * 0.36;
  const ey = R * 0.08;
  const eyeOpen = clamp01(p.eye * (1 - blink(f, seed)) * (1 - p.squeeze) * (1 - p.spiral));
  const talkK = talk * (0.5 + 0.5 * Math.abs(Math.sin(f * 0.45) * Math.sin(f * 0.17 + 1)));
  const open = Math.max(p.open, talkK * 0.55);
  const smile = p.smile;
  const mouthY = -R * 0.42;
  const mw = R * 0.24 * p.wide;

  return (
    <group>
      {/* nariz y orejas */}
      <mesh material={headMat} position={on(0, -R * 0.12, -R * 0.06)} scale={[R * 0.13, R * 0.12, R * 0.14]}>
        <sphereGeometry args={[1, 16, 12]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={`ear${s}`} material={headMat} position={[s * R * 0.97, -R * 0.02, -R * 0.02]} scale={[R * 0.12, R * 0.22, R * 0.15]}>
          <sphereGeometry args={[1, 14, 10]} />
        </mesh>
      ))}
      {/* ojos */}
      {[-1, 1].map((s) => (
        <group key={`eye${s}`} position={on(s * ex, ey, -R * 0.02)}>
          {eyeOpen > 0.06 ? (
            <>
              <mesh material={mats.eye} scale={[R * 0.115, R * 0.15 * eyeOpen, R * 0.06]}>
                <sphereGeometry args={[1, 20, 16]} />
              </mesh>
              <mesh material={mats.shine} position={[R * 0.035 * -s * 0 + R * 0.035, R * 0.05 * eyeOpen, R * 0.055]} scale={R * 0.032}>
                <sphereGeometry args={[1, 10, 8]} />
              </mesh>
            </>
          ) : p.squeeze > 0.3 ? (
            // ">  <" de dolor fuerte
            <group scale={p.squeeze}>
              {[1, -1].map((u) => (
                <mesh key={u} material={mats.eye} position={[0, u * R * 0.035, R * 0.01]} rotation={[0, 0, s * u * 0.55]} scale={[R * 0.12, R * 0.028, R * 0.03]}>
                  <sphereGeometry args={[1, 12, 8]} />
                </mesh>
              ))}
            </group>
          ) : (
            // párpado cerrado: arco suave
            <mesh material={mats.eye} rotation={[0, 0, Math.PI]} position={[0, R * 0.02, R * 0.01]} scale={[1, 0.6, 1]}>
              <torusGeometry args={[R * 0.1, R * 0.018, 8, 20, Math.PI]} />
            </mesh>
          )}
          {p.spiral > 0.05 ? (
            <group rotation={[0, 0, f * 0.25 * s]} scale={p.spiral}>
              {[0.11, 0.07, 0.035].map((r, i) => (
                <mesh key={i} material={mats.spiral} position={[0, 0, R * 0.015]}>
                  <torusGeometry args={[R * r, R * 0.014, 6, 24, Math.PI * 1.6]} />
                </mesh>
              ))}
            </group>
          ) : null}
        </group>
      ))}
      {/* cejas */}
      {[-1, 1].map((s) => (
        <mesh
          key={`brow${s}`}
          material={mats.brow}
          position={on(s * ex, ey + R * 0.27 + p.browY, R * 0.0)}
          rotation={[0, 0, -s * p.browA]}
          scale={[R * 0.15 * (0.9 + 0.1 * brow), R * 0.028 * brow, R * 0.03 * brow]}
        >
          <sphereGeometry args={[1, 14, 8]} />
        </mesh>
      ))}
      {/* mejillas */}
      {[-1, 1].map((s) => (
        <mesh key={`ch${s}`} material={mats.cheek} position={on(s * R * 0.55, -R * 0.2, -R * 0.0)} scale={[R * (0.17 + 0.06 * p.puff), R * (0.11 + 0.04 * p.puff), R * 0.04]}>
          <sphereGeometry args={[1, 16, 10]} />
        </mesh>
      ))}
      {/* labios: zona clara alrededor de la boca cuando hay barba cerrada */}
      {mouthLift > 0 ? (
        <mesh material={mats.lips} position={on(0, mouthY - R * 0.02, mouthLift - R * 0.02)} scale={[mw * 0.95, R * 0.13 + R * 0.12 * open, R * 0.05]}>
          <sphereGeometry args={[1, 20, 14]} />
        </mesh>
      ) : null}
      {/* boca: arco (sonrisa/tristeza) o abierta */}
      {open > 0.08 ? (
        <group>
          <mesh material={mats.inside} position={on(0, mouthY - R * 0.03 * open, -R * 0.01 + mouthLift)} scale={[mw * (0.75 + 0.1 * open), R * 0.2 * open + R * 0.02, R * 0.05]}>
            <sphereGeometry args={[1, 20, 14]} />
          </mesh>
          {(p.teeth ?? 0) > 0.2 ? (
            // dientes de arriba: media luna blanca en la parte superior de la boca
            <mesh material={mats.teeth} position={on(0, mouthY + R * 0.035 * open, R * 0.004 + mouthLift)} scale={[mw * 0.68 * p.teeth!, R * 0.075 * open + R * 0.01, R * 0.03]}>
              <sphereGeometry args={[1, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
            </mesh>
          ) : null}
        </group>
      ) : (
        <group position={on(0, mouthY, -R * 0.005 + mouthLift)}>
          <mesh material={mats.mouth} rotation={[0, 0, smile >= 0 ? Math.PI : 0]} scale={[1, Math.max(0.08, Math.abs(smile)), 1]} position={[0, smile >= 0 ? mw * 0.35 * Math.abs(smile) : -mw * 0.35 * Math.abs(smile), 0]}>
            <torusGeometry args={[mw * 0.7, R * 0.022, 8, 24, Math.PI]} />
          </mesh>
        </group>
      )}
    </group>
  );
};
