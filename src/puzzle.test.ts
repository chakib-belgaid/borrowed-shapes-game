import { expect, test } from "bun:test";
import { Puzzle, mouth, clearance, type Point } from "./puzzle";
import { props, origin } from "./light";

function move(p: Puzzle, dest: Point) {
  p.aim(dest);
  p.step(0.85);
}
function ready() {
  const p = new Puzzle();
  move(p, props.spoon);
  expect(p.preview).toBe("spoon");
  p.borrow();
  expect(p.held).toBe("spoon");
  expect(p.phase).toBe("aim");
  p.tilt(0.32);
  p.step(0.6);
  expect(p.phase).toBe("blocked");
  return p;
}
test("the visible spoon settles to the selected form on both sides of the light boundary", () => {
  const p = new Puzzle();
  for (const x of [529, 517, 513, 512, 513, 529]) {
    move(p, { x, y: 584 });
    expect(p.preview === "spoon").toBe(x === 512);
    expect(p.held).toBeUndefined();
    expect(p.ink).toBe(p.preview === "spoon" ? 1 : 0);
  }
  p.step(0.5);
  expect(p.phase).toBe("free");
  expect(p.ink).toBe(0);
});

test("a light moves the ink, but cannot move, roll, catch or lift the spoon", () => {
  const p = new Puzzle();
  const angle = p.rotation;
  move(p, props.spoon);
  const long = p.size;
  p.tilt(0.44);
  p.turn();
  p.rollBy(1);
  move(p, { x: 455, y: 610 });
  expect(p.size).toBeLessThan(long);
  expect(p.rotation).toBe(angle);
  expect(p.face).toBe(1);
  expect(p.root).toEqual(origin);
  expect(p.opened).toBeNull();
  const b = ready();
  b.turn();
  b.step(0.65);
  b.turn();
  b.step(0.65);
  expect(b.phase).toBe("lift");
  const low = b.rotation;
  move(b, { x: b.bowl.x - 12, y: b.bowl.y + 8 });
  expect(b.phase).toBe("lift");
  expect(b.rotation).toBe(low);
  expect(b.lift).toBe(0);
  expect(b.face).toBe(1);
  expect(b.opened).toBeNull();
});

test("a short spoon stays short until borrowed again, then keeps its reach while Wisp flies", () => {
  const p = new Puzzle();
  move(p, { x: 450, y: 590 });
  expect(p.preview).toBe("spoon");
  p.borrow();
  const reach = p.reach;
  expect(p.inReach).toBe(false);
  move(p, p.bowl);
  expect(p.reach).toBeCloseTo(reach);
  expect(p.inReach).toBe(false);
  p.borrow(p.bowl);
  p.step(0.6);
  expect(p.inReach).toBe(true);
  p.tilt(0.32);
  p.step(0.6);
  expect(p.phase).toBe("blocked");
  expect(clearance(p.slot, 1, p.root)).toBeLessThan(0);
  expect(clearance(p.slot, 0, p.root)).toBeGreaterThan(0);
  expect(p.tip.x).toBeLessThan(mouth.x);
  p.turn();
  p.step(0.7);
  expect(p.phase).toBe("seated");
  move(p, props.moon);
  expect(p.held).toBe("spoon");
  expect(p.phase).toBe("seated");
  p.tilt(-0.2);
  p.step(0.55);
  expect(p.opened).toBeNull();
  expect(p.lift).toBe(0);
  p.release();
  p.step(0.5);
  expect(p.inside).toBe(false);
  expect(p.opened).toBeNull();
});

test("only lifting the flat bowl as Shadow releases the bird", () => {
  const p = ready();
  p.rollBy(0.4);
  p.step(0.35);
  expect(p.phase).toBe("blocked");
  p.rollBy(0.6);
  p.step(0.7);
  expect(p.phase).toBe("seated");
  p.turn();
  p.step(0.7);
  const y = p.tip.y,
    lamp = { ...p.wisp };
  expect(p.phase).toBe("lift");
  p.tilt(-0.08);
  p.step(0.5);
  expect(p.lift).toBeGreaterThan(0);
  expect(p.opened).toBeNull();
  p.tilt(-0.16);
  p.step(0.5);
  expect(p.phase).toBe("open");
  expect(p.tip.y).toBeLessThan(y);
  expect(p.root).toEqual(origin);
  expect(p.wisp).toEqual(lamp);
  p.step(4);
  expect(p.phase).toBe("escaped");
  expect(p.gate).toBe(1);
  expect(p.held).toBeUndefined();
  move(p, props.flower);
  expect(p.form).toBe("flower");
  const events = p.drain();
  for (const event of ["unlock", "flight", "settle"])
    expect(events.filter((e) => e === event)).toHaveLength(1);
});

test("each blocked width admits an edge without changing aim", () => {
  let rejected = 0;
  for (let x = 466; x <= 598; x += 11)
    for (let y = 610; y <= 720; y += 11) {
      const p = new Puzzle();
      move(p, { x, y });
      p.borrow();
      p.tilt(0.32);
      p.step(0.6);
      if (!p.blocked) continue;
      rejected++;
      p.turn();
      p.step(0.8);
      expect(p.phase).toBe("seated");
    }
  expect(rejected).toBeGreaterThan(40);
});
test("the base tile matters even when the light shines on the bowl", () => {
  const p = new Puzzle();
  p.pair.moveTo(427);
  p.step(1.7);
  move(p, props.spoon);
  expect(p.nearTiles).toBe(false);
  expect(p.inReach).toBe(false);
  expect(p.borrow()).toBe(false);
  expect(p.held).toBeUndefined();
  expect(p.canTilt).toBe(false);
});

test("holding a spoon anchors Shadow, then releasing restores movement while Wisp stays lit", () => {
  const p = ready();
  p.pair.walk(1);
  p.pair.jump();
  p.step(0.3);
  expect(p.root).toEqual(origin);
  p.release();
  expect(p.held).toBeUndefined();
  expect(p.form).toBe("ink");
  p.step(0.7);
  expect(p.form).toBe("ink");
  expect(p.canTilt).toBe(false);
  p.pair.walk(1);
  p.step(0.2);
  expect(p.root.x).toBeGreaterThan(origin.x);
});
test("release leaves ink under the current light until Wisp moves away", () => {
  const p = new Puzzle();
  p.borrow(props.moon);
  p.step(0.7);
  expect(p.held).toBe("moon");
  move(p, props.cage);
  expect(p.form).toBe("moon");
  expect(p.held).toBe("moon");
  p.release();
  expect(p.form).toBe("ink");
  expect(p.held).toBeUndefined();
  p.step(0.7);
  expect(p.form).toBe("ink");
  expect(p.preview).toBeUndefined();
  move(p, props.moon);
  expect(p.preview).toBe("moon");
  move(p, props.cage);
  expect(p.preview).toBe("cage");
});

test("the spoon roots Shadow only once its bowl catches Wisp", () => {
  const p = new Puzzle();
  const rest = p.rotation;
  expect(p.borrow(p.bowl)).toBe(true);
  expect(p.pending?.name).toBe("spoon");
  expect(p.pair.rooted).toBe(false);
  p.tilt(0.3);
  p.turn();
  expect([p.rotation, p.roll]).toEqual([rest, 0]);
  p.step(0.4);
  expect(p.pending).toBeUndefined();
  expect(p.held).toBe("spoon");
  expect(p.pair.rooted).toBe(true);
  expect(p.inReach).toBe(true);
});
