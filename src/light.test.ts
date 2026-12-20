import { test, expect } from "bun:test";
import { cast, props, names, origin, start } from "./light";

test("the ray borrows four silhouettes, including partial occlusion and changing magnification", () => {
  expect(cast(start, origin).form).toBe("ink");
  for (const obj of names) expect(cast(props[obj], origin).form).toBe(obj);
  const near = cast({ x: 612, y: 314 }, { x: 612, y: 718 });
  const far = cast({ x: 612, y: 152 }, { x: 612, y: 718 });
  expect(far.form).toBe("cage");
  expect(near.scale).toBeGreaterThan(far.scale);
  expect(cast({ x: 608, y: 430 }, { x: 612, y: 718 }).coverage).toBeLessThan(1);
  expect(cast({ x: 611, y: 511 }, { x: 612, y: 718 }).form).toBe("ink");
});
