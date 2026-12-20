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

for (const first of ["roofs", "cistern"])
  test(`from a locked courtyard to the keeper with ${first} first`, async ({ page }) => {
    test.setTimeout(180000);
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("request", (req) => {
      if (!web && /^https?:/.test(req.url())) errors.push(req.url());
    });
    const canvas = page.locator("canvas");
    const check = (key: string, value: string) => expect(canvas).toHaveAttribute(`data-${key}`, value);
    const position = async () =>
      ((await canvas.getAttribute("data-position")) ?? "").split(",").map(Number);
    const shot = async (name: string) =>
      page.screenshot({ path: `output/playwright/${web ? "web" : "file"}-${first}-${name}.png` });
    const key = (value: string) => page.keyboard.press(value);
    const fly = async (x: number, y: number) => {
      const [, , , , scroll, dy] = await position();
      const px = ((x - scroll) * viewport.width) / 1672;
      const py = ((y - dy) * viewport.height) / 941;
      expect(px).toBeGreaterThan(0);
      expect(px).toBeLessThan(viewport.width);
      expect(py).toBeGreaterThan(0);
      expect(py).toBeLessThan(viewport.height);
      await page.mouse.move(px, py);
    };
    const approach = (target: number, sign = 1) =>
      page.waitForFunction(
        ({ target, sign }) => {
          const x = Number(document.querySelector("canvas")?.dataset.position?.split(",")[0]);
          return (x - target) * sign >= 0;
        },
        { target, sign },
        { timeout: 6500 },
      );
    async function move(x: number, i: number, jump = false, arc?: string) {
      const [from] = await position();
      const sign = Math.sign(x - from);
      if (jump || Math.abs(x - from) > 18) {
        const direction = sign > 0 ? "d" : "a";
        // Start coasting a little early. Ink carries farther in the air and
        // the heavy cage has a shorter stopping distance on stone.
        const brake = (await canvas.getAttribute("data-held")) === "cage" ? 11 : jump ? 35 : 28;
        await page.keyboard.down(direction);
        try {
          if (jump) {
            await key("Space");
            await check("grounded", "false");
            if (arc) {
              await page.waitForTimeout(arc === "moon" ? 440 : 225);
              await shot(arc);
            }
          }
          if (arc === "wind") {
            await approach(6700);
            await shot("wind");
          }
          await approach(x - sign * Math.min(brake, Math.abs(x - from) / 2), sign);
        } finally {
          await page.keyboard.up(direction);
        }
      }
      await check("platform", String(i));
      await check("grounded", "true");
      await page.waitForTimeout(320);
      const [at] = await position();
      expect(Math.abs(at - x), `walk to ${x} on landing ${i}`).toBeLessThan(55);
    }
    async function borrow(name: string, x: number, y: number) {
      await fly(x, y);
      await check("form", name);
      await check("held", "ink");
      await page.waitForTimeout(320);
      await shot(`light-${name}`);
      await page.mouse.down();
      await page.mouse.up();
      await check("held", name);
      await page.waitForTimeout(260);
      await check("form", name);
    }
    async function release() {
      await key("e");
      await check("held", "ink");
    }
    try {
      await page.goto(web ?? pathToFileURL(resolve("release", "Borrowed Shapes.html")).href);
      await check("phase", "free");
      await check("chapter", "start");
      await page.waitForTimeout(520);
      await shot("court");
      await check("control", "paired");
      await borrow("spoon", 534, 665);
      await check("phase", "aim");
      await page.keyboard.down("ArrowDown");
      await check("phase", "blocked");
      await page.keyboard.up("ArrowDown");
      await page.waitForTimeout(380);
      await key("Space");
      await check("phase", "seated");
      await page.waitForTimeout(390);
      await shot("edge");
      await key("Space");
      await check("phase", "lift");
      await page.waitForTimeout(350);
      await page.keyboard.down("ArrowUp");
      await check("phase", "open");
      await page.keyboard.up("ArrowUp");
      await check("phase", "escaped");
      await check("held", "ink");
      // Steer Wisp across the sky without letting go of Shadow's walk key.
      const [origin, , , startLight] = await position();
      await page.keyboard.down("ArrowRight");
      try {
        await page.mouse.move(753, 172, { steps: 10 });
        await approach(origin + 220);
        const [walking, , , light] = await position();
        expect(walking - origin).toBeGreaterThan(200);
        expect(light).toBeLessThan(startLight - 100);
        await approach(2020);
      } finally {
        await page.keyboard.up("ArrowRight");
      }
      await page.waitForTimeout(510);
      await shot("departure");
      await check("chapter", "quay");
      const shine = async (x: number, y: number, state: string) => {
        const fixed = (await position()).slice(0, 2);
        await fly(x, y);
        await page.waitForTimeout(740);
        await check("optic", state);
        expect((await position()).slice(0, 2)).toEqual(fixed);
      };
      await fly(2410, 430);
      await check("chapter", "lantern");
      await page.waitForTimeout(1250);
      await shot("ferry");
      await check("seal", "sealed");
      await key("Tab");
      await expect(page.locator("#chart")).toBeVisible();
      const chart = page.locator("#islands");
      await expect(chart.getByRole("img")).toBeVisible();
      await expect(chart.locator('[data-here="quay"]')).toBeVisible();
      for (const id of ["roofs", "cistern"])
        await expect(chart.locator(`[data-district="${id}"]`)).toHaveAttribute("data-seen", "false");
      await shot("chart-start");
      await key("Escape");
      await page.waitForTimeout(500);
      // Observe the original canvas throughout the trip. Replacing the document
      // invalidates this handle. A jump cut is also detectable in world space.
      const track = await canvas.evaluateHandle((element) => {
        const sample = () => (element.getAttribute("data-position") ?? "").split(",").map(Number);
        let last = sample();
        const stats = { regions: ["coast"], shadowStep: 0, cameraStep: 0, liftFrames: 0 };
        const observer = new MutationObserver(() => {
          const now = sample();
          const region = element.getAttribute("data-region");
          if (region && stats.regions.at(-1) !== region) stats.regions.push(region);
          stats.shadowStep = Math.max(stats.shadowStep, Math.hypot(now[0] - last[0], now[1] - last[1]));
          stats.cameraStep = Math.max(stats.cameraStep, Math.hypot(now[4] - last[4], now[5] - last[5]));
          if (region === "cistern" && element.getAttribute("data-platform") === "8" && now[1] < last[1])
            stats.liftFrames++;
          last = now;
        });
        observer.observe(element, { attributeFilter: ["data-position", "data-region"] });
        return { stats, observer };
      });
      const landed = async (district: string, index: number) => {
        await check("region", district);
        await check("platform", String(index));
        await check("grounded", "true");
      };
      const leap = async (x: number, y: number, i: number, district = "roofs") => {
        await fly(x, y);
        await page.waitForTimeout(700);
        if (district === "roofs" && i === 4) await shot("aim-leap");
        await key("c");
        await landed(district, i);
        await page.waitForTimeout(540);
      };
      const second = first === "roofs" ? "cistern" : "roofs";
      for (const district of [first, second]) {
        const high = district === "roofs";
        if (high) {
          await move(1910, 0);
          await move(1670, 0, true);
          await landed(district, 0);
          await shot("roofs");
          await move(1450, 1, true);
          await move(1680, 2, true);
          await move(1920, 3, true);
        } else {
          await move(2010, 0);
          await key("ArrowDown");
          await landed(district, 0);
          await page.waitForTimeout(450);
          await shot("cistern");
          await move(2250, 1);
          await move(2450, 2);
          await move(2830, 3);
        }
        const gift = high ? "leap" : "dash";
        await check("chapter", gift);
        await page.waitForTimeout(510);
        await shot(high ? "kite-gift" : "ink-gift");
        if (first === "roofs") {
          // Reopen a checkpoint independently, keeping the traversed world intact.
          const saved = await page.context().newPage();
          try {
            await saved.goto(page.url());
            const restored = saved.locator("canvas");
            await expect(restored).toHaveAttribute("data-region", district);
            await expect(restored).toHaveAttribute("data-chapter", gift);
            await expect(restored).toHaveAttribute("data-platform", "3");
            await expect(restored).toHaveAttribute("data-control", "paired");
          } finally {
            await saved.close();
            await page.bringToFront();
          }
        }
        if (high) {
          await leap(2230, -34, 4);
          await leap(1810, -291, 5);
          await shot("heights");
          await leap(1345, -531, 6);
          await check("chapter", "loft");
          await shot("loft");
          if (first === "cistern") {
            await key("x");
            await landed(district, 7);
            await check("chapter", "kitemaker");
            await shot("secret");
          } else {
            await move(1415, 6);
            await key("ArrowDown");
            await landed(district, 1);
          }
          await key("ArrowDown");
          await landed("coast", 0);
          await page.waitForTimeout(650);
          if (first === "cistern") await move(1510, 0);
          await move(2010, 0);
        } else {
          await key("x");
          await landed(district, 4);
          await shot("crystal");
          if (first === "roofs") {
            await move(3400, 4);
            await leap(3775, 854, 7, district);
            await check("chapter", "diver");
            await shot("secret");
            await leap(3390, 980, 4, district);
          }
          await move(3030, 5);
          await key("x");
          await landed(district, 6);
          await check("chapter", "well");
          await page.waitForTimeout(620);
          await shot("well");
          await move(2480, 6);
          await key("x");
          await landed(district, 8);
          await page.waitForFunction(
            () => Number(document.querySelector("canvas")?.dataset.position?.split(",")[1]) < 1150,
          );
          await shot("ascent");
          await landed("coast", 0);
          await page.waitForTimeout(440);
          await shot("dock");
        }
      }
      const crossing = await track.evaluate(({ observer, stats }) => {
        observer.disconnect();
        return stats;
      });
      await track.dispose();
      expect(crossing.regions).toEqual(["coast", first, "coast", second, "coast"]);
      // At the 75 ms frame cap even the fastest dash covers under 270 units.
      expect(crossing.shadowStep).toBeLessThan(275);
      expect(crossing.cameraStep).toBeLessThan(200);
      expect(crossing.liftFrames).toBeGreaterThan(20);
      await check("recoveries", "0");
      await check("moves", "leap dash");
      await key("Tab");
      await expect(chart.locator('[data-here="quay"]')).toBeVisible();
      for (const id of ["roofs", "cistern"])
        await expect(chart.locator(`[data-district="${id}"]`)).toHaveAttribute("data-seen", "true");
      await shot("chart");
      await page.locator("#fold").click();
      await page.waitForTimeout(550);
      await shot("quay");
      await fly(2410, 430);
      await page.waitForTimeout(530);
      await check("seal", "sealed");
      await key("c");
      await check("motion", "hover");
      await shot("air");
      await key("x");
      await check("seal", "open");
      await shot("burst");
      await check("platform", "1");
      await check("grounded", "true");
      await page.waitForTimeout(500);
      if (first === "cistern") {
        await page.reload();
        await check("seal", "open");
        await check("platform", "1");
        await check("moves", "leap dash");
      }
      await move(2815, 1);
      await page.waitForTimeout(350);
      await shine(3005, 706, "joined");
      await move(2125, 0);
      await page.waitForTimeout(350);
      await shine(1770, 706, "short");
      await shot("short");
      await shine(1870, 664, "tilted");
      await shot("tilted");
      await shine(1855, 706, "joined");
      await shot("stretch");
      await move(2450, 0);
      await shot("cross");
      await move(3150, 1);
      await page.waitForTimeout(350);
      await shine(3320, 410, "tall");
      await shot("tall");
      await shine(3320, 220, "small");
      await shot("shrink");
      await move(3320, 1);
      await shot("sluice");
      await move(3610, 1);
      await move(4030, 2, true, "jump");
      await move(4360, 3, true);
      await borrow("moon", 4420, 329);
      await move(4670, 3);
      await move(5020, 4, true, "moon");
      await shot("arch");
      await check("chapter", "towers");
      await release();
      await key("Space");
      await check("chapter", "bell");
      await page.waitForTimeout(565);
      await shot("bell");
      await move(5205, 4);
      await move(5630, 5, true);
      await move(6120, 6, true);
      await check("chapter", "garden");
      await shot("garden");
      await borrow("flower", 6110, 386);
      await move(7670, 7, false, "wind");
      await check("chapter", "bloom");
      await check("petals", "3");
      await shot("petals");
      await release();
      await move(8060, 8, true);
      await borrow("cage", 8040, 369);
      await move(8250, 8);
      await check("gate", "open");
      await shot("gate");
      await release();
      await move(8680, 8);
      await move(9070, 9, true);
      await move(9480, 10, true);
      await move(10080, 11, true);
      await check("chapter", "tower");
      await check("destination", "coast");
      const caption = page.locator("#tale");
      await expect(caption).toHaveAttribute("data-page", "tower");
      await expect(caption).toBeVisible();
      const textBox = await caption.boundingBox();
      expect(textBox?.y).toBeGreaterThan(viewport.height / 2);
      await shot("keeper");
      await fly(10070, 121);
      await check("chapter", "beacon");
      await page.waitForTimeout(1120);
      await shot("beacon");
      await page.keyboard.down("d");
      await check("destination", "lighthouse");
      await page.keyboard.up("d");
      await check("recoveries", "0");
      await page.waitForTimeout(2150);
      await shot("home");
      await check("chapter", "dawn");
      await expect(caption).toHaveAttribute("data-page", "dawn");
      await shot("arrival");
      await page.waitForTimeout(2400);
      await shot("return");
      await key("h");
      await page.getByText("Journey so far").click();
      await expect(page.locator("#journal li")).toHaveCount(22);
      await shot("journal");
      await key("Escape");
      await page.getByRole("button", { name: "Play again" }).click();
      await check("phase", "free");
      await check("platform", "0");
      await check("chapter", "start");
      await check("petals", "0");
      await page.reload();
      await check("phase", "free");
      await check("moves", "");
      await check("control", "paired");
      expect(errors).toEqual([]);
    } catch (e) {
      await shot("failure");
      console.error(await position(), await canvas.evaluate((c) => ({ ...c.dataset })), errors);
      throw e;
    }
  });
