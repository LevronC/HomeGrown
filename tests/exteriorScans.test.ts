import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { readFile } from "node:fs/promises";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { scanFleetGeometry } from "@/components/stadium/exterior/scanFleet";
import {
  routeAt,
  supporterFiles,
} from "@/components/stadium/exterior/supporters";

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
async function readScan(name: string) {
  const bytes = await readFile("public/scans/" + name + ".glb");
  return loader.parseAsync(Uint8Array.from(bytes).buffer, "");
}

describe("gate close-ups", () => {
  // Decode the actual meshes and animation data. Only browser bitmap
  // creation is stubbed in Node. check-explore renders the textures in WebGL.
  beforeAll(() => {
    vi.stubGlobal("self", globalThis);
    vi.stubGlobal("createImageBitmap", async () => ({ width: 1, height: 1 }));
  });
  afterAll(() => vi.unstubAllGlobals());

  it.each(supporterFiles)(
    "has a complete animated rig for %s",
    async (file) => {
      const { scene, animations } = await readScan(file);
      const character = scene.getObjectByProperty(
        "isSkinnedMesh",
        true,
      ) as T.SkinnedMesh;
      const joints = character.skeleton.bones.map((b) => b.name);
      expect(
        joints.filter((n) => /foot_[lr]_0|LeftFoot_0|RightFoot_0/i.test(n)),
      ).toHaveLength(2);
      expect(
        joints.filter((n) => /hand_[lr]_0|LeftHand_0|RightHand_0/i.test(n)),
      ).toHaveLength(2);
      expect(joints.some((n) => /hips?_0/i.test(n))).toBe(true);
      expect(joints.some((n) => /head_0/i.test(n))).toBe(true);
      expect(animations.length).toBeGreaterThan(0);
      const mixer = new T.AnimationMixer(scene);
      for (const clip of animations) {
        mixer.clipAction(clip).play();
        mixer.setTime(clip.duration * 0.33);
        scene.updateMatrixWorld(true);
        const box = new T.Box3().setFromObject(scene, true);
        expect(Math.abs(box.min.y)).toBeLessThan(0.06);
        expect(box.max.y).toBeGreaterThan(1.45);
        expect(box.max.y).toBeLessThan(2);
        mixer.stopAllAction();
      }
    },
  );

  it.each(["wagon", "cabrio", "camper", "roadster"])(
    "keeps %s within its road or parking space",
    async (file) => {
      const { scene } = await readScan(file);
      let bounds: T.Box3;
      if (file === "wagon" || file === "cabrio") {
        const mesh = scanFleetGeometry(scene, file);
        mesh.computeBoundingBox();
        bounds = mesh.boundingBox!;
        const ids = mesh.getAttribute("surface");
        const axles = new Set<number>();
        for (let i = 0; i < ids.count; i++)
          if (ids.getY(i)) axles.add(ids.getY(i));
        expect(axles.size).toBe(2);
        mesh.dispose();
      } else bounds = new T.Box3().setFromObject(scene, true);
      expect(bounds.min.y).toBeCloseTo(0, 3);
      expect(bounds.max.x - bounds.min.x).toBeLessThan(2.26);
      expect(bounds.max.z - bounds.min.z).toBeLessThan(4.69);
    },
  );

  it("turns without skipping a step or changing which way a fan faces", () => {
    const g = {
      x: 4,
      z: 98,
      yaw: Math.PI / 2,
      run: 3,
      speed: 1.17,
      phase: 0,
      scale: 1,
      elevation: 0,
    };
    const old = routeAt(g, 0, new T.Vector4()),
      p = new T.Vector4();
    let largestStep = 0,
      largestSlip = 0;
    for (let frame = 1; frame <= 60 * 35; frame++) {
      routeAt(g, frame / 60, p);
      const dx = p.x - old.x,
        dz = p.y - old.y;
      largestStep = Math.max(largestStep, Math.hypot(dx, dz));
      largestSlip = Math.max(
        largestSlip,
        Math.abs(p.w - old.w - (dx * Math.sin(p.z) + dz * Math.cos(p.z))),
      );
      old.copy(p);
    }
    expect(largestStep).toBeLessThan(0.023);
    expect(largestSlip).toBeLessThan(0.00001);
  });
});
