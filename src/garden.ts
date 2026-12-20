import { type Pen, blend, glow, flare, line, path, oval, ivory } from "./paint";
import type { Puzzle } from "./puzzle";
import { W, H, distance, props, clamp, lerp, polar, type Point } from "./light";

const tint = ["#5bd5c3", "#df391e", "#f24827", "#43bab2"];
const pods = [
  [550, 116],
  [606, 135],
  [903, 86],
  [1008, 105],
  [1140, 101],
  [1191, 117],
  [1215, 132],
  [1365, 310],
  [1380, 506],
  [1551, 692],
  [1623, 737],
  [285, 793],
  [131, 845],
];

function dusk(c: Pen, p: Puzzle) {
  const t = p.time;
  const tide = 0.11 + 0.07 * Math.sin(t * 0.18) + 0.15 * p.weights.moon;
  const wash = blend(c, 0, 0, 0, H, "#14204dd9", "#4e1f562e", "#f9874d0b", "#25235440", "#030f30ee");
  c.save();
  c.fillStyle = wash;
  c.globalAlpha = tide;
  c.fillRect(0, 0, W, H);
  c.globalCompositeOperation = "screen";
  const beams = blend(c, 400, 73, 735, 660, "#ffe7a7ac", "#feb94c48", "#ffc15900");
  c.fillStyle = beams;
  for (let i = 0; i < 8; i++) {
    const x = 260 + i * 46;
    const shift = 26 * Math.cos(t * 0.32 + i * 4.3);
    c.globalAlpha = 0.12 + 0.055 * Math.sin(t * 0.83 + i);
    c.beginPath();
    c.moveTo(x, 102);
    c.lineTo(x + 17 + i, 96);
    c.lineTo(x + 521 + shift, 655);
    c.lineTo(x + 378 + shift, 620);
    c.fill();
  }
  c.globalAlpha = 0.85;
  glow(c, 180, 218, 112, "#ff904a40");
  for (let i = 0; i < 51; i++) {
    const x = 145 + 107 * Math.sin(6.78 * i + 0.11 * t);
    const y = 501 + ((35 * i + Math.sin(t * 0.52 + i) * 2) % 116);
    c.globalAlpha = 0.5 + 0.38 * Math.sin(1.47 * t + i);
    oval(c, x, y, 1 + (i % 6) * 1.8, 0.7, "#ffca73");
  }
  for (const [i, [x, y]] of pods.entries()) {
    const d = Math.hypot(p.wisp.x - x, p.wisp.y - y);
    const pulse = clamp(1 - d / 220, 0, 1) + p.weights.moon * 0.6;
    c.globalAlpha = 0.53 + 0.3 * Math.sin(t * 1.72 + i * 3.1) + pulse * 0.17;
    glow(c, x, y, 26 + 37 * pulse, "#56f9ffa8");
    flare(c, x, y, 5 + pulse * 5, "#b5fffd");
  }
  c.globalAlpha = 0.33;
  glow(c, p.wisp.x, p.wisp.y, 197, "#a4fff7c0");
  c.restore();
  // Distant swifts bank over the sun and disappear behind the headland.
  c.save();
  c.beginPath();
  c.rect(0, 120, 308, 170);
  c.clip();
  for (let i = 0; i < 6; i++) {
    const x = ((t * 33 + 37 * i) % 580) - 238;
    const y = 190 + Math.sin(0.36 * t + i * 0.45) * 33 + 13 * (i % 3);
    const h = 3 + Math.sin(7 * t + i * 2.7) * 6;
    path(
      c,
      `M${x - 13} ${y - h} q7 -3 13 ${h} q6 ${-h - 3} 13 ${-h} q-7 0 -13 ${h + 3} q-7 ${-h - 2} -13 ${-h - 3}z`,
      "#38203bbb",
    );
  }
  c.restore();
}

function beam(c: Pen, p: Puzzle) {
  const obj = p.source;
  if (!p.preview || !obj || p.preview === p.held || p.pair.optic) return;
  const anchor = { x: p.root.x + 21, y: p.root.y - 36 };
  const d = distance(obj, anchor);
  const normal = Math.atan2(anchor.y - obj.y, anchor.x - obj.x) + Math.PI / 2;
  const a = polar(anchor, normal, Math.min(54, d * 0.13)),
    b = polar(anchor, normal, -Math.min(54, d * 0.13));
  c.save();
  c.globalAlpha *= 0.6 * p.weights[p.preview];
  c.globalCompositeOperation = "screen";
  const beam = blend(c, obj.x, obj.y, anchor.x, anchor.y, "#abfff792", "#ffef933b", "#fff2b600");
  path(c, `M${obj.x} ${obj.y}L${a.x} ${a.y}L${b.x} ${b.y}Z`, beam);
  for (let i = 0; i < 8; i++) {
    const u = (p.time * 0.62 + i * 0.128) % 1;
    const q = lerp(obj, i % 2 ? a : b, u);
    flare(c, q.x, q.y, (1 - u) * 5);
  }
  const strength = 0.5 + 0.5 * Math.sin(p.time * 4);
  glow(c, obj.x, obj.y, 84 + strength * 22, "#89f9ffc9");
  c.restore();
}

// A near plane of olive and myrtle. Individual stems bend under the wind and
// draw back from the moving light. They never cover the middle of the ledge.
function sprays(c: Pen, p: Puzzle) {
  const parallax = (p.root.x - 720) * 0.032;
  const breeze = Math.sin(p.time * 0.91);
  for (let i = 0; i < 12; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const top = i >= 8;
    const x = (side === 1 ? 0 : W) + side * (19 + (i % 6) * 33) - parallax;
    const y = top ? -5 : H + 14;
    const proximity = clamp(1 - Math.hypot(p.wisp.x - x, p.wisp.y - y) / 319, 0, 1);
    c.save();
    c.translate(x, y);
    c.scale(side, top ? -1 : 1);
    c.rotate(
      0.45 +
        0.4 * Math.sin(i * 1.57) +
        0.043 * breeze +
        0.06 * Math.sin(p.time * 1.47 + 3 * i) -
        proximity * 0.51,
    );
    c.scale(1, (top ? 0.51 : 0.71) + (i % 4) * 0.06);
    line(c, "M0 0Q-16 -90 39 -144", "#171a31", 4);
    for (let j = 0; j < 7; j++) {
      const along = j / 7;
      const a = 1 - along;
      c.save();
      c.translate(-32 * a * along + 39 * along * along, -180 * a * along - 144 * along * along);
      c.rotate((j % 2 ? 1 : -1) * (0.99 - along * 0.27) + 0.14 * breeze + 0.32 * along);
      c.scale(1.15 - 0.51 * along, 1 - along * 0.35);
      const leaf = blend(c, -8, -49, 14, 0, "#356175", "#0b344c", "#1e1b34", "#121529");
      path(c, "M0 0C-17 -12 -18 -47 2 -68Q30 -33 0 0Z", leaf, "#18132e", 1.3);
      line(c, "M0 0Q-6 -27 2 -68M-2 -20L8 -37M-2 -30L-10 -44", "#56b69b70", 1.4);
      line(c, "M3 -65Q16 -46 13 -25", "#6ac1b39c", 1.4);
      c.restore();
    }
    for (let n = 0; n < 3; n++) {
      const x = 38 + Math.sin(n * 2.3) * 9,
        y = -139 + 11 * Math.cos(n * 2);
      oval(c, x, y, 4.8, 6.6, "#73bbed");
      oval(c, x - 1, y - 2, 3, 3, ivory);
      glow(c, x, y, 16 + 18 * proximity, "#41e9ff9d");
    }
    c.restore();
  }
}

function moth(c: Pen, q: Point, time: number, i: number, influence: number) {
  const pulse = (0.51 + 0.49 * Math.sin(time * (11 + i * 0.5) + i)) ** 0.8;
  const wing = tint[i % 4];
  c.save();
  c.translate(q.x, q.y);
  c.rotate(Math.sin(time * 1.53 + i) * 0.58);
  glow(c, 0, 0, 26 + influence * 21, `${wing}82`);
  const s = 0.62 + (i % 3) * 0.125 + influence * 0.23;
  c.scale(s, s);
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side * (0.21 + 0.79 * pulse), 1);
    path(c, "M1 -2Q5 -16 21 -17Q24 -7 18 0Q20 11 8 15Q10 10 1 4Z", wing, "#422354", 1.45);
    path(c, "M1 -1Q10 -12 19 -15Q16 -4 1 2M2 3Q13 1 16 6Q10 14 2 3", i % 2 ? "#ed6880" : "#378aaa");
    oval(c, 14, -8, 2, 2, ivory);
    line(c, "M0 0L19 -15M0 1L11 10", "#643159a4", 0.9);
    c.restore();
  }
  oval(c, 0, 0, 2.4, 8, "#372044");
  line(c, "M-1 -6Q-2 -14 -6 -15M1 -6Q2 -14 6 -15", "#3d2334", 1);
  c.restore();
}

export class Garden {
  private moths = Array.from({ length: 6 }, (_, i) => ({ x: i % 2 ? 1450 : 239, y: 200 + i * 90 }));
  private sparks: Point[] = [];
  behind(c: Pen, p: Puzzle) {
    if (p.pair.camera < W) dusk(c, p);
    beam(c, p);
  }
  front(c: Pen, p: Puzzle, dt: number) {
    const t = p.time;
    const focus = p.wisp;
    for (let i = 0; i < 43; i++) {
      const side = i % 2;
      const theta = i * 2.4 + t * (0.26 + (i % 5) * 0.045);
      const home = {
        x: (side ? 1370 : 220) + Math.cos(theta * 0.72) * (82 + i * 4),
        y: 425 + Math.sin(theta * 1.4) * (195 + i * 5),
      };
      const q = this.sparks[i] ?? home;
      const lunar = p.weights.moon * (i % 3 ? 1 : 0);
      const orbit = polar(lunar > 0.4 ? props.moon : focus, theta * 3, 45 + i * 2.8);
      const lure = Math.max(lunar, clamp(1 - distance(home, focus) / 285, 0, 0.92));
      this.sparks[i] = lerp(q, lerp(home, orbit, lure), 1 - Math.exp(-dt * 2.9));
      const pulse = (1 + Math.sin(2.7 * t + i * 3.4)) * 0.5;
      const color = tint[i % 4];
      c.save();
      c.globalAlpha = 0.3 + 0.68 * pulse;
      glow(c, q.x, q.y, 9 + 11 * pulse, `${color}b2`);
      oval(c, q.x, q.y, 1.3 + pulse, 1.3 + pulse, ivory);
      c.restore();
    }
    for (let i = 0; i < 11; i++) {
      const fall = (t * (0.036 + i * 0.0022) + i * 0.185) % 1;
      const x =
        (i % 2 === 0 ? 386 : 1180) + 183 * Math.sin(i * 1.35 + fall * 4) + 56 * Math.sin(fall * 16 + i);
      const y = 65 + fall * 711;
      c.save();
      c.globalAlpha = Math.min(1, fall * 20, (1 - fall) * 11);
      c.translate(x, y);
      c.rotate(fall * 11 + Math.sin(i + fall * 9));
      c.scale(0.41 + 0.6 * Math.sin(fall * 23), 0.56);
      path(c, "M0 10Q-18 -9 0 -7Q9 -12 0 10", i % 4 ? "#c22b70b0" : "#dc713fc9");
      line(c, "M0 7L-3 -5", "#f99baa", 1);
      c.restore();
    }
    for (const [i, q] of this.moths.entries()) {
      const a = t * (0.39 + i * 0.046) + i * 2.7;
      const home = {
        x: (i % 2 ? 1416 : 291) + Math.sin(a * 1.8) * 132,
        y: 406 + 238 * Math.cos(a * 1.51) + Math.sin(3.2 * a) * 75,
      };
      const jasmine = p.weights.flower * (i === 0 ? 0 : 1);
      const attracted = clamp((328 - distance(home, focus)) / 175, 0, 1);
      const beacon = jasmine > 0.4 ? props.flower : focus;
      const orbit = polar(beacon, a * 2, 53 + 14 * i + 10 * Math.sin(4 * a));
      const influence = Math.max(attracted, jasmine);
      const goal = lerp(home, orbit, influence);
      const avoid = clamp(1 - distance(p.root, goal) / 175, 0, 1);
      goal.y -= avoid * 111;
      this.moths[i] = lerp(q, goal, 1 - Math.exp(-dt * (1.34 + 0.85 * influence)));
      moth(c, q, t, i, influence);
    }
    sprays(c, p);
  }
}
