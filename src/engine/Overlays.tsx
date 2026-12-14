import React from "react";
import { useCurrentFrame, useVideoConfig, spring, interpolate } from "remotion";
import { FONT, C } from "./theme";
import type { CalloutSpec, LabelSpec } from "./types";

const TONES = {
  gold: { bg: "rgba(40,22,6,0.78)", border: "rgba(243,195,77,0.85)", color: C.gold },
  light: { bg: "rgba(10,12,30,0.72)", border: "rgba(255,255,255,0.55)", color: "#ffffff" },
  red: { bg: "rgba(45,4,8,0.78)", border: "rgba(255,107,94,0.85)", color: "#ffd0cc" },
  blue: { bg: "rgba(8,14,50,0.78)", border: "rgba(120,150,255,0.85)", color: "#dfe6ff" },
};

/** Entrada con resorte y salida rápida; devuelve 0..1 */
const usePop = (at: number, until: number | undefined) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const inn = spring({ frame: frame - at, fps, config: { damping: 14, stiffness: 180 } });
  const out = until === undefined ? 1 : interpolate(frame, [until - 6, until], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return frame < at ? 0 : inn * out;
};

/** Etiqueta tipo píldora anclada a un punto de la pantalla (x, y en %), como "Tromboxano A2". */
export const Label: React.FC<LabelSpec> = ({ text, at, until, x, y, tone = "gold" }) => {
  const k = usePop(at, until);
  if (k <= 0.001) return null;
  const st = TONES[tone];
  return (
    <div
      style={{
        position: "absolute",
        left: `${x}%`,
        top: `${y}%`,
        transform: `translate(-50%,-50%) scale(${0.6 + 0.4 * k})`,
        opacity: Math.min(1, k * 1.4),
        padding: "10px 26px",
        borderRadius: 16,
        background: st.bg,
        border: `2.5px solid ${st.border}`,
        color: st.color,
        fontFamily: FONT,
        fontWeight: 700,
        fontSize: 44,
        whiteSpace: "nowrap",
        boxShadow: "0 8px 30px rgba(0,0,0,0.45)",
        backdropFilter: "blur(6px)",
      }}
    >
      {text}
    </div>
  );
};

const Clock: React.FC<{ f: number }> = ({ f }) => {
  const a = f * 9; // grados por frame del minutero
  return (
    <svg width={150} height={150} viewBox="0 0 100 100">
      <circle cx={50} cy={50} r={44} fill="#f4f6fb" stroke="#9aa3b8" strokeWidth={5} />
      {Array.from({ length: 12 }, (_, i) => (
        <line key={i} x1={50} y1={10} x2={50} y2={i % 3 ? 15 : 19} stroke="#39405a" strokeWidth={i % 3 ? 2 : 3.5} transform={`rotate(${i * 30} 50 50)`} />
      ))}
      <line x1={50} y1={50} x2={50} y2={28} stroke="#1c2133" strokeWidth={5} strokeLinecap="round" transform={`rotate(${a / 12} 50 50)`} />
      <line x1={50} y1={50} x2={50} y2={16} stroke="#d92b2b" strokeWidth={3} strokeLinecap="round" transform={`rotate(${a} 50 50)`} />
      <circle cx={50} cy={50} r={4} fill="#1c2133" />
    </svg>
  );
};

/** Termómetro cuyo mercurio sube hasta rojo. */
const Thermometer: React.FC<{ f: number }> = ({ f }) => {
  const k = Math.min(1, f / 24);
  const top = 70 - 46 * k * (1 - Math.pow(1 - k, 3)) - 2 * Math.sin(f * 0.15);
  return (
    <svg width={150} height={150} viewBox="0 0 100 100">
      <circle cx={50} cy={50} r={44} fill="rgba(10,10,20,0.8)" stroke="#ff5a4a" strokeWidth={5} />
      <rect x={43} y={16} width={14} height={58} rx={7} fill="#f4f6fb" />
      <circle cx={50} cy={76} r={11} fill="#f4f6fb" />
      <rect x={46.5} y={top} width={7} height={76 - top} rx={3.5} fill="#e8322b" />
      <circle cx={50} cy={76} r={7.5} fill="#e8322b" />
      {[30, 40, 50, 60].map((y) => (
        <line key={y} x1={58} y1={y} x2={63} y2={y} stroke="#f4f6fb" strokeWidth={2} />
      ))}
    </svg>
  );
};

/** Cruz de urgencias que late. */
const Hospital: React.FC<{ f: number }> = ({ f }) => {
  const s = 1 + 0.06 * Math.pow(Math.max(0, Math.sin(f * 0.2)), 4);
  return (
    <svg width={150} height={150} viewBox="0 0 100 100">
      <circle cx={50} cy={50} r={44} fill="#f4f6fb" stroke="#e8322b" strokeWidth={5} />
      <path d="M41 24 H59 V41 H76 V59 H59 V76 H41 V59 H24 V41 H41 Z" fill="#e8322b" transform={`translate(50 50) scale(${s}) translate(-50 -50)`} />
    </svg>
  );
};

const Icon: React.FC<{ icon: NonNullable<CalloutSpec["icon"]>; f: number }> = ({ icon, f }) => {
  if (icon === "clock") return <Clock f={f} />;
  if (icon === "thermometer") return <Thermometer f={f} />;
  if (icon === "hospital") return <Hospital f={f} />;
  const color = icon === "check" ? "#2ecc71" : icon === "cross" ? "#e74c3c" : "#f1c40f";
  const path =
    icon === "check" ? "M25 52 L43 70 L76 32" : icon === "cross" ? "M30 30 L70 70 M70 30 L30 70" : "M50 22 L50 58 M50 72 L50 76";
  return (
    <svg width={150} height={150} viewBox="0 0 100 100">
      <circle cx={50} cy={50} r={44} fill="rgba(10,10,20,0.8)" stroke={color} strokeWidth={5} />
      <path d={path} stroke={color} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
};

/** Cifra grande ("162-325 mg") y/o ícono animado (reloj, check, cruz, alerta, termómetro, hospital). */
export const Callout: React.FC<CalloutSpec> = ({ at, until, x, y, value, unit, icon }) => {
  const frame = useCurrentFrame();
  const k = usePop(at, until);
  if (k <= 0.001) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: `${x}%`,
        top: `${y}%`,
        transform: `translate(-50%,-50%) scale(${0.5 + 0.5 * k})`,
        opacity: Math.min(1, k * 1.4),
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 16,
      }}
    >
      {icon ? <Icon icon={icon} f={frame - at} /> : null}
      {value ? (
        <div
          style={{
            padding: "12px 30px",
            borderRadius: 22,
            background: "rgba(12,12,20,0.82)",
            border: "2px solid rgba(255,255,255,0.25)",
            color: "#fff",
            fontFamily: FONT,
            fontWeight: 900,
            fontSize: 92,
            lineHeight: 1,
            whiteSpace: "nowrap",
            boxShadow: "0 10px 40px rgba(0,0,0,0.5)",
          }}
        >
          {value}
          {unit ? <span style={{ fontSize: 44, fontWeight: 700, marginLeft: 10, opacity: 0.85 }}>{unit}</span> : null}
        </div>
      ) : null}
    </div>
  );
};
