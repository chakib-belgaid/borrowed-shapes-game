import type { Atlas } from "./assets";
import type { Puzzle } from "./puzzle";
import { W, H, clamp, ease, mix } from "./light";
import { type Pen, blend, brass, flare, glow, ink, ivory, line, oval, path } from "./paint";
import { buds, lantern, rope, keeper } from "./story";

const red = "#c33720",
  enamel = "#13595c",
  gold = "#ffbf4a",
  mint = "#8ffff2";
const nightShift = (offset: number) => clamp((offset - 6850) * 0.055, 0, 180);

// Pan within the prints at a fraction of walking speed. Their color changes
// are tied to the camera, so reversing a jump never restarts a transition.
export function skyline(c: Pen, p: Puzzle, a: Atlas) {
  const x = p.pair.camera;
  const bells = ease((x - 1720) / 940),
    gardens = ease((x - 4450) / 850),
    dusk = ease((x - 6770) / 1300);
  c.save();
  if (bells < 1) {
    c.drawImage(a.harbor, -351 - x * 0.19, -95, 2620, 1036);
    c.fillStyle = blend(
      c,
      0,
      70,
      0,
      820,
      "#fff49900",
      "#fff2bf32",
      "#ffe5b977",
      "#ffe7bccc",
      "#dbeed180",
    );
    c.fillRect(0, 0, W, H);
  }
  if (bells > 0 && gardens < 1) {
    c.globalAlpha = bells;
    c.drawImage(a.belfries, -Math.max(0, x - 1590) * 0.11, 0, 2260, H);
  }
  if (gardens > 0 && dusk < 1) {
    c.globalAlpha = gardens;
    c.drawImage(a.trellises, -Math.max(0, x - 4440) * 0.156, 0, 2260, H);
  }
  if (dusk > 0) {
    c.globalAlpha = dusk;
    c.drawImage(a.homecoming, -nightShift(x), 0, 2260, H);
    c.globalAlpha = dusk * (1 - 0.65 * p.pair.story.progress("beacon", 1.3));
    c.fillStyle = blend(c, 0, 200, 0, H, "#06142e12", "#09122e50", "#04112c6e");
    c.fillRect(0, 0, W, H);
    for (let i = 0; i < 42; i++) {
      const u = (i * 173.7 + W - 0.08 * x) % W,
        v = 13 + ((83 * i) % 335);
      const r = 2 + 2 * Math.cos(i + p.time * 1.6);
      if (r > 0.25) flare(c, u, v, r);
    }
  }
  c.restore();
}

function lamp(c: Pen, x: number, y: number, scale: number, on: number, t: number) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  c.rotate(Math.sin(1.81 * t + x) * 0.05);
  const metal = brass(c, -45, 90);
  oval(c, 0, -59, 9, 13, ink);
  oval(c, 0, -59, 6, 9, gold);
  oval(c, 0, -59, 3.8, 6, ink);
  path(c, "M-36 -30L0 -57L36 -30L30 -23H-30Z", metal, ink, 3.5);
  path(
    c,
    "M-31 -28H31L23 34L0 51L-23 34Z",
    blend(c, 0, -32, 0, 42, "#081828", "#236c70", "#0d222e"),
    ink,
    4,
  );
  path(c, "M-28 30L0 40L28 30L20 46L0 55L-21 45Z", metal, ink, 3);
  for (const s of [-1, 1]) {
    line(c, `M${s * 27} -24L${s * 20} 29M${s * 10} -28L${s * 8} 33`, gold, 2.4);
    path(c, `M${s * 18} -17l5 8 -5 14 -5 -14Z`, red, ink, 1.3);
  }
  line(c, "M-30 -30H30M-21 34L0 41L20 34", ivory, 2);
  path(c, "M-6 55H6L10 76L0 85L-8 76Z", red, ink, 2);
  if (on < 1) {
    glow(c, 0, 0, 44, "#6ffffbbb");
    flare(c, 0, 0, 15 + 4 * Math.sin(t * 3), mint);
  }
  if (on > 0) {
    c.globalAlpha *= on;
    glow(c, 0, 0, 132 + 8 * Math.cos(t * 2), "#ffa522f0");
    path(
      c,
      "M-26 -21H26L19 28L0 36L-19 28Z",
      blend(c, 0, -21, 0, 34, "#ff8b16", "#fff7b6", "#ffb11a"),
      "#c47124",
      2,
    );
    glow(c, 0, 2, 70, "#fff893ee");
    flare(c, 0, 4, 22 + Math.sin(t * 6) * 4, "#ffffff");
  }
  c.restore();
}

function boat(c: Pen, a: Atlas, x: number, y: number, w: number, t: number, lit: number) {
  c.save();
  c.translate(x, y + 3.4 * Math.sin(t * 1.74));
  c.rotate(0.018 * Math.sin(t * 1.35));
  const h = (w * 809) / 1942;
  c.drawImage(a.ferry, -w / 2, -0.84 * h, w, h);
  c.globalAlpha = lit;
  glow(c, w * 0.45, -h * 0.35, 36, "#ffad17ed");
  flare(c, w * 0.45, -h * 0.35, 8);
  c.globalAlpha = 0.89;
  for (let i = 0; i < 16; i++) {
    const u = (i * 37 + t * 29) % w;
    oval(
      c,
      w * 0.46 - u,
      Math.cos(i) * 3 + 3 + ((i * 3) % 14),
      3 + i * 0.7,
      0.9,
      i % 2 ? ivory : "#146370",
    );
  }
  c.restore();
}

export function harborLights(c: Pen, p: Puzzle, a: Atlas) {
  const { story } = p.pair,
    t = p.time;
  const on = story.progress("lantern", 0.32),
    run = story.progress("lantern", 7);
  const { x, y } = lantern;
  boat(c, a, 2070 + run * 940 + Math.sin(t * 0.5) * 22, 730, 444, t, on);
  for (const side of [-1, 1]) {
    const end = x + side * 705;
    line(c, `M${end} 0Q${x + side * 528} 263 ${x} ${y - 105}`, ink, 5);
    line(c, `M${end} 4Q${x + side * 528} 267 ${x} ${y - 101}`, gold, 1.4);
    for (let j = 1; j <= 6; j++) {
      const k = j / 7,
        dx = side * (1056 * k - 351 * k * k);
      const top = (y - 105) * (1 - k) ** 2 + 526 * k * (1 - k);
      const lit = story.progress("lantern", 0.4, j * 0.12);
      line(c, `M${x + dx} ${top}v${35 + (j % 2) * 35}`, ink, 2);
      lamp(c, x + dx, top + 55 + (j % 2) * 35, 0.35 + (j % 2) * 0.08, lit, t);
    }
  }
  line(c, `M${x} ${y - 106}v38`, ink, 4);
  lamp(c, x, y, 1.2, on, t);
  if (!on) {
    c.save();
    c.translate(x, y);
    c.setLineDash([6, 11]);
    c.lineDashOffset = -t * 23;
    c.beginPath();
    c.arc(0, 0, 83 + Math.sin(3 * t) * 4, 0, Math.PI * 2);
    c.strokeStyle = enamel;
    c.lineWidth = 3;
    c.stroke();
    c.restore();
  } else {
    for (let j = 0; j < 21; j++) {
      const u = (j / 21 + t * 0.095) % 1;
      const dx = Math.cos(j * 16.1) * u * 359;
      glow(c, x + dx, y - u * 410, 16, "#ffc54aad");
      flare(c, x + dx, y - u * 410, Math.sin(Math.PI * u) * 6);
    }
  }
}

function medallion(c: Pen, x: number, y: number, r: number) {
  oval(c, x, y, r, r, ink);
  oval(c, x, y, r - 3, r - 3, gold);
  oval(c, x, y, r - 6, r - 6, enamel);
  flare(c, x, y, r * 0.72, ivory);
}

export function bellTower(c: Pen, p: Puzzle, a: Atlas) {
  const { story } = p.pair,
    t = p.time;
  const when = story.age("bell"),
    rise = story.deckRise;
  const { x, y } = rope;
  // The ropes and ferry roof move exactly with the playable deck.
  const level = 469 + (1 - rise) * 460;
  boat(c, a, 5550, level + 147, 414, t, rise);
  for (const dx of [-140, 140]) {
    line(c, `M${5550 + dx} 0V${level}`, ink, 5);
    line(c, `M${5551 + dx} 0V${level}`, "#ffc88b", 1.6);
    medallion(c, 5550 + dx, level - 10, 15);
    if (rise > 0 && rise < 1)
      for (let i = 0; i < 18; i++) {
        const f = (t * 2.7 + i * 0.37) % 1;
        oval(c, 5550 + dx + Math.sin(i) * f * 65, level + 68 + 170 * f * f, 2.5, 6, "#d4fff8");
      }
  }
  c.save();
  c.translate(x, y - 209);
  const swing = when > 0 ? 0.48 * Math.sin(when * 6) * Math.exp(-when * 0.9) : 0.02 * Math.sin(t * 1.4);
  for (const sign of [-1, 1]) {
    line(c, `M${sign * 106} -112V6L0 23`, ink, 7);
    line(c, `M${sign * 106} -112V6L0 23`, gold, 2);
  }
  c.rotate(swing);
  const metal = blend(
    c,
    -97,
    0,
    95,
    0,
    "#301c2c",
    "#955126",
    "#f9bd54",
    "#fff1a7",
    "#d58833",
    "#7f3822",
    "#e99e3b",
  );
  medallion(c, 0, 18, 19);
  path(c, "M-98 123Q-65 95 -63 66Q-60 22 0 16Q60 22 63 66Q65 95 98 123V133H-98Z", metal, ink, 5);
  path(c, "M-69 84Q0 68 69 84L76 99Q0 86 -76 99Z", enamel, ink, 2);
  for (let j = -4; j <= 4; j++) {
    const dx = j * 15;
    flare(c, dx, 84 + dx * dx * 0.00145, 6, gold);
    line(c, `M${dx} 45l-5 12 5 10 5 -10Z`, "#6c361a", 1.4);
  }
  line(c, "M-79 111Q0 96 79 111M-52 45Q0 26 52 45", ink, 3);
  line(c, "M-78 115Q0 100 78 115M-49 48Q0 29 49 48", ivory, 2);
  oval(c, 0, 131, 101, 17, ink);
  oval(c, 0, 131, 96, 13, gold);
  oval(c, 0, 132, 90, 10, "#462634");
  c.rotate(-swing * 0.47);
  line(c, "M0 130V208", ink, 7);
  line(c, "M0 130V208", red, 4);
  oval(c, 0, 154, 16, 15, ink);
  oval(c, 0, 153, 13, 12, brass(c, 141, 25));
  if (!story.seen("bell")) glow(c, 0, 207, 70, "#ffed9df7");
  path(c, "M0 183L19 207L0 232L-19 207Z", red, ink, 3);
  path(c, "M-10 213L0 197L10 213L0 206Z", ivory);
  c.restore();
  if (when > 0 && when < 2.1) {
    for (let i = 0; i < 3; i++) {
      const u = clamp((when - i * 0.22) / 1.44, 0, 1);
      if (u <= 0 || u >= 1) continue;
      c.save();
      c.globalAlpha = 1 - u;
      c.beginPath();
      c.ellipse(x, y - 87, 82 + u * 790, 14 + u * 190, 0, 0, Math.PI * 2);
      c.lineWidth = 6 * (1 - u);
      c.strokeStyle = ivory;
      c.stroke();
      c.restore();
    }
  }
}

// The flower heads are individual rotating petals, attached to flexible stems.
function blossom(c: Pen, x: number, y: number, r: number, open: number, a: number) {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.scale(r / 20, r / 20);
  if (open > 0.01) {
    glow(c, 0, 0, 43, "#fff8a36e");
    for (let i = 0; i < 5; i++) {
      c.rotate((2 * Math.PI) / 5);
      const h = 7 + 13 * open;
      path(
        c,
        `M0 1Q-10 -10 -4 -${h - 1}Q3 -${h + 7} 5 -${h - 3}Q8 -6 0 1`,
        i % 2 ? "#fafff3" : "#fdf2d5",
        enamel,
        1.3,
      );
      line(c, `M0 -4L-1 -${h - 4}`, "#8cbdb5", 1);
    }
    oval(c, 0, 0, 4, 4, gold);
  } else {
    path(c, "M0 -14Q15 1 0 10Q-16 0 0 -14", "#7ec9b3", ink, 2.4);
    line(c, "M0 -7L0 8", ivory, 1.4);
  }
  c.restore();
}

export function terraces(c: Pen, p: Puzzle) {
  const { story, view } = p.pair,
    t = p.time;
  for (let i = 0; i < 3; i++) {
    const x = buds[i],
      sway = Math.sin(t * 1.6 + i);
    if (x > view.right + 700 || x < view.left - 165) continue;
    const bloomed = story.petals > i,
      open = bloomed ? 1 : 0;
    for (let j = 0; j < 4; j++) {
      const left = x - 162 + 64 * j;
      const length = 116 + ((i * 87 + j * 43) % 137);
      const tip = left + 41 + sway * 10;
      line(c, `M${left} -21Q${left - 26} ${length * 0.62} ${tip} ${length}`, enamel, j === 1 ? 4 : 2.8);
      for (let k = 0; k < 8; k++) {
        const f = 0.2 + k * 0.1;
        const u = (1 - f) ** 2 * left + 2 * f * (1 - f) * (left - 26) + tip * f * f;
        const v = length * (1.24 * f - 0.24 * f * f);
        const dir = k % 2 ? -1 : 1;
        oval(c, u + dir * 11, v, 18, 6, k % 3 ? enamel : "#386b59", dir * 0.74 + 0.15 * sway);
        line(c, `M${u} ${v - 6}l${dir * 20} 12`, "#b8d898", 1.3);
        if (k % 3 === 0) blossom(c, u - dir * 4, v, 11, open, k + t * 0.24);
      }
      blossom(c, tip, length, 17 + 4 * (j % 3), open, i + t * 0.55);
    }
    const y = 412 + 21 * Math.sin(t * 1.25 + i);
    if (!bloomed) {
      glow(c, x, y, 69, "#fffad1de");
      blossom(c, x, y, 27, 0, sway * 0.4);
      flare(c, x, y, 10);
    } else {
      for (let j = 0; j < 12; j++) {
        const f = (t * 0.19 + j * 0.618) % 1;
        const px = x - 40 + f * 304;
        const py = y + Math.sin(j * 78 + t * 3) * 38 + Math.sin(f * 6 + j) * 155;
        blossom(c, px, py, (5 + 4 * Math.sin(j + 3)) * Math.sin(f * Math.PI), 1, t + j);
      }
    }
  }
  // Flowering swags suspended below the two planted arches.
  for (const x of [5856, 7252, 7870]) {
    const length = x === 7870 ? 738 : 467;
    if (x > view.right + 45 || x + length < view.left - 45) continue;
    const y = x === 7870 ? 664 : 572;
    const bloom = story.progress("bloom", 1.6);
    line(c, `M${x} ${y}q${length * 0.5} 452 ${length} 0`, enamel, 8);
    for (let j = 0; j < 24; j++) {
      const u = j / 23,
        dx = x + u * length,
        dy = y + 904 * u * (1 - u);
      oval(c, dx + 6, dy + 11, 21, 8, "#144033", j * 1.54);
      blossom(c, dx, dy, (10 + 5 * Math.sin(j * 2.7)) * (0.62 + 0.6 * bloom), bloom, t * 0.5 + j);
    }
  }
}

const windows = [
  [135, 414],
  [167, 436],
  [212, 353],
  [259, 342],
  [274, 383],
  [321, 363],
  [355, 397],
  [406, 443],
  [486, 468],
  [518, 491],
  [310, 404],
  [249, 428],
  [181, 470],
  [378, 463],
  [275, 461],
  [130, 512],
  [199, 499],
  [341, 511],
  [384, 532],
  [492, 539],
  [230, 529],
  [165, 546],
  [207, 559],
  [300, 528],
  [445, 499],
  [506, 505],
  [569, 521],
  [601, 537],
  [321, 373],
  [219, 413],
];

// Small independent silhouettes follow their swallows back into the hillside.
// Their destinations share the background print's parallax, even mid-flight.
export function lightsReturning(c: Pen, p: Puzzle) {
  const { story, camera } = p.pair;
  if (!story.seen("beacon")) return;
  c.save();
  c.translate(camera - nightShift(camera), 0);
  for (const [i, [px, py]] of windows.entries()) {
    const x = (px * 2260) / 1942,
      y = (py * H) / 809;
    const delay = (i % 8) * 0.41 + 0.36 * Math.sin(2 * i);
    const u = story.progress("home", 2.4 + (i % 5) * 0.24, delay);
    const lamp = story.progress("beacon", 1.7, 0.06 * i) * 0.4 + 0.6 * u;
    c.globalAlpha = lamp;
    glow(c, x, y, 23 + Math.sin(p.time * 2 + i) * 6, "#ff9220ee");
    oval(c, x, y, 2.7, 4.6, "#fff9b6");
    if (i % 3 === 0) flare(c, x, y, 8);
    if (u <= 0 || u >= 1) continue;
    const pxNow = mix(910 + (i % 7) * 142, x, u);
    const pyNow = mix(248 + Math.sin(i * 12) * 146, y, u) - Math.sin(Math.PI * u) * (115 + (i % 6) * 16);
    c.globalAlpha = Math.min(1, Math.sin(Math.PI * u) * 3);
    c.save();
    c.translate(pxNow, pyNow);
    const arc = Math.sin(p.time * 9 + i) * 16;
    path(
      c,
      `M-38 ${arc}q9 -5 19 ${-arc}Q-7 ${arc - 6} 1 ${arc}Q-7 ${arc + 1} -18 4L-9 10L-21 5Q-29 ${arc * 0.62} -38 ${arc}`,
      ink,
    );
    c.rotate(-u * 0.76);
    const size = 0.6 + (i % 4) * 0.19;
    c.scale(size, size);
    glow(c, 0, 0, 33, "#ffeb81bf");
    path(c, `M3 -10 Q18 -14 48 ${arc * 0.66} Q19 -3 13 9C-9 26 -18 -7 3 -10`, ink);
    for (const eye of [-3, 3]) oval(c, eye, -2, 1.65, 3, ivory);
    c.restore();
  }
  c.restore();
}

export function meetKeeper(c: Pen, p: Puzzle, a: Atlas) {
  const { story } = p.pair;
  const { x, y } = keeper;
  if (p.pair.view.right < x - 185) return;
  const together = story.progress("home", 1.6);
  const fire = story.progress("beacon", 0.95);
  const t = p.time;
  c.save();
  c.translate(x, y);
  glow(c, -10, -89, 151, "#ffd687b0");
  if (together > 0) {
    c.save();
    c.globalAlpha = together;
    c.scale(together, 1);
    path(
      c,
      "M20 2Q-8 -8 -55 -9L-84 -18Q-120 -6 -133 -18Q-168 -30 -200 -18Q-222 0 -188 1Q-159 1 -136 -3L-108 5L-67 3L-46 1L-14 4Z",
      ink,
    );
    for (const dx of [-180, -169]) oval(c, dx, -12, 2.5, 4.4, ivory);
    c.restore();
  }
  c.drawImage(a.keeper, -63, -214, 145, 218);
  c.globalAlpha = fire;
  glow(c, -45, -68, 88 + Math.sin(t * 4) * 6, "#ffc33fee");
  flare(c, -45, -68, 14 + 4 * Math.sin(2 * t));
  for (let i = 0; i < 19; i++) {
    const u = (t * 0.24 + i * 0.389) % 1;
    flare(c, -45 + Math.sin(t + i * 7) * 45 * u, -68 - 130 * u, Math.sin(Math.PI * u) * 4, "#ffeaa0");
  }
  c.restore();
}
