// East is +X, south is +Z. The slight skew of the grid follows the NAIP photo.
// Use the same centre lines for the pavement, signal poles and tyre paths.
export type Point = { x: number; z: number };
export const streets = [
  { offset: -103, slope: 0.042 },
  { offset: 90, slope: 0.018 },
  { offset: -90, slope: 0.012 },
  { offset: 105, slope: -0.002 },
];

export const laneOffset = 1.86;
const stopDistance = 10.6;
const corner = 9.5;
const extent = 356;
type Node = Point & { index: number };
export const junctions: Node[] = [];
for (const horizontal of streets.slice(2)) {
  for (const vertical of streets.slice(0, 2)) {
    const x =
      (vertical.offset + horizontal.offset * vertical.slope) /
      (1 - vertical.slope * horizontal.slope);
    junctions.push({
      x,
      z: horizontal.offset + x * horizontal.slope,
      index: junctions.length,
    });
  }
}

export function streetPoint(road: number, along: number, offset = 0) {
  const line = streets[road];
  // Southern access road curves north after the southeast gate.
  const bend = road === 3 ? Math.min(1, Math.max(0, (along - 96) / 122)) : 0;
  const across =
    line.offset +
    along * line.slope +
    offset -
    28 * bend * bend * (3 - 2 * bend);
  return road < 2 ? { x: across, z: along } : { x: along, z: across };
}

const signalTime = (time: number, junction: number, vertical: boolean) =>
  (time + [0, 5, 8, 2][junction] + (vertical ? 0 : 19)) % 38;
export function lightPhase(time: number, junction: number, vertical: boolean) {
  const phase = signalTime(time, junction, vertical);
  return phase < 14 ? "green" : phase < 17 ? "amber" : "red";
}

type Segment = {
  from: Node;
  to: Node;
  road: number;
  sign: number;
  length: number; // Centre to centre in metres, including half of each junction.
};
const along = (p: Point, road: number) => (road < 2 ? p.z : p.x);
const network: Segment[] = [];
for (let road = 0; road < 4; road++) {
  const ends =
    road === 0 ? [0, 2] : road === 1 ? [1, 3] : road === 2 ? [0, 1] : [2, 3];
  const nodes = [
    { ...streetPoint(road, -extent), index: -1 },
    junctions[ends[0]],
    junctions[ends[1]],
    { ...streetPoint(road, extent), index: -1 },
  ];
  for (let i = 0; i < 3; i++) {
    for (const sign of [1, -1]) {
      const from = nodes[sign > 0 ? i : i + 1],
        to = nodes[sign > 0 ? i + 1 : i];
      network.push({
        from,
        to,
        road,
        sign,
        length: Math.abs(along(to, road) - along(from, road)),
      });
    }
  }
}

function lanePoint(segment: Segment, s: number) {
  const { road, from, sign } = segment;
  const lateral = sign * (road < 2 ? -laneOffset : laneOffset);
  return streetPoint(road, along(from, road) + s * sign, lateral);
}

export type Driver = {
  id: number;
  route: Segment[];
  index: number;
  distance: number;
  speed: number;
  rolled: number;
  cruise: number;
  acceleration: number;
  braking: boolean;
  committed: boolean;
  x: number;
  z: number;
  yaw: number;
  indicating: boolean;
};

// Match both the tangent and the speed at each end of a right turn.
// The path parameter is the distance along the two straight approaches.
function position(driver: Driver) {
  const { route, index, distance } = driver,
    edge = route[index];
  const remaining = edge.length - distance;
  const coming =
    remaining < corner &&
    route[index + 1] &&
    edge.road !== route[index + 1].road;
  const leaving =
    distance < corner && index > 0 && edge.road !== route[index - 1].road;
  driver.indicating =
    !!(
      route[index + 1] &&
      edge.road !== route[index + 1].road &&
      remaining < 30
    ) || leaving;
  if (coming || leaving) {
    const incoming = coming ? edge : route[index - 1],
      outgoing = coming ? route[index + 1] : edge;
    const a = lanePoint(incoming, incoming.length - corner),
      b = lanePoint(outgoing, corner);
    const enter = lanePoint(incoming, incoming.length - corner + 0.1),
      exit = lanePoint(outgoing, corner - 0.1);
    const t = 0.5 + (coming ? -remaining : distance) / (2 * corner),
      u = 1 - t;
    const k = (2 * corner) / 0.3;
    const cx = a.x + (enter.x - a.x) * k,
      cz = a.z + (enter.z - a.z) * k;
    const dx = b.x + (exit.x - b.x) * k,
      dz = b.z + (exit.z - b.z) * k;
    driver.x =
      u ** 3 * a.x + 3 * u * u * t * cx + 3 * u * t * t * dx + t ** 3 * b.x;
    driver.z =
      u ** 3 * a.z + 3 * u * u * t * cz + 3 * u * t * t * dz + t ** 3 * b.z;
    driver.yaw = Math.atan2(
      u * u * (cx - a.x) + 2 * u * t * (dx - cx) + t * t * (b.x - dx),
      u * u * (cz - a.z) + 2 * u * t * (dz - cz) + t * t * (b.z - dz),
    );
  } else {
    const p = lanePoint(edge, distance),
      q = lanePoint(edge, distance + 0.1);
    driver.x = p.x;
    driver.z = p.z;
    driver.yaw = Math.atan2(q.x - p.x, q.z - p.z);
  }
}
const entrances = network.filter((s) => s.from.index < 0);
function directions(entry: Segment, turn: number) {
  const route = [entry];
  let edge = entry;
  while (edge.to.index >= 0) {
    const turnHere = turn === route.length;
    const next = network.find(
      (candidate) =>
        candidate.from === edge.to &&
        (turnHere
          ? candidate.road < 2 !== edge.road < 2 &&
            candidate.sign === (edge.road < 2 ? -edge.sign : edge.sign)
          : candidate.road === edge.road && candidate.sign === edge.sign),
    );
    if (!next) throw Error("Disconnected street");
    route.push(next);
    edge = next;
  }
  return route;
}

// All drivers advance against a common snapshot. Following distances include
// the next link so a queue can safely extend through a junction.
function advanceSpeed(car: Driver, cars: Driver[], time: number, dt: number) {
  const { route, index, distance, speed } = car;
  const current = route[index],
    next = route[index + 1];
  const left = current.length - distance;
  let target = car.cruise;
  if (next) {
    const light = lightPhase(time, current.to.index, current.road < 2);
    const stop = left - stopDistance;
    if (
      stop < -0.05 ||
      (light === "amber" &&
        signalTime(time, current.to.index, current.road < 2) < 14.12 &&
        speed > 3 &&
        stop <= (speed * speed) / 5 + 0.6)
    )
      car.committed = true;
    // Once the signal changes, wait until cross traffic has cleared the box.
    const blocked =
      stop < 25 &&
      !car.committed &&
      cars.some((other) => {
        const otherRoad = other.route[other.index];
        if (
          otherRoad.road === current.road &&
          (otherRoad.to === current.to ||
            other.route[other.index - 1]?.road === current.road)
        )
          return false;
        return (
          (other.committed && otherRoad.to === current.to) ||
          (otherRoad.from === current.to &&
            other.distance < 9 &&
            other.route[other.index - 1]?.road !== current.road)
        );
      });
    if (!car.committed && (blocked || light !== "green"))
      target = Math.min(target, Math.sqrt(5 * Math.max(0, stop - 0.15)));
    if (next.road !== current.road)
      target = Math.min(target, Math.sqrt(37 + 4 * Math.max(0, left - corner)));
  }
  if (index > 0 && route[index - 1].road !== current.road && distance < corner)
    target = Math.min(target, 6);
  for (const ahead of cars) {
    if (ahead === car) continue;
    const lane = ahead.route[ahead.index];
    // Keep following a turning leader until its rear has left our path.
    const leavingLane =
      ahead.route[ahead.index - 1] === current && ahead.distance < corner;
    const separation =
      lane === current
        ? ahead.distance - distance
        : lane === next || leavingLane
          ? left + ahead.distance
          : Infinity;
    if (separation <= 0 || separation > 42) continue;
    const turn =
      lane === current &&
      ahead.route[ahead.index + 1] &&
      ahead.route[ahead.index + 1].road !== current.road;
    const turningGap = turn
      ? Math.max(0, 1 - (lane.length - ahead.distance) / 40)
      : leavingLane && lane.road !== current.road
        ? 1
        : 0;
    const gap = separation - 7.7 - turningGap * 3.4;
    // Comfort gap plus an absolute stopping-distance limit.
    target = Math.min(
      target,
      Math.max(0, ahead.speed + (gap - 1.1 * speed) * 0.55),
      Math.sqrt(Math.max(0, ahead.speed ** 2 + 5 * gap)),
    );
  }
  const change = Math.max(
    -4 * dt,
    Math.min(car.acceleration * dt, target - speed),
  );
  car.braking = change < -0.65 * dt || speed < 0.55;
  return Math.max(0, speed + change);
}

export class Traffic {
  readonly cars: Driver[] = [];
  time = 0;
  private serial = 0;
  private pending = 0;
  private seed = 19427;
  private arrivals = entrances.map((_, i) => (i * 4.67) % 9);
  private speeds: number[] = [];
  private random() {
    this.seed = (this.seed * 16807) % 2147483647;
    return this.seed / 2147483647;
  }
  constructor() {
    // Warm the network so a still frame, including reduced motion, is believable.
    this.update(90);
  }
  update(dt: number) {
    this.pending += dt;
    // Bound the step to keep braking independent of display refresh rate.
    const step = 1 / 60;
    while (this.pending >= step - 1e-9) {
      this.time += step;
      this.pending -= step;
      for (let i = 0; i < entrances.length; i++) {
        if (this.time < this.arrivals[i]) continue;
        const entry = entrances[i];
        const chance = this.random();
        const route = directions(
          entry,
          chance < 0.26 ? 1 : chance < 0.43 ? 2 : 0,
        );
        const cruise = 8.8 + this.random() * 2.8;
        this.cars.push({
          id: this.serial++,
          route,
          index: 0,
          distance: 0,
          speed: cruise,
          rolled: 0,
          cruise,
          acceleration: 1.65 + this.random() * 0.85,
          committed: false,
          braking: false,
          x: 0,
          z: 0,
          yaw: 0,
          indicating: false,
        });
        this.arrivals[i] =
          this.time + 5.8 + this.random() * 12 + (entry.road >= 2 ? 4 : 0);
      }
      const cars = this.cars;
      for (let i = 0; i < cars.length; i++)
        this.speeds[i] = advanceSpeed(cars[i], cars, this.time, step);
      for (let i = cars.length - 1; i >= 0; i--) {
        const car = cars[i],
          link = car.route[car.index];
        const forward = (car.speed + this.speeds[i]) * 0.5 * step;
        car.distance += forward;
        car.rolled += forward;
        car.speed = this.speeds[i];
        if (car.distance >= link.length) {
          car.distance -= link.length;
          car.index++;
          car.committed = false;
          if (car.index === car.route.length) {
            cars.splice(i, 1);
            continue;
          }
        }
      }
    }
    for (const car of this.cars) position(car);
  }
}
