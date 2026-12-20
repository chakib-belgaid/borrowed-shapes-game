import {
  type Region,
  type Move,
  type Broken,
  type Layout,
  seals,
  aimLeap,
  dashLength,
  door,
  gate,
  plate,
  gateTop,
  draft,
  wind,
} from "./archipelago";
import { identities } from "./identities";
import { Camera } from "./camera";
import { Terrain } from "./terrain";
import { type Point, type View, type Prop, H, clamp, distance, lerp, origin, start } from "./light";

import { Story, type StoryNote, buds, keeper, lampPosition, lantern } from "./story";
export { beacon } from "./story";
import {
  type Projection,
  gap,
  sluice,
  overWater,
  underStone,
  halfBody,
  lens,
  station,
  project,
} from "./optics";

export { ledges, door, gate } from "./archipelago";
export type Stride =
  | "jump"
  | "land"
  | "fall"
  | "gate"
  | "finish"
  | "wind"
  | "join"
  | "fit"
  | StoryNote
  | Move
  | "ride"
  | "learn"
  | "shatter";
const approach = (value: number, goal: number, step: number) => value + clamp(goal - value, -step, step);

// Both bodies and the terrain advance on the same clock. Aiming only
// updates Wisp's goal, even during a jump, dash or lift ride.
export class Pair {
  rooted = false;
  private aimTime = 0;
  get aiming() {
    return this.aimTime > 0;
  }
  root = { ...origin };
  wisp = { ...start };
  private readonly viewport = new Camera();
  readonly terrain: Terrain;
  constructor(layout?: Layout) {
    this.terrain = new Terrain(this.story, layout);
  }
  get camera() {
    return this.viewport.x;
  }
  get cameraY() {
    return this.viewport.y;
  }
  vx = 0;
  vy = 0;
  facing = 1;
  stride = 0;
  windTurn = 0;
  squash = 0;
  grounded = true;
  platform = 0;
  riding = false;
  gateOpen = 0;
  readonly story = new Story();
  get finished() {
    return this.story.reunited;
  }
  region: Region = "coast";
  readonly broken = new Set<Broken>();
  private flight?: { kind: Move; start: Point; target: Point; age: number; duration: number };
  private hover = 0;
  private queueDash = false;
  private usedLeap = false;
  private usedDash = false;
  get effect() {
    return this.flight?.kind;
  }
  get floating() {
    return this.hover > 0;
  }
  get canDash() {
    return !this.rooted && this.story.seen("dash") && !this.usedDash && !this.supported && !this.finished;
  }
  get canLeap() {
    return !this.rooted && this.story.seen("leap") && !this.usedLeap && !this.supported && !this.finished;
  }
  get footing() {
    return this.terrain.rows[this.region][this.platform];
  }
  get canDrop() {
    return (
      this.grounded &&
      !this.rooted &&
      !this.supported &&
      !this.finished &&
      this.terrain.canDrop(this.footing, this.root.x)
    );
  }
  drop() {
    if (!this.canDrop) return;
    this.stop();
    this.grace = this.vx = 0;
    this.grounded = false;
    this.vy = 120;
    this.root = { ...this.root, y: this.root.y + 2 };
  }
  private carry(dt: number) {
    const rider = this.grounded && !this.supported ? this.footing : undefined;
    this.terrain.advance(dt, rider);
    if (!rider) return;
    const { dx, dy } = rider;
    if (dx || dy) {
      this.root = { x: this.root.x + dx, y: rider.y };
      if (
        this.destination !== undefined &&
        this.destination >= rider.from - dx &&
        this.destination <= rider.to - dx
      )
        this.destination += dx;
    }
    if (rider.dock && rider.lift === 1) {
      this.region = rider.dock.region;
      this.platform = rider.dock.index;
    }
  }
  get wallLeft() {
    return this.viewport.frame.left + 60;
  }
  get wallRight() {
    return this.terrain.east - 86;
  }
  private recharge() {
    this.flight = undefined;
    this.queueDash = this.usedLeap = this.usedDash = false;
    this.hover = 0;
  }
  landAt(region: Region, platform: number, x: number) {
    this.region = region;
    this.platform = platform;
    this.terrain.advance(0);
    const floor = this.footing;
    this.root = { x: clamp(x, floor.from + 30, floor.to - 30), y: floor.y };
    this.grounded = true;
    this.grace = 0.12;
    this.riding = false;
    this.facing = region === "roofs" && platform >= 4 ? -1 : 1;
    this.vx = this.vy = 0;
    this.optic = undefined;
    this.recharge();
    this.follow(0, true);
    this.goal = this.wisp = this.viewport.fit({ x: this.root.x - 123, y: this.root.y - 139 });
    this.stop();
  }
  get leapTarget() {
    return aimLeap(this.root, this.wisp, this.region, this.platform);
  }
  technique(kind: Move) {
    if (this.finished || this.supported || (this.region === "coast" && underStone(this.root.x)))
      return false;
    if (kind === "dash" && this.flight?.kind === "leap" && this.canDash) {
      this.queueDash = true;
      return true;
    }
    if (this.flight || (kind === "dash" ? !this.canDash : !this.canLeap)) return false;
    const start = this.root;
    const target =
      kind === "leap"
        ? this.leapTarget
        : { x: start.x + dashLength * (Math.sign(this.axis) || this.facing), y: start.y };
    if (distance(start, target) < 24) return false;
    if (Math.abs(target.x - start.x) > 8) this.facing = Math.sign(target.x - start.x);
    if (kind === "leap") this.usedLeap = true;
    else this.usedDash = true;
    this.stop();
    this.grounded = false;
    this.grace = this.hover = this.vx = this.vy = 0;
    this.optic = undefined;
    this.riding = false;
    this.flight = { kind, start, target, age: 0, duration: kind === "leap" ? 0.33 : 0.235 };
    this.cues.push(kind);
    return true;
  }
  private walls(x: number, y: number, dashing = false) {
    // The stone gate ends where the chains begin. Feet above the lintel
    // can pass in either direction, including during Leap and Dash.
    if (this.gateOpen < 0.67 && y >= gateTop) {
      if (this.root.x < gate && x > gate - 58) return gate - 58;
      if (this.root.x >= gate && x < gate + 58) return gate + 58;
    }
    for (const pane of seals) {
      if (
        y < pane.top - 10 ||
        y > pane.bottom + 45 ||
        (pane.page === "breach" ? this.story.seen("breach") : this.broken.has(pane.page))
      )
        continue;
      const side = this.root.x < pane.x ? 1 : -1;
      if ((x - pane.x) * side < -32) continue;
      if (dashing && (pane.page !== "breach" || (this.usedLeap && Math.abs(y - 30 - pane.y) < 145))) {
        if (pane.page === "breach") this.story.mark("breach");
        else this.broken.add(pane.page);
        this.cues.push("shatter");
      } else return pane.x - side * 32;
    }
    return x;
  }
  private rush(dt: number) {
    const flight = this.flight;
    if (!flight) return;
    flight.age += dt;
    const u = clamp(flight.age / flight.duration, 0, 1);
    const dash = flight.kind === "dash";
    const p = lerp(flight.start, flight.target, 1 - (1 - u) ** 2);
    if (!dash) p.y -= Math.sin(u * Math.PI) * 57;
    p.x = this.walls(clamp(p.x, this.wallLeft, this.wallRight), p.y, dash);
    if (p.y <= sluice.floor && underStone(p.x))
      p.x = this.root.x < sluice.left ? sluice.left - halfBody : sluice.right + halfBody;
    this.root = p;
    this.follow(dt);
    if (u < 1) return;
    this.flight = undefined;
    if (!dash) {
      this.hover = this.region === "coast" && Math.abs(p.x - lantern.x) < 110 ? 0.88 : 0.115;
      if (this.queueDash) {
        this.queueDash = false;
        this.technique("dash");
      }
    }
  }
  private discover() {
    if (this.region !== "coast") this.story.mark(this.region);
    const { motion, page } = this.footing.base;
    if (motion?.kind === "lift") this.cues.push("ride");
    if (page && this.story.mark(page)) this.cues.push("learn");
  }
  arrivals = 0;
  optic?: Projection;
  get supported() {
    return (
      (this.optic?.state === "joined" && overWater(this.root.x)) ||
      (this.optic?.state === "small" && underStone(this.root.x))
    );
  }
  private castLight(shape?: Prop) {
    // Once the ink bears weight it stays caught until both feet are clear.
    if (this.supported) return;
    const before = this.optic?.state;
    // Once Shadow starts toward the ring, the camera can pan without
    // pulling the projected bridge out from under the leading foot.
    if (
      before === "joined" &&
      this.optic &&
      "prism" in this.optic &&
      (this.axis || this.vx) * this.optic.prism.sign > 0
    )
      return;
    if (before === "small" && this.vx * (lens.x - this.root.x) > 0) return;
    this.optic =
      !shape && this.grounded && this.region === "coast" && this.story.seen("breach")
        ? project(this.root, this.wisp)
        : undefined;
    if (before === this.optic?.state) return;
    if (this.optic?.state === "joined") this.cues.push("join");
    if (this.optic?.state === "small") this.cues.push("fit");
  }
  private axis = 0;
  private destination?: number;
  private goal = { ...start };
  private buffer = 0;
  private grace = 0.12;
  private cues: Stride[] = [];
  get view() {
    return this.viewport.view;
  }
  get lightBounds() {
    return this.viewport.lightBounds;
  }
  fitLight(p: Point) {
    return this.viewport.fit(p);
  }
  resize(frame: View, released: boolean) {
    this.viewport.frame = frame;
    this.root.x = clamp(this.root.x, this.wallLeft, released ? this.wallRight : frame.right - 74);
    if (released) this.follow(0, true);
    this.goal = this.wisp = this.viewport.fit(this.wisp);
    this.stop();
  }
  private follow(dt: number, instant = false) {
    this.viewport.follow(
      dt,
      this.root,
      this.vx,
      this.story.progress("lantern", 0.55),
      this.terrain.east,
      instant,
    );
  }
  drain() {
    return this.cues.splice(0);
  }
  stop() {
    this.axis = 0;
    this.buffer = 0;
    this.destination = undefined;
  }
  jump() {
    if (!this.rooted) this.buffer = 0.145;
  }
  walk(axis: number) {
    this.axis = this.rooted ? 0 : clamp(axis, -1, 1);
    if (axis) this.destination = undefined;
  }
  moveTo(x: number) {
    if (!this.rooted) this.destination = clamp(x, this.wallLeft, this.terrain.east - 86);
  }
  aim(p: Point) {
    const target = this.viewport.fit(p);
    if (distance(target, this.goal) > 0.5) this.aimTime = 1.1;
    this.goal = target;
  }
  private fly(dt: number, released: boolean, seeking: boolean) {
    this.aimTime = Math.max(0, this.aimTime - dt);
    this.goal = this.viewport.fit(this.goal);
    const d = distance(this.wisp, this.goal);
    if (d > 0) {
      // Directed flights finish at the object even during a short midair swap.
      const step = seeking
        ? Math.min(1, (dt * 4800) / d)
        : Math.min(1 - Math.exp(-dt * 30), (dt * 3050) / d);
      this.wisp = this.viewport.fit(lerp(this.wisp, this.goal, d < 0.015 ? 1 : step));
    }
    if (!released || this.region !== "coast") return;
    if (this.root.x > 1510 && distance(this.wisp, lantern) < 76 && this.story.mark("lantern"))
      this.cues.push("lantern");
    if (
      this.footing.id === "lighthouse" &&
      this.grounded &&
      distance(this.wisp, lampPosition(this.view)) < 68 &&
      this.story.mark("beacon")
    )
      this.cues.push("beacon");
  }
  private recover() {
    const at = this.footing;
    this.recharge();
    const x =
      this.region !== "coast"
        ? (at.from + at.to) / 2
        : at.id === "quay"
          ? at.to - 146
          : at.id === "sluice"
            ? this.root.x < at.from
              ? at.from + 96
              : at.to - 122
            : (at.from + at.to) / 2;
    this.optic = undefined;
    this.root = { x, y: at.y };
    this.vx = this.vy = 0;
    this.grounded = true;
    this.grace = 0.12;
    this.riding = false;
    this.squash = 1;
    this.arrivals++;
    this.follow(0, true);
    this.goal = this.wisp = this.viewport.fit({ x: x - 134, y: at.y - 104 });
    this.stop();
    this.cues.push("fall");
  }
  advance(dt: number, released: boolean, shape?: Prop, seeking = false) {
    const story = this.story;
    story.advance(dt, this.root.x, released && this.region === "coast");
    this.carry(story.seen("lantern") ? dt : 0);
    if (this.finished) {
      this.follow(dt);
      return;
    }
    this.fly(dt, released, seeking);
    if (this.flight) {
      this.rush(dt);
      return;
    }
    const coast = this.region === "coast";
    if (this.gateOpen > 0) this.gateOpen = Math.min(1, this.gateOpen + dt * 1.72);
    if (released) this.castLight(shape);
    if (this.rooted) {
      this.stop();
      this.vx = 0;
      return;
    }
    if (this.hover > 0) {
      this.hover = Math.max(0, this.hover - dt);
      this.follow(dt);
      return;
    }
    const prev = this.root;
    const delta = this.destination === undefined ? 0 : this.destination - prev.x;
    const body = identities[shape ?? "ink"];
    const speed = this.riding ? 490 : body.speed;
    const direction = this.axis || clamp(delta / 39, -1, 1);
    const drift = !this.grounded && shape === "flower" && !direction;
    const acceleration = this.grounded ? 3800 : drift ? 210 : body.steering;
    this.vx = approach(this.vx, speed * direction, acceleration * dt);
    if (Math.abs(this.vx) > 8) this.facing = Math.sign(this.vx);
    if (this.grounded) this.stride += (this.vx * dt) / 16;
    this.squash *= Math.exp(-dt * 12);
    if (this.grounded) this.grace = 0.115;
    else this.grace = Math.max(0, this.grace - dt);
    const bridge = this.optic?.state === "joined" ? this.optic : undefined;
    if (bridge || (coast && underStone(prev.x))) this.buffer = 0;
    if (this.buffer > 0 && this.grace > 0) {
      this.buffer = this.grace = 0;
      this.vy = -body.jump;
      this.grounded = false;
      this.squash = -0.65;
      this.cues.push("jump");
    }
    this.buffer = Math.max(0, this.buffer - dt);
    const stop = !released ? Math.min(door - 66, this.viewport.frame.right - 74) : this.wallRight;
    let x = this.walls(clamp(prev.x + this.vx * dt, this.wallLeft, stop), prev.y);
    if (x === stop || x === this.wallLeft || x === prev.x) this.vx = 0;
    if (prev.y <= sluice.floor && underStone(x) && (!this.grounded || this.optic?.state !== "small")) {
      x = prev.x < sluice.left ? sluice.left - halfBody : sluice.right + halfBody;
      this.vx = 0;
    }
    // Each current has a ceiling. Crossing far above the bay must never
    // pull a gliding Shadow back down to the sea.
    const rising =
      shape === "flower" && x >= draft.left && x <= draft.right && prev.y > 80 && prev.y < 760;
    const afloat =
      rising || (shape === "flower" && x >= wind.left && x <= wind.right && prev.y > 210 && prev.y < 660);
    if (afloat && !this.riding) this.cues.push("wind");
    this.riding = afloat;
    if (afloat) {
      if (rising) story.mark("draft");
      if (!rising && story.petals < buds.length && x >= buds[story.petals]) {
        story.petals++;
        if (story.petals === buds.length) story.mark("bloom");
        this.cues.push("bloom");
      }
      this.windTurn += 2.06 * dt;
      const cruise = (rising ? draft : wind).y + Math.sin(x / 61) * 15;
      this.vy = approach(this.vy, clamp((cruise - prev.y) * 5, rising ? -675 : -375, 330), 3800 * dt);
    } else this.vy = Math.min(body.fall, this.vy + dt * 1920);
    let y = prev.y + this.vy * dt;
    if (
      coast &&
      this.footing.id === "bell-tower" &&
      this.vy < 0 &&
      story.touchesRope({ x, y }) &&
      story.mark("bell")
    ) {
      this.cues.push("bell");
      this.vy = -65;
    }
    const landed = this.grounded;
    const landing =
      this.vy >= 0 && !afloat
        ? this.terrain.landing(x, prev.y, y, landed ? this.footing : undefined)
        : undefined;
    this.grounded = false;
    // The projected span is solid only while its tip touches the far socket.
    // Keep the departure ledge as the checkpoint until the far side is reached.
    if (bridge && overWater(x)) {
      this.grounded = true;
      this.vy = 0;
      y = gap.floor;
    } else if (landing) {
      const { region, index: i } = landing;
      if (!landed && this.vy > 220) {
        this.squash = Math.min(1, this.vy / 730);
        this.cues.push("land");
      }
      this.region = region;
      this.platform = i;
      if (!landed) {
        this.recharge();
        this.discover();
      }
      this.grounded = true;
      y = landing.y;
      this.vy = 0;
    }
    // A missed crossing above the vaults is another way down. Only a
    // fall below the lowest reachable landing sends Shadow to a checkpoint.
    const overCistern = story.seen("lantern") && (this.region !== "coast" || (x >= 1800 && x <= 3970));
    if (y > (overCistern ? 1690 : H - 33)) {
      this.recover();
      return;
    }
    if (bridge) {
      const { sign, socket } = bridge.prism;
      if ((x - socket.x) * sign >= 0 || (x - bridge.start.x) * sign < -32) this.optic = undefined;
    } else if (this.optic) {
      if (
        !this.grounded ||
        ("prism" in this.optic ? Math.abs(x - this.optic.start.x) > 2 : station(x) !== lens)
      )
        this.optic = undefined;
    }
    this.root = { x, y };
    // A catch on the far side opens a permanent return shortcut.
    const pressed = shape === "cage" && Math.abs(x - plate) <= 95;
    if (
      this.grounded &&
      this.footing.id === "gatehouse" &&
      (pressed || x >= gate + 58) &&
      !this.gateOpen
    ) {
      this.gateOpen = 0.001;
      story.mark("gate");
      this.cues.push("gate");
    }
    if (
      this.footing.id === "lighthouse" &&
      this.grounded &&
      story.seen("beacon") &&
      Math.abs(x - keeper.x) < 64
    ) {
      this.stop();
      this.vx = 0;
      story.mark("home");
      this.cues.push("finish");
    }
    if (released) this.follow(dt);
    this.wisp = this.viewport.fit(this.wisp);
  }
}
