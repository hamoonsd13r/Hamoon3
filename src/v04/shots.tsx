// v04 «یک بطری آب» · the shot list. One painted still per beat (the user's Gemini images, 1080×1920 after sync), moved
// by code on the narration's words. Climax shots are 2.5D: the subject layer (tools/layers25d.py) rides over the
// painted-out plate at its own speed. Positions are plate px (1080×1920) and are tuned per image in POS.
import React from "react";
import { makeClock, type VoJson } from "../styles/painted-story/lib/clock";
import { Img } from "remotion";
import { World } from "../styles/painted-story/lib/camera";
import type { Shot } from "../styles/painted-story/lib/film";
import { clamp, ease, mix, ramp } from "../styles/painted-story/lib/time";
import { BG, Bloom, Dust, Flash, Fore, Grade, Haze, IMG, PH, PW, Stars, Sun, Sweat } from "./fx";
import VO from "./vo.json";

export const C = makeClock(VO as VoJson);
const { L, E, Wd, WE } = C;
export const DUR = C.total;

// where things are in each picture (tuned after the images arrive)
export const POS = {
  sun3: [540, 330, 120] as const, // x, y, r of the sun in image 3
  head8: [560, 640, 110] as const, // Kian's head in image 8 (x, y, r)
  flash16: [540, 520] as const, // the camera's flash in image 16
  lights17: [[505, 1010], [575, 1010]] as const, // the two headlights on the horizon in image 17
  anchor: { 4: [0.4, 0.85], 6: [0.5, 0.8], 7: [0.55, 0.85], 8: [0.5, 0.8], 12: [0.35, 0.85], 13: [0.5, 0.7], 14: [0.35, 0.85], 15: [0.5, 0.7], 16: [0.5, 0.75], 17: [0.3, 0.95], 19: [0.35, 0.85] } as Record<number, [number, number]>,
};

// the flash beat: «فلش زد» + «یه بار، دو بار، سه بار»
export const FLASHES = [Wd(21, "فلش") + 0.05, Wd(22, "یه") + 0.02, Wd(22, "دو") + 0.02, Wd(22, "سه") + 0.02];

/** a plate with the camera: World over 1080×1920 */
const P = (src: string, t: number, keys: [number, number, number, number][], o: { kicks?: number[]; kick?: number; filter?: string; dim?: number; hand?: number; tilt?: number; children?: React.ReactNode } = {}) => (
  <World src={src} t={t} keys={keys} pw={PW} ph={PH} kicks={o.kicks} kick={o.kick} filter={o.filter} dim={o.dim} hand={o.hand ?? 1} tilt={o.tilt}>
    {o.children}
  </World>
);
/** a 2.5D plate: painted-out background + the subject layer moving faster */
const P25 = (n: number, t: number, t0: number, t1: number, keys: [number, number, number, number][], o: { depth?: number; dx?: number; dy?: number; kicks?: number[]; kick?: number; filter?: string; under?: React.ReactNode; over?: React.ReactNode; haze?: boolean } = {}) => {
  const [ox, oy] = POS.anchor[n] ?? [0.5, 0.85];
  const plate = <Img src={BG(n)} style={{ position: "absolute", left: 0, top: 0, width: PW, height: PH }} />;
  return (
    <World src={BG(n)} t={t} keys={keys} pw={PW} ph={PH} kicks={o.kicks} kick={o.kick} filter={o.filter}>
      {o.haze ? <Haze t={t} id={`hz${n}`}>{plate}</Haze> : null}
      {o.under}
      <Fore n={n} t={t} t0={t0} t1={t1} depth={o.depth ?? 1} ox={ox} oy={oy} dx={o.dx} dy={o.dy} />
      {o.over}
    </World>
  );
};

export const SHOTS: Shot[] = [
  // 1 · «یه بطری آب»: macro on the bottle, slow push, heat haze over the sand
  {
    at: 0,
    draw: (t, t0, t1) => P25(1, t, t0, t1, [[0, 1.04, 0.5, 0.6], [t1, 1.16, 0.5, 0.62]], { depth: 0.6, haze: true, over: <Dust t={t} n={18} a={0.5} /> }),
  },
  // 2 · «چهل کیلومتر کویر»: the wide desert, crane up/out (the 40 KM chip is in the overlay)
  {
    at: Wd(1, "چهل") - 0.1,
    cut: "whip",
    draw: (t, t0, t1) => P(IMG(2), t, [[t0, 1.25, 0.5, 0.55], [t1, 1.04, 0.5, 0.45]], { children: <Haze t={t} id="hz2" amt={7} y0={0.55}><Img src={IMG(2)} style={{ position: "absolute", left: 0, top: 0, width: PW, height: PH }} /></Haze> }),
  },
  // 3 · «آفتابی که به هیچ‌کس رحم نمی‌کنه»: tilt up to the breathing sun, a jolt on «رحم»
  {
    at: Wd(1, "آفتابی") - 0.1,
    draw: (t, t0, t1) => P25(3, t, t0, t1, [[t0, 1.1, 0.5, 0.72], [t1, 1.18, 0.5, 0.3]], { depth: 0.7, dy: 20, kicks: [Wd(1, "رحم")], kick: 10, under: <Sun t={t} x={POS.sun3[0]} y={POS.sun3[1]} r={POS.sun3[2]} /> }),
  },
  // 4 · Kian takes his photo, the tour far behind: 2.5D push over his shoulder
  {
    at: L(2) - 0.2,
    cut: "soft",
    draw: (t, t0, t1) => P25(4, t, t0, t1, [[t0, 1.06, 0.45, 0.5], [Wd(2, "فاصله"), 1.14, 0.42, 0.5], [t1, 1.18, 0.4, 0.5]], { depth: 1, dx: -20, over: <Dust t={t} n={20} a={0.45} /> }),
  },
  // 5 · «ماشین تور دیگه اونجا نبود»: the empty tracks, a jolt on «نبود», then the crane rises
  {
    at: L(3),
    draw: (t, t0, t1) => P25(5, t, t0, t1, [[t0, 1.18, 0.5, 0.65], [Wd(3, "نبود"), 1.12, 0.5, 0.6], [t1, 1.04, 0.5, 0.5]], { depth: 0.5, kicks: [Wd(3, "نبود")], kick: 12 }),
  },
  // 6 · «همه‌چی شبیه هم بود … سکوت ترسناک»: the maze — a slow orbit (pan + tilt), a punch on «سکوت»
  {
    at: L(4),
    draw: (t, t0, t1) => {
      const u = ease.inOut(ramp(t, t0, t1));
      return P25(6, t, t0, t1, [[t0, 1.12, 0.38, 0.5], [Wd(5, "سکوت") - 0.2, 1.16, 0.6, 0.48], [Wd(5, "سکوت") + 0.4, 1.32, 0.52, 0.5], [t1, 1.36, 0.52, 0.5]], { depth: 0.8, dx: 30 * (u - 0.5) });
    },
  },
  // 7 · the first mistake: walking out into the noon sun — tracking, heat haze, a step bob
  {
    at: L(6),
    draw: (t, t0, t1) => P25(7, t, t0, t1, [[t0, 1.08, 0.42, 0.55], [t1, 1.16, 0.58, 0.55]], { depth: 1, dx: 40, haze: true, over: <Dust t={t} n={26} a={0.55} wind={1.6} /> }),
  },
  // 8 · sweat: drops fly off his head (the bottle meter drains in the overlay)
  {
    at: L(8),
    draw: (t, t0, t1) => P25(8, t, t0, t1, [[t0, 1.08, 0.5, 0.42], [t1, 1.22, 0.5, 0.36]], { depth: 0.8, haze: true, over: <Sweat t={t} t0={Wd(8, "بدن")} x={POS.head8[0]} y={POS.head8[1]} r={POS.head8[2]} rate={2.6} /> }),
  },
  // 9 · «و کیان فقط یه بطری آب داشت»: the bottle against the sun, a rack-in
  {
    at: L(10),
    draw: (t, t0, t1) => P25(9, t, t0, t1, [[t0, 1.06, 0.5, 0.4], [Wd(10, "بطری"), 1.08, 0.5, 0.38], [t1, 1.2, 0.5, 0.34]], { depth: 0.7, kicks: [Wd(10, "یه")], kick: 6 }),
  },
  // 10 · the memory arrives: golden bloom, soft
  {
    at: L(11) - 0.1,
    cut: "soft",
    draw: (t, t0, t1) => P25(10, t, t0, t1, [[t0, 1.05, 0.55, 0.45], [t1, 1.14, 0.62, 0.42]], { depth: 0.6, over: <Bloom x={760} y={820} r={520} a={0.35 + 0.25 * Math.sin(t * 2.2) * ramp(t, t0, t0 + 0.8)} color="255,214,140" /> }),
  },
  // 11 · the grandfather's words (sepia, soft vignette), push on his finger
  {
    at: L(12) - 0.25,
    cut: "soft",
    draw: (t, t0, t1) => P25(11, t, t0, t1, [[t0, 1.04, 0.45, 0.45], [t1, 1.14, 0.4, 0.42]], { depth: 0.5, filter: "sepia(0.55) saturate(0.85) brightness(1.05)" }),
  },
  // 12 · «کیان دیگه راه نرفت … نشست»: into the shadow, calm push
  {
    at: L(14) - 0.2,
    cut: "soft",
    draw: (t, t0, t1) => P25(12, t, t0, t1, [[t0, 1.06, 0.4, 0.55], [Wd(14, "نرفت"), 1.12, 0.38, 0.56], [t1, 1.16, 0.36, 0.56]], { depth: 0.8, kicks: [Wd(14, "نرفت")], kick: 5, haze: true }),
  },
  // 13 · the scarf, the wait, then «خورشید غروب کرد»: a time-lapse grade to sunset
  {
    at: Wd(15, "سرش") - 0.1,
    draw: (t, t0, t1) => {
      const u = ramp(t, L(16) - 0.4, E(16) + 0.3) * 0.55;
      return (
        <>
          {P25(13, t, t0, t1, [[t0, 1.12, 0.5, 0.42], [t1, 1.24, 0.5, 0.4]], { depth: 0.7 })}
          <Grade u={u} />
        </>
      );
    },
  },
  // 14 · night: walking under the stars (dip through black)
  {
    at: L(17) - 0.1,
    cut: "dip",
    draw: (t, t0, t1) => P25(14, t, t0, t1, [[t0, 1.1, 0.4, 0.6], [t1, 1.16, 0.6, 0.58]], { depth: 1, dx: 35, under: <Stars t={t} /> }),
  },
  // 15 · the last sip; «دیگه آبی براش نمونده بود» (empty meter in the overlay); «یه فکری به سرش زد» — push to the face
  {
    at: L(18),
    draw: (t, t0, t1) => P25(15, t, t0, t1, [[t0, 1.08, 0.5, 0.45], [Wd(18, "آخرین"), 1.14, 0.5, 0.42], [L(20), 1.2, 0.5, 0.4], [t1, 1.34, 0.5, 0.36]], { depth: 0.8, kicks: [Wd(18, "آخرین")], kick: 5, under: <Stars t={t} a={0.8} />, over: <Bloom x={540} y={620} r={360} a={0.5 * ramp(t, L(20), E(20)) * (0.7 + 0.3 * Math.sin(t * 5))} color="255,236,180" /> }),
  },
  // 16 · THE FLASH: three bursts that light the whole desert, a jolt on each
  {
    at: L(21) - 0.1,
    draw: (t, t0, t1) => P25(16, t, t0, t1, [[t0, 1.16, 0.5, 0.45], [FLASHES[0], 1.08, 0.5, 0.48], [t1, 1.2, 0.5, 0.42]], { depth: 1, kicks: FLASHES, kick: 14, under: <Stars t={t} a={0.8} />, over: <Flash t={t} times={FLASHES} x={POS.flash16[0]} y={POS.flash16[1]} /> }),
  },
  // 17 · two headlights turn toward him and grow; push past his shoulder toward them
  {
    at: L(23),
    draw: (t, t0, t1) => {
      const come = ease.in(ramp(t, Wd(23, "دو"), E(24)));
      const flick = 0.85 + 0.15 * Math.sin(t * 17);
      return P25(17, t, t0, t1, [[t0, 1.08, 0.45, 0.55], [t1, 1.3, 0.5, 0.55]], {
        depth: 0.9,
        under: (
          <>
            <Stars t={t} a={0.7} />
            {POS.lights17.map(([x, y], i) => <Bloom key={i} x={x} y={y} r={mix(40, 190, come)} a={clamp(ramp(t, Wd(23, "دو") - 0.2, Wd(23, "دو") + 0.3)) * flick} color="255,236,170" />)}
            <Bloom x={(POS.lights17[0][0] + POS.lights17[1][0]) / 2} y={POS.lights17[0][1]} r={mix(80, 420, come)} sx={2.2} a={0.5 * come} color="255,220,150" />
          </>
        ),
      });
    },
  },
  // 18 · «کیان نجات پیدا کرده بود»: dawn on the tailgate (soft)
  {
    at: L(25) - 0.2,
    cut: "soft",
    draw: (t, t0, t1) => P25(18, t, t0, t1, [[t0, 1.05, 0.55, 0.5], [t1, 1.16, 0.6, 0.48]], { depth: 0.6, over: <Dust t={t} n={18} a={0.35} color="255,214,190" /> }),
  },
  // 19 · the lesson: sunrise, a slow arc around him
  {
    at: L(27) - 0.1,
    cut: "soft",
    draw: (t, t0, t1) => {
      const u = ease.inOut(ramp(t, t0, t1));
      return P25(19, t, t0, t1, [[t0, 1.1, 0.35, 0.5], [t1, 1.2, 0.55, 0.48]], { depth: 1, dx: -40 * u, over: <Bloom x={820} y={760} r={420} a={0.3 + 0.1 * Math.sin(t * 1.5)} color="255,210,150" /> });
    },
  },
  // 20 · «باید بدونی کِی نباید راه بری»: the crane rises over the footprints, then black
  {
    at: L(28) - 0.15,
    draw: (t, t0, t1) => P25(20, t, t0, t1, [[t0, 1.3, 0.5, 0.7], [WE(29, "بری"), 1.06, 0.5, 0.45], [t1, 1.02, 0.5, 0.42]], { depth: 0.4, dy: -30 }),
  },
];
