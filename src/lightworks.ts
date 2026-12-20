import { type Point, clamp, distance } from "./light";
import type { Puzzle } from "./puzzle";
import { lens, prisms, ringRadius, sluice, type Span } from "./optics";
import { type Pen, blend, brass, flare, glow, ink, ivory, line, oval, path } from "./paint";

const sea = "#0e5b60",
  vermilion = "#d9361a",
  lit = "#68fff1";

function ring(c: Pen, x: number, y: number, r: number, color: string, width: number) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.lineWidth = width;
  c.strokeStyle = color;
  c.stroke();
}

function glass(c: Pen, active: boolean, t: number) {
  glow(c, 0, 0, active ? 78 : 45, active ? "#3bf9eacc" : "#fff7c699");
  path(c, "M0 -39L27 -2L0 39L-26 -2Z", brass(c, -40, 80), ink, 3.8);
  path(
    c,
    "M0 -32L21 -2L0 32L-20 -2Z",
    blend(c, -12, -12, 14, 30, "#ffffed", lit, "#008683", "#153451"),
    ink,
    2.4,
  );
  path(c, "M0 -31L7 -4L-19 -2Z", ivory);
  path(c, "M7 -4L20 -2L0 31Z", "#006877");
  line(c, "M-18 -2L7 -4L18 -2M0 29L7 -4L0 -29", ivory, 1.6);
  flare(c, 7, -4, (active ? 15 : 7) + 3 * Math.sin(t * 4), "#ffffff");
}

function stand(c: Pen, t: number, active: boolean) {
  const metal = brass(c, -45, 96);
  path(c, "M-46 55L-43 46H-28L-7 32H7L28 46H43L46 55Z", metal, ink, 3);
  line(c, "M-33 50H34", ivory, 2);
  path(c, "M-42 -5Q-35 33 0 34Q35 33 42 -5Q37 42 0 44Q-38 42 -42 -5", metal, ink, 2.8);
  for (const x of [-41, 41]) {
    oval(c, x, -4, 6, 6, ink);
    oval(c, x, -4, 3.8, 3.8, vermilion);
  }
  glass(c, active, t);
}

function stone(c: Pen, t: number, active: boolean, fits: boolean) {
  const width = sluice.right - sluice.left;
  const h = sluice.ceiling - lens.y;
  c.save();
  c.translate(lens.x, lens.y);
  c.fillStyle = blend(c, 0, h, 0, sluice.floor - lens.y, "#a2774d", ivory, "#fff8d4");
  c.fillRect(-width / 2, h, width, sluice.floor - sluice.ceiling);
  for (const sign of [-1, 1]) {
    c.save();
    c.scale(sign, 1);
    line(c, "M79 -550V-153", ink, 5);
    for (let i = 0; i < 18; i++) {
      const y = -198 - i * 20;
      path(c, `M73 ${y}v-9q6 -10 12 0v9q-6 10 -12 0Z`, sea, ink, 3);
      line(c, `M76 ${y - 7}v6`, ivory, 1.4);
    }
    oval(c, 79, -178, 16, 19, ink);
    ring(c, 79, -178, 10, "#ffc250", 3);
    c.restore();
  }
  // Old brass-bound masonry. The last row of the sill ends exactly at the ceiling.
  c.scale(width / 220, h / 198);
  path(
    c,
    "M-106 -173H106V-143L96 -130V155L109 163V196H-109V163L-96 155V-130L-106 -143Z",
    blend(c, -90, 10, 90, 25, "#b86b36", "#ffe5ae", "#f2c07f", "#c88142"),
    ink,
    4,
  );
  for (let i = 0; i < 7; i++) {
    const y = -130 + i * 46;
    line(c, `M-96 ${y}H96M${i % 2 ? 42 : -42} ${y}v44`, "#582e25", 2.5);
    line(c, `M-87 ${y + 3}H86`, ivory, 1.8);
    for (let j = 0; j < 10; j++)
      line(c, `M${62 + j * 3} ${y + 43}l6 ${-4 - ((j * 11 + i * 7) % 27)}`, "#693c31", 1);
  }
  for (const dir of [-1, 1]) {
    c.save();
    c.scale(dir, 1);
    path(c, "M72 -139H98V159H72L67 147V-125Z", sea, ink, 3);
    line(c, "M76 -133V146M94 -122V151", ivory, 2);
    for (let i = 0; i < 12; i++) {
      const y = -113 + i * 22;
      path(c, `M85 ${y - 7}l6 8 -6 8 -6 -8Z`, i % 3 ? "#8ecaab" : ivory, ink, 1.8);
    }
    c.restore();
  }
  path(c, "M-62 -147L0 -196L62 -147V16L0 122L-62 16Z", ink, ink, 4);
  line(c, "M-53 -143L0 -185L53 -143V13L0 107L-53 13Z", "#da9539", 2.4);
  for (const y of [-163, 168]) {
    path(c, `M-109 ${y - 7}h218v30h-218Z`, ink, ink, 3);
    line(c, `M-105 ${y - 3}h210M-104 ${y + 18}h208`, ivory, 2.5);
    for (let i = -4; i <= 4; i++)
      path(c, `M${i * 23} ${y + 1}l9 7 -9 7 -9 -7Z`, i % 2 ? vermilion : "#d99b42");
  }
  for (let i = 0; i < 3; i++) {
    const y = -132 + i * 22;
    path(c, `M-19 ${y}l19 9 19 -9 -19 18Z`, ivory);
  }
  oval(c, 0, 0, 76, 76, ink);
  ring(c, 0, 0, 71, ivory, 2);
  ring(c, 0, 0, 65, "#e9a43c", 4);
  oval(c, 0, 0, 57, 57, vermilion);
  for (let i = 0; i < 20; i++) {
    c.rotate(Math.PI / 10);
    line(c, "M0 -54V-42", ivory, i % 5 ? 1.6 : 4.5);
  }
  glass(c, active, t);
  for (const x of [-96, 96]) {
    oval(c, x, 181, 9, 9, ink);
    oval(c, x, 181, 6, 6, fits ? lit : vermilion);
  }
  line(c, "M-107 194H107", fits ? lit : "#f9c667", 3);
  c.restore();
}

// Show a moving line of light between the actual source and the face of the glass.
function rays(c: Pen, source: Point, glass: Point, root: Point, t: number) {
  c.save();
  const d = distance(glass, source);
  c.translate(source.x, source.y);
  c.rotate(Math.atan2(glass.y - source.y, glass.x - source.x));
  path(c, `M0 0L${d} -20V20Z`, blend(c, 0, 0, d, 0, "#fcffda9e", "#baffdc71"));
  line(c, `M0 0H${d}`, sea, 4);
  line(c, `M0 0H${d}`, "#afffff", 2.2);
  flare(c, ((t * 1.1) % 1) * d, 0, 9);
  c.restore();
  c.save();
  const beam = `M${glass.x} ${glass.y}L${root.x} ${root.y - 17}`;
  line(c, beam, "#ffffc380", 10);
  c.setLineDash([9, 7]);
  c.lineDashOffset = -t * 63;
  line(c, beam, sea, 2.4);
  c.restore();
}

function guide(c: Pen, at: Point, t: number) {
  const pulse = 3 * Math.sin(t * 3);
  glow(c, at.x, at.y, 44, "#fffde0ee");
  c.save();
  c.setLineDash([9, 6]);
  c.lineDashOffset = -t * 13;
  ring(c, at.x, at.y, 20, sea, 3);
  c.restore();
  flare(c, at.x, at.y, 14 + pulse, sea);
  flare(c, at.x, at.y, 9 + pulse, "#eeffff");
}

export function lightworks(c: Pen, p: Puzzle) {
  const { left, right } = p.pair.view;
  if (right < prisms[0].x - 130 || left > sluice.right + 160) return;
  const { optic, supported } = p.pair;
  const focus = optic ? ("prism" in optic ? optic.prism : lens) : undefined;
  const t = p.time;
  if (right > sluice.left - 30) stone(c, t, focus === lens, optic?.state === "small");
  for (const g of prisms) {
    c.save();
    c.translate(g.x, g.y);
    if (!p.pair.story.seen("breach")) c.globalAlpha = 0.56;
    stand(c, t, g === focus);
    c.restore();
    // The gold rim surrounds the contact area used by the projection.
    const { x, y } = g.socket;
    const caught = optic?.state === "joined" && optic.prism === g;
    const color = caught ? lit : "#ffbc3d";
    if (caught || g === focus) glow(c, x, y, 57, caught ? "#8fffeff0" : "#fff2b1f5");
    oval(c, x, y, ringRadius, ringRadius, "#0b2131c2");
    ring(c, x, y, ringRadius + 2, ink, 6);
    ring(c, x, y, ringRadius + 2, color, 3);
    ring(c, x, y, ringRadius - 5, ivory, 1.6);
    flare(c, x, y, 12 + 3 * Math.sin(3 * t), color);
  }
  if (supported || !focus) return;
  rays(c, p.wisp, focus, p.root, t);
  if ("sign" in focus) {
    const hint = { x: focus.x - 38 * focus.sign, y: focus.y };
    if (optic?.state !== "joined" && distance(hint, p.wisp) > 37) guide(c, hint, t);
  } else {
    const hint = { x: lens.x, y: Math.max(p.pair.lightBounds.top + 6, 218) };
    if (optic?.state !== "small" && distance(hint, p.wisp) > 40) guide(c, hint, t);
  }
}

// A continuous taper. The bulb of ink travels along the attached strand when walking.
function strand(c: Pen, p: Puzzle, s: Span) {
  const { start, tip, prism } = s;
  const length = Math.abs(tip.x - start.x);
  const t = p.time;
  const wet = s.state === "joined";
  const progress = clamp(((p.root.x - start.x) * prism.sign) / length, 0, 1);
  c.save();
  c.translate(start.x, start.y);
  c.scale(prism.sign, 1);
  c.beginPath();
  const curl = (u: number) =>
    (tip.y - start.y) * u +
    Math.sin(u * Math.PI) * (9 + 4 * Math.sin(u * 11 - t * 5) + 3 * Math.cos(t * 6 + 19 * u));
  for (const sign of [-1, 1]) {
    for (let i = 0; i <= 100; i++) {
      const u = sign === -1 ? i / 100 : 1 - i / 100;
      const r =
        (1 - (2 * u - 1) ** 32) *
        (Math.sin(Math.PI * u) ** 0.4 * (10 + 2 * Math.cos(21 * u - 6 * t)) +
          18 * (1 - u) ** 10 +
          16 * Math.exp(-((u - progress) ** 2) * 140) +
          9 * Math.sin(Math.PI * u ** 16));
      const x = u * length,
        y = curl(u) + sign * r;
      if (i === 0 && sign === -1) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
  }
  c.closePath();
  c.lineWidth = 4;
  c.strokeStyle = wet ? "#b1fff1" : ivory;
  c.stroke();
  c.fillStyle = ink;
  c.fill();
  for (let i = 0; i < 10; i++) {
    const u = (i * 0.1 + t * 0.26) % 1;
    const k = Math.sin(u * Math.PI);
    oval(
      c,
      length * u,
      curl(u) - 3 * k,
      Math.min(length / 40, 12) * k,
      1.3 * k,
      wet ? "#85c9b9" : "#476675",
    );
    if (i % 2 && length > 130) {
      const drop = (t * 1.52 + i * 0.386) % 1;
      oval(c, length * u, curl(u) + 9 + drop * drop * 35, (1 - drop) * 3, (1 - drop) * 6, ink);
    }
  }
  if (wet) {
    glow(c, length, tip.y - start.y, 35, "#6bffeacf");
    flare(c, length, tip.y - start.y, 19 + 3 * Math.sin(t * 5));
  }
  c.restore();
}

export function projectedInk(c: Pen, p: Puzzle) {
  const o = p.pair.optic;
  if (!o) return;
  const stretch = "prism" in o;
  if (stretch) strand(c, p, o);
  const h = stretch ? 68 - Math.min(20, o.reach / 42) : o.height;
  const { x, y } = p.root;
  const face = stretch ? o.prism.sign : p.pair.facing;
  c.save();
  c.translate(x, y);
  c.scale(face, 1);
  const running = clamp(Math.abs(p.pair.vx) / 400, 0, 1);
  const f = Math.sin(p.time * 3) * 4 + running * Math.sin(p.pair.stride) * 3;
  const width = stretch ? 1.1 : clamp(h / 75, 0.52, 0.78);
  c.scale(width, h / 76);
  // Keep the crown at -76 so the rendered top is the exact clearance used by motion.
  const tail = stretch ? 67 : 30;
  c.shadowColor = "#fff5c3";
  c.shadowBlur = 6;
  path(
    c,
    `M-${tail} 0Q-16 -5 -24 -20Q-36 -43 -19 -61Q-32 -57 -${tail + f} -71C-31 -60 -19 -76 1 -76C24 -76 35 -52 28 -32Q21 -13 30 0Z`,
    ink,
  );
  c.shadowBlur = 0;
  path(c, `M-${tail - 5} -2Q-16 -4 -21 -16L8 -13Q7 -4 30 0H-${tail}Z`, ink);
  line(c, "M-18 -62Q-7 -74 9 -71", sea, 2);
  const blink = Math.cos(p.time * 2.7) > 0.986 ? 1.3 : 7.5;
  for (const a of [5, 18]) oval(c, a, -47 + f * 0.42, 3.8, blink, "#fff9d4", -0.1);
  c.restore();
  if (!stretch && !p.pair.supported) {
    const color = o.state === "small" ? lit : "#ff723f";
    const dir = p.root.x < lens.x ? -1 : 1;
    const bx = x + dir * 40;
    const a = `M${bx} ${y}h${dir * 9}V${y - h}h${-dir * 9}`;
    line(c, a, ink, 6);
    line(c, a, color, 3);
    const x2 = dir < 0 ? sluice.left : sluice.right;
    c.save();
    c.setLineDash([6, 6]);
    const d = `M${x2} ${sluice.ceiling}H${bx + dir * 26}`;
    line(c, d, ink, 3.4);
    line(c, d, ivory, 1.6);
    c.restore();
  }
}
