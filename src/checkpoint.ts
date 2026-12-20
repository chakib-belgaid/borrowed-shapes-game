import type { Broken, Layout, Region } from "./archipelago";
import { type Portable, Puzzle } from "./puzzle";
import { type Page, isPage, buds } from "./story";

type Checkpoint = {
  region: Region;
  platform: number;
  landing?: string;
  pages: Page[];
  petals: number;
  broken: Broken[];
  held?: Portable;
  reserve?: Portable;
};
export const slot = "borrowed-shapes.archipelago.v1";

// Keep valid landings from older saves even if a form field is absent or damaged.
const portable = (name: unknown): Portable | undefined =>
  name === "moon" || name === "flower" || name === "cage" ? name : undefined;

// The original save slot used the row number in each district. Freeze that
// order here so an insertion in the live terrain cannot move an old save.
const legacyLandings: Record<Region, readonly string[]> = {
  coast: [
    "quay",
    "sluice",
    "east-pier",
    "bell-approach",
    "bell-tower",
    "ferry",
    "windward",
    "jasmine",
    "gatehouse",
    "steps-west",
    "steps-east",
    "lighthouse",
  ],
  roofs: [
    "red-eaves",
    "swinging-roof",
    "windmill",
    "kite-shrine",
    "sky-east",
    "sky-west",
    "loft",
    "kitemaker",
  ],
  cistern: [
    "well-mouth",
    "star-raft",
    "vault",
    "ink-shrine",
    "far-pier",
    "lower-pier",
    "well",
    "diver",
    "well-car",
  ],
};

export function capture(p: Puzzle): string | undefined {
  const { region, platform, grounded, story, broken, supported } = p.pair;
  if (!story.seen("flight") || story.reunited || !grounded || supported || p.casting) return;
  const floor = p.pair.footing;
  if (!floor.checkpoint) return;
  const state: Checkpoint = {
    region,
    platform,
    landing: floor.id,
    pages: story.journal,
    petals: story.petals,
    broken: [...broken],
    held: portable(p.held),
    reserve: p.reserve,
  };
  return JSON.stringify(state);
}

export function resume(data: string | null, layout?: Layout): Puzzle | undefined {
  if (!data) return;
  try {
    const { region, platform, landing, pages, petals, broken, held, reserve } = JSON.parse(
      data,
    ) as Checkpoint;
    if (region !== "coast" && region !== "roofs" && region !== "cistern") return;
    if (
      !Array.isArray(pages) ||
      !pages.every(isPage) ||
      !pages.includes("flight") ||
      pages.includes("home") ||
      pages.includes("dawn") ||
      pages.length !== new Set(pages).size
    )
      return;
    if (
      !Number.isInteger(petals) ||
      petals < 0 ||
      petals > buds.length ||
      !Array.isArray(broken) ||
      !broken.every((pane) => pane === "silk" || pane === "glass")
    )
      return;
    if (region !== "coast" && (!pages.includes("lantern") || !pages.includes(region))) return;
    if (!Number.isSafeInteger(platform) || platform < 0) return;
    const id = landing === undefined ? legacyLandings[region][platform] : landing;
    if (typeof id !== "string") return;
    const game = new Puzzle(layout);
    const pair = game.pair;
    const floor = pair.terrain.byId.get(id);
    if (!floor?.checkpoint || floor.region !== region) return;
    game.opened = 8;
    pair.story.restore(pages, petals);
    pair.gateOpen = pair.story.seen("gate") ? 1 : 0;
    for (const pane of broken) pair.broken.add(pane);
    // Save the landing, never an airborne position or camera.
    // Avoid loading inside the sluice or behind a moving gate.
    let x = (floor.from + floor.to) / 2;
    if (floor.id === "quay") x = pages.includes("lantern") ? 2010 : 1050;
    if (floor.id === "sluice") x = 3050;
    pair.landAt(region, floor.index, x);
    game.restoreForms(portable(held), portable(reserve));
    return game;
  } catch {
    return;
  }
}

export class Saves {
  private recent = "";
  available = true;
  load() {
    try {
      this.recent = localStorage.getItem(slot) ?? "";
      return resume(this.recent);
    } catch {
      this.available = false;
      return;
    }
  }
  write(p: Puzzle) {
    const data = capture(p);
    if (!data || data === this.recent || !this.available) return;
    this.recent = data;
    try {
      localStorage.setItem(slot, data);
    } catch {
      this.available = false;
    }
  }
  clear() {
    this.recent = "";
    try {
      localStorage.removeItem(slot);
    } catch {
      this.available = false;
    }
  }
}
