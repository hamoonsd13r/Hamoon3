// v06 «کجا بشینیم که معلم صدامون نکنه؟» — blocky 3D classroom comedy, 1080×1920. The world is built once
// (world.ts), the director poses characters + camera for film time t, the composer renders (bloom, DOF, AgX, vignette).
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import React, { useLayoutEffect, useMemo } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { makeChar, SIT } from "./chars";
import { ARIAN, BARDIA, buildWorld, DESK, PILLAR, SABOURI } from "./world";

const ease = (u: number) => u * u * (3 - 2 * u);
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

function buildDirector(gl: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.PerspectiveCamera) {
  const W = buildWorld(gl, scene, cam);
  const arian = makeChar(ARIAN), bardia = makeChar(BARDIA), teacher = makeChar(SABOURI);
  scene.add(arian.root, bardia.root, teacher.root);
  const tmp = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), line = new THREE.Line3();
  const shot = (pos: [number, number, number], look: [number, number, number], fov: number, focus: number) => {
    cam.position.set(...pos);
    // hide extras that sit between the camera and the subject (or right in front of the lens)
    a.set(...pos);
    b.set(...look);
    line.set(a, b);
    for (const s of W.students) {
      s.ch.root.getWorldPosition(tmp);
      tmp.y += 4.2;
      const c = line.closestPointToPoint(tmp, true, new THREE.Vector3());
      const along = a.distanceTo(c) / Math.max(0.001, a.distanceTo(b));
      s.ch.root.visible = !(tmp.distanceTo(c) < 2.6 && along < 0.92) && tmp.distanceTo(a) > 2.5;
    }
    cam.fov = fov;
    cam.updateProjectionMatrix();
    cam.lookAt(...look);
    W.dof.cocMaterial.worldFocusDistance = focus;
  };
  const update = (t: number) => {
    W.update(t);
    const [ax, az] = DESK(2, 2), [bx, bz] = DESK(2, 1);
    const blink = (o: number) => ((t + o) % 3.2 < 0.12 ? 1 : 0);
    // LOOK TEST: three set-ups, one per second
    const k = Math.floor(t) % 3;
    teacher.pose({ x: -1, y: 0, z: -10.5, rotY: 0.15, head: [0, k === 0 ? 0.2 : 0, 0], armR: [-0.6, 0.2, 1.2], armL: [0, 0, 0.2] });
    teacher.face({ blink: blink(0.5), talk: 0, mood: k === 2 ? "deadpan" : "stern", lookX: k === 2 ? 0.8 : 0 });
    bardia.pose({ x: bx, y: 0, z: bz + 0.55, rotY: Math.PI, ...SIT, lean: -0.05, armL: [-1.1, 0.1, 0.9], armR: [-1.0, -0.1, 0.6] });
    bardia.face({ blink: blink(1.1), talk: 0, mood: "eager" });
    if (k < 2) {
      arian.pose({ x: ax, y: 0, z: az + 0.55, rotY: Math.PI, ...SIT, lean: 0.05, head: [0, 0.15, 0], armL: [-1.4, 0.2, 1.4], armR: [-1.4, -0.2, 1.4] });
      arian.face({ blink: blink(0), talk: 0, mood: k === 1 ? "worried" : "sly", lookX: -0.4 });
    } else {
      // hiding behind the pillar: crouched, back against it, sneakers sticking out
      // sitting on the floor behind the pillar, back to the back wall side, legs out past the pillar's edge
      arian.pose({ x: PILLAR[0] + 0.5, y: 0, z: PILLAR[1] + 1.55, rotY: -Math.PI / 2, crouch: 1.55, legL: [-1.5, 0.05], legR: [-1.4, 0.25], lean: -0.15, armL: [-0.4, 0.3, 1.6], armR: [-0.4, -0.3, 1.6], head: [0, 0.4, 0] });
      arian.face({ blink: 0, talk: 0, mood: "scared", lookX: 0.5 });
    }
    if (k === 0) shot([9.5, 8.5, 22], [-1, 3.2, -4], 46, 20); // wide from the back corner
    else if (k === 1) shot([ax + 2.7, 5.0, az - 6.5], [ax - 0.2, 3.9, az + 0.4], 36, 7.2); // close on Arian at his desk, from the aisle
    else shot([PILLAR[0] - 6.5, 3.6, PILLAR[1] - 8.5], [PILLAR[0] - 0.8, 1.6, PILLAR[1] + 0.9], 34, 10.8); // the teacher's view down the room: the pillar, two sneakers sticking out
  };
  return { update, render: () => W.composer.render() };
}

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

export type V06Props = { times?: number[] };
export const V06: React.FC<V06Props> = ({ times }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = times ? times[Math.min(frame, times.length - 1)] : frame / fps;
  return (
    <AbsoluteFill style={{ background: "#e9e2d2" }}>
      <ThreeCanvas width={width} height={height} gl={{ antialias: false, stencil: false, powerPreference: "high-performance" }} camera={{ fov: 40, near: 0.1, far: 200 }}>
        <Stage t={t} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
void ease;
void clamp;
