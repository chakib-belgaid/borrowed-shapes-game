import "./chart.css";
import {
  door,
  gate,
  ledges,
  branches,
  car,
  center,
  districts,
  draft,
  hatch,
  seals,
  shrine,
} from "./archipelago";
import { clamp, origin } from "./light";
import type { Surface } from "./terrain";
import type { Puzzle } from "./puzzle";
import { type Page, beacon, buds, lantern, rope } from "./story";

// Give the dense lanes around the quay more room on the paper. All terrain,
// moving machinery and both travellers use the same world-to-chart projection.
const east = (x: number) => 24 + Math.min(x, 3600) * 0.11 + Math.max(x - 3600, 0) * 0.064;
const high = Math.min(...branches.roofs.ledges.map((s) => s.y));
const deep = Math.max(...branches.cistern.ledges.map((s) => s.y));
const level = (y: number) =>
  220 + ((y - origin.y) * 165) / (y < origin.y ? origin.y - high : deep - origin.y);
const place = (x: number, y: number) => `translate(${east(x)} ${level(y)})`;
// Give the new route its own strip of sky without squeezing the harbor lanes.
const ceiling = -88;
const floor = 440;

const districtsOfCoast = [
  "start",
  "quay",
  "towers",
  "towers",
  "towers",
  "towers",
  "garden",
  "garden",
  "gate",
  "gate",
  "tower",
  "tower",
] as const;

const places = [
  ["start", "Courtyard", 93, 266],
  ["quay", "Lantern Quay", 377, 127],
  ["roofs", branches.roofs.title, 96, 109],
  ["cistern", branches.cistern.title, 96, 398],
  ["towers", "Drowned Bells", east(rope.x) + 32, 258],
  ["garden", "Hanging Gardens", east(buds[1]), 318],
  ["gate", "Gatehouse", east(gate) - 6, 254],
  ["tower", "Lighthouse", 822, 303],
] as const satisfies readonly [Page, string, number, number][];

const skyPlaces = [
  ["observatory", "Observatory", 304, -25],
  ["roost", "Swallows’ Roost", 383, 66],
  ["aqueduct", "Sky Aqueduct", 607, -3],
  ["ridge", "High Road", 794, -3],
] as const satisfies readonly [Page, string, number, number][];

function skyDistrict(s: Surface) {
  if (s.base.page) return s.base.page;
  switch (s.id) {
    case "rookery":
    case "night-sail":
      return "roost";
    case "lookout":
    case "east-perch":
    case "way-down":
    case "grape-arbor":
    case "wind-harp":
      return "ridge";
    default:
      return "aqueduct";
  }
}

function location(p: Puzzle) {
  const { region, platform } = p.pair;
  if (region !== "coast") return region;
  if (p.pair.footing.base.sky) return skyDistrict(p.pair.footing);
  if (platform === 0) return p.root.x <= door ? "start" : "quay";
  return districtsOfCoast[platform] ?? "quay";
}

// Engraved sky and tides behind the cutaway.
const paper = `<defs>
<pattern id="chart-surf" width="116" height="48" patternUnits="userSpaceOnUse" stroke="#90d5cf" stroke-width="1.25" fill="none">
  <path d="M5 10q6 5 12 0t12 0t12 0M75 26q6 5 12 0t12 0t12 0M24 39h28m5 0h8M66 4h16"/>
</pattern>
<pattern id="chart-sky" width="220" height="84" patternUnits="userSpaceOnUse" fill="#faeac3">
  <path d="M21 13l1.5 5.5L27 20l-4.5 1L21 27l-1-6-5-1 5-1.5Z"/>
  <circle cx="72" cy="47" r="1.2"/><circle cx="181" cy="37" r="1.8"/><circle cx="136" cy="76" r="1"/>
</pattern>
<pattern id="chart-stripes" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
  <rect width="2" height="6" fill="#10212a"/>
</pattern>
<linearGradient id="chart-sea" x2="0%" y2="100%">
  <stop stop-color="#3d9490" stop-opacity=".35"/><stop offset="1" stop-color="#092333" stop-opacity="0"/>
</linearGradient>
<radialGradient id="chart-halo">
  <stop stop-color="#ffc46d" stop-opacity=".65"/><stop offset="1" stop-color="#ffac46" stop-opacity="0"/>
</radialGradient>
</defs>
<path d="M12 ${ceiling}H908V218H12Z" fill="url(#chart-sky)" opacity=".37"/>
<g fill="none" stroke="#9bd1cf" opacity=".27" stroke-width="1.5">
<path d="M50 -32h67a13 13 0 0 1 17-11a27 27 0 0 1 49 1a13 13 0 0 1 21 9h70M91 -23h73m15 0h42M116 -12h24M635 132h47m-113-6h69M114 119h94"/>
<path d="M874 202l-80-32-82 21-70-44-78 20-84-41-100 66-26-16-75 40H901Z" fill="#5c8981" opacity=".55"/>
</g>
<path fill="url(#chart-sea)" d="M10 221H910V440H10Z"/>
<path fill="url(#chart-surf)" d="M10 221H910V440H10Z" opacity=".17"/>
<g transform="translate(807 368)" fill="#ffdd90" stroke="#d7bb78" opacity=".82">
  <circle r="39" fill="none"/><circle r="34" fill="none" stroke-dasharray="1 3"/>
  <path d="M0 -52L6 -6L49 0L6 6L0 52L-6 6L-49 0L-6 -6Z"/><path d="M0 0V-52L6 -6L49 0ZM0 0V52L-6 6L-49 0Z" fill="#153641"/>
  <circle r="5" fill="#112735"/>
</g>`;

function ledge(s: Surface, lit: boolean, color: string) {
  const w = east(s.to) - east(s.from);
  const mid = center(s);
  return `<g data-landing="${s.id}" transform="${place(mid.x, mid.y)}" fill="${lit ? color : "#4e7984"}">
    <g transform="translate(${east(s.from) - east(mid.x)} 0)">
    <path d="M0 0h${w}l-4 10H4Z" opacity=".65"/>
    <path d="M0 0h${w}l-4 10H4Z" fill="url(#chart-stripes)"/>
    <path d="M0 -2H${w}V2H0Z"/>
    </g></g>`;
}

function silhouette(x: number, y: number, d: string, lit: boolean) {
  return `<path transform="${place(x, y)}" d="${d}" fill="#122f37" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.3" stroke="${lit ? "#ffe1a1" : "#629097"}"/>`;
}

// Ink in the small landmarks as the player finds them. Anchor each sketch
// to the same live platform as the corresponding floor and player marker.
const engravings = {
  observatory:
    "M-14 0L-8 -7H8L14 0M0 -7V-11M-14 -39A20 20 0 1 0 16 -37M-15 -28A15 15 0 1 0 15 -28A15 15 0 1 0 -15 -28M-10 -40C-23 -29 8 -6 11 -16S-2 -48 -10 -40M-19 -18L19 -38M-3 -28a3 3 0 1 1 6 0a3 3 0 1 1 -6 0",
  roost:
    "M-20 -13Q0 -7 20 -13L13 -3H-13ZM-13 -10L5 -4M16 -10L-5 -4M-23 -26Q-11 -29 -5 -21Q-3 -32 10 -36Q-1 -29 -3 -17Q-11 -25 -23 -26M9 -21q4 0 6 3q2 -5 8 -6",
  aqueduct: "M-14 -3V-17H14V-3M-16 -20H16M-10 -3V-9a4 4 0 0 1 8 0V-3M2 -3V-9a4 4 0 0 1 8 0V-3",
  ridge: "M-8 -3H8M0 -3V-32L18 -27L0 -21M-16 -13H14L8 -17M14 -13L8 -9M-14 -9L-9 -13L-14 -17",
};

function marks(p: Puzzle) {
  const { story, terrain } = p.pair;
  const sky = skyPlaces.map(([key]) => {
    const surface = terrain.byId.get(key);
    if (!surface || !story.seen(key)) return "";
    const at = center(surface);
    return silhouette(at.x, at.y, engravings[key], true);
  });
  if (story.seen("draft")) {
    const middle = (draft.left + draft.right) / 2;
    sky.push(`<g data-current="draft" transform="${place(middle, draft.y)}" fill="none" stroke="#87ebd1" stroke-width="2.2" stroke-linecap="round">
      <path d="M-9 48Q-12 33 -3 26C17 8 2 -6 -6 3S-4 17 2 10M1 43Q-3 35 5 28C12 21 21 27 15 34"/>
    </g>`);
  }
  return sky.join("");
}

function town(p: Puzzle) {
  const { story } = p.pair;
  const tower = ledges[11].y;
  const beams = story.seen("beacon")
    ? `<g transform="${place(beacon, tower)}">
    <path d="M0 -63L-162 -84V-54ZM0 -63L80 -70V-55Z" fill="#ffe17c" opacity=".23"/>
    <circle cy="-63" r="52" fill="url(#chart-halo)"/></g>`
    : "";
  return [
    beams,
    story.seen("lantern")
      ? `<circle cx="${east(lantern.x)}" cy="${level(lantern.y)}" r="46" fill="url(#chart-halo)"/>`
      : "",
    silhouette(
      850,
      origin.y,
      "M-22 0v-24a22 22 0 0 1 44 0V0ZM-25 -22h50M-8 -43V0M8 0V-43M0 -46a4 4 0 1 1 .1 0",
      true,
    ),
    silhouette(
      lantern.x,
      lantern.y,
      "M-13 -6L0 -16L13 -6L9 10L0 16L-9 10ZM-13 -6H13M-9 10H9M0 16V23M0 -16V-24",
      story.seen("lantern"),
    ),
    silhouette(
      rope.x,
      ledges[4].y,
      "M-14 0V-32Q-14 -43 0 -49Q14 -43 14 -32V0M-16 -32H16M0 -32V-28M-10 -7C-4 -14 -10 -27 0 -27C10 -27 4 -14 10 -7ZM-3 -6Q0 1 3 -6",
      story.seen("towers"),
    ),
    silhouette(
      buds[1],
      ledges[7].y - 154,
      "M0 0Q-16 -35 0 -26Q12 -25 0 0Q39 -22 25 -4Q24 3 0 0Q28 22 13 20Q5 21 0 0Q-8 29 -21 19Q-22 6 0 0Q-33 9 -29 -9Q-19 -20 0 0",
      story.seen("garden"),
    ),
    silhouette(
      gate,
      ledges[8].y,
      "M-21 0V-49H-12V-42H-5V-49H5V-42H12V-49H21V0M-24 -35H24M-10 -30V0M0 -30V0M10 -30V0",
      story.seen("gate"),
    ),
    silhouette(
      beacon,
      tower,
      "M-18 0L-8 -52H8L18 0ZM-14 -52V-70L0 -79L14 -70V-52ZM-14 -70H14M-23 -53H23M-14 -12L12 -24M-11 -29L10 -39M-26 0H26M0 -79V-86",
      story.seen("tower"),
    ),
    `<g transform="translate(44 43) rotate(-23)" stroke="${story.seen("roofs") ? "#ff9f70" : "#638b98"}" stroke-width="2.4" fill="none">
      <path d="M0 -22L18 -5L0 19L-18 -5ZM-18 -5H18M0 -22V19C-20 23 10 41 -18 44"/>
      <path d="M0 -22V19L18 -5Z" fill="currentColor" opacity=".3"/>
    </g>
    <g transform="translate(98 326)" stroke="${story.seen("cistern") ? "#6eeade" : "#638b98"}" stroke-width="2.4" fill="none">
      <path d="M-26 22V-6Q-26 -24 0 -36Q26 -24 26 -6V22M-15 17V-4Q-15 -15 0 -23Q15 -15 15 -4V17M-32 22q8 -5 16 0t16 0t16 0t16 0M-23 29q8 -5 16 0t16 0t16 0"/>
      <path d="M0 -13L2 -3L8 0L2 2L0 12L-2 2L-8 0L-2 -3Z" fill="#9adfce"/>
    </g>`,
  ].join("");
}

export function chartTerrain(p: Puzzle) {
  const { terrain } = p.pair;
  const { story } = p.pair;
  const coast = terrain.rows.coast.map((s, i) => {
    if (s.base.motion?.kind === "ferry" && story.deckRise < 1) return "";
    if (s.base.sky) {
      const district = skyDistrict(s);
      const visited = story.seen(district);
      if (!visited && s !== p.pair.footing) {
        if (district === "roost" || district === "observatory") return "";
        if (!story.seen("garden") && !story.seen("aqueduct") && !story.seen("ridge")) return "";
      }
      return ledge(s, visited || s === p.pair.footing, "#94e5da");
    }
    return ledge(s, story.seen(districtsOfCoast[i] ?? "quay"), "#ffd88a");
  });
  const lanes = districts.map((district) => {
    const b = branches[district];
    const seen = story.seen(district);
    const color = district === "roofs" ? "#ffa172" : "#79e5dc";
    const rows = terrain.rows[district];
    const floors = rows
      .map((s) => {
        if (!terrain.unlocked(s) || (s.base.page === b.secret && !story.seen(b.secret))) return "";
        return ledge(s, seen, s.base.motion?.kind === "lift" ? "#ffdb80" : color);
      })
      .join("");
    const gift = center(rows[shrine]);
    const mark = seen
      ? `<g transform="${place(gift.x, gift.y)}">
      <path d="M0 -24L7 -15L0 -6L-7 -15Z" fill="${story.seen(b.gift) ? color : "#0c2836"}" stroke="${color}" stroke-width="2"/>
    </g>`
      : "";
    return floors + mark;
  });
  const shaft = branches.cistern.ledges[car];
  const chain = `<path d="M${east(shaft.from) + 5} ${level(hatch.y)}V${level(shaft.y)}M${east(shaft.to) - 5} ${level(hatch.y)}V${level(shaft.y)}"
    stroke="#73b9b7" opacity="${story.seen("well") ? ".8" : ".3"}" stroke-dasharray="3 3" stroke-width="1.8"/>`;
  const walls = seals
    .filter((s) =>
      s.page === "breach"
        ? story.seen("lantern") && !story.seen("breach")
        : story.seen(s.region) && !p.pair.broken.has(s.page),
    )
    .map(
      (s) =>
        `<path d="M${east(s.x)} ${level(s.top)}V${level(s.bottom)}" stroke="#f07860" stroke-dasharray="6 3" stroke-width="3"/>`,
    )
    .join("");
  return chain + coast.join("") + lanes.join("") + walls;
}

function player(p: Puzzle, here: Page) {
  const x = east(p.root.x),
    y = clamp(level(p.root.y), ceiling + 10, floor - 10);
  return `<g transform="translate(${x} ${y})" data-here="${here}">
    <circle class="halo" r="14" stroke="#ff966f" stroke-width="2.5" fill="none"/>
    <path d="M0 -11L10 0L0 11L-10 0Z" fill="#fe633d" stroke="#fff1bc" stroke-width="2.6"/>
    <circle r="2" fill="#fff1bc"/>
  </g>
  <g transform="translate(${east(p.wisp.x)} ${clamp(level(p.wisp.y), ceiling + 8, floor - 8)})">
    <path d="M0 -10L2 -3L8 0L2 2L0 9L-2 2L-8 0L-2 -3Z" fill="#b9fff4" stroke="#07989c" stroke-width="1.5"/>
  </g>`;
}

export function drawChart(p: Puzzle, available: boolean) {
  const story = p.pair.story;
  const here = location(p);
  const el = document.getElementById("islands") as HTMLElement;
  const map = `<svg role="img" aria-label="The ink coast in cross section. The red diamond marks Shadow. The blue star marks Wisp." viewBox="0 ${ceiling} 920 ${floor - ceiling}" preserveAspectRatio="none">
    ${paper}${town(p)}${marks(p)}${chartTerrain(p)}${player(p, here)}</svg>`;
  const visible = [...places, ...skyPlaces.filter(([id]) => story.seen(id))];
  const labels = visible.map(([id, name, x, y]) => {
    const seen = story.seen(id) || id === here;
    const named =
      seen || id === "tower" || ((id === "roofs" || id === "cistern") && story.seen("lantern"));
    return `<span class="place" data-district="${id}" data-seen="${seen}" ${id === here ? 'aria-current="location"' : ""} style="left:${x / 9.2}%;top:${((y - ceiling) * 100) / (floor - ceiling)}%">${named ? name : "· · ·"}</span>`;
  });
  el.innerHTML = map + labels.join("");
  const plot = document.getElementById("plot") as HTMLElement;
  const count = Number(story.seen("diver")) + Number(story.seen("kitemaker"));
  plot.textContent = `${story.seen("leap") ? "C  Wisp Leap" : "◇"}    ·    ${story.seen("dash") ? "X  Ink Dash" : "◇"}    ·    ${count}/2 lost shadows`;
  const notice = document.getElementById("saved") as HTMLElement;
  notice.innerHTML = !available
    ? "Saving unavailable in this browser"
    : p.pair.finished
      ? "Home at last"
      : '<span class="shadow-key">◆ Shadow</span> &nbsp;·&nbsp; <span class="wisp-key">✦ Wisp</span>';
}
