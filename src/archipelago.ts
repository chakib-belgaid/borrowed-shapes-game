import { type Point, clamp, distance, lerp } from "./light";
import { type Page, keeper, lantern } from "./story";
import { gap, sluice } from "./optics";

export type Region = "coast" | "roofs" | "cistern";
export type District = Exclude<Region, "coast">;
export type Ledge = { from: number; to: number; y: number };
export type Motion =
  | { kind: "swing"; dx: number; dy: number; speed: number }
  | { kind: "ferry"; depth: number }
  | { kind: "lift"; dock: string; up: number; down: number; unlock: Page };
export type Platform = Readonly<
  Ledge & {
    id: string;
    sky?: boolean;
    motion?: Motion;
    page?: Page;
    grate?: Ledge & { unlock?: Page };
  }
>;
export type Layout = Record<Region, readonly Platform[]>;

export const door = 1490,
  gate = 8490,
  plate = 8250;
export const wind = { left: 6320, right: 7320, y: 414 };
export const hatch = { from: 1850, to: 2150, y: gap.floor };
export const diverGrate = { from: 3780, to: 3930, y: 668, unlock: "diver" } as const;

// IDs are persistent. Each game's Terrain owns the moving coordinates.
export const ledges: readonly Platform[] = [
  { id: "quay", from: 0, to: gap.left, y: gap.floor, grate: hatch },
  { id: "sluice", from: gap.right, to: 3660, y: sluice.floor },
  { id: "east-pier", from: 3760, to: 4090, y: diverGrate.y, grate: diverGrate },
  { id: "bell-approach", from: 4200, to: 4720, y: 596 },
  { id: "bell-tower", from: 4850, to: 5280, y: 365 },
  { id: "ferry", from: 5380, to: 5720, y: 469, motion: { kind: "ferry", depth: 460 } },
  { id: "windward", from: 5820, to: 6410, y: 578 },
  { id: "jasmine", from: 7230, to: 7730, y: 577 },
  { id: "gatehouse", from: 7840, to: 8730, y: 667 },
  { id: "steps-west", from: 8850, to: 9130, y: 572 },
  { id: "steps-east", from: 9230, to: 9540, y: 504 },
  { id: "lighthouse", from: 9660, to: 11040, y: keeper.y },
];
// The terraces are a second, uninterrupted coastline. Heights are staggered
// so a fall rejoins a lower walk. The western spur doubles back above the bell.
export const highlands: readonly Platform[] = (
  [
    { id: "vine-stair", from: 5890, to: 6140, y: 352 },
    { id: "rain-catcher", from: 5380, to: 5725, y: 125 },
    { id: "upper-garden", from: 5780, to: 6110, y: -95 },
    { id: "aqueduct", from: 6260, to: 6710, y: -310, page: "aqueduct" },
    { id: "sail", from: 6860, to: 7160, y: -510, motion: { kind: "swing", dx: 35, dy: 9, speed: 0.76 } },
    { id: "cloud-meadow", from: 7340, to: 7890, y: -565 },
    { id: "lookout", from: 7980, to: 8250, y: -345 },
    { id: "ridge", from: 8310, to: 8840, y: -125, page: "ridge" },
    { id: "east-perch", from: 8950, to: 9190, y: 105 },
    { id: "way-down", from: 9220, to: 9490, y: 320 },
    { id: "grape-arbor", from: 7520, to: 7750, y: 350 },
    { id: "wind-harp", from: 7880, to: 8170, y: 110 },
    { id: "roost", from: 5090, to: 5725, y: -350, page: "roost" },
    { id: "rookery", from: 4620, to: 4930, y: -565 },
    { id: "night-sail", from: 4140, to: 4470, y: -785 },
    { id: "observatory", from: 3830, to: 4330, y: -1000, page: "observatory" },
  ] satisfies Platform[]
).map((s) => ({ ...s, sky: true }));
export const draft = { left: 4090, right: 4660, y: 196 };
export const gateTop = 338;
export const branches = {
  roofs: {
    title: "Kite Quarter",
    gift: "leap",
    exit: "loft",
    secret: "kitemaker",
    ledges: [
      { id: "red-eaves", from: 1600, to: 1850, y: 648 },
      {
        id: "swinging-roof",
        from: 1330,
        to: 1540,
        y: 538,
        motion: { kind: "swing", dx: 33, dy: 5, speed: 1.55 },
      },
      { id: "windmill", from: 1550, to: 1770, y: 428 },
      { id: "kite-shrine", from: 1820, to: 2110, y: 315, page: "leap" },
      { id: "sky-east", from: 2100, to: 2360, y: 12 },
      { id: "sky-west", from: 1660, to: 1960, y: -245 },
      { id: "loft", from: 1190, to: 1500, y: -485, page: "loft" },
      { id: "kitemaker", from: 620, to: 975, y: -485, page: "kitemaker" },
    ],
  },
  cistern: {
    title: "Star Cistern",
    gift: "dash",
    exit: "well",
    secret: "diver",
    ledges: [
      { id: "well-mouth", from: 1820, to: 2180, y: 892 },
      {
        id: "star-raft",
        from: 2050,
        to: 2350,
        y: 1005,
        motion: { kind: "swing", dx: -32, dy: 5, speed: 1.55 },
      },
      { id: "vault", from: 2320, to: 2620, y: 1120 },
      { id: "ink-shrine", from: 2590, to: 2920, y: 1235, page: "dash" },
      { id: "far-pier", from: 3220, to: 3540, y: 1260 },
      { id: "lower-pier", from: 2880, to: 3160, y: 1364 },
      { id: "well", from: 2390, to: 2750, y: 1420, page: "well" },
      { id: "diver", from: 3610, to: 3940, y: 900, page: "diver" },
      {
        id: "well-car",
        from: 1810,
        to: 2160,
        y: 1420,
        motion: { kind: "lift", dock: "quay", up: 2.6, down: 1.65, unlock: "well" },
      },
    ],
  },
} as const;
export const world: Layout = {
  coast: [...ledges, ...highlands],
  roofs: branches.roofs.ledges,
  cistern: branches.cistern.ledges,
};
export const car = 8;
export const districts = ["roofs", "cistern"] as const;
export const center = (s: Ledge) => ({ x: (s.from + s.to) / 2, y: s.y });
export const shrine = 3,
  lift = 6,
  secret = 7;

export const seals = [
  { page: "breach", region: "coast", x: 2630, y: 417, top: 232, bottom: 938 },
  { page: "glass", region: "cistern", x: 3090, y: 1215, top: 1050, bottom: 1325 },
  { page: "silk", region: "roofs", x: 1080, y: -532, top: -750, bottom: -375 },
] as const;
export type Broken = "glass" | "silk";
export type Move = "dash" | "leap";
export const dashLength = 485;
export const leapLength = 550;
export const leapTargets = (region: Region, at: number): Point[] => {
  if (region === "coast") return [lantern];
  const b = branches[region];
  const destinations =
    region === "roofs" && at >= 3 && at < 6 ? [at + 1] : region === "cistern" && at === 4 ? [secret] : [];
  return destinations.map((i) => {
    const p = center(b.ledges[i]);
    return { ...p, y: p.y - 46 };
  });
};
export function aimLeap(root: Point, wisp: Point, region: Region, at: number) {
  // A small catchment around each wind knot helps keyboard and touch players.
  const goal = leapTargets(region, at).find((p) => distance(wisp, p) < 91) ?? wisp;
  const end = lerp(root, goal, clamp(leapLength / Math.max(1, distance(root, goal)), 0, 1));
  return end;
}
