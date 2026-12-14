import { Mesh, Vector3 } from "three";
import { mouthInterior } from "../src/components/stadium/mouth";
import { expect, it } from "vitest";
import { headGeometry } from "../src/components/stadium/likeness";
import { facialShapes } from "../src/components/stadium/faceShapes";
import { facialMotion } from "../src/components/stadium/expression";

it("seals both lip edges at rest and separates them for a smile or breath", () => {
  const head = headGeometry();
  facialShapes(head);
  const { position, lipBand } = head.attributes;
  const seams = (band: number) =>
    Array.from({ length: position.count }, (_, i) => i).filter(
      (i) => lipBand.getX(i) === band,
    );
  const upper = seams(1),
    lower = seams(-1);
  expect(upper.length).toBeGreaterThan(10);
  expect(lower.length).toBe(upper.length);
  const target = head.morphAttributes.position!;
  for (const [i, a] of upper.entries()) {
    const b = lower[i];
    for (const attr of [
      position,
      ...target.filter((t) => !["open", "jaw"].includes(t.name)),
    ]) {
      expect(attr.getX(a)).toBeCloseTo(attr.getX(b), 7);
      expect(attr.getY(a)).toBeCloseTo(attr.getY(b), 7);
      expect(attr.getZ(a)).toBeCloseTo(attr.getZ(b), 7);
    }
    for (const attr of target.filter((t) => ["open", "jaw"].includes(t.name)))
      expect(attr.getY(a), attr.name).toBeGreaterThan(attr.getY(b));
  }
  head.dispose();
});

it("lifts the corners before opening, then closes before the cheeks relax", () => {
  const f = facialMotion();
  f.update(0.065, 0.065, 0, 0, true, 1);
  expect(f.uniforms.smile.value).toBeGreaterThan(0.1);
  expect(f.opening).toBe(0);
  for (let i = 0; i < 30; i++)
    f.update(0.065 + i / 60, 1 / 60, 0, 0, true, 1.4);
  expect(f.opening).toBeGreaterThan(0.9);
  for (let i = 0; i < 16; i++) f.update(1 + i / 60, 1 / 60, 0, 0, false, 3);
  expect(f.opening).toBeLessThan(f.uniforms.cheek.value);
});

it("moves the lower crowns with the jaw while keeping the upper arch fixed", () => {
  const mouth = mouthInterior();
  const tip = (name: string) => {
    const arch = mouth.root.getObjectByName(name) as Mesh;
    return arch.localToWorld(
      new Vector3().fromBufferAttribute(arch.geometry.attributes.position, 0),
    );
  };
  mouth.update(0, 0);
  expect(mouth.root.visible).toBe(false);
  const upper = tip("Upper teeth");
  const lower = tip("Lower teeth");
  mouth.update(0.95, 0.3);
  expect(mouth.root.visible).toBe(true);
  expect(tip("Upper teeth")).toEqual(upper);
  expect(tip("Lower teeth").y).toBeLessThan(lower.y);
  mouth.dispose();
});
