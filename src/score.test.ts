import { expect, test } from "bun:test";
import { Puzzle } from "./puzzle";
import { Conductor } from "./score";
import { type District, arrange, bar, sceneFor, whistleCall } from "./song";

test("the first three notes wait for a player in the courtyard", () => {
  const p = new Puzzle();
  p.pair.story.waitingForInput = true;
  p.step(15);
  expect(p.pair.story.caption).toBe("start");
  expect(p.time).toBeGreaterThan(14);
  p.pair.story.waitingForInput = false;
  p.step(5);
  expect(p.pair.story.caption).toBe("dark");
  const opening = arrange("courtyard", 0);
  expect(opening).toEqual(whistleCall());
  expect(opening.map((n) => n.pitch)).toEqual([69, 74, 71]);
});

test("music follows the current landing when the player backtracks", () => {
  const puzzle = new Puzzle();
  const pair = puzzle.pair;
  const heard = new Set<string>();
  for (const [region, platform, x, scene] of [
    ["coast", 0, 750, "courtyard"],
    ["coast", 0, 2100, "quay"],
    ["roofs", 0, 1710, "roofs"],
    ["cistern", 0, 2080, "cistern"],
    ["coast", 4, 5000, "bells"],
    ["coast", 6, 6090, "garden"],
    ["coast", 15, 6420, "sky"],
    ["coast", 11, 10010, "tower"],
  ] as const) {
    pair.landAt(region, platform, x);
    expect(sceneFor(puzzle)).toBe(scene);
    heard.add(JSON.stringify(arrange(scene, 0)));
  }
  expect(heard.size).toBe(8);
  pair.landAt("coast", 0, 1910);
  expect(sceneFor(puzzle)).toBe("quay");
});

test("each variation stays playable and begins notes inside its own measure", () => {
  const districts: District[] = [
    "courtyard",
    "quay",
    "roofs",
    "cistern",
    "bells",
    "garden",
    "sky",
    "tower",
    "home",
  ];
  for (const district of districts) {
    const notes = Array.from({ length: 24 }, (_, index) => arrange(district, index)).flat();
    expect(
      notes.every(
        (n) =>
          n.at >= 0 &&
          n.at < bar &&
          n.duration > 0 &&
          Number.isInteger(n.pitch) &&
          n.pitch >= 36 &&
          n.pitch <= 96 &&
          n.level > 0 &&
          Math.abs(n.pan) <= 1,
      ),
      district,
    ).toBe(true);
  }
});

test("the keeper finishes her call even if beacon and reunion occur in one frame", () => {
  for (const sameFrame of [true, false]) {
    const conductor = new Conductor();
    conductor.advance("tower", 0);
    const call = conductor.advance(sameFrame ? "home" : "beacon", 0.1);
    expect(call?.notes).toEqual(whistleCall());
    expect(conductor.advance("home", 0.3)).toBeUndefined();
    const answer = conductor.advance("home", 0.1 + bar);
    expect(answer?.scene).toBe("home");
    expect(answer?.at).toBeCloseTo(0.145 + bar);
    expect(answer?.notes.find((n) => n.voice === "whistle")).toMatchObject({ pitch: 67, at: 0 });
    expect(conductor.advance("home", 0.2 + bar)).toBeUndefined();
  }
});

test("a late arrival gets the answer immediately and never replays missed measures", () => {
  const conductor = new Conductor();
  conductor.advance("beacon", 0);
  expect(conductor.advance("beacon", bar * 2)).toBeUndefined();
  expect(conductor.advance("home", 5.2)?.at).toBeCloseTo(5.245);
  expect(conductor.advance("home", 110)?.at).toBeGreaterThanOrEqual(110);
  expect(conductor.advance("home", 110.08)).toBeUndefined();
});
