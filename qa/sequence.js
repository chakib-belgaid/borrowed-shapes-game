async function _play(page) {
  await page.setViewportSize({ width: 1672, height: 941 });
  await page.reload();
  const canvas = page.locator("canvas"),
    seen = [];
  const pose = async (phase, name, delay = 0) => {
    await page.locator(`canvas[data-phase="${phase}"]`).waitFor({ timeout: 4400 });
    if (delay) await page.waitForTimeout(delay);
    if (name) await page.screenshot({ path: `output/playwright/${name}.png` });
    seen.push([await canvas.getAttribute("data-control"), await canvas.getAttribute("data-phase")]);
  };
  const tilt = async (key, phase) => {
    await page.keyboard.down(key);
    try {
      await pose(phase, null);
    } finally {
      await page.keyboard.up(key);
    }
  };
  await pose("free", "01-empty", 230);
  await page.mouse.move(532, 666);
  await page.locator('canvas[data-held="ink"][data-form="spoon"]').waitFor({ timeout: 2600 });
  await page.mouse.click(532, 666);
  await pose("aim", "02-borrow", 450);
  await tilt("s", "blocked");
  await pose("blocked", "too-wide", 240);
  await page.mouse.wheel(0, 100);
  await page.waitForTimeout(290);
  await pose("blocked", null);
  await page.mouse.wheel(0, 150);
  await pose("seated", "03-edge", 200);
  // Moving Wisp away must leave the spoon in the latch until released.
  await page.mouse.move(720, 470);
  await page.waitForTimeout(470);
  await pose("seated", null);
  await page.keyboard.press("e");
  await pose("free", null, 310);
  await page.mouse.click(551, 700);
  await page.locator('canvas[data-held="spoon"]').waitFor({ timeout: 2600 });
  await pose("seated", null, 160);
  await page.locator("#turn").click();
  await pose("lift", "flat", 390);
  await tilt("w", "open");
  await pose("open", "04-lift", 380);
  await pose("open", "05-swallow", 1480);
  await pose("escaped", "06-rest", 350);
  await page.mouse.click(870, 246);
  await page.locator('canvas[data-phase="escaped"][data-held="moon"]').waitFor({ timeout: 2000 });
  await page.getByRole("button", { name: "Start again" }).click();
  await pose("free", null);
  return seen;
}
