import { expect, test } from "bun:test";
import { type Layout, type Platform, world, center } from "./archipelago";
import { chartTerrain } from "./chart";
import { capture, resume } from "./checkpoint";
import { Puzzle } from "./puzzle";
import { Story, keeper, lampPosition } from "./story";
import { Terrain } from "./terrain";

// One extra declaration in a test world. There is no matching gameplay,
// renderer, chart or serialization branch and it never ships in the coast.
const skiff: Platform = {
  id: "test-skiff",
  from: 1780,
  to: 2110,
  y: 1100,
  motion: { kind: "swing", dx: 45, dy: 15, speed: 1.75 },
};
const fixture: Layout = { ...world, cistern: [...world.cistern, skiff] };

test("a moving platform carries Shadow under independent light, maps its position and saves by ID", () => {
  const p = new Puzzle(fixture);
  const { pair } = p;
  p.opened = 8;
  pair.story.restore(["start", "dark", "flight", "quay", "lantern"], 0);
  pair.landAt("coast", 0, 1945);
  pair.drop();
  p.step(0.6);
  expect(pair.footing.id).toBe("well-mouth");
  pair.drop();
  p.step(0.62);
  expect(pair.footing.id).toBe(skiff.id);
  const s = pair.footing;
  const before = { ...p.root },
    light = { x: 2000, y: 910 },
    from = s.from;
  p.aim(light);
  const earlier = chartTerrain(p);
  p.step(0.65);
  expect(Math.abs(p.root.x - before.x)).toBeGreaterThan(20);
  expect(p.root.x - before.x).toBeCloseTo(s.from - from);
  expect(p.root.y).toBe(s.y);
  expect(p.wisp.x).toBeCloseTo(light.x, 2);
  expect(p.wisp.y).toBeCloseTo(light.y, 2);
  const map = chartTerrain(p);
  expect(map).not.toEqual(earlier);
  expect(map).toContain(
    `data-landing="test-skiff" transform="translate(${24 + center(s).x * 0.11} ${220 + ((s.y - 762) * 165) / 658})"`,
  );
  const at = { ...p.root };
  p.aim({ x: 1810, y: 975 });
  p.step(1);
  expect(p.root.x).not.toBe(at.x);
  expect(p.root.y).toBe(pair.footing.y);
  expect(p.wisp).toEqual({ x: 1810, y: 975 });
  const saved = capture(p);
  expect(saved).toBeDefined();
  const reordered = { ...world, cistern: [skiff, ...world.cistern] };
  const restored = resume(saved ?? null, reordered);
  expect(restored?.pair.footing.id).toBe(skiff.id);
  expect(restored?.pair.platform).toBe(0);
  expect(restored?.root).toEqual(center(skiff));
  if (!restored) throw Error("missing restored game");
  restored.step(0.5);
  expect(restored.root.x).toBeCloseTo(center(restored.pair.footing).x, 8);
  expect(restored.root.y).toBe(restored.pair.footing.y);
  expect(resume(saved ?? null)).toBeUndefined();
  expect(new Puzzle().pair.terrain.byId.has(skiff.id)).toBe(false);
});
test("a rising surface crossing the old foot position still catches the descending foot", () => {
  const story = new Story();
  story.mark("lantern");
  const terrain = new Terrain(story, fixture);
  terrain.advance(1);
  const s = terrain.byId.get(skiff.id);
  if (!s) throw Error("missing skiff");
  const oldY = s.y;
  terrain.advance(1 / 120);
  expect(s.y).toBeLessThan(oldY);
  expect(terrain.landing(1945, (s.y + oldY) / 2, oldY + 1)).toBe(s);
});
test("each puzzle owns its moving surfaces and conflicting IDs are rejected", () => {
  const a = new Terrain(new Story(), fixture),
    b = new Terrain(new Story(), fixture);
  a.advance(0.25);
  expect(a.byId.get(skiff.id)?.from).not.toBe(b.byId.get(skiff.id)?.from);
  expect(b.byId.get(skiff.id)?.from).toBe(skiff.from);
  expect(() => new Terrain(new Story(), { ...fixture, roofs: [skiff] })).toThrow(/duplicate landing/);
});

test("appending a coast platform leaves the lighthouse and the keeper reachable", () => {
  const p = new Puzzle({ ...world, coast: [...world.coast, { ...skiff, from: 3900, to: 4140, y: 300 }] });
  const b = p.pair;
  b.story.restore(["start", "dark", "flight", "quay", "lantern", "gate", "tower"], 0);
  b.gateOpen = 1;
  p.opened = 8;
  expect(b.wallRight).toBeGreaterThan(keeper.x);
  const tower = b.terrain.byId.get("lighthouse");
  if (!tower) throw Error("missing lighthouse");
  b.landAt(tower.region, tower.index, keeper.x - 180);
  p.aim(lampPosition(b.view));
  p.step(1);
  expect(b.story.seen("beacon")).toBe(true);
  b.moveTo(keeper.x);
  p.step(1);
  expect(b.finished).toBe(true);
});
