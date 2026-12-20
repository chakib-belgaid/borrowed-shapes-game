import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, test } from "@playwright/test";

const web = process.env.COAST_URL;
test.use({ channel: "chrome", viewport: { width: 1280, height: 720 }, offline: !web });

// This is the data written by 0.1.9 after entering the cistern from the quay.
// Keep it independent of the current serializer so it exercises the old format.
const slot = "borrowed-shapes.archipelago.v1";
const legacy = {
  region: "cistern",
  platform: 1,
  pages: ["start", "dark", "flight", "quay", "lantern", "cistern"],
  petals: 0,
  broken: [],
};

test("a legacy save restores Shadow aboard the moving Star Cistern raft", async ({ page }) => {
  const canvas = page.locator("canvas");
  const position = async () =>
    ((await canvas.getAttribute("data-position")) ?? "").split(",").map(Number);
  const shot = (name: string) =>
    page.screenshot({ path: `output/playwright/${web ? "web" : "file"}-raft-${name}.png` });
  async function reloadRaft() {
    await page.reload();
    await expect(canvas).toHaveAttribute("data-region", "cistern");
    await expect(canvas).toHaveAttribute("data-platform", "1");
    await expect(canvas).toHaveAttribute("data-grounded", "true");
    await expect(canvas).toHaveAttribute("data-control", "paired");
    await expect(canvas).toHaveAttribute("data-chapter", "cistern");
  }
  async function checkChart() {
    await page.keyboard.press("Tab");
    const raft = page.locator('#islands [data-landing="star-raft"]');
    await expect(raft).toBeVisible();
    await expect(page.locator('#islands [data-here="cistern"]')).toBeVisible();
    const [mapX, mapY] = await raft.evaluate((node) => {
      const matrix = (node as SVGGElement).transform.baseVal.getItem(0).matrix;
      return [matrix.e, matrix.f];
    });
    const [feetX, feetY] = await position();
    // Invert the chart projection. World coordinates on the canvas are rounded.
    expect(Math.abs((mapX - 24) / 0.11 - feetX)).toBeLessThan(0.6);
    expect(Math.abs(762 + ((mapY - 220) * 658) / 165 - feetY)).toBeLessThan(0.6);
    await expect(canvas).toHaveAttribute("data-recoveries", "0");
  }

  await page.goto(web ?? pathToFileURL(resolve("release", "Borrowed Shapes.html")).href);
  await expect(canvas).toHaveAttribute("data-phase", "free");
  try {
    await page.evaluate(({ key, data }) => localStorage.setItem(key, JSON.stringify(data)), {
      key: slot,
      data: legacy,
    });
    await reloadRaft();
    const upgraded = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "null"), slot);
    expect(upgraded).toMatchObject({ landing: "star-raft", pages: legacy.pages });

    const [startX] = await position();
    // Wisp follows the pointer while the raft continues carrying Shadow.
    const [, , , wispY] = await position();
    await page.mouse.move(945, 172);
    await expect.poll(async () => (await position())[3]).toBeLessThan(wispY - 170);
    await expect.poll(async () => Math.abs((await position())[0] - startX)).toBeGreaterThan(12);
    await expect(canvas).toHaveAttribute("data-grounded", "true");
    await expect(canvas).toHaveAttribute("data-platform", "1");
    await expect(canvas).toHaveAttribute("data-held", "ink");
    await shot("play");
    // Check an off-center phase so a static map cannot pass at the rest position.
    await page.waitForFunction(
      (initial) => {
        const state = document.querySelector("canvas")?.dataset;
        const [x, y] = (state?.position ?? "").split(",").map(Number);
        return (
          state?.grounded === "true" &&
          Math.abs(x - initial) >= 16 &&
          Math.abs(x - 2200) > 15 &&
          Math.abs(y - 1005) >= 2
        );
      },
      startX,
      { timeout: 8000 },
    );
    await checkChart();
    await shot("chart");
    const [pausedX] = await position();
    await page.keyboard.press("Escape");
    await expect(page.locator("#chart")).toBeHidden();
    await expect(canvas).toHaveAttribute("data-control", "paired");
    await expect.poll(async () => Math.abs((await position())[0] - pausedX)).toBeGreaterThan(12);

    // Reopen the upgraded save and compare the actual centered landing again.
    await reloadRaft();
    await checkChart();
  } finally {
    await page.evaluate((key) => localStorage.removeItem(key), slot);
  }
});
