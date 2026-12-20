import { expect, test } from "bun:test";
import { center, highlands } from "./archipelago";
import { capture, resume } from "./checkpoint";
import { cast, distance, type Prop, props } from "./light";
import { Puzzle } from "./puzzle";

function take(p: Puzzle, name: Prop) {
  expect(p.borrow(props[name])).toBe(true);
  p.step(0.7);
  expect(p.pending).toBeUndefined();
  expect(p.held).toBe(name);
}

test("click and Q send Wisp to the requested source before form and history change", () => {
  const p = new Puzzle();
  for (const [next, old] of [
    ["flower", undefined],
    ["moon", "flower"],
    ["flower", "moon"],
  ] as const) {
    const reserve = p.reserve;
    const start = { ...p.wisp };
    expect(reserve ? p.swap() : p.borrow(props[next])).toBe(true);
    expect(p.pending?.name).toBe(next);
    expect(p.wisp).toEqual(start);
    p.step(0.04);
    expect(p.wisp).not.toEqual(start);
    expect(p.held).toBe(old);
    expect(p.reserve).toBe(reserve);
    // Sample the precise transfer tick so a later arrival can't mask a remote change.
    for (let i = 0; i < 80 && p.held !== next; i++) {
      expect(p.held).toBe(old);
      expect(p.reserve).toBe(reserve);
      p.step(1 / 120);
    }
    expect([p.held, p.reserve]).toEqual([next, old]);
    expect(p.pending).toBeUndefined();
    const beam = cast(p.wisp, p.root, p.bowl);
    expect(beam.form).toBe(next);
    expect(beam.coverage).toBeGreaterThan(0.5);
  }
});

test("release cancels a pending trip even when Shadow has no form to shed", () => {
  const p = new Puzzle();
  expect(p.borrow(props.moon)).toBe(true);
  // Stop just inside the light radius but before reaching the chosen point.
  for (let i = 0; i < 80 && distance(p.wisp, props.moon) > props.moon.r; i++) p.step(1 / 120);
  expect(cast(p.wisp, p.root, p.bowl).coverage).toBeGreaterThan(0.5);
  expect(p.pending?.name).toBe("moon");
  const firstStop = { ...p.wisp };
  p.release();
  expect(p.pending).toBeUndefined();
  p.step(0.7);
  expect(p.wisp).toEqual(firstStop);
  expect(p.form).toBe("ink");
  expect(p.held).toBeUndefined();
  expect(p.reserve).toBeUndefined();
  take(p, "flower");
  take(p, "moon");
  expect(p.swap()).toBe(true);
  p.step(0.04);
  const recallStop = { ...p.wisp };
  p.release();
  expect(p.pending).toBeUndefined();
  expect([p.form, p.reserve]).toEqual(["ink", "moon"]);
  p.step(0.7);
  expect(p.wisp).toEqual(recallStop);
  expect(p.form).toBe("ink");
  expect(p.held).toBeUndefined();
  expect(p.reserve).toBe("moon");
  p.aim(props.cage);
  p.step(0.7);
  expect(p.preview).toBe("cage");
});

test("Q cannot fetch a hidden source and a flight aborts if the source leaves the crop", () => {
  const p = new Puzzle();
  take(p, "flower");
  take(p, "moon");
  expect(p.swap()).toBe(true);
  expect(p.pending?.name).toBe("flower");
  p.step(0.04);
  p.resize({ left: 0, right: 1100, top: 0 });
  p.step(0.7);
  expect(p.pending).toBeUndefined();
  expect(p.missing).toBe("flower");
  expect([p.held, p.reserve]).toEqual(["moon", "flower"]);
  expect(p.canSwap).toBe(false);
  const before = { ...p.wisp };
  expect(p.swap()).toBe(false);
  expect(p.missing).toBe("flower");
  expect(p.wisp).toEqual(before);
  expect([p.held, p.reserve]).toEqual(["moon", "flower"]);
  expect(p.borrow(props.flower)).toBe(false);
  expect(p.pending).toBeUndefined();
  p.step(0.7);
  expect(p.held).not.toBe("flower");
});

test("a jump can take the cage out of the beam before Wisp reaches the chosen point", () => {
  const p = new Puzzle();
  take(p, "flower");
  // From here the ray only grazes the bars while Shadow stands on the tile.
  const aim = { x: 665, y: 100 };
  expect(p.borrow(aim)).toBe(true);
  expect(p.pending?.name).toBe("cage");
  p.pair.walk(1);
  p.pair.jump();
  p.step(0.26);
  expect(p.wisp).toEqual(aim);
  expect(cast(p.wisp, p.root).coverage).toBeLessThan(0.5);
  expect(p.pending).toBeUndefined();
  expect([p.held, p.reserve]).toEqual(["flower", undefined]);
});

test("a new target supersedes an unlit request without writing to history", () => {
  const p = new Puzzle();
  take(p, "cage");
  expect(p.borrow(props.flower)).toBe(true);
  p.step(0.05);
  expect(p.borrow(props.moon)).toBe(true);
  expect(p.pending?.name).toBe("moon");
  p.step(0.7);
  expect([p.held, p.reserve]).toEqual(["moon", "cage"]);
});

test("the last distinct portable shape is kept across previews, repeated clicks and lit swaps", () => {
  const p = new Puzzle();
  expect(p.canSwap).toBe(false);
  expect(p.swap()).toBe(false);
  p.aim(props.cage);
  p.step(0.7);
  expect(p.preview).toBe("cage");
  take(p, "flower");
  expect(p.reserve).toBeUndefined();
  take(p, "moon");
  take(p, "moon");
  expect(p.reserve).toBe("flower");
  expect(p.canSwap).toBe(true);
  expect(p.swap()).toBe(true);
  p.step(0.7);
  expect([p.held, p.reserve]).toEqual(["flower", "moon"]);
  take(p, "cage");
  expect([p.held, p.reserve]).toEqual(["cage", "flower"]);
  p.release();
  expect([p.form, p.reserve]).toEqual(["ink", "cage"]);
  p.aim(props.moon);
  p.step(0.7);
  expect(p.preview).toBe("moon");
  expect(p.swap()).toBe(true);
  p.step(0.7);
  expect([p.held, p.preview, p.reserve]).toEqual(["cage", undefined, undefined]);
  expect(p.swap()).toBe(false);
  expect(p.borrow({ x: 1550, y: 120 })).toBe(false);
  expect([p.form, p.reserve]).toEqual(["ink", "cage"]);
  take(p, "cage");
  expect(p.reserve).toBeUndefined();
});

test("a Crescent jump flows into Jasmine without resetting input or velocity", () => {
  const p = new Puzzle();
  take(p, "flower");
  take(p, "moon");
  p.pair.walk(1);
  p.pair.jump();
  p.step(0.22);
  const pose = () => [{ ...p.root }, { ...p.wisp }, p.pair.vx, p.pair.vy, p.pair.grounded];
  const before = pose();
  expect(p.pair.vy).toBeLessThan(0);
  expect(p.swap()).toBe(true);
  expect(pose()).toEqual(before);
  const x = p.root.x;
  p.step(0.6);
  expect(p.root.x - x).toBeGreaterThan(210);
  expect(p.pair.grounded).toBe(false);
  expect(p.held).toBe("flower");
  expect(p.pair.vy).toBe(244);
  expect(p.swap()).toBe(true);
  p.step(0.08);
  expect(p.held).toBe("flower");
  expect(p.pair.vy).toBe(244);
  p.step(0.25);
  expect(p.held).toBe("moon");
  expect(p.pair.vy).toBeGreaterThan(244);
});

test("switching during Leap or Dash neither interrupts flight nor refreshes the move", () => {
  const p = new Puzzle();
  p.pair.story.mark("leap");
  p.pair.story.mark("dash");
  take(p, "flower");
  take(p, "moon");
  for (const move of ["leap", "dash"] as const) {
    expect(p.pair.technique(move)).toBe(true);
    p.step(0.1);
    expect(p.swap()).toBe(true);
    expect(p.pair.effect).toBe(move);
    expect(p.pair.canLeap).toBe(false);
    if (move === "dash") expect(p.pair.canDash).toBe(false);
    p.step(0.25);
    expect(p.held).toBe(move === "leap" ? "flower" : "moon");
  }
});

test("a seated spoon cannot swap, and only the old portable shape returns after unlocking", () => {
  const p = new Puzzle();
  take(p, "moon");
  take(p, "spoon");
  p.tilt(0.32);
  p.turn();
  p.step(0.8);
  expect(p.phase).toBe("seated");
  expect(p.swap()).toBe(false);
  expect(p.pair.rooted).toBe(true);
  p.turn();
  p.step(0.6);
  p.tilt(-0.24);
  p.step(0.25);
  expect(p.phase).toBe("open");
  expect(p.swap()).toBe(false);
  p.step(0.7);
  expect(p.swap()).toBe(true);
  p.step(0.5);
  expect(p.held).toBe("moon");
  expect(p.reserve).toBeUndefined();
  expect(p.pair.rooted).toBe(false);
  p.step(3);
  expect(p.held).toBe("moon");
});

test("a reserved form cannot replace load-bearing ink", () => {
  const p = new Puzzle();
  p.opened = 8;
  p.pair.story.restore(["start", "flight", "quay", "lantern", "breach"], 0);
  take(p, "moon");
  p.release();
  p.pair.landAt("coast", 0, 2100);
  p.aim({ x: 1855, y: 706 });
  p.step(0.7);
  p.pair.moveTo(2450);
  p.step(1.5);
  expect(p.pair.supported).toBe(true);
  expect(p.swap()).toBe(false);
  p.pair.moveTo(2900);
  p.step(2);
  expect(p.pair.supported).toBe(false);
  expect(p.swap()).toBe(false);
  expect(p.missing).toBe("moon");
  p.pair.landAt("coast", 3, 4360);
  expect(p.swap()).toBe(true);
  p.step(0.7);
  expect(p.held).toBe("moon");
});

test("checkpoints preserve both forms and released reserves, never a spoon or a preview", () => {
  const p = new Puzzle();
  p.opened = 8;
  p.pair.story.restore(["start", "flight", "quay", "lantern"], 0);
  p.aim(props.cage);
  p.step(0.7);
  expect(p.preview).toBe("cage");
  expect(resume(capture(p) ?? null)?.form).toBe("ink");
  take(p, "flower");
  take(p, "moon");
  p.pair.landAt("coast", 6, 6100);
  const save = capture(p);
  const copy = resume(save ?? null);
  if (!copy) throw Error("Lost landing");
  expect(copy.pair.footing.id).toBe("windward");
  expect([copy.form, copy.held, copy.reserve]).toEqual(["moon", "moon", "flower"]);
  expect(copy.swap()).toBe(true);
  expect(copy.pending?.x).toBe(6110);
  const inFlight = resume(capture(copy) ?? null);
  expect([inFlight?.held, inFlight?.reserve, inFlight?.pending]).toEqual(["moon", "flower", undefined]);
  copy.step(0.6);
  expect(copy.held).toBe("flower");
  p.release();
  const released = resume(capture(p) ?? null);
  expect([released?.form, released?.reserve]).toEqual(["ink", "moon"]);
  const legacy = JSON.parse(save ?? "null");
  for (const name of [undefined, "spoon", "other", false]) {
    const restored = resume(JSON.stringify({ ...legacy, held: name, reserve: name }));
    expect(restored?.form).toBe("ink");
    expect(restored?.canSwap).toBe(false);
  }
});

test("each highland reloads with the same landing and both travel forms", () => {
  const p = new Puzzle();
  p.opened = 8;
  p.pair.story.restore(["start", "flight", "quay", "lantern", "breach", "towers", "garden"], 0);
  take(p, "flower");
  take(p, "moon");
  for (const { id } of highlands) {
    const floor = p.pair.terrain.byId.get(id);
    if (!floor) throw Error(`Missing landing ${id}`);
    p.pair.landAt("coast", floor.index, center(floor).x);
    const restored = resume(capture(p) ?? null);
    expect(restored?.pair.footing.id).toBe(id);
    // Waiting for light advances the sail, but reload restarts its motion cycle.
    expect(restored?.root).toEqual(center(floor.base));
    expect([restored?.held, restored?.reserve]).toEqual(["moon", "flower"]);
    if (id === "aqueduct") {
      expect(restored?.swap()).toBe(true);
      expect(restored?.pending?.x).toBe(5925);
      restored?.step(0.6);
      expect(restored?.held).toBe("flower");
    }
    if (id === "observatory") {
      expect(restored?.canSwap).toBe(false);
      expect(restored?.swap()).toBe(false);
      expect(restored?.missing).toBe("flower");
      restored?.step(0.6);
      expect([restored?.held, restored?.reserve]).toEqual(["moon", "flower"]);
    }
  }
});
