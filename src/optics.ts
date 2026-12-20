import { type Point, distance, ease, mix, origin } from "./light";

export const gap = { left: 2160, right: 2780, floor: origin.y };
export const sluice = { left: 3210, right: 3430, ceiling: 720, floor: origin.y };
export const prisms = [
  { x: 1920, y: 706, sign: 1, socket: { x: gap.right + 12, y: gap.floor - 24 } },
  { x: 2940, y: 706, sign: -1, socket: { x: gap.left - 12, y: gap.floor - 24 } },
] as const;
export const lens = { x: (sluice.left + sluice.right) / 2, y: 522 };
export const toe = 13;
export const ringRadius = 22;
export const halfBody = 24;
export const underStone = (x: number) => x > sluice.left - halfBody && x < sluice.right + halfBody;
export const overWater = (x: number) => x > gap.left && x < gap.right;

type Prism = (typeof prisms)[number];
export type Span = {
  prism: Prism;
  start: Point;
  tip: Point;
  reach: number;
  state: "short" | "tilted" | "joined";
};
export type Miniature = { height: number; state: "tall" | "small" };
export type Projection = Span | Miniature;

export function station(x: number) {
  if (x >= prisms[0].x - 90 && x <= gap.left + toe) return prisms[0];
  if (x >= gap.right - toe && x <= prisms[1].x + 25) return prisms[1];
  if (x > prisms[1].x + 25 && x <= sluice.right + 145) return lens;
}

// The prism turns the incoming ray into a strip of ink. Moving in increases
// magnification, while moving off axis pivots the tip above or below the socket.
export function span(root: Point, wisp: Point, prism: Prism): Span {
  const { sign, socket } = prism;
  const depth = (prism.x - wisp.x) * sign;
  const d = distance(prism, wisp);
  const reach = 42 + (1020 * ease((depth + 18) / 45)) / (1 + (d / 110) ** 2);
  const slope = (0.17 * (prism.y - wisp.y)) / Math.max(75, d);
  const start = { x: root.x, y: root.y - 24 };
  const travel = Math.min(reach, Math.abs(socket.x - start.x));
  const tip = { x: start.x + sign * travel, y: start.y + slope * travel };
  const state =
    distance(socket, tip) <= ringRadius
      ? "joined"
      : (socket.x - tip.x) * sign > ringRadius
        ? "short"
        : "tilted";
  return { prism, start, tip, reach, state };
}

// A high light aligned with the vertical lens casts a small silhouette.
// Its drawn crown and the underside of the sluice are the collision surfaces.
export function miniature(wisp: Point): Miniature {
  const d = distance(lens, wisp);
  const offAxis = Math.abs(lens.x - wisp.x) / Math.max(1, d);
  const coverage = ease((lens.y - wisp.y) / 80) * ease((0.55 - offAxis) / 0.34);
  const height = 76 * mix(1, 0.27 + 1.39 / (1 + (d / 106) ** 2), coverage);
  return { height, state: sluice.floor - height >= sluice.ceiling ? "small" : "tall" };
}

export function project(root: Point, wisp: Point): Projection | undefined {
  const glass = station(root.x);
  if (!glass) return;
  return "sign" in glass ? span(root, wisp, glass) : miniature(wisp);
}
