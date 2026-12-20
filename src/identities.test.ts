import { expect, test } from "bun:test";
import { Puzzle } from "./puzzle";
import { type Form, origin, props } from "./light";

function equip(form: Form) {
  const game = new Puzzle();
  if (form !== "ink") {
    expect(game.borrow(props[form])).toBe(true);
    game.step(0.7);
    expect(game.held).toBe(form);
  }
  return game;
}

function height(p: Puzzle) {
  let rise = 0;
  p.pair.jump();
  for (let i = 0; i < 150; i++) {
    p.step(1 / 120);
    rise = Math.max(rise, origin.y - p.root.y);
    if (p.pair.grounded) break;
  }
  return rise;
}

test("Crescent clears high ledges, Cage barely hops and Spoon anchors the caster", () => {
  const leap = height(equip("ink"));
  expect(height(equip("moon"))).toBeGreaterThan(leap * 1.7);
  expect(height(equip("cage"))).toBeLessThan(leap / 4);
  expect(height(equip("spoon"))).toBe(0);
});

test("Ink reverses in the air before Crescent and outruns Cage on the ground", () => {
  function takeOff(shape: Form) {
    const p = equip(shape);
    p.pair.walk(1);
    p.step(0.18);
    p.pair.jump();
    p.step(0.05);
    return p;
  }
  const ink = takeOff("ink");
  const moon = takeOff("moon");
  expect(takeOff("cage").root.x).toBeLessThan(ink.root.x);
  for (const p of [ink, moon]) {
    p.pair.walk(-1);
    p.step(0.21);
  }
  expect(ink.pair.vx).toBeLessThan(0);
  expect(moon.pair.vx).toBeGreaterThan(0);
});

test("Jasmine keeps drifting and glides down after Ink has landed", () => {
  const ink = equip("ink"),
    flower = equip("flower");
  for (const p of [ink, flower]) {
    p.pair.walk(1);
    p.step(0.15);
    p.pair.jump();
    p.step(0.1);
    p.pair.walk(0);
    p.step(0.71);
  }
  expect(ink.pair.grounded).toBe(true);
  expect(flower.pair.grounded).toBe(false);
  expect(flower.pair.vy).toBeGreaterThan(0);
  expect(flower.root.x).toBeGreaterThan(ink.root.x + 100);
});

test("an unclaimed projection leaves Ink's jump unchanged", () => {
  const inkJump = height(equip("ink"));
  for (const prop of Object.values(props)) {
    const p = equip("ink");
    p.aim(prop);
    p.step(0.6);
    expect(p.preview).toBeDefined();
    expect(height(p)).toBeCloseTo(inkJump);
  }
});
