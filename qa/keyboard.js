async function _play(page) {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.reload();
  const phase = async (name) => page.locator(`canvas[data-phase="${name}"]`).waitFor({ timeout: 5200 });
  const until = async (key, name) => {
    await page.keyboard.down(key);
    try {
      await phase(name);
    } finally {
      await page.keyboard.up(key);
    }
  };
  const press = (key) => page.keyboard.press(key);
  await phase("free");
  await press("h");
  await page.getByRole("dialog").waitFor();
  await press("Escape");
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  await press("m");
  const sound = page.getByRole("button", { name: "Sound" });
  if ((await sound.getAttribute("aria-pressed")) !== "false") throw Error("Mute failed");
  await press("m");
  await page.locator('canvas[data-control="paired"]').waitFor({ timeout: 1200 });
  await page.mouse.move(436, 543);
  await page.locator('canvas[data-held="ink"][data-form="spoon"]').waitFor({ timeout: 2600 });
  await page.mouse.click(436, 543);
  await page.locator('canvas[data-held="spoon"]').waitFor({ timeout: 2600 });
  await phase("aim");
  await until("ArrowDown", "blocked");
  await press("Space");
  await phase("seated");
  await press("Space");
  await phase("lift");
  await until("ArrowUp", "open");
  await phase("escaped");
  // Use the light and walk at the same time, then steer it again during a jump.
  await page.keyboard.down("ArrowRight");
  try {
    await page.mouse.move(1050, 266);
    await page.waitForFunction(
      () => {
        const [x, , wx, wy] = document.querySelector("canvas").dataset.position.split(",").map(Number);
        return x > 825 && wx > 1080 && wy < 440;
      },
      undefined,
      { timeout: 3400 },
    );
    await press("Space");
    await page.mouse.move(315, 258);
    await page.locator('canvas[data-grounded="false"]').waitFor({ timeout: 1300 });
    await page.locator('canvas[data-grounded="true"]').waitFor({ timeout: 2200 });
    const [x, , wx] = await page
      .locator("canvas")
      .evaluate((c) => c.dataset.position.split(",").map(Number));
    if (x <= 1000 || wx > x) throw Error("The paired jump or pointer steering failed");
  } finally {
    await page.keyboard.up("ArrowRight");
  }
  await press("Shift+r");
  await phase("free");
  await page.locator('canvas[data-control="paired"][data-held="ink"]').waitFor({ timeout: 1200 });
  await press("i");
  if (
    (await page.getByRole("button", { name: "How to play" }).isVisible()) ||
    (await page.locator("#forms").isVisible()) ||
    (await page.getByRole("status").isVisible())
  )
    throw Error("Overlay is still visible");
  await page.screenshot({ path: "output/playwright/clean.png" });
  await press("i");
  return "Help, sound, paired movement, jump, latch, lift, reset and clean view passed.";
}
