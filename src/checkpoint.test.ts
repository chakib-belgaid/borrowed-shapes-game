import { expect, test } from "bun:test";
import { world } from "./archipelago";
import { capture, resume, slot } from "./checkpoint";

const oldSave = {
  region: "cistern",
  platform: 1,
  pages: ["start", "dark", "flight", "quay", "lantern", "cistern", "dash", "roofs", "leap"],
  petals: 0,
  broken: ["glass"],
};

test("a legacy landing in each district upgrades on the next save", () => {
  expect(slot).toBe("borrowed-shapes.archipelago.v1");
  for (const [region, platform, id] of [
    ["cistern", 1, "star-raft"],
    ["roofs", 3, "kite-shrine"],
    ["coast", 1, "sluice"],
  ] as const) {
    const saved = { ...oldSave, region, platform };
    const game = resume(JSON.stringify(saved));
    if (!game) throw new Error(`Lost the old ${region} landing`);
    expect(game.pair.footing.id).toBe(id);
    expect(game.root.y).toBe(game.pair.footing.y);
    expect(JSON.parse(capture(game) ?? "null")).toEqual({ ...saved, landing: id });
  }
});

test("a stable ID takes precedence over the old row and chooses its own safe position", () => {
  const saved = { ...oldSave, region: "coast", platform: 1, landing: "quay" };
  const game = resume(JSON.stringify(saved));
  expect(game?.pair.footing.id).toBe("quay");
  expect(game?.root.x).toBe(2010);
});

test("bad IDs and moving well cars cannot fall back to a safe row", () => {
  for (const landing of ["no-such-platform", "quay", "well-car", "", null, 1]) {
    expect(resume(JSON.stringify({ ...oldSave, landing }))).toBeUndefined();
  }
  for (const platform of [-1, 1.5, 8, 900]) {
    expect(resume(JSON.stringify({ ...oldSave, platform }))).toBeUndefined();
  }
});

test("legacy row numbers use the original order when terrain is rearranged", () => {
  const layout = { ...world, cistern: [...world.cistern].reverse() };
  const game = resume(JSON.stringify(oldSave), layout);
  expect(game?.pair.footing.id).toBe("star-raft");
  expect(game?.pair.platform).toBe(layout.cistern.length - 2);
});

test("a legacy ferry save restores the raised deck before movement resumes", () => {
  const saved = { ...oldSave, region: "coast", platform: 5, pages: [...oldSave.pages, "towers", "bell"] };
  const game = resume(JSON.stringify(saved));
  expect(game?.pair.footing.id).toBe("ferry");
  expect(game?.root.y).toBe(469);
  game?.step(1 / 120);
  expect(game?.pair.grounded).toBe(true);
});
