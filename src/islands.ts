import type { Atlas } from "./assets";
import {
  type District,
  branches,
  center,
  car,
  hatch,
  diverGrate,
  leapTargets,
  lift,
  seals,
  secret,
  shrine,
} from "./archipelago";
import { type Point, H, W, distance, clamp, ease } from "./light";
import { type Pen, blend, brass, ink, glow, flare, line, path, oval, ivory } from "./paint";
import type { Puzzle } from "./puzzle";
import { lantern } from "./story";

const red = "#c83b22",
  jade = "#155555",
  mint = "#81ffef",
  gold = "#ffca64";

function roundel(c: Pen, x: number, y: number, r: number, fill: string) {
  oval(c, x, y, r + 3, r + 3, ink);
  oval(c, x, y, r, r, brass(c, y - r, 2 * r));
  oval(c, x, y, r - 4, r - 4, fill);
}
function pennant(c: Pen, x: number, y: number, t: number, scale: number) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  c.rotate(0.12 * Math.sin(t * 1.1 + x) - 0.25);
  for (const s of [-1, 1]) {
    const curl = Math.cos(t * 2.7 + x + s) * 22;
    path(
      c,
      `M0 39q${s * 33} 22 ${curl} 54t${s * 19} 67q${-s * 40} -22 ${-s * 26} -60T-2 41`,
      s > 0 ? red : ivory,
      ink,
      1.3,
    );
  }
  path(c, "M0 -58L45 -8L0 56L-45 -8Z", red, ink, 3.8);
  path(c, "M0 -51L39 -8L0 48L-39 -8Z", jade, ivory, 2);
  path(c, "M0 -51L0 -8L39 -8ZM-39 -8L0 -8L0 48Z", red);
  flare(c, 0, -6, 25);
  line(c, "M0 -58V56M-44 -8H45", gold, 1.7);
  c.restore();
}
function fish(c: Pen, x: number, y: number, t: number, scale: number) {
  c.save();
  c.translate(x, y);
  c.scale(scale, Math.abs(scale));
  const tail = 18 * Math.cos(4 * t + x * 0.02);
  path(
    c,
    `M30 0Q12 -23 -28 -5L-52 ${tail - 13}L-49 ${tail + 12}L-28 3Q9 21 30 0Z`,
    "#186471",
    "#082836",
    2,
  );
  path(c, "M18 -6Q5 -15 -19 -4Q-4 -5 5 4Z", gold);
  oval(c, 16, -2, 2, 2, ivory);
  c.restore();
}
export function backdrop(c: Pen, p: Puzzle, a: Atlas, region: District) {
  const pair = p.pair,
    x = pair.camera,
    y = pair.cameraY,
    t = p.time;
  const high = region === "roofs";
  c.save();
  // The cutaway starts below the quay's lip. Its ceiling is fixed in
  // world space and the distant vaults drift more slowly than the stairs.
  const ceiling = hatch.y + 14;
  c.translate(x, high ? y : ceiling);
  const fraction = clamp((x - (high ? 0 : 920)) / (high ? 1870 : 2600), 0, 1);
  const level = clamp(high ? (y + 1140) / 1140 : y / 850, 0, 1);
  if (!high) {
    c.beginPath();
    c.rect(0, 0, W, H + 165);
    c.clip();
  }
  c.drawImage(a[region], -fraction * 645, -level * 105, 2380, H + (high ? 105 : 188));
  c.fillStyle = blend(
    c,
    0,
    0,
    0,
    H,
    high ? "#fbeac900" : "#00223b44",
    high ? "#fff1c767" : "#bdffda33",
    high ? "#ffd29111" : "#03345067",
  );
  c.fillRect(0, 0, W, H);
  if (high) {
    for (let i = 0; i < 5; i++) {
      const u = (i * 445 + 192 - x * 0.13 + 3700) % 1920;
      const v = 112 + ((i * 83) % 185) + Math.sin(i + t) * 24 - y * 0.06;
      line(c, `M${u} ${v}q-91 163 -400 176`, "#313d4077", 1.3);
      pennant(c, u, v, t, 0.29 + i * 0.05);
    }
    for (let j = 0; j < 12; j++) {
      const u = ((t * 59 + j * 473 - x * 0.24 + 8000) % 2130) - 455;
      const v = (j * 133 + 440) % H;
      line(c, `M${u} ${v}q75 -11 167 2t185 0`, "#fff9e299", 1.5);
    }
  } else {
    c.fillStyle = blend(c, 0, 0, 0, 208, "#081d2b", "#073044ba", "#0596ab00");
    c.fillRect(0, 0, W, 208);
    // Moving surface above the vaults, with reflections of the lamps.
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      for (let j = -10; j <= W + 12; j += 11) {
        c.lineTo(j, 7 + i * 9 + 5 * Math.sin(j / 44 + t * 1.8 + i * 3) + 2 * Math.cos(j / 18 - t * 3));
      }
      c.strokeStyle = ["#fdfac7", "#3d9d97", "#236077"][i];
      c.lineWidth = 3.8;
      c.stroke();
    }
    for (let i = 0; i < 15; i++) {
      const left = ((i * 279 - x * 0.3 + 4210) % 2080) - 160;
      const bottom = 25 + 30 * (i % 4);
      path(c, `M${left} 0 q18 ${bottom} 0 ${bottom + 42}q-11 -26 -21 -${bottom + 42}`, "#12353fbb");
    }
    for (let i = 0; i < 30; i++) {
      const u = ((i * 631 + t * 9 - x * 0.15 + 7000) % 1940) - 110;
      const v = H - ((983 * i + t * (22 + (i % 7)) + 2000 + y * 0.17) % 1040);
      glow(c, u, v, 13 + (i % 8), "#ffdd5594");
      oval(c, u, v, 1.4, 2.1, ivory);
    }
    for (let i = 0; i < 10; i++) {
      const u = ((t * 52 + i * 161 + x * 0.07) % 1932) - 140;
      const v = H - 124 + 52 * Math.cos(0.57 * t + i * 2.21);
      fish(c, u, v, t, 0.41 + (i % 4) * 0.12);
    }
  }
  c.restore();
}

// The moving canopy, carved eaves and small suspended lanterns share each
// platform's exact top edge. The upper course stays open beneath its ledges.
function eaves(c: Pen, x: number, y: number, w: number, high: boolean, t: number) {
  c.save();
  c.translate(x, y);
  const n = Math.round(w / 27);
  const accent = high ? red : jade;
  for (const sign of [-1, 1]) {
    c.save();
    c.translate(sign < 0 ? 22 : w - 22, 0);
    c.scale(sign, 1);
    line(c, "M0 50v74", ink, 3);
    oval(c, 0, 125, 6, 9, ink);
    path(c, "M0 124L11 143L0 171L-11 143Z", accent, ink, 2.8);
    flare(c, 0, 144, 8, gold);
    line(c, "M12 -5q13 32 -39 97l-51 -50", ink, 5);
    path(c, "M15 25Q20 65 -47 102L-48 61L-65 41Z", jade, ink, 3);
    line(c, "M9 33Q4 64 -39 87", gold, 3);
    c.restore();
  }
  path(c, `M0 1H${w}L${w - 26} 55L${w - 31} 62H31L23 52Z`, ink, ink, 5);
  path(
    c,
    `M4 3H${w - 4}L${w - 21} 35H20Z`,
    blend(c, 0, 0, 0, 38, high ? "#ffcd76" : "#abf9df", accent, ink),
  );
  for (let i = 0; i < n; i++) {
    const u = ((i + 0.5) * w) / n;
    if (high) {
      path(
        c,
        `M${u - 9} 0l-3 23q12 13 24 0l-4 -23Z`,
        blend(c, u - 9, 0, u + 10, 0, "#651b1e", red, "#ffb35a", "#972a24"),
        ink,
        1.9,
      );
      line(c, `M${u - 9} 22q10 10 18 2`, ivory, 1.6);
    } else {
      path(c, `M${u} 1l14 15 -14 15 -14 -15Z`, jade, ink, 1.8);
      flare(c, u, 16, 10, i % 2 ? mint : gold);
    }
    if (i > 0 && i < n - 1) {
      path(c, `M${u} 37l10 8 -10 8 -10 -8Z`, i % 3 ? jade : accent);
      oval(c, u, 45, 2, 2, gold);
    }
  }
  line(c, `M24 33H${w - 24}M31 57H${w - 31}`, gold, 1.7);
  line(c, `M0 0H${w}`, ink, 7);
  line(c, `M2 0H${w - 2}`, ivory, 2.3);
  for (let k = 0; k < 4; k++) {
    const left = 34 + (k < 2 ? k * 18 : w - 121 + k * 13);
    const length = 69 + 23 * (k % 3);
    const sway = Math.cos(t * 1.2 + x + k) * 10;
    line(c, `M${left} 42 q-9 37 ${sway} ${length}`, ink, 2.3);
    for (let i = 0; i < 7; i++) {
      const f = i / 7;
      const a = i % 2 ? -1 : 1;
      oval(
        c,
        left - 14 * f * (1 - f) + f * f * sway + a * 6,
        49 + f * length,
        10,
        4,
        i % 2 ? jade : "#264530",
        a * 0.86,
      );
    }
  }
  c.restore();
}
function flywheel(c: Pen, x: number, y: number, angle: number, r: number) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  roundel(c, 0, 0, r, jade);
  for (let i = 0; i < 8; i++) {
    c.rotate(Math.PI / 4);
    path(c, `M-4 -5L-2 -${r - 3}h5L4 -5`, gold, ink, 1.3);
    oval(c, 0, 5 - r, 2.4, 2.4, ivory);
  }
  roundel(c, 0, 0, r * 0.36, ink);
  c.restore();
}

// Show the same wheel, chain and moving cage from above and below the waterline.
function well(c: Pen, p: Puzzle) {
  const { pair, time } = p;
  const { from, to, y } = hatch;
  const mid = (from + to) / 2;
  const deck = pair.terrain.rows.cistern[car];
  const hoisted = deck.base.y - deck.y;
  const live = pair.story.seen("well");
  c.save();
  c.translate(mid, y);
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    line(c, "M141 6v665M154 8v670", "#0c2936bb", 5);
    line(c, "M142 10v660", "#edc969aa", 1.5);
    const stop = deck.y - y;
    for (let d = 20 - (hoisted % 18); d < stop; d += 18) {
      oval(c, 146, d, 5, 11, ink);
      oval(c, 146, d, 3, 8, gold);
      oval(c, 146, d, 1, 6, jade);
    }
    flywheel(c, 146, 34, -hoisted / 28, 28);
    if (live) {
      const offset = stop + 5;
      line(c, `M122 ${offset}v-65l22 -18v78`, ink, 5);
      line(c, `M122 ${offset}v-65l22 -18v78`, gold, 2);
      glow(c, 143, offset - 80, 38, "#ff9b23c7");
      flare(c, 143, offset - 80, 14);
    }
    c.restore();
  }
  path(c, "M-151 0H151L119 34H-119Z", ink, ink, 4);
  for (let k = -6; k <= 6; k++) {
    const u = k * 20;
    path(c, `M${u - 9} 0h18l-3 19h-12Z`, brass(c, 0, 24), ink, 2);
  }
  line(c, "M-144 0H144", ivory, 3);
  roundel(c, 0, 29, 30, jade);
  glow(c, 0, 29, 42 + 6 * Math.cos(4 * time), "#05dadbce");
  c.translate(0, 29 + 3 * Math.sin(time * 4));
  path(c, "M-16 -6L0 8L16 -6L16 2L0 16L-16 2Z", mint);
  c.restore();
}

function windmill(c: Pen, x: number, y: number, t: number, scale: number) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  c.globalAlpha *= 0.83;
  path(c, "M-21 -12H24L63 291H-58Z", blend(c, -58, 30, 61, 30, "#204750", "#b86f48", "#ffebae"), ink, 4);
  path(c, "M-36 14L-19 -37L-2 -57L21 -42L41 14Z", red, ink, 4);
  for (let i = 0; i < 3; i++) {
    path(c, `M-11 ${75 + i * 69}v-21q10 -15 20 0v21Z`, ink, gold, 2);
  }
  c.rotate(t * 0.48 + 0.18 * Math.sin(t * 0.6));
  for (let i = 0; i < 6; i++) {
    c.rotate(Math.PI / 3);
    line(c, "M0 0L0 -174", ink, 6);
    path(c, "M1 -170Q23 -156 45 -123L3 -39Z", ivory, ink, 3);
    path(c, "M2 -150L27 -141L42 -125L2 -132Z", red);
    line(c, "M2 -119l30 8M2 -96l20 7M2 -68l10 3", jade, 1.5);
  }
  roundel(c, 0, 0, 21, red);
  c.restore();
}
function blessing(c: Pen, at: Point, sky: boolean, t: number, learned: boolean) {
  c.save();
  c.translate(at.x, at.y);
  for (const dir of [-1, 1]) {
    line(c, `M${dir * 48} 0v-107`, ink, 7);
    line(c, `M${dir * 48} 0v-110`, gold, 2);
    glow(c, dir * 48, -115, 36, "#ffbe42b8");
    flare(c, dir * 48, -115, 15);
  }
  const bob = 7 * Math.sin(t * 2.55);
  c.translate(0, -158 + bob);
  glow(c, 0, 0, 116 + 10 * bob, sky ? "#ffbb36db" : "#00fff2ee");
  c.rotate(Math.PI / 4);
  c.fillStyle = ink;
  c.fillRect(-41, -41, 82, 82);
  c.strokeStyle = gold;
  c.lineWidth = 2.8;
  c.strokeRect(-36, -36, 72, 72);
  c.rotate(-Math.PI / 4);
  if (sky) path(c, "M-27 8L-11 -7L0 -29L11 -7L27 8L7 3L0 28L-7 3Z", mint);
  else path(c, "M-31 -14H1V-27L30 0L1 27V14H-23L-6 2H-33L-15 -4Z", "#ffa649");
  if (learned) flare(c, 0, 0, 15);
  c.restore();
}
function glass(c: Pen, x: number, y: number, top: number, bottom: number, t: number, ready: boolean) {
  const w = 30;
  c.save();
  c.translate(x, 0);
  const frost = blend(c, -w, 0, w, 0, "#172c45", "#f8b5a3", "#a63841", "#601e41", "#f09164", "#172c45");
  const crown = top - 34;
  path(c, `M0 ${crown}L${w} ${top}V${bottom}L0 ${bottom + 35}L-30 ${bottom}V${top}Z`, frost, ink, 4.7);
  for (let i = top; i < bottom - 44; i += 49) {
    line(c, `M-22 ${i}l21 24 -14 14 13 14M22 ${i + 5}l-24 19 24 16`, "#ffe7bb", 2.4);
  }
  for (const height of [top + 11, bottom - 14]) {
    path(c, `M-38 ${height}h76v14h-76Z`, brass(c, height, 14), ink, 3.8);
  }
  c.translate(0, y);
  const tone = ready ? mint : gold;
  glow(c, 0, 0, 89 + 9 * Math.sin(t * 4), ready ? "#77ffebcd" : "#ff973490");
  path(c, "M0 -86L52 0L0 86L-52 0Z", ink, ink, 6);
  path(c, "M0 -77L45 0L0 77L-45 0Z", ready ? jade : "#9f2536", tone, 3);
  for (const dir of [-1, 1]) {
    c.save();
    c.scale(dir, dir);
    line(c, "M0 -71L-8 -44L6 -28L2 -18M-9 -44L-25 -37", tone, 2);
    c.restore();
  }
  path(c, "M-26 -13H1V-27L29 0L1 27V13H-21L-7 0Z", ivory);
  c.restore();
}
export function sideView(c: Pen, p: Puzzle, a: Atlas, region: District) {
  const pair = p.pair,
    b = branches[region],
    sky = region === "roofs",
    t = p.time;
  if (sky) {
    windmill(c, 1595, 194, t, 0.82);
    windmill(c, 2280, -301, t, 1.1);
  } else {
    well(c, p);
    if (pair.story.seen("diver")) {
      const { x, y } = center(diverGrate);
      c.save();
      c.translate(x, y);
      for (let j = -3; j <= 3; j++) path(c, `M${j * 20 - 10} 0h19v11h-19Z`, brass(c, 0, 15), ink, 2);
      roundel(c, 0, 16, 19, jade);
      path(c, "M-9 12L0 19L9 12V18L0 25L-9 18Z", mint);
      for (let j = 0; j < 7; j++) {
        const d = (t * 0.36 + j * 0.29) % 1;
        const u = Math.sin(j * 5 + d * 8) * 26;
        glow(c, u, 205 - d * 162, 13, "#5ef6ffd4");
        oval(c, u, 205 - d * 162, 2, 2, ivory);
      }
      c.restore();
    }
  }
  const { left, right, top } = pair.view;
  for (const s of pair.terrain.rows[region]) {
    if (!pair.terrain.unlocked(s)) continue;
    const i = s.index;
    const swing = s.base.motion?.kind === "swing";
    if (s.to < left - 80 || s.from > right + 80 || s.y < top - 235 || s.y > pair.cameraY + H + 100)
      continue;
    const at = center(s);
    const w = s.to - s.from;
    if ((!sky && (i === lift || i === 5)) || (sky && i === lift)) {
      c.drawImage(a.pier, 0, 112, 1254, 1142, s.from, s.y + 16, w, w * 0.93);
    }
    if (swing || (sky && (i === 4 || i === 5 || i === secret))) {
      for (const sign of [-1, 1]) {
        const u = at.x + sign * (w / 2 - 19);
        const anchor = swing ? center(s.base).x + sign * (w / 2 - 19) : u;
        const top = sky ? (swing ? 264 : -1350) : hatch.y;
        line(c, `M${anchor} ${top}L${u} ${s.y}`, ink, 4.2);
        line(c, `M${anchor + 1} ${top}L${u + 1} ${s.y}`, gold, 1.4);
        if (swing) flywheel(c, anchor, top, (u - anchor) / 19, 17);
      }
    }
    if (i === shrine) blessing(c, at, sky, t, pair.story.seen(b.gift));
    if (i === lift && !sky) {
      flywheel(c, s.from + 30, s.y - 43, t * 0.65, 37);
      line(c, `M${s.from + 30} ${s.y - 10}H${hatch.to}`, ink, 4);
    }
    if (i === secret) {
      const offset = 9 * Math.sin(2 * t);
      if (!pair.story.seen(b.secret)) {
        glow(c, at.x, at.y - 73, 93, "#fff68deb");
        c.save();
        c.translate(at.x, at.y - 75 + offset);
        path(c, "M-33 10Q-25 -41 37 -41C-2 -25 55 25 0 29Q-33 26 -33 10Z", ink, ivory, 2);
        for (const eye of [-13, -3]) oval(c, eye, -2, 3, 5, ivory);
        c.restore();
      } else flare(c, at.x, s.y - 58 + offset, 26);
    }
    c.save();
    c.translate(0, s.y);
    // Keep a clear opening where the stepped paths fold back on themselves.
    c.scale(1, (sky && i >= 3) || (!sky && i >= 5) ? 1 : 0.54);
    eaves(c, s.from, 0, w, sky, t);
    c.restore();
  }
  c.save();
  c.globalAlpha *= ease((sky ? -pair.cameraY : pair.cameraY - 140) / 300);
  // Foreground motion in a different plane from the distant city.
  if (sky) {
    for (let i = 0; i < 11; i++) {
      const u = pair.camera + ((i * 361 + t * 144 + 5700 - pair.camera * 0.22) % 1810) - 72;
      const v = pair.cameraY + ((i * 219 + t * 33 + 5100) % 978);
      oval(c, u, v, 10, 3.6, i % 2 ? red : ivory, Math.sin(t * 4 + i));
    }
  } else {
    for (let i = 0; i < 17; i++) {
      const u = pair.camera + ((i * 507 + pair.camera * 0.31) % 1792) - 65;
      const v = pair.cameraY + 789 + 85 * Math.sin(i + 0.7 * t);
      glow(c, u, v, 25, "#7effecc9");
      oval(c, u, v, 2, 2.4, ivory);
    }
  }
  c.restore();
}

export function waypoints(c: Pen, p: Puzzle) {
  const pair = p.pair,
    t = p.time;
  if (!pair.story.seen("lantern")) return;
  for (const pane of seals) {
    if (pane.x < pair.view.left - 90 || pane.x > pair.view.right + 90) continue;
    const bay = pane.page === "breach";
    if (pane.page === "breach" ? pair.story.seen("breach") : pair.broken.has(pane.page)) continue;
    glass(
      c,
      pane.x,
      pane.y,
      pane.top,
      pane.bottom,
      t,
      pair.story.seen("dash") && (!bay || pair.story.seen("leap")),
    );
  }
  if (!pair.canLeap || pair.finished) return;
  let focused = false;
  for (const target of leapTargets(pair.region, pair.platform)) {
    if (pair.region === "coast" && (pair.story.seen("breach") || !pair.story.seen("dash"))) continue;
    const active = distance(p.wisp, target) < 91;
    focused ||= active;
    const { x, y } = target;
    c.save();
    c.translate(x, y);
    if (target !== lantern) {
      glow(c, 0, 0, 55, "#a4fff9ef");
      roundel(c, 0, 0, 18, jade);
      flare(c, 0, 0, 14);
    }
    c.rotate(t * 0.43);
    c.setLineDash([12, 10]);
    c.beginPath();
    c.arc(0, 0, (target === lantern ? 83 : 36) + Math.sin(t * 3) * 4, 0, Math.PI * 2);
    c.strokeStyle = ink;
    c.lineWidth = 5;
    c.stroke();
    c.strokeStyle = active ? ivory : mint;
    c.lineWidth = 2.5;
    c.stroke();
    c.restore();
  }
  if ((!focused && !pair.aiming) || pair.effect || pair.optic || p.preview) return;
  const target = pair.leapTarget;
  const d = distance(target, p.root);
  if (d < 105) return;
  // Match the arc in Pair.rush. Space the flecks along the path rather than in time.
  const nodes = Math.ceil(d / 39);
  for (let j = 1; j < nodes; j++) {
    const f = (j + ((t * 2) % 1)) / nodes;
    const u = 1 - Math.sqrt(1 - f);
    const x = p.root.x + (target.x - p.root.x) * f;
    const y = p.root.y + (target.y - p.root.y) * f - Math.sin(Math.PI * u) * 57;
    const size = Math.sin(f * Math.PI) * (focused ? 4.3 : 3.1);
    oval(c, x, y, size + 1, size + 1, "#11334bcc");
    oval(c, x, y, size, size, focused ? ivory : mint);
  }
  if (!focused && distance(target, p.wisp) > 24) {
    glow(c, target.x, target.y, 23, "#108580a6");
    flare(c, target.x, target.y, 10, mint);
  }
}
