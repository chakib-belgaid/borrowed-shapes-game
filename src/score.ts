import { Ensemble } from "./instruments";
import { type Scene, arrange, bar, eighth, whistleCall } from "./song";

// Time is measured by the audio clock. A suspended tab cannot accumulate
// missed bars, and long frames never produce a burst of overdue notes.
export class Conductor {
  private scene?: Scene;
  private next = 0;
  private verse = 0;
  private answerAt = 0;

  advance(wanted: Scene, now: number) {
    // The light and Shadow may reach the keeper on the very same frame.
    // Always leave a full measure for her call before playing the reply.
    const scene =
      wanted === "home" && this.scene !== "home" && this.scene !== "beacon" ? "beacon" : wanted;
    const change = scene !== this.scene;
    if (change) {
      this.verse = 0;
      const lead = now + 0.045;
      if (scene === "home") this.next = Math.max(lead, this.answerAt);
      else if (this.scene && scene !== "beacon" && this.next > lead)
        this.next = lead + ((this.next - lead) % eighth);
      else this.next = lead;
      this.scene = scene;
    }
    if (this.next > now + 0.24) return;
    const at = Math.max(this.next, now + 0.015);
    this.next = at + bar;
    if (scene === "beacon") {
      // Let the player take their time on the steps. Call again across the water.
      this.answerAt = this.next;
      this.next += 2 * bar;
      return { scene, at, notes: whistleCall() };
    }
    return { scene, at, notes: arrange(scene, this.verse++) };
  }
}

export class Score {
  private instruments: Ensemble;
  private conductor = new Conductor();
  private active?: { scene: Scene; channel: GainNode };

  constructor(private context: BaseAudioContext) {
    this.instruments = new Ensemble(context);
  }
  private fade(at: number) {
    this.active?.channel.gain.setTargetAtTime(0, at, 0.09);
    this.active = undefined;
  }
  reset() {
    this.fade(this.context.currentTime);
    this.conductor = new Conductor();
  }
  update(scene: Scene, now = this.context.currentTime) {
    const phrase = this.conductor.advance(scene, now);
    if (!phrase) return;
    if (phrase.scene !== this.active?.scene) {
      this.fade(Math.max(now, phrase.at - 0.1));
      this.active = { scene: phrase.scene, channel: this.instruments.part() };
    }
    for (const note of phrase.notes)
      this.instruments.play(this.active.channel, note, phrase.at + note.at);
  }
}
