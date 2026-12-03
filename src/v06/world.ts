// v06 · the classroom, fully in code: painted walls with wainscot, three big windows (sky, trees, a far building) with
// sun beams and floating dust, a chalkboard with real math, the teacher's desk, 16 student desks with notebooks,
// pencil cases and bottles, posters, a cork board, a bookshelf, a door, a clock that runs, a ceiling fan that turns,
// light panels, plants — and the back pillar the story needs. Students are block-built characters with idle life.
import * as THREE from "three";
import { BloomEffect, BrightnessContrastEffect, DepthOfFieldEffect, EffectComposer, EffectPass, HueSaturationEffect, RenderPass, SMAAEffect, ToneMappingEffect, ToneMappingMode, VignetteEffect } from "postprocessing";
import { makeChar, SIT, type Look } from "./chars";
import { R, bookSpines, chalkboard, clockFace, corkBoard, floorTiles, notebook, poster, skyOutside, wallPaint, wood } from "./textures";

export const ROOM = { x0: -12.5, x1: 12.5, z0: -14, z1: 15, h: 9 };
export const DESK = (col: number, row: number): [number, number] => [-8.1 + col * 5.4, -6.5 + row * 4.8];
export const PILLAR: [number, number] = [9.9, 11.2];
export const PILLAR_W = 3.2;

const std = (c: string, rough = 0.8, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: rough, ...extra });
function box(w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D, shadow = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = shadow;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

const STUDENT_LOOKS: Look[] = [
  { skin: "#f1c7a0", top: "#5bb36a", pants: "#2c3550", shoes: "#eeeeee", hair: "#2b1a12", hairStyle: "neat" },
  { skin: "#d9a57c", top: "#e8b23a", pants: "#3a3a46", shoes: "#222", hair: "#140d0a", hairStyle: "bun" },
  { skin: "#f3d2b3", top: "#7a62d6", pants: "#2a2f3f", shoes: "#f2f2f2", hair: "#6b3a1e", hairStyle: "long" },
  { skin: "#c98f68", top: "#d9534f", pants: "#1f2838", shoes: "#333", hair: "#1a1310", hairStyle: "spiky" },
  { skin: "#eec19b", top: "#3aa6b9", pants: "#45403a", shoes: "#fafafa", hair: "#3b2416", hairStyle: "cap" },
  { skin: "#e1b08a", top: "#f08bb0", pants: "#2e3a5a", shoes: "#ddd", hair: "#20140e", hairStyle: "long" },
  { skin: "#b98060", top: "#8bc34a", pants: "#303030", shoes: "#111", hair: "#0f0b09", hairStyle: "neat" },
  { skin: "#f5d6bd", top: "#ff8f4a", pants: "#334", shoes: "#eee", hair: "#a0662e", hairStyle: "bun" },
  { skin: "#dcae86", top: "#4a6fe3", pants: "#3b3b3b", shoes: "#f5f5f5", hair: "#2a1a10", hairStyle: "spiky" },
  { skin: "#e9bd96", top: "#9e9e9e", pants: "#25304a", shoes: "#c33", hair: "#1c120c", hairStyle: "neat" },
  { skin: "#c58c66", top: "#e0d4b8", pants: "#5a3d2b", shoes: "#222", hair: "#120c08", hairStyle: "long" },
  { skin: "#f0c49c", top: "#2fbf8f", pants: "#2b2b3b", shoes: "#fff", hair: "#4a2c18", hairStyle: "cap" },
];
export const ARIAN: Look = { skin: "#f2c8a2", top: "#ff8a1f", topDark: "#d96a0a", pants: "#2d3d66", shoes: "#f7f7f7", hair: "#5a3418", hairStyle: "spiky", hood: true };
export const BARDIA: Look = { skin: "#eabf98", top: "#24345f", pants: "#4a4a52", shoes: "#2b2b2b", hair: "#1b120c", hairStyle: "neat", glasses: true };
export const SABOURI: Look = { skin: "#e2b48c", top: "#7a5233", jacket: "#7a5233", tie: "#a62b2b", pants: "#3b2c22", shoes: "#1a1a1a", hair: "#3a2a20", hairStyle: "bald", moustache: true, scale: 1.08 };

export function buildWorld(gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = THREE.PCFSoftShadowMap;
  gl.outputColorSpace = THREE.SRGBColorSpace;
  scene.background = new THREE.Color("#e9e2d2");
  scene.fog = new THREE.Fog("#efe6d3", 60, 120);
  const room = new THREE.Group();
  scene.add(room);
  const { x0, x1, z0, z1, h } = ROOM;
  const W = x1 - x0, D = z1 - z0;

  // ── shell
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), std("#ffffff", 0.55, { map: floorTiles() }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, (z0 + z1) / 2);
  floor.receiveShadow = true;
  room.add(floor);
  const wallTex = (rx: number) => { const t = wallPaint("#f1e7cf", "#7fa6a0"); t.repeat.set(rx, 1); return t; };
  const wall = (w: number, x: number, z: number, ry: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std("#ffffff", 0.95, { map: wallTex(w / 6) }));
    m.position.set(x, h / 2, z);
    m.rotation.y = ry;
    m.receiveShadow = true;
    room.add(m);
    return m;
  };
  wall(W, 0, z0, 0); // front (board)
  wall(W, 0, z1, Math.PI); // back
  wall(D, x1, (z0 + z1) / 2, -Math.PI / 2); // right (door, cork board)
  // left wall with three window holes: built from strips
  const mWallL = std("#ffffff", 0.95, { map: wallTex(1) });
  const winZ = [-9, -0.5, 8], winW = 5.2, winY0 = 2.6, winY1 = 7.4;
  const leftWall = new THREE.Group();
  room.add(leftWall);
  const strip = (za: number, zb: number, ya: number, yb: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(zb - za, yb - ya), mWallL);
    m.rotation.y = Math.PI / 2;
    m.position.set(x0, (ya + yb) / 2, (za + zb) / 2);
    m.receiveShadow = true;
    leftWall.add(m);
  };
  let zc = z0;
  for (const wz of winZ) { strip(zc, wz - winW / 2, 0, h); strip(wz - winW / 2, wz + winW / 2, 0, winY0); strip(wz - winW / 2, wz + winW / 2, winY1, h); zc = wz + winW / 2; }
  strip(zc, z1, 0, h);
  // outside view + window frames + sills + plants
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(60, 26), new THREE.MeshBasicMaterial({ map: skyOutside(), toneMapped: false }));
  sky.rotation.y = Math.PI / 2;
  sky.position.set(x0 - 14, 6, -1);
  room.add(sky);
  const mFrame = std("#f6f4ef", 0.5);
  const mSill = std("#ffffff", 0.6, { map: wood("#d8c3a0", "#a98b62") });
  const potCols = ["#c96f4a", "#4f7fc9", "#e0b84a"];
  winZ.forEach((wz, i) => {
    for (const dz of [-winW / 2, 0, winW / 2]) box(0.25, winY1 - winY0, 0.22, mFrame, x0 + 0.05, (winY0 + winY1) / 2, wz + dz, room);
    for (const y of [winY0, (winY0 + winY1) / 2, winY1]) box(0.25, 0.22, winW, mFrame, x0 + 0.05, y, wz, room);
    box(0.9, 0.18, winW + 0.6, mSill, x0 + 0.45, winY0 - 0.1, wz, room);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(winW, winY1 - winY0), new THREE.MeshPhysicalMaterial({ color: "#dff3ff", transparent: true, opacity: 0.12, roughness: 0.05 }));
    glass.rotation.y = Math.PI / 2;
    glass.position.set(x0 + 0.02, (winY0 + winY1) / 2, wz);
    room.add(glass);
    // a potted plant on each sill
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.28, 0.6, 10), std(potCols[i]));
    pot.position.set(x0 + 0.5, winY0 + 0.3, wz + 1.4);
    pot.castShadow = true;
    room.add(pot);
    for (let k = 0; k < 6; k++) {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), std(["#3f9a4a", "#5bb35a"][k % 2]));
      leaf.scale.set(1, 1.6, 0.5);
      leaf.position.set(x0 + 0.5 + (R() - 0.5) * 0.4, winY0 + 0.9 + R() * 0.5, wz + 1.4 + (R() - 0.5) * 0.5);
      leaf.rotation.set(R(), R() * 3, (R() - 0.5) * 1.2);
      leaf.castShadow = true;
      room.add(leaf);
    }
  });
  // radiator under the middle window
  for (let k = 0; k < 9; k++) box(0.3, 1.2, 0.18, std("#e9e9e9", 0.4), x0 + 0.35, 1.0, -1 - 1.6 + k * 0.4, room);

  // ceiling + light panels + fan
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), std("#f7f4ec", 1));
  ceil.rotation.x = Math.PI / 2;
  ceil.position.set(0, h, (z0 + z1) / 2);
  room.add(ceil);
  const mPanel = new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#fff6df", emissiveIntensity: 1.6 });
  for (const x of [-5, 5]) for (const z of [-9, -1, 7]) box(3.4, 0.08, 1.2, mPanel, x, h - 0.05, z, room, false);
  const fan = new THREE.Group();
  fan.position.set(0, h - 0.9, 1);
  room.add(fan);
  box(0.12, 0.9, 0.12, std("#d9d9d9", 0.3), 0, 0.45, 0, fan, false);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.3, 16), std("#cfcfcf", 0.3));
  fan.add(hub);
  const blades = new THREE.Group();
  fan.add(blades);
  for (let k = 0; k < 4; k++) { const b = box(2.6, 0.06, 0.5, std("#bfa27a", 0.6), 1.5, -0.05, 0, blades, true); b.parent!.remove(b); const pv = new THREE.Group(); pv.rotation.y = (k * Math.PI) / 2; pv.add(b); blades.add(pv); }

  // ── front wall: chalkboard, tray, clock, posters, flag-free banner
  const board = new THREE.Mesh(new THREE.PlaneGeometry(13, 4.6), std("#ffffff", 0.9, { map: chalkboard() }));
  board.position.set(1.2, 4.6, z0 + 0.06);
  room.add(board);
  const mBoardFrame = std("#ffffff", 0.6, { map: wood("#9a6a3c", "#6d4626") });
  box(13.4, 0.25, 0.2, mBoardFrame, 1.2, 6.95, z0 + 0.1, room);
  box(13.4, 0.25, 0.2, mBoardFrame, 1.2, 2.25, z0 + 0.1, room);
  box(0.25, 4.9, 0.2, mBoardFrame, -5.4, 4.6, z0 + 0.1, room);
  box(0.25, 4.9, 0.2, mBoardFrame, 7.8, 4.6, z0 + 0.1, room);
  box(13, 0.12, 0.5, mBoardFrame, 1.2, 2.18, z0 + 0.3, room);
  for (let k = 0; k < 5; k++) box(0.35, 0.09, 0.09, std(["#ffffff", "#ffe36a", "#8fd0ff", "#ffffff", "#ff9a9a"][k], 0.9), -3 + k * 0.6 + R() * 0.2, 2.3, z0 + 0.35, room);
  box(0.8, 0.22, 0.35, std("#3b3b3b"), 5.5, 2.36, z0 + 0.35, room);
  const clock = new THREE.Group();
  clock.position.set(-7.8, 6.6, z0 + 0.08);
  room.add(clock);
  const cf = new THREE.Mesh(new THREE.CircleGeometry(0.8, 40), std("#ffffff", 0.5, { map: clockFace() }));
  clock.add(cf);
  const hand = (len: number, wdt: number) => { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(wdt, len, 0.03), std("#1a1a1a")); m.position.y = len / 2; g.add(m); g.position.z = 0.03; clock.add(g); return g; };
  const hH = hand(0.42, 0.07), hM = hand(0.62, 0.05), hS = hand(0.66, 0.02);
  (hS.children[0] as THREE.Mesh).material = std("#d22");
  const pst = (kind: Parameters<typeof poster>[0], x: number, y: number, z: number, ry: number, s = 1) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.9 * s, 2.6 * s), std("#ffffff", 0.85, { map: poster(kind) })); m.position.set(x, y, z); m.rotation.y = ry; room.add(m); };
  pst("math", -8.6, 4.2, z0 + 0.07, 0, 0.9);
  pst("rules", 9.6, 4.6, z0 + 0.07, 0, 0.9);

  // teacher's desk with a mug, books, a globe, an apple
  const mDesk = std("#ffffff", 0.55, { map: wood("#a5703f", "#714722") });
  const tDesk = new THREE.Group();
  tDesk.position.set(-5.8, 0, z0 + 3.6);
  room.add(tDesk);
  box(4.6, 0.25, 2.2, mDesk, 0, 2.6, 0, tDesk);
  box(4.4, 2.4, 0.15, mDesk, 0, 1.3, 1.0, tDesk);
  for (const s of [-1, 1]) box(0.15, 2.4, 2.0, mDesk, s * 2.15, 1.3, 0, tDesk);
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.42, 16), std("#d94a4a", 0.4)); mug.position.set(1.4, 2.95, 0.2); mug.castShadow = true; tDesk.add(mug);
  for (let k = 0; k < 4; k++) box(1.2, 0.18, 0.85, std(["#2e86c1", "#c0392b", "#27ae60", "#f2c14e"][k]), -1.1 + R() * 0.1, 2.82 + k * 0.18, -0.2, tDesk);
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.45, 24, 16), std("#4f9be0", 0.5)); globe.position.set(0.2, 3.35, -0.4); globe.castShadow = true; tDesk.add(globe);
  box(0.06, 0.4, 0.06, std("#b08a3a", 0.3), 0.2, 2.9, -0.4, tDesk);
  const apple = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), std("#d6262e", 0.35)); apple.position.set(1.8, 2.9, -0.4); tDesk.add(apple);

  // ── right wall: door, cork board, coat hooks with backpacks
  const door = new THREE.Group(); door.position.set(x1 - 0.06, 0, -10); door.rotation.y = -Math.PI / 2; room.add(door);
  box(3, 6.4, 0.2, std("#ffffff", 0.6, { map: wood("#b9824c", "#8a5a30") }), 0, 3.2, 0, door);
  box(1.2, 1.6, 0.05, std("#cfe8ff", 0.1), 0.4, 4.6, 0.12, door);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), std("#c9a646", 0.3, { metalness: 0.8 })); knob.position.set(-1.1, 3.0, 0.2); door.add(knob);
  const cork = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 4), std("#ffffff", 0.95, { map: corkBoard() }));
  cork.position.set(x1 - 0.07, 4.9, -1);
  cork.rotation.y = -Math.PI / 2;
  room.add(cork);
  pst("map", x1 - 0.07, 4.8, 5.6, -Math.PI / 2, 1.2);
  pst("planets", x1 - 0.07, 4.8, 8.4, -Math.PI / 2, 1.0);
  const bagCols = ["#e74c3c", "#3498db", "#2ecc71", "#9b59b6", "#f1c40f"];
  for (let k = 0; k < 5; k++) {
    box(0.15, 0.15, 0.4, std("#888", 0.3), x1 - 0.15, 3.3, 2.2 + k * 0.9, room);
    const bag = box(0.6, 1.1, 0.75, std(bagCols[k]), x1 - 0.5, 2.6, 2.2 + k * 0.9, room);
    bag.rotation.z = 0.08;
  }

  // ── back wall: bookshelf + bin
  const shelf = new THREE.Group(); shelf.position.set(-5, 0, z1 - 0.7); room.add(shelf);
  const mShelf = std("#ffffff", 0.6, { map: wood("#c49562", "#8f6236") });
  for (const y of [0.2, 1.8, 3.4, 5.0]) box(6, 0.18, 1.1, mShelf, 0, y, 0, shelf);
  for (const x of [-3, 3]) box(0.18, 5.2, 1.1, mShelf, x, 2.6, 0, shelf);
  for (const y of [0.3, 1.9, 3.5]) { const sp = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.3), std("#ffffff", 0.8, { map: bookSpines() })); sp.position.set(0, y + 0.7, -0.05); sp.rotation.y = Math.PI; shelf.add(sp); }
  const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.42, 1.2, 16), std("#5a6f8a")); bin.position.set(2.4, 0.6, z1 - 1); bin.castShadow = true; room.add(bin);

  // ── THE PILLAR (back right)
  const mPillar = std("#efe6d0", 0.9);
  const pillar = box(PILLAR_W, h, PILLAR_W, mPillar, PILLAR[0], h / 2, PILLAR[1], room);
  box(PILLAR_W + 0.3, 0.5, PILLAR_W + 0.3, std("#7fa6a0", 0.8), PILLAR[0], 0.25, PILLAR[1], room);

  // ── desks + chairs, clutter
  const mChair = std("#3b6fb6", 0.5);
  const mMetal = std("#9aa0a8", 0.35, { metalness: 0.6 });
  const nbCols = ["#e74c3c", "#3498db", "#2ecc71", "#f39c12", "#9b59b6", "#1abc9c"];
  const deskGroups: THREE.Group[] = [];
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++) {
      if (c === 3 && r === 3) continue; // the corner by the pillar stays open
      const [x, z] = DESK(c, r);
      const d = new THREE.Group();
      d.position.set(x, 0, z);
      room.add(d);
      deskGroups.push(d);
      box(3.0, 0.18, 1.8, mDesk, 0, 2.05, -0.9, d);
      for (const [lx, lz] of [[-1.35, -1.65], [1.35, -1.65], [-1.35, -0.15], [1.35, -0.15]]) box(0.12, 2, 0.12, mMetal, lx, 1.0, lz, d);
      box(2.8, 0.5, 1.4, std("#8a6a48", 0.7), 0, 1.65, -1.0, d); // book box under the top
      // chair (behind the desk, the student faces the board = -z)
      box(1.6, 0.16, 1.5, mChair, 0, 1.0, 0.75, d);
      box(1.6, 1.5, 0.16, mChair, 0, 1.85, 1.5, d);
      for (const [lx, lz] of [[-0.7, 0.1], [0.7, 0.1], [-0.7, 1.4], [0.7, 1.4]]) box(0.1, 1.0, 0.1, mMetal, lx, 0.5, lz, d);
      // clutter
      const nb = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 1.15), std("#ffffff", 0.8, { map: notebook(nbCols[(c + r * 2) % nbCols.length]) }));
      nb.position.set(-0.5 + R() * 0.4, 2.17, -0.8);
      nb.rotation.y = (R() - 0.5) * 0.4;
      nb.castShadow = true;
      d.add(nb);
      if (R() > 0.4) { const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.8, 6), std(["#ffcc00", "#2d6cdf", "#e04040"][(c + r) % 3])); pen.rotation.z = Math.PI / 2; pen.rotation.y = R() * 2; pen.position.set(0.6, 2.18, -0.5); d.add(pen); }
      if (R() > 0.5) { const bt = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.7, 12), std("#bfe4ff", 0.1, { transparent: true, opacity: 0.75 })); bt.position.set(1.1, 2.48, -1.3); bt.castShadow = true; d.add(bt); }
      if (R() > 0.5) box(0.9, 0.28, 0.35, std(["#ff6f91", "#6fa8ff", "#7ee08a"][(c * r) % 3], 0.6), 0.6, 2.28, -1.4, d);
    }

  // ── students (all but the ones the story places itself)
  const reserved = new Set(["2,2", "2,1"]); // Arian (col 2,row 2) and Bardia in front (col 2,row 1)
  const students: { ch: ReturnType<typeof makeChar>; c: number; r: number; seed: number }[] = [];
  let li = 0;
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++) {
      if (reserved.has(`${c},${r}`) || (c === 3 && r === 3) || (c === 0 && r === 3)) continue;
      const ch = makeChar(STUDENT_LOOKS[li++ % STUDENT_LOOKS.length]);
      room.add(ch.root);
      students.push({ ch, c, r, seed: R() * 10 });
    }

  // ── light
  const hemi = new THREE.HemisphereLight("#fffaf0", "#a8977a", 1.0);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight("#fff1d6", 3.4);
  sun.position.set(x0 - 18, 20, -6);
  sun.target.position.set(2, 0, 2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -22; sun.shadow.camera.right = 22; sun.shadow.camera.top = 22; sun.shadow.camera.bottom = -22;
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 70;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);
  const fill = new THREE.PointLight("#ffe6c4", 30, 30, 1.6);
  fill.position.set(2, h - 1.5, 2);
  scene.add(fill);
  const frontFill = new THREE.PointLight("#fff4e0", 22, 26, 1.6);
  frontFill.position.set(0, h - 1.5, -9);
  scene.add(frontFill);

  // sun beams through the windows (soft additive slabs) + dust in them
  const beamMat = new THREE.MeshBasicMaterial({ color: "#fff3d0", transparent: true, opacity: 0.025, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  winZ.forEach((wz) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(14, winY1 - winY0, winW * 0.9), beamMat);
    b.position.set(x0 + 6, (winY0 + winY1) / 2 - 2.2, wz + 2.2);
    b.rotation.set(0, -0.32, -0.42);
    room.add(b);
  });
  const N = 500;
  const dustPos = new Float32Array(N * 3), dustSeed = new Float32Array(N);
  for (let i = 0; i < N; i++) { dustPos[i * 3] = x0 + 1 + R() * 14; dustPos[i * 3 + 1] = 0.5 + R() * 7.5; dustPos[i * 3 + 2] = z0 + 2 + R() * (D - 4); dustSeed[i] = R() * 100; }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos.slice(), 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: "#fff6dc", size: 0.06, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending }));
  room.add(dust);

  // ── post
  const composer = new EffectComposer(gl, { frameBufferType: THREE.HalfFloatType, multisampling: 4 });
  composer.addPass(new RenderPass(scene, camera));
  const dof = new DepthOfFieldEffect(camera, { worldFocusDistance: 14, worldFocusRange: 10, bokehScale: 0, resolutionScale: 0.6 });
  const bloom = new BloomEffect({ mipmapBlur: true, luminanceThreshold: 0.82, luminanceSmoothing: 0.25, intensity: 0.7, radius: 0.7 });
  composer.addPass(new EffectPass(camera, bloom, new HueSaturationEffect({ saturation: 0.18 }), new BrightnessContrastEffect({ contrast: 0.12, brightness: -0.02 }), new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }), new VignetteEffect({ darkness: 0.42, offset: 0.32 }), new SMAAEffect()));

  /** ambient life at time t: clock, fan, dust drift, students breathing / writing / looking around */
  const update = (t: number) => {
    const sec = 9 * 3600 + 58 * 60 + 10 + t;
    hS.rotation.z = -((sec % 60) / 60) * Math.PI * 2;
    hM.rotation.z = -(((sec / 60) % 60) / 60) * Math.PI * 2;
    hH.rotation.z = -(((sec / 3600) % 12) / 12) * Math.PI * 2;
    blades.rotation.y = t * 3.2;
    const p = dustGeo.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < N; i++) {
      const s = dustSeed[i];
      p.setXYZ(i, dustPos[i * 3] + Math.sin(t * 0.3 + s) * 0.4, dustPos[i * 3 + 1] + Math.sin(t * 0.21 + s * 2) * 0.3 + ((t * 0.05 + s) % 1) * 0.2, dustPos[i * 3 + 2] + Math.cos(t * 0.25 + s) * 0.4);
    }
    p.needsUpdate = true;
    for (const s of students) {
      const [x, z] = DESK(s.c, s.r);
      const writing = Math.sin(t * 0.7 + s.seed) > 0.1;
      const look = Math.sin(t * 0.35 + s.seed * 3);
      s.ch.pose({
        x, y: 0, z: z + 0.55, rotY: Math.PI, ...SIT,
        lean: writing ? -0.28 : -0.05, head: [writing ? 0.35 : 0, look > 0.6 ? 0.5 : look < -0.7 ? -0.45 : 0, 0],
        armL: [-1.1, 0.1, 0.9], armR: [writing ? -1.25 + Math.sin(t * 9 + s.seed) * 0.05 : -1.0, -0.1, writing ? 1.0 : 0.6],
      });
      s.ch.face({ blink: (t + s.seed) % 3.4 < 0.12 ? 1 : 0, talk: 0, mood: "neutral", lookX: look * 0.6 });
    }
  };

  return { room, students, pillar, door, composer, dof, bloom, update, sun, setStudents: (fn: (s: (typeof students)[number], t: number) => void) => fn };
}
export type World = ReturnType<typeof buildWorld>;
