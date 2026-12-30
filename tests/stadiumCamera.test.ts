import { describe, expect, it } from "vitest";
import { StadiumCamera, STADIUM_FOV } from "@/components/explore/stadiumCamera";
import { viewpoints } from "@/components/explore/viewpoints";

const desktop = { width: 1440, height: 900 };
const phone = { width: 390, height: 844 };
const player = { across: 0, depth: 0, height: 1.63, nearest: 0.68 };
const base = {
  x: 0,
  z: 0,
  orbit: 0,
  pan: 0.22,
  d: 1.14,
  h: 1.665,
  target: 1.536,
};

describe("stadium camera controls", () => {
  for (const gate of viewpoints) {
    if (!gate.close) continue;
    for (const [layout, size] of [
      ["desktop", desktop],
      ["portrait", phone],
    ] as const) {
      it(`frames the ${gate.label} at street level on ${layout} and retraces the approach`, () => {
        const camera = new StadiumCamera();
        const shot = gate[layout];
        const read = () =>
          camera.frame(
            {
              ...shot,
              d: shot.distance,
              h: shot.height,
              orbit: shot.yaw,
              pan: 0,
            },
            player,
            size,
            true,
            true,
            1,
            gate.close,
          );
        const start = read();
        camera.adjust(-240, 0, 0);
        const middle = read();
        camera.adjust(-5000, 0, 0);
        const nearest = read();
        expect(nearest.x).toBeCloseTo(gate.close!.x);
        expect(nearest.z).toBeCloseTo(gate.close!.z);
        expect(nearest.cameraY).toBeGreaterThan(3);
        expect(nearest.cameraY).toBeLessThan(6);
        camera.reset();
        expect(read()).toEqual(start);
        camera.adjust(-240, 0, 0);
        expect(read()).toEqual(middle);
        camera.adjust(240, 0, 0);
        expect(read()).toEqual(start);
      });
    }
  }

  it("keeps the original tracking shot and follows the same path in reverse", () => {
    const camera = new StadiumCamera();
    const sample = () => camera.frame(base, player, desktop, false, false);
    const home = sample();
    expect(home.cameraX).toBeCloseTo(base.d * base.pan);
    expect(home.cameraZ).toBeCloseTo(base.d);
    expect(home.cameraY).toBeCloseTo(base.h);
    camera.adjust(250, 0, 0);
    const full = sample();
    expect(full.cameraZ).toBeGreaterThan(3);
    camera.adjust(800, 0, 0);
    expect(sample().cameraY).toBeGreaterThan(20);
    camera.adjust(-800, 0, 0);
    expect(sample()).toEqual(full);
    camera.adjust(-250, 0, 0);
    expect(sample()).toEqual(home);
  });

  it("bounds extreme input and can reverse immediately at each limit", () => {
    const camera = new StadiumCamera();
    const sample = () => camera.frame(base, player, desktop, false, false);
    const home = sample();
    camera.adjust(-5000, 0, 0);
    const close = sample();
    expect(close.cameraZ).toBeGreaterThan(0.6);
    camera.adjust(100, 0, 0);
    expect(sample().cameraZ).toBeGreaterThan(close.cameraZ);
    camera.adjust(5000, 0, 0);
    expect(sample().cameraY).toBeGreaterThan(140);
    camera.adjust(-100, 0, 0);
    expect(sample().cameraY).toBeLessThan(170);
    camera.adjust(0, 1.2, -8);
    expect(sample().cameraY).toBeGreaterThan(0);
    camera.reset();
    expect(sample()).toEqual(home);
  });

  it("orbits around the player and follows a selected project board on approach", () => {
    const camera = new StadiumCamera();
    const shot = {
      ...base,
      x: -12,
      z: -30,
      d: 9,
      h: 3.5,
      target: 1.02,
      pan: 0,
    };
    const sign = {
      across: 3.45,
      depth: 8,
      height: 2.15,
      nearest: 4.1,
      board: { width: 3.43, height: 1 },
    };
    const sample = () => camera.frame(shot, sign, phone, false, false);
    sample();
    camera.adjust(0, Math.PI / 2, 0.4);
    const side = sample();
    expect(side.cameraX).toBeGreaterThan(shot.x);
    expect(side.cameraZ).toBeCloseTo(shot.z);
    expect(side.cameraY).toBeGreaterThan(shot.h);
    camera.reset();
    camera.adjust(-3000, 0, 0);
    const front = sample();
    expect(front.x).toBeCloseTo(shot.x + sign.across);
    const depth = front.cameraZ - (shot.z - sign.depth);
    const visibleWidth =
      (2 * depth * Math.tan((STADIUM_FOV * Math.PI) / 360) * phone.width) /
      phone.height;
    expect(visibleWidth).toBeGreaterThan(sign.board.width);
  });
});
