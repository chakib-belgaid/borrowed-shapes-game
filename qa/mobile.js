async function _play(page) {
  const portrait = { width: 390, height: 844 };
  const landscape = { width: 844, height: 390 };
  const offline = page.url().startsWith("file:");
  // Append #roofs-first to the tested URL to reverse the district order.
  const roofsFirst = page.url().endsWith("#roofs-first");
  const prefix = `${offline ? "file-" : ""}${roofsFirst ? "roofs-first-" : ""}`;
  const handheld = await page.context().browser().newContext({
    offline,
    hasTouch: true,
    viewport: portrait,
    deviceScaleFactor: 1,
    isMobile: true,
  });
  const phone = await handheld.newPage();
  const screenshot = (name) => phone.screenshot({ path: `output/playwright/${prefix}${name}.png` });
  const client = await handheld.newCDPSession(phone);
  let audioState;
  for (const event of ["WebAudio.contextCreated", "WebAudio.contextChanged"])
    client.on(event, ({ context }) => {
      audioState = context.contextState;
    });
  await client.send("WebAudio.enable");
  const canvas = phone.locator("canvas");
  const errors = [];
  phone.on("pageerror", (e) => errors.push(e.message));
  if (offline)
    phone.on("request", (r) => {
      if (/^https?:/.test(r.url())) errors.push(r.url());
    });
  const activity = [];
  const state = (selector, timeout = 5000) => phone.locator(`canvas${selector}`).waitFor({ timeout });
  const pose = async (name, phase = "escaped") => {
    await state(`[data-phase="${phase}"]`);
    await phone.waitForTimeout(520);
    await screenshot(name);
    const hint = await phone.locator("#hint").textContent();
    if (/\bR\b|switch to (wisp|shadow)/i.test(hint))
      throw Error(`Stale control hint at ${name}: ${hint}`);
    activity.push([name, hint]);
  };
  const pos = () => canvas.evaluate((c) => c.dataset.position.split(",").map(Number));
  const screen = async (x, y) => {
    const box = await canvas.boundingBox();
    const scale = Math.max(box.width / 1672, box.height / 941);
    const [, , , , cx, cy] = await pos();
    return {
      x: box.x + box.width / 2 + (x - cx - 836) * scale,
      y: box.y + box.height + (y - cy - 941) * scale,
    };
  };
  const tap = async (x, y) => {
    const p = await screen(x, y);
    await phone.touchscreen.tap(Math.round(p.x), Math.round(p.y));
  };
  const button = (id) => phone.locator(`#${id}`).tap({ timeout: 3500 });
  const checkAudio = async (music, sound) => {
    await state(`[data-music="${music ? "on" : "off"}"]`);
    await phone.locator(`#music[aria-pressed="${music}"]`).waitFor({ timeout: 1500 });
    await phone.locator(`#sound[aria-pressed="${sound}"]`).waitFor({ timeout: 1500 });
  };
  const score = (scene) => state(`[data-score="${scene}"][data-music="on"]`);
  const caption = async (key) => {
    const tale = phone.locator(`#tale[data-page="${key}"]`);
    await tale.waitFor({ timeout: 9000 });
    await tale.locator("#whistle").waitFor({ timeout: 1500 });
    if ((await tale.locator(".reply-stem").isVisible()) !== (key === "dawn"))
      throw Error(`The fourth note was drawn incorrectly at ${key}`);
    return tale.evaluate((el) => {
      const box = el.getBoundingClientRect();
      if (box.left < 0 || box.top < 0 || box.right > innerWidth || box.bottom > innerHeight)
        throw Error(`Caption outside viewport: ${el.dataset.page}`);
      for (const item of document.querySelectorAll("#forms, #tools, #again")) {
        const r = item.getBoundingClientRect();
        if (box.right > r.left && box.left < r.right && box.bottom > r.top && box.top < r.bottom)
          throw Error(`Caption ${el.dataset.page} overlaps ${item.id}`);
      }
      const line = el.querySelector("#story-line").textContent.trim();
      if (!line) throw Error(`Empty caption: ${el.dataset.page}`);
      return line;
    });
  };
  const center = async (selector, id) => {
    const item = phone.locator(selector);
    await item.waitFor({ timeout: 3000 });
    const box = await item.boundingBox();
    return { id, x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  // A single CDP touch sequence keeps thumb 1 down when finger 2 acts.
  const touch = (type, ...touchPoints) => client.send("Input.dispatchTouchEvent", { type, touchPoints });
  const runTo = async (target, action) => {
    const [start] = await pos();
    const sign = Math.sign(target - start);
    const stick = await center("#stick", 1);
    const thumb = { ...stick, x: stick.x + sign * 42 };
    await touch("touchStart", stick);
    await touch("touchMove", thumb);
    if (action === "aim") {
      await touch("touchStart", thumb, { id: 2, ...(await screen(950, 590)) });
      const [x0, , , y0] = await pos();
      await touch("touchMove", thumb, { id: 2, ...(await screen(1130, 270)) });
      await phone.waitForFunction(
        ([x0, y0]) => {
          const [x, , , y] = document.querySelector("canvas").dataset.position.split(",").map(Number);
          return x - x0 > 75 && y0 - y > 170;
        },
        [x0, y0],
        { timeout: 1700 },
      );
      await pose("landscape-two-fingers");
    } else if (action === "jump") {
      await touch("touchStart", thumb, await center("#jump", 2));
      await state('[data-grounded="false"]', 1100);
    }
    // Leave room for deceleration, which is slower in midair.
    await phone.waitForFunction(
      ([target, sign, lead]) => {
        const x = Number(document.querySelector("canvas").dataset.position.split(",")[0]);
        return (target - x) * sign <= lead;
      },
      [target, sign, action === "jump" ? 45 : 34],
      { timeout: 6500 },
    );
    await touch("touchEnd");
    await phone.waitForTimeout(240);
  };
  const land = async (i, region = "coast") => {
    await state(`[data-region="${region}"][data-platform="${i}"][data-grounded="true"]`, 6000);
    await phone.waitForTimeout(335);
  };
  const cast = async (x, y, optic, name = optic) => {
    await tap(x, y);
    await state(`[data-optic="${optic}"]`);
    await pose(`landscape-${name}`);
  };
  const leap = async (x, y) => {
    await tap(x, y);
    await phone.waitForFunction(
      ([x, y]) => {
        const [, , wx, wy] = document.querySelector("canvas").dataset.position.split(",").map(Number);
        return Math.hypot(wx - x, wy - y) < 64;
      },
      [x, y],
      { timeout: 2300 },
    );
    await button("leap");
  };

  const checkControls = async () => {
    const obscured = await phone.evaluate(() => {
      const ids = ["stick", "jump", "swap", "leap", "dash", "release", "music", "sound"];
      if (!document.getElementById("drop").hidden) ids.push("drop");
      return ids.filter((id) => {
        const button = document.getElementById(id);
        const { left, right, top, bottom } = button.getBoundingClientRect();
        return (
          left < 0 ||
          right > innerWidth ||
          top < 0 ||
          bottom > innerHeight ||
          !button.contains(document.elementFromPoint((left + right) / 2, (top + bottom) / 2))
        );
      });
    });
    if (obscured.length) throw Error(`Unreachable touch controls: ${obscured.join(", ")}`);
  };
  const loadAqueduct = async (reserve) => {
    // Load only the take-off point. The game must save the actual flight's landing.
    await phone.evaluate((reserve) => {
      localStorage.setItem(
        "borrowed-shapes.archipelago.v1",
        JSON.stringify({
          region: "coast",
          platform: 15,
          landing: "aqueduct",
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
          petals: 0,
          broken: ["glass"],
          held: "moon",
          reserve,
        }),
      );
    }, reserve);
    await phone.reload();
    await state(`[data-landing="aqueduct"][data-held="moon"][data-reserve="${reserve}"]`);
  };
  const visitRoost = async () => {
    // The nearest cage is at the gatehouse, well outside this view.
    await loadAqueduct("cage");
    await state('[data-can-swap="false"]');
    const [, , wx, wy] = await pos();
    await button("swap");
    await state('[data-held="moon"][data-reserve="cage"][data-missing="cage"][data-pending="none"]');
    await pose("mobile-no-cage");
    if (!/cage/i.test(await phone.locator("#hint").innerText()))
      throw Error("Tapping the unavailable reserve did not explain the missing cage");
    const [, , afterX, afterY] = await pos();
    if (wx !== afterX || wy !== afterY) throw Error("Wisp chased an offscreen cage");
    await button("release");
    await state('[data-held="ink"][data-reserve="moon"][data-pending="none"]');

    await loadAqueduct("flower");
    await pose("landscape-aqueduct");
    await checkControls();
    await runTo(6380);
    const stick = await center("#stick", 1);
    const thumb = { ...stick, x: stick.x - 42 };
    const jump = await center("#jump", 2);
    const swap = await center("#swap", 2);
    const leftOf = (x) =>
      phone.waitForFunction(
        (target) => Number(document.querySelector("canvas").dataset.position.split(",")[0]) <= target,
        x,
        { timeout: 2600 },
      );
    await touch("touchStart", stick);
    try {
      await touch("touchMove", thumb);
      await leftOf(6310);
      await touch("touchStart", thumb, jump);
      await state('[data-grounded="false"][data-held="moon"]', 750);
      // Lift only the jumping finger. The thumb remains on the stick.
      await touch("touchEnd", jump);
      // The jump apex is near y=-588. Switch on the rise while still steering.
      await phone.waitForFunction(
        () => Number(document.querySelector("canvas").dataset.position.split(",")[1]) < -570,
        undefined,
        { timeout: 950 },
      );
      // Capture the first frame that wears Jasmine. Waiting for the next screenshot
      // alone would let Wisp arrive late and conceal an instant, unlit swap.
      const firstJasmine = await canvas.evaluateHandle((surface) => {
        const frame = { pending: false };
        const observer = new MutationObserver(() => {
          const { pending, held, position, grounded } = surface.dataset;
          if (pending === "flower" && held === "moon") frame.pending = true;
          if (held !== "flower") return;
          const [, , x, y] = position.split(",").map(Number);
          Object.assign(frame, { x, y, grounded });
          observer.disconnect();
        });
        observer.observe(surface, { attributes: true, attributeFilter: ["data-pending", "data-held"] });
        return frame;
      });
      await touch("touchStart", thumb, swap);
      await state(
        '[data-grounded="false"][data-held="flower"][data-reserve="moon"][data-pending="none"]',
        700,
      );
      const frame = await firstJasmine.jsonValue();
      await firstJasmine.dispose();
      // The sky flower's direct light crosses 50% coverage at 1.3 radii.
      // Allow one unit for the integer position published by the canvas.
      const lit = Math.hypot(frame.x - 5925, frame.y + 290) <= 1.3 * 62 + 1;
      if (!frame.pending || frame.grounded !== "false" || !lit)
        throw Error(
          `The first Jasmine frame needs light and a midair approach: ${JSON.stringify(frame)}`,
        );
      activity.push(["first-lit-jasmine", frame]);
      await screenshot("mobile-glide");
      await leftOf(5580);
    } finally {
      await touch("touchEnd");
    }
    const landed =
      '[data-landing="roost"][data-grounded="true"][data-discoveries~="roost"][data-held="flower"][data-reserve="moon"][data-recoveries="0"]';
    await state(landed);
    await score("sky");
    await pose("landscape-roost");
    await phone.setViewportSize(portrait);
    await pose("portrait-roost");
    await checkControls();
    await phone.reload();
    await state(landed);
    await pose("portrait-roost-restored");
    await checkControls();
    // Walk west to bring the hanging crescent into the narrow portrait crop.
    await runTo(5210);
    await button("swap");
    await state('[data-held="moon"][data-reserve="flower"]');
  };

  try {
    await phone.goto(page.url());
    await pose("portrait", "free");
    const opening = await caption("start");
    await state('[data-control="paired"][data-held="ink"]');
    await touch("touchStart", { id: 2, ...(await screen(965, 400)) });
    await touch("touchMove", { id: 2, ...(await screen(870, 246)) });
    await state('[data-form="moon"][data-held="ink"]');
    await touch("touchEnd");
    await tap(870, 246);
    await state('[data-held="moon"]');
    await pose("portrait-wisp", "free");
    await checkAudio(true, true);
    if (audioState !== "running") throw Error(`Touch did not start audio: ${audioState}`);
    await score("courtyard");
    await button("release");
    await state('[data-held="ink"]');
    await tap(534, 665);
    await state('[data-held="spoon"][data-phase="aim"]');
    await button("lower");
    await pose("portrait-spoon", "blocked");
    await button("turn");
    await pose("portrait-edge", "seated");
    await phone.setViewportSize(landscape);
    await pose("landscape-edge", "seated");
    await button("turn");
    await pose("landscape-lift", "lift");
    await button("raise");
    await state('[data-phase="open"]');
    await state('[data-phase="escaped"]');

    await runTo(2040, "aim");
    await tap(2410, 430);
    await state('[data-chapter="lantern"]');
    await score("quay");
    await pose("landscape-ferry");
    const visitCistern = async () => {
      await button("drop");
      await land(0, "cistern");
      await runTo(2820);
      await land(3, "cistern");
      await score("cistern");
      await pose("mobile-cistern");
      await button("dash");
      await land(4, "cistern");
      await runTo(3000);
      await land(5, "cistern");
      await button("dash");
      await land(6, "cistern");
      await button("dash");
      await land(8, "cistern");
      await pose("mobile-lift");
      await land(0);
    };
    const climbRoofs = async () => {
      await runTo(1910);
      for (const [i, x] of [1680, 1450, 1660, 1910].entries()) {
        await runTo(x, "jump");
        await land(i, "roofs");
      }
      for (const [x, y, i] of [
        [2230, -34, 4],
        [1810, -291, 5],
        [1345, -531, 6],
      ]) {
        await leap(x, y);
        await land(i, "roofs");
      }
      await score("roofs");
      await pose("mobile-roofs");
      await runTo(1430);
      await button("drop");
      await land(1, "roofs");
      await button("drop");
      await land(0);
      await runTo(2010);
    };
    if (roofsFirst) {
      await climbRoofs();
      await state('[data-moves="leap"]');
      await visitCistern();
      await runTo(2010);
    } else {
      await visitCistern();
      await state('[data-moves="dash"]');
      await climbRoofs();
    }
    await state('[data-moves="leap dash"][data-recoveries="0"]');
    await button("atlas");
    await phone.waitForTimeout(320);
    await screenshot("mobile-chart");
    await phone.setViewportSize(portrait);
    await phone.waitForTimeout(340);
    await screenshot("portrait-chart");
    await button("fold");
    await pose("portrait-hub");
    await phone.setViewportSize(landscape);
    await phone.waitForTimeout(350);
    await leap(2410, 430);
    await button("dash");
    await land(1);
    await state('[data-seal="open"]');
    await cast(3005, 706, "joined", "reverse");
    await runTo(2100);
    await land(0);
    await cast(1855, 706, "joined");
    await phone.setViewportSize(portrait);
    await pose("portrait-joined");
    await state('[data-optic="joined"]');
    if ((await screen(2816, 738)).x >= portrait.width)
      throw Error("The ring is outside the portrait crop");
    await phone.setViewportSize(landscape);
    await phone.waitForTimeout(340);
    await runTo(3100);
    await cast(3320, 220, "small");
    await runTo(3585);
    await runTo(3890, "jump");
    await land(2);
    await state('[data-recoveries="0"]');
    await pose("landscape-first-arch");
    await runTo(4040);
    await runTo(4370, "jump");
    await land(3);
    await tap(4420, 329);
    await state('[data-held="moon"]');
    await runTo(4670);
    await runTo(5010, "jump");
    await land(4);
    await score("bells");
    await pose("mobile-high-arch");
    await button("release");
    await button("jump");
    await state('[data-chapter="bell"]');
    await land(4);
    await runTo(5210);
    await runTo(5630, "jump");
    await land(5);
    await runTo(6110, "jump");
    await land(6);
    await score("garden");
    await tap(6110, 386);
    await state('[data-held="flower"]');
    await runTo(7650);
    await land(7);
    await state('[data-petals="3"]');
    await pose("mobile-jasmine");
    await button("release");
    await runTo(8060, "jump");
    await land(8);
    await tap(8040, 369);
    await state('[data-held="cage"]');
    await runTo(8250);
    await state('[data-gate="open"]');
    await pose("mobile-gate");
    await button("release");
    await runTo(8670);
    for (const [x, i] of [
      [9060, 9],
      [9470, 10],
      [10080, 11],
    ]) {
      await runTo(x, "jump");
      await land(i);
    }
    await score("tower");
    await tap(10070, 121);
    await state('[data-chapter="beacon"]');
    await score("beacon");
    await runTo(10230);
    await state('[data-destination="lighthouse"][data-recoveries="0"]');
    await score("home");
    await state('[data-chapter="dawn"]');
    const closing = await caption("dawn");
    await pose("mobile-home");
    await phone.setViewportSize(portrait);
    await pose("portrait-home");
    await caption("dawn");
    await button("help");
    await phone.locator("details:has(#journal) summary").tap();
    const notes = phone.locator("#journal li");
    const lines = await notes.locator("em").allInnerTexts();
    if (!/The Keeper[’']s Song/i.test(await phone.locator("#song-title").innerText()))
      throw Error("The song title is missing from the journal");
    if (lines[0] !== opening || lines.at(-1) !== closing)
      throw Error("The journal does not preserve the opening and closing captions");
    for (const selector of ["#manual", "#journal"])
      if (await phone.locator(selector).evaluate((el) => el.scrollWidth > el.clientWidth))
        throw Error(`Reading ${selector} requires horizontal scrolling`);
    await screenshot("portrait-journal");
    await notes.last().scrollIntoViewIfNeeded();
    await screenshot("portrait-journal-end");
    await button("close");
    // Let the first notes and reunion play uninterrupted. Exercise both switches at dawn.
    await button("music");
    await checkAudio(false, true);
    await button("sound");
    await checkAudio(false, false);
    await button("music");
    await checkAudio(true, false);
    await button("sound");
    await checkAudio(true, true);
    await phone.setViewportSize(landscape);
    await button("again");
    await state('[data-control="paired"][data-held="ink"][data-moves=""][data-chapter="start"]');
    await pose("landscape", "free");
    await caption("start");
    await score("courtyard");
    await button("help");
    await phone.waitForTimeout(320);
    await screenshot("landscape-help");
    await button("close");
    await visitRoost();
    if (errors.length) throw Error(errors.join("\n"));
    return activity;
  } catch (error) {
    await screenshot("mobile-failure");
    throw Error(`${error}\n${JSON.stringify(await canvas.evaluate((c) => ({ ...c.dataset })))}`);
  } finally {
    await handheld.close();
  }
}
