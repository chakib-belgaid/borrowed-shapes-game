import type { Puzzle } from "./puzzle";
import { H, ease } from "./light";
import type { Surface } from "./terrain";
import { blend, flare, glow, ink, ivory, line, oval, path, type Pen } from "./paint";
import { draft } from "./archipelago";

const jade = "#195555",
  clay = "#b8502d",
  gold = "#ffda87";

// Wind rising out of the salt flats. The strands and petals bend over the
// east edge of the current, toward the bell that can be seen above it.
export function saltWind(c: Pen, p: Puzzle) {
  const { left, right, top } = p.pair.view;
  if (right < draft.left - 80 || left > draft.right + 180 || top < -800) return;
  c.save();
  c.translate(draft.left, draft.y);
  const t = p.time,
    strong = p.held === "flower";
  const tip = draft.right - draft.left;
  for (let i = 0; i < 5; i++) {
    c.save();
    c.translate(i * 26, Math.sin(t * 1.6 + i * 0.6) * 10 + i * 8);
    const d = `M-46 464Q96 411 92 230C100 -2 6 -65 ${tip - 7} -38`;
    c.setLineDash([35 + i * 4, 24, 110, 66]);
    c.lineDashOffset = -t * (102 + 11 * i);
    line(c, d, strong ? "#107b77bc" : "#30626770", strong ? 5 : 3);
    line(c, d, ivory, 1.7);
    c.restore();
  }
  for (let i = 0; i < 25; i++) {
    const u = (i * 0.382 + t * (0.2 + (i % 3) * 0.03)) % 1;
    const dx = u * u * u * tip + Math.sin(u * 6 + i) * 72;
    const y = 442 * (1 - ease(u * 1.48)) - 46 * u + 32 * Math.sin(i * 17 + t * 4);
    c.save();
    c.translate(dx + 74, y);
    c.rotate(i + t * 2.7);
    c.globalAlpha = Math.sin(u * Math.PI);
    path(c, "M-8 0Q-1 -9 12 -2Q7 6 -8 0", i % 3 ? jade : clay);
    line(c, "M-4 0L6 -2", gold, 1.5);
    c.restore();
  }
  c.restore();
}

function garland(c: Pen, w: number, t: number) {
  for (const sign of [-1, 1]) {
    c.save();
    c.translate(sign < 0 ? 11 : w - 11, 14);
    c.scale(sign, 1);
    c.rotate(0.065 * Math.sin(t * 2 + w));
    const stem = "M0 -6Q18 32 -7 63T-6 101";
    line(c, stem, ink, 3.8);
    line(c, stem, jade, 1.9);
    for (let i = 0; i < 6; i++) {
      c.save();
      c.translate(10 * Math.cos(i * 0.72), i * 14 + 13);
      c.rotate((i % 2 ? -1 : 1) * (0.98 + i * 0.06));
      path(c, "M0 0Q-14 9 2 24Q17 5 0 0", i % 3 ? jade : "#8baf82", ink, 2.1);
      line(c, "M0 0L2 19", gold, 1);
      c.restore();
    }
    c.restore();
  }
}

function sail(c: Pen, w: number, t: number) {
  const half = w * 0.5;
  c.save();
  c.translate(half, 1);
  // A wind-filled hull with two bowed ribs. It follows the live swing.
  const bow = 64 + Math.sin(t * 1.3) * 8;
  const d = `M${-half} 0 Q0 ${bow * 2} ${half} 0 Z`;
  path(c, d, blend(c, 0, 0, 0, bow, clay, "#e98147", "#6c2529"), ink, 4);
  for (let i = -3; i <= 3; i++) {
    const x = (i * half) / 4;
    line(c, `M${x} 3 Q${x + 14} ${bow * 0.6} ${x} ${bow * (1 - (i / 4) ** 2)}`, gold, 3);
  }
  oval(c, 0, 32, 18, 18, jade);
  flare(c, 0, 32, 14, gold);
  c.restore();
}

// Unlike the deep stone piers on the shore, the terraces have open undersides.
// A fine gold lip traces the collision surface even against the brightest cloud.
function terrace(c: Pen, s: Surface, t: number) {
  const w = s.to - s.from;
  const growing = ["vine-stair", "upper-garden", "grape-arbor", "roost", "cloud-meadow"].includes(s.id);
  const airborne = s.id === "sail" || s.id === "night-sail";
  const canal = s.id === "aqueduct" || s.id === "ridge" || s.id === "observatory";
  c.save();
  c.translate(s.from, s.y);
  if (airborne) sail(c, w, t);
  if (canal) {
    const n = Math.max(2, Math.round(w / 123));
    for (let j = 0; j < n; j++) {
      const left = (w * j) / n,
        right = (w * (j + 1)) / n;
      const d = `M${left} 13V68C${left + 15} 5 ${right - 15} 5 ${right} 68V13Z`;
      path(c, d, "#bf7247", ink, 4);
      line(c, `M${left + 7} 36 Q${(left + right) * 0.5} -4 ${right - 7} 36`, gold, 2.5);
      if (j) {
        oval(c, left, 55, 8, 11, jade);
        flare(c, left, 54, 6, gold);
      }
    }
    for (let i = 1; i <= 13; i++) {
      const u = (i * 0.572 + t * 0.25) % 1;
      const x = w - ((i * 83) % 29) - 14 - (i % 3) * 7;
      oval(c, x, 25 + u * 157, 1.5, 4 + u * 9, `rgba(92,209,204,${0.85 * (1 - u)})`);
    }
  }
  if (growing) garland(c, w, t);
  const trim = airborne ? clay : jade;
  path(c, `M0 0H${w}L${w - 9} 20H9Z`, trim, ink, 3.6);
  line(c, `M1 1H${w - 1} M10 17H${w - 10}`, gold, 2.3);
  for (let i = 19; i < w - 9; i += 24) path(c, `M${i} 5l5 4-5 5-5-5Z`, ivory);
  for (const x of [6, w - 6]) {
    oval(c, x, 7, 9, 10, ink);
    oval(c, x, 6, 6, 7, gold);
    oval(c, x, 7, 3, 4, trim);
  }
  if (growing || canal) {
    for (let i = 0; i < w * 0.09; i++) {
      const x = 12 + ((i * 57.17) % (w - 24));
      const d = 10 + Math.sin(x * 63) * 8;
      const sway = 6 * Math.sin(x + t * 2);
      path(c, `M${x} -2q-7 -6 ${sway - 3} ${-d}l5 ${d}Z`, jade, ink, 1);
      if (i % 3 === 0) oval(c, x + sway - 3, -d - 2, 3.3, 4.7, i % 2 ? ivory : "#fb8352");
    }
  }
  if (s.id === "aqueduct" || s.id === "roost") {
    // Blue thread shed by the birds points across the wide western gap.
    const side = s.id === "aqueduct" ? -1 : 1;
    c.translate(side < 0 ? 15 : w - 15, 0);
    c.scale(side, 1);
    line(c, "M0 1V-72", ink, 4);
    const wave = 9 * Math.sin(t * 3);
    const ribbon = `M0 -70Q32 ${-52 + wave} 65 -67T117 ${-63 - wave}Q75 -61 63 -55T0 -50Z`;
    path(c, ribbon, "#58dfd7", ink, 2.5);
    glow(c, 0, -72, 23, "#8effffd9");
    flare(c, 0, -72, 8, ivory);
  }
  c.restore();
}

export function terracesAbove(c: Pen, p: Puzzle) {
  const { left, right, top } = p.pair.view;
  for (const s of p.pair.terrain.rows.coast) {
    if (
      !s.base.sky ||
      s.from > right + 125 ||
      s.to < left - 125 ||
      s.y < top - 205 ||
      s.y > p.pair.cameraY + H + 100
    )
      continue;
    terrace(c, s, p.time);
  }
}
