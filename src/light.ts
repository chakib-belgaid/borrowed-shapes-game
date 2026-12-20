export type Point = { x: number; y: number };
export const W = 1672,
  H = 941,
  ledge = 766;
export type View = { left: number; top: number; right: number; controlsBottom?: number };
export const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(n, hi));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export const lerp = (a: Point, b: Point, t: number) => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t) });
export const polar = (p: Point, a: number, r: number) => ({
  x: p.x + r * Math.cos(a),
  y: p.y + r * Math.sin(a),
});
export const ease = (n: number) => {
  const t = clamp(n, 0, 1);
  return t * t * (3 - 2 * t);
};
export const origin = { x: 720, y: ledge - 4 };
export const start = { x: 343, y: 711 };

// The same centers and radii place the physical props and intercept the ray.
// A prop can catch the light directly at its surface as well as farther down the beam.
export const props = {
  spoon: { x: 534, y: 665, r: 47 },
  cage: { x: 612, y: 330, r: 77 },
  moon: { x: 870, y: 246, r: 45 },
  flower: { x: 1358, y: 550, r: 51 },
};
export type Prop = keyof typeof props;
export type Form = Prop | "ink";
export const names = Object.keys(props) as Prop[];
export type Source = Point & { name: Prop; r: number };
export const coastLights: Source[] = [
  { name: "moon", x: 4420, y: 329, r: 61 },
  { name: "moon", x: 5490, y: 275, r: 61 },
  { name: "flower", x: 6110, y: 386, r: 64 },
  { name: "flower", x: 7440, y: 381, r: 64 },
  { name: "cage", x: 8040, y: 369, r: 85 },
  { name: "flower", x: 3900, y: 451, r: 60 },
  { name: "moon", x: 7630, y: 194, r: 56 },
  { name: "flower", x: 5925, y: -290, r: 62 },
  { name: "moon", x: 6530, y: -540, r: 56 },
  { name: "moon", x: 4920, y: -786, r: 55 },
];
export const sources: Source[] = [...names.map((name) => ({ name, ...props[name] })), ...coastLights];
export type LightSample = {
  source?: Source;
  form: Form;
  coverage: number;
  scale: number;
  skew: number;
  reach: number;
};
export function cast(
  wisp: Point,
  root: Point,
  bowl: Point = props.spoon,
  targets = sources,
): LightSample {
  const rx = root.x - wisp.x,
    ry = root.y - wisp.y;
  const len = Math.max(1, Math.hypot(rx, ry));
  const ux = rx / len,
    uy = ry / len;
  let form: Form = "ink",
    coverage = 0,
    depth = Infinity;
  let source: Source | undefined;
  for (const original of targets) {
    const o = original.name === "spoon" ? { ...original, ...bowl } : original;
    const { name } = o;
    const x = o.x - wisp.x,
      y = o.y - wisp.y;
    const d = Math.hypot(x, y),
      along = ux * x + uy * y;
    const miss = Math.abs(x * uy - y * ux);
    const ray =
      ease(1.48 - miss / o.r) * ease((len - along) / 58) * ease(along / o.r) * ease((520 - d) / 210);
    const direct = ease((1.67 - d / o.r) / 0.74);
    const strength = Math.max(ray, direct);
    // Nearer occluders take priority when two silhouettes intersect.
    if (strength / (1 + d / 450) > coverage / (1 + depth / 450)) {
      form = name;
      source = o;
      coverage = strength;
      depth = d;
    }
  }
  const skew = clamp(rx / 365, -1, 1);
  const freeScale = clamp(1.28 - len / 1350, 0.72, 1.26);
  const scale = mix(freeScale, 0.58 + 1.12 / (1 + (depth / 132) ** 2), coverage);
  const reach = 130 + 300 / (1 + (distance(wisp, bowl) / 105) ** 2);
  return { form, source, coverage, scale, skew, reach };
}
