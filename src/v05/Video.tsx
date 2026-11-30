// v05 «مبل بهارستان» — a 30 s 16:9 ad: the couple who searched for three months finds the six-floor store on Meydan-e
// Madar. Painted stills (the user's Gemini images) moved by code on the voices' words: 2.5D subject layers, rain,
// the real store sign switching on, live counters (3 months · 20 shops · 0 agreement · 6 floors), word captions
// and an end card with the logo, the handle and a follow tap.
import React from "react";
import { Captions, makeChunks } from "../styles/painted-story/lib/captions";
import { World } from "../styles/painted-story/lib/camera";
import { makeClock, type VoJson } from "../styles/painted-story/lib/clock";
import { Rain } from "../styles/painted-story/lib/atmos";
import { StoryFilm, type Shot, type StoryProps, type StorySpec } from "../styles/painted-story/lib/film";
import { NIGHT_DOC } from "../styles/painted-story/lib/theme";
import { ease, ramp } from "../styles/painted-story/lib/time";
import { BG, Bloom, EndCard, Floors, Fore, IMG, PH, PW, Sparkle, Stat, StoreSign } from "./fx";
import VO from "./vo.json";

export const C5 = makeClock(VO as VoJson);
const { L, E, Wd } = C5;
export const V05_FPS = 30;
export const V05_DUR = C5.total;
const END = E(11) + 0.35;

type K = [number, number, number, number];
const P = (src: string, t: number, keys: K[], o: { kicks?: number[]; kick?: number; children?: React.ReactNode } = {}) => (
  <World src={src} t={t} keys={keys} pw={PW} ph={PH} kicks={o.kicks} kick={o.kick}>{o.children}</World>
);
const P25 = (n: number, t: number, t0: number, t1: number, keys: K[], o: { depth?: number; ox?: number; oy?: number; dx?: number; dy?: number; bob?: number; kicks?: number[]; kick?: number; under?: React.ReactNode; over?: React.ReactNode } = {}) => (
  <World src={BG(n)} t={t} keys={keys} pw={PW} ph={PH} kicks={o.kicks} kick={o.kick}>
    {o.under}
    <Fore n={n} t={t} t0={t0} t1={t1} depth={o.depth ?? 1} ox={o.ox} oy={o.oy} dx={o.dx} dy={o.dy} bob={o.bob} />
    {o.over}
  </World>
);

const SHOTS: Shot[] = [
  // 1 · three months: the couple on the curb (slow push)
  { at: 0, draw: (t, t0, t1) => P25(1, t, t0, t1, [[t0, 1.04, 0.5, 0.55], [t1, 1.14, 0.5, 0.6]], { depth: 0.8, ox: 0.55 }) },
  // 2 · twenty shops, zero agreement: top-down on the catalogs, a drop on «صفر»
  { at: Wd(2, "بیست") - 0.15, cut: "whip", draw: (t, t0, t1) => P25(2, t, t0, t1, [[t0, 1.16, 0.5, 0.62], [t1, 1.06, 0.5, 0.55]], { depth: 0.5, kicks: [Wd(2, "صفر")], kick: 10 }) },
  // 3 · «این خیلی ساده‌ست»: Gilda and the grey sofa (push on her)
  { at: L(3) - 0.1, draw: (t, t0, t1) => P25(3, t, t0, t1, [[t0, 1.05, 0.45, 0.5], [t1, 1.16, 0.38, 0.45]], { depth: 1, ox: 0.3, kicks: [Wd(3, "ساده")], kick: 5 }) },
  // 4 · «این خیلی شلوغه!»: whip into the gaudy sofa, Arman recoils (jolt)
  { at: L(4) - 0.1, cut: "whip", draw: (t, t0, t1) => P25(4, t, t0, t1, [[t0, 1.14, 0.55, 0.45], [t1, 1.05, 0.5, 0.5]], { depth: 0.9, ox: 0.78, dx: 25, kicks: [Wd(4, "شلوغه")], kick: 14 }) },
  // 5 · in the rain: «دیگه جایی نمونده…» (tracking with them, rain)
  { at: L(5) - 0.15, cut: "soft", draw: (t, t0, t1) => <>{P25(5, t, t0, t1, [[t0, 1.06, 0.62, 0.5], [t1, 1.1, 0.7, 0.5]], { depth: 1, ox: 0.7, dx: 40, bob: 3 })}<Rain t={t} a={0.55} n={110} /></> },
  // 6 · she grabs his arm and points: warm light from the upper right
  { at: L(6) - 0.1, draw: (t, t0, t1) => <>{P25(6, t, t0, t1, [[t0, 1.08, 0.5, 0.5], [Wd(6, "ساختمون"), 1.12, 0.55, 0.45], [t1, 1.16, 0.6, 0.42]], { depth: 0.9, ox: 0.5, kicks: [Wd(6, "آرمان")], kick: 6, over: <Bloom x={1850} y={120} r={520} a={0.35 + 0.35 * ramp(t, Wd(6, "ساختمون"), E(6))} color="255,214,140" /> })}<Rain t={t} a={0.4} n={90} /></> },
  // 7 · the store: crane up the facade, the real sign switches on on «بهارستان»
  {
    at: L(7) - 0.1, cut: "soft",
    draw: (t, t0, t1) => (
      <>
        {P(IMG(7), t, [[t0, 1.22, 0.5, 0.78], [Wd(7, "بهارستان"), 1.12, 0.52, 0.42], [t1, 1.08, 0.52, 0.38]], { kicks: [Wd(7, "بهارستان")], kick: 6, children: <>
          <StoreSign t={t} on={Wd(7, "بهارستان") - 0.15} x={991} y={305} w={400} />
          <Bloom x={991} y={305} r={330} sx={1.6} a={0.35 * ramp(t, Wd(7, "بهارستان"), Wd(7, "بهارستان") + 0.6)} color="120,225,230" />
        </> })}
        <Rain t={t} a={0.35} n={80} />
      </>
    ),
  },
  // 8 · six floors of furniture: tilt up the atrium (floors counter in the overlay)
  { at: L(8) - 0.1, cut: "soft", draw: (t, t0, t1) => P25(8, t, t0, t1, [[t0, 1.18, 0.5, 0.72], [t1, 1.1, 0.5, 0.35]], { depth: 0.6, ox: 0.5, oy: 0.95 }) },
  // 9 · «همین!»: punch in, jolt, sparkles over the sofa
  { at: L(9) - 0.12, cut: "whip", draw: (t, t0, t1) => P25(9, t, t0, t1, [[t0, 1.06, 0.45, 0.5], [L(9) + 0.05, 1.18, 0.55, 0.55], [t1, 1.22, 0.58, 0.55]], { depth: 0.9, ox: 0.3, kicks: [L(9)], kick: 12, over: <Sparkle t={t} t0={L(9)} x={1390} y={540} r={260} /> }) },
  // 10 · «فقط طبقه‌ی اول بودیم!» … «پنج طبقه‌ی دیگه»: tilt up to the floors above on «پنج»
  { at: L(10) - 0.1, draw: (t, t0, t1) => P25(10, t, t0, t1, [[t0, 1.06, 0.48, 0.6], [Wd(11, "پنج") - 0.1, 1.1, 0.5, 0.55], [t1, 1.18, 0.55, 0.3]], { depth: 0.9, ox: 0.45 }) },
  // 11 · home: waving on the new sofa (end card on the right)
  { at: END, cut: "soft", draw: (t, t0, t1) => P25(11, t, t0, t1, [[t0, 1.1, 0.56, 0.55], [t1, 1.14, 0.6, 0.55]], { depth: 0.7, ox: 0.5 }) },
];

const CHUNKS = makeChunks({ total: C5.total, segs: C5.segs, words: C5.words }, 34);

const overlay = (t: number) => (
  <>
    <Stat t={t} t0={Wd(1, "سه")} t1={Wd(2, "بیست") - 0.1} to={3} word="ماه" x={1440} y={110} count={false} />
    <Stat t={t} t0={Wd(2, "بیست")} t1={L(3) - 0.1} to={20} word="مغازه" x={1400} y={110} />
    <Stat t={t} t0={Wd(2, "صفر")} t1={L(3) - 0.1} to={0} word="توافق" x={1400} y={260} red count={false} />
    <Floors t={t} t0={Wd(8, "شیش") - 0.1} t1={L(9) - 0.15} x={110} y={120} />
    <EndCard t={t} t0={END + 0.25} />
    {t < END ? <Captions t={t} chunks={CHUNKS} y={905} size={50} maxWidth={1400} quoteSp={["G", "A", "B"]} keywords={["بهارستان", "مادر", "همین"]} /> : null}
    <div style={{ position: "absolute", inset: 0, background: "#000", opacity: ease.in(ramp(t, V05_DUR - 0.5, V05_DUR)) }} />
  </>
);

export const V05_SPEC: StorySpec = { dur: V05_DUR, shots: SHOTS, overlay, vignette: 0.35, grain: 0.04, fadeIn: 0 /* , audio: "v05/mix.wav" */ };
export const V05: React.FC<StoryProps> = (p) => <StoryFilm spec={V05_SPEC} theme={NIGHT_DOC} {...p} />;
export const V05_LOOK = [0.9, Wd(2, "صفر") + 0.4, L(3) + 0.8, Wd(4, "شلوغه") + 0.1, L(5) + 0.8, Wd(6, "ساختمون"), Wd(7, "بهارستان") + 0.8, Wd(8, "اکسسوری"), L(9) + 0.25, Wd(11, "پنج") + 0.6, END + 2.5];
