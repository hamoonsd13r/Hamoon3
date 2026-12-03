// Blocky 3D prototype — original block-built characters (box head, box torso, box limbs; a drawn face that blinks
// and talks) in a small room, animated by code: walk cycle, wave, head turns, a dolly camera. Proves the look and the
// CPU render speed before a real film is built on it.
import React, { useMemo } from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ramp = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const ease = (u: number) => u * u * (3 - 2 * u);

export type Look = { skin: string; shirt: string; pants: string; hair: string; shoes: string; hairStyle: "flat" | "spiky" | "long" };

/** a face drawn on a canvas: eyes that blink and look, brows, a mouth that opens with `talk` (0..1) */
function useFace(skin: string) {
  return useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const draw = (o: { blink: number; talk: number; smile: number; lookX: number; brow: number }) => {
      const g = c.getContext("2d")!;
      g.fillStyle = skin;
      g.fillRect(0, 0, 256, 256);
      const ey = 110, ex = 62, ox = o.lookX * 10;
      for (const s of [-1, 1]) {
        const h = 34 * (1 - o.blink) + 3;
        g.fillStyle = "#1b1b1f";
        g.beginPath();
        g.ellipse(128 + s * ex + ox, ey, 13, h / 2, 0, 0, Math.PI * 2);
        g.fill();
        if (o.blink < 0.5) {
          g.fillStyle = "#fff";
          g.beginPath();
          g.arc(128 + s * ex + ox + 4, ey - 7, 4, 0, Math.PI * 2);
          g.fill();
        }
        g.strokeStyle = "#1b1b1f";
        g.lineWidth = 8;
        g.lineCap = "round";
        g.beginPath();
        g.moveTo(128 + s * (ex - 22), 68 - o.brow * 6 + (s > 0 ? 0 : 0));
        g.lineTo(128 + s * (ex + 20), 68 - o.brow * 6 - 4 * o.brow);
        g.stroke();
      }
      // mouth: smile arc, opening into a rounded hole when talking
      g.fillStyle = "#3a1414";
      g.strokeStyle = "#1b1b1f";
      g.lineWidth = 8;
      const open = o.talk * 30;
      if (open > 3) {
        g.beginPath();
        g.ellipse(128, 178, 30, open / 2 + 4, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      } else {
        g.beginPath();
        g.arc(128, 160 - o.smile * 6, 34, Math.PI * (0.18 - 0.05 * o.smile), Math.PI * (0.82 + 0.05 * o.smile));
        g.stroke();
      }
      tex.needsUpdate = true;
    };
    return { tex, draw };
  }, [skin]);
}

const box = (w: number, h: number, d: number, r = 0.08) => new RoundedBoxGeometry(w, h, d, 3, r);

/** one blocky character. Pose angles in radians; origin = between the feet */
export const Blocky: React.FC<{
  look: Look; pos: [number, number, number]; rotY?: number;
  pose: { armL: number; armR: number; armRside?: number; legL: number; legR: number; headY?: number; headX?: number; bob?: number; lean?: number };
  face: { blink: number; talk: number; smile: number; lookX: number; brow: number };
}> = ({ look, pos, rotY = 0, pose, face }) => {
  const { tex, draw } = useFace(look.skin);
  draw(face);
  const mats = useMemo(() => {
    const m = (c: string) => new THREE.MeshToonMaterial({ color: c });
    return { skin: m(look.skin), shirt: m(look.shirt), pants: m(look.pants), hair: m(look.hair), shoes: m(look.shoes), face: new THREE.MeshToonMaterial({ map: tex }) };
  }, [look, tex]);
  const geo = useMemo(() => ({ head: box(1.55, 1.45, 1.45, 0.16), torso: box(2, 2, 1, 0.1), limb: box(0.95, 2, 0.95, 0.1), shoe: box(1, 0.35, 1.15, 0.08), hair: box(1.65, 0.42, 1.55, 0.12), face: new THREE.PlaneGeometry(1.36, 1.28) }), []);
  const b = pose.bob ?? 0;
  return (
    <group position={[pos[0], pos[1] + b, pos[2]]} rotation={[0, rotY, 0]}>
      <group rotation={[pose.lean ?? 0, 0, 0]} position={[0, 2, 0]}>
        {/* torso */}
        <mesh geometry={geo.torso} material={mats.shirt} position={[0, 1, 0]} castShadow />
        {/* head */}
        <group position={[0, 2, 0]} rotation={[pose.headX ?? 0, pose.headY ?? 0, 0]}>
          <mesh geometry={geo.head} material={mats.skin} position={[0, 0.75, 0]} castShadow />
          <mesh geometry={geo.face} material={mats.face} position={[0, 0.75, 0.73]} />
          <mesh geometry={geo.hair} material={mats.hair} position={[0, 1.55, -0.02]} castShadow />
          {look.hairStyle === "spiky" ? [-0.4, 0, 0.4].map((x, i) => <mesh key={i} position={[x, 1.85, 0]} rotation={[0, 0, (i - 1) * 0.4]} material={mats.hair}><coneGeometry args={[0.22, 0.45, 4]} /></mesh>) : null}
          {look.hairStyle === "long" ? <mesh geometry={box(1.65, 1.5, 0.4, 0.1)} material={mats.hair} position={[0, 0.85, -0.6]} /> : null}
        </group>
        {/* arms (pivot at the shoulder) */}
        <group position={[-1.48, 1.9, 0]} rotation={[pose.armL, 0, 0.05]}>
          <mesh geometry={geo.limb} material={mats.shirt} position={[0, -1, 0]} castShadow />
          <mesh position={[0, -2.05, 0]} material={mats.skin}><boxGeometry args={[0.8, 0.3, 0.8]} /></mesh>
        </group>
        <group position={[1.48, 1.9, 0]} rotation={[pose.armR, 0, 0.05 + (pose.armRside ?? 0)]}>
          <mesh geometry={geo.limb} material={mats.shirt} position={[0, -1, 0]} castShadow />
          <mesh position={[0, -2.05, 0]} material={mats.skin}><boxGeometry args={[0.8, 0.3, 0.8]} /></mesh>
        </group>
      </group>
      {/* legs (pivot at the hip) */}
      {([[-0.5, pose.legL], [0.5, pose.legR]] as const).map(([x, a], i) => (
        <group key={i} position={[x, 2, 0]} rotation={[a, 0, 0]}>
          <mesh geometry={geo.limb} material={mats.pants} position={[0, -1, 0]} castShadow />
          <mesh geometry={geo.shoe} material={mats.shoes} position={[0, -1.85, 0.08]} castShadow />
        </group>
      ))}
    </group>
  );
};

const KAI: Look = { skin: "#f2c9a0", shirt: "#3f7fe0", pants: "#2b2f45", hair: "#3a2416", shoes: "#f4f4f4", hairStyle: "spiky" };
const NIKA: Look = { skin: "#e8b58c", shirt: "#e0517a", pants: "#3d4a6b", hair: "#1e1410", shoes: "#2a2a2a", hairStyle: "long" };

/** the room: floor tiles, two walls, a window glow, a desk */
const Room: React.FC = () => (
  <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[60, 60]} />
      <meshToonMaterial color="#cfd6e4" />
    </mesh>
    {Array.from({ length: 13 }, (_, i) => (
      <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[-24 + i * 4, 0.01, 0]}><planeGeometry args={[0.06, 60]} /><meshBasicMaterial color="#b8c0d2" /></mesh>
    ))}
    <mesh position={[0, 8, -12]} receiveShadow><boxGeometry args={[60, 16, 0.5]} /><meshToonMaterial color="#f1e6c8" /></mesh>
    <mesh position={[-14, 8, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow><boxGeometry args={[60, 16, 0.5]} /><meshToonMaterial color="#e9dcba" /></mesh>
    <mesh position={[6, 9, -11.7]}><boxGeometry args={[7, 5, 0.1]} /><meshBasicMaterial color="#bfe6ff" /></mesh>
    <mesh position={[-4, 8, -11.7]}><boxGeometry args={[9, 4.5, 0.1]} /><meshToonMaterial color="#2f5d46" /></mesh>
    <group position={[5, 0, -3]}>
      <mesh position={[0, 3, 0]} castShadow receiveShadow><boxGeometry args={[5, 0.35, 3]} /><meshToonMaterial color="#c99a62" /></mesh>
      {[[-2.2, -1.2], [2.2, -1.2], [-2.2, 1.2], [2.2, 1.2]].map(([x, z], i) => <mesh key={i} position={[x, 1.4, z]}><boxGeometry args={[0.3, 2.9, 0.3]} /><meshToonMaterial color="#7a5a3a" /></mesh>)}
    </group>
  </group>
);

const Scene: React.FC<{ t: number }> = ({ t }) => {
  // Kai walks in from the left (0–3 s), stops, waves (3–5 s) while talking; Nika turns her head to him
  const walkU = ease(ramp(t, 0, 3));
  const walking = t < 3.05 ? 1 : 0;
  const ph = t * 7;
  const sw = 0.6 * walking;
  const kaiX = -10 + 9 * walkU;
  const wave = ramp(t, 3.1, 3.5) * (1 - ramp(t, 5.3, 5.8));
  const talkK = t > 3.4 && t < 5.6 ? Math.abs(Math.sin(t * 15)) * 0.9 : 0;
  const blink = (tt: number, off: number) => ((tt + off) % 3.1 < 0.12 ? 1 : 0);
  const nikaTurn = ease(ramp(t, 2.6, 3.4));
  const cam = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  cam.fov = 38;
  cam.updateProjectionMatrix();
  // dolly: wide → closer on the two of them
  const cu = ease(ramp(t, 0, 6));
  cam.position.set(2 - 1.5 * cu, 9 - 1.5 * cu, 34 - 10 * cu);
  cam.lookAt(0.5, 4.2, 0);
  return (
    <>
      <hemisphereLight args={["#ffffff", "#9aa3b5", 1.3]} />
      <directionalLight position={[8, 16, 10]} intensity={2.2} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-camera-left={-20} shadow-camera-right={20} shadow-camera-top={20} shadow-camera-bottom={-20} />
      <Room />
      <Blocky look={KAI} pos={[kaiX, 0, 1]} rotY={walking ? Math.PI / 2 : ease(ramp(t, 3, 3.4)) * 0.4}
        pose={{ armL: Math.sin(ph) * sw, armR: walking ? -Math.sin(ph) * sw : 0, armRside: 2.7 * wave + Math.sin(t * 10) * 0.3 * wave, legL: -Math.sin(ph) * sw, legR: Math.sin(ph) * sw, bob: Math.abs(Math.sin(ph)) * 0.18 * walking, headY: wave * 0.15 }}
        face={{ blink: blink(t, 0), talk: talkK, smile: 0.6, lookX: 0.4, brow: 0.3 * wave }} />
      <Blocky look={NIKA} pos={[3.2, 0, 1.5]} rotY={-0.5 - 0.5 * nikaTurn}
        pose={{ armL: 0.05 * Math.sin(t * 1.7), armR: -0.05 * Math.sin(t * 1.7), legL: 0, legR: 0, headY: -0.5 * nikaTurn, bob: 0.03 * Math.sin(t * 2) }}
        face={{ blink: blink(t, 1.3), talk: 0, smile: 0.3 + 0.5 * ramp(t, 4, 4.6), lookX: -0.8 * nikaTurn, brow: 0.4 * nikaTurn }} />
    </>
  );
};

export const BlockyProto: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  return (
    <ThreeCanvas width={width} height={height} shadows gl={{ antialias: true, stencil: false }} style={{ background: "#dfe6f2" }}>
      <Scene t={frame / fps} />
    </ThreeCanvas>
  );
};
