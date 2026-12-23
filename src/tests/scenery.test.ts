import { expect, it } from "vitest";
import { DEPTHS, parallax } from "../rendering/scenery";

it("moves nearer backdrop layers faster, and all of them slower than the street", () => {
  const moved = DEPTHS.map((d) => parallax(d, 100, 100).x);
  expect([...moved].sort((a, b) => a - b)).toEqual(moved);
  expect(new Set(moved).size).toBe(moved.length);
  for (const x of moved) {
    expect(x).toBeGreaterThan(0);
    expect(x).toBeLessThan(100);
  }
});
