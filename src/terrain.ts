import { type Ledge, type Layout, type Platform, type Region, world } from "./archipelago";
import { clamp, ease, mix } from "./light";
import { toe } from "./optics";
import type { Story } from "./story";

// The definition never moves. Every system reads the same live surface,
// including its top face at the start of the current physics tick.
export class Surface implements Ledge {
  readonly id: string;
  readonly checkpoint: boolean;
  from: number;
  to: number;
  y: number;
  previousY: number;
  dx = 0;
  lift = 0;
  dock?: Surface;
  constructor(
    readonly base: Platform,
    readonly region: Region,
    readonly index: number,
  ) {
    this.id = base.id;
    this.from = base.from;
    this.to = base.to;
    this.y = this.previousY = base.y;
    this.checkpoint = base.motion?.kind !== "lift";
  }
  get dy() {
    return this.y - this.previousY;
  }
  move(offset: number, y: number) {
    const from = this.base.from + offset;
    this.dx = from - this.from;
    this.previousY = this.y;
    this.from = from;
    this.to = this.base.to + offset;
    this.y = y;
  }
}

export class Terrain {
  readonly east: number;
  readonly rows: Record<Region, Surface[]>;
  readonly byId = new Map<string, Surface>();
  private readonly moving: Surface[] = [];
  private time = 0;

  constructor(
    private readonly story: Story,
    layout: Layout = world,
  ) {
    const build = (region: Region) =>
      layout[region].map((base, index) => {
        if (!/^[a-z][a-z0-9-]*$/.test(base.id) || this.byId.has(base.id))
          throw Error(`Invalid or duplicate landing ${base.id}`);
        const floor = new Surface(base, region, index);
        this.byId.set(base.id, floor);
        if (base.motion) this.moving.push(floor);
        return floor;
      });
    this.rows = { coast: build("coast"), roofs: build("roofs"), cistern: build("cistern") };
    this.east = Math.max(...layout.coast.map((s) => s.to));
    for (const s of this.moving) {
      const m = s.base.motion;
      if (m?.kind !== "lift") continue;
      s.dock = this.byId.get(m.dock);
      if (!s.dock) throw Error(`Unknown dock ${m.dock}`);
    }
    this.advance(0);
  }

  advance(dt: number, rider?: Surface) {
    this.time += dt;
    for (const s of this.moving) {
      const m = s.base.motion;
      if (!m) continue;
      switch (m.kind) {
        case "swing": {
          const phase = this.time * m.speed;
          s.move(m.dx * Math.sin(phase), s.base.y + m.dy * Math.sin(phase * 2));
          break;
        }
        case "lift": {
          s.lift = clamp(s.lift + (rider === s ? dt / m.up : -dt / m.down), 0, 1);
          s.move(0, mix(s.base.y, s.dock?.y ?? s.base.y, ease(s.lift)));
          break;
        }
        case "ferry":
          s.move(0, s.base.y + m.depth * (1 - this.story.deckRise));
          break;
      }
    }
  }

  unlocked(s: Surface) {
    const m = s.base.motion;
    return m?.kind !== "lift" || this.story.seen(m.unlock);
  }
  canDrop(s: Surface, x: number) {
    if (!this.story.seen("lantern")) return false;
    const grate = s.base.grate;
    if (grate)
      return x >= grate.from && x <= grate.to && (!grate.unlock || this.story.seen(grate.unlock));
    if (s.region === "roofs") return true;
    if (s.base.sky) return !!this.landing(x, s.y + 2, Infinity, s);
    return s.region === "cistern" && !!this.landing(x, s.y + 2, Infinity, s);
  }

  landing(x: number, from: number, to: number, rider?: Surface) {
    // Rider displacement already includes this tick's motion. Airborne feet
    // must cross the top relative to where it was on the previous tick.
    const lit = this.story.seen("lantern");
    let first: Surface | undefined;
    for (const s of this.byId.values()) {
      if (x < s.from - toe || x > s.to + toe || to < s.y || from > (rider ? s.y : s.previousY)) continue;
      if ((!lit && s.region !== "coast") || !this.unlocked(s)) continue;
      if (s.base.motion?.kind === "ferry" && this.story.deckRise < 1) continue;
      if (s.lift > 0 && rider !== s) continue;
      if (!first || s.y < first.y) first = s;
    }
    return first;
  }
}
