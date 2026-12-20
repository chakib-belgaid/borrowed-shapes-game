import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, test } from "@playwright/test";

const web = process.env.COAST_URL;
test.use({ channel: "chrome", viewport: { width: 1672, height: 941 }, offline: !web });

test("the spoon hinge casts no strand and courtyard props lend their own silhouettes", async ({
  page,
}) => {
  const now = Date.now();
  await page.clock.install({ time: new Date(now) });
  await page.goto(web ?? pathToFileURL(resolve("release", "Borrowed Shapes.html")).href);
  const canvas = page.locator("canvas");
  await expect(canvas).toHaveAttribute("data-phase", "free");
  await page.clock.pauseAt(new Date(now + 10000));
  await expect(canvas).toHaveAttribute("data-control", "paired");
  await page.mouse.click(534, 665);
  await page.clock.runFor(450);
  await expect(canvas).toHaveAttribute("data-held", "spoon");
  // Raise the spoon to its stop, then fly Wisp just below the hinge.
  await page.keyboard.down("ArrowUp");
  await page.clock.runFor(720);
  await page.keyboard.up("ArrowUp");
  await page.keyboard.press("e");
  for (const [name, x, y] of [
    ["ink", 454, 795],
    ["spoon", 500, 628],
    ["cage", 612, 330],
    ["moon", 870, 246],
    ["flower", 1358, 550],
  ] as const) {
    await page.mouse.move(x, y);
    await page.clock.runFor(820);
    await page.screenshot({ path: `output/playwright/borrowed-${name}.png` });
    expect(await canvas.getAttribute("data-optic"), name).toBe("none");
    expect(await canvas.getAttribute("data-form"), name).toBe(name);
    expect(await canvas.getAttribute("data-position")).toMatch(/^720,762,/);
    expect(await canvas.getAttribute("data-held"), name).toBe("ink");
    if (name === "ink") continue;
    await page.mouse.click(x, y);
    await page.clock.runFor(250);
    await page.mouse.move(1575, 262);
    await page.clock.runFor(780);
    expect(await canvas.getAttribute("data-held")).toBe(name);
    expect(await canvas.getAttribute("data-form")).toBe(name);
    expect(await canvas.getAttribute("data-position")).toMatch(/^720,762,/);
    await page.mouse.click(1575, 262);
    await page.clock.runFor(350);
    expect(await canvas.getAttribute("data-held")).toBe("ink");
    expect(await canvas.getAttribute("data-form")).toBe("ink");
  }
});

test("Shadow keeps one head when Wisp grazes, lights and leaves the spoon", async ({ page }) => {
  const now = Date.now();
  await page.clock.install({ time: new Date(now) });
  await page.goto(web ?? pathToFileURL(resolve("release", "Borrowed Shapes.html")).href);
  const canvas = page.locator("canvas");
  await expect(canvas).toHaveAttribute("data-phase", "free");
  await page.clock.pauseAt(new Date(now + 10000));
  const pose = async (name: string) => {
    const ink = await canvas.evaluate((element) => {
      const c = element as HTMLCanvasElement;
      const ctx = c.getContext("2d");
      if (!ctx) throw Error("Canvas is unavailable");
      const [x, y] = (c.dataset.position ?? "").split(",").map(Number);
      // Sample above the feet. This piece of wall is blank beyond the resting head.
      const count = (dx: number, dy: number, w: number, h: number) => {
        const pixels = ctx.getImageData(x + dx, y + dy, w, h).data;
        let n = 0;
        for (let i = 0; i < pixels.length; i += 4)
          if (pixels[i] < 45 && pixels[i + 1] < 50 && pixels[i + 2] < 65) n++;
        return n;
      };
      return { home: count(-5, -52, 32, 20), beyond: count(60, -100, 130, 86) };
    });
    await page.screenshot({
      path: `output/playwright/spoon-${name}.png`,
      clip: { x: 330, y: 410, width: 800, height: 400 },
    });
    return ink;
  };
  await page.mouse.move(529, 584);
  await page.clock.runFor(720);
  await expect(canvas).toHaveAttribute("data-form", "ink");
  const idle = await pose("graze");
  expect.soft(idle.home).toBeGreaterThan(300);
  expect.soft(idle.beyond, "second head beside idle Shadow").toBeLessThan(10);

  await page.mouse.click(534, 665);
  await page.clock.runFor(175);
  await expect(canvas).toHaveAttribute("data-form", "spoon");
  const stretching = await pose("stretching");
  expect.soft(stretching.beyond).toBeGreaterThan(200);
  expect.soft(stretching.home, "old head as ink stretches").toBeLessThan(10);
  await page.clock.runFor(510);
  await page.mouse.move(529, 584);
  await page.clock.runFor(400);
  await expect(canvas).toHaveAttribute("data-held", "spoon");
  await page.keyboard.press("e");
  await page.clock.runFor(110);
  await expect(canvas).toHaveAttribute("data-form", "ink");
  const returning = await pose("return");
  expect.soft(returning.beyond).toBeGreaterThan(200);
  expect.soft(returning.home, "old head as ink recoils").toBeLessThan(10);
  await page.clock.runFor(400);
  const after = await pose("rest");
  expect(after.home).toBeGreaterThan(300);
  expect(after.beyond).toBeLessThan(10);
});

test("replacing or releasing a form during a jump keeps both controls active", async ({ page }) => {
  const now = Date.now();
  await page.clock.install({ time: new Date(now) });
  await page.goto(web ?? pathToFileURL(resolve("release", "Borrowed Shapes.html")).href);
  const canvas = page.locator("canvas");
  const badge = page.locator("#forms");
  const position = async () =>
    ((await canvas.getAttribute("data-position")) ?? "").split(",").map(Number);
  await expect(canvas).toHaveAttribute("data-phase", "free");
  await page.clock.pauseAt(new Date(now + 10000));
  await page.mouse.move(870, 246);
  await page.clock.runFor(450);
  await expect(badge).toHaveAttribute("data-state", "preview");
  await expect(page.locator("#formTrait")).toHaveText("High jump · Wide turns");
  await page.mouse.click(870, 246);
  await page.keyboard.down("d");
  await page.keyboard.press("Space");
  await page.clock.runFor(210);
  await expect(badge).toHaveAttribute("data-state", "held");
  await expect(canvas).toHaveAttribute("data-grounded", "false");
  const [x, y] = await position();
  await page.keyboard.press("r");
  await page.mouse.click(1358, 550);
  await page.clock.runFor(240);
  await expect(page.locator("#formTrait")).toHaveText("Glides · Drifts in air");
  await expect(canvas).toHaveAttribute("data-held", "flower");
  const [glide, height, wx] = await position();
  expect(glide).toBeGreaterThan(x + 50);
  expect(height).toBeLessThan(y);
  expect(wx).toBeGreaterThan(1300);
  await page.keyboard.press("e");
  await page.clock.runFor(230);
  await expect(badge).toHaveAttribute("data-state", "ink");
  expect((await position())[0]).toBeGreaterThan(glide + 50);
  await page.keyboard.up("d");
  await page.clock.runFor(950);
  await expect(canvas).toHaveAttribute("data-grounded", "true");
});
