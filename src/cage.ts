import { type Pen, blend, brass, glow, flare, line, path, oval, soot, ink, ivory } from "./paint";
import { beacon, keeper } from "./story";
import { type Puzzle, cage, mouth, clamp, mix } from "./puzzle";

const width = cage.width,
  r = width / 2,
  bottom = cage.base,
  crown = cage.top;
const rail = bottom - 229,
  gateTop = bottom - 133;
const latchY = mouth.y - mouth.gap / 2;

// One pigment layer keeps the overlapping wires from darkening at every joint.
export function makeBars() {
  const layer = document.createElement("canvas");
  layer.width = (width + 60) * 2;
  layer.height = (bottom + 40) * 2;
  const c = layer.getContext("2d");
  if (!c) throw Error("A canvas is required");
  c.scale(2, 2);
  c.translate(30, 0);
  c.lineJoin = "round";
  c.lineCap = "round";
  const wire = (d: string, w = 9) => {
    line(c, d, "#4d29366b", w + 3.1);
    line(c, d, soot, w);
    line(c, d, "#1d1223", w * 0.77);
  };
  c.save();
  c.translate(r, 0);
  for (let y = -10, i = 0; y < crown - 60; y += 24, i++) {
    const k = i % 2 === 0 ? 8 : 3;
    c.beginPath();
    c.ellipse(Math.sin(i * 1.6), y, k, 14, 0.04 * Math.sin(i), 0, Math.PI * 2);
    c.strokeStyle = soot;
    c.lineWidth = 6;
    c.stroke();
  }
  const ring = crown - 40;
  c.beginPath();
  c.arc(0, ring, 19, 0, Math.PI * 2);
  c.strokeStyle = soot;
  c.lineWidth = 9;
  c.stroke();
  oval(c, 0, crown - 16, 15, 16, soot);
  oval(c, 0, crown, 34, 11, soot);
  oval(c, 0, crown - 8, 25, 7, soot);
  c.restore();
  const xs = [0, 47, 92, 139, 189, 236, 281, width];
  for (const [i, x] of xs.entries()) {
    const dx = x - r,
      t = dx / r;
    const start = r + 25 * t;
    const foot = rail + 15 * t * t;
    wire(
      `M${start} ${crown} C${start + dx * 0.53} ${crown + 4} ${x} ${crown + 55} ${x} ${foot}`,
      Math.abs(t) > 0.9 ? 11 : 8,
    );
    const end = i === 0 ? latchY : i < 3 ? gateTop : bottom;
    wire(
      `M${x} ${foot} Q${x + 0.95 * Math.cos(i)} ${(foot + end) / 2} ${x} ${end}`,
      i === 0 || i === 7 ? 11 : 8,
    );
  }
  wire(`M-2 ${rail + 15} C60 ${rail - 4} 240 ${rail - 4} ${width + 2} ${rail + 15}`, 12);
  wire(`M0 ${mouth.y + mouth.gap / 2} L0 ${bottom} M0 ${gateTop}H${cage.gate}V${bottom}`, 10);
  c.translate(0, bottom);
  path(
    c,
    `M-8 -10 Q${r} -22 ${width + 8} -10 L${width + 8} 7 C${width - 5} 23 9 23 -8 7Z`,
    soot,
    "#301c2caa",
    2.5,
  );
  oval(c, r, 4, r + 6, 10, "#211426");
  // Tiny broken comb strokes along the foot of the dry brush.
  for (let i = 0; i < 43; i++) {
    const x = (i * 79) % width;
    line(c, `M${x} ${((i * 7) % 14) - 5} l${2 + (i % 13)} -4`, "#6e3d3f66", 0.5 + (i % 2));
  }
  return layer;
}

export function paintCage(c: Pen, p: Puzzle, bars: HTMLCanvasElement) {
  c.save();
  c.translate(cage.x, 0);
  c.globalCompositeOperation = "multiply";
  c.globalAlpha = 0.88;
  c.drawImage(bars, -30, 0, width + 60, bottom + 40);
  c.save();
  c.translate(cage.gate, gateTop);
  const gateWidth = -(cage.gate - 7) * Math.cos(p.gate * 2.15);
  const depth = 14 * Math.sin(p.gate * 2.15);
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(gateWidth, -depth);
  c.lineTo(gateWidth, 123 + depth);
  c.lineTo(0, 123);
  for (let i = 1; i < 4; i++) {
    const f = i / 4;
    c.moveTo(gateWidth * f, -depth * f);
    c.lineTo(gateWidth * f, 123 + depth * f);
  }
  c.strokeStyle = soot;
  c.lineWidth = 7.6;
  c.stroke();
  for (const y of [17, 103]) {
    oval(c, 0, y, 7, 10, ink);
  }
  c.restore();
  c.restore();
}

export function latch(c: Pen, p: Puzzle) {
  c.save();
  c.translate(mouth.x, latchY);
  const near = p.blocked || (p.inside && p.pull < 0.15);
  const gleam = (1 + Math.cos(p.time * 3)) / 2;
  glow(c, 0, 0, near ? 33 : 18, near ? "#fff6979e" : "#ffdc664c");
  c.shadowColor = "#4c130f99";
  c.shadowBlur = 4;
  c.shadowOffsetY = 3;
  path(c, "M-9 -24L7 -24L9 -21V-1H-10L-12 -4V-20Z", brass(c, -24, 24), "#602613", 2);
  c.shadowColor = "transparent";
  c.translate(1, -12);
  c.rotate(-1.3 * p.pull);
  path(c, "M-15 -9H24L28 -6V7L24 10H-15L-18 6V-6Z", brass(c, -9, 19), "#682515", 2);
  line(c, "M-15 -7H23L26 -4", "#fff4a8", 1.9);
  line(c, "M-15 7H23", "#532016", 1.5);
  oval(c, 0, 1, 9, 9, "#58240e");
  oval(c, 0, -0.5, 7, 7, blend(c, -6, -5, 4, 7, "#fffbab", "#ffad18", "#7c300e"));
  oval(c, -2, -3, 2.4, 1.8, ivory);
  oval(c, 21, 0, 2.3, 2.4, "#5a2007");
  if (p.opened === null) flare(c, -14, -7, 4 + 12 * gleam ** 8);
  else if (p.opened < 0.72) flare(c, 24, -6, 20 * (1 - p.opened / 0.72) + 7);
  c.restore();
  if (p.inside || p.blocked) {
    const y = mouth.y - 6 - p.lift;
    glow(c, mouth.x, y, 17, p.inside ? "#fff26fc9" : "#ffd05e88");
    flare(c, mouth.x, y, 6 + 7 * gleam);
  }
}

// Body coordinates are local to the sternum. Wings fold from the shoulder,
// then open with a delayed wrist and splayed primaries on the downstroke.
function wing(c: Pen, beat: number, spread: number, far: boolean, launch: number) {
  const up = Math.sin(beat + (far ? 0.95 : 0)),
    sweep = Math.sin(beat - 0.8);
  c.save();
  c.translate(far ? -7 : 0, -3);
  const reach = far ? -0.31 - 0.81 * up : 0.25 + 1.04 * up;
  c.rotate(mix(-0.02, mix(far ? -1.03 : -0.57, reach, launch), spread));
  c.scale((0.64 + 0.44 * spread) * (far ? 0.88 : 1), 0.6 + spread * 0.4);
  const pigment = far ? "#391e30" : ink;
  path(c, "M-9 5Q-4 -15 12 -15Q33 -18 57 -9Q55 -2 31 1Q11 12 -9 5Z", pigment);
  for (let i = 0; i < 8; i++) {
    const f = i / 7;
    c.save();
    c.translate(11 + f * 10, -10 + f * 10);
    c.rotate(-0.14 + f * 0.67 + spread * (sweep * 0.18 + f * 0.2));
    const n = 62 - 32 * f;
    path(c, `M-4 -4 Q${n * 0.56} -9 ${n} -3 Q${n * 0.8} 2 -4 5Z`, pigment);
    c.restore();
  }
  c.restore();
}

export function bird(c: Pen, p: Puzzle) {
  const elapsed = p.opened ?? -10;
  const flight = clamp((elapsed - 0.56) / 2.8, 0, 1);
  const travel = clamp((elapsed - 3.85) / 1.5, 0, 1);
  const settle = p.pair.story.progress("home", 1.6);
  const spread =
    Math.max(travel, clamp((elapsed - 0.08) * 3, 0, 1) * clamp((1 - flight) * 7, 0, 1)) * (1 - settle);
  // The swallow clears the little gate before it climbs into the light.
  const pathPoints = [
    [0, 1211, 679],
    [0.122, 1100, 655],
    [0.218, 1019, 644],
    [0.38, 911, 529],
    [0.58, 813, 390],
    [0.69, 748, 430],
    [0.8, 769, 568],
    [1, 874, 735],
  ];
  let x = 0,
    y = 0;
  for (let i = 1; i < pathPoints.length; i++) {
    const [start, sx, sy] = pathPoints[i - 1],
      [end, ex, ey] = pathPoints[i];
    if (flight > end) continue;
    const t = (flight - start) / (end - start);
    const before = pathPoints[Math.max(i - 2, 0)],
      after = pathPoints[Math.min(i + 1, pathPoints.length - 1)];
    const spline = (a: number, b: number, j: number) =>
      mix(a, b, t * t * (3 - 2 * t)) +
      (1 - t) * t * ((b - before[j]) * (1 - t) - (after[j] - a) * t) * 0.5;
    x = spline(sx, ex, 1);
    y = spline(sy, ey, 2);
    break;
  }
  const perch = Math.min(beacon + 60, p.pair.camera + 1108 + Math.sin(p.time * 1.6) * 70);
  x = mix(x, perch, travel);
  y = mix(y, 264 + Math.sin(p.time * 1.75) * 51 + Math.sin(x * 0.003) * 49, Math.sqrt(travel));
  const offset = p.pair.cameraY;
  const flying = clamp(Math.abs(offset) / 225, 0, 1);
  x = mix(x, p.pair.camera + 1010 + Math.sin(p.time * 1.6) * 85, flying);
  y = mix(y, 235 + 61 * Math.sin(p.time * 1.94), flying) + offset;
  x = mix(x, keeper.x - 99, settle);
  y = mix(y, keeper.y - 16, settle) - Math.sin(Math.PI * settle) * 42;
  const beat = flight * 37 - 1.6 + Math.max(0, elapsed - 3.85) * 13;
  const launch = clamp(flight * 13, 0, 1);
  const breeze = Math.sin(p.time * 3.1);
  c.save();
  c.translate(x, y + spread * 3 * Math.sin(beat) + 0.9 * breeze);
  if ((flight > 0.71 && flight < 0.945) || travel > 0.03) c.scale(-1, 1);
  c.scale(1 - travel * 0.45, 1 - travel * 0.45);
  c.rotate(-0.05 + spread * (0.1 + 0.36 * Math.cos((flight - 0.38) * 7)));
  const shadow = blend(c, 0, -25, 0, 28, "#190f1b", "#2a1726", "#432438");
  if (flight === 0 || spread < 0.85) {
    for (const a of [-9, 1]) {
      line(c, `M${a} 8l5 11 -9 10 h-6 M${a - 4} 29h7`, ink, 2.3);
    }
  }
  c.save();
  c.rotate(0.06 * breeze + 0.16 * Math.sin(beat) * spread);
  path(c, "M9 -5Q42 2 82 -1Q62 5 31 7L76 23Q44 19 9 9Z", ink);
  c.restore();
  if (spread > 0.05) wing(c, beat, spread, true, launch);
  path(c, "M-27 -12 Q-24 -24 -8 -21C5 -17 14 -6 33 2 Q24 18 2 17Q-24 19 -27 -12Z", shadow);
  if (spread > 0.04) wing(c, beat, spread, false, launch);
  c.save();
  c.translate(-20, -17);
  c.rotate(0.1 * Math.sin(p.time * 2) + 0.18 * Math.sin(p.time * 0.91) ** 12);
  oval(c, 0, 0, 14.5, 13, ink);
  path(c, "M-10 -5L-28 -4L-11 3Z", ink);
  oval(c, -6, -3, 2.15, 2.15, ivory);
  c.restore();
  if (spread <= 0.04) {
    path(c, "M-10 -6 Q2 -19 40 5Q9 15 -10 -6", ink);
    line(c, "M-6 2Q7 11 28 7M-2 5Q3 10 14 10", "#523044", 0.9);
  }
  c.restore();
  return { x, y, flying: flight > 0.1 && flight < 0.91 };
}
