// The immortal lump of clay. It hangs off the same skeleton as the android,
// but squashes where the android would bend.
import { solve, type Pose } from "../rig";
import type { Face, OldBody, Slack } from "../robot";
import { blob, box, clamp, dot, glow, hash, line, mix, type Brush, type Point } from "../vector";
import { charms, stroke } from "./fittings";
import { texture } from "./kit";
import type { PlayerLook } from "./skin";

export type Clay = { light: string; mid: string; dark: string };
export const fresh: Clay = { light: "#e58a68", mid: "#c4573a", dark: "#8a321e" };
const worn: Clay = { light: "#d99a7e", mid: "#b56a50", dark: "#7c4030" };
const tints: Record<string, Clay> = {
  fried: { light: "#a8694a", mid: "#7a4430", dark: "#472419" },
  wet: { light: "#d08d78", mid: "#9c5646", dark: "#642f28" },
  zapped: { light: "#8b7f80", mid: "#5f5557", dark: "#393234" },
  melted: { light: "#f0a878", mid: "#d5764a", dark: "#9c4528" },
  rusty: { light: "#c98450", mid: "#a35c30", dark: "#683618" },
  leafy: { light: "#b5a86a", mid: "#8b8248", dark: "#56522a" },
};
const glazed: Clay = { light: "#f08a78", mid: "#cf3a30", dark: "#861c1c" };
const warm: Clay = { light: "#ffd9a0", mid: "#e39a4c", dark: "#a05a20" };

/** Fills the current path as a lump of clay: lit from the upper left, thumbprinted, soft at the rim. */
function clay(c: Brush, k: Clay, x: number, y: number, r: number, print = 0.55) {
  const g = c.createRadialGradient(x - r * 0.4, y - r * 0.55, r * 0.1, x, y, r * 1.15);
  g.addColorStop(0, k.light);
  g.addColorStop(0.5, k.mid);
  g.addColorStop(1, k.dark);
  c.fillStyle = g;
  c.fill();
  c.save();
  c.clip();
  texture(c, "clay", x - r * 2.2, y - r * 2.2, x + r * 2.2, y + r * 2.2, print, 0.1);
  c.restore();
}
/** Points nudged a little, on twos, the way stop-motion clay never sits still. */
const boil = (points: number[], t: number, seed: number, amount = 0.22) => points.map((p, i) => p + (hash(i + seed * 13, Math.floor(t / 9) % 5) - 0.5) * 2 * amount);

function stub(c: Brush, a: Point, b: Point, ra: number, rb: number, k: Clay) {
  const angle = Math.atan2(b.y - a.y, b.x - a.x),
    len = Math.hypot(b.x - a.x, b.y - a.y);
  c.save();
  c.translate(a.x, a.y);
  c.rotate(angle);
  c.beginPath();
  c.arc(0, 0, ra, Math.PI / 2, -Math.PI / 2);
  c.lineTo(len, -rb);
  c.arc(len, 0, rb, -Math.PI / 2, Math.PI / 2);
  c.closePath();
  const g = c.createLinearGradient(0, -ra * Math.sign(Math.cos(angle) || 1), 0, ra * Math.sign(Math.cos(angle) || 1));
  g.addColorStop(0, k.light);
  g.addColorStop(0.45, k.mid);
  g.addColorStop(1, k.dark);
  c.fillStyle = g;
  c.fill();
  c.restore();
}

function visage(c: Brush, x: number, y: number, face: Face, s = 1) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  const ink = "#2b0f0a";
  if (face === "crossed" || face === "off" || face === "dizzy")
    for (const dx of [-2.3, 2.3]) {
      line(c, ink, 0.7, [dx - 0.9, -2.3, dx + 0.9, -0.5]);
      line(c, ink, 0.7, [dx + 0.9, -2.3, dx - 0.9, -0.5]);
    }
  else if (face === "blink") for (const dx of [-2.3, 2.3]) line(c, ink, 0.7, [dx - 0.9, -1.3, dx + 0.9, -1.3]);
  else
    for (const dx of [-2.3, 2.3]) {
      dot(c, dx, -1.5, 1.05, ink, face === "worry" ? 1.35 : 1.15);
      dot(c, dx + 0.35, -1.95, 0.34, "#fff6ea");
    }
  if (face === "off" || face === "crossed") line(c, ink, 0.7, [-1.6, 2.6, 0, 2.1, 1.8, 2.7]);
  else if (face === "worry" || face === "dizzy") dot(c, 0.2, 2.6, 1, ink, 1.3);
  else {
    // The grin, with its two square teeth.
    const wide = face === "joy" ? 3.4 : 2.9,
      deep = face === "joy" ? 3.6 : 2.6;
    c.beginPath();
    c.moveTo(-wide, 0.9);
    c.quadraticCurveTo(0, 1.9, wide, 0.4);
    c.quadraticCurveTo(wide * 0.7, 0.9 + deep, 0.2, 1 + deep);
    c.quadraticCurveTo(-wide * 0.7, 0.9 + deep, -wide, 0.9);
    c.closePath();
    c.fillStyle = "#3a100c";
    c.fill();
    c.save();
    c.clip();
    dot(c, 0.4, 1.4 + deep, 1.8, "#b8443c", 1.1);
    box(c, -1.6, 0.9, 1.3, 1.5, 0.2, "#fff6ea");
    box(c, 0.9, 0.8, 1.3, 1.5, 0.2, "#fff6ea");
    c.restore();
  }
  c.restore();
}

/** The whole creature, on the rig. */
function critter(c: Brush, pose: Pose, k: Clay, o: { face: Face | null; t: number; sprout: number; missing?: Set<string>; patches?: boolean; seed?: number }) {
  const s = solve(pose),
    gone = o.missing ?? new Set<string>();
  const press = clamp(1 - pose.hipY * 0.04, 0.78, 1.12),
    foot = s.hip.y + 3.6,
    lean = pose.lean * 0.8;
  const limb = (side: "near" | "far") => {
    if (!gone.has(`${side}Arm`)) {
      const a = s.arms[side],
        from = { x: (side === "near" ? -5 : 5.4) + s.hip.x + Math.sin(lean) * 8, y: foot - 8.2 * press };
      stub(c, from, { x: from.x + (a.hand.x - a.shoulder.x) * 0.72 + (side === "near" ? -1 : 1.4), y: from.y + (a.hand.y - a.shoulder.y) * 0.72 }, 1.9, 2.3, k);
    }
  };
  for (const side of ["far", "near"] as const) {
    if (gone.has(`${side}Leg`)) continue;
    const l = s.legs[side],
      top = { x: l.hip.x + (side === "near" ? -2 : 2.2), y: foot - 2 },
      end = { x: l.ankle.x + (side === "near" ? -1.4 : 1.8), y: l.ankle.y };
    stub(c, top, end, 2.6, 2.1, k);
    c.save();
    c.translate(end.x + 0.6, end.y + 0.2);
    c.rotate(l.pitch);
    box(c, -2.8, -1, 5.6, 2.2, 1.1, k.mid);
    c.restore();
  }
  limb("far");
  c.save();
  c.translate(s.hip.x, foot);
  c.rotate(lean);
  c.scale(2 - press, press);
  const lag = clamp(o.sprout, -1.2, 1.6);
  for (const dx of [-5, 5]) {
    c.beginPath();
    c.arc(dx - lag * 0.9 * Math.sign(dx) * 0.3 - lag * 0.7, -15.8 + Math.abs(lag) * 0.6, 2.7, 0, Math.PI * 2);
    clay(c, k, dx, -15.8, 3.2, 0.2);
  }
  blob(c, boil([-7, 0.6, -8.8, -4.4, -7.4, -10.4, -6.6, -16.4, 0, -16.6, 6.6, -16.4, 7.4, -10.4, 8.8, -4.4, 7, 0.6, 0, 1.4], o.t, o.seed ?? 1));
  clay(c, k, 0, -8, 10);
  if (o.patches) {
    box(c, -6, -5.4, 4, 3.4, 0.7, "#f3ead6");
    line(c, "#2b3fae", 0.8, [-5.4, -3.7, -2.6, -3.7]);
    dot(c, 4.6, -3, 1.6, "#7fc4ae");
  }
  if (o.face) visage(c, 2 + pose.head * 2.4, -10 + pose.head * 1.6, o.face, 1.04);
  c.restore();
  limb("near");
  return s;
}

function coil(c: Brush, k: Clay, squash: number, face: Face, swing: number) {
  const rise = mix(7.2, 2.6, squash),
    turns = 3;
  for (let i = 0; i < turns; i++) {
    const y = -1.6 - (i / turns) * rise;
    c.beginPath();
    c.ellipse(0, y, 6.2 - i * 0.5, 1.7, 0, 0, Math.PI * 2);
    clay(c, k, 0, y - 0.6, 6.4, 0.3);
    stroke(c, [[0.5, k.dark]], () => c.ellipse(0, y, 6 - i * 0.5, 1.5, 0, 0.2, Math.PI - 0.2));
  }
  c.translate(swing * 2, -rise - 5);
  for (const dx of [-3.4, 3.4]) dot(c, dx, -4, 1.7, k.mid);
  c.beginPath();
  c.ellipse(0, 0, 5.5 + squash, 5 - squash, 0, 0, Math.PI * 2);
  clay(c, k, 0, 0, 5.6, 0.4);
  visage(c, 0.6, -0.4, face, 0.8);
}

export function clayBody(c: Brush, x: number, feet: number, b: OldBody, t: number, reduced: boolean, slack: Slack = { dangle: 0, swing: 0 }) {
  const n = b.attempt ?? 0,
    k = b.trait === "magnet" ? glazed : b.trait === "charged" ? warm : (tints[b.tint ?? ""] ?? worn),
    swing = n % 2 ? -slack.swing : slack.swing;
  if (b.trait === "charged") glow(c, x, feet - 7, 20, "255,214,110", reduced ? 0.45 : 0.42 + Math.sin(t / 9) * 0.12);
  c.save();
  c.translate(x, feet);
  if (n % 2) c.scale(-1, 1);
  const rest: Pose = { hipX: 0, hipY: 1.4, lean: 0.06, head: 0.3 + swing * 0.3, nearArm: -0.3 + swing, nearElbow: 0.1, farArm: 0.3 + swing, farElbow: 0.1, nearLeg: 0.2, nearKnee: 0.4, farLeg: 0.28, farKnee: 0.4, nearFoot: 0, farFoot: 0, spread: 0 };
  let top = -9;
  if (b.trait === "spring") {
    coil(c, k, (b.squash ?? 0) / 12, (b.squash ?? 0) > 2 ? "joy" : "open", swing);
  } else if (b.trait === "flat") {
    blob(c, [-20, -1, -18.6, -5.2, -8, -5, 4, -5.4, 16, -4.8, 20, -3, 19.6, 0.4, 0, 0.6, -18, 0.4]);
    clay(c, k, 0, -6, 16);
    for (const dx of [-15.6, -10]) dot(c, dx, -5, 1.5, k.mid, 1);
    visage(c, -11.6, -2.4, "crossed", 0.56);
  } else if (b.trait === "balloon") {
    c.translate(0, reduced || b.grounded ? 0 : Math.sin(t / 18 + n) * 0.8);
    for (const [dx, dy, a] of [[-6.6, -7, -1.2], [6.6, -7, 1.2], [-3, -1.8, -0.4], [3, -1.8, 0.4]]) {
      const w = a + swing * 0.8 + (reduced ? 0 : Math.sin(t / 14 + dx) * 0.16);
      stub(c, { x: dx, y: dy }, { x: dx + Math.sin(w) * 2.4, y: dy + Math.cos(w) * 1.4 }, 1.6, 1.3, k);
    }
    for (const dx of [-4, 4]) dot(c, dx, -16.8, 1.8, k.mid);
    c.beginPath();
    c.ellipse(0, -9, 8.7, 8.5, 0, 0, Math.PI * 2);
    clay(c, { ...k, light: "#ffd2bc" }, 0, -9, 9, 0.35);
    dot(c, -3.6, -13, 1.6, "rgba(255,255,255,.5)", 1);
    visage(c, 1, -8.6, "joy", 1.05);
  } else if (b.pose === "cube") {
    c.beginPath();
    c.roundRect(-5.1, -9.9, 10.2, 9.9, 1.8);
    clay(c, k, 0, -5, 7.2);
    visage(c, 0.4, -5, "crossed", 0.9);
    top = -10;
  } else if (b.pose === "upright") {
    c.scale(0.88, 0.88);
    critter(c, rest, k, { face: "off", t: 0, sprout: swing, seed: n });
    top = -20;
  } else if (b.pose === "upside") {
    c.save();
    c.scale(0.86, -0.86);
    c.translate(0, 21.6);
    critter(c, { ...rest, hipY: 0, nearArm: -2.4 + swing, farArm: 2.4 + swing, nearLeg: -0.7 + swing, farLeg: 0.8 + swing }, k, { face: "crossed", t: 0, sprout: 0, seed: n });
    c.restore();
    top = -19;
  } else {
    // Slumped into a loaf, face up.
    for (const [dx, dy, len] of [[-3, -7.4, -0.5], [4.4, -7, 0.4]])
      stub(c, { x: dx, y: dy + 2 }, { x: dx + mix(len * 4, len * 7, slack.dangle) + swing * 3, y: mix(dy - 1.4, 1.8, slack.dangle) }, 1.8, 1.7, k);
    for (const dy of [-1.8, -5]) stub(c, { x: 7, y: dy }, { x: 10 + slack.dangle, y: dy + mix(-0.2, 2, slack.dangle) }, 2, 1.8, k);
    for (const dy of [-2.6, -7.6]) dot(c, -9.4, dy, 1.9, k.mid);
    blob(c, [-10.2, 0.2, -11.2, -4.6, -9.4, -9.4, -2, -9.9, 5, -9, 10, -5.6, 9.8, 0.4, 0, 0.6]);
    clay(c, k, -1, -5, 9.6);
    visage(c, -4.4, -5.2, n % 3 ? "crossed" : "off", 0.95);
  }
  if (b.tint === "leafy") for (const [lx, a] of [[-3, -0.5], [0, 0], [3, 0.5]]) line(c, "#5f9a58", 1.4, [lx, top + 1, lx + a * 4, top - 4]);
  charms(c, b, top, t, reduced);
  c.restore();
}

export function clayPlayer(c: Brush, pose: Pose, look: PlayerLook) {
  if (look.assembled !== undefined) {
    // It rises out of a puddle of itself.
    const k = look.assembled;
    dot(c, 0, -0.8, mix(11, 7, k), fresh.mid, 1.6);
    c.scale(mix(1.5, 1, k), mix(0.12, 1, k));
  }
  critter(c, pose, fresh, { face: look.stance === "climb" ? null : look.face, t: look.t, sprout: look.sprout, missing: look.missing, patches: look.rebuilt });
}

export function clayPart(c: Brush, kind: string, bend: number) {
  if (kind === "bolt") {
    c.beginPath();
    c.arc(0, 0, 1.3, 0, Math.PI * 2);
    c.fillStyle = fresh.mid;
    c.fill();
    return dot(c, -0.4, -0.4, 0.5, fresh.light);
  }
  stub(c, { x: 0, y: -2 }, { x: Math.sin(bend) * 3, y: Math.cos(bend) * 3 }, 1.9, 2.3, fresh);
}

export function clayCarry(pose: Pose): Point {
  const s = solve(pose);
  return { x: s.hip.x + pose.lean * 12, y: s.hip.y + 3.6 - 16.8 * clamp(1 - pose.hipY * 0.04, 0.78, 1.12) };
}
