import { expect, it } from "vitest";
import { panorama, T } from "../rendering/scenery";
import { buildBlock } from "../game/level/block";

const block = buildBlock();

it("keeps the panorama behind the viewport at all four map edges", () => {
  for (const [w, h] of [[540, 304], [730, 210], [315, 304], [424, 238]]) {
    for (const x of [0, block.w * T - w]) {
      for (const y of [0, block.h * T - h]) {
        const sky = panorama(w, h, x, y, block);
        expect(sky.x).toBeLessThanOrEqual(0);
        expect(sky.y).toBeLessThanOrEqual(0);
        expect(sky.x + sky.width).toBeGreaterThanOrEqual(w);
        expect(sky.y + sky.height).toBeGreaterThanOrEqual(h);
      }
    }
  }
});

it("moves the entire skyline together more slowly than the street", () => {
  const start = panorama(540, 304, 0, 0, block);
  const moved = panorama(540, 304, 100, 100, block);
  expect(start.x - moved.x).toBe(17);
  expect(start.y - moved.y).toBeGreaterThan(0);
  expect(start.y - moved.y).toBeLessThan(100);
});
