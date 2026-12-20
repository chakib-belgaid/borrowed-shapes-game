import { expect, test } from "bun:test";
import { gate, plate, center, highlands } from "./archipelago";
import { capture, resume } from "./checkpoint";
import { cast, coastLights, origin } from "./light";
import { Puzzle } from "./puzzle";
import { promptFor } from "./guide";

function shore(id: string, x: number) {
  const p = new Puzzle();
  p.opened = 8;
  // No Leap or Dash. These are checks on the physical forms alone.
  p.pair.story.restore(["start", "flight", "quay", "lantern", "breach", "towers", "bell", "garden"], 0);
  const ledge = p.pair.terrain.byId.get(id);
  if (!ledge) throw Error(id);
  p.pair.landAt("coast", ledge.index, x);
  return p;
}
function go(p: Puzzle, x: number, landing: string, jump = false) {
  if (jump) p.pair.jump();
  p.pair.moveTo(x);
  p.step(Math.abs(p.root.x - x) / 300 + 1.6);
  expect(p.pair.footing.id).toBe(landing);
  expect(p.pair.grounded).toBe(true);
  expect(p.pair.arrivals).toBe(0);
}
function take(p: Puzzle, x: number) {
  const source = coastLights.find((s) => s.x === x);
  if (!source) throw Error(String(x));
  expect(p.borrow(source)).toBe(true);
  p.step(0.65);
  expect(p.pending).toBeUndefined();
  expect(p.held).toBe(source.name);
}
test("from the same east pier the high arch accepts a Crescent jump or Jasmine in the salt wind", () => {
  const crescent = shore("east-pier", 3980);
  take(crescent, 4420);
  go(crescent, 4370, "bell-approach", true);
  go(crescent, 4670, "bell-approach");
  go(crescent, 5040, "bell-tower", true);
  expect(crescent.pair.story.seen("draft")).toBe(false);
  const jasmine = shore("east-pier", 3980);
  take(jasmine, 3900);
  go(jasmine, 5040, "bell-tower");
  expect(jasmine.pair.story.seen("draft")).toBe(true);
});

test("cross the bay below with Jasmine or above on the aqueduct, with a drop back to the same bank", () => {
  const sea = shore("windward", 6090);
  take(sea, 6110);
  go(sea, 7570, "jasmine");
  expect(sea.pair.story.petals).toBe(3);
  const sky = shore("windward", 6090);
  take(sky, 5490);
  go(sky, 6220, "windward");
  go(sky, 5940, "vine-stair", true);
  go(sky, 5600, "rain-catcher", true);
  go(sky, 5660, "rain-catcher");
  go(sky, 5970, "upper-garden", true);
  go(sky, 6050, "upper-garden");
  go(sky, 6450, "aqueduct", true);
  go(sky, 6650, "aqueduct");
  go(sky, 7010, "sail", true);
  go(sky, 7100, "sail");
  go(sky, 7500, "cloud-meadow", true);
  go(sky, 7570, "cloud-meadow");
  expect(sky.pair.story.petals).toBe(0);
  for (const id of ["grape-arbor", "jasmine"]) {
    expect(sky.pair.canDrop).toBe(true);
    sky.pair.drop();
    sky.step(1.25);
    expect(sky.pair.footing.id).toBe(id);
    expect(sky.pair.grounded).toBe(true);
  }
  expect(sky.pair.arrivals).toBe(0);
});

test("Cage presses the west plate. Crescent climbs from the same bank and opens the shortcut on the far side", () => {
  const low = shore("jasmine", 7590);
  go(low, 7660, "jasmine");
  go(low, 8010, "gatehouse", true);
  take(low, 8040);
  go(low, plate, "gatehouse");
  expect(low.pair.gateOpen).toBe(1);
  go(low, 8620, "gatehouse");

  const high = shore("jasmine", 7590);
  take(high, 7630);
  go(high, 7680, "grape-arbor", true);
  go(high, 8100, "wind-harp", true);
  go(high, 8410, "ridge", true);
  go(high, 8620, "ridge");
  expect(high.pair.gateOpen).toBe(0);
  expect(high.root.x).toBeGreaterThan(gate);
  high.pair.drop();
  high.step(1.8);
  expect(high.pair.footing.id).toBe("gatehouse");
  expect(high.pair.gateOpen).toBe(1);
  go(high, 8060, "gatehouse");
});

test("reaching the nest across open sky needs the height and the glide", () => {
  for (const change of ["crescent", "jasmine", "both"]) {
    const p = shore("aqueduct", 6300);
    take(p, 5925);
    if (change !== "jasmine") take(p, 6530);
    p.pair.walk(-1);
    p.pair.jump();
    p.step(0.5);
    if (change === "both") {
      expect(p.swap()).toBe(true);
      expect(p.pending?.x).toBe(5925);
      expect(p.held).toBe("moon");
    }
    p.step(0.34);
    if (change === "both") {
      expect(p.held).toBe("flower");
      expect(p.pair.grounded).toBe(false);
      expect(cast(p.wisp, p.root).source?.x).toBe(5925);
    }
    p.step(0.96);
    expect(p.pair.story.seen("roost")).toBe(change === "both");
  }
});

test("every high landing survives a resize and physics tick with the gate still closed", () => {
  for (const s of highlands) {
    const p = shore(s.id, center(s).x);
    const copy = resume(capture(p) ?? null);
    if (!copy) throw Error(s.id);
    copy.resize({ left: 0, top: 0, right: 1672 });
    copy.step(0.2);
    expect(copy.pair.footing.id).toBe(s.id);
    expect(copy.pair.grounded).toBe(true);
    expect(copy.root.x).toBeCloseTo(center(copy.pair.footing).x, 3);
    expect(copy.root.y).toBeLessThan(origin.y);
    expect(copy.pair.gateOpen).toBe(0);
    expect(promptFor(copy, false)).toBe("");
  }
});
