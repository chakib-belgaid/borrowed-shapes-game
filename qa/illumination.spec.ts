import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, test } from "@playwright/test";
import { props } from "../src/light";

const web = process.env.COAST_URL;
const url = web ?? pathToFileURL(resolve("release", "Borrowed Shapes.html")).href;
const shot = (name: string) => `output/playwright/light-${web ? "web" : "file"}-${name}.png`;
test.use({ channel: "chrome", viewport: { width: 1672, height: 941 }, offline: !web });

test("click and Q only change Shadow when Wisp illuminates the requested object", async ({ page }) => {
  const now = Date.now();
  await page.clock.install({ time: new Date(now) });
  await page.goto(url);
  const canvas = page.locator("canvas");
  await expect(canvas).toHaveAttribute("data-phase", "free");
  await page.clock.pauseAt(new Date(now + 10000));
  const read = () =>
    canvas.evaluate((c) => {
      const { position, held, pending, reserve } = c.dataset;
      const [x, y, wx, wy] = (position ?? "").split(",").map(Number);
      return { x, y, wx, wy, held, pending, reserve };
    });

  // The target stays beyond the ray to Shadow until Wisp reaches the object.
  async function fly(to: "flower" | "moon", via: "click" | "q", capture?: string) {
    const target = props[to];
    const distance = (at: { wx: number; wy: number }) => Math.hypot(at.wx - target.x, at.wy - target.y);
    const start = await read();
    if (via === "q") {
      expect(start.reserve).toBe(to);
      await expect(canvas).toHaveAttribute("data-can-swap", "true");
      await page.keyboard.press("q");
    } else {
      await page.mouse.click(target.x, target.y);
    }
    await page.clock.runFor(64);
    const flying = await read();
    expect(distance(flying)).toBeLessThan(distance(start) - 60);
    expect(distance(flying)).toBeGreaterThan(target.r * 2);
    expect(flying).toMatchObject({ held: start.held, pending: to, reserve: start.reserve });
    await expect(page.locator("#hint")).toHaveText(
      to === "moon" ? "Lighting Crescent…" : "Lighting Jasmine…",
    );
    if (via === "q") {
      await expect(page.locator("#formName")).toHaveText("Crescent");
      await expect(page.locator("#swap")).toHaveAttribute("data-light", "flying");
    }
    if (capture) await page.screenshot({ path: shot(capture) });
    for (let i = 0; i < 50; i++) {
      await page.clock.runFor(16);
      const frame = await read();
      expect([frame.x, frame.y]).toEqual([start.x, start.y]);
      if (frame.held === to) {
        expect(distance(frame)).toBeLessThanOrEqual(target.r * 1.3 + 1);
        expect(frame.pending).toBe("none");
        await page.clock.runFor(350);
        await expect(canvas).toHaveAttribute("data-held", to);
        return;
      }
      expect(frame).toMatchObject({ held: start.held, pending: to, reserve: start.reserve });
    }
    throw Error(`Wisp never reached ${to} after ${via}`);
  }
  await fly("flower", "click", "first-flight");
  await fly("moon", "click");
  await fly("flower", "q", "recall-flight");
  await expect(canvas).toHaveAttribute("data-reserve", "moon");
  await page.keyboard.press("e");
  await page.clock.runFor(100);
  await expect(canvas).toHaveAttribute("data-held", "ink");
  await expect(canvas).toHaveAttribute("data-pending", "none");

  // Send Wisp away first, then cancel its return before reaching the bloom.
  await page.mouse.move(188, 310);
  await page.clock.runFor(600);
  await page.keyboard.press("q");
  await page.clock.runFor(80);
  await expect(canvas).toHaveAttribute("data-pending", "flower");
  await page.keyboard.press("e");
  await page.clock.runFor(800);
  await expect(canvas).toHaveAttribute("data-held", "ink");
  await expect(canvas).toHaveAttribute("data-pending", "none");
  await expect(canvas).toHaveAttribute("data-reserve", "flower");

  // A parked pointer must not restart a trip after E.
  await page.mouse.click(props.flower.x, props.flower.y);
  await page.clock.runFor(64);
  await expect(canvas).toHaveAttribute("data-pending", "flower");
  await page.keyboard.press("e");
  await page.clock.runFor(32);
  const stopped = await read();
  await page.clock.runFor(700);
  expect(await read()).toEqual(stopped);
  await expect(canvas).toHaveAttribute("data-form", "ink");
  await expect(canvas).toHaveAttribute("data-pending", "none");
});

test("the aqueduct cannot lend a distant Cage to either Crescent or Ink", async ({ page }) => {
  await page.goto(url);
  const canvas = page.locator("canvas");
  await expect(canvas).toHaveAttribute("data-phase", "free");
  for (const held of ["moon", "ink"]) {
    await page.evaluate(
      (form) =>
        localStorage.setItem(
          "borrowed-shapes.archipelago.v1",
          JSON.stringify({
            region: "coast",
            platform: 15,
            landing: "aqueduct",
            petals: 0,
            broken: ["glass"],
            pages: [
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
            ],
            held: form === "ink" ? undefined : form,
            reserve: "cage",
          }),
        ),
      held,
    );
    await page.reload();
    await expect(canvas).toHaveAttribute("data-landing", "aqueduct");
    await expect(canvas).toHaveAttribute("data-held", held);
    await expect(canvas).toHaveAttribute("data-reserve", "cage");
    await expect(canvas).toHaveAttribute("data-can-swap", "false");
    await expect(canvas).toHaveAttribute("data-missing", "none");
    await expect(page.locator("#swap")).toHaveAttribute("data-light", "away");
    const before = await canvas.getAttribute("data-position");
    await page.keyboard.press("q");
    await expect(canvas).toHaveAttribute("data-missing", "cage");
    await expect(canvas).toHaveAttribute("data-pending", "none");
    const hint = page.locator("#hint");
    await expect(hint).toBeVisible();
    await expect(hint).toHaveText(/No cage in sight/i);
    await page.waitForTimeout(300);
    await page.screenshot({ path: shot(`missing-${held}`) });
    await expect(canvas).toHaveAttribute("data-held", held);
    await expect(canvas).toHaveAttribute("data-position", before ?? "");
    await expect(canvas).toHaveAttribute("data-reserve", "cage");
  }
});
