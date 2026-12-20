export type Pen = CanvasRenderingContext2D;
export type Color = string | CanvasGradient;
export const ink = "#0a121f";
export const soot = "#13202b";
export const ivory = "#fff4cf";
export function path(c: Pen, d: string, fill?: Color, stroke?: Color, width = 1) {
  const p = new Path2D(d);
  if (fill) {
    c.fillStyle = fill;
    c.fill(p);
  }
  if (stroke) {
    c.lineWidth = width;
    c.strokeStyle = stroke;
    c.stroke(p);
  }
}
export function line(c: Pen, d: string, stroke: Color, width = 1) {
  path(c, d, undefined, stroke, width);
}
export function oval(c: Pen, x: number, y: number, rx: number, ry: number, color: Color, a = 0) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, rx, ry, a, 0, Math.PI * 2);
  c.fill();
}
export function blend(c: Pen, x: number, y: number, x2: number, y2: number, ...colors: string[]) {
  const g = c.createLinearGradient(x, y, x2, y2);
  colors.forEach((v, i) => {
    g.addColorStop(i / (colors.length - 1), v);
  });
  return g;
}
export function glow(c: Pen, x: number, y: number, r: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, `${color.slice(0, 7)}00`);
  oval(c, x, y, r, r, g);
}
export function flare(c: Pen, x: number, y: number, size: number, color = ivory) {
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  path(c, "M0 -1Q.045 -.09 .82 0Q.045 .045 0 1Q-.06 .06 -.82 0Q-.045 -.075 0 -1", color);
  c.restore();
}
export function brass(c: Pen, y: number, h: number) {
  return blend(c, 0, y, 0, y + h, "#fff9b0", "#ffa930", "#ac4a12", "#ffbf4a", "#67270a");
}
