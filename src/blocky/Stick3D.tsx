// Stick3D prototype — a 3D stickman: big white round head with a drawn face (blinks, looks, talks), thin black
// two-segment limbs with elbows and knees, an optional simple garment, thick black outlines (inverted hull), toon
// light, shadows. Animated by code: walk in, stop, wave + talk, a little jump of joy; a second stickman reacts.
import React, { useMemo } from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ramp = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const ease = (u: number) => u * u * (3 - 2 * u);
const INK = "#141414";
const OUTLINE = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });

/** a mesh with a thick black outline (the same geometry, scaled up, back faces in black) */
const Inked: React.FC<{ geo: THREE.BufferGeometry; mat: THREE.Material; pos?: [number, number, number]; rot?: [number, number, number]; line?: number; shadow?: boolean }> = ({ geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], line = 1.08, shadow = true }) => (
  <group position={pos} rotation={rot}>
    <mesh geometry={geo} material={mat} castShadow={shadow} />
    <mesh geometry={geo} material={OUTLINE} scale={line} />
  </group>
);

function useFace() {
  return useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 256;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    // equirect-ish: the face sits in the middle of the canvas (front of the sphere)
    const draw = (o: { blink: number; talk: number; smile: number; lookX: number; brow: number; scared?: number }) => {
      const g = c.getContext("2d")!;
      g.fillStyle = "#ffffff";
      g.fillRect(0, 0, 512, 256);
      const cx = 256, ey = 118, ex = 26, ox = o.lookX * 6, sc = o.scared ?? 0;
      for (const s of [-1, 1]) {
        const h = (22 + sc * 10) * (1 - o.blink) + 2;
        g.fillStyle = INK;
        g.beginPath();
        g.ellipse(cx + s * ex + ox, ey, 7 + sc * 3, h / 2, 0, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = INK;
        g.lineWidth = 5;
        g.lineCap = "round";
        g.beginPath();
        g.moveTo(cx + s * (ex - 12), 92 - o.brow * 5 - sc * 6 + (sc ? s * -3 : 0));
        g.lineTo(cx + s * (ex + 10), 92 - o.brow * 5 - sc * 6 - (sc ? s * -3 : 0) - 2 * o.brow);
        g.stroke();
      }
      g.fillStyle = "#3a1212";
      g.strokeStyle = INK;
      g.lineWidth = 5;
      const open = Math.max(o.talk * 18, sc * 14);
      if (open > 2) {
        g.beginPath();
        g.ellipse(cx, 168, 15, open / 2 + 3, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      } else {
        g.beginPath();
        g.arc(cx, 150 - o.smile * 4, 20, Math.PI * (0.2 - 0.05 * o.smile), Math.PI * (0.8 + 0.05 * o.smile));
        g.stroke();
      }
      tex.needsUpdate = true;
    };
    return { tex, draw };
  }, []);
}

export type StickLook = { shirt?: string; pants?: string; scarf?: string };
export type StickPose = {
  // shoulder pitch / roll, elbow bend; hip pitch, knee bend (radians); head yaw/pitch; root bob/lean
  shL: [number, number]; elL: number; shR: [number, number]; elR: number;
  hipL: number; knL: number; hipR: number; knR: number;
  headY?: number; headX?: number; bob?: number; lean?: number;
};

const LIMB = 0.11;
const limbGeo = (len: number) => {
  const g = new THREE.CapsuleGeometry(LIMB, len, 4, 10);
  g.translate(0, -len / 2, 0);
  return g;
};

/** a two-segment limb hanging from its root: upper rotates by (pitch, roll), lower bends by `bend` */
const tube = (len: number, r0: number, r1: number) => { const s = new THREE.CylinderGeometry(r0, r1, len, 14); s.translate(0, -len / 2, 0); return s; };
const Limb: React.FC<{ at: [number, number, number]; pitch: number; roll: number; bend: number; up: number; lo: number; mat: THREE.Material; sleeve?: THREE.Material; sleeveLen?: number; full?: boolean; bendSign?: 1 | -1 }> = ({ at, pitch, roll, bend, up, lo, mat, sleeve, sleeveLen = 0, full, bendSign = 1 }) => {
  const g = useMemo(() => ({ up: limbGeo(up), lo: limbGeo(lo), sl: sleeveLen ? tube(sleeveLen, LIMB * (full ? 2.0 : 1.75), LIMB * (full ? 1.9 : 1.6)) : null, sl2: full ? tube(lo - 0.08, LIMB * 1.85, LIMB * 1.75) : null }), [up, lo, sleeveLen, full]);
  return (
    <group position={at} rotation={[pitch, 0, roll]}>
      <Inked geo={g.up} mat={mat} line={1.25} />
      {g.sl && sleeve ? <Inked geo={g.sl} mat={sleeve} line={1.06} /> : null}
      <group position={[0, -up, 0]} rotation={[bend * bendSign, 0, 0]}>
        <Inked geo={g.lo} mat={mat} line={1.25} />
        {g.sl2 && sleeve ? <Inked geo={g.sl2} mat={sleeve} line={1.06} /> : null}
      </group>
    </group>
  );
};

export const Stickman: React.FC<{ look: StickLook; pos: [number, number, number]; rotY?: number; pose: StickPose; face: Parameters<ReturnType<typeof useFace>["draw"]>[0] }> = ({ look, pos, rotY = 0, pose, face }) => {
  const { tex, draw } = useFace();
  draw(face);
  const m = useMemo(() => ({
    ink: new THREE.MeshToonMaterial({ color: INK }),
    head: new THREE.MeshToonMaterial({ map: tex }),
    shirt: look.shirt ? new THREE.MeshToonMaterial({ color: look.shirt }) : null,
    pants: look.pants ? new THREE.MeshToonMaterial({ color: look.pants }) : null,
    scarf: look.scarf ? new THREE.MeshToonMaterial({ color: look.scarf }) : null,
  }), [look, tex]);
  const g = useMemo(() => {
    const head = new THREE.SphereGeometry(0.62, 40, 28);
    head.rotateY(-Math.PI / 2); // put the canvas centre on the front (+z)
    const torso = new THREE.CapsuleGeometry(LIMB * 1.1, 1.0, 4, 10);
    const shirt = new THREE.CylinderGeometry(0.34, 0.4, 1.15, 16);
    const hips = new THREE.CylinderGeometry(0.36, 0.38, 0.3, 16);
    const scarf = new THREE.TorusGeometry(0.22, 0.09, 8, 18);
    return { head, torso, shirt, hips, scarf };
  }, []);
  const b = pose.bob ?? 0;
  const H = 2.05; // hip height
  return (
    <group position={[pos[0], pos[1] + b, pos[2]]} rotation={[0, rotY, 0]}>
      <group position={[0, H, 0]} rotation={[pose.lean ?? 0, 0, 0]}>
        {/* spine + clothes */}
        <Inked geo={g.torso} mat={m.ink} pos={[0, 0.62, 0]} line={1.2} />
        {m.shirt ? <Inked geo={g.shirt} mat={m.shirt} pos={[0, 0.66, 0]} line={1.05} /> : null}
        {m.scarf ? <Inked geo={g.scarf} mat={m.scarf} pos={[0, 1.27, 0]} rot={[Math.PI / 2, 0, 0]} line={1.08} /> : null}
        {/* head */}
        <group position={[0, 1.33, 0]} rotation={[pose.headX ?? 0, pose.headY ?? 0, 0]}>
          <Inked geo={g.head} mat={m.head} pos={[0, 0.6, 0]} line={1.045} />
        </group>
        {/* arms from the shoulders */}
        <Limb at={[-0.32, 1.18, 0]} pitch={pose.shL[0]} roll={-0.12 - pose.shL[1]} bend={pose.elL} up={0.72} lo={0.7} mat={m.ink} sleeve={m.shirt ?? undefined} sleeveLen={m.shirt ? 0.42 : 0} bendSign={-1} />
        <Limb at={[0.32, 1.18, 0]} pitch={pose.shR[0]} roll={0.12 + pose.shR[1]} bend={pose.elR} up={0.72} lo={0.7} mat={m.ink} sleeve={m.shirt ?? undefined} sleeveLen={m.shirt ? 0.42 : 0} bendSign={-1} />
      </group>
      {m.pants ? <Inked geo={g.hips} mat={m.pants} pos={[0, H - 0.02, 0]} line={1.05} /> : null}
      {/* legs from the hips */}
      <Limb at={[-0.18, H, 0]} pitch={pose.hipL} roll={0} bend={pose.knL} up={1.0} lo={0.98} mat={m.ink} sleeve={m.pants ?? undefined} sleeveLen={m.pants ? 1.04 : 0} full />
      <Limb at={[0.18, H, 0]} pitch={pose.hipR} roll={0} bend={pose.knR} up={1.0} lo={0.98} mat={m.ink} sleeve={m.pants ?? undefined} sleeveLen={m.pants ? 1.04 : 0} full />
    </group>
  );
};

/** a natural walk cycle at phase p (radians); amt 0..1 */
export const walkPose = (p: number, amt: number): StickPose => ({
  shL: [0.55 * Math.sin(p) * amt, 0], elL: (0.35 + 0.25 * Math.max(0, Math.sin(p))) * amt,
  shR: [-0.55 * Math.sin(p) * amt, 0], elR: (0.35 + 0.25 * Math.max(0, -Math.sin(p))) * amt,
  hipL: -0.55 * Math.sin(p) * amt, knL: Math.max(0, Math.sin(p - 1.3)) * 0.9 * amt,
  hipR: 0.55 * Math.sin(p) * amt, knR: Math.max(0, Math.sin(p + Math.PI - 1.3)) * 0.9 * amt,
  bob: Math.abs(Math.cos(p)) * 0.1 * amt, lean: 0.06 * amt,
});

const Room: React.FC = () => {
  const ink = useMemo(() => new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }), []);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[80, 80]} /><meshToonMaterial color="#e8d7b8" /></mesh>
      <mesh position={[0, 9, -10]} receiveShadow><boxGeometry args={[80, 18, 0.5]} /><meshToonMaterial color="#f3ead7" /></mesh>
      <mesh position={[0, 0.4, -9.6]}><boxGeometry args={[80, 0.8, 0.3]} /><meshToonMaterial color="#b98d5e" /></mesh>
      {/* a sofa (furniture-ad friendly) */}
      <group position={[3.5, 0, -6.5]}>
        {[[0, 0.9, 0, 6, 1, 2.2], [0, 2.1, -0.9, 6, 2.2, 0.6], [-3.1, 1.5, 0, 0.6, 2, 2.2], [3.1, 1.5, 0, 0.6, 2, 2.2]].map(([x, y, z, w, h, d], i) => (
          <group key={i} position={[x, y, z]}>
            <mesh castShadow receiveShadow><boxGeometry args={[w, h, d]} /><meshToonMaterial color="#7f9a5a" /></mesh>
            <mesh material={ink} scale={[1 + 0.08 / w, 1 + 0.08 / h, 1 + 0.08 / d]}><boxGeometry args={[w, h, d]} /></mesh>
          </group>
        ))}
      </group>
      {/* a floor lamp */}
      <group position={[-4.5, 0, -7]}>
        <mesh position={[0, 2.5, 0]}><cylinderGeometry args={[0.06, 0.06, 5, 8]} /><meshToonMaterial color="#222" /></mesh>
        <mesh position={[0, 5.3, 0]}><cylinderGeometry args={[0.5, 0.9, 1, 16, 1, true]} /><meshBasicMaterial color="#ffe2a8" side={THREE.DoubleSide} /></mesh>
        <pointLight position={[0, 5, 0.5]} intensity={8} distance={9} color="#ffd38a" />
      </group>
      <mesh position={[8, 8.5, -9.7]}><boxGeometry args={[4, 3, 0.1]} /><meshToonMaterial color="#c7dff0" /></mesh>
    </group>
  );
};

const Scene: React.FC<{ t: number }> = ({ t }) => {
  const cam = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  cam.fov = 34;
  cam.updateProjectionMatrix();
  const cu = ease(ramp(t, 0, 6));
  cam.position.set(1.2 - 0.6 * cu, 4.6 - 0.6 * cu, 22 - 7 * cu);
  cam.lookAt(0.6, 2.8, 0);

  // A walks in (0–3 s), stops, waves and talks (3.2–5), jumps for joy (5.1–5.7); B turns, smiles, waves back
  const wu = ease(ramp(t, 0, 3));
  const walking = 1 - ramp(t, 2.8, 3.1);
  const p = t * 6.2;
  const ax = -9 + 8.2 * wu;
  const base = walkPose(p, walking);
  const wave = ramp(t, 3.2, 3.5) * (1 - ramp(t, 4.9, 5.1));
  const jump = Math.max(0, Math.sin(Math.PI * clamp((t - 5.1) / 0.6))) * (t > 5.1 && t < 5.7 ? 1 : 0);
  const crouch = Math.max(0, Math.sin(Math.PI * clamp((t - 4.95) / 0.25))) * (t < 5.25 ? 1 : 0);
  const poseA: StickPose = {
    ...base,
    shR: [base.shR[0] * (1 - wave), 2.6 * wave + 0.25 * Math.sin(t * 11) * wave + 2.4 * jump],
    elR: base.elR * (1 - wave) + 0.5 * wave,
    shL: [base.shL[0], 2.4 * jump], elL: base.elL,
    hipL: base.hipL - 0.7 * crouch - 0.5 * jump, knL: base.knL + 1.2 * crouch + 0.9 * jump,
    hipR: base.hipR - 0.7 * crouch - 0.5 * jump, knR: base.knR + 1.2 * crouch + 0.9 * jump,
    bob: (base.bob ?? 0) - 0.35 * crouch + 1.2 * jump, headY: 0.2 * wave,
  };
  const blink = (tt: number, off: number) => ((tt + off) % 3.3 < 0.12 ? 1 : 0);
  const turnB = ease(ramp(t, 2.4, 3.2));
  const waveB = ramp(t, 4.2, 4.5) * (1 - ramp(t, 5.6, 5.9));
  const poseB: StickPose = {
    shL: [0.04 * Math.sin(t * 1.6), 0], elL: 0.25, shR: [0, 2.4 * waveB + 0.25 * Math.sin(t * 10) * waveB], elR: 0.25 + 0.4 * waveB,
    hipL: 0, knL: 0, hipR: 0, knR: 0, headY: -0.4 * turnB, bob: 0.02 * Math.sin(t * 2),
  };
  return (
    <>
      <hemisphereLight args={["#ffffff", "#c9b89c", 1.4]} />
      <directionalLight position={[6, 14, 10]} intensity={2.3} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-camera-left={-16} shadow-camera-right={16} shadow-camera-top={16} shadow-camera-bottom={-16} />
      <Room />
      <Stickman look={{ shirt: "#3f7fe0", pants: "#2b2f45" }} pos={[ax, 0, 0.5]} rotY={walking > 0.5 ? Math.PI / 2 : 0.35} pose={poseA}
        face={{ blink: blink(t, 0), talk: t > 3.3 && t < 4.9 ? Math.abs(Math.sin(t * 14)) : 0, smile: 0.6 + 0.4 * jump, lookX: 0.5, brow: 0.4 * wave + jump }} />
      <Stickman look={{ shirt: "#e9e2d0", pants: "#6b4a3a", scarf: "#2fa7a0" }} pos={[2.6, 0, 1]} rotY={-0.3 - 0.4 * turnB} pose={poseB}
        face={{ blink: blink(t, 1.4), talk: t > 4.3 && t < 5.4 ? Math.abs(Math.sin(t * 13)) * 0.8 : 0, smile: 0.2 + 0.7 * ramp(t, 3.4, 3.9), lookX: -0.7 * turnB, brow: 0.3 * turnB }} />
    </>
  );
};

export const Stick3DProto: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  return (
    <ThreeCanvas width={width} height={height} shadows gl={{ antialias: true, stencil: false }} style={{ background: "#f3ead7" }}>
      <Scene t={frame / fps} />
    </ThreeCanvas>
  );
};
