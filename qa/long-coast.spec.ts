import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, test } from "@playwright/test";

const viewport = { width: 1280, height: 720 };
const web = process.env.COAST_URL;
test.use({
  channel: "chrome",
  viewport,
  offline: !web,
  video: process.env.COAST_VIDEO ? { mode: "on", size: viewport } : "off",
});

// Resume at the first fork after the sluice. Both permanent moves are learned,
// but the entire rest of the journey uses only the borrowed shapes.
const shore = {
  region: "coast",
  platform: 2,
  landing: "east-pier",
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
  ],
};

test("Jasmine lifts Shadow to the bell and a midair swap reaches the roost above the closed gate route", async ({
  page,
}) => {
  test.setTimeout(135000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("request", (request) => {
    if (!web && /^https?:/.test(request.url())) errors.push(request.url());
  });

  const canvas = page.locator("canvas");
  const check = (key: string, value: string | RegExp) =>
    expect(canvas).toHaveAttribute(`data-${key}`, value);
  const shot = (name: string) =>
    page.screenshot({ path: `output/playwright/long-${web ? "web" : "file"}-${name}.png` });
  const position = async () =>
    ((await canvas.getAttribute("data-position")) ?? "").split(",").map(Number);
  const press = (key: "Space" | "e" | "q" | "Tab" | "Escape") => page.keyboard.press(key);
  async function point(x: number, y: number) {
    const [, , , , cx, cy] = await position();
    const px = ((x - cx) * viewport.width) / 1672,
      py = ((y - cy) * viewport.height) / 941;
    expect(px).toBeGreaterThan(0);
    expect(px).toBeLessThan(viewport.width);
    expect(py).toBeGreaterThan(0);
    expect(py).toBeLessThan(viewport.height);
    await page.mouse.move(px, py);
  }
  async function take(form: string, x: number, y: number) {
    await point(x, y);
    await check("form", form);
    await page.mouse.down();
    await page.mouse.up();
    await check("held", form);
  }

  const cross = (target: number, sign: number) =>
    page.waitForFunction(
      ([target, sign]) => {
        const x = Number(document.querySelector("canvas")?.dataset.position?.split(",")[0]);
        return (x - target) * sign >= 0;
      },
      [target, sign],
      { timeout: 6500 },
    );
  async function land(id: string) {
    await check("landing", id);
    await check("grounded", "true");
    await check("recoveries", "0");
  }

  // Stop a little early. Crescent takes longer to brake while airborne.
  async function move(target: number, id: string, action: "walk" | "jump" | "draft" = "walk") {
    const [start] = await position();
    if (Math.abs(target - start) > 18) {
      const sign = Math.sign(target - start);
      const key = sign > 0 ? "d" : "a";
      await page.keyboard.down(key);
      try {
        if (action === "jump") {
          await press("Space");
          await check("grounded", "false");
        }
        if (action === "draft") {
          await cross(4450, sign);
          await check("grounded", "false");
          await check("discoveries", /\bdraft\b/);
          await shot("draft");
        }
        const brake = action === "jump" ? 45 : 28;
        await cross(target - sign * Math.min(brake, Math.abs(target - start) / 2), sign);
      } finally {
        await page.keyboard.up(key);
      }
    }
    await land(id);
    await page.waitForTimeout(280);
    const [at] = await position();
    expect(Math.abs(at - target), `${id} near ${target}`).toBeLessThan(72);
  }
  const jump = (target: number, id: string) => move(target, id, "jump");

  async function glide(west: boolean) {
    const sign = west ? -1 : 1;
    const key = west ? "a" : "d";
    const lip = west ? 6300 : 5670;
    await check("held", "moon");
    await check("reserve", "flower");
    // Keep Wisp away from the bloom before Q, so both flights require light.
    await page.mouse.move(west ? 865 : 315, 145);
    await page.keyboard.down(key);
    try {
      await cross(lip, sign);
      await press("Space");
      await check("grounded", "false");
      await cross(lip + sign * 135, sign);
      const [, height] = await position();
      expect(height).toBeLessThan(-505);
      await check("can-swap", "true");
      await press("q");
      await page.waitForFunction(
        () => {
          const c = document.querySelector("canvas")?.dataset;
          return c?.pending === "flower" && c.held === "moon" && c.grounded === "false";
        },
        undefined,
        { timeout: 1500 },
      );
      await check("held", "flower");
      await check("pending", "none");
      await check("reserve", "moon");
      await check("grounded", "false");
      await cross(lip + sign * 345, sign);
      if (west) await shot("glide");
      await cross(west ? 5560 : 6430, sign);
    } finally {
      await page.keyboard.up(key);
    }
    await land(west ? "roost" : "aqueduct");
    await page.waitForTimeout(350);
  }

  try {
    await page.goto(web ?? pathToFileURL(resolve("release", "Borrowed Shapes.html")).href);
    await check("phase", "free");
    await page.evaluate(
      (state) => localStorage.setItem("borrowed-shapes.archipelago.v1", JSON.stringify(state)),
      shore,
    );
    await page.reload();
    await land("east-pier");
    await take("flower", 3900, 451);
    await move(5060, "bell-tower", "draft");
    await check("held", "flower");
    await shot("arch");
    await press("e");
    await check("reserve", "flower");
    await press("Space");
    await check("chapter", "bell");
    await page.waitForTimeout(950);
    await move(5210, "bell-tower");
    await jump(5580, "ferry");
    await jump(6020, "windward");
    await take("moon", 5490, 275);
    await check("reserve", "flower");
    await move(6220, "windward");
    await jump(5940, "vine-stair");
    await jump(5600, "rain-catcher");
    await move(5660, "rain-catcher");
    await jump(5980, "upper-garden");
    await move(6050, "upper-garden");
    await jump(6460, "aqueduct");
    await check("discoveries", /\baqueduct\b/);
    await shot("aqueduct");

    await glide(true);
    await check("discoveries", /\broost\b/);
    await shot("roost");
    await page.reload();
    await land("roost");
    await check("held", "flower");
    await check("reserve", "moon");
    await check("discoveries", /\broost\b/);
    await press("q");
    await check("held", "moon");
    await move(5140, "roost");
    await jump(4780, "rookery");
    await move(4690, "rookery");
    await jump(4320, "night-sail");
    await jump(4100, "observatory");
    await check("discoveries", /\bobservatory\b/);
    await shot("observatory");
    await press("Tab");
    await expect(page.locator("#chart")).toBeVisible();
    await expect(page.locator('#islands [data-landing="observatory"]')).toBeVisible();
    await shot("chart");
    await press("Escape");

    await jump(4390, "night-sail");
    await jump(4780, "rookery");
    await move(4890, "rookery");
    await jump(5220, "roost");
    await glide(false);
    await press("q");
    await check("held", "moon");
    await move(6650, "aqueduct");
    await jump(7000, "sail");
    await shot("sail");
    await move(7075, "sail");
    await jump(7490, "cloud-meadow");
    await check("petals", "0");
    await move(7820, "cloud-meadow");
    await jump(8100, "lookout");
    await jump(8570, "ridge");
    await check("discoveries", /\bridge\b/);
    await check("gate", "closed");
    expect((await position())[0]).toBeGreaterThan(8490);
    await shot("ridge");
    await move(8770, "ridge");
    await jump(9070, "east-perch");
    await jump(9360, "way-down");
    await jump(9850, "lighthouse");
    await check("gate", "closed");
    await move(10070, "lighthouse");
    await point(10070, 121);
    await check("chapter", "beacon");
    await page.keyboard.down("d");
    try {
      await check("destination", "lighthouse");
    } finally {
      await page.keyboard.up("d");
    }
    await check("recoveries", "0");
    await check("chapter", "dawn");
    await shot("home");
    expect(errors).toEqual([]);
  } catch (error) {
    await shot("failure");
    console.error(await canvas.evaluate((c) => ({ ...c.dataset })), errors);
    throw error;
  }
});

test("opening guidance is optional and discovering a route needs no open hint panel", async ({
  page,
}) => {
  await page.goto(web ?? pathToFileURL(resolve("release", "Borrowed Shapes.html")).href);
  const canvas = page.locator("canvas");
  await expect(canvas).toHaveAttribute("data-phase", "free");
  await expect(page.locator("#hint")).toContainText("Free the swallow");
  await page.keyboard.press("h");
  const hints = page.getByText("Route hints", { exact: true });
  await expect(hints).toBeVisible();
  const advice = page.locator("#manual details").filter({ has: hints }).locator("dl");
  await expect(advice).toBeHidden();
  await page.locator("#guide-check").uncheck();
  await hints.click();
  await expect(advice).toBeVisible();
  await expect(advice).toContainText("Crescent");
  await page.screenshot({ path: `output/playwright/long-${web ? "web" : "file"}-help.png` });
  await page.keyboard.press("Escape");
  await expect(page.locator("#hint")).toBeEmpty();
  await page.mouse.click(409, 509);
  await expect(canvas).toHaveAttribute("data-held", "spoon");
  await expect(page.locator("#hint")).toBeEmpty();
  await expect(page.locator("#lower")).toBeVisible();
});
