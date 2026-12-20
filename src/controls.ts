import type { Puzzle } from "./puzzle";
import type { Stage } from "./stage";
import { type Point, clamp } from "./light";

const directions: Record<string, Point> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  KeyW: { x: 0, y: -1 },
  KeyS: { x: 0, y: 1 },
  KeyA: { x: -1, y: 0 },
  KeyD: { x: 1, y: 0 },
};

type Actions = {
  game: () => Puzzle;
  start: () => void;
  paused: () => boolean;
  help: () => void;
  chart: () => void;
  restart: () => void;
  volume: () => void;
  hide: () => void;
};

export function controls(stage: Stage, actions: Actions) {
  const { canvas } = stage;
  const get = (id: string) => document.getElementById(id) as HTMLElement;
  const stick = get("stick"),
    knob = get("knob");
  const keys = new Set<string>();
  let cursor: Point | undefined;
  let finger: { id: number; x: number; y: number; moved: boolean } | undefined;
  let thumb: number | undefined;
  let axisX = 0,
    axisY = 0;
  let tilt: { id: number; sign: number; delay: number } | undefined;

  // Screen coordinates stay under the pointer as the camera scrolls.
  function aim(at: Point) {
    const game = actions.game();
    const world = { x: at.x + game.pair.camera, y: at.y + game.pair.cameraY };
    game.aim(world);
    return world;
  }
  canvas.onpointerdown = (e) => {
    if (e.button !== 0 || finger || actions.game().pair.finished) return;
    e.preventDefault();
    actions.start();
    cursor = stage.world(e);
    const at = aim(cursor);
    if (e.pointerType === "mouse") actions.game().borrow(at);
    else {
      finger = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
      canvas.setPointerCapture(e.pointerId);
    }
  };
  canvas.onpointermove = (e) => {
    if (finger) {
      if (e.pointerId !== finger.id) return;
      if (Math.hypot(e.clientX - finger.x, e.clientY - finger.y) > 6) finger.moved = true;
    } else if (e.pointerType !== "mouse") return;
    cursor = stage.world(e);
  };
  canvas.onpointerleave = (e) => {
    if (!finger && e.pointerType === "mouse") cursor = undefined;
  };
  function endAim(e: PointerEvent) {
    if (finger?.id !== e.pointerId) return;
    if (e.type === "pointerup") {
      const at = aim(stage.world(e));
      if (!finger.moved) actions.game().borrow(at);
    }
    cursor = undefined;
    finger = undefined;
  }
  canvas.onpointerup = canvas.onlostpointercapture = canvas.onpointercancel = endAim;
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (!actions.game().working || e.ctrlKey) return;
      e.preventDefault();
      actions.game().rollBy(e.deltaY * (e.deltaMode === 0 ? 0.004 : 0.1));
    },
    { passive: false },
  );

  function steer(e: PointerEvent) {
    if (thumb !== e.pointerId) return;
    const rect = stick.getBoundingClientRect();
    const x = e.clientX - rect.x - rect.width / 2,
      y = e.clientY - rect.y - rect.height / 2;
    const range = rect.width * 0.31;
    const scale = Math.max(range, Math.hypot(x, y));
    const axis = (v: number) => Math.sign(v) * clamp((Math.abs(v) / range - 0.18) / 0.68, 0, 1);
    axisX = axis(x);
    axisY = axis(y);
    knob.style.transform = `translate(${(x * range) / scale}px,${(y * range) / scale}px)`;
  }
  function stopStick() {
    thumb = undefined;
    axisX = axisY = 0;
    knob.style.transform = "";
  }
  stick.onpointerdown = (e) => {
    if (thumb !== undefined || e.button !== 0) return;
    e.preventDefault();
    actions.start();
    thumb = e.pointerId;
    stick.setPointerCapture(e.pointerId);
    steer(e);
  };
  stick.onpointermove = steer;
  stick.onpointerup =
    stick.onlostpointercapture =
    stick.onpointercancel =
      (e) => {
        if (thumb === e.pointerId) stopStick();
      };

  function bind(id: string, act: (p: Puzzle) => void, tiltSign = 0) {
    const button = get(id);
    const invoke = () => {
      actions.start();
      act(actions.game());
    };
    button.onpointerdown = (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      invoke();
      if (tiltSign) {
        tilt = { id: e.pointerId, sign: tiltSign, delay: 0.32 };
        button.setPointerCapture(e.pointerId);
      }
    };
    button.onpointerup =
      button.onpointercancel =
      button.onlostpointercapture =
        (e) => {
          if (tilt?.id === e.pointerId) tilt = undefined;
        };
    // Keyboard and assistive activation have no preceding pointerdown.
    button.onclick = (e) => {
      if (e.detail === 0) invoke();
    };
  }
  bind("jump", (p) => p.pair.jump());
  bind("dash", (p) => p.pair.technique("dash"));
  bind("leap", (p) => p.pair.technique("leap"));
  bind("drop", (p) => p.pair.drop());
  bind("turn", (p) => p.turn());
  function release(p: Puzzle) {
    if (p.pending) cursor = undefined;
    p.release();
  }
  bind("release", release);
  function recall(p: Puzzle) {
    if (p.swap()) cursor = undefined;
  }
  bind("swap", recall);
  bind("lower", (p) => p.tilt(0.32), 1);
  bind("raise", (p) => p.tilt(-0.24), -1);

  function clear() {
    keys.clear();
    finger = cursor = tilt = undefined;
    stopStick();
    actions.game().pair.stop();
  }
  window.addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.code === "KeyH" && !e.repeat) {
      actions.help();
      return;
    }
    if (actions.paused()) return;
    if (e.code === "Tab" && e.target === canvas) {
      e.preventDefault();
      if (!e.repeat) actions.chart();
      return;
    }
    if (e.target instanceof HTMLButtonElement && e.code === "Space") return;
    const p = actions.game();
    const dir = directions[e.code];
    if (dir) {
      e.preventDefault();
      if (e.repeat) return;
      actions.start();
      keys.add(e.code);
      if (dir.y && p.working) p.tilt(dir.y * 0.041);
      else if (dir.y < 0) p.pair.jump();
      else if (dir.y > 0) p.pair.drop();
      return;
    }
    if (e.code === "Space") e.preventDefault();
    if (e.repeat) return;
    switch (e.code) {
      case "KeyC":
        actions.start();
        p.pair.technique("leap");
        break;
      case "KeyX":
        actions.start();
        p.pair.technique("dash");
        break;
      case "KeyE":
        actions.start();
        release(p);
        break;
      case "KeyQ":
        actions.start();
        recall(p);
        break;
      case "Space":
        actions.start();
        if (p.working) p.turn();
        else p.pair.jump();
        break;
      case "KeyM":
        actions.volume();
        break;
      case "KeyR":
        if (e.shiftKey) actions.restart();
        break;
      case "Escape":
        clear();
        break;
      case "KeyI":
        actions.hide();
        break;
    }
  });
  window.addEventListener("keyup", (e) => keys.delete(e.code));
  window.addEventListener("blur", clear);

  function update(dt: number) {
    const p = actions.game();
    if (cursor && !p.pending) aim(cursor);
    let x = axisX,
      y = axisY;
    for (const key of keys) {
      x += directions[key].x;
      y += directions[key].y;
    }
    p.pair.walk(x);
    if (tilt) {
      tilt.delay -= dt;
      if (tilt.delay < 0) y += tilt.sign;
    }
    if (y && p.working) p.tilt(dt * clamp(y, -1, 1) * 0.68);
  }
  return { update, clear };
}
