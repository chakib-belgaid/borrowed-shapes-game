import { H, clamp, distance, ease, mix } from "./light";
import { type Pen, glow, ink, ivory, line, oval, path } from "./paint";
import type { Puzzle } from "./puzzle";

function swallow(c: Pen, beat: number, glide: number) {
  const sweep = mix(0.3 + 0.8 * Math.sin(beat), 0.46, glide);
  c.save();
  c.scale(-0.74, sweep);
  path(c, "M-2 2Q-8 -14 -24 -20Q-11 -7 -8 3Z", "#413643");
  c.restore();
  path(c, "M18 -3L13 -2Q8 7 -5 3L-24 9L-11 0L-26 -5L-6 -2Q9 -9 13 -4Z", ink);
  path(c, "M12 -1Q10 4 4 3L6 -1Z", "#df5829");
  c.save();
  c.scale(1, sweep);
  path(c, "M7 1Q3 -15 -19 -23Q-6 -11 -7 2Z", ink);
  line(c, "M1 -4Q-2 -12 -11 -17", "#55727a", 1.2);
  c.restore();
}

function minnow(c: Pen, beat: number, alarm: number) {
  glow(c, 0, 0, 28 + alarm * 14, "#68ffe694");
  c.save();
  c.translate(-11, 0);
  c.rotate(0.42 * Math.sin(beat));
  path(c, "M2 0L-12 -7L-9 0L-12 7Z", "#5ccdb6", "#102f41", 1.3);
  c.restore();
  path(c, "M16 0Q7 -12 -13 0Q6 12 16 0Z", "#267582", "#102f41", 1.6);
  path(c, "M12 -2Q4 -8 -9 -1Q0 -3 4 2Z", "#ffe192");
  line(c, "M-8 1Q1 5 7 3", "#9dffed", 1.3);
  oval(c, 10, -1, 1.4, 1.4, ivory);
}

// Each school leaves a trail of bubbles that rises independently of the current.
function bubbles(c: Pen, x: number, y: number, t: number) {
  c.save();
  for (let i = 0; i < 9; i++) {
    const age = (t * 0.21 + i * 0.38) % 1;
    const u = x + 114 * Math.sin(i * 5) + 15 * Math.cos(i + age * 10);
    const v = y + 82 - age * 250;
    const r = 2 + (i % 4) + age * 2;
    c.globalAlpha = Math.sin(age * Math.PI) * (0.66 + 0.27 * Math.sin(t * 3 + i));
    oval(c, u, v, r, r, "#87fdeb33");
    c.lineWidth = 1.1;
    c.strokeStyle = "#b0ffef";
    c.stroke();
    oval(c, u - r * 0.4, v - r * 0.48, 1.3, 1, ivory);
  }
  c.restore();
}

const groups = [
  { x: 1280, y: -430, count: 4, fish: false },
  { x: 2080, y: 120, count: 3, fish: false },
  { x: 2650, y: -525, count: 5, fish: false },
  { x: 3260, y: -105, count: 3, fish: false },
  { x: 1380, y: 1290, count: 5, fish: true },
  { x: 2180, y: 1400, count: 4, fish: true },
  { x: 2990, y: 1580, count: 6, fish: true },
  { x: 3700, y: 1350, count: 4, fish: true },
];

// Only retain each animal's response. Its ordinary path follows the world clock.
const flights = new WeakMap<Puzzle, { time: number; alarm: number[][] }>();
export function livingAir(c: Pen, p: Puzzle) {
  const { left, right, top } = p.pair.view;
  const bottom = p.pair.cameraY + H;
  const t = p.time;
  let state = flights.get(p);
  if (!state || t < state.time) {
    state = { time: t, alarm: groups.map((g) => Array(g.count).fill(0)) };
    flights.set(p, state);
  }
  const dt = clamp(t - state.time, 0, 0.1);
  state.time = t;
  for (const [j, { x, y, count, fish }] of groups.entries()) {
    if (x + 440 < left || x - 440 > right || y + 310 < top || y - 310 > bottom) continue;
    if (fish) bubbles(c, x, y, t + j);
    for (let i = 0; i < count; i++) {
      const phase = t * (fish ? 0.36 : 0.67) + j * 2.8 - i * 0.24;
      const sway = t * 1.7 + i * 4.1 + j;
      const home = {
        x: x + (fish ? 172 : 246) * Math.sin(phase) + 24 * Math.sin(sway),
        y: y + (fish ? 31 : 83) * Math.cos(phase) + 34 * Math.cos(i * 2.5) + 12 * Math.cos(sway),
      };
      const near = Math.min(distance(home, p.root), distance(home, p.wisp));
      const target = ease(1 - near / 270);
      const last = state.alarm[j][i];
      const alarm = mix(last, target, 1 - Math.exp(-dt * (target > last ? 7 : 1.7)));
      state.alarm[j][i] = alarm;
      const turn = Math.cos(phase);
      const xShift = alarm * (turn * 105 + Math.sin(sway) * 42);
      const yShift = alarm * (fish ? 57 + i * 11 : -118 - i * 14);
      const scale = 0.67 + 0.098 * (i % 4);
      c.save();
      c.translate(home.x + xShift, home.y + yShift);
      c.scale(scale * (turn < 0 ? -1 : 1), scale);
      c.rotate(0.17 * Math.cos(sway) + (fish ? 0.25 : -0.5) * alarm);
      c.scale(0.18 + 0.82 * Math.tanh(3 * Math.abs(turn)), 1);
      const beat = t * (fish ? 7 : 15) + i * 1.7 + alarm * 3;
      if (fish) minnow(c, beat, alarm);
      else swallow(c, beat, ease(Math.sin(phase * 2)) * (1 - alarm));
      c.restore();
    }
  }
}
