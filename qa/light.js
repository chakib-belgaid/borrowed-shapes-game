async function _play(page) {
  await page.setViewportSize({ width: 1672, height: 941 });
  await page.reload();
  const seen = [];
  const verify = async (held, shape, name) => {
    await page
      .locator(`canvas[data-control="paired"][data-held="${held}"][data-form="${shape}"]`)
      .waitFor({ timeout: 2600 });
    await page.waitForTimeout(540);
    seen.push([held, shape, await page.getByRole("status").innerText()]);
    if (name) await page.screenshot({ path: `output/playwright/${name}.png` });
  };
  await verify("ink", "ink", "garden");
  const read = () => page.locator("canvas").evaluate((c) => c.dataset.position.split(",").map(Number));
  const [startX, startY] = await read();
  await page.mouse.click(852, 569);
  await verify("ink", "ink", "together");
  for (const [name, x, y] of [
    ["moon", 870, 246],
    ["cage", 612, 330],
    ["flower", 1358, 550],
  ]) {
    await page.mouse.move(x, y);
    await verify("ink", name, name);
    await page.mouse.click(x, y);
    await page.mouse.move(1575, 262);
    await verify(name, name, null);
    await page.mouse.click(1575, 262);
    await verify("ink", "ink", null);
  }
  const [x, y] = await read();
  if (x !== startX || y !== startY) throw Error("Moving the light moved Shadow");
  await verify("ink", "ink", "free");
  await page.mouse.move(1650, 180);
  await verify("ink", "ink", "edge");
  return seen;
}
