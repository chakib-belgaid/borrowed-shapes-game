import { expect, test } from "bun:test";
import { capture, resume } from "./checkpoint";
import { Puzzle } from "./puzzle";
import { Story, type Page, journalText, keeper, pageText } from "./story";

test("the keeper’s unfinished call can be read in the courtyard without sound", () => {
  const story = new Story();
  expect(story.caption).toBe("start");
  expect(pageText("start")).toEqual(["The Keeper’s Song", "Every evening I whistled three notes."]);
  story.advance(5, 720, false);
  story.advance(1 / 120, 720, false);
  expect(story.caption).toBe("dark");
  expect(pageText("dark")[1]).toBe("You always whistled the fourth.");
  expect(story.journal).toEqual(["start", "dark"]);
});

const roofs: Page[] = ["roofs", "leap", "loft"];
const cistern: Page[] = ["cistern", "dash", "well"];

for (const first of ["roofs", "cistern"]) {
  test(`the keeper’s letters survive a save with ${first} first`, () => {
    const journey = new Puzzle();
    journey.opened = 8;
    const [early, late] = first === "roofs" ? [roofs, cistern] : [cistern, roofs];
    const pages: Page[] = ["start", "dark", "flight", "quay", "lantern", ...early];
    journey.pair.story.restore(pages, 0);
    const restored = resume(capture(journey) ?? null);
    if (!restored) throw Error("Missing journal after reload");
    const story = restored.pair.story;
    expect(story.journal).toEqual(pages);
    expect(story.caption).toBeUndefined();
    for (const id of [...early, ...late]) story.mark(id);
    expect(story.journal).toEqual([...pages, ...late]);
    expect(journalText("roofs")).toContain("swallow");
    expect(journalText("well")).toContain("shadows");
    expect(pageText("quay")[1]).toContain("Wisp saved the last spark");
    expect(pageText("breach")[1]).toContain("Only the last swallow");
  });
}

test("the optional stops and notes give clues without naming the player before the reunion", () => {
  const beforeHome: Page[] = [
    "start",
    "dark",
    "flight",
    "quay",
    "lantern",
    ...roofs,
    "kitemaker",
    ...cistern,
    "diver",
    "breach",
    "towers",
    "draft",
    "bell",
    "garden",
    "bloom",
    "aqueduct",
    "roost",
    "observatory",
    "ridge",
    "gate",
    "tower",
    "beacon",
  ];
  for (const page of beforeHome) {
    const [, line] = pageText(page);
    const entry = journalText(page);
    expect(entry).not.toBe(line);
    expect(`${line} ${entry}`).not.toMatch(/\bmy (own )?shadow\b/i);
  }
  expect(journalText("home")).toContain("I sent my own shadow out to find the last swallow");
  expect(pageText("dawn")[1]).toContain("every shadow");
});

test("lighting the beacon at the keeper’s feet still shows the call, answer and dawn in order", () => {
  const story = new Story();
  story.restore(["start", "dark", "flight", "quay", "lantern", "breach", "towers", "garden", "tower"], 0);
  story.mark("beacon");
  story.mark("home");
  expect(story.reunited).toBe(true);
  story.advance(1 / 120, keeper.x, true);
  expect(story.caption).toBe("beacon");
  expect(pageText("beacon")[1]).toContain("three notes");
  story.advance(2.5, keeper.x, true);
  expect(story.caption).toBe("home");
  expect(pageText("home")[1]).toMatch(/fourth.*my shadow/);
  story.advance(1.2, keeper.x, true);
  expect(story.current).toBe("dawn");
  expect(story.caption).toBe("home");
  story.advance(1.3, keeper.x, true);
  expect(story.caption).toBe("dawn");
  expect(story.journal.slice(-3)).toEqual(["beacon", "home", "dawn"]);
});
