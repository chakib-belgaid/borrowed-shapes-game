import { type Point, type View, H, W, clamp, ease, mix } from "./light";
import { gap, prisms } from "./optics";

// The crop is measured in canvas coordinates. Translate it to world space
// for pointer input, Wisp movement and visibility checks.
export class Camera {
  x = 0;
  y = 0;
  frame: View = { left: 0, right: W, top: 0 };

  get view() {
    return {
      ...this.frame,
      top: this.frame.top + this.y,
      controlsBottom: (this.frame.controlsBottom ?? 0) + this.y,
      left: this.frame.left + this.x,
      right: this.frame.right + this.x,
    };
  }

  get lightBounds() {
    const b = this.view;
    return {
      left: b.left + 32,
      right: b.right - 32,
      top: Math.max(b.top + 70, b.controlsBottom + 30),
      bottom: H - 138 + this.y,
    };
  }

  fit(p: Point): Point {
    const b = this.lightBounds;
    return { x: clamp(p.x, b.left, b.right), y: clamp(p.y, b.top, b.bottom) };
  }

  follow(dt: number, root: Point, vx: number, lit: number, east: number, instant = false) {
    const { x, y } = root;
    // Open vertical tracking as the lantern wakes. Keep the horizon steady
    // on the crossing and ease back to horizontal travel beyond the vaults.
    const climbing = lit * ease((4450 - x) / 510);
    const altitude = clamp(y - 619, -1140, 850);
    const crossing = ease((x - 2130) / 625) * ease((895 - y) / 110) * ease((y - 390) / 225);
    const high = ease((x - 3510) / 320) * ease((340 - y) / 360);
    const aimY = mix(climbing * mix(altitude, 0, crossing), y - 536, high);
    this.y = mix(this.y, aimY, instant ? 1 : 1 - Math.exp(-dt * 7.5));

    // Ease both sockets into the crop before the player takes control of Wisp.
    // Wisp can then aim without moving the camera under the pointer.
    const track = x - 728 + vx * 0.19;
    const banks = clamp(
      track,
      prisms[0].socket.x + 55 - this.frame.right,
      prisms[1].socket.x - 55 - this.frame.left,
    );
    const focus =
      ease((100 - Math.abs(y - gap.floor)) / 100) *
      ease((x - prisms[0].x + 395) / 235) *
      ease((prisms[1].x + 245 - x) / 196);
    const dest = clamp(mix(track, banks, focus), 0, east - this.frame.right);
    this.x = instant ? dest : this.x + (dest - this.x) * (1 - Math.exp(-dt * 6.8));
  }
}
