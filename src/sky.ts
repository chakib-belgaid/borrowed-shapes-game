import { H, W, ease, mix } from "./light";
import { type Pen, blend, brass, ink, ivory, glow, flare, line, oval, path } from "./paint";
import type { Puzzle } from "./puzzle";

const graphite = "#273445",
  pine = "#16444a",
  red = "#ae3627",
  ochre = "#dc8f48",
  gold = "#ffcf77";
const circle = Math.PI * 2;

// The fine paper fibre belongs to the page. Moving it with individual clouds
// makes a distracting shimmer, particularly when the camera tracks a jump.
let grain: CanvasPattern | null | undefined;
function paper(c: Pen) {
  if (grain === undefined) {
    const tile = document.createElement("canvas");
    tile.width = tile.height = 192;
    const brush = tile.getContext("2d");
    if (!brush) return;
    const pixels = brush.createImageData(192, 192);
    let seed = 641;
    for (let i = 0; i < pixels.data.length; i += 4) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const light = seed >>> 31;
      pixels.data[i] = light ? 255 : 24;
      pixels.data[i + 1] = light ? 240 : 26;
      pixels.data[i + 2] = light ? 192 : 54;
      pixels.data[i + 3] = (seed >>> 24) & 21;
    }
    brush.putImageData(pixels, 0, 0);
    grain = c.createPattern(tile, "repeat");
  }
  if (grain) {
    c.fillStyle = grain;
    c.fillRect(0, 0, W, H);
  }
}

// A repeating engraved cloud with curled edges. The curves and diagonal
// marks live in a single stamp, with each pass travelling at its own depth.
const bank =
  "M-391 1Q-340 -7 -306 -3Q-298 -23 -252 -18Q-222 -63 -168 -55C-170 -88 -123 -112 -96 -99C-96 -135 -34 -150 -19 -136C17 -205 131 -183 133 -121C148 -123 164 -113 168 -93Q204 -102 228 -69C258 -82 294 -47 288 -28Q341 -34 358 -13L441 0Q331 -2 239 4L292 10Q-42 6 -89 15L-171 9H-273L-211 1Z";
const curls =
  "M-253 -17Q-222 -38 -183 -26M-168 -54Q-148 -78 -101 -63C-66 -80 -31 -66 -25 -51C-9 -63 6 -62 12 -52M-96 -98Q-56 -119 -31 -100C-49 -133 0 -151 18 -120Q47 -100 74 -106C101 -110 93 -140 71 -136Q58 -134 61 -119M-126 -12C-126 -41 -76 -44 -77 -25Q-82 -12 -101 -18M-81 -47C-22 -63 -38 -22 -12 -21Q5 -16 22 -36C64 -74 83 -7 129 -32M90 -86Q111 -98 132 -73Q144 -102 167 -93M121 -38Q142 -63 175 -41C201 -72 265 -57 250 -32C239 -15 215 -30 226 -37M264 -15Q291 -24 330 -15";
function cloud(c: Pen, x: number, y: number, scale: number, alpha: number) {
  c.save();
  c.translate(x, y);
  c.scale(scale, Math.abs(scale));
  c.globalAlpha *= alpha;
  path(c, bank, blend(c, 0, -179, 0, 10, "#fff8d9", "#ffe4b9", "#e9ac97", "#ae8491"), "#765563", 1.3);
  line(c, curls, "#744956b3", 1.25);
  line(
    c,
    "M-306 -5Q-288 -22 -251 -15Q-213 -59 -166 -49Q-154 -93 -96 -94Q-77 -129 -19 -131C13 -190 121 -179 129 -117M-132 -60Q-109 -56 -83 -63Q-51 -72 -34 -55M153 -58Q174 -76 196 -65M232 -65Q274 -69 283 -35",
    ivory,
    3,
  );
  c.clip(new Path2D(bank));
  c.beginPath();
  for (let i = -49; i <= 48; i++) {
    const u = i * 7;
    const h = 7 + 36 * Math.sin(i * 0.22) ** 4 + 11 * Math.sin(i * 2.7);
    c.moveTo(u, 4);
    c.lineTo(u + h * 0.8, -h);
  }
  c.strokeStyle = "#6a4c65a0";
  c.lineWidth = 1.35;
  c.stroke();
  line(c, "M-329 -4Q-206 -8 -106 -1T60 -3L266 -7M-218 -14Q-135 -3 0 -12T306 -10", "#ffdfa7c4", 2);
  c.restore();
}

function swallow(c: Pen, x: number, y: number, t: number, size: number, color: string) {
  const beat = Math.sin(t * 7) * ease(Math.sin(t * 0.92));
  c.save();
  c.translate(x, y);
  c.scale(size, Math.abs(size));
  c.rotate(0.09 * Math.cos(t));
  path(c, "M12 -3C22 -4 23 0 30 1L21 2Q14 8 3 5L-9 4L-30 12L-17 1L-30 -4L-10 -2Z", color);
  path(
    c,
    `M8 1Q3 ${-24 - 21 * beat} -22 ${-28 - 27 * beat}Q-7 ${-15 - 12 * beat} -9 4L9 4M8 1Q10 ${7 + 21 * beat} -19 ${14 + 24 * beat}Q-7 ${5 + 13 * beat} -6 0`,
    color,
  );
  if (Math.abs(size) > 0.63) {
    line(c, "M10 3L17 2", "#ec6034", 2.5);
    oval(c, 17, -1, 1.3, 1.1, ivory);
  }
  c.restore();
}

function sailboat(c: Pen, x: number, y: number, t: number, s: number) {
  c.save();
  c.translate(x, y + 21 * Math.sin(t * 0.52));
  c.rotate(0.058 * Math.sin(t * 0.78));
  c.scale(s, s);
  const dark = "#694858";
  line(c, "M-147 -20L-18 -183L98 -21L54 -139L-80 -8L-82 -122L28 -20M-18 -179V6M54 -130V4", dark, 2.4);
  path(c, "M-159 -27Q-47 -4 134 -39C101 -14 121 -2 62 9L-93 13Z", dark, graphite, 3);
  line(c, "M-127 -16Q-47 3 110 -26M-108 -2Q-4 5 86 -11", gold, 2.5);
  for (const [u, v, k] of [
    [-18, -169, 1],
    [54, -130, 0.72],
    [-82, -106, 0.53],
  ]) {
    c.save();
    c.translate(u, v);
    c.scale(k, k);
    path(
      c,
      "M-3 0Q-43 50 -95 118L-4 128Z",
      blend(c, -64, 58, -23, 108, ivory, "#f8c58b", "#cd805f"),
      dark,
      2.5,
    );
    path(c, "M-3 0Q-25 43 -28 125L-4 128Z", "#c75c46");
    line(c, "M-4 5L-59 121M-89 114L-6 125", dark, 1.5);
    path(c, `M0 0Q25 -11 48 ${3 + Math.sin(t * 3) * 6}Q30 -1 0 8`, red, dark, 1.7);
    c.restore();
  }
  for (const u of [-100, -72, -47, 0, 36, 82]) {
    line(c, `M${u} 6v${(u % 16) + 29}`, graphite, 2.2);
    oval(c, u, 35 + (u % 16), 3, 7, gold);
  }
  c.restore();
}

export function skyPanorama(c: Pen, p: Puzzle) {
  const x = p.pair.camera,
    y = p.pair.cameraY,
    t = p.time;
  const night = ease((x - 4860) / 2950);
  const rise = ease((-y - 420) / 990);
  c.save();
  c.fillStyle = blend(c, 0, 0, 0, H, "#457284", "#a7c7bc", "#fff0c7", "#ffc18a", "#bf7372");
  c.fillRect(0, 0, W, H);
  c.save();
  c.globalAlpha *= night;
  c.fillStyle = blend(c, 0, 0, 0, H, "#152441", "#35536b", "#a7949a", "#ffbd91", "#dc7665");
  c.fillRect(0, 0, W, H);
  c.restore();
  const sunX = 1370 - (x - 3440) * 0.19,
    sunY = 275 + night * 151 + rise * 90;
  glow(c, sunX, sunY, 418, "#fff2bdaa");
  oval(c, sunX, sunY, 83, 83, "#fff6c4");
  for (const radius of [92, 96, 121, 170]) {
    c.beginPath();
    c.arc(sunX, sunY, radius, 0, circle);
    c.strokeStyle = "#fff6c477";
    c.lineWidth = radius === 92 ? 2 : 1;
    c.stroke();
  }
  for (let j = 0; j < 82; j++) {
    const u = ((j * 319.43 + 3561 - x * 0.034) % 1740) - 35;
    const v = (0.5 + 0.5 * Math.sin(j * 3.91)) * 355 + rise * 50;
    if (j % 8 === 0) flare(c, u, v, 3 + 3 * Math.sin(t + j), "#fff5cdcc");
    else oval(c, u, v, 0.7 + (j % 2), 0.7 + (j % 2), "#fff5cda6");
  }
  for (let j = 0; j < 15; j++) {
    const u = ((j * 547 + 3180 + t * 9 - x * 0.116) % 2240) - 313;
    const v = 75 + ((j * 168.3) % 398) + rise * 85;
    line(c, `M${u} ${v}q97 -7 176 -3t${53 + j * 12} -3m-244 7q46 -2 123 0`, "#fff6cc80", 1.4);
  }
  // Toward the eastern ridge a small fleet catches the last sunlight.
  if (x > 4800) {
    c.save();
    c.globalAlpha *= ease((x - 4800) / 1050) * 0.76;
    for (let j = 0; j < 3; j++)
      sailboat(
        c,
        1560 - (x - 4860) * 0.39 + j * 336 + 57 * Math.sin(t * 0.14),
        248 + 75 * (j % 2) + rise * 100,
        t + j * 2,
        0.68 - j * 0.14,
      );
    c.restore();
  }
  for (let j = 0; j < 6; j++) {
    const u = ((j * 422 + t * 8 - x * 0.11 + 2620) % 2532) - 405;
    cloud(c, u, 354 + rise * 72 + ((j * 163) % 222), j % 2 ? -0.72 : 0.5, 0.64);
  }
  skyline(c, x, rise);
  for (let j = 0; j < 5; j++) {
    const u = ((j * 685 + t * 21 - x * 0.31 + 6550) % 3425) - 920;
    cloud(c, u, 752 + rise * 48 + 97 * Math.sin(j + 1), (j % 2 ? -1 : 1) * (1.13 + j * 0.124), 0.95);
  }
  c.fillStyle = blend(c, 0, 630, 0, H, "#fff6cc00", "#ffcf98b5", "#d69183");
  c.fillRect(0, 630, W, H - 630);
  for (let j = 0; j < 4; j++) {
    const u = ((j * 856 + t * 27 - x * 0.45 + 7320) % 3424) - 860;
    cloud(c, u, 1020 + 18 * Math.sin(j + 2), (j % 2 ? -1 : 1) * (1.32 + j * 0.182), 1);
  }
  for (let i = 0; i < 8; i++) {
    const u = ((t * 54 - x * 0.25 + 6640) % 2420) - 170 - i * 52;
    const v = 172 + Math.sin(u / 144) * 26 + rise * 130 + 28 * Math.cos(i * 3.1) + 12 * Math.cos(i);
    swallow(c, u, v, t - i * 0.3, 0.19 + i * 0.018, graphite);
  }
  paper(c);
  c.restore();
}

function skyline(c: Pen, x: number, rise: number) {
  c.save();
  c.translate(0, rise * 64);
  for (let i = 0; i < 5; i++) {
    const u = i * 581 + 670 - x * 0.185;
    c.save();
    c.translate(u, 671 + 67 * Math.sin(i * 4.4));
    c.scale(0.75 + 0.4 * Math.sin(i * 2.4), 0.84 + 0.3 * Math.sin(i * 2.4));
    path(
      c,
      "M-366 149Q-291 67 -222 58L-170 24L-113 6L-80 -11L73 -10L126 4L147 43L195 53L239 91L356 150Z",
      blend(c, 0, 0, 0, 150, "#84687a", "#c09a95"),
      "#936b75",
      1.5,
    );
    for (let j = -10; j <= 9; j++) {
      const v = j * 17;
      const h = 19 + 42 * Math.sin(i + 3.33 * j) ** 2;
      const top = Math.max(0, Math.abs(v) - 87) * 0.55;
      path(c, `M${v} ${top}v${-h}l10 -12 12 12v${h}Z`, "#9d787e");
      line(c, `M${v + 2} ${top - 4}v${8 - h}m4 8v7`, "#ffdda583", 2.3);
    }
    path(
      c,
      "M-33 -5V-68H-38Q-34 -107 0 -119Q36 -105 37 -68H33V-4ZM61 0V-101L69 -127L79 -100V3ZM-96 12V-76L-86 -98L-77 -75V0Z",
      "#735a70",
    );
    line(c, "M-27 -68H27M-21 -69Q-18 -106 0 -116M0 -119V-141M-90 -72V-17M65 -97V-30", "#eab68b", 2);
    for (let j = -2; j <= 2; j++) line(c, `M${j * 11} -51v20`, "#f5c29d", 5);
    c.restore();
  }
  c.restore();
}

function cypress(c: Pen, x: number, y: number, s: number, t: number) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  const tilt = 4 + 3 * Math.sin(t * 0.8 + x);
  line(c, "M0 0L2 -134", graphite, 8);
  path(
    c,
    `M3 -15Q-22 -16 -18 -68L-22 -66Q-20 -144 ${tilt} -204Q12 -165 17 -143L15 -147Q27 -110 21 -49L18 -53Q15 -15 3 -15`,
    blend(c, -22, 0, 20, 0, "#578574", pine, "#0f2633"),
    graphite,
    2.1,
  );
  for (let i = 0; i < 17; i++) {
    const u = -9 + 6 * Math.cos(i * 8.15);
    line(c, `M${u} ${-34 - i * 8}l4 -8`, "#9fba7e88", 1.3);
  }
  c.restore();
}

function armillary(c: Pen, t: number, lit: number) {
  c.save();
  c.translate(0, -347);
  glow(c, 0, 0, 95 + lit * 114, "#ffe38880");
  c.rotate(-0.43);
  line(c, "M0 -98V89", graphite, 5);
  line(c, "M0 -98V89", gold, 1.9);
  for (const [w, h, a] of [
    [74, 74, 0],
    [64, 64, 0],
    [10 + 51 * Math.abs(Math.sin(t * 0.36)), 69, 0],
    [76, 17, 0.47],
    [82, 9, -0.51],
    [20, 65, -0.84],
  ]) {
    c.beginPath();
    c.ellipse(0, 0, w, h, a, 0, circle);
    c.lineWidth = 7;
    c.strokeStyle = graphite;
    c.stroke();
    c.lineWidth = 3.6;
    c.strokeStyle = brass(c, -68, 136);
    c.stroke();
  }
  c.save();
  c.rotate(t * 0.14);
  for (let i = 0; i < 40; i++) {
    c.rotate(circle / 40);
    line(c, i % 5 ? "M0 -64v-4" : "M0 -64v-11", graphite, i % 5 ? 1 : 3);
    if (!(i % 5)) {
      oval(c, 0, -74, 5, 5, graphite);
      oval(c, 0, -74, 3.8, 3.8, ochre);
    }
  }
  c.restore();
  oval(c, 0, -93, 9, 9, graphite);
  oval(c, 0, -93, 6, 6, brass(c, -99, 12));
  oval(c, 0, 0, 20, 20, graphite);
  oval(c, 0, 0, 17, 17, brass(c, -17, 34));
  glow(c, 0, 0, 26 + lit * 85, "#ffcf60ee");
  c.rotate(0.43);
  flare(c, 0, 0, 13 + lit * (33 + 5 * Math.sin(t * 3)));
  if (lit > 0) {
    c.globalAlpha *= lit;
    for (let i = 0; i < 18; i++) {
      const u = t * 0.1 + i * 3.4,
        r = 113 + ((i * 43) % 132);
      flare(c, Math.sin(u) * r, Math.cos(u) * r, 3 + 3 * Math.sin(t * 2 + i));
    }
  }
  c.restore();
}

function observatory(c: Pen, p: Puzzle) {
  const lit = p.pair.story.progress("observatory", 1.3);
  const t = p.time;
  for (const [x, s] of [
    [-325, 0.87],
    [-284, 1.15],
    [-252, 0.72],
    [102, 0.8],
  ])
    cypress(c, x, 0, s, t);
  // A windwheel drives the brass rings on the parapet.
  c.save();
  c.translate(-176, 0);
  path(
    c,
    "M-36 0L-16 -179L0 -211L16 -179L35 0Z",
    blend(c, -30, 0, 29, 0, ivory, "#cb9764", graphite),
    graphite,
    3,
  );
  path(c, "M-24 -170L0 -210L22 -170Z", red, graphite, 3);
  line(c, "M-6 -22V-72Q0 -82 7 -72V-22", pine, 7);
  c.translate(0, -172);
  c.rotate(t * 0.23);
  for (let i = 0; i < 8; i++) {
    c.rotate(circle / 8);
    path(c, "M-2 -18L-2 -113Q-34 -119 -54 -91L-12 -45Z", i % 2 ? "#f7d8ac" : "#cc5434", graphite, 2);
    line(c, "M0 0V-121M-8 -111L-9 -51", graphite, 2.5);
    line(c, "M-18 -108L-14 -64M-34 -106L-29 -76", ivory, 1);
  }
  oval(c, 0, 0, 13, 13, graphite);
  oval(c, 0, 0, 10, 10, brass(c, -10, 20));
  c.restore();
  const stone = blend(c, -116, 0, 120, 0, "#ac7953", "#fff0c1", "#e5b474", "#73544a");
  path(c, "M-135 2L-115 -97L-93 -118V-171H93V-119L116 -97L134 2Z", stone, graphite, 4);
  for (let j = 0; j < 12; j++) {
    const y = -13 - j * 13;
    const w = j < 8 ? 113 : 89;
    line(c, `M${-w} ${y}H${w}m${-28 + (j % 2) * 13} 0v12h-42v-11`, "#6b4c4599", 1.3);
  }
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    for (let j = 0; j < 10; j++) line(c, `M${74 + j * 4} -8l16 -58`, "#624440", 1.4);
    path(c, "M36 -5V-84Q59 -123 82 -84V-5Z", pine, graphite, 3);
    path(c, "M38 -21V-78Q58 -111 79 -78V-21Z", lit > 0.5 ? "#ffd470" : "#467672", graphite, 2);
    line(c, "M58 -99V-8M40 -61H80M40 -44H80M49 -69V-25M69 -69V-25", graphite, 3);
    path(c, "M90 0L96 -107H116L126 0M-135 -3H132V10H-135Z", stone, graphite, 3);
    c.restore();
  }
  path(c, "M-28 0V-59Q0 -113 28 -59V0Z", graphite, ink, 3.8);
  path(
    c,
    "M-18 0V-53Q0 -93 18 -53V0Z",
    blend(c, 0, -77, 0, 0, pine, lit > 0.4 ? gold : "#a86338"),
    gold,
    2,
  );
  line(c, "M0 0V-70M-18 -46H18", graphite, 2);
  for (let i = -4; i <= 4; i++) {
    const x = i * 20;
    path(c, `M${x - 6} -119v-24q6 -18 12 0v24Z`, graphite, ink, 1.5);
    line(c, `M${x} -122v-18`, lit > 0.35 ? gold : "#5f9896", 5);
  }
  for (const y of [-111, -163]) {
    path(c, `M-111 ${y}h222l-13 9H-97Z`, red, graphite, 3);
    line(c, `M-107 ${y + 2}h213`, gold, 1.7);
  }
  path(
    c,
    "M-101 -166C-91 -228 -24 -213 0 -269C26 -211 92 -228 101 -166Z",
    blend(c, -98, -241, 96, -189, "#7ab9a0", pine, "#102133"),
    graphite,
    4,
  );
  for (let j = -4; j <= 4; j++) {
    const u = j * 22;
    line(c, `M0 -264C${u * 0.3} -217 ${u * 0.9} -228 ${u} -168`, gold, 1.7);
    path(c, `M${u} -184l5 8 -5 7 -5 -7Z`, ivory, graphite, 1);
  }
  line(c, "M-98 -168H98M-64 -201Q0 -191 64 -201", graphite, 3.5);
  armillary(c, t, lit);
}

function canopy(c: Pen, x: number, y: number, s: number, t: number) {
  c.save();
  c.translate(x + 4 * Math.sin(t * 1.2 + y), y);
  c.scale(s, s);
  path(
    c,
    "M-127 8Q-148 -24 -94 -28Q-86 -47 -65 -39Q-31 -81 18 -58Q53 -73 88 -40Q118 -48 120 -20Q161 4 131 15Q85 38 66 22Q20 48 -19 21Q-49 37 -88 14Q-122 22 -127 8",
    blend(c, 0, -68, 0, 35, "#709c77", pine, "#132537"),
    graphite,
    3,
  );
  for (let i = 0; i < 86; i++) {
    const u = ((i * 35.34) % 250) - 125;
    const v = -43 + ((i * 53.94) % 43) + u * u * 0.0016;
    const a = 1.1 * Math.sin(i * 3.9);
    oval(c, u, v, 3 + (i % 6), 1 + (i % 3), v < -20 ? "#edbd65ba" : i % 3 ? "#5d9272" : "#102a32", a);
  }
  c.restore();
}

function roost(c: Pen, p: Puzzle) {
  const t = p.time,
    story = p.pair.story;
  const lit = story.progress("roost", 1);
  path(
    c,
    "M-229 0Q-177 -15 -157 -76Q-140 -137 -180 -175Q-129 -151 -130 -121Q-122 -185 -57 -235L-43 -229Q-110 -145 -99 -111Q-53 -168 67 -133Q117 -124 157 -174Q142 -94 66 -107Q-99 -131 -103 -58Q-107 -10 -40 0L-117 -11L-161 0L-160 -12Z",
    blend(c, -191, -105, -91, -67, "#4c3538", "#975940", "#442d35"),
    graphite,
    4,
  );
  path(
    c,
    "M-93 -197Q-42 -265 62 -222L148 -284L80 -219L209 -233L101 -207L123 -169L74 -204Q-23 -235 -93 -170M-131 -166L-135 -268L-147 -213L-196 -236L-142 -180L-133 -133M80 -113L97 -201L94 -145L184 -198L119 -136L96 -114",
    graphite,
  );
  line(
    c,
    "M-194 -8Q-130 -32 -145 -106M-164 -24Q-116 -60 -127 -118Q-121 -169 -62 -217M-82 -117Q-45 -144 63 -121M-151 -12Q-112 -34 -118 -74",
    "#d7945d",
    2.4,
  );
  for (let i = 0; i < 16; i++) line(c, `M${-156 + i * 2} ${-16 - (i % 4) * 12}l4 -24`, "#391c2c", 1.4);
  canopy(c, -140, -234, 0.79, t);
  canopy(c, 122, -208, 0.78, t);
  canopy(c, 1, -265, 1.05, t);
  c.save();
  c.translate(0, -120);
  glow(c, 0, -31, 97 + lit * 86, "#ffcc7cca");
  // The keeper's blue thread is woven into the nest.
  line(
    c,
    `M3 -8Q80 13 70 41C57 96 ${168 + 14 * Math.sin(t)} 19 189 ${73 + 13 * Math.cos(t * 2)}`,
    graphite,
    7,
  );
  line(
    c,
    `M3 -8Q80 13 70 41C57 96 ${168 + 14 * Math.sin(t)} 19 189 ${73 + 13 * Math.cos(t * 2)}`,
    "#54ddd8",
    4.4,
  );
  for (let i = -1; i <= 1; i++) {
    const y = -45 - 6 * Math.sin(t * 4 + i) - i * i * 2;
    oval(c, i * 27, y, 14, 18, graphite, 0.27 * i);
    oval(c, i * 27 - 5, y - 7, 2.5, 2.5, ivory);
    path(c, `M${i * 27 - 13} ${y - 6}l-12 5 13 6Z`, gold, graphite, 1.6);
  }
  path(c, "M-69 -40Q0 -25 66 -42Q48 3 2 -1Q-53 6 -69 -40Z", "#78352c", graphite, 4.2);
  for (let j = 0; j < 14; j++) {
    const side = j % 2 ? 1 : -1;
    const u = side * (78 - 2 * j),
      v = -48 + ((j * 17) % 30);
    line(
      c,
      `M${u} ${v}Q${side * 23} ${-24 + j * 2} ${-side * 49} ${-35 + j}`,
      j % 4 ? ochre : ivory,
      2.6,
    );
  }
  line(c, "M-35 -7Q19 -7 54 -38M-56 -33Q0 -7 33 -13", "#4af5f3", 3.7);
  flare(c, 17, -13, 10 + 6 * Math.sin(t * 2.7));
  c.restore();
  if (story.seen("roost")) {
    const age = story.age("roost");
    for (let i = 0; i < 6; i++) {
      const u = ease((age - i * 0.18) / 2.3);
      if (u <= 0) continue;
      const a = i * 0.83 + age * 0.63;
      const range = 315 + i * 41;
      swallow(
        c,
        mix(0, Math.sin(a) * range, u),
        mix(-165, -348 + Math.cos(a * 2.5) * 78 - i * 24, u),
        t + i * 6,
        Math.sign(Math.cos(a)) * (1 - i * 0.07),
        ink,
      );
    }
  }
}

export function skyLandmarks(c: Pen, p: Puzzle) {
  const { left, right, top } = p.pair.view;
  const bottom = p.pair.cameraY + H;
  for (const [id, x, draw] of [
    ["observatory", 4210, observatory],
    ["roost", 5350, roost],
  ] as const) {
    const floor = p.pair.terrain.byId.get(id);
    if (!floor || right < x - 620 || left > x + 620 || bottom < floor.y - 640 || top > floor.y + 25)
      continue;
    c.save();
    c.translate(x, floor.y);
    draw(c, p);
    c.restore();
  }
  for (const [x, y, s] of [
    [7470, -565, 0.66],
    [7510, -565, 1.12],
    [7570, -565, 0.8],
    [8690, -125, 0.9],
    [8733, -125, 0.58],
  ]) {
    if (right < x - 24 || left > x + 24 || bottom < y - 220 || top > y) continue;
    cypress(c, x, y, s, p.time);
  }
}
