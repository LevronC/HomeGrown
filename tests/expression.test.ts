import { expect, it } from "vitest";
import { blinkAt, facialMotion } from "../src/components/stadium/expression";

it("closes the eyes briefly and opens them gradually", () => {
  expect(blinkAt(0)).toBe(0);
  expect(blinkAt(1.96)).toBe(1);
  expect(blinkAt(2.035)).toBeGreaterThan(0);
  expect(blinkAt(2.11)).toBe(0);
});
it("keeps a neutral rest, focuses during play and smiles after a goal", () => {
  const face = facialMotion();
  const { smile, focus, blink } = face.uniforms;
  face.update(0, 0, 0, 0, false, -1);
  expect(smile.value).toBe(0);
  face.update(1, 0.5, 1, 0, false, -1);
  expect(focus.value).toBeGreaterThan(0.95);
  face.update(1.96, 0.5, 0, 1, false, 0.07);
  expect(blink.value).toBe(0);
  expect(smile.value).toBe(0);
  face.update(3, 0.5, 0, 0, true, 1);
  expect(smile.value).toBeGreaterThan(0.9);
  face.update(5, 1, 0, 0, false, 3);
  expect(smile.value).toBeLessThan(0.01);
});

it("lets the eyes lead a glance and releases the cheeks after the smile", () => {
  const face = facialMotion();
  face.update(2, 0.05, 0, 0, false, -1);
  expect(face.uniforms.gaze.value).toBeGreaterThan(0.2);
  expect(Math.abs(face.headTurn)).toBeLessThan(0.02);
  for (let i = 0; i < 30; i++) face.update(3 + i / 60, 1 / 60, 0, 0, true, 1);
  const { smile, cheek } = face.uniforms;
  expect(smile.value).toBeGreaterThan(cheek.value);
  face.update(4, 0.08, 0, 0, false, 3);
  expect(cheek.value).toBeGreaterThan(smile.value);
});

it("keeps the lips closed at rest and the eyes still with a frozen clock", () => {
  const face = facialMotion();
  for (let i = 0; i < 500; i++) {
    face.update(i / 30, 1 / 30, 0, 0, false, -1);
    expect(face.uniforms.smile.value).toBeLessThan(0.15);
  }
  const frozen = facialMotion();
  frozen.update(0, 0, 0, 0, false, -1);
  expect(frozen.uniforms.blink.value).toBe(0);
  expect(frozen.headTurn).toBe(0);
});
