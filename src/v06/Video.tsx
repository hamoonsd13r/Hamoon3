// v06 «کجا بشینیم که معلم صدامون نکنه؟» — blocky 3D classroom comedy, 1080×1920, ~53 s. World (world.ts) built
// once; the director (director.ts) acts it on the voice lines; the composer renders (bloom, DOF, ACES, vignette).
// On top: word-by-word captions (speaker colours: narrator white, teacher amber, Arian orange, Bardia blue) and
// the closing question card.
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import React, { useLayoutEffect, useMemo } from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { FONT_NUM, FONT_TEXT } from "../fonts";
import { AT, BEATS, buildDirector, END, FILM_DUR, TEXT, WHO } from "./director";
import DURS from "./durs.json";

export const V06_FPS = 30;
export const V06_FRAMES = Math.ceil(FILM_DUR * V06_FPS);
type LineId = keyof typeof DURS;

const Stage: React.FC<{ t: number }> = ({ t }) => {
  const { gl, scene, camera } = useThree();
  const D = useMemo(() => {
    scene.clear();
    return buildDirector(gl, scene, camera as THREE.PerspectiveCamera);
  }, [gl, scene, camera]);
  useLayoutEffect(() => D.update(t), [t, D]);
  useFrame(() => D.render(), 1);
  return null;
};

const COL = { N: "#ffffff", S: "#ffcf5a", R: "#ff9a3c", B: "#7cc4ff" } as const;
const NAME = { N: "", S: "آقای صبوری", R: "آرین", B: "بردیا" } as const;

/** words of the current line appear one by one (timed by letters), ≤ 5 words at a time */
const Caption: React.FC<{ t: number }> = ({ t }) => {
  const id = (Object.keys(AT) as LineId[]).find((k) => t >= AT[k] - 0.05 && t < END(k) + 0.35);
  if (!id) return null;
  const words = TEXT[id].split(" ");
  const lens = words.map((w) => w.length + 1);
  const total = lens.reduce((a, b) => a + b, 0);
  let acc = 0;
  const starts = lens.map((l) => { const s = AT[id] + (acc / total) * DURS[id] * 0.92; acc += l; return s; });
  let cur = 0;
  starts.forEach((s, i) => { if (t >= s) cur = i; });
  const c0 = Math.floor(cur / 5) * 5;
  const chunk = words.slice(c0, c0 + 5);
  const who = WHO[id];
  const out = 1 - Math.max(0, Math.min(1, (t - END(id) - 0.15) / 0.2));
  return (
    <div style={{ position: "absolute", left: 60, right: 60, bottom: 430, display: "flex", flexDirection: "column", alignItems: "center", opacity: out }}>
      {NAME[who] ? <div style={{ fontFamily: FONT_TEXT, fontSize: 36, color: "#111", background: COL[who], padding: "4px 22px 8px", borderRadius: 14, marginBottom: 12, direction: "rtl" }}>{NAME[who]}</div> : null}
      <div style={{ direction: "rtl", textAlign: "center", lineHeight: 1.3 }}>
        {chunk.map((w, i) => {
          const s = starts[c0 + i];
          const u = Math.max(0, Math.min(1, (t - s + 0.04) / 0.14));
          const now = c0 + i === cur;
          return (
            <span key={i} style={{ fontFamily: FONT_NUM, fontSize: now ? 86 : 78, color: now ? COL[who] : "#fff", opacity: u, display: "inline-block", margin: "0 10px", transform: `translateY(${(1 - u) * 14}px) scale(${now ? 1.04 : 1})`, WebkitTextStroke: "3px #111", textShadow: "0 6px 0 #111, 0 10px 24px rgba(0,0,0,0.5)" }}>
              {w}
            </span>
          );
        })}
      </div>
    </div>
  );
};

const EndCard: React.FC<{ t: number }> = ({ t }) => {
  const u = Math.max(0, Math.min(1, (t - BEATS.card) / 0.5));
  if (u <= 0) return null;
  const e = u * u * (3 - 2 * u);
  return (
    <div style={{ position: "absolute", left: 70, right: 70, top: 300, opacity: e, transform: `translateY(${(1 - e) * 40}px) scale(${0.9 + 0.1 * e})`, padding: "34px 36px 40px", borderRadius: 34, background: "rgba(14,16,24,0.78)", border: "3px solid #ffcf5a", textAlign: "center", direction: "rtl" }}>
      <div style={{ fontFamily: FONT_NUM, fontSize: 72, color: "#fff", lineHeight: 1.25 }}>تو کلاس شما کی همیشه صدا زده می‌شد؟</div>
      <div style={{ fontSize: 90, marginTop: 10, transform: `translateY(${Math.sin(t * 5) * 8}px)` }}>👇</div>
    </div>
  );
};

export type V06Props = { times?: number[]; audio?: boolean };
export const V06: React.FC<V06Props> = ({ times, audio = true }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = times ? times[Math.min(frame, times.length - 1)] : frame / fps;
  return (
    <AbsoluteFill style={{ background: "#e9e2d2" }}>
      <ThreeCanvas width={width} height={height} gl={{ antialias: false, stencil: false, powerPreference: "high-performance" }} camera={{ fov: 40, near: 0.1, far: 200 }}>
        <Stage t={t} />
      </ThreeCanvas>
      <Caption t={t} />
      <EndCard t={t} />
      {audio && !times ? <Audio src={staticFile("v06/mix.wav")} /> : null}
    </AbsoluteFill>
  );
};
