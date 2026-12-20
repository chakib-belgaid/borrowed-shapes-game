import { borrowed } from "./forms";
import { type Pen, blend, brass, glow, flare, line, path, oval, ink, ivory } from "./paint";
import {
  type Puzzle,
  type Point,
  halfWidth,
  section,
  curve,
  clamp,
  W,
  ledge,
  hinge,
  mix,
  polar,
  lerp,
} from "./puzzle";

function outline(size: number, face: number, body = 0) {
  // The head and neck form one tapered brush stroke. When the bowl is
  // broadside its ellipse is the profile tested by the latch.
  const pen = new Path2D();
  const radius = halfWidth(size, face);

  for (const sign of [-1, 1]) {
    for (let i = 0; i <= 100; i++) {
      const t = sign === -1 ? i / 100 : 1 - i / 100;
      const stem =
        size *
        (0.007 + 0.011 * face) *
        (1 + 0.35 * (1 - t) ** 4 + 0.12 * Math.sin(t * 7) ** 2) *
        clamp((0.62 - t) * 17, 0, 1);
      const shell = radius * section(t);
      const taper = Math.max(shell, stem);
      const ripples =
        body * (0.5 + 0.45 * Math.sin(t * 37 + sign) * Math.sin(t * 53)) * Math.sin(Math.PI * t);

      const x = size * t;
      const y = curve(t, size, face) + sign * (taper + ripples);
      if (sign === -1 && i === 0) pen.moveTo(x, y);
      else pen.lineTo(x, y);
    }
  }
  pen.closePath();
  return pen;
}

export function spoon(c: Pen, p: Puzzle) {
  c.save();
  c.translate(hinge.x, hinge.y);
  oval(c, 27, 22, 80, 4, "#58262070");
  const shine = brass(c, -18, 42);
  path(c, "M-36 14L-28 12L-17 1L12 1L27 12L36 14V21H-36Z", shine, "#502318", 2);
  c.save();
  c.rotate(p.rotation);
  const tool = outline(174, p.face);
  c.shadowColor = "#4a15375c";
  c.shadowBlur = 3;
  c.shadowOffsetY = 3;
  c.lineWidth = 4.5;
  c.strokeStyle = "#552822";
  c.stroke(tool);
  c.shadowColor = "transparent";
  c.fillStyle = blend(c, 0, -6, 0, 7, "#ffdf97", "#fffaf5", "#b4c6e8", "#69353b", "#ffd485", "#985130");
  c.fill(tool);
  c.clip(tool);
  const h = halfWidth(174, p.face);
  const cx = 139;
  c.save();
  c.translate(cx, (1 - p.face) * 4 + 1);
  c.rotate(p.face * 0.08);
  c.scale(1, h / 23.1);
  const hue = blend(
    c,
    -25,
    -22,
    14,
    24,
    "#fef5d6",
    "#b37247",
    "#402739",
    "#726694",
    "#d5deed",
    "#ffcb71",
    "#612b34",
  );
  oval(c, 0, 0, 40, 25, hue);
  oval(
    c,
    1,
    1,
    34,
    20,
    blend(c, -3, -23, 10, 19, "#101a3c", "#404464", "#b56541", "#e69b4d", "#fffde1", "#91618e"),
  );
  path(
    c,
    "M-34 0L-25 -5L-19 -3L-15 -11L-11 -7L-6 -9L-5 -14L3 -12L3 -6L8 -8L14 -6L17 -10L22 -8L23 -14L31 -9L33 -1Q10 -7 -3 2Q-22 8 -34 0",
    "#362445bc",
  );
  path(c, "M-22 8 Q-9 19 14 2Q23 -2 32 -1Q16 3 12 11Q-2 22 -22 8", "#fff4bf");
  oval(c, 14, 7, 9, 2.4, "#fffdf3", -0.4);
  line(c, "M-37 -2C-34 -21 8 -30 30 -14M-23 15Q19 33 37 2", "#ffedd2", 2.5);
  if (p.form === "spoon")
    line(c, "M-36 -2C-24 -25 6 -29 34 -13", p.held === "spoon" ? "#ffcc67" : "#8ffff4", 3);
  c.restore();
  line(c, "M15 -1L63 1Q80 -4 102 0M18 3L61 4", "#fff0cd", 1.3);
  c.restore();
  // Engraved bronze foot and pin. The spoon pivots behind the pin.
  path(
    c,
    "M-24 15L-18 -5Q-14 -20 1 -19Q16 -18 18 -2L23 15Z",
    blend(c, -18, -9, 16, 14, "#ffde81", "#984719", "#67210f", "#ee8921"),
    "#4e271b",
    2,
  );
  line(c, "M-21 11L-16 -5Q-13 -16 0 -17", "#ffda86", 1.8);
  oval(c, 0, 0, 10, 10, "#652307");
  oval(c, 0, -1, 8, 8, brass(c, -8, 15));
  line(c, "M-3.5 2L4 -3", "#693311", 1.6);
  path(c, "M-42 17L-39 13H40L43 17V22H-42Z", brass(c, 13, 10), "#4c2613", 1.8);
  for (const side of [-31, 31]) oval(c, side, 13, 4, 4, shine);
  c.restore();
  const glint = polar(hinge, p.rotation, 153);
  if (p.opened === null && p.form !== "spoon")
    flare(c, glint.x, glint.y - 23, 5 + Math.sin(p.time * 2) ** 10 * 11);
}

function eyes(c: Pen, p: Puzzle, at: Point, bend: number) {
  const blink = Math.min(1, Math.abs(((p.time + 0.55) % 3.23) - 1.6) * 15 + 0.075);
  const squeeze = 1 - 0.69 * p.twist * bend;
  const rad = clamp(p.size / 255, 0.55, 1);
  const h = mix(7, 8 * rad, bend) * blink * squeeze,
    w = mix(3.35, 3.8 * rad, bend);
  c.save();
  c.translate(at.x, at.y);
  c.rotate(mix(-0.14, mix(p.angle - 0.16, p.angle * 0.38 - 0.14, p.face), bend));
  for (const i of [-1, 1]) {
    oval(c, i * 7.7 * mix(1, rad, bend), i * -1.1 * (1 - bend), w * (i > 0 ? 0.88 : 1), h, ivory, -0.08);
  }
  c.restore();
}

export function creature(c: Pen, p: Puzzle) {
  const root = p.root;
  const { x, y } = root;
  const { vx, vy, facing, stride, grounded, squash } = p.pair;
  const hover = grounded ? 0 : 1;
  const run = clamp(Math.abs(vx) / 410, 0, 1);
  const pace = run * (1 - hover) * Math.sin(stride);
  const ripple = Math.cos(stride * 2) * run * (1 - hover);
  const other = Math.max(p.weights.moon, p.weights.flower, p.weights.cage);
  const spring = 1 + hover * Math.min(0.31, Math.abs(vy) / 2550) - squash * 0.32;
  const size = Math.max(
    0.45,
    Math.min((y - p.pair.view.top - 3) / 84, clamp(p.scale, 0.82, 1.12) * spring * (1 - ripple * 0.069)),
  );
  const sx = clamp(1.25 - size * 0.27 + squash * 0.15, 0.78, 1.33);
  const lean = vx * 0.029 + p.skew * 7;
  c.save();
  c.shadowBlur = 9;
  c.shadowColor = "#fff4d9dd";
  const breath = Math.sin(p.time * 2.7),
    v = p.ink * p.ink * (3 - 2 * p.ink);
  const home = { x: x + 6 * facing + lean, y: y - size * 39 + breath * 1.6 };
  // Carry the head and eyes together into the bowl and back along the stem.
  const headAt = 0.843;
  const eyeTip = polar(root, p.angle, p.size * headAt);
  const bodyPos = lerp(home, eyeTip, v);
  const lookUp =
    (p.opened !== null && p.opened > 1 && p.opened < 3.19) || (p.form !== "spoon" && p.wisp.y < y - 260);
  let eyeHome = { x: home.x + facing * (lookUp ? 6 : 14), y: home.y - (lookUp ? 21 : 8) * size };
  const tint = ink;
  c.save();
  c.translate(x, y);
  c.scale((0.69 + 0.21 * run) * facing, 1);
  c.globalAlpha = (1 - hover) * (1 - run * 0.9);
  path(
    c,
    `M-105 4Q-99 4 -88 2 C-76 0 -70 4 -60 2 Q-50 -1 -43 1 C-15 4 -17 ${-6 + breath} 1 -7 Q16 -5 26 1 L${63 - 23 * v} 4Z`,
    ink,
  );
  for (let i = 0; i < 3; i++)
    oval(c, -45 - i * 19, 1 - 2 * v + Math.sin(p.time * 2 + i) * 1.3, 4 - i * 0.6, 1.3, ink, -0.22);
  c.restore();
  if (grounded && run > 0 && v < 0.7 && other < 0.7) {
    c.save();
    c.translate(x, y);
    c.scale(facing, 1);
    for (const dir of [-1, 1]) {
      const step = dir * pace * 26;
      const lift = Math.max(0, dir * Math.cos(stride)) * 10;
      path(c, `M-12 -26Q-1 -11 ${step - 10} ${-lift}q8 4 22 0Q${step + 10} ${-lift - 7} 11 -24Z`, ink);
    }
    c.restore();
  }
  if (v > 0) {
    const a = Math.atan2(bodyPos.y - y, bodyPos.x - x);
    const length = Math.hypot(bodyPos.y - y, bodyPos.x - x) / headAt;
    c.save();
    c.beginPath();
    c.rect(0, 0, W, ledge);
    c.clip();
    c.translate(x, y);
    const spread = 12 + 8 * p.face;
    path(c, `M-38 4 Q-16 0 -7 -5 Q-1 -8 12 -9L${spread} -5Q15 3 34 4Z`, ink);
    c.rotate(a);
    c.fillStyle = tint;
    const silhouette = outline(length, p.face, 1);
    c.fill(silhouette);
    // Keep the glint inside the handle. The unadorned bowl is the latch hitbox.
    c.clip(silhouette);
    c.shadowBlur = 0;
    c.beginPath();
    for (let i = 0; i <= 20; i++) {
      const t = 0.04 + i * 0.023;
      c.lineTo(length * t, curve(t, length, p.face) - 0.004 * length);
    }
    c.strokeStyle = p.held === "spoon" ? "#ffcc67" : "#89ffec";
    c.lineWidth = 1.8;
    c.stroke();
    c.restore();
  }
  if (v < 1 && other < 1) {
    c.save();
    c.translate(bodyPos.x, bodyPos.y);
    const headScale = 1 - v * v;
    const free = clamp(1 - 5 * v, 0, 1);
    c.shadowBlur *= free;
    c.scale(
      facing * sx * headScale * (1 - other * 0.75),
      size * headScale * (1 + 0.025 * breath) * (1 - other * 0.65),
    );
    // Fold the feet into the moving head before it merges with the bowl.
    if (v > 0) {
      c.beginPath();
      c.ellipse(0, 0, 30 + 58 * free, 32 + 43 * free, 0, 0, Math.PI * 2);
      c.clip();
    }
    // Let the whole foot curl up into one brushstroke as it leaves the tiles.
    const tail = 41 + hover * (7 - vy * 0.022 + 5 * Math.sin(p.time * 3.2)) - run * 10;
    const curl = breath * 5 + 4 * Math.sin(p.time * 6.2) + pace * 6 + vy * 0.011;
    path(
      c,
      `M-65 ${tail}C-44 ${tail - 4} -45 27 -32 24Q-20 20 -26 11C-37 -11 -24 -20 -17 -24 Q-44 ${-18 + curl} ${-52 - run * 21} ${-34 + curl} C-34 ${-22 - curl} -21 -40 2 -35 C23 -34 35 -17 32 2Q30 11 25 19C13 37 ${32 - hover * 27 - run * 13} ${29 - run * 8} ${34 - hover * 53 - run * 21} ${41 - run * 9}Q-44 ${tail + hover * 9} -65 ${tail}Z`,
      tint,
      free ? "#ffefcdaf" : undefined,
      1.3 * free,
    );
    c.globalAlpha *= free;
    path(c, "M-19 -22Q-7 -32 5 -31Q-7 -33 -19 -22M-23 6L-25 -3L-22 -13", "#326469");
    c.restore();
  }
  for (const name of ["moon", "flower", "cage"] as const) {
    const value = p.weights[name];
    if (value > 0) eyeHome = lerp(eyeHome, borrowed(c, p, name, value), value);
  }
  c.restore();
  const face = polar(
    eyeTip,
    p.angle + Math.PI / 2,
    curve(headAt, p.size, p.face) - 0.047 * p.size * p.face,
  );
  eyes(c, p, lerp(eyeHome, face, v), v);
}

export function wisp(c: Pen, p: Puzzle, tail: Point[]) {
  const { x, y } = p.wisp;
  c.save();
  c.lineCap = "round";
  let before = p.wisp;
  let length = 0;
  for (let i = tail.length - 1; i >= 0; i--) {
    const q = tail[i];
    length += Math.hypot(before.x - q.x, before.y - q.y);
    if (length > 160) break;
    c.beginPath();
    c.moveTo(before.x, before.y);
    c.lineTo(q.x, q.y);
    c.lineWidth = 0.5 + 3 * (i / tail.length) ** 2;
    c.strokeStyle = "#83ffe986";
    c.stroke();
    before = q;
  }
  const bob = p.pair.aiming || p.preview ? 0 : (1 - p.ink) * Math.sin(p.time * 2.5) * 3;
  c.translate(x, y + bob);
  const sway = Math.sin(p.time * 4);
  glow(c, 0, 0, 56, "#00887ba8");
  glow(c, 0, 0, 32, "#34dee2db");
  c.save();
  c.rotate(clamp((before.x - x) / 230, -0.55, 0.55));
  c.shadowBlur = 8;
  c.shadowColor = "#00fffa";
  path(
    c,
    `M-8 9Q-19 -6 -11 -22C-14 -9 3 -12 -3 -20C-23 -41 ${24 + 6 * sway} -39 -12 -65Q19 -51 1 -35C-11 -20 20 -21 13 3Q10 19 -8 9`,
    "#14d8bd",
    "#074550",
    2,
  );
  path(c, `M-7 7C-14 -6 0 -5 -5 ${-23 + sway * 3}Q13 -6 7 6Q0 15 -7 7`, "#ffffed");
  c.restore();
  for (let i = 0; i < 9; i++) {
    const a = p.time * 0.94 + i * 4.11,
      size = 1.4 + Math.sin(a * 2.7);
    oval(
      c,
      Math.sin(a) * (22 + i),
      Math.cos(a * 1.2) * 23 - 6,
      size,
      size,
      p.held ? "#ffe5a0" : "#c0fff3",
    );
  }
  c.restore();
}

export function sunFlecks(c: Pen, time: number) {
  for (let i = 0; i < 34; i++) {
    const t = (time * (0.05 + (i % 6) * 0.005) + i * 0.38197) % 1;
    const x = ((i * 173) % 1550) + 30 + 32 * Math.sin(5 * t + i),
      y = ((i * 107) % ledge) - 34 * t;
    oval(
      c,
      x,
      y,
      1 + (i % 3) * 0.38,
      1 + (i % 3) * 0.47,
      `rgba(255,251,204,${0.64 * Math.sin(t * Math.PI)})`,
    );
  }
  for (let i = 0; i < 24; i++) {
    const k = Math.sin(time * 1.7 + 0.61 * i);
    if (k > 0.48) flare(c, 120 + Math.sin(i * 80) * 72, 502 + ((i * 41) % 114), k * 3.1);
  }
}
