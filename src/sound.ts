import type { Cue, Puzzle } from "./puzzle";
import { W, clamp, ease } from "./light";
import { Score } from "./score";
import { type Scene, sceneFor } from "./song";

const musicKey = "borrowed-shapes.music";

const notes: Record<Cue, number[]> = {
  leap: [392, 659, 988, 1318],
  dash: [233, 156, 98],
  ride: [392, 494, 659, 784],
  learn: [523, 659, 784, 1046, 1174, 1568],
  shatter: [1174, 1479, 1760, 2349],
  lantern: [330, 494, 660, 988],
  bell: [196, 392, 466.16, 588.9, 795, 984, 1330],
  bloom: [880, 1109, 1318],
  beacon: [294, 440, 587, 740, 880, 1175],
  join: [392, 659, 784, 1175],
  fit: [1318, 988, 784],
  jump: [392, 587],
  land: [154],
  fall: [510, 392, 262],
  gate: [330, 494, 660, 988],
  finish: [392, 494, 587, 784, 988, 1175],
  wind: [392, 587, 784],
  bind: [440, 659, 988],
  turn: [570, 894],
  tap: [178],
  catch: [988, 1480],
  withdraw: [554, 440],
  unlock: [660, 880, 1109, 1320],
  flight: [1175, 1760, 1568],
  settle: [659, 988, 1320, 1760],
  release: [440, 330],
  moon: [554, 830, 1109, 1661],
  flower: [659, 988, 1318, 1480],
  cage: [493, 740, 988, 1244],
  borrow: [587, 880, 1175],
};

export class Sound {
  private audio?: AudioContext;
  private surf?: GainNode;
  private wash?: BiquadFilterNode;
  private pad?: GainNode;
  private pan?: StereoPannerNode;
  private lastTone = -4;
  private lastScene = -1;
  private paused = false;
  private music?: Score;
  score: Scene = "courtyard";
  musicMuted = false;
  muted = false;
  constructor() {
    try {
      this.musicMuted = localStorage.getItem(musicKey) === "off";
    } catch {
      // Storage can be disabled for the standalone file.
    }
  }
  reset() {
    this.music?.reset();
    this.score = "courtyard";
    this.lastTone = -4;
  }
  toggleMusic() {
    this.musicMuted = !this.musicMuted;
    if (this.musicMuted) this.music?.reset();
    else this.start();
    try {
      localStorage.setItem(musicKey, this.musicMuted ? "off" : "on");
    } catch {
      // Keep the preference for this play session.
    }
  }
  start() {
    if (this.muted || this.paused || !window.AudioContext) return;
    if (!this.audio) {
      const ctx = new AudioContext();
      this.audio = ctx;
      // Loop a quiet filtered wash. The tide envelope is driven by the scene.
      const noise = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const waves = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter(),
        surf = ctx.createGain();
      this.surf = surf;
      this.wash = filter;
      waves.buffer = noise;
      waves.loop = true;
      filter.type = "bandpass";
      filter.frequency.value = 570;
      filter.Q.value = 0.54;
      surf.gain.value = 0;
      waves.connect(filter).connect(surf).connect(ctx.destination);
      waves.start();
      const pad = ctx.createGain(),
        pan = ctx.createStereoPanner();
      this.pan = pan;
      this.pad = pad;
      pad.gain.value = 0;
      pad.connect(pan).connect(ctx.destination);
      for (const f of [146.83, 220, 293.92, 440.24]) {
        const tone = ctx.createOscillator();
        tone.frequency.value = f;
        tone.connect(pad);
        tone.start();
      }
    }
    if (this.audio.state === "suspended") void this.audio.resume();
  }
  toggle() {
    this.muted = !this.muted;
    if (!this.muted) {
      this.start();
      this.play("turn");
    } else if (this.audio) void this.audio.suspend();
  }
  pause(value: boolean) {
    this.paused = value;
    if (value && this.audio) void this.audio.suspend();
    if (!value && this.audio && !this.muted) void this.audio.resume();
  }
  update(p: Puzzle) {
    this.score = sceneFor(p);
    const ctx = this.audio;
    if (!ctx || this.muted || this.paused || ctx.currentTime - this.lastScene < 0.08) return;
    const now = ctx.currentTime;
    this.lastScene = now;
    if (!this.musicMuted) {
      this.music ??= new Score(ctx);
      this.music.update(this.score);
    }
    const coast = p.root.x < 1550 ? clamp(1 - p.wisp.x / 920, 0, 1) : p.pair.riding ? 1 : 0.68;
    // The same wash opens into wind above the quay and resonates under the vaults.
    const height = p.root.y;
    const wind = ease((550 - height) / 760);
    const vault = ease((height - 820) / 590);
    const gust = Math.sin(p.time * 0.72) * Math.cos(p.time * 0.3);
    this.wash?.frequency.setTargetAtTime(570 + wind * (560 + 230 * gust) - vault * 372, now, 0.4);
    this.wash?.Q.setTargetAtTime(0.54 + wind * 0.45 + vault * 0.95, now, 0.4);
    this.surf?.gain.setTargetAtTime(
      (0.041 + 0.084 * coast) * (0.64 + 0.36 * Math.sin(p.time * 0.91)) * (1 - 0.3 * wind),
      now,
      0.28,
    );
    this.pad?.gain.setTargetAtTime(
      (this.musicMuted ? 1 : 0.24) *
        (0.004 +
          0.003 * Math.cos(p.time * 0.55) +
          0.013 * p.weights.moon +
          0.007 * p.weights.flower +
          0.002 * vault),
      now,
      0.45,
    );
    this.pan?.pan.setTargetAtTime(
      clamp((p.wisp.x - p.pair.camera) / (W / 2) - 1, -1, 1) * 0.65,
      now,
      0.18,
    );
  }
  play(cue: Cue) {
    const ctx = this.audio;
    if (!ctx || this.muted || this.paused) return;
    // Let the whistle carry the reunion. The old chimes remain as cues
    // for players who keep effects on but turn the score off.
    if (!this.musicMuted && (cue === "beacon" || cue === "finish")) return;
    const prop = ["cage", "moon", "flower", "bind"].includes(cue);
    const click = cue === "borrow" || cue === "release";
    if (prop && ctx.currentTime - this.lastTone < 0.36) return;
    if (prop) this.lastTone = ctx.currentTime;
    const bell = cue === "bell";
    const duration = bell
      ? 4.8
      : cue === "beacon"
        ? 2.9
        : cue === "turn" || cue === "tap" || cue === "land"
          ? 0.19
          : cue === "flight" || cue === "jump" || click
            ? 0.28
            : prop
              ? 0.8
              : 1.04;
    for (const [index, n] of notes[cue].entries()) {
      const start =
        ctx.currentTime +
        index *
          (bell
            ? 0.001
            : cue === "settle" || prop || cue === "beacon" || cue === "finish"
              ? 0.16
              : 0.072);
      const osc = ctx.createOscillator(),
        gain = ctx.createGain();
      osc.frequency.setValueAtTime(n, start);
      if (cue === "jump") osc.frequency.exponentialRampToValueAtTime(n * 1.35, start + 0.12);
      if (cue === "flight") osc.frequency.exponentialRampToValueAtTime(n * 1.35, start + 0.085);
      if (cue === "turn") osc.frequency.exponentialRampToValueAtTime(n * 0.87, start + 0.13);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(
        bell ? 0.12 / (1 + index) : cue === "tap" ? 0.084 : prop ? 0.016 : 0.046,
        start + 0.009,
      );
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.01);
    }
  }
}
