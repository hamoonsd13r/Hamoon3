// v04 «یک بطری آب» · the effects that make the painted stills live: 2.5D parallax (subject layer over the painted-out
// plate), heat haze, sun pulse, drifting dust, sweat drops, the draining bottle meter, stars, camera flash,
// headlights, the distance chip. All positions are in plate px (1080×1920) unless noted.
import React from "react";
import { Img, staticFile } from "remotion";
import { F } from "../styles/painted-story/lib/fonts";
import { clamp, ease, fade, hash, mix, noise1, ramp } from "../styles/painted-story/lib/time";

export const PW = 1080, PH = 1920;
const nn = (n: number) => String(n).padStart(2, "0");
export const IMG = (n: number) => staticFile(`v04/img/${nn(n)}.jpg`);
export const BG = (n: number) => staticFile(`v04/layers/${nn(n)}-bg.jpg`);
export const FG = (n: number) => staticFile(`v04/layers/${nn(n)}-fg.webp`);

/** placeholder while an image is still missing: a warm desert gradient with its number (so timing can be checked) */
export const Missing: React.FC<{ n: number; night?: boolean }> = ({ n, night }) => (
  <div style={{ position: "absolute", left: 0, top: 0, width: PW, height: PH, background: night ? "linear-gradient(#0b1230, #1d2540 60%, #3a3a52)" : "linear-gradient(#f6e7c8, #e9b678 55%, #c9773e)", display: "flex", alignItems: "center", justifyContent: "center" }}>
    <div style={{ fontFamily: F.num, fontSize: 220, color: "rgba(0,0,0,0.25)" }}>{nn(n)}</div>
  </div>
);

/** the subject layer, moving faster than the plate: extra scale around its anchor (ox, oy in 0..1) + a slide.
 *  Put it as a child of World (plate px). depth 0..1 = how far in front it reads. */
export const Fore: React.FC<{ n: number; t: number; t0: number; t1: number; depth?: number; ox?: number; oy?: number; dx?: number; dy?: number; breathe?: number }> = ({ n, t, t0, t1, depth = 1, ox = 0.5, oy = 0.9, dx = 0, dy = 0, breathe = 1 }) => {
  const u = ease.inOut(ramp(t, t0, t1));
  const s = 1 + 0.045 * depth * u + 0.004 * breathe * Math.sin(t * 2.1);
  const x = (dx * depth * u) + noise1(t * 0.4, 41) * 3 * depth;
  const y = (dy * depth * u) - 2.5 * breathe * Math.max(0, Math.sin(t * 2.1));
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: PW, height: PH, transform: `translate(${x}px, ${y}px) scale(${s})`, transformOrigin: `${ox * PW}px ${oy * PH}px` }}>
      <Img src={FG(n)} style={{ position: "absolute", left: 0, top: 0, width: PW, height: PH, maxWidth: "none", filter: "drop-shadow(0 18px 22px rgba(0,0,0,0.22))" }} />
    </div>
  );
};

/** heat haze: an animated turbulence displacement on whatever is inside (the ground band of a plate) */
export const Haze: React.FC<{ t: number; id: string; amt?: number; children: React.ReactNode; y0?: number; y1?: number }> = ({ t, id, amt = 9, children, y0 = 0.45, y1 = 1 }) => {
  const seed = Math.floor(t * 12) % 50;
  const bf = 0.008 + 0.002 * Math.sin(t * 1.3);
  return (
    <>
      <svg width={0} height={0} style={{ position: "absolute" }}>
        <filter id={id} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency={`${bf * 0.6} ${bf * 3}`} numOctaves={2} seed={seed} />
          <feDisplacementMap in="SourceGraphic" scale={amt} xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <div style={{ position: "absolute", left: 0, top: 0, width: PW, height: PH, filter: `url(#${id})`, WebkitMaskImage: `linear-gradient(to bottom, transparent ${y0 * 100 - 8}%, #000 ${y0 * 100}%, #000 ${y1 * 100}%)`, maskImage: `linear-gradient(to bottom, transparent ${y0 * 100 - 8}%, #000 ${y0 * 100}%, #000 ${y1 * 100}%)` }}>
        {children}
      </div>
    </>
  );
};

/** a hot sun that breathes (plate px) */
export const Sun: React.FC<{ t: number; x: number; y: number; r: number; a?: number }> = ({ t, x, y, r, a = 1 }) => {
  const p = 0.85 + 0.15 * Math.sin(t * 3.2) + 0.05 * noise1(t * 6, 2);
  return (
    <>
      <div style={{ position: "absolute", left: x - r * 3, top: y - r * 3, width: r * 6, height: r * 6, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,250,225,0.85) 0%, rgba(255,226,150,0.45) 22%, rgba(255,190,90,0.12) 48%, rgba(255,170,60,0) 70%)", opacity: a * p, mixBlendMode: "screen", transform: `scale(${0.95 + 0.08 * p})` }} />
      {[0, 1, 2].map((i) => {
        const ph = ((t * 0.55 + i / 3) % 1);
        return <div key={i} style={{ position: "absolute", left: x - r * (1 + ph * 3), top: y - r * (1 + ph * 3), width: r * 2 * (1 + ph * 3), height: r * 2 * (1 + ph * 3), borderRadius: "50%", border: `${6 * (1 - ph)}px solid rgba(255,236,190,${0.35 * (1 - ph) * a})`, mixBlendMode: "screen" }} />;
      })}
    </>
  );
};

/** drifting dust / sand grains in the light (frame px) */
export const Dust: React.FC<{ t: number; n?: number; a?: number; color?: string; wind?: number }> = ({ t, n = 40, a = 0.7, color = "255,236,200", wind = 1 }) => (
  <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
    {Array.from({ length: n }, (_, i) => {
      const sp = 20 + hash(i * 3.1) * 60;
      const x = ((hash(i) * 1200 + t * sp * wind) % 1200) - 60;
      const y = hash(i * 7.7) * 1920 + Math.sin(t * (0.6 + hash(i) * 0.8) + i) * 30;
      const s = 2 + hash(i * 1.3) * 6;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * (1 + hash(i * 2)) + i));
      return <div key={i} style={{ position: "absolute", left: x, top: y, width: s, height: s, borderRadius: "50%", background: `rgba(${color},${a * tw})`, filter: s > 6 ? "blur(1.5px)" : undefined }} />;
    })}
  </div>
);

/** cartoon sweat drops flying off a head (plate px); rate = drops per second */
export const Sweat: React.FC<{ t: number; t0: number; x: number; y: number; r: number; rate?: number }> = ({ t, t0, x, y, r, rate = 3 }) => {
  const out: React.ReactNode[] = [];
  const life = 0.9;
  for (let k = 0; k < 40; k++) {
    const born = t0 + k / rate;
    const age = t - born;
    if (age < 0 || age > life) continue;
    const side = hash(k * 5.3) > 0.5 ? 1 : -1;
    const ang = (-60 - hash(k) * 50) * (Math.PI / 180);
    const v = 380 + hash(k * 2.2) * 220;
    const px = x + side * (r * 0.8 + Math.cos(ang) * -v * age * 0.6);
    const py = y - r * 0.4 + Math.sin(ang) * v * age + 900 * age * age;
    const s = 16 + hash(k * 9) * 12;
    out.push(
      <div key={k} style={{ position: "absolute", left: px - s / 2, top: py - s, width: s, height: s * 1.35, background: "linear-gradient(160deg, #ffffff, #8fd3ff 55%, #3a9ee0)", borderRadius: "50% 50% 50% 50% / 60% 60% 40% 40%", border: "3px solid #10202c", transform: `rotate(${side * (20 + age * 120)}deg)`, opacity: 1 - ramp(age, life * 0.7, life) }} />,
    );
  }
  return <>{out}</>;
};

/** the water meter: a drawn bottle whose level drains from `from` to `to` between t0 and t1 (frame px) */
export const BottleMeter: React.FC<{ t: number; show: [number, number]; drain: [number, number]; from: number; to: number; label?: string; sub?: string; x?: number; y?: number; danger?: number }> = ({ t, show, drain, from, to, label, sub, x = 84, y = 300, danger = 0.25 }) => {
  const a = fade(t, show[0], show[1], 0.35, 0.35);
  if (a <= 0) return null;
  const lv = mix(from, to, ease.inOut(ramp(t, drain[0], drain[1])));
  const low = lv < danger;
  const w = 150, h = 330;
  const wob = Math.sin(t * 7) * 4 * (ramp(t, drain[0], drain[0] + 0.2) - ramp(t, drain[1], drain[1] + 0.4));
  const blink = low ? 0.55 + 0.45 * Math.abs(Math.sin(t * 6)) : 1;
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity: a, transform: `translateY(${(1 - ease.out(ramp(t, show[0], show[0] + 0.35))) * 30}px)` }}>
      <div style={{ position: "absolute", left: -26, top: -26, width: w + 52 + 300, height: h + 150, borderRadius: 28, background: "rgba(8,10,14,0.55)", border: "1px solid rgba(255,255,255,0.12)" }} />
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <defs>
          <clipPath id="btl"><path d={`M55 0 h40 v34 q0 14 14 26 q26 22 26 56 v190 q0 24 -24 24 h-72 q-24 0 -24 -24 v-190 q0 -34 26 -56 q14 -12 14 -26 z`} /></clipPath>
        </defs>
        <g clipPath="url(#btl)">
          <rect x={0} y={0} width={w} height={h} fill="rgba(255,255,255,0.08)" />
          <path d={`M0 ${h - lv * (h - 70) + wob} q${w / 4} ${-10 - wob} ${w / 2} 0 t${w / 2} 0 V${h} H0 z`} fill={low ? `rgba(255,122,106,${0.85 * blink})` : "rgba(120,200,245,0.88)"} />
        </g>
        <path d={`M55 0 h40 v34 q0 14 14 26 q26 22 26 56 v190 q0 24 -24 24 h-72 q-24 0 -24 -24 v-190 q0 -34 26 -56 q14 -12 14 -26 z`} fill="none" stroke="#fff" strokeWidth={6} strokeLinejoin="round" />
        <rect x={50} y={-16} width={50} height={20} rx={5} fill="#2b8fd6" stroke="#fff" strokeWidth={4} />
      </svg>
      <div style={{ position: "absolute", left: w + 36, top: 40, width: 280, direction: "rtl", textAlign: "right" }}>
        {label ? <div style={{ fontFamily: F.faB, fontSize: 40, color: "#fff", lineHeight: 1.25, textShadow: "0 3px 14px rgba(0,0,0,.6)" }}>{label}</div> : null}
        <div style={{ fontFamily: F.num, fontSize: 92, color: low ? "#ff7a6a" : "#9fd8ff", lineHeight: 1.1, direction: "ltr", textAlign: "right", opacity: blink }}>{Math.round(lv * 100)}%</div>
        {sub ? <div style={{ fontFamily: F.faS, fontSize: 32, color: "rgba(255,255,255,.8)", marginTop: 6 }}>{sub}</div> : null}
      </div>
    </div>
  );
};

/** a chip with a number that counts up (frame px) — «40 KM» on the hook */
export const CountChip: React.FC<{ t: number; t0: number; t1: number; to: number; unit: string; label: string; y?: number }> = ({ t, t0, t1, to, unit, label, y = 300 }) => {
  const a = fade(t, t0, t1, 0.3, 0.35);
  if (a <= 0) return null;
  const v = Math.round(to * ease.out(ramp(t, t0, t0 + 0.9)));
  const pop = 1 + 0.12 * (1 - ease.out(ramp(t, t0, t0 + 0.35)));
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: y, display: "flex", justifyContent: "center", opacity: a }}>
      <div style={{ transform: `scale(${pop})`, padding: "18px 40px 22px", borderRadius: 26, background: "rgba(8,10,14,0.55)", border: "2px solid rgba(242,118,46,0.85)", textAlign: "center" }}>
        <div style={{ fontFamily: F.num, fontSize: 120, color: "#fff", lineHeight: 1, letterSpacing: 2 }}>{v} <span style={{ color: "#f2762e", fontSize: 76 }}>{unit}</span></div>
        <div style={{ fontFamily: F.faB, fontSize: 36, color: "rgba(255,255,255,.85)", marginTop: 8, direction: "rtl" }}>{label}</div>
      </div>
    </div>
  );
};

/** twinkling stars over the top of a night plate (plate px) */
export const Stars: React.FC<{ t: number; n?: number; y1?: number; a?: number }> = ({ t, n = 70, y1 = 0.45, a = 1 }) => (
  <>
    {Array.from({ length: n }, (_, i) => {
      const x = hash(i * 1.7) * PW, y = hash(i * 4.3) * PH * y1;
      const s = 2 + hash(i * 9.1) * 4;
      const tw = 0.25 + 0.75 * Math.abs(Math.sin(t * (0.8 + hash(i) * 2.2) + i * 1.3));
      return <div key={i} style={{ position: "absolute", left: x, top: y, width: s, height: s, borderRadius: "50%", background: "#fff", opacity: a * tw, boxShadow: `0 0 ${s * 3}px rgba(200,220,255,${0.8 * tw})` }} />;
    })}
  </>
);

/** soft round glow (plate px) */
export const Bloom: React.FC<{ x: number; y: number; r: number; a: number; color?: string; sx?: number }> = ({ x, y, r, a, color = "255,240,200", sx = 1 }) =>
  a <= 0.001 ? null : (
    <div style={{ position: "absolute", left: x - r * sx, top: y - r, width: r * 2 * sx, height: r * 2, borderRadius: "50%", background: `radial-gradient(ellipse, rgba(${color},0.95) 0%, rgba(${color},0.45) 25%, rgba(${color},0.12) 55%, rgba(${color},0) 72%)`, opacity: a, mixBlendMode: "screen" }} />
  );

/** a camera flash at time f: the burst at (x, y) + the whole frame bleached for an instant (returns both layers) */
export const flashAmt = (t: number, f: number) => (t < f ? 0 : Math.exp(-(t - f) * 7.5) * (t - f < 0.04 ? (t - f) / 0.04 : 1));
export const Flash: React.FC<{ t: number; times: number[]; x: number; y: number }> = ({ t, times, x, y }) => {
  const a = Math.max(0, ...times.map((f) => flashAmt(t, f)));
  if (a <= 0.002) return null;
  return (
    <>
      <Bloom x={x} y={y} r={700 * (0.6 + 0.4 * a)} a={a} color="255,255,255" />
      <div style={{ position: "absolute", left: x - 900, top: y - 18, width: 1800, height: 36, background: "radial-gradient(ellipse, rgba(255,255,255,0.9), rgba(255,255,255,0) 70%)", opacity: a, mixBlendMode: "screen" }} />
      <div style={{ position: "absolute", left: x - 18, top: y - 900, width: 36, height: 1800, background: "radial-gradient(ellipse, rgba(255,255,255,0.9), rgba(255,255,255,0) 70%)", opacity: a * 0.8, mixBlendMode: "screen" }} />
    </>
  );
};
export const FrameFlash: React.FC<{ t: number; times: number[] }> = ({ t, times }) => {
  const a = Math.max(0, ...times.map((f) => flashAmt(t, f)));
  return a <= 0.002 ? null : <div style={{ position: "absolute", inset: 0, background: "#fff", opacity: 0.85 * a, mixBlendMode: "screen" }} />;
};

/** grade layer over a plate: day → sunset → night (frame px). u 0..1 along the sequence */
export const Grade: React.FC<{ u: number }> = ({ u }) => {
  const sunset = clamp(1 - Math.abs(u - 0.5) * 2.2);
  const night = ease.inOut(ramp(u, 0.55, 1));
  return (
    <>
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to bottom, rgba(255,120,40,0.55), rgba(200,70,40,0.35) 60%, rgba(80,30,40,0.3))", opacity: sunset, mixBlendMode: "multiply" }} />
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to bottom, rgba(10,20,70,0.9), rgba(20,30,80,0.75))", opacity: night * 0.85, mixBlendMode: "multiply" }} />
    </>
  );
};
