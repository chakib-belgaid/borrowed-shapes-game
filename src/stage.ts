import { hatch } from "./archipelago";
import { livingAir } from "./life";
import { backdrop, sideView, waypoints } from "./islands";
import { skyPanorama, skyLandmarks } from "./sky";
import { terracesAbove } from "./terraces";
import { panorama, crossing, seaMist, lightsAbove } from "./coast";
import type { Atlas } from "./assets";
import { lantern, rope, lampPosition, keeper } from "./story";
import { meetKeeper } from "./districts";
import { lightworks, projectedInk } from "./lightworks";
import { Garden } from "./garden";
import { pendant, jasmine, propFocus } from "./forms";
import { origin, props, ease } from "./light";
import { type Cue, type Point, type Puzzle, W, H, mouth, hinge, clamp, lerp } from "./puzzle";
import { makeBars, paintCage, bird, latch } from "./cage";
import { wisp, sunFlecks, creature, spoon } from "./ink";
import { type Pen, flare, glow, ivory, oval } from "./paint";

interface Speck extends Point {
  age: number;
  velocity: Point;
  material: "gold" | "ink" | "mist";
  duration: number;
}
export class Stage {
  private bars = makeBars();
  private garden = new Garden();
  private trail: Point[] = [];
  get view() {
    return { left: -this.ox / this.scale, right: W + this.ox / this.scale, top: -this.oy / this.scale };
  }
  private c: Pen;
  private tail: Point[] = [];
  private specks: Speck[] = [];
  private phase = 0;
  private scale = 1;
  private ox = 0;
  private oy = 0;
  constructor(
    readonly canvas: HTMLCanvasElement,
    private atlas: Atlas,
  ) {
    const c = canvas.getContext("2d", { alpha: false });
    if (!c) throw Error("Canvas is unavailable");
    this.c = c;
    this.resize();
  }
  resize() {
    const box = this.canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1, 2700 / box.width);
    this.canvas.width = Math.round(box.width * dpr);
    this.canvas.height = Math.round(box.height * dpr);
    this.scale = Math.max(box.width / W, box.height / H);
    this.ox = (box.width - this.scale * W) * 0.5;
    this.oy = box.height - this.scale * H;
    this.c.setTransform(this.scale * dpr, 0, 0, this.scale * dpr, this.ox * dpr, this.oy * dpr);
    this.c.lineCap = "round";
    this.c.lineJoin = "round";
    this.c.imageSmoothingQuality = "high";
  }
  world(e: { clientX: number; clientY: number }) {
    const box = this.canvas.getBoundingClientRect();
    return {
      x: (e.clientX - box.left - this.ox) / this.scale,
      y: (e.clientY - box.top - this.oy) / this.scale,
    };
  }
  flush() {
    this.tail = [];
    this.trail = [];
    this.garden = new Garden();
    this.specks = [];
  }
  react(cue: Cue, p: Puzzle) {
    if (cue === "fall" || cue === "ride") {
      this.trail = [];
      this.tail = [];
    }
    const foot = [
      "jump",
      "land",
      "fall",
      "gate",
      "wind",
      "finish",
      "leap",
      "dash",
      "shatter",
      "learn",
      "ride",
    ].includes(cue);
    const from =
      cue === "bell"
        ? rope
        : cue === "lantern"
          ? lantern
          : cue === "bloom"
            ? p.root
            : cue === "beacon"
              ? lampPosition(p.pair.view)
              : cue === "join" && p.pair.optic?.state === "joined"
                ? p.pair.optic.tip
                : foot || cue === "fit"
                  ? p.root
                  : cue === "borrow" || cue === "release"
                    ? { x: p.root.x, y: p.root.y - 28 }
                    : cue === "moon" || cue === "flower" || cue === "cage"
                      ? (p.source ?? props[cue])
                      : cue === "turn" || cue === "bind"
                        ? p.wisp
                        : cue === "settle"
                          ? { x: 868, y: 760 }
                          : mouth;
    const count =
      cue === "shatter" || cue === "learn"
        ? 39
        : cue === "unlock" || cue === "finish"
          ? 28
          : cue === "flight" || cue === "withdraw"
            ? 0
            : 9;
    for (let i = 0; i < count; i++) {
      const a = i * 2.39 + this.phase,
        velocity = 32 + ((i * 61) % 142);
      this.specks.push({
        x: from.x,
        y: from.y - (from === mouth ? p.lift : 0),
        age: 0,
        duration: 0.4 + (i % 7) * 0.09,
        velocity: { x: Math.cos(a) * velocity, y: Math.sin(a) * velocity - 42 },
        material:
          from === p.wisp || cue === "leap" || cue === "release"
            ? "mist"
            : cue === "settle" || cue === "jump" || cue === "dash" || cue === "land"
              ? "ink"
              : "gold",
      });
    }
  }
  draw(p: Puzzle, dt: number) {
    const c = this.c;
    const story = p.pair.story;
    const close = story.progress("home", 2.5);
    const merge = story.progress("home", 1.3);
    c.save();
    // Hold the town in the left of the frame as the returning shadows fly in.
    const cx = this.view.left + 90;
    c.translate(cx, 230);
    c.scale(1 + close * 0.24, 1 + close * 0.24);
    c.translate(-cx, -230);
    c.translate(-p.pair.camera, -p.pair.cameraY);
    const { cameraY } = p.pair;
    const highland = ease((p.root.x - 3260) / 515);
    const sky = ease((-cameraY - 134) / (160 + 240 * highland));
    const open = story.progress("lantern", 0.7) * ease((4270 - p.pair.view.left) / 900);
    if (sky < 1 && cameraY < 780) {
      c.save();
      c.translate(0, cameraY);
      panorama(c, p, this.atlas);
      c.restore();
    }
    if (sky > 0) {
      c.save();
      if (highland < 1) {
        c.globalAlpha = sky;
        backdrop(c, p, this.atlas, "roofs");
      }
      if (highland > 0) {
        c.globalAlpha = sky * highland;
        c.translate(p.pair.camera, cameraY);
        skyPanorama(c, p);
      }
      c.restore();
    }
    if (cameraY + H > hatch.y && open > 0) {
      c.save();
      c.globalAlpha = open;
      backdrop(c, p, this.atlas, "cistern");
      c.restore();
    }
    if ((highland > 0 || sky < 1) && cameraY < 900) {
      c.save();
      c.globalAlpha = 1 - sky * (1 - highland);
      if (open === 1) {
        c.beginPath();
        c.rect(0, -100, 11040, 950);
        c.clip();
      }
      crossing(c, p, this.atlas);
      this.garden.behind(c, p);
      if (p.pair.camera < W) {
        pendant(c, p);
        jasmine(c, p);
        // Keep the hanging cage static. Its door belongs to the shadow alone.
        c.drawImage(this.atlas.brass, 462, 0, 300, 450);
        sunFlecks(c, p.time);
        paintCage(c, p, this.bars);
        spoon(c, p);
      }
      meetKeeper(c, p, this.atlas);
      lightworks(c, p);
      if (p.pair.camera < W) latch(c, p);
      c.restore();
    }
    if (open > 0) {
      c.save();
      c.globalAlpha = open;
      if (cameraY < 825) sideView(c, p, this.atlas, "roofs");
      if (cameraY + H > hatch.y - 55) sideView(c, p, this.atlas, "cistern");
      livingAir(c, p);
      c.restore();
    }
    if (p.pair.view.right > 3480) {
      skyLandmarks(c, p);
      terracesAbove(c, p);
      lightsAbove(c, p, this.atlas);
    }
    waypoints(c, p);
    const pos = bird(c, p);
    if (!p.nearTiles && p.opened === null && !p.inside) {
      const { x, y } = origin;
      const pulse = 0.5 + 0.5 * Math.sin(p.time * 3);
      glow(c, x, y, 40 + pulse * 17, "#ffcf60bc");
      oval(c, x, y, 31, 2.4, "#fff4ac");
      flare(c, x, y - 6, 11 + pulse * 7);
    }
    c.save();
    // A tapering ribbon follows the actual foot trajectory, including the apex.
    const samples = p.pair.optic ? [] : this.trail.concat(p.root);
    for (let i = 1; i < samples.length; i++) {
      const q = samples[i],
        before = samples[i - 1];
      if (Math.hypot(q.x - before.x, q.y - before.y) < 0.1) continue;
      const f = i / samples.length;
      c.globalAlpha = f * 0.95;
      c.beginPath();
      c.moveTo(before.x, before.y - 11 + Math.sin((i - 1) * 0.55) * 4);
      c.lineTo(q.x, q.y - 11 + Math.sin(i * 0.55) * 4);
      c.lineWidth = 1 + f * f * 19;
      c.strokeStyle = "#09121e";
      c.stroke();
      if (i % 3 === 0) {
        const y = q.y - 15 - 9 * Math.cos(i);
        if (p.held === "moon" && !p.pair.grounded) flare(c, q.x, y, 7 * f, "#ffe4a0");
        else if (p.held === "flower" && !p.pair.grounded)
          oval(c, q.x, y, 8 * f, 3 * f, "#92ffe4", p.time * 2 + i);
        else oval(c, q.x, y, 3 * f, 2 * f, "#09121e");
      }
    }
    c.restore();
    c.save();
    if (story.reunited) {
      c.translate((keeper.x - p.root.x) * merge, 0);
      c.globalAlpha = 1 - merge;
    }
    if (p.pair.effect === "dash") {
      c.translate(p.root.x, p.root.y - 13);
      c.scale(1.48, 0.65);
      c.translate(-p.root.x, -p.root.y);
    }
    if (p.pair.optic) projectedInk(c, p);
    else creature(c, p);
    c.restore();
    if (p.preview === "spoon" && p.opened === null) {
      const spot = lerp(hinge, p.wisp, 0.6);
      glow(c, spot.x, spot.y, 34, "#c0fff028");
    }
    this.phase += dt;
    if (this.phase > 1 / 60) {
      this.phase %= 1 / 60;
      this.trail.push(p.root);
      if (this.trail.length > 10) this.trail.shift();
      this.tail.push(p.wisp);
      if (this.tail.length > 10) this.tail.shift();
      if (pos.flying) {
        const air = Math.sin(p.time * 20);
        this.specks.push({
          x: pos.x,
          y: pos.y,
          age: 0,
          duration: 0.76,
          velocity: { x: air * 24, y: 12 + air * 26 },
          material: Math.cos(p.time * 23) > 0.985 ? "ink" : "gold",
        });
      }
    }
    if (p.pair.camera < W + 220) this.garden.front(c, p, dt);
    c.save();
    c.translate(0, p.pair.cameraY);
    seaMist(c, p, (1 - sky) * (1 - open + open * ease((cameraY - 450) / 265)));
    c.restore();
    c.save();
    if (story.reunited) {
      const returnLight = story.progress("home", 1.8);
      c.translate(
        (keeper.x - 45 - p.wisp.x) * returnLight,
        (keeper.y - 68 - p.wisp.y) * returnLight - 80 * Math.sin(Math.PI * returnLight),
      );
      c.globalAlpha = 1 - returnLight;
    }
    if (!story.reunited) propFocus(c, p);
    wisp(c, p, this.tail);
    c.restore();
    c.save();
    for (const s of this.specks) {
      s.age += dt;
      const t = clamp(s.age / s.duration, 0, 1);
      const x = s.x + s.velocity.x * s.age,
        y = s.y + s.velocity.y * s.age + 103 * s.age * s.age;
      c.globalAlpha = 1 - t;
      if (s.material === "ink") oval(c, x, y, 6, 2, "#21101c", t * 6);
      else if (s.material === "mist") oval(c, x, y, 2, 2, "#b6fff1");
      else flare(c, x, y, 5, ivory);
    }
    this.specks = this.specks.filter((s) => s.age < s.duration);
    c.restore();
    c.restore();
  }
}
