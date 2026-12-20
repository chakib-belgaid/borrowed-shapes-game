import { controls } from "./controls";
import { promptFor } from "./guide";
import { identities } from "./identities";
import { drawChart } from "./chart";
import { Saves } from "./checkpoint";
import "./style.css";
import { Puzzle } from "./puzzle";
import { Stage } from "./stage";

import { Sound } from "./sound";
import { type Atlas, layers } from "./assets";
import { journalText, pageText } from "./story";

const canvas = document.querySelector("canvas") as HTMLCanvasElement;
const dialog = document.querySelector("#manual") as HTMLDialogElement;
const chart = document.querySelector("#chart") as HTMLDialogElement;
const get = (id: string) => document.getElementById(id) as HTMLElement;
const hud = get("guide"),
  hint = get("hint"),
  turn = get("turn"),
  again = get("again"),
  forms = get("forms"),
  release = get("release"),
  swap = get("swap") as HTMLButtonElement;
const guidance = get("guide-check") as HTMLInputElement;
const touch = window.matchMedia("(pointer:coarse)");
async function layer(file: string) {
  const image = new Image();
  const embedded = document.querySelector<HTMLScriptElement>(`#embedded-${file}`)?.textContent;
  image.src = embedded || new URL(`./art/${file}.png`, document.baseURI).href;
  await image.decode();
  return image;
}
async function start() {
  const atlas = Object.fromEntries(
    await Promise.all(layers.map(async (name) => [name, await layer(name)])),
  ) as Atlas;
  const stage = new Stage(canvas, atlas);
  const sound = new Sound();
  const music = get("music");
  const saves = new Saves();
  let game = saves.load() ?? new Puzzle(),
    last = performance.now();
  // Keep the first line with its whistle, even if a fresh tab sits idle.
  game.pair.story.waitingForInput = !game.pair.story.seen("flight");
  let previous = "",
    hidden = false;
  const focus = () => canvas.focus({ preventScroll: true });
  function refresh() {
    const phase = game.phase;
    const line = promptFor(game, touch.matches, guidance.checked);
    const travel = game.pair;
    const story = travel.story;
    const pending = game.pending?.name;
    const canSwap = game.canSwap;
    // Expose world coordinates alongside the canvas for input and camera checks.
    const position = [
      travel.root.x,
      travel.root.y,
      travel.wisp.x,
      travel.wisp.y,
      travel.camera,
      travel.cameraY,
    ]
      .map(Math.round)
      .join(",");
    if (canvas.dataset.position !== position) canvas.dataset.position = position;
    if (canvas.dataset.score !== sound.score) canvas.dataset.score = sound.score;
    const state = [
      phase,
      game.form,
      game.preview,
      hidden,
      line,
      travel.platform,
      travel.grounded,
      travel.arrivals,
      travel.gateOpen === 1,
      game.held,
      game.reserve,
      canSwap,
      pending,
      game.missing,
      game.working,
      travel.optic?.state,
      travel.region,
      travel.canDrop,
      travel.canLeap,
      travel.canDash,
      travel.effect,
      travel.floating,
      story.current,
      story.caption,
      story.petals,
      story.seen("dawn"),
    ].join();
    if (previous === state) return;
    previous = state;
    saves.write(game);
    canvas.dataset.region = travel.region;
    canvas.dataset.motion = travel.effect ?? (travel.floating ? "hover" : "rest");
    canvas.dataset.seal = story.seen("breach") ? "open" : "sealed";
    canvas.dataset.moves = [story.seen("leap") ? "leap" : "", story.seen("dash") ? "dash" : ""]
      .filter(Boolean)
      .join(" ");
    canvas.dataset.chapter = story.current;
    canvas.dataset.discoveries = story.journal.join(" ");
    canvas.dataset.landing = travel.footing.id;
    get("drop").hidden = hidden || !travel.canDrop;
    get("powers").hidden = hidden || travel.finished || (!story.seen("dash") && !story.seen("leap"));
    const dash = get("dash") as HTMLButtonElement,
      leap = get("leap") as HTMLButtonElement;
    dash.hidden = !story.seen("dash");
    leap.hidden = !story.seen("leap");
    dash.disabled = !travel.canDash;
    leap.disabled = !travel.canLeap || !!travel.effect;
    canvas.dataset.petals = String(story.petals);
    const tale = get("tale");
    if (story.caption && tale.dataset.page !== story.caption) {
      const [place, copy] = pageText(story.caption);
      tale.dataset.page = story.caption;
      get("place").textContent = place;
      get("story-line").textContent = copy;
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches)
        tale.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 480 });
    }
    tale.hidden = hidden || !story.caption;
    canvas.dataset.optic = travel.optic?.state ?? "none";
    canvas.dataset.platform = String(travel.platform);
    canvas.dataset.grounded = String(travel.grounded);
    canvas.dataset.recoveries = String(travel.arrivals);
    canvas.dataset.gate = travel.gateOpen === 1 ? "open" : "closed";
    canvas.dataset.destination = travel.finished ? "lighthouse" : "coast";
    canvas.dataset.phase = phase;
    canvas.dataset.form = game.form;
    canvas.dataset.control = "paired";
    canvas.dataset.held = game.held ?? "ink";
    canvas.dataset.reserve = game.reserve ?? "ink";
    canvas.dataset.pending = pending ?? "none";
    canvas.dataset.missing = game.missing ?? "none";
    canvas.dataset.canSwap = String(canSwap);
    forms.dataset.form = game.form;
    forms.dataset.state = game.held ? "held" : game.preview ? "preview" : "ink";
    get("formName").textContent = identities[game.form].name;
    get("formState").textContent = game.held ? "Held" : game.preview ? "Preview" : "Shadow";
    get("formTrait").textContent = identities[game.form].trait;
    release.hidden = !game.held && !pending;
    const releaseLabel = pending ? "Cancel and return to Ink" : "Release shape";
    release.setAttribute("aria-label", releaseLabel);
    release.title = `${releaseLabel} (E)`;
    swap.hidden = !game.reserve || game.held === "spoon";
    if (game.reserve) {
      const name = identities[game.reserve].name;
      if (swap.dataset.form !== game.reserve) {
        swap.dataset.form = game.reserve;
        get("reserveName").textContent = name;
        const glyph = forms.querySelector(`.form-seal .${game.reserve}`);
        if (glyph) get("reserveSeal").replaceChildren(glyph.cloneNode(true));
      }
      // Keep the dimmed seal interactive so a tap can explain why it won't light.
      swap.dataset.light = pending === game.reserve ? "flying" : canSwap ? "ready" : "away";
      const request = canSwap ? `Send Wisp to light ${name}` : `Look for ${name} (out of reach)`;
      swap.setAttribute("aria-label", request);
      swap.title = `${request} (Q)`;
    }
    hud.dataset.light = pending ? "flying" : game.missing ? "missing" : "idle";
    if (hint.textContent !== line) hint.textContent = line;
    turn.hidden = get("raise").hidden = get("lower").hidden = !game.working;
    hud.classList.toggle("spoon-controls", game.working);
    hud.classList.toggle("quiet", !line && !game.working && !travel.canDrop && story.caption !== "dawn");
    again.hidden = story.caption !== "dawn";
    get("pad").hidden = hidden || travel.finished;
    get("jump").hidden = game.working;
    hud.hidden = (phase === "open" && !line) || hidden || (travel.finished && again.hidden);
    get("tools").hidden = hidden;
    forms.hidden = hidden || travel.finished;
  }
  const { update, clear } = controls(stage, {
    game: () => game,
    start: () => {
      focus();
      game.pair.story.waitingForInput = false;
      sound.start();
    },
    paused: () => dialog.open || chart.open,
    help: () => {
      if (!chart.open) toggleHelp();
    },
    chart: openChart,
    restart,
    volume,
    hide: () => {
      hidden = !hidden;
      refresh();
    },
  });
  function fitGame() {
    const y = Math.max(forms.getBoundingClientRect().bottom, get("tools").getBoundingClientRect().bottom);
    const controlsBottom = stage.world({ clientX: 0, clientY: y }).y;
    game.resize({ ...stage.view, controlsBottom });
  }
  function restart() {
    clear();
    saves.clear();
    sound.reset();
    sound.start();
    game = new Puzzle();
    fitGame();
    stage.flush();
    focus();
    refresh();
  }
  function openChart() {
    if (dialog.open) return;
    if (chart.open) {
      chart.close();
      return;
    }
    clear();
    drawChart(game, saves.available);
    chart.showModal();
  }
  chart.onclose = () => {
    last = performance.now();
    focus();
  };
  get("atlas").onclick = openChart;
  get("fold").onclick = () => chart.close();
  function volume() {
    game.pair.story.waitingForInput = false;
    sound.toggle();
    get("sound").setAttribute("aria-pressed", String(!sound.muted));
    focus();
  }
  function showMusic() {
    music.setAttribute("aria-pressed", String(!sound.musicMuted));
    music.title = sound.musicMuted ? "Play music" : "Mute music";
    canvas.dataset.music = sound.musicMuted ? "off" : "on";
  }
  showMusic();
  music.onclick = () => {
    game.pair.story.waitingForInput = false;
    sound.start();
    sound.toggleMusic();
    showMusic();
    focus();
  };
  function toggleHelp() {
    if (dialog.open) dialog.close();
    else {
      clear();
      get("journal").replaceChildren(
        ...game.pair.story.journal.map((key) => {
          const [title, line] = pageText(key);
          const item = document.createElement("li"),
            heading = document.createElement("strong"),
            caption = document.createElement("em"),
            memory = document.createElement("p");
          heading.textContent = title;
          caption.textContent = line;
          memory.textContent = journalText(key);
          item.append(heading, caption, memory);
          return item;
        }),
      );
      dialog.showModal();
    }
  }
  get("restart").onclick = restart;
  again.onclick = restart;
  get("help").onclick = toggleHelp;
  get("sound").onclick = volume;
  get("close").onclick = toggleHelp;
  get("resume").onclick = toggleHelp;
  dialog.onclose = () => {
    last = performance.now();
    focus();
  };
  document.addEventListener("visibilitychange", () => {
    clear();
    last = performance.now();
    sound.pause(document.hidden);
  });
  new ResizeObserver(() => {
    clear();
    stage.resize();
    fitGame();
    stage.draw(game, 0);
  }).observe(canvas);
  function frame(now: number) {
    const dt = Math.max(0, Math.min(0.075, (now - last) / 1000));
    last = now;
    const playing = !dialog.open && !chart.open && !document.hidden;
    if (playing) {
      update(dt);
      game.step(dt);
      for (const cue of game.drain()) {
        stage.react(cue, game);
        sound.play(cue);
      }
    }
    if (!document.hidden) sound.update(game);
    if (playing) {
      refresh();
      stage.draw(game, dt);
    }
    requestAnimationFrame(frame);
  }
  fitGame();
  focus();
  requestAnimationFrame(frame);
}
start().catch((e) => {
  hint.textContent = "The garden could not load. Reopen the game.";
  console.error(e);
});
