import { capture, resume } from "./checkpoint";
import { type District, branches, leapTargets } from "./archipelago";
import { test, expect } from "bun:test";
import { Pair, door, ledges, gate, beacon } from "./motion";
import { gap, halfBody, lens, miniature, prisms, sluice, span } from "./optics";
import { Puzzle } from "./puzzle";
import { coastLights, origin, props } from "./light";
import { Story, lantern, keeper, lampPosition, rope, buds } from "./story";

function solve(ignite = true) {
  const p = new Puzzle();
  p.aim(props.spoon);
  p.step(0.6);
  p.borrow();
  expect(p.held).toBe("spoon");
  p.tilt(0.32);
  p.step(0.6);
  p.turn();
  p.step(0.6);
  p.turn();
  p.step(0.6);
  p.tilt(-0.24);
  p.step(4.5);
  expect(p.phase).toBe("escaped");
  if (ignite) {
    go(p, 2050);
    lightAt(p, lantern.x, lantern.y);
    expect(p.pair.story.seen("lantern")).toBe(true);
    // Isolate the original optical puzzles once both districts have been completed.
    p.pair.story.mark("breach");
  }
  return p;
}
function go(p: Puzzle, x: number, jump = false) {
  if (jump) p.pair.jump();
  p.pair.moveTo(x);
  p.step(Math.abs(p.root.x - x) / 360 + 1);
}
function take(p: Puzzle, i: number) {
  const at = { ...p.root };
  p.aim(coastLights[i]);
  p.step(1.2);
  expect(p.root.x).toBeCloseTo(at.x, 3);
  expect(p.root.y).toBe(at.y);
  expect(p.preview).toBe(coastLights[i].name);
  p.borrow();
  expect(p.held).toBe(coastLights[i].name);
}

test("Wisp can change target mid-jump while Shadow keeps walking to the locked door", () => {
  const p = new Pair();
  const light = { ...p.wisp };
  p.walk(1);
  p.jump();
  for (let i = 0; i < 24; i++) p.advance(1 / 120, false);
  expect(p.grounded).toBe(false);
  expect(p.wisp).toEqual(light);
  const feet = { ...p.root };
  const speed = p.vy;
  p.aim({ x: 1e6, y: -1e6 });
  for (let i = 0; i < 12; i++) p.advance(1 / 120, false);
  expect(p.root.x).toBeGreaterThan(feet.x);
  expect(p.root.y).toBeLessThan(feet.y);
  expect(p.vy).toBeGreaterThan(speed);
  expect(p.wisp.x).toBeGreaterThan(light.x);
  expect(p.wisp.y).toBeLessThan(light.y);
  for (let i = 0; i < 240; i++) p.advance(1 / 120, false);
  expect(p.wisp.y).toBeCloseTo(p.lightBounds.top);
  expect(p.wisp.x).toBeCloseTo(p.lightBounds.right);
  expect(p.root.x).toBe(door - 66);
  expect(p.root.y).toBe(origin.y);
});

test("jumps can start just after an edge or queue just before landing", () => {
  const p = new Pair();
  p.root = { x: 3570, y: origin.y };
  p.platform = 1;
  p.walk(1);
  for (let i = 0; i < 400 && p.root.x < 3690; i++) p.advance(1 / 120, true);
  expect(p.grounded).toBe(false);
  p.jump();
  for (let i = 0; i < 8; i++) p.advance(1 / 120, true);
  expect(p.vy).toBeLessThan(0);
  for (let i = 0; i < 120 && (p.vy < 0 || p.root.y < 630); i++) p.advance(1 / 120, true);
  p.jump();
  for (let i = 0; i < 18; i++) p.advance(1 / 120, true);
  expect(p.platform).toBe(2);
  expect(p.vy).toBeLessThan(0);
});

function lightAt(p: Puzzle, x: number, y: number) {
  const fixed = { ...p.root };
  p.aim({ x, y });
  p.step(0.9);
  expect(p.root.x).toBeCloseTo(fixed.x, 3);
  expect(p.root.y).toBe(fixed.y);
  return p.pair.optic?.state;
}

test("the ink tip changes length, pivots, and touches only a reachable, aligned socket", () => {
  const root = { x: 2100, y: gap.floor };
  const cast = (x: number, y: number) => span(root, { x, y }, prisms[0]);
  expect(cast(1770, 706).state).toBe("short");
  expect(cast(1771, 706).tip.x).toBeGreaterThan(cast(1770, 706).tip.x);
  expect(cast(1980, 706).state).toBe("short");
  const angled = cast(1870, 664);
  expect(angled.state).toBe("tilted");
  expect(angled.tip.y).toBeGreaterThan(prisms[0].socket.y);
  expect(cast(1870, 748).tip.y).toBeLessThan(prisms[0].socket.y);
  expect(cast(1855, 706).state).toBe("joined");
  expect(cast(1855, 706).tip).toEqual(prisms[0].socket);
  const rim = cast(1836, 706);
  expect(rim.tip.x).toBeLessThan(prisms[0].socket.x);
  expect(rim.state).toBe("joined");
  expect(span({ x: 1860, y: gap.floor }, { x: 1855, y: 706 }, prisms[0]).state).toBe("short");
});

test("a missed cast leads into the cistern, both rims work and re-aiming preserves contact over water", () => {
  const p = solve();
  go(p, 2100);
  expect(lightAt(p, 1770, 706)).toBe("short");
  expect(lightAt(p, 1870, 664)).toBe("tilted");
  go(p, 2440, true);
  expect(p.pair.region).toBe("cistern");
  expect(p.pair.platform).toBe(2);
  climbSteps(p);
  expect(lightAt(p, 1855, 706)).toBe("joined");
  go(p, 2460, true);
  expect(p.pair.supported).toBe(true);
  expect(lightAt(p, 2600, 320)).toBe("joined");
  go(p, 2890);
  expect(p.pair.platform).toBe(1);
  expect(lightAt(p, 3005, 706)).toBe("joined");
  go(p, 2030);
  expect(p.pair.platform).toBe(0);
  expect(p.pair.arrivals).toBe(0);
});

test("clearance is continuous, solid from both sides, and safe while ink is under stone", () => {
  const p = solve();
  go(p, 2100);
  expect(lightAt(p, 1855, 706)).toBe("joined");
  go(p, 3500);
  expect(p.root.x).toBe(sluice.left - halfBody);
  go(p, 3500, true);
  expect(p.root.x).toBe(sluice.left - halfBody);
  p.pair.stop();
  expect(lightAt(p, lens.x, 410)).toBe("tall");
  expect(lightAt(p, lens.x - 240, 220)).toBe("tall");
  expect(miniature({ x: lens.x, y: 265 }).height).toBeGreaterThan(
    miniature({ x: lens.x, y: 264 }).height,
  );
  expect(lightAt(p, lens.x, 220)).toBe("small");
  go(p, lens.x);
  expect(p.pair.supported).toBe(true);
  expect(lightAt(p, lens.x, 410)).toBe("small");
  go(p, 3580, true);
  expect(p.pair.optic).toBeUndefined();
  go(p, 3040);
  expect(p.root.x).toBe(sluice.right + halfBody);
  // Keep the leftward walk active while Wisp shrinks Shadow.
  p.aim({ x: lens.x, y: 220 });
  p.step(0.35);
  expect(p.pair.optic?.state).toBe("small");
  expect(p.pair.supported).toBe(true);
  expect(p.root.x).toBeLessThan(sluice.right);
  p.step(1.7);
  expect(p.root.x).toBeCloseTo(3040, 1);
});

test("a fast escape keeps the last spark and swallow in the story while the world moves on", () => {
  const story = new Story();
  story.advance(3, 728, true);
  story.advance(0.1, 728, true);
  expect(story.current).toBe("flight");
  expect(story.caption).toBe("dark");
  story.advance(2.5, 1940, true);
  expect(story.current).toBe("quay");
  expect(story.caption).toBe("flight");
  story.advance(2.5, 1940, true);
  expect(story.caption).toBe("quay");
  story.advance(5.3, 1940, true);
  expect(story.caption).toBeUndefined();
  expect(story.journal).toEqual(["start", "dark", "flight", "quay"]);
});

test("the ferry lamp needs Wisp and keeps the harbor awake on a return visit", () => {
  const p = solve(false);
  go(p, 2070);
  expect(lightAt(p, 1855, 706)).toBeUndefined();
  expect(p.pair.story.current).toBe("quay");
  lightAt(p, lantern.x, lantern.y);
  expect(lightAt(p, 1855, 706)).toBeUndefined();
  go(p, 1450);
  go(p, 2070);
  lightAt(p, lantern.x, lantern.y);
  expect(p.drain().filter((v) => v === "lantern")).toHaveLength(1);
  expect(new Puzzle().pair.story.seen("lantern")).toBe(false);
});

test("only a jump into the pull rings the bell and lifts the submerged deck", () => {
  const p = new Puzzle();
  p.opened = 8;
  p.pair.root = { x: rope.x, y: ledges[4].y };
  p.pair.platform = 4;
  p.resize({ left: 0, right: 1672, top: 0 });
  lightAt(p, rope.x, rope.y);
  expect(p.pair.story.deckRise).toBe(0);
  go(p, rope.x, true);
  go(p, 5210);
  go(p, 5620, true);
  expect(p.pair.arrivals).toBe(0);
  expect(p.pair.platform).toBe(5);
  expect(p.pair.story.deckRise).toBe(1);
});

test("the complete route wakes the coast and reunites Shadow with the keeper", () => {
  const p = solve();
  go(p, 2100);
  expect(lightAt(p, 1855, 706)).toBe("joined");
  go(p, 3120);
  expect(p.pair.platform).toBe(1);
  expect(lightAt(p, 3320, 220)).toBe("small");
  go(p, 3590);
  go(p, 4010, true);
  go(p, 4370, true);
  expect(p.pair.platform).toBe(3);
  go(p, 4660);
  go(p, 5020, true);
  expect(p.pair.arrivals).toBe(1);
  expect(p.pair.platform).toBe(3);
  take(p, 0);
  go(p, 4660);
  go(p, 5020, true);
  expect(p.pair.platform).toBe(4);
  p.release();
  expect(p.pair.story.deckRise).toBe(0);
  go(p, rope.x, true);
  expect(p.pair.story.deckRise).toBe(1);
  go(p, 5210);
  go(p, 5630, true);
  go(p, 6120, true);
  expect(p.pair.platform).toBe(6);
  go(p, 6350);
  go(p, 7340, true);
  expect(p.pair.arrivals).toBe(2);
  expect(p.pair.platform).toBe(6);
  take(p, 2);
  go(p, 7640);
  expect(p.pair.platform).toBe(7);
  expect(p.pair.story.petals).toBe(buds.length);
  p.release();
  go(p, 8260, true);
  expect(p.pair.platform).toBe(8);
  go(p, 8620);
  expect(p.root.x).toBeLessThan(gate);
  expect(p.pair.gateOpen).toBe(0);
  go(p, 8260);
  take(p, 4);
  go(p, 8650);
  expect(p.pair.gateOpen).toBe(1);
  p.release();
  go(p, 9040, true);
  go(p, 9450, true);
  go(p, beacon, true);
  expect(p.pair.platform).toBe(ledges.length - 1);
  expect(p.pair.finished).toBe(false);
  const lamp = lampPosition(p.pair.view);
  lightAt(p, lamp.x, lamp.y);
  expect(p.pair.story.seen("beacon")).toBe(true);
  expect(p.pair.finished).toBe(false);
  go(p, keeper.x);
  expect(p.pair.finished).toBe(true);
  p.step(5);
  expect(p.pair.story.current).toBe("dawn");
  expect(p.pair.story.journal).toEqual([
    "start",
    "dark",
    "flight",
    "quay",
    "lantern",
    "breach",
    "towers",
    "bell",
    "garden",
    "bloom",
    "gate",
    "tower",
    "beacon",
    "home",
    "dawn",
  ]);
  expect(p.pair.camera).toBeGreaterThan(8620);
  expect(p.drain().filter((v) => v === "finish")).toHaveLength(1);
});

test("cropped views protect the controls but leave the hanging moon accessible", () => {
  const p = new Puzzle();
  p.resize({ left: 0, right: 1672, top: 96, controlsBottom: 212 });
  p.aim(props.moon);
  p.step(1);
  expect(p.form).toBe("moon");
  p.aim({ x: 0, y: 0 });
  p.step(1);
  expect(p.wisp).toEqual({ x: 32, y: 242 });
  expect(p.root).toEqual(origin);
});

test("the source, tip and ring remain visible on either bank in portrait", () => {
  const p = solve();
  p.resize({ left: 263, right: 1409, top: 0 });
  go(p, 2000);
  expect(p.pair.view.right).toBeGreaterThan(prisms[0].socket.x + 24);
  expect(lightAt(p, 1865, 706)).toBe("joined");
  go(p, 2860);
  expect(p.pair.view.left).toBeLessThan(prisms[1].socket.x - 24);
  expect(lightAt(p, 3005, 706)).toBe("joined");
});

test("the locked exit stays inside the phone crop, and a missed first jump returns near the edge", () => {
  const p = new Puzzle();
  p.resize({ left: 263, right: 1409, top: 0 });
  go(p, 1580);
  expect(p.root.x).toBeLessThan(1409 - 60);
  p.resize({ left: 0, right: 1672, top: 0 });
  expect(p.pair.camera).toBe(0);
  const trip = solve(false);
  go(trip, 2400);
  expect(trip.pair.arrivals).toBe(1);
  expect(trip.root.x).toBeGreaterThan(1960);
  expect(trip.root.y).toBe(origin.y);
  lightAt(trip, lantern.x, lantern.y);
  trip.pair.story.mark("breach");
  expect(lightAt(trip, 1855, 706)).toBe("joined");
  go(trip, 2850);
  expect(trip.pair.platform).toBe(1);
});

function visit(p: Puzzle, region: District, returnToQuay = true) {
  const b = branches[region],
    { pair } = p;
  if (region === "roofs") {
    go(p, 1910);
    for (const [x, i] of [
      [1715, 0],
      [1480, 1],
      [1660, 2],
      [1720, 2],
      [1920, 3],
    ]) {
      go(p, x, pair.region !== region || i !== pair.platform);
      expect(pair.region).toBe(region);
      expect(pair.platform, `jump at ${x}`).toBe(i);
    }
    for (const i of [4, 5, 6]) {
      const aim = leapTargets(region, i - 1)[0];
      lightAt(p, aim.x, aim.y);
      expect(pair.technique("leap")).toBe(true);
      p.step(1.3);
      expect(pair.platform, `roof ${i}`).toBe(i);
      expect(pair.grounded).toBe(true);
    }
    expect(pair.cameraY).toBeLessThan(-1000);
  } else {
    go(p, 2010);
    expect(pair.canDrop).toBe(true);
    pair.drop();
    p.step(0.6);
    for (const [x, i] of [
      [2250, 1],
      [2450, 2],
      [2830, 3],
    ]) {
      go(p, x);
      expect(pair.region).toBe(region);
      expect(pair.platform).toBe(i);
    }
    expect(pair.technique("dash")).toBe(true);
    expect(pair.technique("dash")).toBe(false);
    p.step(1.2);
    expect(pair.broken.has("glass")).toBe(true);
    expect(pair.platform).toBe(4);
    if (pair.canLeap) {
      go(p, 3400);
      const diver = leapTargets("cistern", 4)[0];
      lightAt(p, diver.x, diver.y);
      pair.technique("leap");
      p.step(1);
      expect(pair.story.seen("diver")).toBe(true);
      lightAt(p, 3390, 980);
      pair.technique("leap");
      p.step(1.3);
      expect(pair.platform).toBe(4);
    }
    go(p, 3030);
    expect(pair.platform).toBe(5);
    expect(pair.technique("dash")).toBe(true);
    p.step(1);
    expect(pair.platform).toBe(6);
    expect(pair.cameraY).toBeGreaterThan(750);
  }
  expect(pair.story.seen(b.gift)).toBe(true);
  expect(pair.story.seen(b.exit)).toBe(true);
  if (!returnToQuay) return;
  if (region === "cistern") {
    go(p, 2480);
    expect(pair.technique("dash")).toBe(true);
    p.step(0.6);
    expect(pair.platform).toBe(8);
    expect(capture(p)).toBeUndefined();
    const before = p.root.y;
    p.aim({ x: 2000, y: 1100 });
    p.step(0.8);
    expect(p.wisp.x).toBeCloseTo(2000, 2);
    expect(p.wisp.y).toBeCloseTo(1100, 2);
    expect(p.root.y).toBeLessThan(before - 100);
    expect(p.root.y).toBeGreaterThan(900);
    p.step(2);
  } else {
    if (pair.canDash) {
      pair.technique("dash");
      p.step(1);
      expect(pair.story.seen("kitemaker")).toBe(true);
    } else {
      go(p, 1415);
      pair.drop();
      p.step(1.5);
      expect(pair.platform).toBe(1);
    }
    pair.drop();
    p.step(2);
  }
  expect(pair.region).toBe("coast");
  expect(pair.platform).toBe(0);
  go(p, 2010);
}
function getToHub() {
  const p = solve(false);
  go(p, 2020);
  expect(p.pair.canDrop).toBe(false);
  expect(p.pair.technique("dash")).toBe(false);
  expect(p.pair.technique("leap")).toBe(false);
  lightAt(p, lantern.x, lantern.y);
  return p;
}
for (const order of [
  ["roofs", "cistern"],
  ["cistern", "roofs"],
] as const) {
  test(`explore ${order.join(" then ")} and chain leap and dash across the sealed bay`, () => {
    const p = getToHub();
    visit(p, order[0]);
    expect(p.pair.story.seen("breach")).toBe(false);
    visit(p, order[1]);
    expect(p.pair.arrivals).toBe(0);
    lightAt(p, lantern.x, lantern.y);
    expect(p.pair.technique("leap")).toBe(true);
    p.step(order[0] === "roofs" ? 0.47 : 0.1);
    expect(p.pair.technique("dash")).toBe(true);
    p.step(1.6);
    expect(p.pair.story.seen("breach")).toBe(true);
    expect(p.pair.platform).toBe(1);
    expect(p.pair.arrivals).toBe(0);
    expect(lightAt(p, 3005, 706)).toBe("joined");
    go(p, 2050);
    expect(p.pair.platform).toBe(0);
  });
}

test("a save restores only a safe landing, keeps learned moves and rejects damaged data", () => {
  const p = getToHub();
  expect(resume(null)).toBeUndefined();
  expect(resume("bad")).toBeUndefined();
  expect(capture(new Puzzle())).toBeUndefined();
  visit(p, "cistern", false);
  const save = capture(p);
  expect(save).toBeDefined();
  const copy = resume(save ?? null);
  expect(copy?.pair.region).toBe("cistern");
  expect(copy?.pair.story.journal).toEqual(p.pair.story.journal);
  expect(copy?.pair.broken.has("glass")).toBe(true);
  expect(copy?.pair.canDash).toBe(true);
  expect(copy?.pair.canLeap).toBe(false);
  expect(copy?.pair.platform).toBe(6);
  expect(resume((save ?? "").replace('"landing":"well"', '"landing":"missing"'))).toBeUndefined();
  p.pair.jump();
  p.step(0.1);
  expect(capture(p)).toBeUndefined();
});

test("Ink Dash alone cannot break the high seal and dropping to the steps recharges it", () => {
  const p = getToHub();
  visit(p, "cistern");
  go(p, 2150);
  expect(p.pair.technique("dash")).toBe(true);
  p.step(1.3);
  expect(p.pair.story.seen("breach")).toBe(false);
  expect(p.pair.region).toBe("cistern");
  expect(p.pair.platform).toBe(2);
  expect(p.pair.arrivals).toBe(0);
  expect(p.pair.canDash).toBe(true);
});

function climbSteps(p: Puzzle) {
  go(p, 2380);
  go(p, 2200, true);
  expect(p.pair.platform).toBe(1);
  go(p, 2050, true);
  expect(p.pair.platform).toBe(0);
  go(p, 2010, true);
  expect(p.pair.region).toBe("coast");
}
test("a full hand climb reaches the roofs without the car, with the raft at different phases", () => {
  for (const phase of [0, 0.5, 1.3, 1.7, 2.4, 3.8]) {
    const p = getToHub();
    visit(p, "cistern", false);
    p.step(phase);
    go(p, 2720);
    go(p, 2960, true);
    expect(p.pair.platform).toBe(5);
    go(p, 2770, true);
    expect(p.pair.platform).toBe(3);
    go(p, 2640);
    go(p, 2470, true);
    expect(p.pair.platform).toBe(2);
    climbSteps(p);
    expect(p.pair.arrivals).toBe(0);
    visit(p, "roofs");
    expect(p.pair.arrivals).toBe(0);
  }
});
test("the diver opens a physical second descent at the bells", () => {
  const p = getToHub();
  p.pair.story.mark("leap");
  p.pair.landAt("cistern", 7, 3830);
  lightAt(p, 3850, 620);
  p.pair.technique("leap");
  p.step(1.2);
  expect(p.pair.region).toBe("coast");
  expect(p.pair.platform).toBe(2);
  expect(p.pair.canDrop).toBe(false);
  p.pair.story.mark("diver");
  p.pair.drop();
  p.step(1);
  expect(p.pair.region).toBe("cistern");
  expect(p.pair.platform).toBe(7);
  expect(p.pair.arrivals).toBe(0);
});
