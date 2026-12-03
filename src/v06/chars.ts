// v06 · block-built characters (original designs in a blocky game look): box head with a drawn face, box torso,
// two-segment arms and legs (elbows, knees), outlines, hair/glasses/moustache/hood pieces. Imperative three.js:
// makeChar(look) → { root, pose(p), face(f) }.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export type Look = {
  skin: string; top: string; topDark?: string; pants: string; shoes: string; hair: string;
  hairStyle: "spiky" | "neat" | "bald" | "bun" | "long" | "cap";
  glasses?: boolean; moustache?: boolean; hood?: boolean; tie?: string; jacket?: string; scale?: number;
};
export type Face = { blink: number; talk: number; mood: "neutral" | "smile" | "grin" | "scared" | "shock" | "stern" | "deadpan" | "sly" | "worried" | "eager"; lookX?: number; lookY?: number };
export type Pose = {
  x: number; y: number; z: number; rotY: number; lean?: number; tilt?: number; crouch?: number;
  head?: [number, number, number]; // pitch, yaw, roll
  armL?: [number, number, number]; armR?: [number, number, number]; // shoulder pitch, roll, elbow bend
  legL?: [number, number]; legR?: [number, number]; // hip pitch, knee bend
};

const INK = new THREE.MeshBasicMaterial({ color: "#121218", side: THREE.BackSide });
const rb = (w: number, h: number, d: number, r = 0.08) => new RoundedBoxGeometry(w, h, d, 3, r);
const std = (c: string, rough = 0.75) => new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: 0 });

function inked(geo: THREE.BufferGeometry, mat: THREE.Material, line = 0.045) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  g.add(m);
  geo.computeBoundingBox();
  const s = geo.boundingBox!.getSize(new THREE.Vector3());
  const o = new THREE.Mesh(geo, INK);
  o.scale.set(1 + line / s.x, 1 + line / s.y, 1 + line / s.z);
  g.add(o);
  return g;
}

function faceCanvas(skin: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const g = c.getContext("2d")!;
  let last = "";
  const draw = (f: Face) => {
    const key = JSON.stringify([f.blink > 0.5, Math.round(f.talk * 4), f.mood, Math.round((f.lookX ?? 0) * 4), Math.round((f.lookY ?? 0) * 4)]);
    if (key === last) return;
    last = key;
    g.fillStyle = skin;
    g.fillRect(0, 0, 256, 256);
    const m = f.mood, lx = (f.lookX ?? 0) * 9, ly = (f.lookY ?? 0) * 6;
    const big = m === "scared" || m === "shock" ? 1.35 : m === "eager" ? 1.15 : 1;
    const lid = m === "deadpan" ? 0.45 : m === "sly" ? 0.35 : 0;
    // cheeks
    if (m === "smile" || m === "grin" || m === "eager") {
      g.fillStyle = "rgba(255,120,120,0.28)";
      g.beginPath(); g.ellipse(60, 160, 22, 12, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(196, 160, 22, 12, 0, 0, Math.PI * 2); g.fill();
    }
    for (const s of [-1, 1]) {
      const cx = 128 + s * 50, cy = 116;
      const eh = 30 * big * (1 - Math.max(f.blink, 0)) * (1 - lid) + 3;
      // white of the eye
      g.fillStyle = "#fff";
      g.beginPath(); g.ellipse(cx, cy, 20 * big, Math.max(4, eh * 0.75 + 6), 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "#121218"; g.lineWidth = 4; g.stroke();
      if (f.blink < 0.5) {
        g.fillStyle = "#121218";
        const pr = m === "scared" || m === "shock" ? 7 : 11;
        g.beginPath(); g.ellipse(cx + lx, cy + ly + (lid ? 4 : 0), pr, Math.min(pr * 1.3, eh * 0.6 + 2), 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#fff";
        g.beginPath(); g.arc(cx + lx + 4, cy + ly - 5, 3.5, 0, Math.PI * 2); g.fill();
      }
      if (lid) { g.fillStyle = skin; g.fillRect(cx - 26, cy - 30, 52, 30 * lid + 4); g.strokeStyle = "#121218"; g.lineWidth = 5; g.beginPath(); g.moveTo(cx - 22, cy - 26 + 30 * lid + 4); g.lineTo(cx + 22, cy - 26 + 30 * lid + 4); g.stroke(); }
      // brows
      g.strokeStyle = "#121218"; g.lineWidth = 9; g.lineCap = "round";
      g.beginPath();
      const by = 72 - (m === "scared" || m === "shock" || m === "eager" ? 12 : 0);
      if (m === "stern") { g.moveTo(cx - s * 24, by + 10); g.lineTo(cx + s * 22, by - 6); }
      else if (m === "worried" || m === "scared") { g.moveTo(cx - s * 24, by - 8); g.lineTo(cx + s * 22, by + 6); }
      else if (m === "sly") { g.moveTo(cx - 24, by + (s > 0 ? -8 : 4)); g.lineTo(cx + 22, by + (s > 0 ? -2 : 4)); }
      else { g.moveTo(cx - 24, by); g.lineTo(cx + 22, by - 3); }
      g.stroke();
    }
    // mouth
    g.strokeStyle = "#121218"; g.lineWidth = 7; g.fillStyle = "#5a1d1d";
    const open = Math.max(f.talk, m === "shock" ? 0.9 : m === "scared" ? 0.6 : 0);
    if (open > 0.12) {
      g.beginPath(); g.ellipse(128, 192, 26 + open * 6, 6 + open * 22, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = "#ff8a8a"; g.beginPath(); g.ellipse(128, 200 + open * 10, 14, 5 + open * 5, 0, 0, Math.PI); g.fill();
    } else if (m === "grin" || m === "eager") {
      g.beginPath(); g.moveTo(84, 176); g.quadraticCurveTo(128, 232, 172, 176); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = "#fff"; g.fillRect(96, 178, 64, 12);
    } else if (m === "smile" || m === "sly") {
      g.beginPath(); g.arc(m === "sly" ? 138 : 128, 160, 36, Math.PI * 0.2, Math.PI * 0.8); g.stroke();
    } else if (m === "stern" || m === "worried") {
      g.beginPath(); g.arc(128, 222, 30, Math.PI * 1.2, Math.PI * 1.8); g.stroke();
    } else {
      g.beginPath(); g.moveTo(104, 190); g.lineTo(152, 190); g.stroke();
    }
    tex.needsUpdate = true;
  };
  return { tex, draw };
}

export function makeChar(L: Look) {
  const root = new THREE.Group();
  const sc = L.scale ?? 1;
  root.scale.setScalar(sc);
  const mSkin = std(L.skin), mTop = std(L.top), mTopD = std(L.topDark ?? L.top), mPants = std(L.pants), mShoes = std(L.shoes, 0.5), mHair = std(L.hair, 0.9);
  const face = faceCanvas(L.skin);
  const mFace = new THREE.MeshStandardMaterial({ map: face.tex, roughness: 0.8 });

  // hips (pivot of the whole body) at y = 2.1
  const hips = new THREE.Group();
  hips.position.y = 2.1;
  root.add(hips);
  const torso = new THREE.Group();
  hips.add(torso);
  const torsoMesh = inked(rb(2, 2, 1, 0.12), L.jacket ? std(L.jacket) : mTop);
  torsoMesh.position.y = 1;
  torso.add(torsoMesh);
  if (L.jacket) {
    // shirt front + tie under the open jacket
    const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.9, 0.05), std("#f4f1ea"));
    shirt.position.set(0, 1, 0.5);
    torso.add(shirt);
    if (L.tie) { const tie = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.2, 0.06), std(L.tie)); tie.position.set(0, 1.25, 0.53); torso.add(tie); }
  }
  if (L.hood) {
    const hood = inked(rb(1.5, 0.5, 0.7, 0.2), mTopD);
    hood.position.set(0, 2.05, -0.35);
    torso.add(hood);
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.5, 0.05), mTopD);
    pocket.position.set(0, 0.45, 0.51);
    torso.add(pocket);
    for (const s of [-1, 1]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.6, 6), std("#f6f6f6")); st.position.set(s * 0.25, 1.6, 0.53); torso.add(st); }
  }

  // head
  const neck = new THREE.Group();
  neck.position.y = 2;
  torso.add(neck);
  const headG = new THREE.Group();
  neck.add(headG);
  const head = inked(rb(1.5, 1.4, 1.4, 0.18), mSkin);
  head.position.y = 0.72;
  headG.add(head);
  const fp = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.2), mFace);
  fp.position.set(0, 0.72, 0.705);
  headG.add(fp);
  const hairBox = (w: number, h: number, d: number, x: number, y: number, z: number) => { const m = inked(rb(w, h, d, 0.12), mHair, 0.04); m.position.set(x, y, z); headG.add(m); return m; };
  if (L.hairStyle === "spiky") {
    hairBox(1.6, 0.4, 1.5, 0, 1.5, -0.02);
    for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.55, 4), mHair); c.position.set(-0.6 + i * 0.3, 1.82, -0.1 + (i % 2) * 0.2); c.rotation.z = (i - 2) * 0.25; c.castShadow = true; headG.add(c); }
  } else if (L.hairStyle === "neat") {
    hairBox(1.6, 0.36, 1.52, 0, 1.52, -0.02);
    hairBox(1.62, 0.6, 0.3, 0, 1.2, -0.6);
    hairBox(0.7, 0.18, 0.2, -0.35, 1.36, 0.7);
  } else if (L.hairStyle === "bald") {
    for (const s of [-1, 1]) hairBox(0.14, 0.45, 0.9, s * 0.78, 0.95, -0.15);
  } else if (L.hairStyle === "bun") {
    hairBox(1.6, 0.36, 1.5, 0, 1.52, -0.02);
    hairBox(1.62, 0.9, 0.3, 0, 1.0, -0.62);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), mHair); b.position.set(0, 1.7, -0.6); headG.add(b);
  } else if (L.hairStyle === "long") {
    hairBox(1.6, 0.36, 1.5, 0, 1.52, -0.02);
    hairBox(1.64, 1.5, 0.35, 0, 0.75, -0.6);
    for (const s of [-1, 1]) hairBox(0.14, 1.2, 0.8, s * 0.8, 0.75, -0.2);
  } else if (L.hairStyle === "cap") {
    const cap = inked(rb(1.6, 0.45, 1.55, 0.15), mHair); cap.position.set(0, 1.55, 0); headG.add(cap);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, 0.7), mHair); brim.position.set(0, 1.36, 0.95); headG.add(brim);
  }
  if (L.moustache) { const mu = inked(rb(0.8, 0.2, 0.12, 0.06), std("#2a1a10"), 0.03); mu.position.set(0, 0.45, 0.74); headG.add(mu); }
  if (L.glasses) {
    const gm = std("#111", 0.4);
    for (const s of [-1, 1]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 8, 24), gm); ring.position.set(s * 0.38, 0.82, 0.74); headG.add(ring); }
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.05), gm); br.position.set(0, 0.84, 0.74); headG.add(br);
  }

  // arms: shoulder → upper (1.0) → elbow → fore (1.0) + hand
  const mkArm = (side: number) => {
    const sh = new THREE.Group();
    sh.position.set(side * 1.48, 1.85, 0);
    torso.add(sh);
    const up = inked(rb(0.95, 1.05, 0.95, 0.1), mTop); up.position.y = -0.5; sh.add(up);
    const el = new THREE.Group(); el.position.y = -1.0; sh.add(el);
    const fo = inked(rb(0.9, 0.95, 0.9, 0.1), mTop); fo.position.y = -0.45; el.add(fo);
    const hand = inked(rb(0.8, 0.32, 0.8, 0.1), mSkin, 0.03); hand.position.y = -1.0; el.add(hand);
    return { sh, el };
  };
  const armL = mkArm(-1), armR = mkArm(1);
  // legs: hip → thigh → knee → shin + shoe
  const mkLeg = (side: number) => {
    const hp = new THREE.Group(); hp.position.set(side * 0.5, 0, 0); hips.add(hp);
    const th = inked(rb(0.97, 1.05, 0.97, 0.1), mPants); th.position.y = -0.5; hp.add(th);
    const kn = new THREE.Group(); kn.position.y = -1.0; hp.add(kn);
    const sh = inked(rb(0.95, 0.95, 0.95, 0.1), mPants); sh.position.y = -0.45; kn.add(sh);
    const shoe = inked(rb(1.0, 0.3, 1.2, 0.1), mShoes, 0.03); shoe.position.set(0, -0.95, 0.1); kn.add(shoe);
    return { hp, kn };
  };
  const legL = mkLeg(-1), legR = mkLeg(1);

  const pose = (p: Pose) => {
    root.position.set(p.x, p.y, p.z);
    root.rotation.y = p.rotY;
    const cr = p.crouch ?? 0;
    hips.position.y = 2.1 - cr * 0.9;
    torso.rotation.set(p.lean ?? 0, 0, p.tilt ?? 0);
    const [hx, hy, hz] = p.head ?? [0, 0, 0];
    headG.rotation.set(hx, hy, hz);
    const [alp, alr, ale] = p.armL ?? [0, 0, 0];
    armL.sh.rotation.set(alp, 0, -0.04 - alr); armL.el.rotation.x = -ale;
    const [arp, arr, are] = p.armR ?? [0, 0, 0];
    armR.sh.rotation.set(arp, 0, 0.04 + arr); armR.el.rotation.x = -are;
    const [llp, llk] = p.legL ?? [0, 0];
    legL.hp.rotation.x = llp; legL.kn.rotation.x = llk;
    const [lrp, lrk] = p.legR ?? [0, 0];
    legR.hp.rotation.x = lrp; legR.kn.rotation.x = lrk;
  };
  return { root, pose, face: face.draw };
}

/** helpers for natural motion */
export const walk = (ph: number, amt: number) => ({
  armL: [0.6 * Math.sin(ph) * amt, 0, 0.25 * amt] as [number, number, number],
  armR: [-0.6 * Math.sin(ph) * amt, 0, 0.25 * amt] as [number, number, number],
  legL: [-0.6 * Math.sin(ph) * amt, Math.max(0, Math.sin(ph - 1.2)) * 0.9 * amt] as [number, number],
  legR: [0.6 * Math.sin(ph) * amt, Math.max(0, -Math.sin(ph - 1.2)) * 0.9 * amt] as [number, number],
  bob: Math.abs(Math.cos(ph)) * 0.12 * amt,
});
/** sitting on a chair: thighs forward, shins down */
export const SIT = { legL: [-1.57, 1.57] as [number, number], legR: [-1.57, 1.57] as [number, number], crouch: 0.95 };
