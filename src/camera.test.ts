import { expect, test } from "bun:test";
import { Camera } from "./camera";
import { W, origin } from "./light";
import { gap, prisms } from "./optics";

const east = 11040;
const loft = { x: 1345, y: -485 };
const well = { x: 2570, y: 1420 };

test("the crop and Wisp limits follow the camera while keeping the controls clear", () => {
  const camera = new Camera();
  camera.frame = { left: 263, right: 1409, top: 82, controlsBottom: 174 };
  camera.follow(0, loft, 0, 1, east, true);
  expect(camera.view).toEqual({ left: 880, right: 2026, top: -1022, controlsBottom: -930 });
  expect(camera.fit({ x: 0, y: -1600 })).toEqual({ x: 912, y: -900 });
  expect(camera.fit({ x: 3000, y: 0 })).toEqual({ x: 1994, y: -301 });
  expect(camera.fit(loft)).toEqual(loft);
  camera.frame = { left: 0, right: W, top: 82 };
  expect(camera.lightBounds.top).toBe(camera.view.top + 70);
});

test("the lantern unlocks vertical tracking only around the quay", () => {
  const camera = new Camera();
  camera.follow(0, well, 0, 0, east, true);
  expect(camera.y).toBe(0);
  camera.follow(0, well, 0, 0.5, east, true);
  expect(camera.y).toBe(400.5);
  camera.follow(0, well, 0, 1, east, true);
  expect(camera.y).toBe(801);
  camera.follow(0, { x: 5070, y: 365 }, 0, 1, east, true);
  expect(camera.y).toBe(0);
});

test("tracking eases equally over the same elapsed time and respects both ends", () => {
  const a = new Camera(),
    b = new Camera();
  a.follow(0.1, loft, 200, 1, east);
  for (let i = 0; i < 12; i++) b.follow(1 / 120, loft, 200, 1, east);
  expect(a.x).toBeCloseTo(655 * (1 - Math.exp(-0.68)), 9);
  expect(a.y).toBeCloseTo(-1104 * (1 - Math.exp(-0.75)), 9);
  expect(b.x).toBeCloseTo(a.x, 9);
  expect(b.y).toBeCloseTo(a.y, 9);
  a.follow(0, origin, -412, 0, east, true);
  expect(a.view.left).toBe(0);
  a.follow(0, { x: east, y: 447 }, 412, 1, east, true);
  expect(a.view.right).toBe(east);
});

test("both prism sockets remain in a narrow crop from either bank", () => {
  const camera = new Camera();
  camera.frame = { left: 263, right: 1409, top: 0 };
  for (const x of [gap.left, gap.right]) {
    camera.follow(0, { x, y: gap.floor }, 0, 1, east, true);
    expect(camera.view.left).toBeLessThanOrEqual(prisms[1].socket.x - 55);
    expect(camera.view.right).toBeGreaterThanOrEqual(prisms[0].socket.x + 55);
  }
});
