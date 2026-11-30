// v04 «یک بطری آب» — a 2.5D painted story (Painted Story engine, NIGHT_DOC palette), 1080×1920, the user's own
// ElevenLabs narration. Overlays: the 40 KM chip on the hook, the bottle meter on the sweat beat and again when it is
// empty, word-by-word captions (the grandfather's words as a quote), the white flash bleach, the final fade.
import React from "react";
import { Captions, makeChunks } from "../styles/painted-story/lib/captions";
import { StoryFilm, type StoryProps, type StorySpec } from "../styles/painted-story/lib/film";
import { NIGHT_DOC } from "../styles/painted-story/lib/theme";
import { ease, ramp } from "../styles/painted-story/lib/time";
import { BottleMeter, CountChip, FrameFlash } from "./fx";
import { C, DUR, FLASHES, SHOTS } from "./shots";

const { L, E, Wd, WE } = C;
export const V04_FPS = 30;
const CHUNKS = makeChunks({ total: C.total, segs: C.segs, words: C.words }, 30);
const END = WE(29, "بری");

const overlay = (t: number) => (
  <>
    <CountChip t={t} t0={Wd(1, "چهل")} t1={Wd(1, "آفتابی") - 0.1} to={40} unit="KM" label="کویر لوت" y={300} />
    <BottleMeter t={t} show={[Wd(8, "یه", 2) - 0.2, E(10) + 0.1]} drain={[Wd(8, "ساعت"), E(9)]} from={1} to={0} label="بطری کیان" sub="1 لیتر عرق در ساعت" />
    <BottleMeter t={t} show={[L(19) - 0.1, E(19) + 0.2]} drain={[L(19), L(19) + 0.1]} from={0} to={0} label="آب" sub="تمام شد" />
    <FrameFlash t={t} times={FLASHES} />
    <Captions t={t} chunks={CHUNKS} quoteSp={["G"]} keywords={["آب", "لیتر", "سکوت", "اشتباهش", "فلش", "نجات", "راه"]} />
    <div style={{ position: "absolute", inset: 0, background: "#000", opacity: ease.in(ramp(t, END + 0.6, DUR - 0.3)) }} />
  </>
);

export const V04_SPEC: StorySpec = {
  dur: DUR,
  shots: SHOTS,
  overlay,
  nightLift: [[L(17) - 0.1, L(25) - 0.2]],
  vignette: 0.45,
  grain: 0.05,
  fadeIn: 0,
  // audio: "v04/mix.wav",
};

export const V04: React.FC<StoryProps> = (p) => <StoryFilm spec={V04_SPEC} theme={NIGHT_DOC} {...p} />;
export const V04_LOOK = [0.6, Wd(1, "چهل") + 0.8, Wd(1, "رحم") + 0.2, L(2) + 3, Wd(3, "نبود") + 0.3, Wd(5, "سکوت") + 0.6, L(7) + 1, Wd(8, "لیتر") + 0.3, L(10) + 1, L(11) + 1.2, L(13), L(14) + 1, L(16) + 1.2, L(17) + 1, L(19) + 0.4, FLASHES[0] + 0.06, FLASHES[3] + 0.3, Wd(24, "سمتش"), L(26), L(28) + 1, END];
