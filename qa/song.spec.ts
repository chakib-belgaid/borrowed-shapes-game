import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, test } from "@playwright/test";
import { slot } from "../src/checkpoint";
import { journalText, type Page, pageText } from "../src/story";

const web = process.env.COAST_URL;
const url = web ?? pathToFileURL(resolve("release", "Borrowed Shapes.html")).href;
const shot = (name: string) => `output/playwright/song-${web ? "web" : "file"}-${name}.png`;
test.use({ channel: "chrome", viewport: { width: 1440, height: 810 }, offline: !web });

declare global {
  interface Window {
    readMix(): { state?: AudioContextState; music: boolean; waves: boolean };
  }
}

// Listen in parallel at the final gains. Keep the game's real audio path and clock intact.
// The tide is a loop, the score uses sampled notes, and oscillator effects count as neither.
function observeMix() {
  const inputs = new Map<AudioNode, AudioNode[]>();
  const taps = new Map<GainNode, AnalyserNode>();
  AudioNode.prototype.connect = new Proxy(AudioNode.prototype.connect, {
    apply(connect, node: AudioNode, args) {
      const result = Reflect.apply(connect, node, args);
      const [to] = args;
      if (to instanceof AudioNode) inputs.set(to, [...(inputs.get(to) ?? []), node]);
      if (node instanceof GainNode && to instanceof AudioDestinationNode) {
        const tap = node.context.createAnalyser();
        tap.fftSize = 32768;
        Reflect.apply(connect, node, [tap]);
        taps.set(node, tap);
      }
      return result;
    },
  });
  const samples = new Float32Array(32768);
  window.readMix = () => {
    let music = false;
    let waves = false;
    let state: AudioContextState | undefined;
    for (const [gain, tap] of taps) {
      state = gain.context.state;
      tap.getFloatTimeDomainData(samples);
      if (!samples.some((value) => Math.abs(value) > 0.0001)) continue;
      const upstream = new Set<AudioNode>([gain]);
      for (const node of upstream) {
        for (const source of inputs.get(node) ?? []) upstream.add(source);
        if (node instanceof AudioBufferSourceNode) {
          if (node.loop) waves = true;
          else music = true;
        }
      }
    }
    return { state, music, waves };
  };
}

test("music can go quiet without muting the tide, and M still suspends everything", async ({ page }) => {
  await page.addInitScript(observeMix);
  await page.goto(url);
  const canvas = page.locator("canvas");
  const music = page.locator("#music");
  const sound = page.locator("#sound");
  const mix = () => page.evaluate(() => window.readMix());
  async function preference(enabled: boolean) {
    await expect(music).toHaveAttribute("aria-pressed", String(enabled));
    await expect(canvas).toHaveAttribute("data-music", enabled ? "on" : "off");
  }
  async function playing(enabled: boolean) {
    await expect.poll(mix, { timeout: 8000 }).toEqual({ state: "running", waves: true, music: enabled });
  }

  await expect(canvas).toHaveAttribute("data-phase", "free");
  await preference(true);
  await page.keyboard.press("a");
  await playing(true);
  await music.click();
  await preference(false);
  await expect(sound).toHaveAttribute("aria-pressed", "true");
  await playing(false);
  await page.keyboard.press("m");
  await expect(sound).toHaveAttribute("aria-pressed", "false");
  await expect.poll(async () => (await mix()).state).toBe("suspended");
  await page.keyboard.press("m");
  await expect(sound).toHaveAttribute("aria-pressed", "true");
  await preference(false);
  await playing(false);

  await page.reload();
  await preference(false);
  await page.keyboard.press("d");
  await playing(false);
  await music.click();
  await preference(true);
  await playing(true);
  await page.reload();
  await preference(true);
});

test("the silent opening and restored sky journal tell the keeper’s story", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(url);
  const canvas = page.locator("canvas");
  await expect(canvas).toHaveAttribute("data-score", "courtyard");
  await page.keyboard.press("m");
  await expect(page.locator("#sound")).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator("#place")).toHaveText("The Keeper’s Song");
  const line = page.locator("#story-line");
  await expect(line).toBeVisible();
  await expect(line).toHaveText("Every evening I whistled three notes.");
  await page.screenshot({ path: shot("opening") });
  await expect(line).toHaveText("You always whistled the fourth.", { timeout: 12000 });
  await expect(line).toBeVisible();

  const pages: Page[] = [
    "start",
    "dark",
    "flight",
    "quay",
    "lantern",
    "cistern",
    "dash",
    "well",
    "roofs",
    "leap",
    "loft",
    "breach",
    "towers",
    "bell",
    "garden",
    "aqueduct",
  ];
  const checkpoint = {
    region: "coast",
    platform: 15,
    landing: "aqueduct",
    petals: 0,
    broken: ["glass"],
    pages,
  };
  await page.evaluate(({ slot, checkpoint }) => localStorage.setItem(slot, JSON.stringify(checkpoint)), {
    slot,
    checkpoint,
  });
  await page.reload();
  await expect(canvas).toHaveAttribute("data-landing", "aqueduct");
  await expect(canvas).toHaveAttribute("data-score", "sky");
  await expect(canvas).toHaveAttribute("data-discoveries", pages.join(" "));
  await page.keyboard.press("h");
  await page.getByText("Journey so far", { exact: true }).click();
  await expect(page.locator("#song-title")).toBeVisible();
  const entries = page.locator("#journal li");
  await expect(entries.locator("strong")).toHaveText(pages.map((key) => pageText(key)[0]));
  await expect(entries.locator("em")).toHaveText(pages.map((key) => pageText(key)[1]));
  await expect(entries.locator("p")).toHaveText(pages.map(journalText));
  for (const key of ["roofs", "aqueduct"] as const) {
    const entry = entries.nth(pages.indexOf(key));
    await entry.scrollIntoViewIfNeeded();
    await expect(entry).toBeInViewport({ ratio: 0.99 });
    await expect(entry.locator("p")).toBeVisible();
    await page.screenshot({ path: shot(key) });
  }
});
