import { type Pen, flare, glow, line, path, oval, ink, ivory, blend } from "./paint";
import { W, H, clamp, coastLights, props } from "./light";
import type { Puzzle } from "./puzzle";
import { wind, gate, plate, door } from "./archipelago";
import { saltWind } from "./terraces";
import { pendant, jasmine } from "./forms";
import type { Atlas } from "./assets";
import { beacon, lampPosition } from "./story";
import { skyline, harborLights, bellTower, terraces, lightsReturning } from "./districts";
const teal = "#0c4a4b",
  red = "#d73619",
  night = "#0d1d26",
  paper = "#ffedc5";

function seagull(c: Pen, x: number, y: number, t: number, scale: number) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  const h = 12 * Math.sin(t);
  path(
    c,
    `M-23 ${h}Q-11 ${h - 5} 0 -1Q10 ${h - 6} 23 ${h - 2} Q10 ${h - 1} 0 4 Q-9 ${h} -23 ${h}`,
    night,
  );
  c.restore();
}

// The horizon, cables, masonry and near leaves scroll at different depths.
export function panorama(c: Pen, p: Puzzle, a: Atlas) {
  const offset = p.pair.camera,
    t = p.time;
  c.save();
  c.translate(offset, 0);
  skyline(c, p, a);
  for (let i = 0; i < 20; i++) {
    const u = (t * 50 + i * 29 - offset * 0.42 + 12000) % 2100;
    seagull(
      c,
      u - 230,
      187 + 52 * Math.sin(i * 3.47 + t * 0.46) + i * 4.2,
      t * 6 + i,
      0.26 + 0.18 * (i % 3),
    );
  }
  for (let j = 0; j < 52; j++) {
    const x = (j * 899 - offset * 0.22 + 9000) % 1750,
      y = 770 + ((j * 49) % 174);
    const v = Math.sin(1.7 * t + j * 4);
    oval(c, x, y, 9 + 7 * v, 0.9, ivory);
    if (v > 0.85) flare(c, x, y, 9 * v);
  }
  if (offset > 2920 || offset < 160) {
    c.restore();
    return;
  }
  // Mooring lines and banners behind the platforms.
  c.globalAlpha = clamp(Math.min((offset - 160) / 350, (2920 - offset) / 520), 0, 1);
  c.translate(-offset * 0.61, 0);
  for (const [i, x] of [1150, 1980, 2760, 4100, 4740].entries()) {
    const y = 520 + Math.sin(i * 7.7) * 130;
    if (x - offset * 0.61 > W + 42 || x - offset * 0.61 < -840) continue;
    path(c, `M${x - 12} 965L${x - 4} ${y}l3 -13 6 13L${x + 12} 965`, "#244c52b8");
    oval(c, x, y, 7, 7, teal);
    line(c, `M${x} ${y + 24}q410 281 832 0`, "#1b4753be", 2.5);
    for (let j = 0; j < 13; j++) {
      const u = (j + 1) / 14;
      const dx = x + 832 * u,
        dy = y + 24 + 562 * u * (1 - u);
      path(
        c,
        `M${dx - 11} ${dy - 4}l21 6 -${10 + 8 * Math.sin(t * 2 + j)} 36Z`,
        j % 3 === 0 ? "#bc4438cf" : j % 3 === 1 ? "#266263bb" : "#ffffde",
      );
    }
  }
  c.restore();
}

function flag(c: Pen, x: number, y: number, t: number, side = 1) {
  c.save();
  c.translate(x, y);
  c.scale(side, 1);
  line(c, "M0 0L-3 -126", night, 5);
  line(c, "M-1 -8L-4 -126", paper, 1);
  oval(c, -3, -129, 4, 7, red);
  const f = 7 * Math.sin(t * 3 + x);
  path(c, `M-3 -119Q36 ${-130 + f} 91 ${-114 - f}L69 -100L85 ${-85 + f}Q46 -99 -3 -79Z`, red, night, 1.9);
  path(c, "M12 -103H32L28 -112L48 -101L28 -91L32 -99H12Z", paper);
  c.restore();
}
function wood(c: Pen, x: number, y: number, w: number, t: number) {
  c.save();
  c.translate(x, y);
  for (let side = 0; side < 2; side++) {
    const a = side ? w - 15 : 11;
    line(c, `M${a} 4q${side ? -16 : 16} 68 0 145`, night, 4);
    path(c, `M${a - 4} 125l-8 9 12 38 12 -38 -11 -9Z`, red, night, 3);
  }
  path(c, `M0 0H${w}L${w - 9} 30L${w - 42} 47L34 47L8 30Z`, night, ink, 3);
  line(c, `M3 5H${w - 4}M39 39H${w - 41}`, paper, 5);
  for (let i = 20; i < w - 19; i += 28) path(c, `M${i} 13l8 9 -8 8 -8 -8Z`, "#79aa9c");
  for (let j = 0; j < 5; j++) {
    const x = (w * (j + 1)) / 6;
    line(c, `M${x} 49q-8 20 ${7 * Math.sin(t + j)} ${48 + (j % 3) * 14}`, teal, 2.2);
    for (let n = 0; n < 6; n++)
      oval(c, x - 4 + Math.sin(n + j + t) * 4, 49 + n * 9, 8, 3, teal, n % 2 ? 0.59 : -0.68);
  }
  c.restore();
}
function arch(c: Pen, a: Atlas, x: number, y: number, width: number, flip: boolean) {
  c.save();
  c.translate(flip ? x + width : x, y);
  if (flip) c.scale(-1, 1);
  const height = Math.max(width * 0.912, H - y + 2);
  // The cutout's first 112 rows are transparent above the stone cap.
  c.drawImage(a.pier, 0, 112, 1254, 1142, 0, 0, width, height);
  line(c, `M2 0H${width - 2}`, night, 3.8);
  c.restore();
}

function windStream(c: Pen, t: number, active: boolean) {
  c.save();
  c.translate(wind.left, wind.y);
  const w = wind.right - wind.left;
  for (let j = 0; j < 7; j++) {
    const y = 75 - j * 19 + Math.sin(t * 2.7 + j) * 14;
    const d = `M20 ${y + 35} C215 ${y - 209} 493 ${y + 117} 702 ${y - 11}S917 ${y - 32} 975 ${y + 20}`;
    c.setLineDash([35 + j * 9, 52, 124, 112]);
    c.lineDashOffset = -t * (178 + 5 * j);
    line(c, d, active ? "#0a8174aa" : "#145b6780", active ? 6 : 3.4);
    line(c, d, "#fff9cf", active ? 3 : 1.6);
  }
  c.setLineDash([]);
  for (let j = 0; j < 32; j++) {
    const u = (t * 0.26 + j * 0.38197) % 1;
    const y = Math.sin(u * 9 + j * 31) * 83 - 25 * Math.sin(u * 8.6);
    c.save();
    c.translate(w * u, y);
    c.rotate(Math.sin(u * 9 + j) * 1.3);
    path(c, "M-12 0Q-1 -9 12 0Q2 7 -12 0", j % 3 ? teal : red);
    line(c, "M-8 1L4 -1", paper, 1);
    c.restore();
  }
  c.restore();
}

function portcullis(c: Pen, x: number, y: number, lift: number, isBird: boolean) {
  c.save();
  c.translate(x, y - 470 * lift);
  const width = isBird ? 38 : 52;
  for (const side of [-1, 1]) {
    for (let i = 0; i < 23; i++) {
      const q = side * width;
      const a = i * -18 - 321;
      c.beginPath();
      c.ellipse(q, a, i % 2 ? 6 : 2, 13, 0, 0, Math.PI * 2);
      c.strokeStyle = night;
      c.lineWidth = 4;
      c.stroke();
    }
  }
  const d = `M${-width - 12} -327H${width + 12}V-308H${width}V-26H${width + 8}V-3H${-width - 8}V-26H${-width}V-308H${-width - 12}Z`;
  path(c, d, night, ink, 4);
  for (let i = -1; i <= 1; i++) line(c, `M${i * 28} -303V-31`, i === 0 ? red : "#4a7768", i ? 8 : 20);
  line(c, `M${-width} -316H${width} M${-width} -13H${width}`, paper, 5);
  c.translate(0, -153);
  path(c, "M0 -63L55 0L0 63L-55 0Z", lift > 0 ? teal : red, night, 4);
  line(c, "M0 -52L46 0L0 52L-46 0Z", paper, 2);
  if (isBird) path(c, "M-34 -12L-7 -5L18 -23L9 -4L30 0L6 4L-20 23L-11 5Z", ivory);
  else line(c, "M-21 20V-5A21 21 0 0 1 21 -5V20H-21M-21 -4H21M-8 -21V19M8 -21V19", paper, 4);
  c.restore();
}

function tower(c: Pen, p: Puzzle, a: Atlas) {
  const { h, w, y: top, base } = lampPosition(p.pair.view);
  c.drawImage(a.beacon, beacon - 0.51 * w, base, w, h);
  if (!p.pair.story.seen("beacon")) {
    oval(c, beacon, top, w * 0.076, h * 0.044, night);
    glow(c, beacon, top, 46, "#7efff8ba");
    flare(c, beacon, top, 12 + Math.sin(p.time * 3) * 4, "#9cfff9");
    return;
  }
  c.save();
  c.globalAlpha = p.pair.story.progress("beacon", 0.35);
  c.translate(beacon, top);
  const reach = 1150 * Math.cos(p.time * 1.6);
  path(
    c,
    `M0 9L${reach} 168v-353L0 -9Z`,
    blend(c, 0, 0, reach, 0, "#fffddaed", "#ffdc8172", "#fffccd00"),
  );
  glow(c, 0, 0, 165, "#ffe44af5");
  flare(c, 0, 0, 65 + 8 * Math.sin(p.time * 3));
  for (let i = 0; i < 13; i++) {
    const phase = i * 2.9 + p.time * (0.6 + (i % 3) * 0.2);
    seagull(
      c,
      Math.sin(phase) * (114 + i * 18),
      71 + Math.cos(phase) * 46 + i * 9,
      p.time * 7 + i,
      0.33 + 0.035 * i,
    );
  }
  c.restore();
}

export function crossing(c: Pen, p: Puzzle, a: Atlas) {
  const { left, right } = p.pair.view,
    t = p.time;
  if (left < W) {
    c.drawImage(a.arcade, 0, 0, W, H);
    portcullis(c, door, 762, clamp(((p.opened ?? 0) - 0.25) / 1.52, 0, 1), true);
  }
  if (right < W) return;
  if (left < 3340) harborLights(c, p, a);
  if (right > 4630 && left < 5900) bellTower(c, p, a);
  if (right > 5220 && left < 8800) terraces(c, p);
  if (right > 8580) lightsReturning(c, p);
  saltWind(c, p);
  if (right > wind.left && left < wind.right) windStream(c, t, p.pair.riding);
  if (right > beacon - 250) tower(c, p, a);
  const ledges = p.pair.terrain.rows.coast;
  if (left < ledges[0].to) arch(c, a, 1668, ledges[0].y, ledges[0].to - 1668, false);
  for (const [i, s] of ledges.entries()) {
    if (!i || s.base.sky || s.from > right || s.to < left) continue;
    const w = s.to - s.from;
    if (i === 3 || i === 5 || i === 9) wood(c, s.from, s.y, w, t);
    else {
      const n = w >= 820 ? 2 : 1;
      for (let j = 0; j < n; j++) arch(c, a, s.from + (j * w) / n, s.y, w / n, (i + j) % 2 === 1);
    }
    if (i === 2 || i === 8 || i === 10) flag(c, s.from + 38, s.y, t);
  }
  if (right > plate - 108 && left < gate + 64) {
    const lift = p.pair.gateOpen;
    portcullis(c, gate, 667, lift, false);
    c.save();
    c.translate(plate, 667);
    path(c, "M-113 1L-101 -9H101L113 1V12H-113Z", night, ink, 2);
    c.translate(0, 9 * lift);
    path(c, "M-97 -8L-82 -21H82L97 -8Z", lift ? teal : red, night, 3);
    for (let i = -2; i <= 2; i++) line(c, `M${i * 23 - 4} -17l5 4 5 -4`, ivory, 2);
    c.restore();
  }
  if (right > gate + 58 && left < gate + 244) {
    c.save();
    c.translate(gate + 145, 667);
    path(c, "M-83 0L-73 -14H73L83 0Z", p.pair.gateOpen ? teal : "#925831", ink, 3);
    line(c, "M-20 -7h44m-35 -5 -8 5 8 5", ivory, 3);
    c.restore();
  }
}

export function lightsAbove(c: Pen, p: Puzzle, a: Atlas) {
  const { left, right, top } = p.pair.view,
    t = p.time;
  for (const source of coastLights) {
    if (source.y < top - 205 || source.y > p.pair.cameraY + H + 300) continue;
    if (source.x + 168 < left || source.x - 170 > right) continue;
    c.save();
    c.translate(source.x, source.y);
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.9);
    glow(c, 0, 0, 129 + 12 * pulse, "#fff8cae8");
    if (source.name === "moon") {
      c.translate(-props.moon.x, -props.moon.y);
      line(c, `M870 -180V90`, night, 3);
      pendant(c, p);
    } else if (source.name === "flower") {
      c.translate(-props.flower.x, -props.flower.y);
      jasmine(c, p);
    } else {
      line(c, "M0 -420V-135", night, 4);
      c.drawImage(a.brass, -130, -286, 260, 390);
    }
    c.restore();
  }
}

export function seaMist(c: Pen, p: Puzzle, opacity: number) {
  const offset = p.pair.camera;
  if (offset < 40 || !opacity) return;
  c.save();
  c.translate(offset, 0);
  c.globalAlpha = opacity * clamp(offset / 380, 0, 1);
  for (let j = 0; j < 3; j++) {
    const y = H - 61 + j * 24;
    c.beginPath();
    c.moveTo(-10, H);
    for (let i = -10; i < W + 32; i += 18)
      c.lineTo(
        i,
        y + Math.sin(i / 76 + offset * 0.018 + j + p.time) * 8 + 6 * Math.cos(i / 33 - 2 * p.time),
      );
    c.lineTo(W + 10, H);
    c.closePath();
    c.fillStyle = ["#73aba491", "#155361bd", "#0b2132"][j];
    c.fill();
    c.strokeStyle = j ? "#eae6c782" : "#ffffdd";
    c.lineWidth = 2;
    c.stroke();
  }
  for (let i = 0; i < 33; i++) {
    const u = (p.time * (0.08 + 0.023 * (i % 3)) + i * 0.38197) % 1;
    const x = ((i * 743 + u * 618 - offset * 1.11 + 11000) % 2000) - 150;
    const y = 116 + u * 823 + Math.sin(15 * u + i) * 47;
    oval(c, x, y, 3 + (i % 3), 1.9, i % 2 ? red : ivory, u * 13 + i);
  }
  c.restore();
}
