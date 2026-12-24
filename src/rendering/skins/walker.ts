// The four-legged automaton, shared by two skins. It borrows the two-legged
// rig: each diagonal pair of legs follows one of the rig's legs, so every clip
// still works and planted feet stay planted. A skin supplies only the shell.
import type { PartKind } from "../loose";
import { solve, type Pose } from "../rig";
import { partsLost, type Face, type OldBody, type Slack } from "../robot";
import { clamp, dot, glow, hash, line, mix, TAU, type Brush, type Point } from "../vector";
import { charms, stroke } from "./fittings";
import type { PlayerLook } from "./skin";

export type Tone = {
  light: string;
  mid: string;
  dark: string;
  /** Legs. */
  limb: string;
  limbLight: string;
  limbDark: string;
  visor: string;
  eye: string;
  eyeRgb: string;
};
export type Shell = {
  fresh: Tone;
  worn: Tone;
  tint(k: Tone, b: OldBody): Tone;
  /** The body, centred on the origin with its nose at +x. About 20 long and 9 deep. */
  hull(c: Brush, k: Tone, seed: number): void;
  /** The same shell from above, nose up, for climbing away from the viewer. */
  back(c: Brush, k: Tone): void;
  eyes(c: Brush, k: Tone, face: Face, t: number): void;
  leg(c: Brush, root: Point, knee: Point, foot: Point, k: Tone, far: boolean): void;
  /** Flattened, 38 by 5, standing on the origin. */
  plank(c: Brush, k: Tone): void;
  /** Folded into a 10 unit cube. */
  cube(c: Brush, k: Tone): void;
  /** Blown up round, radius 8.6, centred on the origin. */
  ball(c: Brush, k: Tone, t: number): void;
  bolt(c: Brush): void;
};

const BONE = 6.4;
/** The knee between two points, bent outwards on the given side. */
function knee(root: Point, foot: Point, side: number): Point {
  const dx = foot.x - root.x,
    dy = foot.y - root.y,
    d = Math.max(0.1, Math.hypot(dx, dy)),
    out = Math.sqrt(Math.max(0.6, BONE * BONE - (d * d) / 4));
  return { x: (root.x + foot.x) / 2 + (dy / d) * out * side, y: (root.y + foot.y) / 2 - (dx / d) * out * side };
}
const turned = (p: Point, a: number, at: Point): Point => ({ x: at.x + p.x * Math.cos(a) - p.y * Math.sin(a), y: at.y + p.x * Math.sin(a) + p.y * Math.cos(a) });

export function walker(shell: Shell) {
  const leg = (c: Brush, root: Point, foot: Point, side: number, k: Tone, far: boolean) => shell.leg(c, root, knee(root, foot, side), foot, k, far);

  /** Where the hull sits for a pose on the ground or in the air. */
  function seat(pose: Pose) {
    const s = solve(pose);
    return { s, at: { x: s.hip.x * 0.7, y: s.hip.y - 4.4 }, tilt: -0.09 + (pose.lean - 0.03) * 0.42 };
  }

  function player(c: Brush, pose: Pose, look: PlayerLook) {
    const k = shell.fresh,
      gone = look.missing ?? new Set<PartKind>();
    const body = (at: Point, tilt: number, flip = false) => {
      c.save();
      c.translate(at.x, at.y);
      c.rotate(tilt);
      if (flip) c.scale(1, -1);
      shell.hull(c, k, 0);
      if (look.rebuilt) {
        // Patches from the neighbours' things.
        dot(c, -3.4, 0.2, 1.7, "#e0563f");
        line(c, "#f4e2b8", 0.7, [-4.6, 0.2, -2.2, 0.2]);
        line(c, "#4c8fd0", 1.2, [-0.6, -3.2, -0.6, 2.2]);
      }
      shell.eyes(c, k, look.face, look.t);
      c.restore();
    };
    if (look.assembled !== undefined) {
      // Printed from the feet up.
      c.beginPath();
      c.rect(-18, mix(1, -26, look.assembled), 36, 40);
      c.clip();
    }
    if (look.stance === "climb") {
      const s = solve(pose);
      const at = { x: 0, y: -11.4 };
      for (const side of ["far", "near"] as const) {
        const dir = side === "near" ? -1 : 1;
        if (!gone.has(`${side}Arm`)) leg(c, { x: dir * 3.2, y: at.y - 5 }, { x: dir * 5.6, y: s.arms[side].hand.y }, dir, k, false);
        if (!gone.has(`${side}Leg`)) leg(c, { x: dir * 3.2, y: at.y + 6 }, { x: dir * 5.6, y: Math.min(0, s.legs[side].ankle.y + 1.4) }, dir * -1, k, false);
      }
      c.save();
      c.translate(at.x, at.y);
      shell.back(c, k);
      c.restore();
      return;
    }
    if (look.stance === "hang") {
      // Holding on by the front feet, the rest swinging below.
      const s = solve(pose),
        hand = { x: (s.arms.near.hand.x + s.arms.far.hand.x) / 2, y: Math.min(s.arms.near.hand.y, s.arms.far.hand.y) };
      const at = { x: hand.x - 3.4 + pose.hipX * 0.4, y: hand.y + 13.5 },
        tilt = -1.12 + pose.lean * 0.5;
      const front = turned({ x: 5.6, y: 1.5 }, tilt, at),
        rear = turned({ x: -6, y: 1.5 }, tilt, at);
      const foot = (side: "near" | "far") => ({ x: rear.x + (s.legs[side].ankle.x - s.legs[side].hip.x) * 1.2 + (side === "far" ? 2.4 : 0), y: rear.y + 9.4 });
      leg(c, front, s.arms.far.hand, 1, k, true);
      leg(c, rear, foot("far"), -1, k, true);
      body(at, tilt);
      leg(c, rear, foot("near"), -1, k, false);
      if (!gone.has("nearArm")) leg(c, front, s.arms.near.hand, 1, k, false);
      return;
    }
    if (look.stance === "sit") {
      const at = { x: 0, y: -8.6 },
        tilt = -0.42;
      leg(c, turned({ x: 5.4, y: 2 }, tilt, at), { x: 8.6, y: 0 }, 1, k, true);
      body(at, tilt + pose.head * 0.3);
      leg(c, turned({ x: -5.6, y: 2 }, tilt, at), { x: -9, y: 0 }, -1, k, false);
      leg(c, turned({ x: 4.8, y: 2 }, tilt, at), { x: 6.6, y: 0 }, 1, k, false);
      return;
    }
    const { s, at, tilt } = seat(pose);
    const sink = look.stance === "plant" ? 4 : 0;
    at.y += sink;
    const root = (front: boolean) => turned({ x: front ? 5.8 : -6, y: 1.6 }, tilt, at);
    // Diagonal pairs move together: a trot.
    const foot = (front: boolean, pair: "near" | "far", dx: number): Point => ({
      x: (front ? 7.8 : -7.6) + dx + s.legs[pair].ankle.x - s.legs[pair].hip.x,
      y: Math.min(sink, s.legs[pair].ankle.y + 1.4),
    });
    if (!gone.has("farArm")) leg(c, root(true), foot(true, "far", 1.4), 1, k, true);
    if (!gone.has("farLeg")) leg(c, root(false), foot(false, "near", 1.4), -1, k, true);
    body(at, tilt + pose.head * 0.12);
    if (!gone.has("nearLeg")) leg(c, root(false), foot(false, "far", 0), -1, k, false);
    if (!gone.has("nearArm")) leg(c, root(true), foot(true, "near", 0), 1, k, false);
  }

  function body(c: Brush, x: number, feet: number, b: OldBody, t: number, reduced: boolean, slack: Slack = { dangle: 0, swing: 0 }) {
    const n = b.attempt ?? 0,
      k = shell.tint(b.trait === "charged" ? { ...shell.worn, eye: "#fff27a", eyeRgb: "255,230,110" } : shell.worn, b),
      lost = partsLost(b),
      flip = n % 2 === 1;
    const swing = flip ? -slack.swing : slack.swing;
    if (b.trait === "charged") glow(c, x, feet - 7, 22, "255,225,110", reduced ? 0.45 : 0.42 + Math.sin(t / 9) * 0.12);
    c.save();
    c.translate(x, feet);
    if (flip) c.scale(-1, 1);
    const face: Face = b.trait === "charged" ? "open" : "off";
    /** Hull at a tilt with its legs gone slack. */
    const slumped = (at: Point, tilt: number, size: number, feetAt: [number, number, number][]) => {
      c.save();
      c.scale(size, size);
      const limbs = feetAt.map(([front, dx, dy], i) => {
        const root = turned({ x: front ? 5.8 : -6, y: 1.6 }, tilt, at),
          hang = { x: root.x + swing * 6, y: root.y + 9.5 };
        return { root, foot: { x: mix(dx, hang.x, slack.dangle), y: mix(dy, hang.y, slack.dangle) }, side: front ? 1 : -1, part: (["farArm", "farLeg", "nearLeg", "nearArm"] as const)[i] };
      });
      for (const l of limbs.slice(0, 2)) if (!lost.has(l.part)) leg(c, l.root, l.foot, l.side, k, true);
      c.save();
      c.translate(at.x, at.y);
      c.rotate(tilt);
      shell.hull(c, k, n);
      shell.eyes(c, k, face, t);
      c.restore();
      for (const l of limbs.slice(2)) if (!lost.has(l.part)) leg(c, l.root, l.foot, l.side, k, false);
      c.restore();
    };
    let top = -10;
    if (b.trait === "flat") shell.plank(c, k);
    else if (b.trait === "balloon") {
      c.translate(0, (reduced || b.grounded ? 0 : Math.sin(t / 18 + n) * 0.8) - 8.8);
      for (const [dx, a] of [[-5, -0.6], [-2, -0.2], [3, 0.2], [5.6, 0.6]]) {
        const w = a + swing * 0.8 + (reduced ? 0 : Math.sin(t / 14 + dx) * 0.16),
          root = { x: dx, y: 5.6 },
          mid = { x: dx + Math.sin(w) * 2.6, y: 5.6 + Math.cos(w) * 2 };
        shell.leg(c, root, mid, { x: mid.x + Math.sin(w) * 2, y: mid.y + 1.4 }, k, Math.abs(dx) < 4);
      }
      shell.ball(c, k, t);
      shell.eyes(c, k, "joy", t);
    } else if (b.trait === "spring") {
      const squash = (b.squash ?? 0) / 12,
        rise = mix(6.6, 2.2, squash);
      line(c, k.limbDark, 1.8, [-5.4, -0.9, 5.4, -0.9]);
      for (const dx of [-3.4, 3.4])
        stroke(c, [[1.9, k.limbDark], [1, "#e6b84a"]], () => {
          for (let i = 0; i <= 40; i++) c.lineTo(dx + Math.sin((i / 40) * TAU * 3) * 2.3, -1.6 - (i / 40) * rise + Math.cos((i / 40) * TAU * 3) * 0.5);
        });
      c.translate(0, -rise - 4.6);
      c.scale(0.72, 0.72 - squash * 0.12);
      for (const side of [-1, 1]) leg(c, { x: side * 6, y: 1 }, { x: side * (10 + squash * 2) + swing * 4, y: 7 - squash * 2 }, side, k, false);
      shell.hull(c, k, n);
      shell.eyes(c, k, squash > 0.2 ? "joy" : "open", t);
    } else if (b.pose === "cube") shell.cube(c, k);
    else if (b.pose === "upright") {
      // Sat back on its haunches, nose to the sky.
      slumped({ x: -0.6, y: -11.6 }, -1.12, 0.84, [[1, 5.6, -9], [0, 3.4, 0], [0, 6.2, 0], [1, 7, -7]]);
      top = -17;
    } else if (b.pose === "upside") {
      slumped({ x: 0, y: -10.4 }, 1.32, 0.84, [[1, 6.4, -1], [0, 4, -24], [0, -4.4, -23], [1, -7, -2]]);
      top = -17;
    } else {
      const loose = hash(n, 5);
      slumped({ x: 0, y: -4.3 }, 0.03, 0.94, [[1, 10.6, 0], [0, -11, 0], [0, -10 + loose * 3, 0], [1, 9.4 - loose * 3, 0]]);
      top = -9;
    }
    charms(c, b, top, t, reduced);
    c.restore();
  }

  return {
    player,
    body,
    part(c: Brush, kind: PartKind, bend: number) {
      if (kind === "bolt") return shell.bolt(c);
      shell.leg(c, { x: 0, y: -4.4 }, { x: 0, y: 0 }, { x: Math.sin(bend) * 5, y: Math.cos(bend) * 5 }, shell.fresh, false);
    },
    carry(pose: Pose): Point {
      const { at } = seat(pose);
      return { x: at.x + 0.5, y: at.y - 4.9 };
    },
  };
}
/** Flicker for an eye that is worried or half broken. */
export const flicker = (face: Face, t: number) => (face === "worry" ? (t % 14 < 9 ? 1 : 0.35) : face === "blink" || face === "off" ? 0 : clamp(0.85 + Math.sin(t / 16) * 0.15));
