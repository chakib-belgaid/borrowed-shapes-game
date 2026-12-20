import type { Layout } from "./archipelago";
import { Pair, type Stride } from "./motion";
import {
  type Source,
  type LightSample,
  H,
  cast,
  clamp,
  distance,
  ease,
  lerp,
  mix,
  polar,
  ledge,
  origin,
  props,
  sources,
  type Point,
  type Form,
  type Prop,
  type View,
} from "./light";
export { clamp, distance, lerp, mix, polar, ledge, W, H, type Point } from "./light";

export const hinge = { x: 421, y: ledge - 23 };
export const mouth = { x: 1018, y: 661, gap: 34, depth: 31 };
export const cage = { x: mouth.x, width: 328, base: 719, gate: 110, top: 334 };
const restAngle = -0.6;
export const landingTime = 3.36;
const unlockTime = 0.62;
export type Portable = Exclude<Prop, "spoon">;

// Both the ink path and the clearance test use this rolling bowl cross section.
export const halfWidth = (size: number, face: number) => size * Math.hypot(0.017, 0.132 * face);
export function section(t: number) {
  const f = clamp((t - 0.56) / 0.44, 0, 1);
  return Math.sqrt(4 * f * (1 - f)) * (0.8 + 0.28 * f);
}
export function curve(t: number, size: number, face: number) {
  const bow = Math.sin(clamp((t - 0.58) / 0.42, 0, 1) * Math.PI);
  return size * (0.012 * Math.sin(Math.PI * t) + 0.024 * (1 - face) * bow);
}
export function clearance(tip: Point, face: number, root: Point) {
  const span = tip.x - root.x;
  if (span <= 0) return -Infinity;
  const t = (mouth.x - root.x) / span;
  const len = distance(root, tip);
  const half = (halfWidth(len, face) * section(t) * len) / span;
  const center = mix(root.y, tip.y, t) + (curve(t, len, face) * len) / span;
  return mouth.gap / 2 - Math.abs(center - mouth.y) - half;
}
export type Cue =
  | Stride
  | "bind"
  | "turn"
  | "tap"
  | "catch"
  | "withdraw"
  | "unlock"
  | "flight"
  | "settle"
  | "release"
  | "borrow"
  | "moon"
  | "flower"
  | "cage";
export type Phase = "free" | "aim" | "blocked" | "seated" | "lift" | "open" | "escaped";
export class Puzzle {
  readonly pair: Pair;
  constructor(layout?: Layout) {
    this.pair = new Pair(layout);
  }
  held?: Prop;
  private stored?: Portable;
  private request?: { source: Source; aim: Point };
  private missingUntil = 0;
  private flash?: { source: Source; time: number };
  get pending() {
    return this.request?.source;
  }
  get missing() {
    return this.time < this.missingUntil ? this.reserve : undefined;
  }
  get illuminated() {
    return this.flash && this.time - this.flash.time < 0.38 ? this.flash : undefined;
  }
  get reserve() {
    return this.stored;
  }
  get canSwap() {
    return !!this.swapSource();
  }
  preview?: Prop;
  private suppressed?: Prop;
  private carriedReach = 0;
  source?: Source;
  time = 0;
  tip = polar(origin, restAngle, 200);
  inside = false;
  blocked = false;
  roll = 0;
  twist = 0;
  lift = 0;
  opened: number | null = null;
  scale = 1;
  skew = 1;
  form: Form = "ink";
  readonly weights: Record<Prop, number> = { moon: 0, cage: 0, flower: 0, spoon: 0 };
  // Angle of the metal spoon at the hinge, independent of the projected tip.
  rotation = restAngle;
  private liftStart = restAngle;
  private carriedScale = 1;
  get bowl() {
    return polar(hinge, this.rotation, 139);
  }
  get canTilt() {
    return this.held === "spoon" && this.opened === null && this.nearTiles && this.pair.grounded;
  }
  get working() {
    return this.canTilt && this.linked;
  }
  get slotAngle() {
    return Math.atan2(mouth.y - this.root.y, mouth.x - this.root.x);
  }
  get inReach() {
    return distance(this.root, this.slot) <= this.reach;
  }
  reach = 0;
  // Positive values lower the bowl. The latch itself is the lower stop.
  tilt(delta: number) {
    if (!this.canTilt || (this.inside && this.face < 0.91)) return;
    const floor = this.linked && this.inReach ? this.slotAngle : -0.085;
    this.rotation = clamp(this.rotation + delta, -0.97, Math.max(floor, this.rotation));
  }
  private heldRoot = { ...origin };
  private catchTime = 0;
  private lastTap = -1;
  private cues: Cue[] = [];
  get wisp() {
    return this.pair.wisp;
  }
  get root() {
    return this.pair.root;
  }
  get ink() {
    return this.weights.spoon;
  }
  get linked() {
    return this.form === "spoon";
  }
  get nearTiles() {
    return this.root.y >= 736 && this.root.x >= 680 && this.root.x <= 875;
  }
  get phase(): Phase {
    if (this.opened !== null) return this.opened >= landingTime ? "escaped" : "open";
    if (!this.linked) return "free";
    if (this.inside) return this.face > 0.91 ? "lift" : "seated";
    return this.blocked ? "blocked" : "aim";
  }
  get face() {
    return Math.cos((this.twist * Math.PI) / 2);
  }
  get angle() {
    return Math.atan2(this.tip.y - this.root.y, this.tip.x - this.root.x);
  }
  get size() {
    return distance(this.root, this.tip);
  }
  get gate() {
    return ease((this.opened ?? 0) / 0.56);
  }
  get pull() {
    return clamp(this.lift / 51, 0, 1);
  }
  get slot() {
    const span = Math.max(mouth.x - this.root.x, 100);
    return { x: mouth.x + mouth.depth, y: mouth.y + (mouth.depth * (mouth.y - this.root.y)) / span };
  }
  get casting() {
    return this.opened !== null && this.opened < landingTime;
  }
  private get unlocking() {
    return this.opened !== null && this.opened < unlockTime;
  }
  drain() {
    return [...this.pair.drain(), ...this.cues.splice(0)];
  }
  aim(p: Point) {
    this.request = undefined;
    this.pair.aim(p);
  }
  private sample(at: Point) {
    return cast(at, this.root, this.bowl, this.pair.region === "coast" ? undefined : []);
  }
  private get freeToBorrow() {
    return !this.unlocking && !this.pair.finished && !this.pair.supported;
  }
  private visible(s: Source) {
    if (this.pair.region !== "coast") return false;
    const { left, right, top } = this.pair.view;
    const closest = { x: clamp(s.x, left, right), y: clamp(s.y, top, this.pair.cameraY + H) };
    return distance(s, closest) < s.r;
  }
  private swapSource() {
    if (!this.stored || this.pair.rooted || !this.freeToBorrow) return;
    let nearest: Source | undefined;
    for (const s of sources) {
      if (s.name !== this.stored || !this.visible(s)) continue;
      // The edge of a visible flower can still catch light below the HUD.
      const beam = this.sample(this.pair.fitLight(s));
      if (beam.source !== s || beam.coverage <= 0.5) continue;
      if (!nearest || distance(s, this.wisp) < distance(nearest, this.wisp)) nearest = s;
    }
    return nearest;
  }
  private get spoonAvailable() {
    return this.opened === null && this.nearTiles && this.pair.grounded;
  }
  // Pointer and reserve select a destination. Only the live cast can lend a form.
  borrow(at: Point = this.wisp) {
    if (!this.freeToBorrow) return false;
    const { source, coverage } = this.sample(at);
    if (
      !source ||
      coverage <= 0.5 ||
      !this.visible(source) ||
      (source.name === "spoon" && !this.spoonAvailable)
    ) {
      this.aim(at);
      this.release();
      return false;
    }
    return this.seek(source, at);
  }
  swap() {
    if (!this.stored || this.pair.rooted || !this.freeToBorrow) return false;
    const source = this.swapSource();
    if (!source) {
      this.missingUntil = this.time + 1.6;
      return false;
    }
    return this.seek(source, source);
  }
  private seek(source: Source, aim: Point) {
    this.missingUntil = 0;
    this.request = { source, aim };
    this.pair.aim(aim);
    this.resolveLight(this.sample(this.wisp));
    return true;
  }
  private stow() {
    if (this.held && this.held !== "spoon") this.stored = this.held;
  }
  private loseSource(source: Source) {
    this.request = undefined;
    this.pair.aim(this.wisp);
    if (source.name === this.stored) this.missingUntil = this.time + 1.6;
  }
  private resolveLight(beam: LightSample) {
    if (!this.request) return;
    const { source, aim } = this.request;
    const { name } = source;
    if (!this.freeToBorrow || !this.visible(source) || (name === "spoon" && !this.spoonAvailable)) {
      this.loseSource(source);
      return;
    }
    // Wait for the chosen point so a passing ray cannot change the bowl's reach.
    if (distance(this.wisp, this.pair.fitLight(aim)) > 1.5) return;
    if (beam.coverage <= 0.5 || beam.form !== name || (name !== "spoon" && beam.source !== source)) {
      this.loseSource(source);
      return;
    }
    this.request = undefined;
    this.flash = { source, time: this.time };
    this.missingUntil = 0;
    this.reach = this.carriedReach = beam.reach;
    if (this.linked && name !== "spoon") this.leaveSpoon();
    if (name !== this.held) this.stow();
    if (this.reserve === name) this.stored = undefined;
    this.carriedScale = beam.scale;
    this.held = name;
    this.preview = undefined;
    this.suppressed = undefined;
    this.source = undefined;
    this.form = name;
    this.pair.optic = undefined;
    this.pair.rooted = name === "spoon";
    if (this.pair.rooted) this.pair.stop();
    this.cues.push("borrow");
  }
  // A checkpoint starts with the centered silhouette, independent of the
  // old cursor location. Restoring it should neither move Wisp nor play a cue.
  restoreForms(held?: Portable, reserve?: Portable) {
    const centered = (name: Portable) => cast(props[name], this.root).scale;
    if (reserve && reserve !== held) this.stored = reserve;
    if (!held) return;
    this.form = this.held = held;
    this.scale = this.carriedScale = centered(held);
    this.weights[held] = 1;
  }
  private leaveSpoon() {
    this.pair.rooted = false;
    this.blocked = false;
    this.withdraw();
  }
  release() {
    if (this.request) this.pair.aim(this.wisp);
    this.request = undefined;
    this.missingUntil = 0;
    if (this.unlocking) return;
    const lit = this.sample(this.wisp);
    this.suppressed = lit.form !== "ink" && lit.coverage > 0.5 ? lit.form : (this.held ?? this.preview);
    if (this.form === "ink") return;
    this.stow();
    this.held = undefined;
    this.preview = undefined;
    this.source = undefined;
    this.form = "ink";
    this.leaveSpoon();
    this.cues.push("release");
  }
  resize(view: View) {
    this.pair.resize(view, this.opened !== null && this.opened >= unlockTime);
    this.fitTip();
  }
  private fitTip() {
    const { left, right, top } = this.pair.view;
    this.tip.x = clamp(this.tip.x, left + 10, right - 10);
    this.tip.y = clamp(this.tip.y, top + 8, ledge - 4);
  }
  rollBy(amount: number) {
    if (this.working) this.roll = clamp(this.roll + amount, 0, 1);
  }
  turn() {
    if (!this.working) return;
    this.roll = this.roll < 0.5 ? 1 : 0;
    this.cues.push("turn");
  }
  step(seconds: number) {
    for (let left = seconds; left > 1e-8; left -= 1 / 120) this.advance(Math.min(1 / 120, left));
  }
  private advance(dt: number) {
    this.time += dt;
    const k = 1 - Math.exp(-dt * 17);
    const from = this.root;
    if (this.request) this.pair.aim(this.request.aim);
    this.pair.advance(dt, this.opened !== null && this.opened >= unlockTime, this.held, !!this.request);
    this.tip.x += this.root.x - from.x;
    this.tip.y += this.root.y - from.y;
    this.fitTip();
    if (this.opened !== null) {
      const old = this.opened;
      this.opened += dt;
      if (old < unlockTime && this.opened >= unlockTime) {
        this.held = undefined;
        this.leaveSpoon();
        this.cues.push("flight");
      }
      if (old < landingTime && this.opened >= landingTime) this.cues.push("settle");
      if (this.unlocking) return;
    }
    const beam = this.sample(this.wisp);
    this.resolveLight(beam);
    const candidate =
      !this.request &&
      beam.coverage > 0.5 &&
      beam.source &&
      this.visible(beam.source) &&
      beam.form !== "ink" &&
      !(beam.form === "spoon" && this.opened !== null)
        ? beam.form
        : undefined;
    if (candidate !== this.suppressed) this.suppressed = undefined;
    this.preview =
      !this.held && !this.pair.optic && candidate !== this.suppressed ? candidate : undefined;
    this.source = this.preview ? beam.source : undefined;
    const next = this.held ?? this.preview ?? "ink";
    this.reach = this.held === "spoon" ? this.carriedReach : beam.reach;
    if (this.held) {
      beam.scale = this.carriedScale;
      beam.skew = this.pair.facing;
    }
    if (next !== this.form) {
      if (this.linked) this.leaveSpoon();
      if (next !== "ink") this.cues.push(next === "spoon" ? "bind" : next);
      this.form = next;
    }
    this.scale = mix(this.scale, beam.scale, k);
    this.skew = mix(this.skew, beam.skew, k);
    for (const name of ["moon", "cage", "flower", "spoon"] as const) {
      const target = Number(name === next);
      const change = clamp(target - this.weights[name], -dt * 4.6, dt * 3.4);
      this.weights[name] += change;
    }
    this.twist += clamp(this.roll - this.twist, -dt * 2.65, dt * 2.65);
    if (!this.linked) return;
    const { right, top } = this.pair.view;
    const length = Math.min(
      this.reach,
      (right - this.root.x - 10) / Math.cos(this.rotation),
      (this.root.y - top - 8) / (-Math.sin(this.rotation) + 0.072),
    );
    const target = polar(this.root, this.rotation, length);
    if (this.opened !== null) this.tip = lerp(this.tip, target, k);
    else this.project(target, k);
  }
  private withdraw() {
    if (!this.inside) return;
    this.inside = false;
    this.lift = 0;
    this.cues.push("withdraw");
  }
  private project(target: Point, k: number) {
    const seat = this.slot;
    if (this.inside) {
      if (!this.inReach || distance(this.heldRoot, this.root) > 26) {
        this.withdraw();
      } else {
        const wide = clamp((this.face - 0.23) / 0.77, 0, 1);
        // Flat contact sets the origin of the lifting stroke. Changing the light
        // or turning the narrow edge never contributes any upward travel.
        if (this.face < 0.91) this.liftStart = this.rotation;
        const rise = (Math.sin(this.liftStart) - Math.sin(this.rotation)) * this.size;
        if (this.working) this.lift = mix(this.lift, wide * clamp(rise, 0, 65), k);
        this.tip = lerp(this.tip, { x: seat.x - wide * 36, y: seat.y + wide * 3 - this.lift * 0.68 }, k);
        if (
          this.working &&
          rise >= 51 &&
          this.lift >= 51 &&
          this.face > 0.91 &&
          this.time - this.catchTime > 0.18
        ) {
          this.opened = 0;
          this.lift = 51;
          this.inside = false;
          this.cues.push("unlock");
        }
        return;
      }
    }
    const left = this.root.x < mouth.x - 116;
    const miss = Math.abs(this.rotation - this.slotAngle);
    const aligned = this.nearTiles && this.inReach && miss < 0.048;
    const assist = this.nearTiles && this.inReach ? ease((0.092 - miss) / 0.044) : 0;
    const next = lerp(this.tip, lerp(target, seat, assist), k);
    const fits = clearance(seat, this.face, this.root) >= 0;
    const entering = this.working && aligned && fits && this.ink > 0.94;
    const stop = mouth.x - 4;
    this.blocked = aligned && !fits && next.x >= stop - 1 && this.ink > 0.94;
    if (left && !entering && next.x > stop && next.y > cage.top && next.y < cage.base) {
      next.x = stop;
      if (this.blocked && this.time - this.lastTap > 0.5 && this.tip.x < stop - 0.2) {
        this.lastTap = this.time;
        this.cues.push("tap");
      }
    }
    if (entering && next.x > mouth.x) {
      if (clearance({ x: seat.x, y: next.y }, this.face, this.root) < 0) next.x = mouth.x;
      else if (next.x > seat.x - 5 && clearance(next, this.face, this.root) >= 0) {
        this.inside = true;
        this.blocked = false;
        this.liftStart = this.rotation;
        this.heldRoot = { ...this.root };
        this.catchTime = this.time;
        this.cues.push("catch");
      }
    }
    this.tip = next;
  }
}
