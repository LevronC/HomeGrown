import { describe, expect, it } from "vitest";
import {
  Traffic,
  lightPhase,
  type Driver,
} from "@/components/stadium/exterior/traffic";
import {
  vehicleGeometry,
  vehicleLengths,
  vehicleTypes,
} from "@/components/stadium/exterior/vehicles";

// Use the largest body in the fleet, including mirrors, even for hatchbacks.
// Project both oriented rectangles onto this driver's longitudinal and lateral axes.
const halfLength = vehicleLengths.pickup / 2;
const halfWidth = 1.13;
function separated(a: Driver, b: Driver) {
  const x = b.x - a.x,
    z = b.z - a.z;
  const c = Math.abs(Math.cos(a.yaw - b.yaw)),
    s = Math.abs(Math.sin(a.yaw - b.yaw));
  const right = x * Math.cos(a.yaw) - z * Math.sin(a.yaw);
  const ahead = x * Math.sin(a.yaw) + z * Math.cos(a.yaw);
  return (
    Math.abs(right) > halfWidth * (1 + c) + halfLength * s ||
    Math.abs(ahead) > halfLength * (1 + c) + halfWidth * s
  );
}

describe("DeLand traffic", () => {
  it.each(vehicleTypes)(
    "keeps the %s on its tyres and inside its simulated footprint at both detail levels",
    (kind) => {
      for (const detailed of [true, false]) {
        const mesh = vehicleGeometry(kind, detailed);
        mesh.computeBoundingBox();
        const { min, max } = mesh.boundingBox!;
        expect(min.y).toBeCloseTo(0, 5);
        expect(Math.max(-min.x, max.x)).toBeLessThanOrEqual(halfWidth + 0.0001);
        expect(Math.max(-min.z, max.z)).toBeLessThanOrEqual(
          vehicleLengths[kind] / 2 + 0.0001,
        );
        expect(max.z - min.z).toBeGreaterThan(vehicleLengths[kind] - 0.1);
        mesh.dispose();
      }
    },
  );
  it("keeps space between vehicles in queues and through turns", () => {
    const sim = new Traffic();
    const diameter = 2 * Math.hypot(halfLength, halfWidth);
    const turns = new Set<number>();
    for (let frame = 0; frame < 1800; frame++) {
      sim.update(1 / 15);
      for (const [i, a] of sim.cars.entries()) {
        if (
          a.index > 0 &&
          a.distance < 1 &&
          a.route[a.index - 1].road !== a.route[a.index].road &&
          !turns.has(a.id)
        ) {
          expect(a.indicating).toBe(true);
          turns.add(a.id);
        }
        for (let j = 0; j < i; j++) {
          const b = sim.cars[j];
          if (Math.abs(a.x - b.x) > diameter || Math.abs(a.z - b.z) > diameter)
            continue;
          if (!separated(a, b) && !separated(b, a)) {
            throw new Error(
              `Vehicles ${a.id} and ${b.id} overlap at ${sim.time}s`,
            );
          }
        }
      }
    }
    expect(turns.size).toBeGreaterThan(0);
  });

  it("stops before the crosswalk and restarts when the signal allows", () => {
    const sim = new Traffic();
    const stopped = new Set<number>();
    const released = new Set<number>();
    const line = 7.75 + halfLength; // Painted stop bar plus bumper offset.
    for (let frame = 0; frame < 2400; frame++) {
      const before = sim.cars.map((c) => ({
        c,
        remaining: c.route[c.index].length - c.distance,
      }));
      sim.update(1 / 30);
      for (const { c, remaining: previous } of before) {
        const road = c.route[c.index];
        if (!road || road.to.index < 0) continue;
        const remaining = road.length - c.distance;
        const signal = lightPhase(sim.time, road.to.index, road.road < 2);
        if (
          signal === "red" &&
          c.speed < 0.01 &&
          remaining >= line &&
          remaining < line + 1
        )
          stopped.add(c.id);
        if (previous >= line && remaining < line) {
          expect(
            signal,
            `Vehicle ${c.id} crossed on red at ${sim.time}s`,
          ).not.toBe("red");
          if (stopped.has(c.id)) released.add(c.id);
        }
      }
    }
    expect(released.size).toBeGreaterThan(0);
  });

  it("drives smoothly through a full turn, including lane entry and exit", () => {
    const sim = new Traffic();
    // Use measured displacement to catch jolts even if the stored drive speed is smooth.
    const previous = new Map<
      number,
      { x: number; z: number; yaw: number; speed?: number }
    >();
    let maxYawRate = 0,
      maxAcceleration = 0,
      maxSpeed = 0;
    const fps = 60;
    for (let frame = 0; frame < fps * 45; frame++) {
      sim.update(1 / fps);
      for (const { id, x, z, yaw } of sim.cars) {
        const last = previous.get(id);
        const speed = last
          ? Math.hypot(x - last.x, z - last.z) * fps
          : undefined;
        if (last && speed !== undefined) {
          const angle = yaw - last.yaw;
          maxYawRate = Math.max(
            maxYawRate,
            Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle))) * fps,
          );
          maxSpeed = Math.max(maxSpeed, speed);
          if (last.speed !== undefined)
            maxAcceleration = Math.max(
              maxAcceleration,
              Math.abs(speed - last.speed) * fps,
            );
        }
        previous.set(id, { x, z, yaw, speed });
      }
    }
    expect(maxSpeed).toBeLessThan(14);
    expect(maxYawRate).toBeGreaterThan(0.35);
    expect(maxYawRate).toBeLessThan(1.6);
    expect(maxAcceleration).toBeLessThan(7);
  });

  it("follows the same trajectory across frame rates", () => {
    function drive(fps: number) {
      const sim = new Traffic();
      for (let i = 0; i < fps * 40; i++) sim.update(1 / fps);
      return sim.cars.map(({ id, x, z, yaw, speed }) => [id, x, z, yaw, speed]);
    }
    expect(drive(24)).toEqual(drive(120));
  });
});
