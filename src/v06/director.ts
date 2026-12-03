// v06 · the film: voice lines placed on a timeline, characters acting on them, one camera move per shot.
// Story: Arian's theory (the teacher only calls who he sees) → plan 1 the book (upside down) → plan 2 behind Bardia
// (who jumps up) → plan 3 the pillar → the teacher walks… «آرین. بیا پای تخته.» → «ستون که کتونی نمی‌پوشه.»
import * as THREE from "three";
import { makeChar, SIT, walk, type Face, type Pose } from "./chars";
import DURS from "./durs.json";
import ENV from "./env.json";
import { canvasTex } from "./textures";
import { ARIAN, BARDIA, buildWorld, DESK, PILLAR, SABOURI } from "./world";

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ramp = (t: number, a: number, b: number) => (b <= a ? (t >= b ? 1 : 0) : clamp((t - a) / (b - a)));
const ease = (u: number) => u * u * (3 - 2 * u);
const er = (t: number, a: number, b: number) => ease(ramp(t, a, b));
const mix = (a: number, b: number, u: number) => a + (b - a) * u;
const noise = (x: number, s = 0) => Math.sin(x * 1.7 + s) * 0.6 + Math.sin(x * 3.1 + s * 2.3) * 0.4;

type LineId = keyof typeof DURS;
export const WHO: Record<LineId, "N" | "S" | "R" | "B"> = { n1: "N", n2: "N", n3: "N", n4: "N", n5: "N", s1: "S", s2: "S", s3: "S", s4: "S", r1: "R", r2: "R", b1: "B" };
/** when each line starts (film seconds) */
export const AT: Record<LineId, number> = { n1: 0.35, s1: 5.9, n2: 9.6, r1: 15.4, s2: 16.9, n3: 19.7, b1: 23.1, n4: 26.7, s3: 35.3, r2: 37.5, s4: 39.3, n5: 42.2 };
export const END = (k: LineId) => AT[k] + DURS[k];
export const FILM_DUR = END("n5") + 4.6;
export const TEXT: Record<LineId, string> = {
  n1: "آرین یه تئوری داشت: معلم فقط کسی رو صدا می‌زنه که ببینه.",
  s1: "خب… کی میاد پای تخته؟",
  n2: "نقشه‌ی یک: نامرئی شدن پشت کتاب.",
  r1: "جواب داد!",
  s2: "آرین… کتابت برعکسه.",
  n3: "نقشه‌ی دو: پشت درسخون کلاس.",
  b1: "آقا! من! من!",
  n4: "نقشه‌ی سه: ستون. هیچ معلمی تا حالا به ستون نگاه نکرده.",
  s3: "آرین. بیا پای تخته.",
  r2: "از کجا فهمیدین؟!",
  s4: "ستون که کتونی نمی‌پوشه.",
  n5: "نتیجه‌ی تحقیقات آرین: معلم‌ها همه‌چی رو می‌بینن… مخصوصاً وقتی قایم می‌شی.",
};
/** mouth opening of speaker `who` at t, from the line's loudness */
export const talkOf = (t: number, who: string) => {
  for (const k of Object.keys(AT) as LineId[]) {
    if (WHO[k] !== who) continue;
    const u = t - AT[k];
    if (u < 0 || u > DURS[k]) continue;
    const e = (ENV as Record<string, number[]>)[k];
    return e[Math.min(e.length - 1, Math.floor(u * 50))] ?? 0;
  }
  return 0;
};

// beats
const B = {
  turn: 5.4, freeze: END("s1") + 0.05, book: AT.n2 + 0.9, sweep0: END("n2") + 0.15, sweep1: AT.r1 - 0.1,
  shrink: AT.n3 + 0.4, stand: AT.b1 - 0.15, dive: END("b1") + 0.1, crawl0: AT.n4 + 0.3, crawl1: AT.n4 + 4.0, hide: AT.n4 + 4.6,
  walk0: END("n4") + 0.2, walk1: AT.s3 - 0.3, look: AT.s3 - 0.2, reveal: AT.s4 + 1.0, board: END("s4") + 0.45, card: END("n5") - 0.2,
};
export const BEATS = B;

export function buildDirector(gl: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.PerspectiveCamera) {
  const W = buildWorld(gl, scene, cam);
  const arian = makeChar(ARIAN), bardia = makeChar(BARDIA), teacher = makeChar(SABOURI);
  scene.add(arian.root, bardia.root, teacher.root);
  const [ax, az] = DESK(2, 2), [bx, bz] = DESK(2, 1);
  const seatA = az + 0.55, seatB = bz + 0.55;

  // props: the math book (its cover drawn so it reads upside down), the teacher's clipboard, chalk
  const cover = canvasTex(256, 340, (g, w, h) => {
    g.fillStyle = "#2a6fd6"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#ffd23a"; g.fillRect(0, 0, w, 70);
    g.fillStyle = "#fff"; g.font = "bold 120px Arial"; g.textAlign = "center"; g.fillText("√x", w / 2, 230);
    g.fillStyle = "#ff6a6a"; g.beginPath(); g.moveTo(40, 310); g.lineTo(120, 260); g.lineTo(200, 310); g.fill();
  });
  const mCover = new THREE.MeshStandardMaterial({ map: cover, roughness: 0.6 });
  const book = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.2, 0.22), [new THREE.MeshStandardMaterial({ color: "#f4efe2" }), new THREE.MeshStandardMaterial({ color: "#f4efe2" }), new THREE.MeshStandardMaterial({ color: "#f4efe2" }), new THREE.MeshStandardMaterial({ color: "#f4efe2" }), mCover, new THREE.MeshStandardMaterial({ color: "#2a6fd6" })]);
  book.castShadow = true;
  scene.add(book);
  const clip = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.6, 0.08), new THREE.MeshStandardMaterial({ color: "#8a5a2b" }));
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.3), new THREE.MeshStandardMaterial({ color: "#fbfbf6" }));
  paper.position.z = 0.05;
  clip.add(paper);
  scene.add(clip);
  const chalk = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.45, 8), new THREE.MeshStandardMaterial({ color: "#ffffff" }));
  scene.add(chalk);

  const tmp = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), line = new THREE.Line3(), cp = new THREE.Vector3();
  const shot = (pos: [number, number, number], look: [number, number, number], fov: number, focus?: number) => {
    cam.position.set(...pos);
    cam.fov = fov;
    cam.updateProjectionMatrix();
    cam.lookAt(...look);
    a.set(...pos);
    b.set(...look);
    line.set(a, b);
    const L = a.distanceTo(b);
    for (const s of W.students) {
      s.ch.root.getWorldPosition(tmp);
      tmp.y += 4.2;
      line.closestPointToPoint(tmp, true, cp);
      s.ch.root.visible = !(tmp.distanceTo(cp) < 2.6 && a.distanceTo(cp) / Math.max(0.001, L) < 0.92) && tmp.distanceTo(a) > 4.5;
    }
    W.dof.cocMaterial.worldFocusDistance = focus ?? L;
  };
  /** camera between two set-ups (pos, look, fov) */
  const move = (t: number, t0: number, t1: number, p0: [number, number, number], l0: [number, number, number], p1: [number, number, number], l1: [number, number, number], f0: number, f1 = f0) => {
    const u = er(t, t0, t1);
    const hand = 0.04;
    shot([mix(p0[0], p1[0], u) + noise(t * 0.7) * hand, mix(p0[1], p1[1], u) + noise(t * 0.6, 3) * hand, mix(p0[2], p1[2], u)], [mix(l0[0], l1[0], u), mix(l0[1], l1[1], u), mix(l0[2], l1[2], u)], mix(f0, f1, u));
  };
  const blink = (t: number, o: number) => ((t + o) % 3.4 < 0.12 ? 1 : 0);

  const update = (t: number) => {
    W.update(t);
    const frozen = t > B.freeze && t < B.freeze + 0.9;

    // ── the class reacts: freeze on «کی میاد پای تخته؟», laugh at the end
    if (frozen || t > B.board + 2.5) {
      for (const s of W.students) {
        const [x, z] = DESK(s.c, s.r);
        const laugh = t > B.board + 2.5;
        s.ch.pose({ x, y: laugh ? Math.abs(Math.sin(t * 9 + s.seed)) * 0.08 : 0, z: z + 0.55, rotY: Math.PI, ...SIT, lean: laugh ? 0.15 : 0.02, head: [laugh ? -0.2 : 0, laugh ? 0.3 * Math.sin(s.seed) : 0, 0], armL: laugh ? [-0.3, 0.3, 1.7] : [0, 0.1, 0], armR: laugh ? [-0.3, -0.3, 1.7] : [0, -0.1, 0] });
        s.ch.face({ blink: 0, talk: laugh ? 0.6 + 0.4 * Math.abs(Math.sin(t * 12 + s.seed)) : 0, mood: laugh ? "grin" : "shock" });
      }
    }

    // ── the teacher
    let tp: Pose, tf: Face;
    const tTalk = talkOf(t, "S");
    const turned = er(t, B.turn, B.turn + 0.7);
    if (t < B.walk0) {
      // at the board: writing (back to class), then turns to the class and stays
      const writing = 1 - turned;
      tp = { x: -0.5, y: 0, z: -11.4, rotY: mix(Math.PI, 0.05, turned), armR: writing > 0.5 ? [-2.4 + Math.sin(t * 6) * 0.15, -0.2, 0.4] : [-0.4, 0.1, 1.5], armL: [-0.2, 0, 0.6], head: [0, t > B.sweep0 && t < B.sweep1 ? mix(0.6, -0.6, er(t, B.sweep0, B.sweep1)) : t > AT.s2 && t < END("s2") ? -0.25 : 0, 0] };
      tf = { blink: blink(t, 0.4), talk: tTalk, mood: t > AT.s2 - 0.3 && t < END("s2") + 0.5 ? "deadpan" : t > B.freeze - 3 ? "stern" : "neutral", lookX: t > AT.s2 ? -0.5 : 0 };
    } else if (t < B.board) {
      // walks slowly down the right aisle reading the list, stops, turns his head to the pillar
      const u = er(t, B.walk0, B.walk1);
      const walking = t > B.walk0 && t < B.walk1 ? 1 : 0;
      const w = walk((t - B.walk0) * 4.2, walking * 0.6);
      const look = er(t, B.look, B.look + 0.6);
      tp = { x: 5.4, y: w.bob, z: mix(-9.5, 1.5, u), rotY: 0.0, armL: [-1.2, 0.2, 1.3], armR: w.armR, legL: w.legL, legR: w.legR, head: [0.1 * (1 - look), 0.95 * look, 0] };
      tf = { blink: blink(t, 0.4), talk: tTalk, mood: t > AT.s4 - 0.2 ? "deadpan" : look > 0.5 ? "sly" : "stern", lookX: look * 0.9 };
    } else {
      // by the board, arms crossed, watching Arian
      tp = { x: -6.0, y: 0, z: -10.4, rotY: 0.6, armL: [-1.3, -0.6, 1.9], armR: [-1.3, 0.6, 1.9], head: [0, 0.5, 0] };
      tf = { blink: blink(t, 0.4), talk: tTalk, mood: "sly", lookX: 0.6 };
    }
    teacher.pose(tp);
    teacher.face(tf);
    // clipboard in the teacher's left hand while walking
    clip.visible = t > B.walk0 - 0.2 && t < B.board;
    clip.position.set(5.4 - 0.9, 4.6, mix(-9.5, 1.5, er(t, B.walk0, B.walk1)) + 1.6);
    clip.rotation.set(-0.9, 0, 0);

    // ── Bardia: eager, then jumps up with his hand high
    const up = er(t, B.stand, B.stand + 0.35);
    const sitBack = er(t, END("b1") + 1.5, END("b1") + 2.3);
    const st = up * (1 - sitBack);
    bardia.pose({
      x: bx, y: 0, z: seatB, rotY: Math.PI, crouch: mix(SIT.crouch, 0, st), legL: [mix(-1.57, 0, st), mix(1.57, 0, st)], legR: [mix(-1.57, 0, st), mix(1.57, 0, st)],
      lean: -0.05, armL: [-1.0, 0.1, 0.7], armR: st > 0.1 ? [-3.0 + Math.sin(t * 14) * 0.08 * st, -0.1, 0.1] : [-1.0, -0.1, 0.6], head: [-0.15 * st, 0, 0],
    });
    bardia.face({ blink: blink(t, 1.1), talk: talkOf(t, "B"), mood: st > 0.1 ? "eager" : t > B.freeze && t < B.freeze + 0.9 ? "shock" : "smile" });

    // ── Arian
    const rTalk = talkOf(t, "R");
    let ap: Pose, af: Face;
    if (t < B.dive) {
      const bookUp = er(t, B.book, B.book + 0.4) * (1 - er(t, END("s2") - 0.2, END("s2") + 0.3));
      const shrink = er(t, B.shrink, B.shrink + 0.8);
      ap = {
        x: ax, y: 0, z: seatA, rotY: Math.PI, crouch: SIT.crouch + 0.25 * shrink, legL: SIT.legL, legR: SIT.legR,
        lean: mix(0.08, -0.55, shrink), tilt: 0.25 * shrink,
        armL: bookUp > 0.05 ? [-1.7 * bookUp - 1.0 * (1 - bookUp), 0.35, 1.2] : [-1.2, 0.2, 1.3], armR: bookUp > 0.05 ? [-1.7 * bookUp - 1.0 * (1 - bookUp), -0.35, 1.2] : [-1.2, -0.2, 1.3],
        head: [0.2 * shrink, t > B.freeze ? 0 : 0.2, 0],
      };
      const mood: Face["mood"] = t < B.turn ? "sly" : t < B.book ? "worried" : t < AT.r1 + 1.3 ? "sly" : t < END("s2") + 0.4 ? "shock" : t < B.stand + 0.2 ? "worried" : "shock";
      af = { blink: blink(t, 0), talk: rTalk, mood, lookX: t > B.stand ? 0 : -0.3 };
      book.visible = bookUp > 0.02;
      // the book in front of his face, upside down (rotated 180° on its face)
      book.position.set(ax, mix(2.6, 4.25, bookUp), seatA - 1.75);
      book.rotation.set(0, 0, Math.PI + Math.sin(t * 5) * 0.03);
    } else if (t < B.hide) {
      book.visible = false;
      // dives under the desk, then crawls: down the right aisle to the back, behind the pillar
      const dive = er(t, B.dive, B.dive + 0.5);
      const cu = ramp(t, B.crawl0, B.crawl1);
      const path: [number, number][] = [[ax, seatA - 0.8], [ax + 2.6, seatA - 0.4], [ax + 2.7, 8.5], [PILLAR[0] - 3.2, PILLAR[1] + 2.6], [PILLAR[0] - 0.5, PILLAR[1] + 2.6]];
      const seg = Math.min(path.length - 2, Math.floor(cu * (path.length - 1)));
      const su = cu * (path.length - 1) - seg;
      const [x0, z0] = path[seg], [x1, z1] = path[seg + 1];
      const heading = Math.atan2(x1 - x0, z1 - z0);
      const c = (t - B.crawl0) * 9;
      const crawling = t > B.crawl0 && t < B.crawl1 ? 1 : 0;
      ap = {
        x: mix(x0, x1, su), y: 0, z: mix(z0, z1, su), rotY: t < B.crawl0 ? Math.PI : heading, crouch: mix(SIT.crouch, 1.15, dive),
        lean: mix(0, 1.35, dive), legL: [mix(-1.57, -1.5, dive) + Math.sin(c) * 0.25 * crawling, mix(1.57, 1.6, dive)], legR: [mix(-1.57, -1.5, dive) - Math.sin(c) * 0.25 * crawling, mix(1.57, 1.6, dive)],
        armL: [mix(-1.2, -1.45, dive) - Math.sin(c) * 0.3 * crawling, 0.1, 0.1], armR: [mix(-1.2, -1.45, dive) + Math.sin(c) * 0.3 * crawling, -0.1, 0.1], head: [-1.0 * dive, 0, 0],
      };
      af = { blink: blink(t, 0), talk: rTalk, mood: t < B.crawl1 ? "scared" : "sly", lookX: 0.4 };
    } else if (t < B.board) {
      book.visible = false;
      // sitting on the floor behind the pillar, knees up, sneakers sticking out past its edge
      const caught = t > AT.s3 + 0.3;
      ap = { x: PILLAR[0] - 0.5, y: 0, z: PILLAR[1] + 2.6, rotY: -Math.PI / 2, crouch: 1.6, legL: [-1.52, 0.02], legR: [-1.45, 0.15], lean: -0.1, armL: [0.05, 0, 0.1], armR: [0.05, 0, 0.1], head: [0, caught ? -0.5 : 0.2, 0] };
      af = { blink: caught ? 0 : blink(t, 0), talk: rTalk, mood: caught ? "shock" : "sly", lookX: caught ? -0.6 : 0.2 };
    } else {
      book.visible = false;
      // at the board, chalk trembling
      const turnU = er(t, B.board + 5.2, B.board + 5.8);
      ap = { x: -0.3, y: 0, z: -11.6, rotY: mix(Math.PI - 0.15, 0.55, turnU), armR: [-2.2 + Math.sin(t * 38) * 0.04, -0.15, 0.5], armL: [0.1, 0, 0.3], head: [0.1, 0.35 * er(t, B.board + 1.5, B.board + 2.0) * (1 - turnU), 0], lean: 0.05 };
      af = { blink: blink(t, 0), talk: rTalk, mood: turnU > 0.5 ? "worried" : "scared", lookX: turnU > 0.5 ? 0 : 0.6 };
    }
    arian.pose(ap);
    arian.face(af);
    chalk.visible = t > B.board;
    chalk.position.set(0.9, 5.9, -12.8);
    chalk.rotation.set(0.4, 0, 0.8 + Math.sin(t * 38) * 0.03);

    // ── cameras (one move per shot) — distances for 6-unit-tall characters
    const A_HEAD: [number, number, number] = [ax, 4.0, seatA];
    const T_Z = t < B.walk0 ? -11.4 : mix(-9.5, 1.5, er(t, B.walk0, B.walk1));
    const T_HEAD: [number, number, number] = t < B.walk0 ? [-0.5, 5.3, -11.4] : [5.4, 5.4, T_Z];
    const feet: [number, number, number] = [PILLAR[0] - 2.4, 0.5, PILLAR[1] + 2.6];
    const midAB = (seatA + seatB) / 2;
    if (t < 2.7) move(t, 0, 2.7, [10.5, 8.6, 20.5], [-1, 3.4, -5], [8.5, 7.6, 16.5], [-1, 3.6, -6], 46, 42); // the room
    else if (t < B.turn) move(t, 2.7, B.turn, [ax + 2.6, 4.9, seatA - 7.2], A_HEAD, [ax + 2.0, 4.8, seatA - 6.0], A_HEAD, 34); // Arian, sly: the theory
    else if (t < B.freeze) move(t, B.turn, B.freeze, [0.6, 5.6, -2.4], T_HEAD, [0.4, 5.5, -3.6], T_HEAD, 34); // the teacher turns
    else if (t < AT.n2) move(t, B.freeze, AT.n2, [-0.5, 7.4, -11.0], [2, 3.0, 5], [-0.5, 7.6, -10.6], [2, 2.8, 5], 56); // the class freezes
    else if (t < B.sweep0) move(t, AT.n2, B.sweep0, [ax - 2.8, 4.8, seatA - 9.5], A_HEAD, [ax - 2.2, 4.8, seatA - 8.0], A_HEAD, 36); // plan 1: the book
    else if (t < B.sweep1) move(t, B.sweep0, B.sweep1, [-0.4, 6.2, -10.6], [-8, 3.6, 4], [-0.4, 6.2, -10.6], [9, 3.6, 4], 50); // the teacher's eyes sweep past
    else if (t < AT.s2) move(t, B.sweep1, AT.s2, [ax + 5.6, 4.6, seatA - 3.4], [ax, 4.5, seatA - 1.0], [ax + 5.0, 4.6, seatA - 3.0], [ax, 4.5, seatA - 1.0], 38); // «جواب داد!» (side: face behind the book)
    else if (t < AT.n3) move(t, AT.s2, AT.n3, [0.2, 5.5, -4.4], T_HEAD, [0.0, 5.4, -5.2], T_HEAD, 28); // «کتابت برعکسه»
    else if (t < B.dive) move(t, AT.n3, B.dive, [bx + 1.2, 5.0, bz - 9.5], [bx, 4.1, midAB], [bx + 0.8, 4.9, bz - 8.2], [bx, 4.4, midAB], 36); // plan 2: behind Bardia → he jumps up, Arian exposed
    else if (t < AT.n4 + 0.3) move(t, B.dive, AT.n4 + 0.3, [ax + 2.7, 1.5, seatA - 0.6], [ax, 1.2, seatA - 0.8], [ax + 2.6, 1.4, seatA - 0.4], [ax, 1.1, seatA - 0.8], 64); // under the desk (from behind-side, floor level)
    else if (t < AT.n4 + 2.0) { const p = arian.root.position; shot([ax + 2.7, 2.0, 10.5], [p.x, 1.2, p.z], 42); } // crawling toward the camera
    else if (t < B.walk0) move(t, AT.n4 + 2.0, B.walk0, [5.2, 2.6, -3.0], [PILLAR[0] - 0.5, 4.2, PILLAR[1]], [5.3, 2.8, -1.6], [PILLAR[0] - 0.5, 4.6, PILLAR[1]], 56); // «ستون.» low and heroic
    else if (t < B.look) shot([5.4 + noise(t, 1) * 0.05, 3.2, T_Z + 9.5], [5.4, 4.8, T_Z], 36); // the teacher walks… (in front of him, low)
    else if (t < AT.r2) move(t, B.look, AT.r2, [5.4 + 6.0, 5.6, T_Z + 6.6], T_HEAD, [5.4 + 5.4, 5.6, T_Z + 6.0], T_HEAD, 30); // «آرین. بیا پای تخته.»
    else if (t < AT.s4) move(t, AT.r2, AT.s4, [4.0, 8.4, -1.6], [PILLAR[0] - 1.0, 2.4, PILLAR[1] + 1.4], [4.2, 8.2, -0.9], [PILLAR[0] - 1.0, 2.2, PILLAR[1] + 1.4], 40); // the pillar talks (teacher's eyes)
    else if (t < B.reveal) move(t, AT.s4, B.reveal, [5.4 + 6.0, 5.6, T_Z + 6.6], T_HEAD, [5.4 + 5.2, 5.6, T_Z + 5.8], T_HEAD, 28); // «ستون که کتونی نمی‌پوشه.»
    else if (t < B.board) move(t, B.reveal, B.board, [5.0, 3.4, 2.6], [PILLAR[0] - 1.4, 1.2, PILLAR[1] + 1.8], [5.6, 1.5, 7.6], feet, 38); // the sneakers
    else if (t < B.board + 2.5) move(t, B.board, B.board + 2.5, [6.6, 5.0, -8.6], [-0.3, 4.8, -12], [5.6, 5.0, -9.2], [-0.3, 4.8, -12], 40); // at the board, chalk shaking
    else if (t < B.board + 5.2) move(t, B.board + 2.5, B.board + 5.2, [-0.5, 7.0, -12.2], [1, 3.2, 4], [-0.5, 7.2, -11.8], [1, 3.0, 4], 52); // the class laughs
    else move(t, B.board + 5.2, FILM_DUR, [4.2, 5.2, -6.2], [-0.3, 4.9, -11.6], [3.4, 5.2, -7.2], [-0.3, 4.9, -11.6], 36); // Arian looks back at us
  };
  return { update, render: () => W.composer.render() };
}
