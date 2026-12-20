import { type Pen, blend, brass, glow, flare, line, path, oval, ink, ivory } from "./paint";
import { props, clamp, polar, type Point } from "./light";
import type { Puzzle } from "./puzzle";

const moon = "M20 -46C-40 -35 -32 28 24 39C-8 66 -55 35 -52 -6C-51 -38 -17 -61 20 -46Z";
const petal = "M0 0C-17 -12 -24 -34 -8 -55Q-1 -67 4 -65Q16 -54 14 -35Q14 -16 0 0Z";
export function pendant(c: Pen, p: Puzzle) {
  const { x, y } = props.moon,
    glint = p.weights.moon;
  const angle = 0.066 * Math.sin(p.time * 1.14) + glint * Math.sin(p.time * 3) * 0.06;
  c.save();
  c.translate(x, 68);
  c.rotate(angle);
  // Braided thread with a bronze spine, faceted sea-glass and suspended tassels.
  line(c, "M0 -70V132", "#281327", 3.9);
  line(c, "M-1 -70V132", "#e6a438", 1.3);
  for (let i = 0; i < 6; i++) {
    const h = i * 19;
    oval(c, 0, h, 3, 5, ink);
    oval(c, 0, h - 1, 2.4, 3.8, brass(c, h - 5, 8));
  }
  path(c, "M-6 101L0 90L6 101L0 113Z", "#78fff2", "#451b2b", 1.5);
  c.translate(0, y - 68);
  c.rotate(-0.16);
  const gold = blend(
    c,
    -50,
    -33,
    21,
    32,
    "#fffabe",
    "#ffbe35",
    "#713224",
    "#e88523",
    "#fff6aa",
    "#e8911b",
  );
  glow(c, -10, 1, 84, glint > 0.4 ? "#fbe491ce" : "#ffd1596a");
  path(c, moon, gold, "#532331", 3);
  line(c, "M11 -47C-22 -39 -37 -6 -15 20Q-11 25 6 35", "#773122", 2.4);
  line(c, "M10 -48C-36 -53 -64 0 -41 22 M-36 29Q-10 55 18 40", "#fff3b1", 2.1);
  for (let i = 0; i < 12; i++) {
    const pos = polar({ x: -2, y: 0 }, 1.42 + i * 0.312, 41);
    oval(c, pos.x, pos.y, 2.3, 2.3, "#753827");
    oval(c, pos.x - 0.6, pos.y - 0.8, 1.3, 1.3, "#fff198");
  }
  for (let i = 0; i < 3; i++) {
    const x = -29 + 12 * i,
      y = 33 + Math.abs(i) * 5;
    line(c, `M${x} ${y}v${i === 1 ? 32 : 17}`, "#6b3223", 1.6);
    oval(c, x, y + (i === 1 ? 32 : 17), 3.3, 5, "#fbc353");
    oval(c, x, y + (i === 1 ? 30 : 15), 1.7, 2.5, "#fffad1");
  }
  c.translate(14, 0);
  c.rotate(-angle * 1.8);
  line(c, "M3 -44L0 -16", "#562636", 2);
  glow(c, 0, 0, 35 + 19 * glint, "#92ffecdb");
  path(c, "M0 -23L13 -3L0 24L-13 -3Z", "#3185ae", "#70312a", 2);
  path(c, "M0 -23L-6 0L-13 -3Z M0 24L0 1L11 -3Z", "#effff0");
  path(c, "M0 -21L11 -3L-2 2L0 23L-7 -1Z", "#68eee7");
  line(c, "M-10 -3L-1 1L12 -3M-1 1L0 -21", ivory, 1.2);
  flare(c, -3, -5, 6 + glint * 10 + 4 * Math.sin(p.time * 3));
  c.restore();
}
export function jasmine(c: Pen, p: Puzzle) {
  const { x, y } = props.flower;
  const sway = 6 * Math.sin(p.time * 1.64);
  const lit = p.weights.flower;
  c.save();
  c.translate(x, y);
  const d = `M177 196 Q108 189 98 99 C92 50 42 13 ${sway} 0`;
  line(c, d, "#211b32", 8);
  line(c, d, "#146055", 4.4);
  line(c, d, "#fada88", 1.1);
  for (let i = 0; i < 6; i++) {
    c.save();
    c.translate(99 - 13 * i, 130 - 22 * i);
    c.rotate((i % 2 ? 0.31 : -1.77) + sway * 0.009);
    c.scale(1.05, 1.2 - i * 0.06);
    path(c, petal, blend(c, -12, -30, 10, -10, "#86afa1", "#167579", "#09324e", "#291c3a"), "#2c1e39", 2);
    line(c, "M0 0Q-7 -38 3 -61M-3 -26L8 -42M-3 -35L-14 -47", "#96bd87", 1.1);
    c.restore();
  }
  c.translate(sway, 0);
  c.rotate(-0.2 + 0.07 * Math.sin(p.time * 1.5));
  c.scale(0.81 + lit * 0.23, 0.81 + lit * 0.23);
  glow(c, 0, 0, 103, "#86f9ffac");
  for (let i = 0; i < 5; i++) {
    c.rotate((Math.PI * 2) / 5);
    path(c, petal, blend(c, -9, -66, 4, -3, "#fffde4", "#a0fff0", "#47cde2", "#433283"), "#22385c", 2.5);
    line(c, "M0 -3Q-14 -32 2 -61Q-5 -43 -2 -32 M-1 -9 Q7 -27 4 -48", "#fffde8", 1.5);
    line(c, "M-1 -9 Q-5 -27 -14 -40", "#1687b1", 1.2);
  }
  for (let i = 0; i < 17; i++) {
    const q = polar({ x: 0, y: 0 }, i * 2.39, 3 * Math.sqrt(i));
    oval(c, q.x, q.y, 4, 4, "#9d5322");
    oval(c, q.x - 1, q.y - 2, 3, 3, "#ffdc69");
  }
  glow(c, 0, 0, 27, "#fffe97ec");
  flare(c, -2, 0, 7 + lit * 12);
  c.restore();
}

const mint = "#89ffec";
const gold = "#ffcc67";

// All forms grow from the same point. Eye centers are transformed by the
// very same local basis so the character stays legible when it leans.
export function borrowed(c: Pen, p: Puzzle, form: "cage" | "flower" | "moon", progress: number): Point {
  const anchor = p.root;
  const max = Math.max(
    0.35,
    Math.min(
      (anchor.y - p.pair.view.top - 6) / 135,
      (p.pair.view.right - anchor.x - 6) / 83,
      (anchor.x - p.pair.view.left - 6) / 72,
    ),
  );
  const s = Math.min(max, 0.45 + 0.6 * p.scale) * progress;
  const { vx, vy, grounded, stride, squash, windTurn } = p.pair;
  const locked = form === p.held;
  const light = locked ? gold : mint;
  const strideBob = grounded ? (Math.abs(Math.sin(stride / 2)) * Math.abs(vx)) / 412 : 0;
  const breeze = Math.sin(p.time * 2.7);
  const lean = locked ? vx / 2600 : clamp((anchor.x - p.wisp.x) / 560, -1, 1) * 0.18;
  const compression = squash * 0.17 + strideBob * (form === "cage" ? 0.036 : 0.07);
  const xEye = form === "moon" ? -20 : 0;
  const yEye = form === "moon" ? -51 : form === "cage" ? -44 : -68 - 4 * breeze;
  const width = s * (1 + compression),
    height = s * (1 - compression);
  c.save();
  c.translate(anchor.x, anchor.y + 2);
  c.transform(width, 0, -s * lean, height, 0, 0);
  c.shadowColor = locked ? "#ffdf96a6" : "#b9fff8cc";
  c.shadowBlur = locked ? 6 : 8 + breeze * 3;
  if (form === "moon") {
    c.translate(xEye, yEye);
    c.rotate(clamp(vy / 2300, -0.42, 0.42) + breeze * 0.09);
    c.translate(26, 0);
    path(c, moon, ink, ivory, 1.4);
    oval(c, -26, 0, 21, 19, ink);
    line(c, "M5 -46Q-30 -30 -19 6M-14 16Q-10 28 8 37", light, 2.2);
    const star = Math.sin(p.time * 4);
    flare(c, 13 + 7 * star, -5 + 6 * breeze, 14 + star * 3, ink);
    flare(c, 13 + 7 * star, -5 + 6 * breeze, 9 + star * 2, light);
    flare(c, 29, 11 - 7 * star, 5, ink);
  } else if (form === "flower") {
    line(c, "M-5 0Q15 -34 0 -68", ink, 9);
    path(c, "M0 -10Q-35 -13 -44 -36Q-12 -40 0 -10M5 -20Q15 -43 43 -46Q38 -24 5 -20Z", ink);
    line(c, "M-4 -14Q-20 -17 -34 -31M8 -24Q22 -30 32 -39", light, 1.6);
    c.translate(0, yEye);
    c.save();
    c.rotate(p.time * 0.27 + windTurn + vy * 0.00036);
    const spread = 0.85 + 0.1 * clamp(vy / 420, 0, 1) + breeze * 0.029;
    c.scale(spread, spread);
    for (let i = 0; i < 5; i++) {
      c.rotate(Math.PI * 0.4);
      path(c, petal, ink, ivory, 1.4);
      line(c, "M-1 -26Q-11 -41 0 -58", light, 1.9);
    }
    c.restore();
    oval(c, 0, 0, 26, 24, ink);
  } else {
    c.translate(0, -4);
    line(c, "M-45 0V-56C-45 -107 45 -107 45 -56V0M-44 -56H44M-46 0H46", ink, 8);
    line(c, "M-21 -91Q-31 -81 -26 -4M21 -91Q31 -81 26 -4M0 -93V-9", ink, 5.5);
    c.save();
    c.translate(0, -93);
    c.rotate(-lean * 1.9 + strideBob * 0.4 + breeze * 0.09);
    line(c, "M0 0C-22 -26 22 -26 0 0Z", ink, 5);
    c.restore();
    line(c, "M-42 -57H42M-35 -10H35", light, 2);
    oval(c, 0, -40, 24, 21, ink);
    oval(c, 0, 0, 49, 6, ink);
    for (const x of [-36, 36]) oval(c, x, -1, 3.2, 3.2, light);
  }
  c.restore();
  return { x: anchor.x + xEye * width - yEye * lean * s, y: anchor.y + 2 + yEye * height };
}

export function propFocus(c: Pen, p: Puzzle) {
  const flash = p.illuminated;
  const at = p.pending ?? flash?.source ?? p.source;
  if (!at) return;
  const pulse = flash && !p.pending ? (p.time - flash.time) / 0.38 : 0;
  const radius = at.r + 10 + Math.sin(p.time * 5) * 3 + pulse * 24;
  c.save();
  c.globalAlpha *= 1 - pulse;
  c.translate(at.x, at.y);
  c.rotate(p.pending ? p.time * 4 : 0.15 * Math.sin(p.time * 2) + pulse * 0.8);
  for (let i = 0; i < 2; i++) {
    c.rotate(Math.PI);
    c.beginPath();
    c.arc(0, 0, radius, -0.63 - pulse, 0.63 + pulse);
    c.strokeStyle = "#12313ce8";
    c.lineWidth = 5;
    c.stroke();
    c.strokeStyle = mint;
    c.lineWidth = 2.4;
    c.stroke();
    flare(c, radius, 0, 10, ink);
    flare(c, radius, 0, 7, mint);
  }
  c.restore();
}
