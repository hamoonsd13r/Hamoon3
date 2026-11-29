// v03 · test: one still picture (uploads/bubble-kid.jpg) brought to life in 2.5D. A depth map (Depth-Anything V2 small,
// CPU) displaces a dense plane; the camera pushes in and arcs. In the shader: the bubble floats and wobbles (the boy
// inside moves with it), the mother's hands reach in and out, both characters blink, a sunbeam breathes.
// Particles: dust in the window light, sparkles on the bubble rim.
import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";

export const BUBBLE_FPS = 30;
export const BUBBLE_FRAMES = 300;
const IW = 1376, IH = 768;
const PW = 16, PH = (PW * IH) / IW; // plane size in world units
const DEPTH = 2.2;

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a: number, b: number, t: number) => { const u = clamp((t - a) / (b - a)); return u * u * (3 - 2 * u); };
const mix = (a: number, b: number, u: number) => a + (b - a) * u;
const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
// image px → world (plane centred at origin, z from depth not included)
const W = (x: number, y: number, z = 0) => new THREE.Vector3((x / IW - 0.5) * PW, (0.5 - y / IH) * PH, z);

// a blink: 0 open → 1 closed, quick (0.16 s) at the given times
const blinkAt = (t: number, times: number[]) => {
  let b = 0;
  for (const s of times) { const u = (t - s) / 0.18; if (u > 0 && u < 1) b = Math.max(b, Math.sin(Math.PI * u)); }
  return b;
};

const vert = /* glsl */ `
  uniform sampler2D uDepth; uniform float uDepthK; uniform vec2 uBubC; uniform float uBubR; uniform vec2 uImg;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec2 P = vec2(uv.x * uImg.x, (1.0 - uv.y) * uImg.y);
    float d = texture2D(uDepth, uv).r;
    // the bubble is a sphere around the boy: pull what is seen through it forward to his depth
    float r = length(P - uBubC) / uBubR;
    float inside = 1.0 - smoothstep(0.96, 1.04, r);
    float bub = 0.66 + 0.1 * sqrt(max(0.0, 1.0 - r * r));
    d = mix(d, max(d, bub), inside);
    vec3 p = position + vec3(0.0, 0.0, d * uDepthK);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }`;

const frag = /* glsl */ `
  uniform sampler2D uImgT; uniform vec2 uImg; uniform float uT;
  uniform vec2 uBubC; uniform float uBubR; uniform vec2 uBubOff;
  uniform vec4 uHand1; uniform vec4 uHand2; uniform vec2 uHandOff;
  uniform vec4 uEyes[4]; uniform float uBlinkBoy; uniform float uBlinkMom;
  uniform float uBeam;
  varying vec2 vUv;
  vec2 toUv(vec2 P) { return vec2(P.x / uImg.x, 1.0 - P.y / uImg.y); }
  float ell(vec2 P, vec4 e) { vec2 q = (P - e.xy) / e.zw; return dot(q, q); }
  void main() {
    vec2 P = vec2(vUv.x * uImg.x, (1.0 - vUv.y) * uImg.y);
    vec2 S = P; // where we sample
    // bubble: float + jelly wobble, fading out just outside the rim
    vec2 dv = P - uBubC; float r = length(dv) / uBubR; float ang = atan(dv.y, dv.x);
    float w = 1.0 - smoothstep(0.98, 1.16, r);
    float jelly = 0.012 * sin(3.0 * ang + uT * 2.6) + 0.008 * sin(5.0 * ang - uT * 3.3);
    S -= w * (uBubOff + dv * jelly);
    // mother's hands reach (each hand+forearm region moves; soft falloff)
    float h1 = 1.0 - smoothstep(0.55, 1.0, ell(P, uHand1));
    float h2 = 1.0 - smoothstep(0.55, 1.0, ell(P, uHand2));
    S -= max(h1, h2) * uHandOff;
    vec4 c = texture2D(uImgT, toUv(S));
    // blinks: a lid of skin closes from the top, with an ink line at its edge
    for (int i = 0; i < 4; i++) {
      vec4 e = uEyes[i]; float b = i < 2 ? uBlinkBoy : uBlinkMom;
      if (b > 0.001) {
        vec2 q = (S - e.xy) / (e.zw * 1.28);
        if (dot(q, q) < 1.0) {
          float lid = -1.0 + 2.0 * b; // lid edge in q.y (−1 top … +1 bottom)
          vec3 skin = texture2D(uImgT, toUv(e.xy + vec2(0.0, -e.w * 1.9))).rgb;
          float curve = lid + 0.18 * (1.0 - q.x * q.x) * b; // closed lid curves down
          if (q.y < curve) c.rgb = skin;
          float line = 1.0 - smoothstep(0.0, 0.11, abs(q.y - curve));
          if (b > 0.25) c.rgb = mix(c.rgb, vec3(0.06), line * smoothstep(0.25, 0.6, b) * (1.0 - smoothstep(0.75, 1.0, abs(q.x))));
        }
      }
    }
    // sunbeam from the window, breathing
    vec2 bp = vec2(P.x / uImg.x, P.y / uImg.y);
    float beam = smoothstep(0.32, 0.0, abs((bp.x - 0.05) - bp.y * 0.55)) * (1.0 - bp.y) * uBeam;
    c.rgb += vec3(1.0, 0.78, 0.5) * beam * 0.16;
    gl_FragColor = vec4(c.rgb, 1.0);
    #include <colorspace_fragment>
  }`;

// Remotion must wait for the two textures before it takes the frame
const useTextures = () => {
  const [tex, setTex] = useState<[THREE.Texture, THREE.Texture] | null>(null);
  const [handle] = useState(() => delayRender("textures"));
  useEffect(() => {
    const L = new THREE.TextureLoader();
    Promise.all([L.loadAsync(staticFile("v03/photo.jpg")), L.loadAsync(staticFile("v03/depth.png"))]).then(([a, b]) => { setTex([a, b]); continueRender(handle); });
  }, [handle]);
  return tex;
};

const Picture: React.FC<{ t: number; img: THREE.Texture; depth: THREE.Texture }> = ({ t, img, depth }) => {
  img.colorSpace = THREE.SRGBColorSpace; img.anisotropy = 8;
  const geo = useMemo(() => new THREE.PlaneGeometry(PW, PH, 688, 384), []);
  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: vert, fragmentShader: frag,
    uniforms: {
      uImgT: { value: img }, uDepth: { value: depth }, uDepthK: { value: DEPTH }, uImg: { value: new THREE.Vector2(IW, IH) }, uT: { value: 0 },
      uBubC: { value: new THREE.Vector2(506, 428) }, uBubR: { value: 292 }, uBubOff: { value: new THREE.Vector2() },
      uHand1: { value: new THREE.Vector4(742, 432, 100, 44) }, uHand2: { value: new THREE.Vector4(800, 512, 84, 42) }, uHandOff: { value: new THREE.Vector2() },
      uEyes: { value: [new THREE.Vector4(434, 358, 12, 16), new THREE.Vector4(514, 362, 12, 16), new THREE.Vector4(845, 254, 12, 18), new THREE.Vector4(926, 256, 12, 18)] },
      uBlinkBoy: { value: 0 }, uBlinkMom: { value: 0 }, uBeam: { value: 1 },
    },
  }), [img, depth]);
  const u = mat.uniforms;
  u.uT.value = t;
  (u.uBubOff.value as THREE.Vector2).set(Math.sin(t * 1.7) * 3, Math.sin(t * 1.3) * 7 - 2);
  const reach = 0.5 - 0.5 * Math.cos(t * 1.9); // hands reach in and out
  (u.uHandOff.value as THREE.Vector2).set(-reach * 9, reach * 2);
  u.uBlinkBoy.value = blinkAt(t, [1.6, 4.9, 7.4, 7.75]);
  u.uBlinkMom.value = blinkAt(t, [2.8, 6.1, 9.0]);
  u.uBeam.value = 0.75 + 0.25 * Math.sin(t * 0.9);
  return <mesh geometry={geo} material={mat} />;
};

// soft dot texture
const dotTex = () => {
  const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.35, "rgba(255,255,255,0.5)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
};

const Dust: React.FC<{ t: number }> = ({ t }) => {
  const N = 140;
  const geo = useMemo(() => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(N * 3), 3)); return g; }, []);
  const mat = useMemo(() => new THREE.PointsMaterial({ color: "#ffd9a0", size: 0.06, map: dotTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 }), []);
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < N; i++) {
    // inside the sunbeam: upper-left window towards the floor
    const sx = hash(i) * 520, sy = hash(i + 7) * 640;
    const x = sx + sy * 0.45 + Math.sin(t * 0.4 + i) * 18 + t * 4, y = sy + Math.sin(t * 0.3 + i * 1.3) * 14 - t * 3;
    const v = W(x, y, 0.4 + hash(i + 3) * 2.2);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  p.needsUpdate = true;
  mat.opacity = 0.55 + 0.15 * Math.sin(t * 0.9);
  return <points geometry={geo} material={mat} />;
};

const Sparkles: React.FC<{ t: number }> = ({ t }) => {
  const N = 46;
  const tex = useMemo(() => dotTex(), []);
  const off = { x: Math.sin(t * 1.7) * 3, y: Math.sin(t * 1.3) * 7 - 2 };
  return (
    <group>
      {Array.from({ length: N }, (_, i) => {
        const a = hash(i + 11) * Math.PI * 2 + t * 0.15 * (hash(i) > 0.5 ? 1 : -1);
        const rr = 292 * (0.86 + hash(i + 5) * 0.18);
        const tw = Math.max(0, Math.sin(t * (1.5 + hash(i + 2) * 2.5) + i * 2.1));
        const v = W(506 + off.x + Math.cos(a) * rr, 428 + off.y + Math.sin(a) * rr, 0.66 * DEPTH + 0.35);
        const s = 0.05 + tw * 0.16;
        return <sprite key={i} position={v} scale={[s, s, 1]}><spriteMaterial map={tex} color="#d8f2ff" transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={tw * 0.9} /></sprite>;
      })}
    </group>
  );
};

const Cam: React.FC<{ t: number }> = ({ t }) => {
  const { camera } = useThree();
  useLayoutEffect(() => {
    const u = smooth(0, 10, t);
    const c = camera as THREE.PerspectiveCamera;
    c.fov = 32; c.updateProjectionMatrix();
    // push in from the whole room to the two of them, arcing left → right
    const pos = new THREE.Vector3(mix(-0.8, 0.7, u), mix(0.1, -0.1, u), mix(14.6, 12.2, u));
    const tgt = new THREE.Vector3(mix(-0.3, 0.25, u), mix(0.0, 0.35, u), 1.0);
    pos.x += Math.sin(t * 0.7) * 0.05; pos.y += Math.sin(t * 0.9) * 0.04;
    c.position.copy(pos); c.lookAt(tgt);
  }, [t, camera]);
  return null;
};

export const BubbleStill: React.FC = () => {
  const frame = useCurrentFrame();
  const tex = useTextures();
  const { width, height, fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ background: "#2a1a10" }}>
      <ThreeCanvas width={width} height={height} gl={{ antialias: true, preserveDrawingBuffer: true }} camera={{ fov: 32, near: 0.1, far: 100, position: [0, 0, 16] }}>
        <Cam t={t} />
        {tex ? <Picture t={t} img={tex[0]} depth={tex[1]} /> : null}
        <Dust t={t} />
        <Sparkles t={t} />
      </ThreeCanvas>
      <AbsoluteFill style={{ background: "radial-gradient(120% 100% at 50% 50%, transparent 60%, rgba(30,15,5,0.45) 100%)", pointerEvents: "none" }} />
    </AbsoluteFill>
  );
};
