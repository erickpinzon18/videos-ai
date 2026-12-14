import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { FONT, C } from "./theme";

/**
 * Gráficos 2D para poner encima de cualquier escena (campo `overlay` de la escena o en una composición).
 * Usan el frame ABSOLUTO del episodio (useCurrentFrame): `at` = t.w("palabra") - 2.
 * Posiciones x, y en % de la pantalla (1080x1920).
 */
const usePop = (at = 0, until?: number) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < at) return 0;
  const k = spring({ frame: frame - at, fps, config: { damping: 14, stiffness: 170 } });
  const out = until === undefined ? 1 : interpolate(frame, [until - 6, until], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return k * out;
};
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const Pos: React.FC<{ x: number; y: number; k: number; children: React.ReactNode; origin?: string; w?: number }> = ({ x, y, k, children, origin = "-50%,-50%", w }) =>
  k <= 0.001 ? null : (
    <div style={{ position: "absolute", left: `${x}%`, top: `${y}%`, width: w ? `${w}%` : undefined, transform: `translate(${origin}) scale(${0.6 + 0.4 * k})`, opacity: Math.min(1, k * 1.4), fontFamily: FONT }}>{children}</div>
  );
const card: React.CSSProperties = { background: "rgba(8,12,30,0.82)", border: "2px solid rgba(255,255,255,0.18)", borderRadius: 26, boxShadow: "0 10px 40px rgba(0,0,0,0.5)", color: "#fff" };

// ───────────────────────────── íconos SVG ─────────────────────────────
export type IconName = "heart" | "lung" | "drop" | "bolt" | "moon" | "sun" | "plate" | "pill" | "syringe" | "virus" | "bacteria" | "alert" | "phone" | "calendar" | "brain" | "stomach" | "check" | "cross" | "clock" | "fire" | "snow" | "water" | "walk" | "bed" | "food" | "no-smoking";
/** Ícono plano en círculo (para listas, contadores, comparaciones). */
export const Icon: React.FC<{ name: IconName; size?: number; color?: string; bg?: string; f?: number }> = ({ name, size = 120, color = "#ffffff", bg = "rgba(10,12,30,0.85)", f = 0 }) => {
  const s = { stroke: color, strokeWidth: 6, fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const fill = { fill: color };
  const pulse = 1 + 0.06 * Math.pow(Math.max(0, Math.sin(f * 0.22)), 4);
  const g: Record<IconName, React.ReactNode> = {
    heart: <path d="M50 78 C20 58 18 34 34 28 C44 24 50 32 50 36 C50 32 56 24 66 28 C82 34 80 58 50 78Z" {...fill} transform={`translate(50 50) scale(${pulse}) translate(-50 -50)`} />,
    lung: <g {...s}><path d="M50 22 V48 M50 48 C42 48 36 54 30 62 C24 72 26 80 34 80 C42 80 44 70 44 58" /><path d="M50 48 C58 48 64 54 70 62 C76 72 74 80 66 80 C58 80 56 70 56 58" /></g>,
    drop: <path d="M50 20 C62 38 72 50 72 62 C72 74 62 82 50 82 C38 82 28 74 28 62 C28 50 38 38 50 20Z" {...fill} />,
    bolt: <path d="M56 18 L30 56 H48 L42 84 L70 42 H52 Z" {...fill} />,
    moon: <path d="M62 22 C44 26 34 40 36 56 C38 72 52 82 68 78 C52 76 44 62 46 48 C48 36 54 28 62 22Z" {...fill} />,
    sun: <g><circle cx={50} cy={50} r={14} {...fill} />{Array.from({ length: 8 }, (_, i) => <line key={i} x1={50} y1={24} x2={50} y2={30} {...s} transform={`rotate(${i * 45} 50 50)`} />)}</g>,
    plate: <g {...s}><circle cx={50} cy={54} r={22} /><circle cx={50} cy={54} r={12} /><path d="M22 26 V44 M18 26 V36 M26 26 V36 M78 26 V82" /></g>,
    pill: <g transform="rotate(-40 50 50)"><rect x={24} y={38} width={52} height={24} rx={12} {...s} /><path d="M50 38 V62" {...s} /><rect x={24} y={38} width={26} height={24} rx={12} {...fill} /></g>,
    syringe: <g {...s} transform="rotate(-40 50 50)"><rect x={34} y={42} width={34} height={16} rx={3} /><path d="M68 50 H80 M80 44 V56 M34 50 H20 M44 42 V48 M52 42 V48 M60 42 V48" /></g>,
    virus: <g><circle cx={50} cy={50} r={16} {...fill} />{Array.from({ length: 8 }, (_, i) => <g key={i} transform={`rotate(${i * 45} 50 50)`}><line x1={50} y1={34} x2={50} y2={24} {...s} /><circle cx={50} cy={22} r={4} {...fill} /></g>)}</g>,
    bacteria: <g><rect x={26} y={38} width={48} height={24} rx={12} {...fill} /><path d="M26 50 C18 44 14 56 8 50" {...s} /></g>,
    alert: <g><path d="M50 18 L84 78 H16 Z" {...s} /><path d="M50 40 V58" {...s} /><circle cx={50} cy={68} r={3.5} {...fill} /></g>,
    phone: <g><rect x={34} y={18} width={32} height={64} rx={6} {...s} /><text x={50} y={56} textAnchor="middle" fontSize={16} fontWeight={900} fill={color} fontFamily={FONT}>911</text></g>,
    calendar: <g {...s}><rect x={22} y={26} width={56} height={52} rx={6} /><path d="M22 40 H78 M36 20 V32 M64 20 V32" /></g>,
    brain: <g {...s}><path d="M50 26 C40 20 26 26 28 38 C20 42 22 56 30 58 C30 70 44 74 50 66 C56 74 70 70 70 58 C78 56 80 42 72 38 C74 26 60 20 50 26Z" /><path d="M50 26 V66" /></g>,
    stomach: <path d="M44 20 V34 C44 44 30 44 30 58 C30 74 50 82 64 74 C78 66 74 48 62 48 C54 48 54 40 54 34 V20" {...s} />,
    check: <path d="M26 52 L42 68 L76 32" {...s} strokeWidth={9} />,
    cross: <path d="M30 30 L70 70 M70 30 L30 70" {...s} strokeWidth={9} />,
    clock: <g {...s}><circle cx={50} cy={50} r={28} /><path d={`M50 50 L50 32 M50 50 L${50 + 14 * Math.sin(f * 0.15)} ${50 - 14 * Math.cos(f * 0.15)}`} /></g>,
    fire: <path d="M50 18 C60 34 72 42 70 60 C68 76 58 82 50 82 C38 82 30 72 30 60 C30 50 38 44 40 34 C44 42 48 44 50 44 C54 36 52 26 50 18Z" {...fill} />,
    snow: <g {...s}>{[0, 60, 120].map((a) => <line key={a} x1={50} y1={22} x2={50} y2={78} transform={`rotate(${a} 50 50)`} />)}</g>,
    water: <g><path d="M30 30 H70 L64 80 H36 Z" {...s} /><path d="M33 50 H67 L64 80 H36 Z" {...fill} /></g>,
    walk: <g {...s}><circle cx={54} cy={22} r={6} {...fill} /><path d="M52 32 L46 54 L56 66 L54 82 M46 54 L36 80 M50 40 L64 48 M50 40 L38 46" /></g>,
    bed: <g {...s}><path d="M18 70 V40 M18 58 H82 V70 M82 58 V46 C82 42 78 40 74 40 H42 V58" /><circle cx={30} cy={50} r={6} {...fill} /></g>,
    food: <g {...s}><path d="M24 50 H76 C76 66 64 76 50 76 C36 76 24 66 24 50Z" /><path d="M40 40 C40 32 46 32 46 24 M54 40 C54 32 60 32 60 24" /></g>,
    "no-smoking": <g><rect x={22} y={46} width={50} height={10} rx={2} {...fill} /><circle cx={50} cy={50} r={32} {...s} stroke="#ff4a4a" /><line x1={28} y1={28} x2={72} y2={72} {...s} stroke="#ff4a4a" /></g>,
  };
  return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      <circle cx={50} cy={50} r={46} fill={bg} stroke={color} strokeOpacity={0.5} strokeWidth={3} />
      {g[name]}
    </svg>
  );
};

/** Ícono que aparece con resorte. */
export const IconPop: React.FC<{ name: IconName; at?: number; until?: number; x: number; y: number; size?: number; color?: string }> = ({ name, at = 0, until, x, y, size = 150, color }) => {
  const k = usePop(at, until);
  const f = useCurrentFrame();
  return <Pos x={x} y={y} k={k}><Icon name={name} size={size} color={color} f={f} /></Pos>;
};

// ───────────────────────────── ECG y signos vitales ─────────────────────────────
const ecgY = (u: number, type: string) => {
  if (type === "plano") return 0;
  if (type === "fibrilacion") return 0.25 * Math.sin(u * 37) * Math.sin(u * 13 + 1) + 0.12 * Math.sin(u * 91);
  const g = (c: number, w: number, a: number) => a * Math.exp(-((u - c) ** 2) / w);
  return g(0.18, 0.002, 0.12) + g(0.34, 0.0003, -0.15) + g(0.37, 0.0004, 1) + g(0.4, 0.0004, -0.25) + (type === "infarto" && u > 0.41 && u < 0.6 ? 0.32 : 0) + g(0.62, 0.004, type === "infarto" ? 0.45 : 0.25);
};
/** Trazo de ECG que avanza. type: normal | taqui | fibrilacion | infarto (ST elevado) | plano. */
export const ECGLine: React.FC<{ at?: number; until?: number; x?: number; y?: number; w?: number; h?: number; type?: "normal" | "taqui" | "fibrilacion" | "infarto" | "plano"; color?: string; label?: string; bpm?: number }> = ({ at = 0, until, x = 50, y = 30, w = 80, h = 14, type = "normal", color = "#3dff7a", label, bpm }) => {
  const f = useCurrentFrame();
  const k = usePop(at, until);
  const W = (1080 * w) / 100, H = (1920 * h) / 100;
  const period = type === "taqui" ? 0.18 : 0.33;
  const pts: string[] = [];
  const head = ((f - at) * 0.012) % 1;
  for (let i = 0; i <= 200; i++) {
    const t = i / 200;
    if (t > head && t < head + 0.06) continue; // hueco que "barre" como en un monitor
    const u = (((t + (f - at) * 0.004) / period) % 1 + 1) % 1;
    pts.push(`${i ? "L" : "M"}${(t * W).toFixed(1)} ${(H * 0.6 - ecgY(u, type) * H * 0.5).toFixed(1)}`);
  }
  return (
    <Pos x={x} y={y} k={k}>
      <div style={{ ...card, padding: "16px 22px", position: "relative" }}>
        {label ? <div style={{ fontSize: 34, fontWeight: 800, color, marginBottom: 6 }}>{label}{bpm ? <span style={{ float: "right" }}>{bpm} lpm</span> : null}</div> : null}
        <svg width={W} height={H} style={{ display: "block" }}>
          {Array.from({ length: 9 }, (_, i) => <line key={i} x1={0} y1={(i * H) / 8} x2={W} y2={(i * H) / 8} stroke="rgba(61,255,122,0.08)" />)}
          <path d={pts.join(" ")} stroke={color} strokeWidth={5} fill="none" style={{ filter: `drop-shadow(0 0 8px ${color})` }} />
        </svg>
      </div>
    </Pos>
  );
};

/** Panel de signos vitales: FC, SpO2, PA, temperatura (los números se pueden animar desde el episodio). */
export const VitalsHud: React.FC<{ at?: number; until?: number; x?: number; y?: number; hr?: number; spo2?: number; bp?: string; temp?: number; alarm?: boolean }> = ({ at = 0, until, x = 50, y = 22, hr = 78, spo2 = 98, bp = "120/80", temp = 36.6, alarm = false }) => {
  const f = useCurrentFrame();
  const k = usePop(at, until);
  const blink = alarm && Math.floor(f / 10) % 2 === 0;
  const cell = (label: string, value: string, color: string, warn: boolean) => (
    <div style={{ textAlign: "center", padding: "6px 14px" }}>
      <div style={{ fontSize: 28, fontWeight: 700, opacity: 0.75 }}>{label}</div>
      <div style={{ fontSize: 62, fontWeight: 900, color: warn ? "#ff5a5a" : color, lineHeight: 1 }}>{value}</div>
    </div>
  );
  return (
    <Pos x={x} y={y} k={k}>
      <div style={{ ...card, display: "flex", gap: 6, padding: "14px 18px", borderColor: blink ? "#ff4a4a" : "rgba(255,255,255,0.18)" }}>
        {cell("FC", `${Math.round(hr)}`, "#3dff7a", hr > 100 || hr < 50)}
        {cell("SpO₂", `${Math.round(spo2)}%`, "#5ad8ff", spo2 < 92)}
        {cell("PA", bp, "#ffd84a", parseInt(bp) >= 140)}
        {cell("T°", temp.toFixed(1), "#ff9a5a", temp >= 38)}
      </div>
    </Pos>
  );
};

// ───────────────────────────── datos ─────────────────────────────
/** Gráfica de barras que crecen una por una. */
export const BarChart: React.FC<{ at?: number; until?: number; x?: number; y?: number; w?: number; h?: number; bars: { label: string; value: number; color?: string }[]; max?: number; unit?: string; title?: string; stagger?: number }> = ({ at = 0, until, x = 50, y = 35, w = 80, h = 22, bars, max, unit = "", title, stagger = 8 }) => {
  const f = useCurrentFrame();
  const k = usePop(at, until);
  const m = max ?? Math.max(...bars.map((b) => b.value));
  const H = (1920 * h) / 100;
  return (
    <Pos x={x} y={y} k={k} w={w}>
      <div style={{ ...card, padding: "22px 26px" }}>
        {title ? <div style={{ fontSize: 40, fontWeight: 800, marginBottom: 14 }}>{title}</div> : null}
        <div style={{ display: "flex", alignItems: "flex-end", gap: 18, height: H }}>
          {bars.map((b, i) => {
            const g = clamp((f - at - i * stagger) / 22);
            const e = 1 - Math.pow(1 - g, 3);
            return (
              <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", height: "100%" }}>
                <div style={{ fontSize: 38, fontWeight: 900, marginBottom: 6, opacity: g }}>{Math.round(b.value * e)}{unit}</div>
                <div style={{ width: "100%", height: `${(b.value / m) * 78 * e}%`, background: b.color ?? C.gold, borderRadius: "12px 12px 4px 4px", boxShadow: `0 0 24px ${b.color ?? C.gold}66` }} />
                <div style={{ fontSize: 28, fontWeight: 700, marginTop: 8, textAlign: "center", opacity: 0.85 }}>{b.label}</div>
              </div>
            );
          })}
        </div>
      </div>
    </Pos>
  );
};

/** CountUp: número que cuenta de `from` a `to` (p. ej. "1 de cada 3", "80%"). */
export const CountUp: React.FC<{ at?: number; until?: number; dur?: number; from?: number; to: number; x?: number; y?: number; unit?: string; prefix?: string; label?: string; decimals?: number; color?: string; size?: number }> = ({ at = 0, until, dur = 30, from = 0, to, x = 50, y = 30, unit = "", prefix = "", label, decimals = 0, color = "#ffffff", size = 150 }) => {
  const f = useCurrentFrame();
  const k = usePop(at, until);
  const g = clamp((f - at) / dur);
  const v = from + (to - from) * (1 - Math.pow(1 - g, 3));
  return (
    <Pos x={x} y={y} k={k}>
      <div style={{ ...card, padding: "18px 40px", textAlign: "center" }}>
        <div style={{ fontSize: size, fontWeight: 900, lineHeight: 1, color }}>{prefix}{v.toFixed(decimals)}<span style={{ fontSize: size * 0.45, opacity: 0.85 }}>{unit}</span></div>
        {label ? <div style={{ fontSize: 40, fontWeight: 700, marginTop: 6, opacity: 0.85 }}>{label}</div> : null}
      </div>
    </Pos>
  );
};

/** Línea de tiempo: pasos que se encienden en orden (horas, días, etapas). */
export const Timeline: React.FC<{ x?: number; y?: number; w?: number; steps: { label: string; at: number; color?: string }[]; until?: number }> = ({ x = 50, y = 80, w = 86, steps, until }) => {
  const f = useCurrentFrame();
  const k = usePop(steps[0]?.at ?? 0, until);
  const lastOn = steps.reduce((acc, s, i) => (f >= s.at ? i : acc), -1);
  const fill = steps.length > 1 ? clamp((lastOn + clamp((f - (steps[lastOn]?.at ?? 0)) / 12) * (lastOn < steps.length - 1 ? 0 : 0)) / (steps.length - 1)) : 1;
  return (
    <Pos x={x} y={y} k={k} w={w}>
      <div style={{ ...card, padding: "28px 34px 20px" }}>
        <div style={{ position: "relative", height: 16, background: "rgba(255,255,255,0.15)", borderRadius: 8, margin: "0 20px" }}>
          <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${fill * 100}%`, background: C.gold, borderRadius: 8 }} />
          {steps.map((s, i) => {
            const on = f >= s.at;
            return <div key={i} style={{ position: "absolute", left: `${(i / Math.max(1, steps.length - 1)) * 100}%`, top: 8, width: on ? 42 : 30, height: on ? 42 : 30, transform: "translate(-50%,-50%)", borderRadius: "50%", background: on ? s.color ?? C.gold : "#3a3f5a", boxShadow: on ? `0 0 20px ${s.color ?? C.gold}` : undefined }} />;
          })}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 30 }}>
          {steps.map((s, i) => <div key={i} style={{ fontSize: 32, fontWeight: 800, opacity: f >= s.at ? 1 : 0.4, width: `${100 / steps.length}%`, textAlign: "center" }}>{s.label}</div>)}
        </div>
      </div>
    </Pos>
  );
};

/** Pantalla dividida con títulos (pon dos escenas 3D debajo, una en cada mitad). */
export const Comparison: React.FC<{ at?: number; until?: number; left: { title: string; color?: string; icon?: IconName }; right: { title: string; color?: string; icon?: IconName }; y?: number; vertical?: boolean }> = ({ at = 0, until, left, right, y = 20 }) => {
  const k = usePop(at, until);
  const f = useCurrentFrame();
  if (k <= 0.001) return null;
  const side = (s: typeof left, xx: number) => (
    <div style={{ position: "absolute", left: `${xx}%`, top: `${y}%`, transform: `translate(-50%,-50%) scale(${0.6 + 0.4 * k})`, opacity: k, textAlign: "center", fontFamily: FONT }}>
      {s.icon ? <Icon name={s.icon} size={110} color={s.color ?? "#fff"} f={f} /> : null}
      <div style={{ ...card, padding: "10px 26px", fontSize: 48, fontWeight: 900, color: s.color ?? "#fff", marginTop: 8 }}>{s.title}</div>
    </div>
  );
  return (
    <>
      <div style={{ position: "absolute", left: "50%", top: "12%", bottom: "8%", width: 6, transform: "translateX(-50%)", background: "rgba(255,255,255,0.8)", borderRadius: 3, opacity: k, boxShadow: "0 0 20px rgba(255,255,255,0.6)" }} />
      {side(left, 25)}
      {side(right, 75)}
    </>
  );
};

/** Mito vs realidad: primero el mito tachado, en `flipAt` aparece la realidad. */
export const MythFact: React.FC<{ at?: number; flipAt: number; until?: number; myth: string; fact: string; x?: number; y?: number; w?: number }> = ({ at = 0, flipAt, until, myth, fact, x = 50, y = 30, w = 86 }) => {
  const f = useCurrentFrame();
  const k = usePop(at, until);
  const flip = clamp((f - flipAt) / 12);
  const strike = clamp((f - flipAt + 14) / 10);
  return (
    <Pos x={x} y={y} k={k} w={w}>
      <div style={{ ...card, padding: "24px 30px", borderColor: "rgba(255,90,90,0.7)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <Icon name="cross" size={80} color="#ff5a5a" />
          <div style={{ position: "relative", fontSize: 44, fontWeight: 800, opacity: 1 - 0.45 * flip }}>
            <span style={{ fontSize: 30, color: "#ff8a8a", display: "block" }}>MITO</span>
            {myth}
            <div style={{ position: "absolute", left: 0, top: "62%", height: 6, width: `${strike * 100}%`, background: "#ff5a5a", borderRadius: 3 }} />
          </div>
        </div>
      </div>
      {flip > 0 ? (
        <div style={{ ...card, padding: "24px 30px", marginTop: 18, borderColor: "rgba(61,255,122,0.8)", transform: `scale(${0.8 + 0.2 * flip})`, opacity: flip }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <Icon name="check" size={80} color="#3dff7a" />
            <div style={{ fontSize: 44, fontWeight: 800 }}>
              <span style={{ fontSize: 30, color: "#8affb0", display: "block" }}>REALIDAD</span>
              {fact}
            </div>
          </div>
        </div>
      ) : null}
    </Pos>
  );
};

/** Lista que se va marcando (síntomas, pasos, señales de alarma). */
export const Checklist: React.FC<{ x?: number; y?: number; w?: number; title?: string; items: { text: string; at: number; ok?: boolean; icon?: IconName }[]; until?: number }> = ({ x = 50, y = 30, w = 84, title, items, until }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const k = usePop(items[0]?.at ?? 0, until);
  return (
    <Pos x={x} y={y} k={k} w={w} origin="-50%,0%">
      <div style={{ ...card, padding: "22px 28px" }}>
        {title ? <div style={{ fontSize: 44, fontWeight: 900, marginBottom: 14, color: C.gold }}>{title}</div> : null}
        {items.map((it, i) => {
          const s = f < it.at ? 0 : spring({ frame: f - it.at, fps, config: { damping: 14, stiffness: 180 } });
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 18, margin: "10px 0", opacity: 0.3 + 0.7 * s, transform: `translateX(${(1 - s) * 30}px)` }}>
              <Icon name={it.icon ?? (it.ok === false ? "cross" : "check")} size={70} color={it.ok === false ? "#ff5a5a" : "#3dff7a"} f={f} />
              <div style={{ fontSize: 44, fontWeight: 800 }}>{it.text}</div>
            </div>
          );
        })}
      </div>
    </Pos>
  );
};

/** Escala de dolor 0-10 con caritas; `value` se anima con el valor que le pases. */
export const PainScale: React.FC<{ at?: number; until?: number; value: number; x?: number; y?: number; w?: number }> = ({ at = 0, until, value, x = 50, y = 25, w = 88 }) => {
  const k = usePop(at, until);
  const faces = [0, 1, 2, 3, 4, 5];
  const col = (v: number) => `hsl(${120 - v * 12},85%,52%)`;
  return (
    <Pos x={x} y={y} k={k} w={w}>
      <div style={{ ...card, padding: "20px 26px" }}>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          {faces.map((_, i) => {
            const on = Math.abs(i * 2 - value) < 1.2;
            const v = i * 2;
            const mouth = 1 - i / 2.5; // sonrisa → mueca
            return (
              <svg key={i} width={76} height={76} viewBox="0 0 100 100" style={{ opacity: on ? 1 : 0.35, transform: `scale(${on ? 1.25 : 1})` }}>
                <circle cx={50} cy={50} r={44} fill={col(v)} />
                {i >= 4 ? <path d="M28 38 L42 44 M72 38 L58 44" stroke="#2a1a10" strokeWidth={7} strokeLinecap="round" /> : <g fill="#2a1a10"><circle cx={35} cy={42} r={6} /><circle cx={65} cy={42} r={6} /></g>}
                <path d={`M30 ${68 - 8 * mouth} Q50 ${68 + 14 * mouth} 70 ${68 - 8 * mouth}`} stroke="#2a1a10" strokeWidth={7} fill="none" strokeLinecap="round" />
              </svg>
            );
          })}
        </div>
        <div style={{ position: "relative", height: 26, borderRadius: 13, margin: "14px 0 8px", background: "linear-gradient(90deg,#3dd16a,#f2d03a,#ff8a2a,#e8322b)" }}>
          <div style={{ position: "absolute", left: `${(value / 10) * 100}%`, top: -12, width: 50, height: 50, borderRadius: "50%", transform: "translateX(-50%)", background: "#fff", border: `6px solid ${col(value)}`, boxShadow: "0 4px 16px rgba(0,0,0,0.5)" }} />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 30, fontWeight: 800, opacity: 0.85 }}>{Array.from({ length: 11 }, (_, i) => <span key={i}>{i}</span>)}</div>
      </div>
    </Pos>
  );
};

/** Silueta 2D del cuerpo con puntos (dónde duele, dónde está un órgano). pts x,y en 0..1 de la silueta (x=0.5 centro, persona de frente: su derecha a la izquierda). */
export const BodyMap2D: React.FC<{ at?: number; until?: number; x?: number; y?: number; h?: number; pts: { x: number; y: number; at?: number; color?: string; label?: string }[] }> = ({ at = 0, until, x = 50, y = 50, h = 52, pts }) => {
  const f = useCurrentFrame();
  const k = usePop(at, until);
  const H = (1920 * h) / 100, W = H * 0.45;
  return (
    <Pos x={x} y={y} k={k}>
      <div style={{ position: "relative", width: W, height: H }}>
        <svg width={W} height={H} viewBox="0 0 45 100" style={{ position: "absolute" }}>
          <path d="M22.5 2 C27 2 29 6 29 9.5 C29 13 27 16 22.5 16 C18 16 16 13 16 9.5 C16 6 18 2 22.5 2Z M14 19 H31 C36 19 38 22 39 27 L42 48 C42.5 51 39 52 38.5 49 L35 31 L34 50 L33 97 C33 99 28 99 28 97 L25 60 H20 L17 97 C17 99 12 99 12 97 L11 50 L10 31 L6.5 49 C6 52 2.5 51 3 48 L6 27 C7 22 9 19 14 19Z" fill="rgba(160,190,255,0.22)" stroke="rgba(200,220,255,0.9)" strokeWidth={0.6} />
        </svg>
        {pts.map((p, i) => {
          const on = f >= (p.at ?? at);
          const pulse = 1 + 0.25 * Math.sin((f - (p.at ?? 0)) * 0.25);
          return on ? (
            <div key={i}>
              <div style={{ position: "absolute", left: p.x * W, top: p.y * H, width: 34 * pulse, height: 34 * pulse, transform: "translate(-50%,-50%)", borderRadius: "50%", background: p.color ?? "#ff3a2a", boxShadow: `0 0 30px 10px ${p.color ?? "#ff3a2a"}99` }} />
              {p.label ? <div style={{ position: "absolute", left: p.x * W + 30, top: p.y * H, transform: "translateY(-50%)", ...card, padding: "4px 14px", fontSize: 30, fontWeight: 800, whiteSpace: "nowrap" }}>{p.label}</div> : null}
            </div>
          ) : null;
        })}
      </div>
    </Pos>
  );
};

/** Flecha animada que se dibuja de `from` a `to` (en % de pantalla), para señalar algo del 3D. */
export const ArrowPointer: React.FC<{ at?: number; until?: number; from: [number, number]; to: [number, number]; color?: string; label?: string }> = ({ at = 0, until, from, to, color = C.gold, label }) => {
  const f = useCurrentFrame();
  const k = usePop(at, until);
  if (k <= 0.001) return null;
  const g = clamp((f - at) / 14);
  const x1 = (from[0] / 100) * 1080, y1 = (from[1] / 100) * 1920, x2 = (to[0] / 100) * 1080, y2 = (to[1] / 100) * 1920;
  const xe = x1 + (x2 - x1) * g, ye = y1 + (y2 - y1) * g;
  const a = Math.atan2(y2 - y1, x2 - x1);
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: k }}>
      <line x1={x1} y1={y1} x2={xe} y2={ye} stroke={color} strokeWidth={10} strokeLinecap="round" style={{ filter: `drop-shadow(0 0 10px ${color})` }} />
      {g > 0.9 ? <path d={`M${x2} ${y2} L${x2 - 36 * Math.cos(a - 0.45)} ${y2 - 36 * Math.sin(a - 0.45)} L${x2 - 36 * Math.cos(a + 0.45)} ${y2 - 36 * Math.sin(a + 0.45)} Z`} fill={color} /> : null}
      {label ? <text x={x1} y={y1 - 20} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={46} fill="#fff" stroke="rgba(0,0,0,0.6)" strokeWidth={8} paintOrder="stroke">{label}</text> : null}
    </svg>
  );
};

/** Círculo que pulsa para resaltar un punto de la pantalla. */
export const Highlight: React.FC<{ at?: number; until?: number; x: number; y: number; r?: number; color?: string }> = ({ at = 0, until, x, y, r = 9, color = C.gold }) => {
  const f = useCurrentFrame();
  const k = usePop(at, until);
  if (k <= 0.001) return null;
  const R = (r / 100) * 1080;
  const p = 1 + 0.08 * Math.sin((f - at) * 0.2);
  return <div style={{ position: "absolute", left: `${x}%`, top: `${y}%`, width: R * 2 * p, height: R * 2 * p, transform: "translate(-50%,-50%)", borderRadius: "50%", border: `8px solid ${color}`, boxShadow: `0 0 30px ${color}, inset 0 0 30px ${color}66`, opacity: k }} />;
};

/** Cita breve de la fuente (credibilidad), abajo de la pantalla. */
export const Source: React.FC<{ at?: number; until?: number; text: string; y?: number }> = ({ at = 0, until, text, y = 93 }) => {
  const k = usePop(at, until);
  if (k <= 0.001) return null;
  return <div style={{ position: "absolute", left: "50%", top: `${y}%`, transform: "translate(-50%,-50%)", opacity: 0.85 * k, fontFamily: FONT, fontSize: 28, fontWeight: 600, color: "rgba(255,255,255,0.85)", background: "rgba(0,0,0,0.45)", padding: "6px 16px", borderRadius: 10, whiteSpace: "nowrap" }}>{text}</div>;
};

/** Texto grande de titular (para ganchos o cierres): líneas con * en dorado. */
export const Headline: React.FC<{ at?: number; until?: number; lines: string[]; y?: number; size?: number }> = ({ at = 0, until, lines, y = 30, size = 96 }) => {
  const k = usePop(at, until);
  return (
    <Pos x={50} y={y} k={k} w={90}>
      <div style={{ textAlign: "center", fontWeight: 900, textTransform: "uppercase", lineHeight: 1.04 }}>
        {lines.map((l, i) => <div key={i} style={{ fontSize: l.startsWith("*") ? size * 1.25 : size, color: l.startsWith("*") ? C.gold : "#fff", textShadow: "0 6px 30px rgba(0,0,0,0.85)" }}>{l.replace(/^\*/, "")}</div>)}
      </div>
    </Pos>
  );
};
