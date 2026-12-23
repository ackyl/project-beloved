import { expect, it } from "vitest";
import { buildBlock } from "../game/level/block";
import { fall, type Loose } from "../rendering/loose";
import * as rig from "../rendering/rig";
import { ivory, partsLost } from "../rendering/robot";
import { T } from "../rendering/vector";

const soles = (p: rig.Pose) => {
  const { near, far } = rig.solve(p).legs;
  return [near.ankle, far.ankle].map((a) => ({ x: a.x, y: a.y + rig.BONES.foot }));
};
const gap = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

it("bends the hip and knee so the ankle lands where it was asked to", () => {
  for (const [x, y] of [[0, 6.5], [3, 5], [-3, 5.5], [2, 3]]) {
    const { leg, knee } = rig.reach(x, y);
    const pose = { ...rig.REST, nearLeg: leg, nearKnee: knee };
    const { hip, ankle } = rig.solve(pose).legs.near;
    expect(ankle.x - hip.x).toBeCloseTo(x, 4);
    expect(ankle.y - hip.y).toBeCloseTo(y, 4);
  }
});

it("never stretches a bone, whatever the clip", () => {
  const clips = [rig.idle(9), rig.run(0.3, 1), rig.airborne(-0.3, 4), rig.landing(1), rig.climbing(0.2), rig.hanging(0.3, 5), rig.dangling(8), rig.sitting(3), rig.carrying(rig.idle(0), 1)];
  for (const pose of clips) {
    const { legs } = rig.solve(pose);
    for (const leg of [legs.near, legs.far]) {
      expect(gap(leg.hip, leg.knee)).toBeCloseTo(rig.BONES.thigh, 4);
      expect(gap(leg.knee, leg.ankle)).toBeCloseTo(rig.BONES.shin, 4);
    }
  }
});

it("keeps the planted foot still on the ground through a whole stride", () => {
  for (const effort of [0.2, 0.6, 1]) {
    const steps = 200,
      travel = rig.cycleLength(effort) / steps;
    let planted = 0;
    for (let i = 0; i < steps; i++) {
      const a = soles(rig.run(i / steps, effort)),
        b = soles(rig.run((i + 1) / steps, effort));
      for (const side of [0, 1]) {
        if (Math.abs(a[side].y) > 1e-6 || Math.abs(b[side].y) > 1e-6) continue;
        planted++;
        // The body moves on by `travel`, so the foot must move back by as much.
        expect(Math.abs(b[side].x - a[side].x + travel)).toBeLessThan(0.001);
      }
    }
    expect(planted).toBeGreaterThan(steps * 0.5);
  }
});

it("stands every pose on the ground", () => {
  for (const pose of [rig.landing(1), rig.dangling(4), rig.airborne(0.2, 3)])
    expect(Math.max(...soles(rig.ground(pose)).map((s) => s.y))).toBeCloseTo(0, 5);
});

it("gives an old body the same missing limbs every time", () => {
  let missing = 0;
  for (let attempt = 1; attempt <= 40; attempt++) {
    const body = { attempt, pose: "flat" };
    expect([...partsLost(body)]).toEqual([...partsLost({ ...body })]);
    missing += partsLost(body).size;
  }
  expect(missing).toBeGreaterThan(20);
});

it("drops a loose limb onto the street and lets it rest", () => {
  const level = buildBlock();
  const arm: Loose = { kind: "nearArm", x: 6 * T, y: 27 * T, vx: 0.5, vy: -2, a: 0.4, va: 0.2, bend: 0.3, age: 0, resting: false, colors: ivory };
  for (let i = 0; i < 400; i++) fall(arm, level);
  expect(arm.resting).toBe(true);
  expect(arm.y).toBeGreaterThan(29 * T);
  expect(arm.y).toBeLessThan(30 * T);
});
