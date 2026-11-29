// v02 · test: a stick-man cave-dweller roasting meat over a fire inside a prehistoric cave (three.js, 9:16, 10 s).
// Everything is drawn in code: rocky cave with a mouth onto a starry night, fire (shader flames, embers, smoke,
// flickering light with shadows), cave paintings, and a stick-man posed with simple IK (cranks the spit, sniffs, cheers).
import React, { useLayoutEffect, useMemo } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";

export const CAVE_FPS = 30;
export const CAVE_FRAMES = 300;

// ---------- math helpers ----------
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a: number, b: number, t: number) => { const u = clamp((t - a) / (b - a)); return u * u * (3 - 2 * u); };
const mix = (a: number, b: number, u: number) => a + (b - a) * u;
const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const h3 = (x: number, y: number, z: number) => hash(x * 157 + y * 113 + z * 271);
const vnoise = (x: number, y: number, z: number) => {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  const c = (i: number, j: number, k: number) => h3(xi + i, yi + j, zi + k);
  return l(l(l(c(0, 0, 0), c(1, 0, 0), u), l(c(0, 1, 0), c(1, 1, 0), u), v), l(l(c(0, 0, 1), c(1, 0, 1), u), l(c(0, 1, 1), c(1, 1, 1), u), v), w) * 2 - 1;
};
const fbm = (x: number, y: number, z: number) => vnoise(x, y, z) * 0.6 + vnoise(x * 2.1, y * 2.1, z * 2.1) * 0.28 + vnoise(x * 4.3, y * 4.3, z * 4.3) * 0.12;
const n1 = (t: number, s = 0) => vnoise(t, s * 7.3, 0.5);

// two-bone IK: root a, target t, bone lengths, pole hint → middle joint
const ik = (a: THREE.Vector3, t: THREE.Vector3, l1: number, l2: number, pole: THREE.Vector3) => {
  const d0 = t.clone().sub(a);
  const d = clamp(d0.length(), 0.05, l1 + l2 - 0.001);
  const dir = d0.normalize();
  const x = (l1 * l1 + d * d - l2 * l2) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const perp = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir))).normalize();
  const end = a.clone().add(dir.clone().multiplyScalar(d));
  return { mid: a.clone().add(dir.multiplyScalar(x)).add(perp.multiplyScalar(h)), end };
};

// canvas textures
const radialTex = (inner: string, outer: string) => {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d")!; const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, inner); gr.addColorStop(1, outer); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
const paintingTex = () => {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 512;
  const g = c.getContext("2d")!;
  const ochre = "rgba(178,62,28,0.85)", dark = "rgba(40,22,14,0.8)";
  // hand prints (stencil style)
  const hand = (x: number, y: number, s: number, r: number, col: string) => {
    g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); g.fillStyle = col;
    g.beginPath(); g.ellipse(0, 0, 26, 32, 0, 0, Math.PI * 2); g.fill();
    [[-22, -38, -0.5], [-9, -52, -0.15], [6, -55, 0.05], [20, -48, 0.3], [32, -8, 1.1]].forEach(([fx, fy, fr]) => {
      g.save(); g.translate(fx, fy); g.rotate(fr); g.beginPath(); g.ellipse(0, 0, 7, 20, 0, 0, Math.PI * 2); g.fill(); g.restore();
    });
    g.restore();
  };
  hand(120, 330, 1.2, -0.2, ochre); hand(200, 260, 1.0, 0.25, dark); hand(900, 360, 1.1, 0.15, ochre);
  // animals: a bison and a deer, and tiny hunters
  const bison = (x: number, y: number, s: number) => {
    g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = ochre; g.strokeStyle = dark; g.lineWidth = 6; g.lineCap = "round";
    g.beginPath(); g.ellipse(0, 0, 110, 55, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(-60, -35, 60, 45, -0.3, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(-120, 0, 30, 26, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(-130, -18); g.quadraticCurveTo(-150, -50, -128, -60); g.stroke();
    [[-70, 40], [-40, 45], [50, 45], [80, 40]].forEach(([lx, ly]) => { g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx + 6, ly + 60); g.stroke(); });
    g.beginPath(); g.moveTo(108, -5); g.quadraticCurveTo(140, 10, 130, 40); g.stroke();
    g.restore();
  };
  const deer = (x: number, y: number, s: number) => {
    g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = dark; g.fillStyle = dark; g.lineWidth = 7; g.lineCap = "round";
    g.beginPath(); g.ellipse(0, 0, 70, 26, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(-60, -10); g.lineTo(-85, -60); g.stroke();
    g.beginPath(); g.ellipse(-92, -66, 18, 11, -0.4, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(-88, -76); g.lineTo(-100, -120); g.moveTo(-96, -100); g.lineTo(-120, -112); g.moveTo(-86, -78); g.lineTo(-70, -118); g.moveTo(-74, -104); g.lineTo(-56, -112); g.stroke();
    [[-45, 20, -10], [-30, 20, 6], [40, 20, -6], [55, 20, 10]].forEach(([lx, ly, k]) => { g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx + k, ly + 55); g.stroke(); });
    g.restore();
  };
  const hunter = (x: number, y: number, s: number) => {
    g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = ochre; g.fillStyle = ochre; g.lineWidth = 6; g.lineCap = "round";
    g.beginPath(); g.arc(0, -60, 10, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(0, -50); g.lineTo(0, -10); g.lineTo(-14, 25); g.moveTo(0, -10); g.lineTo(14, 25); g.moveTo(0, -40); g.lineTo(-20, -25); g.moveTo(0, -40); g.lineTo(22, -55); g.stroke();
    g.beginPath(); g.moveTo(10, -30); g.lineTo(60, -95); g.stroke();
    g.restore();
  };
  bison(470, 250, 1.0); deer(760, 200, 1.0); hunter(300, 400, 1.0); hunter(360, 410, 0.9); hunter(640, 420, 0.85);
  // dots
  g.fillStyle = ochre; for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(560 + i * 22, 470 + Math.sin(i) * 6, 7, 0, Math.PI * 2); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};

// ---------- layout ----------
const CAVE = { rx: 7, ry: 4.4, rz: 6.2, cx: 0.4, cz: -0.6 };
const MOUTH = V(-0.1, 0.08, -1).normalize();
const SPIT_Y = 0.92;
const CRANK = V(-1.02, SPIT_Y, 0);
const HIP0 = V(-1.74, 0.5, 0);
const FOOT_L = V(-1.3, 0.04, -0.2), FOOT_R = V(-1.28, 0.04, 0.2);
const MEAT = V(0, SPIT_Y, 0);
const CAM_END = V(0.25, 1.55, 3.6);

// ---------- cave shell (displaced ellipsoid, mouth carved out) ----------
const useCave = () => useMemo(() => {
  const base = new THREE.SphereGeometry(1, 160, 100).toNonIndexed();
  const pos = base.attributes.position;
  const out: number[] = [], col: number[] = [];
  const cosM = 2; // mouth closed (it read as a glitch through the rocks)
  const pts: THREE.Vector3[] = [];
  const cA = new THREE.Color("#7a6453"), cB = new THREE.Color("#3e2f25"), cC = new THREE.Color("#9a8068");
  for (let i = 0; i < pos.count; i++) {
    const d = V(pos.getX(i), pos.getY(i), pos.getZ(i));
    const n = fbm(d.x * 2.2, d.y * 2.2, d.z * 2.2);
    const r = 1 + n * 0.1;
    pts.push(V(d.x * CAVE.rx * r + CAVE.cx, d.y * CAVE.ry * r, d.z * CAVE.rz * r + CAVE.cz));
  }
  for (let f = 0; f < pos.count; f += 3) {
    const a = pts[f], b = pts[f + 1], c = pts[f + 2];
    const cen = a.clone().add(b).add(c).divideScalar(3);
    if (cen.y < -0.4) continue;
    const dir = cen.clone().sub(V(CAVE.cx, 0, CAVE.cz)).normalize();
    const jag = fbm(dir.x * 6, dir.y * 6, dir.z * 6) * 0.08;
    if (dir.dot(MOUTH) > cosM + jag) continue; // the cave mouth
    for (const p of [a, b, c]) {
      out.push(p.x, p.y, p.z);
      const k = fbm(p.x * 0.9, p.y * 0.9, p.z * 0.9) * 0.5 + 0.5;
      const cc = cB.clone().lerp(cA, k).lerp(cC, clamp(fbm(p.x * 3, p.y * 3, p.z * 3) * 1.4) * 0.5);
      col.push(cc.r, cc.g, cc.b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(out, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}, []);

const useFloor = () => useMemo(() => {
  const g = new THREE.PlaneGeometry(40, 40, 200, 200);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position; const col: number[] = [];
  const cA = new THREE.Color("#5c4636"), cB = new THREE.Color("#2e221a");
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const r = Math.hypot(x, z);
    let y = fbm(x * 0.8, 0.3, z * 0.8) * 0.12 + fbm(x * 4, 1.7, z * 4) * 0.025;
    y *= smooth(0.6, 2.2, r); // flat around the fire
    p.setY(i, y);
    const k = fbm(x * 1.3, 4.1, z * 1.3) * 0.5 + 0.5;
    const c = cB.clone().lerp(cA, k);
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}, []);

const rockGeo = (seed: number, detail = 1) => {
  const g = new THREE.DodecahedronGeometry(1, detail);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = V(p.getX(i), p.getY(i), p.getZ(i));
    const k = 1 + fbm(v.x * 1.7 + seed, v.y * 1.7, v.z * 1.7) * 0.28;
    p.setXYZ(i, v.x * k, v.y * k, v.z * k);
  }
  g.computeVertexNormals();
  return g;
};

// ---------- fire shader ----------
const flameMat = (hot: string, cool: string) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  uniforms: { uTime: { value: 0 }, uSeed: { value: 0 }, uHot: { value: new THREE.Color(hot) }, uCool: { value: new THREE.Color(cool) }, uAmp: { value: 1 } },
  vertexShader: `uniform float uTime; uniform float uSeed; varying float vH; varying vec3 vN; varying vec3 vV;
    void main(){ vec3 p = position; float h = clamp(p.y, 0.0, 1.0); vH = h;
      p.x += sin(p.y*7.0 + uTime*13.0 + uSeed)*0.09*h + sin(uTime*5.0+uSeed*2.0)*0.05*h*h;
      p.z += cos(p.y*6.0 + uTime*11.0 + uSeed*1.7)*0.07*h;
      vec4 mv = modelViewMatrix*vec4(p,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `uniform vec3 uHot; uniform vec3 uCool; uniform float uAmp; varying float vH; varying vec3 vN; varying vec3 vV;
    void main(){ float face = pow(abs(dot(vN, vV)), 1.6); vec3 c = mix(uHot, uCool, smoothstep(0.0, 0.85, vH));
      float a = face * pow(1.0 - vH, 1.1) * uAmp; gl_FragColor = vec4(c * a, a); }`,
});
// teardrop lathe, height 1 (y 0..1)
const flameGeo = (() => {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 24; i++) { const y = i / 24; const r = Math.sin(Math.PI * Math.pow(y, 0.55)) * (1 - y) * 0.9 + 0.001; pts.push(new THREE.Vector2(r, y)); }
  return new THREE.LatheGeometry(pts, 24);
})();

// ---------- pieces ----------
const Limb: React.FC<{ a: THREE.Vector3; b: THREE.Vector3; r: number; mat: THREE.Material }> = ({ a, b, r, mat }) => {
  const d = b.clone().sub(a); const len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize());
  const m = a.clone().add(b).multiplyScalar(0.5);
  return (
    <>
      <mesh position={m} quaternion={q} scale={[1, len, 1]} material={mat} castShadow><cylinderGeometry args={[r, r, 1, 14]} /></mesh>
      <mesh position={b} material={mat} castShadow><sphereGeometry args={[r * 1.05, 14, 10]} /></mesh>
    </>
  );
};

const Fire: React.FC<{ t: number }> = ({ t }) => {
  const mats = useMemo(() => Array.from({ length: 9 }, (_, i) => (i < 5 ? flameMat("#fff2b0", "#ff4a0c") : flameMat("#ffffff", "#ffb13a"))), []);
  const glow = useMemo(() => radialTex("rgba(255,150,60,0.9)", "rgba(255,80,20,0)"), []);
  const smokeTex = useMemo(() => radialTex("rgba(120,110,105,0.55)", "rgba(80,70,65,0)"), []);
  const logGeo = useMemo(() => new THREE.CylinderGeometry(0.05, 0.06, 0.62, 9), []);
  const logMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#24160d", roughness: 0.95, emissive: new THREE.Color("#ff3a08"), emissiveIntensity: 0.04 }), []);
  const stoneGeo = useMemo(() => rockGeo(3, 0), []);
  const stoneMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#6d665f", roughness: 0.9, flatShading: true }), []);
  // embers
  const N = 70;
  const ember = useMemo(() => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(N * 3), 3)); return g; }, []);
  const emberMat = useMemo(() => new THREE.PointsMaterial({ color: "#ffb24a", size: 0.035, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, map: radialTex("rgba(255,255,255,1)", "rgba(255,255,255,0)") }), []);
  const ep = ember.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < N; i++) {
    const life = 1.6 + hash(i) * 1.6; const age = (t + hash(i + 50) * life) % life; const u = age / life;
    const ang = hash(i + 9) * Math.PI * 2;
    ep.setXYZ(i, Math.cos(ang) * 0.15 + Math.sin(t * 2 + i) * 0.12 * u, 0.3 + u * 2.4, Math.sin(ang) * 0.15 + Math.cos(t * 1.7 + i) * 0.12 * u);
  }
  ep.needsUpdate = true;
  mats.forEach((m, i) => { m.uniforms.uTime.value = t; m.uniforms.uSeed.value = i * 1.7; m.uniforms.uAmp.value = 1.7 + 0.4 * n1(t * 6, i); });
  const flick = 0.85 + 0.15 * n1(t * 7, 1) + 0.08 * n1(t * 19, 2);
  return (
    <group>
      {/* stone ring */}
      {Array.from({ length: 11 }, (_, i) => { const a = (i / 11) * Math.PI * 2; const s = 0.09 + hash(i + 3) * 0.04;
        return <mesh key={i} geometry={stoneGeo} material={stoneMat} position={[Math.cos(a) * 0.48, s * 0.6, Math.sin(a) * 0.48]} scale={[s, s * 0.8, s]} rotation={[hash(i), hash(i + 1) * 3, 0]} castShadow receiveShadow />; })}
      {/* logs teepee */}
      {Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * Math.PI * 2 + 0.3;
        const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(-Math.cos(a), 0.28, -Math.sin(a)).normalize());
        return <mesh key={i} geometry={logGeo} material={logMat} position={[Math.cos(a) * 0.24, 0.1, Math.sin(a) * 0.24]} quaternion={q} castShadow />; })}
      {/* coals glow on the floor */}
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.36, 24]} /><meshBasicMaterial color="#ff5a14" transparent opacity={0.55 * flick} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>
      {/* flames */}
      {mats.map((m, i) => { const a = hash(i + 20) * Math.PI * 2; const r = i < 5 ? 0.1 : 0.04; const hgt = (i < 5 ? 0.85 : 0.55) * (0.8 + 0.4 * hash(i + 7)) * (0.85 + 0.3 * n1(t * 4, i + 3));
        return <mesh key={i} geometry={flameGeo} material={m} position={[Math.cos(a) * r, 0.04, Math.sin(a) * r]} scale={[i < 5 ? 0.3 : 0.2, hgt, i < 5 ? 0.3 : 0.2]} />; })}
      <points geometry={ember} material={emberMat} />
      {/* glow + smoke sprites */}
      <sprite position={[0, 0.45, 0]} scale={[2.6 * flick, 2.6 * flick, 1]}><spriteMaterial map={glow} transparent blending={THREE.AdditiveBlending} depthWrite={false} opacity={0.55} /></sprite>
      {Array.from({ length: 7 }, (_, i) => { const life = 5; const u = ((t + i * (life / 7)) % life) / life; const s = 0.6 + u * 2.2;
        return <sprite key={i} position={[Math.sin(i * 2.3 + t * 0.4) * 0.3 * u + 0.2 * u, 1.3 + u * 2.6, Math.cos(i * 1.9) * 0.3 * u]} scale={[s, s, 1]}>
          <spriteMaterial map={smokeTex} transparent depthWrite={false} opacity={0.35 * Math.sin(Math.PI * u)} /></sprite>; })}
      <pointLight position={[0, 0.62, 0]} color="#ff8a3a" intensity={22 * flick} decay={1.55} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-bias={-0.002} shadow-normalBias={0.035} shadow-radius={4} />
      <pointLight position={[0, 0.3, 0]} color="#ff5a1a" intensity={4 * flick} decay={2} />
    </group>
  );
};

const Spit: React.FC<{ ang: number; t: number }> = ({ ang, t }) => {
  const wood = useMemo(() => new THREE.MeshStandardMaterial({ color: "#5a3a22", roughness: 0.9 }), []);
  const meatMat = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.62, metalness: 0.0, flatShading: true }), []);
  meatMat.color.set("#b45a3a").lerp(new THREE.Color("#7a3a14"), smooth(0, 7, t));
  meatMat.emissive.set("#ff3a0a"); meatMat.emissiveIntensity = 0.1;
  const bone = useMemo(() => new THREE.MeshStandardMaterial({ color: "#efe4cf", roughness: 0.6 }), []);
  return (
    <group>
      {/* forked supports */}
      {[-0.82, 0.82].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh material={wood} position={[0, SPIT_Y / 2, 0]} castShadow><cylinderGeometry args={[0.03, 0.035, SPIT_Y, 8]} /></mesh>
          <mesh material={wood} position={[0, SPIT_Y + 0.05, 0.05]} rotation={[0.6, 0, 0]} castShadow><cylinderGeometry args={[0.02, 0.025, 0.16, 6]} /></mesh>
          <mesh material={wood} position={[0, SPIT_Y + 0.05, -0.05]} rotation={[-0.6, 0, 0]} castShadow><cylinderGeometry args={[0.02, 0.025, 0.16, 6]} /></mesh>
        </group>
      ))}
      {/* rotating spit + meat + crank */}
      <group position={[0, SPIT_Y, 0]} rotation={[ang, 0, 0]}>
        <mesh material={wood} rotation={[0, 0, Math.PI / 2]} position={[-0.02, 0, 0]} castShadow><cylinderGeometry args={[0.022, 0.022, 2.0, 8]} /></mesh>
        <mesh material={meatMat} scale={[0.3, 0.19, 0.19]} castShadow><icosahedronGeometry args={[1, 3]} /></mesh>
        <mesh material={meatMat} position={[0.12, 0.05, 0.02]} scale={[0.17, 0.15, 0.15]} castShadow><sphereGeometry args={[1, 20, 14]} /></mesh>
        <mesh material={bone} position={[0.38, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.035, 0.035, 0.22, 10]} /></mesh>
        <mesh material={bone} position={[0.5, 0.03, 0]}><sphereGeometry args={[0.05, 12, 10]} /></mesh>
        <mesh material={bone} position={[0.5, -0.03, 0]}><sphereGeometry args={[0.05, 12, 10]} /></mesh>
        {/* crank arm at the man's end */}
        <mesh material={wood} position={[-1.0, 0.065, 0]} castShadow><cylinderGeometry args={[0.018, 0.018, 0.14, 6]} /></mesh>
        <mesh material={wood} position={[-1.05, 0.13, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.02, 0.02, 0.1, 6]} /></mesh>
      </group>
    </group>
  );
};

const StickMan: React.FC<{ t: number; ang: number }> = ({ t, ang }) => {
  const skin = useMemo(() => new THREE.MeshStandardMaterial({ color: "#f4ead8", roughness: 0.55 }), []);
  const eye = useMemo(() => new THREE.MeshStandardMaterial({ color: "#151010", roughness: 0.3 }), []);
  const fur = useMemo(() => new THREE.MeshStandardMaterial({ color: "#8a5530", roughness: 1, flatShading: true }), []);
  const hair = useMemo(() => new THREE.MeshStandardMaterial({ color: "#2b1a10", roughness: 1, flatShading: true }), []);
  const R = 0.028;
  // phases: crank (0-6.2) → sniff (6.4-7.6) → cheer (7.8-10)
  const sniff = smooth(6.0, 6.6, t) * (1 - smooth(7.4, 7.9, t));
  const cheer = smooth(7.5, 8.2, t);
  const bounce = cheer * Math.abs(Math.sin((t - 7.8) * 7)) * 0.05;
  const breathe = Math.sin(t * 2.4) * 0.008;
  const hip = HIP0.clone().add(V(0, bounce, 0));
  const lean = mix(0.32, 0.55, sniff) * (1 - cheer) + cheer * (0.08 + Math.sin(t * 7) * 0.04);
  const neck = hip.clone().add(V(Math.sin(lean) * 0.56, Math.cos(lean) * 0.56 + breathe, 0));
  const shoulder = neck.clone().add(V(-0.02, -0.06, 0));
  const shR = shoulder.clone().add(V(0, 0, 0.06)), shL = shoulder.clone().add(V(0, 0, -0.06));
  // right hand: crank handle → held still while sniffing → up in the air
  const handle = CRANK.clone().add(V(-0.05, Math.cos(ang) * 0.13, Math.sin(ang) * 0.13));
  const cheerR = shR.clone().add(V(0.18 + Math.sin(t * 9) * 0.08, 0.5, 0.4));
  const cheerL = shL.clone().add(V(0.08 - Math.sin(t * 9) * 0.08, 0.5, -0.5));
  const tgtR = handle.clone().lerp(cheerR, cheer);
  const kneeL0 = ik(hip.clone().add(V(0, 0, -0.08)), FOOT_L, 0.46, 0.46, V(1, 1, -0.2)).mid;
  const belly = hip.clone().add(V(0.2, 0.22, -0.02));
  const restL = kneeL0.clone().add(V(0.02, 0.05, 0.02));
  const tgtL = restL.clone().lerp(belly.clone().add(V(Math.sin(t * 10) * 0.03 * sniff, 0, 0)), sniff).lerp(cheerL, cheer);
  const armR = ik(shR, tgtR, 0.33, 0.33, V(-0.2, -1, 0.9));
  const armL = ik(shL, tgtL, 0.33, 0.33, V(-0.2, -1, -0.9));
  const legL = ik(hip.clone().add(V(0, 0, -0.08)), FOOT_L, 0.46, 0.46, V(1, 1, -0.2));
  const legR = ik(hip.clone().add(V(0, 0, 0.08)), FOOT_R, 0.46, 0.46, V(1, 1, 0.2));
  // head
  const headC = neck.clone().add(V(Math.sin(lean) * 0.17, 0.17, 0));
  const look = MEAT.clone().add(V(0, Math.sin(t * 1.3) * 0.05, 0)).add(V(0, sniff * Math.abs(Math.sin(t * 14)) * 0.08, 0))
    .lerp(CAM_END, cheer);
  const o = new THREE.Object3D(); o.position.copy(headC); o.lookAt(look);
  const tilt = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), sniff * 0.18 * Math.sin(t * 3) + cheer * 0.15 * Math.sin(t * 7));
  const hq = o.quaternion.clone().multiply(tilt);
  return (
    <group>
      <Limb a={hip} b={neck} r={R * 1.15} mat={skin} />
      <Limb a={neck} b={headC.clone().add(V(0, -0.12, 0))} r={R} mat={skin} />
      <Limb a={shR} b={armR.mid} r={R} mat={skin} /><Limb a={armR.mid} b={armR.end} r={R} mat={skin} />
      <Limb a={shL} b={armL.mid} r={R} mat={skin} /><Limb a={armL.mid} b={armL.end} r={R} mat={skin} />
      <Limb a={hip.clone().add(V(0, 0, -0.08))} b={legL.mid} r={R} mat={skin} /><Limb a={legL.mid} b={legL.end} r={R} mat={skin} />
      <Limb a={hip.clone().add(V(0, 0, 0.08))} b={legR.mid} r={R} mat={skin} /><Limb a={legR.mid} b={legR.end} r={R} mat={skin} />
      {/* hands + feet */}
      <mesh position={armR.end} material={skin} castShadow><sphereGeometry args={[0.05, 14, 10]} /></mesh>
      <mesh position={armL.end} material={skin} castShadow><sphereGeometry args={[0.05, 14, 10]} /></mesh>
      <mesh position={FOOT_L.clone().add(V(0.05, 0, 0))} scale={[1.6, 0.7, 1]} material={skin} castShadow><sphereGeometry args={[0.05, 12, 8]} /></mesh>
      <mesh position={FOOT_R.clone().add(V(0.05, 0, 0))} scale={[1.6, 0.7, 1]} material={skin} castShadow><sphereGeometry args={[0.05, 12, 8]} /></mesh>
      {/* fur loincloth + shoulder strap */}
      <mesh position={hip.clone().add(V(0.02, 0.02, 0))} rotation={[0, 0, -lean * 0.5]} material={fur} castShadow><cylinderGeometry args={[0.1, 0.17, 0.2, 9, 1, true]} /></mesh>
      <Limb a={hip.clone().add(V(0.05, 0.08, 0.06))} b={shL.clone().add(V(0.0, -0.02, -0.02))} r={0.022} mat={fur} />
      {/* head */}
      <group position={headC} quaternion={hq}>
        <mesh material={skin} castShadow><sphereGeometry args={[0.16, 28, 20]} /></mesh>
        <mesh material={eye} position={[0.055, 0.025, 0.13]}><sphereGeometry args={[0.022, 12, 10]} /></mesh>
        <mesh material={eye} position={[-0.055, 0.025, 0.13]}><sphereGeometry args={[0.022, 12, 10]} /></mesh>
        {/* smile → open mouth while cheering */}
        <mesh material={eye} position={[0, -0.05, 0.138]} scale={[1, 0.35 + cheer * 1.1, 0.4]}><sphereGeometry args={[0.03, 12, 8]} /></mesh>
        {Array.from({ length: 7 }, (_, i) => (
          <mesh key={i} material={hair} position={[(i - 3) * 0.035, 0.14, -0.02 - Math.abs(i - 3) * 0.01]} rotation={[-0.3, 0, (i - 3) * 0.25]}><coneGeometry args={[0.03, 0.09, 5]} /></mesh>
        ))}
      </group>
    </group>
  );
};

const Sky: React.FC = () => {
  const mat = useMemo(() => new THREE.ShaderMaterial({ side: THREE.BackSide, fog: false, depthWrite: false,
    vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `varying vec3 vP; void main(){ float h = clamp(vP.y*1.6+0.15, 0.0, 1.0); vec3 c = mix(vec3(0.16,0.27,0.45), vec3(0.02,0.04,0.12), h); gl_FragColor = vec4(c,1.0); }` }), []);
  const stars = useMemo(() => { const p: number[] = []; for (let i = 0; i < 900; i++) { const u = hash(i * 3.1), v = hash(i * 7.7); const th = u * Math.PI * 2, ph = Math.acos(1 - v * 1.1); p.push(Math.sin(ph) * Math.cos(th) * 60, Math.cos(ph) * 60, Math.sin(ph) * Math.sin(th) * 60); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); return g; }, []);
  const mountains = useMemo(() => { const p: number[] = []; const N = 160;
    for (let i = 0; i < N; i++) { const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2; const h = (a: number) => 3 + (fbm(Math.cos(a) * 3, 0.5, Math.sin(a) * 3) * 0.5 + 0.5) * 9;
      const P = (a: number, y: number) => [Math.cos(a) * 50, y, Math.sin(a) * 50];
      p.push(...P(a0, -2), ...P(a1, -2), ...P(a1, h(a1)), ...P(a0, -2), ...P(a1, h(a1)), ...P(a0, h(a0))); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); return g; }, []);
  const moonDir = MOUTH.clone().add(V(0.08, 0.22, 0)).normalize().multiplyScalar(55);
  return (
    <group>
      <mesh material={mat}><sphereGeometry args={[70, 32, 16]} /></mesh>
      <mesh geometry={mountains}><meshBasicMaterial color="#0a1122" fog={false} side={THREE.DoubleSide} /></mesh>
      <points geometry={stars}><pointsMaterial color="#dfe8ff" size={0.18} sizeAttenuation fog={false} /></points>
      <mesh position={moonDir}><sphereGeometry args={[2.0, 24, 16]} /><meshBasicMaterial color="#f3f0dc" fog={false} /></mesh>
      <sprite position={moonDir} scale={[12, 12, 1]}><spriteMaterial map={radialTex("rgba(180,200,255,0.45)", "rgba(120,150,255,0)")} transparent depthWrite={false} fog={false} /></sprite>
    </group>
  );
};

const Props: React.FC = () => {
  const rockMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#6a5546", roughness: 0.95, flatShading: true }), []);
  const g = useMemo(() => [rockGeo(1), rockGeo(5), rockGeo(9), rockGeo(13)], []);
  const tipMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#7d6a58", roughness: 0.8, flatShading: true }), []);
  const pelt = useMemo(() => new THREE.MeshStandardMaterial({ color: "#7a4a2a", roughness: 1, flatShading: true }), []);
  const wood = useMemo(() => new THREE.MeshStandardMaterial({ color: "#4a2f1c", roughness: 0.9 }), []);
  const paint = useMemo(() => paintingTex(), []);
  // painting on the back-left wall, facing the fire
  const pDir = V(-0.93, 0.2, -0.35).normalize();
  const pPos = V(pDir.x * CAVE.rx * 0.84 + CAVE.cx, 1.7, pDir.z * CAVE.rz * 0.84 + CAVE.cz);
  const pO = new THREE.Object3D(); pO.position.copy(pPos); pO.lookAt(V(0, 1.4, 0));
  return (
    <group>
      {/* the seat */}
      <mesh geometry={g[0]} material={rockMat} position={[-1.76, 0.2, 0]} scale={[0.34, 0.3, 0.34]} castShadow receiveShadow />
      {/* boulders around */}
      <mesh geometry={g[1]} material={rockMat} position={[3.2, 0.4, -1.2]} scale={[0.9, 0.7, 0.8]} castShadow receiveShadow />
      <mesh geometry={g[2]} material={rockMat} position={[-3.4, 0.5, -1.2]} scale={[1.1, 0.9, 1.0]} castShadow receiveShadow />
      <mesh geometry={g[3]} material={rockMat} position={[2.3, 0.2, 0.3]} scale={[0.4, 0.3, 0.45]} castShadow receiveShadow />
      <mesh geometry={g[2]} material={rockMat} position={[3.6, 0.7, 1.0]} scale={[1.2, 1.1, 1.0]} castShadow receiveShadow />
      {/* stalactites + stalagmites */}
      {Array.from({ length: 26 }, (_, i) => { const a = hash(i + 40) * Math.PI * 2, r = 1.2 + hash(i + 60) * 4.0; const x = Math.cos(a) * r + CAVE.cx, z = Math.sin(a) * r * 0.85 + CAVE.cz;
        const top = CAVE.ry * Math.sqrt(Math.max(0, 1 - (x - CAVE.cx) ** 2 / CAVE.rx ** 2 - (z - CAVE.cz) ** 2 / CAVE.rz ** 2)) * 0.95; const L = 0.4 + hash(i + 80) * 1.1;
        if (top < 1.6) return null;
        return <mesh key={i} material={tipMat} position={[x, top - L / 2, z]} rotation={[Math.PI, 0, 0]} castShadow><coneGeometry args={[0.08 + hash(i) * 0.1, L, 6]} /></mesh>; })}
      {Array.from({ length: 12 }, (_, i) => { const a = hash(i + 140) * Math.PI * 2, r = 3.0 + hash(i + 160) * 2.2; const L = 0.3 + hash(i + 180) * 0.7;
        return <mesh key={i} material={tipMat} position={[Math.cos(a) * r + CAVE.cx, L / 2, Math.sin(a) * r * 0.85 + CAVE.cz]} castShadow receiveShadow><coneGeometry args={[0.12 + hash(i + 3) * 0.1, L, 6]} /></mesh>; })}
      {/* pelt on the floor, firewood pile, a stone club */}
      <mesh material={pelt} position={[-1.5, 0.03, 0.85]} scale={[0.7, 0.04, 0.45]} rotation={[0, 0.4, 0]} receiveShadow><sphereGeometry args={[1, 10, 6]} /></mesh>
      {Array.from({ length: 6 }, (_, i) => <mesh key={i} material={wood} position={[1.15 + (i % 3) * 0.02, 0.06 + Math.floor(i / 3) * 0.1, -0.85 + (i % 3) * 0.11]} rotation={[0.1 * i, 0.4, Math.PI / 2]} castShadow><cylinderGeometry args={[0.05, 0.055, 0.7, 8]} /></mesh>)}
      <group position={[-2.05, 0.38, 0.38]} rotation={[0.2, 0, 0.5]}>
        <mesh material={wood} castShadow><cylinderGeometry args={[0.03, 0.04, 0.75, 8]} /></mesh>
        <mesh material={rockMat} geometry={g[3]} position={[0, 0.4, 0]} scale={[0.11, 0.09, 0.09]} castShadow />
      </group>
      {/* cave painting */}
      <mesh position={pPos} quaternion={pO.quaternion}><planeGeometry args={[2.8, 1.4]} /><meshStandardMaterial map={paint} transparent roughness={1} depthWrite={false} polygonOffset polygonOffsetFactor={-4} /></mesh>
    </group>
  );
};

const CameraRig: React.FC<{ t: number }> = ({ t }) => {
  const { camera } = useThree();
  useLayoutEffect(() => {
    const u = smooth(0, 7.6, t), w = smooth(7.3, 9.6, t);
    const pos = V(mix(2.35, -0.3, u), mix(1.5, 1.2, u), mix(3.4, 1.8, u)).lerp(CAM_END, w);
    const tgt = V(mix(-0.7, -1.3, u), mix(0.95, 1.05, u), mix(-0.35, 0.0, u)).lerp(V(-0.95, 1.08, 0.0), w);
    pos.add(V(n1(t * 0.7, 1) * 0.03, n1(t * 0.8, 2) * 0.025, n1(t * 0.6, 3) * 0.03));
    camera.position.copy(pos); camera.lookAt(tgt);
    (camera as THREE.PerspectiveCamera).fov = mix(52, 46, u); (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
  }, [t, camera]);
  return null;
};

const Scene: React.FC<{ t: number }> = ({ t }) => {
  const cave = useCave(); const floor = useFloor();
  const caveMat = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.BackSide, flatShading: true }), []);
  const floorMat = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), []);
  // crank angle: turns steadily, eases to a stop for the sniff
  const ang = (Math.min(t, 6.2) + Math.max(0, Math.min(t, 6.6) - 6.2) * 0.5) * 2.9;
  return (
    <>
      <color attach="background" args={["#05070d"]} />
      <fogExp2 attach="fog" args={["#140c07", 0.045]} />
      <CameraRig t={t} />
      <hemisphereLight args={["#40507a", "#3a2214", 0.6]} />
      <pointLight position={[1.6, 2.4, 2.6]} color="#ffb47a" intensity={4} decay={1.6} />
      <directionalLight position={MOUTH.clone().multiplyScalar(20).add(V(0, 8, 0))} color="#7f9be0" intensity={0.9} />
      <Sky />
      <mesh geometry={cave} material={caveMat} receiveShadow />
      <mesh geometry={floor} material={floorMat} receiveShadow />
      <Props />
      <Fire t={t} />
      <Spit ang={ang} t={t} />
      <StickMan t={t} ang={ang} />
    </>
  );
};

export const CaveStick: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ background: "#05070d" }}>
      <ThreeCanvas width={width} height={height} shadows gl={{ antialias: true, preserveDrawingBuffer: true }} camera={{ fov: 50, near: 0.05, far: 200 }}>
        <Scene t={t} />
      </ThreeCanvas>
      {/* filmic vignette */}
      <AbsoluteFill style={{ background: "radial-gradient(120% 90% at 50% 45%, transparent 55%, rgba(0,0,0,0.55) 100%)", pointerEvents: "none" }} />
    </AbsoluteFill>
  );
};
