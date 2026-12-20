import { type Point, type View, ease } from "./light";

export const lantern = { x: 2410, y: 430 };
export const rope = { x: 5070, y: 249 };
export const buds = [6500, 6800, 7100];
export const beacon = 10070;
export const keeper = { x: 10265, y: 447 };

export function lampPosition(view: View) {
  // Raise the tower from its foot. On short screens keep the lamp in Wisp's reach.
  const top = Math.min(keeper.y - 104, Math.max(108, view.top + 89, (view.controlsBottom ?? 0) + 45));
  const h = (keeper.y - top) / (0.82 - 0.172);
  return { x: beacon, y: top, base: keeper.y - 0.82 * h, h, w: (h * 2) / 3 };
}

const pages = {
  start: ["The Keeper’s Song", "Every evening I whistled three notes."],
  dark: ["The Keeper’s Song", "You always whistled the fourth."],
  flight: ["The last swallow", "There she is. She’s circling back for you."],
  quay: ["Lantern Quay", "The storm put out our lamp. Wisp saved the last spark."],
  lantern: ["Lantern Quay", "The town’s shadows came loose and drifted out to sea."],
  roofs: ["The Kite Quarter", "I sent a letter up on a kite."],
  leap: ["Wisp Leap", "One tug meant yes. Two meant no."],
  loft: ["The windlass", "The reply came down on a scrap of sailcloth."],
  kitemaker: ["A lost shadow", "The kite maker’s shadow takes up the slack."],
  cistern: ["The Star Cistern", "I called down the well. Someone called back."],
  dash: ["Ink Dash", "A cuttlefish vanished in a thumbprint of ink."],
  well: ["The well lift", "The diver sent a note up in the bucket."],
  diver: ["A lost shadow", "The diver’s shadow surfaces in a ring of bubbles."],
  breach: ["Lantern Quay", "Only the last swallow could lead our shadows home."],
  draft: ["The salt wind", "Beneath the bells the sea breathes out."],
  aqueduct: ["The sky aqueduct", "The swallows drank here without ever landing."],
  roost: ["Swallows’ Roost", "My blue thread, woven through the nest."],
  observatory: ["The wind observatory", "I learned the tune on this roof."],
  ridge: ["The high road", "From up here the boats look sewn to the sea."],
  towers: ["The Drowned Bells", "I opened the door. “Go and find her,” I said."],
  bell: ["The Drowned Bells", "The school bell rings. The ferry answers."],
  garden: ["The Hanging Gardens", "I thought you’d be back before the kettle boiled."],
  bloom: ["The Hanging Gardens", "Three petals on my sill. One for each note."],
  gate: ["The keeper’s gate", "I sat up all night listening for that gate."],
  tower: ["The last spark", "My hands shake as I raise the lantern."],
  beacon: ["The keeper", "I whistle the same three notes. Then I wait."],
  home: ["The keeper", "You whistle the fourth. You’re my shadow."],
  dawn: ["The Keeper’s Song", "By dawn, every shadow has found its feet."],
} as const;
export type Page = keyof typeof pages;
export const isPage = (key: unknown): key is Page => typeof key === "string" && Object.hasOwn(pages, key);
export type StoryNote = "lantern" | "bell" | "bloom" | "beacon";
export const pageText = (page: Page) => pages[page];

// The keeper's memories accompany each line in the journal. Either district
// can be visited first, and the high road can bypass the bell and the gate.
const letters: Record<Page, string> = {
  start:
    "I’d climb the last twelve steps with the oil tin knocking against my knee. At the top I’d set it down, lean over the rail and whistle.",
  dark: "Sometimes you made me wait. Just when I’d given up and turned to go in, there it was, right behind me.",
  flight:
    "I’d know that forked tail anywhere. She slept above my window and made small, cross noises whenever I turned a page.",
  quay: "A wave came clean over the rail and knocked the glass out of my hands. I thought the wick was cold until a little blue flame crawled out from under my thumb.",
  lantern:
    "The ferryman leaned over the side with a lamp. His own shadow floated past, still wearing his hat.",
  roofs:
    "“To whoever can see over the roofs. Have you seen the swallow from the lighthouse? Please tie your answer to the string.”",
  leap: "I asked the kite maker if he could see her. The string jerked so hard it cut my finger.",
  loft: "“Brass cage in the west courtyard. She’s alive. I can hear her pecking at the catch.”",
  kitemaker: "He can tie a bowline with his eyes shut. His shadow can do it behind its back.",
  cistern:
    "The pearl diver knew my voice through half a mile of pipe. She told me to put my ear against the iron and listen.",
  dash: "The diver taught me to do that with a pen. A dab of ink, a flick of the wrist and a little black fish shoots across the page.",
  well: "“There are shadows down here too, pressed against the grating. Bring the bird to the water and they’ll follow her out.”",
  diver:
    "She once told me the hardest part of a dive was the last arm’s length. You can see the sky so clearly you forget there’s still water above you.",
  breach:
    "Even in a squall the swallows could find the way back to their own eaves. Every year our lost shadows followed them in. This year all but one had flown south.",
  draft:
    "On windy days we’d stand over the grating and let the salt air fill our sleeves. My coat would puff up like a sail.",
  aqueduct:
    "I used to sit astride the channel with my feet in the water. If I kept still, I could feel their wingtips brush my knees.",
  roost:
    "I spent a week blaming the cat for the loose hem of my blue coat. Then I saw her fly off with a whole beakful.",
  observatory:
    "The old keeper taught me three notes to call him down from the ladder. I never did find out where you learned the fourth.",
  ridge:
    "I used to trace their wakes on the back of a chart. The ferry always left a loop where the captain turned to wave at his daughter.",
  towers:
    "A keeper must stay with the lamp, even when it’s out. I held Wisp close to my heels and asked the only friend left in the room to go in my place.",
  bell: "The last time that bell rang, the children came out of school barefoot, carrying their shoes above their heads. The ferryman took them home by the upstairs windows.",
  garden:
    "I made tea twice. The second time I forgot the leaves and sat there drinking hot water scented with the jasmine outside.",
  bloom: "I laid them out in a row on the kitchen table. I left a little space at the end.",
  gate: "The last link of the chain always knocks twice against the stone. I can pick out those two knocks in a gale.",
  tower:
    "I see the swallow first. Then a spot of blue between her wings, bright enough to leave a little moon behind my eyelids.",
  beacon: "The lamp catches with a soft pop. I hold the lantern out so you can see where I’m standing.",
  home: "That night in the storm I sent my own shadow out to find the last swallow. Now I put my heel against yours. A perfect fit.",
  dawn: "Down on the quay the ferryman tips his hat. His shadow takes a grand, sweeping bow. You and I bow back.",
};
export const journalText = (page: Page) => letters[page];

export class Story {
  waitingForInput = false;
  private clock = 0;
  private times = new Map<Page, number>([["start", 0]]);
  private captions = [{ page: "start" as Page, at: 0 }];
  readonly journal: Page[] = ["start"];
  petals = 0;
  get current() {
    return this.journal[this.journal.length - 1];
  }
  get caption() {
    const { page, at } = this.captions[0];
    return page === "dawn" || this.clock - at < 5.2 ? page : undefined;
  }
  seen(page: Page) {
    return this.times.has(page);
  }
  age(page: Page) {
    return this.clock - (this.times.get(page) ?? Infinity);
  }
  progress(page: Page, duration: number, delay = 0) {
    return ease((this.age(page) - delay) / duration);
  }
  mark(page: Page) {
    if (this.seen(page)) return false;
    this.journal.push(page);
    this.times.set(page, this.clock);
    // Let quick actions change the world immediately without skipping a line of the story.
    const last = this.captions[this.captions.length - 1];
    this.captions.push({ page, at: Math.max(this.clock, last.at + 2.45) });
    return true;
  }
  restore(pages: Page[], petals: number) {
    for (const page of pages) this.mark(page);
    this.clock = 12;
    this.petals = petals;
    this.captions = [{ page: this.current, at: -12 }];
  }
  get deckRise() {
    return this.progress("bell", 0.86);
  }
  get reunited() {
    return this.seen("home");
  }
  advance(dt: number, x: number, released: boolean) {
    if (this.waitingForInput && !released) return;
    this.clock += dt;
    if (this.captions.length > 1 && this.clock >= this.captions[1].at) this.captions.shift();
    if (this.reunited) {
      if (this.age("home") > 3.6) this.mark("dawn");
      return;
    }
    if (this.clock >= 4.8 || released) this.mark("dark");
    if (!released || x > 11040) return;
    this.mark("flight");
    if (x > 1520) this.mark("quay");
    if (x > 3340) this.mark("towers");
    if (x > 5520) this.mark("garden");
    if (x > 9430) this.mark("tower");
  }
  touchesRope(at: Point) {
    return Math.abs(at.x - rope.x) < 128 && at.y - 64 <= rope.y && at.y > rope.y - 28;
  }
}
