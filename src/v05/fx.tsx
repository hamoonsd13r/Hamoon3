// v05 «مبل بهارستان» ad · 16:9 helpers: plates, the 2.5D subject layer, glows, the real store sign, live counters and
// the end card (logo + handle + follow). Plate px = frame px (1920×1080).
import React from "react";
import { Img, staticFile } from "remotion";
import { F } from "../styles/painted-story/lib/fonts";
import { clamp, ease, fade, hash, noise1, ramp } from "../styles/painted-story/lib/time";

export const PW = 1920, PH = 1080;
const nn = (n: number) => String(n).padStart(2, "0");
export const IMG = (n: number) => staticFile(`v05/img/${nn(n)}.jpg`);
export const BG = (n: number) => staticFile(`v05/layers/${nn(n)}-bg.jpg`);
export const FG = (n: number) => staticFile(`v05/layers/${nn(n)}-fg.webp`);
export const TEAL = "#3fc1c9", YELLOW = "#f5b82e", OLIVE = "#c4c46a";

/** the subject layer, moving a little faster than the plate (scale around its anchor + a slide) */
export const Fore: React.FC<{ n: number; t: number; t0: number; t1: number; depth?: number; ox?: number; oy?: number; dx?: number; dy?: number; bob?: number }> = ({ n, t, t0, t1, depth = 1, ox = 0.5, oy = 0.95, dx = 0, dy = 0, bob = 0 }) => {
  const u = ease.inOut(ramp(t, t0, t1));
  const s = 1 + 0.04 * depth * u + 0.003 * Math.sin(t * 2.2);
  const x = dx * depth * u + noise1(t * 0.4, 41) * 3 * depth;
  const y = dy * depth * u - 2 * Math.max(0, Math.sin(t * 2.2)) - bob * Math.abs(Math.sin(t * 6.5));
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: PW, height: PH, transform: `translate(${x}px, ${y}px) scale(${s})`, transformOrigin: `${ox * PW}px ${oy * PH}px` }}>
      <Img src={FG(n)} style={{ position: "absolute", left: 0, top: 0, width: PW, height: PH, maxWidth: "none", filter: "drop-shadow(0 14px 18px rgba(0,0,0,0.2))" }} />
    </div>
  );
};

export const Bloom: React.FC<{ x: number; y: number; r: number; a: number; color?: string; sx?: number }> = ({ x, y, r, a, color = "255,236,190", sx = 1 }) =>
  a <= 0.001 ? null : (
    <div style={{ position: "absolute", left: x - r * sx, top: y - r, width: r * 2 * sx, height: r * 2, borderRadius: "50%", background: `radial-gradient(ellipse, rgba(${color},0.9) 0%, rgba(${color},0.4) 28%, rgba(${color},0.1) 55%, rgba(${color},0) 72%)`, opacity: a, mixBlendMode: "screen" }} />
  );

/** sparkles around a point (the «همین!» moment) */
export const Sparkle: React.FC<{ t: number; t0: number; x: number; y: number; r: number }> = ({ t, t0, x, y, r }) => {
  const age = t - t0;
  if (age < 0 || age > 1.2) return null;
  return (
    <>
      {Array.from({ length: 12 }, (_, i) => {
        const ang = (i / 12) * Math.PI * 2 + hash(i) * 0.4;
        const d = r * (0.4 + ease.out(clamp(age / 0.6)) * (0.8 + hash(i * 3) * 0.5));
        const s = 14 + hash(i * 7) * 16;
        const a = 1 - ramp(age, 0.5, 1.2);
        return <div key={i} style={{ position: "absolute", left: x + Math.cos(ang) * d - s / 2, top: y + Math.sin(ang) * d - s / 2, width: s, height: s, background: i % 2 ? YELLOW : "#fff", clipPath: "polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%)", opacity: a, transform: `rotate(${age * 200}deg)` }} />;
      })}
    </>
  );
};

/** the real store sign on the facade, switching on like a neon (flicker, then steady glow) */
export const StoreSign: React.FC<{ t: number; on: number; x: number; y: number; w: number }> = ({ t, on, x, y, w }) => {
  const ar = 906 / 373, h = w / ar;
  const fl = t < on ? 0 : t < on + 0.5 ? (hash(Math.floor(t * 30)) > 0.45 ? 1 : 0.25) : 1;
  const glow = 0.5 + 0.15 * Math.sin(t * 4);
  return (
    <div style={{ position: "absolute", left: x - w / 2, top: y - h / 2, width: w, height: h }}>
      <Img src={staticFile("v05/sign.webp")} style={{ width: "100%", height: "100%", opacity: 0.35 + 0.65 * fl, filter: `brightness(${0.75 + 0.45 * fl}) drop-shadow(0 0 ${14 * fl}px rgba(63,193,201,${glow * fl}))` }} />
    </div>
  );
};

/** a dark glass chip with a big Latin number and a Persian word (frame px) */
export const Stat: React.FC<{ t: number; t0: number; t1: number; to: number; word: string; x: number; y: number; red?: boolean; count?: boolean }> = ({ t, t0, t1, to, word, x, y, red, count = true }) => {
  const a = fade(t, t0, t1, 0.25, 0.3);
  if (a <= 0) return null;
  const v = count ? Math.round(to * ease.out(ramp(t, t0, t0 + 0.7))) : to;
  const pop = 1 + 0.15 * (1 - ease.out(ramp(t, t0, t0 + 0.3)));
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity: a, transform: `scale(${pop})`, transformOrigin: "50% 50%", padding: "12px 30px 14px", borderRadius: 22, background: "rgba(8,10,14,0.62)", border: `2px solid ${red ? "#ff6a5a" : YELLOW}`, display: "flex", alignItems: "baseline", gap: 18, direction: "rtl" }}>
      <span style={{ fontFamily: F.faB, fontSize: 44, color: "#fff" }}>{word}</span>
      <span style={{ fontFamily: F.num, fontSize: 84, lineHeight: 1, color: red ? "#ff6a5a" : YELLOW }}>{v}</span>
    </div>
  );
};

/** six floors that light up one by one (frame px), with «6 طبقه» */
export const Floors: React.FC<{ t: number; t0: number; t1: number; x: number; y: number }> = ({ t, t0, t1, x, y }) => {
  const a = fade(t, t0, t1, 0.25, 0.35);
  if (a <= 0) return null;
  const lit = Math.floor(clamp((t - t0) / 0.16, 0, 6));
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity: a, padding: "18px 24px", borderRadius: 22, background: "rgba(8,10,14,0.6)", border: "1px solid rgba(255,255,255,0.15)", display: "flex", alignItems: "center", gap: 22 }}>
      <div style={{ display: "flex", flexDirection: "column-reverse", gap: 6 }}>
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} style={{ width: 120, height: 26, borderRadius: 6, background: i < lit ? YELLOW : "rgba(255,255,255,0.12)", boxShadow: i < lit ? `0 0 14px ${YELLOW}88` : undefined, transform: `scaleX(${i < lit ? 1 : 0.9})` }} />
        ))}
      </div>
      <div style={{ textAlign: "center" }}>
        <div style={{ fontFamily: F.num, fontSize: 110, color: "#fff", lineHeight: 1 }}>{Math.max(1, lit)}</div>
        <div style={{ fontFamily: F.faB, fontSize: 40, color: YELLOW }}>طبقه</div>
      </div>
    </div>
  );
};

/** end card: the brand logo, the handle and a follow button that gets pressed (frame px, right third) */
export const EndCard: React.FC<{ t: number; t0: number }> = ({ t, t0 }) => {
  const u = ease.out(ramp(t, t0, t0 + 0.5));
  if (u <= 0) return null;
  const tap = t0 + 1.6;
  const press = 1 - 0.08 * Math.max(0, 1 - Math.abs(t - tap) / 0.12);
  const done = t > tap + 0.05;
  return (
    <div style={{ position: "absolute", right: 40, top: 130, width: 470, display: "flex", flexDirection: "column", alignItems: "center", opacity: u, transform: `translateY(${(1 - u) * 40}px)` }}>
      <div style={{ width: 270, height: 270, borderRadius: 36, background: "rgba(255,255,255,0.92)", boxShadow: "0 20px 50px rgba(0,0,0,0.35)", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Img src={staticFile("v05/logo.webp")} style={{ width: 245, height: 245 }} />
      </div>
      <div style={{ marginTop: 26, fontFamily: F.num, fontSize: 54, color: "#fff", textShadow: "0 4px 20px rgba(0,0,0,0.7)", direction: "ltr" }}>@baharestanfu</div>
      <div style={{ marginTop: 8, fontFamily: F.faB, fontSize: 40, color: "#fff", textShadow: "0 3px 14px rgba(0,0,0,0.7)", direction: "rtl" }}>رشت · میدان مادر</div>
      <div style={{ marginTop: 26, transform: `scale(${press * (1 + 0.04 * Math.sin(t * 5) * (done ? 0 : 1))})`, padding: "16px 64px 20px", borderRadius: 50, background: done ? "rgba(255,255,255,0.2)" : TEAL, border: done ? "2px solid #fff" : "none", fontFamily: F.fa, fontSize: 48, color: "#fff", direction: "rtl", boxShadow: "0 10px 30px rgba(0,0,0,0.35)" }}>
        {done ? "دنبال شد ✓" : "دنبال کن"}
      </div>
    </div>
  );
};
