// The android's skeleton. Pure maths: joint angles in, joint positions out.
//
// Local space has its origin on the ground between the feet, +x is the way the
// android faces and -y is up. Limb angles are measured from hanging straight
// down, positive swinging forward. "Near" limbs are on the viewer's side.
import { clamp, mix, smooth, TAU, type Point } from "./vector";

export const BONES = {
  thigh: 3.7,
  shin: 3.6,
  /** Ankle to sole. */
  foot: 1.4,
  torso: 5.6,
  shoulder: 4.7,
  upper: 4.1,
  fore: 3.9,
  /** Neck joint to the middle of the helmet. */
  head: 4.5,
};
const LEG = BONES.thigh + BONES.shin;

/** Every animated channel. Poses are plain records so they can be blended. */
export type Pose = {
  /** Hip offset from standing: forward and down. */
  hipX: number;
  hipY: number;
  /** Torso and head tilt, positive forward. The head's is independent of the torso's. */
  lean: number;
  head: number;
  /** Shoulder and elbow. The elbow adds to the shoulder. */
  nearArm: number;
  nearElbow: number;
  farArm: number;
  farElbow: number;
  /** Hip and knee. The knee folds the shin backwards. */
  nearLeg: number;
  nearKnee: number;
  farLeg: number;
  farKnee: number;
  /** Foot pitch, positive toes down. */
  nearFoot: number;
  farFoot: number;
  /** 0 is a side view, 1 is square on: shoulders and hips move apart. */
  spread: number;
};
const CHANNELS = [
  "hipX", "hipY", "lean", "head", "nearArm", "nearElbow", "farArm", "farElbow",
  "nearLeg", "nearKnee", "farLeg", "farKnee", "nearFoot", "farFoot", "spread",
] as const satisfies readonly (keyof Pose)[];

export const REST: Pose = {
  hipX: 0, hipY: 0.25, lean: 0.03, head: 0,
  nearArm: -0.16, nearElbow: 0.34, farArm: 0.2, farElbow: 0.3,
  nearLeg: 0.2, nearKnee: 0.36, farLeg: 0.28, farKnee: 0.36,
  nearFoot: 0, farFoot: 0, spread: 0,
};

export type Side = "near" | "far";
export type Arm = { shoulder: Point; elbow: Point; hand: Point; angle: number };
export type Leg = { hip: Point; knee: Point; ankle: Point; pitch: number };
export type Skeleton = {
  hip: Point;
  chest: Point;
  neck: Point;
  head: Point;
  lean: number;
  tilt: number;
  arms: Record<Side, Arm>;
  legs: Record<Side, Leg>;
};

const along = (p: Point, angle: number, length: number): Point => ({
  x: p.x + Math.sin(angle) * length,
  y: p.y + Math.cos(angle) * length,
});

/** Forward kinematics: walks every joint outward from the hips. */
export function solve(p: Pose): Skeleton {
  const hip = { x: p.hipX, y: p.hipY - LEG - BONES.foot };
  // Leaning forward moves the chest towards +x.
  const spine = (d: number, side = 0): Point => ({
    x: hip.x + Math.sin(p.lean) * d + Math.cos(p.lean) * side,
    y: hip.y - Math.cos(p.lean) * d + Math.sin(p.lean) * side,
  });
  const neck = spine(BONES.torso);
  const arm = (side: number, a: number, e: number): Arm => {
    const shoulder = spine(BONES.shoulder, side);
    const elbow = along(shoulder, a, BONES.upper);
    return { shoulder, elbow, hand: along(elbow, a + e, BONES.fore), angle: a + e };
  };
  const leg = (side: number, a: number, k: number, pitch: number): Leg => {
    const top = { x: hip.x + side, y: hip.y };
    const knee = along(top, a, BONES.thigh);
    return { hip: top, knee, ankle: along(knee, a - k, BONES.shin), pitch };
  };
  return {
    hip,
    chest: spine(BONES.torso / 2),
    neck,
    head: { x: neck.x + Math.sin(p.head) * BONES.head, y: neck.y - Math.cos(p.head) * BONES.head },
    lean: p.lean,
    tilt: p.head,
    arms: {
      near: arm(mix(-1.5, -3.5, p.spread), p.nearArm, p.nearElbow),
      far: arm(mix(1.9, 3.5, p.spread), p.farArm, p.farElbow),
    },
    legs: {
      near: leg(mix(-1, -2, p.spread), p.nearLeg, p.nearKnee, p.nearFoot),
      far: leg(mix(1.1, 2, p.spread), p.farLeg, p.farKnee, p.farFoot),
    },
  };
}

/** Inverse kinematics: hip and knee angles that put the ankle at (dx, dy) from the hip. */
export function reach(dx: number, dy: number): { leg: number; knee: number } {
  const { thigh: a, shin: b } = BONES;
  const d = clamp(Math.hypot(dx, dy), Math.abs(a - b) + 0.05, a + b - 0.01);
  const aim = Math.atan2(dx, dy);
  const hip = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1));
  const shin = Math.acos(clamp((b * b + d * d - a * a) / (2 * b * d), -1, 1));
  return { leg: aim + hip, knee: hip + shin };
}

/** Sets both legs so the ankles land on the given points, measured from the ground. */
function plant(p: Pose, near: Point, far: Point): Pose {
  const hipY = p.hipY - LEG - BONES.foot;
  const n = reach(near.x - (p.hipX + mix(-1, -2, p.spread)), near.y - BONES.foot - hipY);
  const f = reach(far.x - (p.hipX + mix(1.1, 2, p.spread)), far.y - BONES.foot - hipY);
  return { ...p, nearLeg: n.leg, nearKnee: n.knee, farLeg: f.leg, farKnee: f.knee };
}

export function blend(a: Pose, b: Pose, k: number): Pose {
  const out = { ...a };
  for (const key of CHANNELS) out[key] = mix(a[key], b[key], k);
  return out;
}

/** Height of the lower foot: 0 on the ground, negative in the air. */
const lowest = (p: Pose) => {
  const { near, far } = solve(p).legs;
  return Math.max(near.ankle.y, far.ankle.y) + BONES.foot;
};

/** Lowers or raises the hips so the lower foot is as high as `like` holds it: on the ground, or mid-bound. */
export const ground = (p: Pose, like?: Pose): Pose => ({ ...p, hipY: p.hipY - lowest(p) + (like ? Math.min(0, lowest(like)) : 0) });

// ---------------------------------------------------------------- Clips

/** Distance one foot covers while planted, and the share of a step it spends planted. */
const stride = (effort: number) => mix(7.4, 9, effort);
const duty = (effort: number) => mix(0.6, 0.34, effort);
/** World units travelled per full stride cycle. Driving the phase with this keeps planted feet still. */
export const cycleLength = (effort: number) => stride(effort) / duty(effort);

export function idle(t: number): Pose {
  const breath = Math.sin(t / 26);
  return plant(
    {
      ...REST,
      hipY: 0.45 + breath * 0.22,
      lean: 0.04 + breath * 0.012,
      head: Math.sin(t / 41) * 0.035,
      nearArm: -0.2 + breath * 0.05,
      farArm: 0.26 - breath * 0.05,
      nearElbow: 0.42 + breath * 0.06,
    },
    { x: -1.6, y: 0 },
    { x: 1.9, y: 0 },
  );
}

function step(phase: number, effort: number): Point & { pitch: number } {
  const d = duty(effort),
    STRIDE = stride(effort),
    p = ((phase % 1) + 1) % 1;
  if (p < d) {
    const k = p / d;
    return { x: mix(STRIDE / 2, -STRIDE / 2, k), y: 0, pitch: k < 0.2 ? mix(-0.35, 0, k * 5) : k > 0.7 ? mix(0, 0.6, (k - 0.7) / 0.3) : 0 };
  }
  const k = (p - d) / (1 - d);
  return {
    x: mix(-STRIDE / 2, STRIDE / 2, smooth(k)),
    y: -Math.sin(Math.PI * Math.pow(k, 0.8)) * mix(1.8, 4.2, effort),
    pitch: mix(0.7, -0.35, smooth(k)),
  };
}

/** How far the hips must sink for the leg to reach a foot this far ahead or behind. */
const sink = (foot: Point) => LEG + foot.y - Math.sqrt((LEG - 0.02) ** 2 - foot.x ** 2);

/** Walk to run. `effort` is 0–1 of full speed and `phase` counts stride cycles. */
export function run(phase: number, effort: number): Pose {
  const near = step(phase, effort),
    far = step(phase + 0.5, effort);
  const swing = Math.cos(phase * TAU);
  const bob = Math.cos(phase * TAU * 2 - 0.6);
  const hipX = 0.4 * effort;
  const p = plant(
    {
      ...REST,
      hipX,
      hipY: Math.max(0.9 + bob * mix(0.3, 0.75, effort), sink(near), sink(far)),
      lean: mix(0.08, 0.26, effort),
      head: mix(0.02, 0.09, effort) + bob * 0.03,
      // Arms counter the legs.
      nearArm: -0.1 - swing * mix(0.5, 1.05, effort),
      nearElbow: mix(0.5, 1.3, effort) - swing * 0.3,
      farArm: 0.1 + swing * mix(0.5, 1.05, effort),
      farElbow: mix(0.5, 1.3, effort) + swing * 0.3,
    },
    // Each foot swings from under its own hip.
    { x: near.x + hipX - 1, y: near.y },
    { x: far.x + hipX + 1.1, y: far.y },
  );
  return { ...p, nearFoot: near.pitch, farFoot: far.pitch };
}

/** In the air. `v` is vertical speed over jump speed: -1 leaving the ground, 1 falling fast. */
export function airborne(v: number, t: number): Pose {
  const rise: Pose = {
    ...REST, hipY: -0.6, lean: 0.16, head: -0.14,
    nearArm: -1.15, nearElbow: 0.6, farArm: 2.25, farElbow: 0.4,
    nearLeg: 1.35, nearKnee: 1.75, farLeg: -0.45, farKnee: 0.5, nearFoot: 0.3, farFoot: 0.8,
  };
  const flap = Math.sin(t / 2.6) * 0.32;
  const fall: Pose = {
    ...REST, hipY: -0.4, lean: -0.08, head: 0.16,
    nearArm: -2.2 + flap, nearElbow: -0.3, farArm: 2.2 - flap, farElbow: 0.3, spread: 0.6,
    nearLeg: 0.75, nearKnee: 1.15, farLeg: -0.2, farKnee: 0.75, nearFoot: -0.1, farFoot: 0.35,
  };
  return blend(rise, fall, smooth((v + 0.35) / 1.1));
}

/** Just touched down: `k` runs 1 → 0 as it stands back up. */
export function landing(k: number): Pose {
  return plant(
    { ...REST, hipY: 0.45 + 2.9 * k, lean: 0.05 + 0.32 * k, head: 0.2 * k, nearArm: -0.2 - 0.7 * k, nearElbow: 0.4 + 0.3 * k, farArm: 0.26 + 0.9 * k, farElbow: 0.3 },
    { x: -1.6 - k, y: 0 },
    { x: 1.9 + k, y: 0 },
  );
}

/** Hand over hand, seen from behind. `phase` counts pairs of rungs. */
export function climbing(phase: number): Pose {
  const s = 0.5 + 0.5 * Math.sin(phase * TAU),
    o = 1 - s;
  return {
    ...REST, hipX: 0, hipY: 0.2, lean: (s - o) * 0.05, head: (s - o) * 0.06, spread: 1,
    nearArm: -mix(1.35, 2.35, s), nearElbow: -mix(1.65, 0.95, s),
    farArm: mix(1.35, 2.35, o), farElbow: mix(1.65, 0.95, o),
    nearLeg: -mix(0.3, 1.05, o), nearKnee: -mix(0.45, 1.5, o),
    farLeg: mix(0.3, 1.05, s), farKnee: mix(0.45, 1.5, s),
    nearFoot: 0, farFoot: 0,
  };
}

/** Hanging by both hands, legs trailing. `swing` is the trailing angle. */
export function hanging(swing: number, t: number): Pose {
  const kick = Math.sin(t / 7) * 0.16;
  return {
    ...REST, hipY: -0.8, lean: swing * 0.4, head: -0.12,
    spread: 0.8,
    nearArm: -2.62 + swing * 0.2, nearElbow: -0.75, farArm: 2.62 + swing * 0.2, farElbow: 0.75,
    nearLeg: swing + 0.25 + kick, nearKnee: 0.55 - kick, farLeg: swing - 0.05 - kick, farKnee: 0.45 + kick,
    nearFoot: 0.5, farFoot: 0.5,
  };
}

/** Held by the scruff: everything dangles and paddles. */
export function dangling(t: number): Pose {
  const w = Math.sin(t / 6),
    u = Math.cos(t / 6);
  return {
    ...REST, hipY: -0.6, lean: w * 0.07, head: -w * 0.1,
    nearArm: -0.9 + w * 0.7, nearElbow: 0.9, farArm: 0.9 + w * 0.7, farElbow: 0.7,
    nearLeg: 0.2 + u * 0.65, nearKnee: 0.8 - u * 0.4, farLeg: 0.2 - u * 0.65, farKnee: 0.8 + u * 0.4,
    nearFoot: 0.5, farFoot: 0.5,
  };
}

/** Being a tree, with conviction. */
export function planted(t: number): Pose {
  const sway = Math.sin(t / 22) * 0.1;
  return { ...REST, hipY: 0.2, lean: sway * 0.6, head: -sway, nearArm: -2.2 + sway, nearElbow: -0.5, farArm: 2.2 + sway, farElbow: 0.5, spread: 1, nearLeg: 0, nearKnee: 0, farLeg: 0, farKnee: 0 };
}

/** Sat down with its legs out. */
export function sitting(t: number): Pose {
  const tap = Math.max(0, Math.sin(t / 11)) * 0.25;
  return { ...REST, hipX: -2, hipY: LEG - 0.9, lean: -0.12, head: 0.18 + Math.sin(t / 50) * 0.05, nearArm: -0.5, nearElbow: 0.15, farArm: 0.8, farElbow: 0.4, nearLeg: 1.5, nearKnee: 0.1, farLeg: 1.75, farKnee: 0.6, nearFoot: -1.35 + tap, farFoot: -1.1 };
}

/** Things it does when nobody is asking it to do anything. */
export function fidget(ticks: number): Pose {
  const base = idle(ticks);
  if (ticks > 1500) return blend(base, sitting(ticks), smooth((ticks - 1500) / 24));
  const cycle = ticks % 420,
    turn = Math.floor(ticks / 420) % 3;
  if (ticks < 180 || cycle > 130) return base;
  const k = smooth(cycle / 12) * smooth((130 - cycle) / 16);
  if (turn === 0) {
    // Looks up and down its own arm.
    return blend(base, { ...base, head: 0.24 + Math.sin(cycle / 9) * 0.1, farArm: 1.35, farElbow: 0.55 + Math.sin(cycle / 12) * 0.5 }, k);
  }
  if (turn === 1) {
    // Waves at nobody in particular.
    return blend(base, { ...base, lean: -0.05, head: -0.12, farArm: 2.5, farElbow: 0.35 + Math.sin(cycle / 5) * 0.5 }, k);
  }
  // Scratches its helmet.
  return blend(base, { ...base, head: 0.16, farArm: 2.2, farElbow: 1.1 + Math.sin(cycle / 3) * 0.14 }, k);
}

/** Both hands up, steadying whatever is on its head. */
export function carrying(base: Pose, strain: number): Pose {
  return { ...base, lean: base.lean * 0.5, head: base.head * 0.3, spread: 0.8, nearArm: -2.5 + strain * 0.05, nearElbow: -0.45, farArm: 2.5 + strain * 0.05, farElbow: 0.45 };
}

/** Follow-through after letting go. `k` runs 0 → 1. */
export function throwing(base: Pose, k: number): Pose {
  const swing = smooth(k / 0.35),
    ease = smooth((k - 0.5) / 0.5);
  const thrown = { ...base, lean: base.lean + 0.34 * swing, head: base.head + 0.1, nearArm: mix(3, 0.75, swing), nearElbow: mix(0.5, 0.15, swing), farArm: mix(3, 1.05, swing), farElbow: mix(0.4, 0.15, swing) };
  return blend(thrown, base, ease);
}

/** Reaches out to press, talk or shake. `k` runs 0 → 1. */
export function using(base: Pose, k: number): Pose {
  const out = smooth(k / 0.25) * smooth((1 - k) / 0.4);
  return blend(base, { ...base, lean: base.lean + 0.12, farArm: 1.5, farElbow: 0.12 }, out);
}

// ---------------------------------------------------------------- Secondary motion

/** A damped spring, stepped once per tick, for anything that should lag and settle. */
export class Spring {
  v = 0;
  constructor(
    public x = 0,
    readonly stiffness = 0.12,
    readonly damping = 0.8,
  ) {}
  step(target: number, push = 0) {
    this.v = (this.v + (target - this.x) * this.stiffness + push) * this.damping;
    this.x += this.v;
    return this.x;
  }
  reset(x = 0) {
    this.x = x;
    this.v = 0;
  }
}
