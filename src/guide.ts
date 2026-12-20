import { car, leapTargets, lift, secret, shrine } from "./archipelago";
import type { Puzzle } from "./puzzle";
import { distance } from "./light";
import { identities } from "./identities";
import { lens, prisms, station } from "./optics";
import { keeper, lantern } from "./story";

function lightHint(p: Puzzle) {
  const { optic, facing, story } = p.pair;
  if (!story.seen("breach")) return;
  if (optic?.state === "joined") return "Walk across the ink";
  if (optic?.state === "small") return "Slip beneath the stone";
  const glass = station(p.root.x);
  if (!glass) return;
  if (glass === prisms[1] && facing === 1) return "Follow the swallow to the stone arch";
  if (p.held) return "Release your shape to use the glass";
  if (glass === lens) {
    if (Math.abs(p.wisp.x - lens.x) > 95) return "Line up above the blue jewel";
    return "Fly higher above the jewel to shrink";
  }
  if (optic?.state === "tilted")
    return optic.tip.y > optic.prism.socket.y
      ? "Lower Wisp to raise the tip"
      : "Raise Wisp to lower the tip";
  if ("sign" in glass && (glass.x - p.wisp.x) * glass.sign < 22)
    return glass.sign === 1 ? "Fly just left of the prism" : "Fly just right of the prism";
  if (Math.abs(glass.y - p.wisp.y) > 14) return "Keep Wisp level with the prism";
  return "Fly closer to the prism to stretch";
}

function islandGuide(p: Puzzle, touch: boolean) {
  const dash = touch ? "" : "X  ·  ";
  const leap = touch ? "" : "C  ·  ";
  const b = p.pair,
    { story, platform, region } = b;
  if (b.finished || !story.seen("lantern")) return;
  if (region === "coast") {
    if (platform === 2 && b.canDrop) return "↓  ·  Follow the diver to the cistern";
    if (story.seen("breach") || p.root.x < 1500 || p.root.x > 2740) return;
    if (story.seen("dash") && story.seen("leap")) {
      if (b.floating || b.effect === "leap") return `${dash}Dash through the red glass`;
      if (b.effect === "dash") return "Through the glass";
      if (p.root.x < 1980) return "Walk right to the hatch";
      if (distance(p.wisp, lantern) < 90)
        return touch ? "Leap, then dash right" : "C to leap, then X to dash right";
      return "Aim Wisp at the big lantern";
    }
    if (!story.seen("dash") && story.seen("leap"))
      return b.canDrop ? "↓  ·  Descend into the Star Cistern" : "Find the well hatch on the right";
    if (!story.seen("leap") && story.seen("dash")) return "Jump onto the red tiles to the left";
    return b.canDrop
      ? "Jump left for the roofs  ·  ↓ for the cistern"
      : "Climb the red roofs or head right to the well";
  }
  if (region === "roofs") {
    if (platform < shrine)
      return platform < 1 ? "Jump left to the swinging roof" : "Jump right toward the kite";
    if (platform < lift) {
      const target = leapTargets(region, platform)[0];
      if (distance(p.wisp, target) < 91) return `${leap}Leap to Wisp`;
      const dir = platform === shrine ? "right" : "left";
      return `Guide Wisp to the ring above and ${dir}`;
    }
    if (platform === lift && story.seen("dash") && !story.seen("kitemaker"))
      return `${dash}Dash left through the glass`;
    return "↓  ·  Drop through the tiles to the quay";
  }
  if (platform === car) return "The chains are drawing you up to the quay";
  if (platform === secret) return "Leap up to the bells or down left to the well";
  if (platform < shrine) return "Follow the blue steps down to the right";
  if (!story.seen("dash")) return "Climb toward the cuttlefish";
  if (platform === shrine)
    return p.root.x < 2760 ? "Walk to the right edge" : `${dash}Dash right through glass`;
  if (platform === 4)
    return story.seen("leap") && !story.seen("diver")
      ? "Leap up to the diver or walk left to the well"
      : "Walk left to the lower pier";
  if (platform === 5) return `${dash}Dash left to the well chain`;
  return p.root.x > 2600 ? "Walk toward the left edge" : `${dash}Dash left onto the well lift`;
}

export function promptFor(p: Puzzle, touch: boolean, guided = true) {
  const x = p.root.x;
  const { story, platform } = p.pair;
  const press = touch ? "Tap" : "Click";
  const turn = touch ? "Tap Turn" : "Space";
  if (p.pair.finished) return "Home at last";
  // These are responses to an action, even when route coaching is off.
  if (p.pending) return `Lighting ${identities[p.pending.name].name}…`;
  if (p.missing) return `No ${identities[p.missing].name.toLowerCase()} in sight`;
  if (p.phase === "open") return "";
  if (!guided) return "";
  if (p.working) {
    if (!p.inReach) return `${press} the bowl closer to its center for more reach`;
    if (p.phase === "lift") return "↑  ·  Raise the spoon to lift the latch";
    if (p.phase === "seated") return `${turn}  ·  Lay the bowl flat beneath the latch`;
    if (p.phase === "blocked") return `${turn}  ·  Slip the edge into the slot`;
    return p.rotation > p.slotAngle + 0.048
      ? "↑  ·  Raise the spoon to the slot"
      : "↓  ·  Lower the spoon to the slot";
  }
  if (p.preview && (p.preview !== "spoon" || p.nearTiles))
    return `${press} to borrow ${identities[p.preview].name}`;
  if (p.opened === null) {
    if (!p.nearTiles) return "Walk to the glint on the tiles";
    return touch
      ? "Free the swallow  ·  Tap the silver spoon"
      : "Free the swallow  ·  Move Wisp to the spoon";
  }
  const island = islandGuide(p, touch);
  if (island) return island;
  if (x > 1510 && !story.seen("lantern")) {
    if (p.pair.view.right < lantern.x + 75) return "Walk right to the quay";
    return "Fly Wisp into the big lantern over the water";
  }
  if (platform === 11) {
    if (!story.seen("beacon")) return "Carry Wisp into the lighthouse lens";
    return x < keeper.x ? "Walk right to the keeper" : "Walk left to the keeper";
  }
  // Past the sluice, landmarks and the map carry the route. Detailed hints
  // are available in the journal without naming a mandatory solution here.
  if (p.root.y < 0 || p.root.x > 3620) return "";
  return lightHint(p) ?? (touch ? "Follow the swallow" : "Walk right  ·  Space to jump");
}
