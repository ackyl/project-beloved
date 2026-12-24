// Draws the android onto its skeleton, one part at a time, so any part can be
// missing, swapped or somewhere else entirely. Old bodies use the same parts.
import type { TraitId } from "../game/data/traits";
import { REST, solve, type Arm, type Leg, type Pose, type Side, type Skeleton } from "./rig";
import type { PartKind } from "./loose";
import { box, clamp, dot, glow, hash, leaf, line, mix, palette, poly, smooth, TAU, type Brush, type Point } from "./vector";

export type Colors = {
  ink: string;
  shell: string;
  light: string;
  shade: string;
  joint: string;
  trim: string;
  visor: string;
  eye: string;
  leaf: string;
  leafDark: string;
};
export const ivory: Colors = {
  ink: "#0b1c24",
  shell: "#ecefe4",
  light: "#ffffff",
  shade: "#a9bcb8",
  joint: "#2f5f68",
  trim: "#ff9d4d",
  visor: "#0c2028",
  eye: "#74f7ff",
  leaf: "#6af0a0",
  leafDark: "#1fa88c",
};
const tints: Record<string, Partial<Colors>> = {
  fried: { shell: "#d98f56", light: "#f3b77a", shade: "#8a4a4a", trim: "#8a4338", eye: "#ffb35c" },
  wet: { shell: "#bfe0f5", light: "#eafaff", shade: "#7fa0dc", trim: "#6fa9d6" },
  zapped: { shell: "#6d6791", light: "#908ab8", shade: "#453f6b", trim: "#575080", leaf: "#6d6791", leafDark: "#453f6b" },
  melted: { shell: "#ffc58c", light: "#ffe3b0", shade: "#e07a6a", trim: "#d9603f" },
  rusty: { shell: "#cc7f5a", light: "#e8a578", shade: "#8b4660", trim: "#8f4a3c" },
  leafy: { shell: "#bdeab6", light: "#e6ffd6", shade: "#62b59a", trim: "#4f9f8a" },
};
const traitColors: Partial<Record<TraitId, Partial<Colors>>> = {
  magnet: { shell: "#ff5a6e", light: "#ff98a0", shade: "#b52a68", trim: "#eef2ff", joint: "#8f98c8" },
  charged: { shell: "#d6fbff", light: "#ffffff", shade: "#62c4f5", trim: "#ffe36b", joint: "#2b6fd0", eye: "#fff27a" },
};

export type Face = "open" | "blink" | "joy" | "worry" | "dizzy" | "off" | "crossed";

const OUTLINE = 1.1;

/** A tapered capsule from a to b with a dark rim and a shaded underside. */
function bone(c: Brush, a: Point, b: Point, wa: number, wb: number, k: Colors, fill = k.shell, shade = k.shade) {
  const angle = Math.atan2(b.y - a.y, b.x - a.x),
    length = Math.hypot(b.x - a.x, b.y - a.y);
  c.save();
  c.translate(a.x, a.y);
  c.rotate(angle);
  c.beginPath();
  c.arc(0, 0, wa, Math.PI / 2, -Math.PI / 2);
  c.lineTo(length, -wb);
  c.arc(length, 0, wb, -Math.PI / 2, Math.PI / 2);
  c.closePath();
  c.strokeStyle = k.ink;
  c.lineWidth = OUTLINE;
  c.lineJoin = "round";
  c.stroke();
  c.fillStyle = fill;
  c.fill();
  // Shade falls on whichever long side faces down.
  c.clip();
  const down = Math.cos(angle) >= 0 ? 1 : -1;
  c.fillStyle = shade;
  c.fillRect(-wa, down > 0 ? wa * 0.25 : -wa * 2.25, length + wa + wb, wa * 2);
  c.restore();
}

function joint(c: Brush, p: Point, r: number, k: Colors) {
  dot(c, p.x, p.y, r + OUTLINE / 2, k.ink);
  dot(c, p.x, p.y, r, k.joint);
  dot(c, p.x, p.y, r * 0.42, k.eye);
}

export function drawArm(c: Brush, arm: Arm, k: Colors, toy = false) {
  const upper = toy ? "#ff5d6c" : k.shell,
    fore = toy ? "#45a4ff" : k.shell;
  const reach = Math.atan2(arm.hand.y - arm.elbow.y, arm.hand.x - arm.elbow.x);
  // Mitten first, so the cuff sits over it.
  c.save();
  c.translate(arm.hand.x, arm.hand.y);
  c.rotate(reach);
  c.strokeStyle = k.ink;
  c.lineWidth = OUTLINE;
  c.beginPath();
  c.roundRect(-0.5, -1.35, 2.7, 2.7, 1.2);
  c.roundRect(-0.1, -2, 1.5, 1.6, 0.7);
  c.stroke();
  c.fillStyle = toy ? "#ffd166" : k.joint;
  c.fill();
  c.restore();
  bone(c, arm.shoulder, arm.elbow, 0.95, 0.8, k, upper, toy ? "#c23a63" : k.shade);
  bone(c, arm.elbow, arm.hand, 0.95, 1.45, k, fore, toy ? "#2c6cd0" : k.shade);
  const cuff = 0.86;
  line(c, k.trim, 0.8, [
    mix(arm.elbow.x, arm.hand.x, cuff) - Math.sin(reach) * 1.05, mix(arm.elbow.y, arm.hand.y, cuff) + Math.cos(reach) * 1.05,
    mix(arm.elbow.x, arm.hand.x, cuff) + Math.sin(reach) * 1.05, mix(arm.elbow.y, arm.hand.y, cuff) - Math.cos(reach) * 1.05,
  ]);
  joint(c, arm.elbow, 0.75, k);
  joint(c, arm.shoulder, 1.25, k);
}

export function drawLeg(c: Brush, leg: Leg, k: Colors) {
  bone(c, leg.hip, leg.knee, 1.15, 1, k);
  c.save();
  c.translate(leg.ankle.x, leg.ankle.y);
  c.rotate(leg.pitch);
  c.beginPath();
  c.moveTo(-1.7, 1.4);
  c.quadraticCurveTo(-2, -0.9, 0, -1);
  c.quadraticCurveTo(3, -0.9, 3.3, 1.4);
  c.closePath();
  c.strokeStyle = k.ink;
  c.lineWidth = OUTLINE;
  c.lineJoin = "round";
  c.stroke();
  c.fillStyle = k.shell;
  c.fill();
  c.beginPath();
  c.roundRect(-1.75, 0.65, 5.05, 0.8, 0.3);
  c.fillStyle = k.trim;
  c.fill();
  c.restore();
  bone(c, leg.knee, leg.ankle, 0.95, 1.35, k);
  joint(c, leg.knee, 0.8, k);
}

function drawTorso(c: Brush, s: Skeleton, k: Colors, spread: number, t: number, back: boolean) {
  c.save();
  c.translate(s.hip.x, s.hip.y);
  c.rotate(s.lean);
  // Hips.
  c.beginPath();
  c.roundRect(-2.4 - spread * 0.4, -1, 4.9 + spread * 0.8, 2.2, 1.1);
  c.strokeStyle = k.ink;
  c.lineWidth = OUTLINE;
  c.stroke();
  c.fillStyle = k.joint;
  c.fill();
  // A pear-shaped chest, wide at the shoulders.
  const w = 3.1 + spread * 0.5;
  c.beginPath();
  c.moveTo(-w * 0.72, -0.3);
  c.bezierCurveTo(-w * 1.25, -2.2, -w * 1.15, -6, -w * 0.3, -6.1);
  c.lineTo(w * 0.4, -6.1);
  c.bezierCurveTo(w * 1.2, -6, w * 1.3, -2.2, w * 0.8, -0.3);
  c.closePath();
  c.stroke();
  const g = c.createLinearGradient(-w, 0, w, 0);
  g.addColorStop(0, k.shade);
  g.addColorStop(0.45, k.shell);
  g.addColorStop(1, k.light);
  c.fillStyle = g;
  c.fill();
  if (back) {
    // Sun panel on its back.
    box(c, -1.9, -5.2, 3.8, 3.6, 0.6, k.ink);
    box(c, -1.55, -4.85, 3.1, 2.9, 0.4, "#2d7be0");
    line(c, "#8fe6ff", 0.3, [0, -4.8, 0, -2]);
    line(c, "#8fe6ff", 0.3, [-1.5, -3.4, 1.5, -3.4]);
  } else {
    // Heartlight.
    const beat = 0.75 + Math.max(0, Math.sin(t / 13)) * 0.25;
    dot(c, 1, -3.4, 1.35, k.visor);
    dot(c, 1, -3.4, 0.9 * beat, k.eye);
    line(c, k.trim, 0.5, [-1.7, -1.1, 2.1, -1.1]);
  }
  c.restore();
}

function eyes(c: Brush, face: Face, k: Colors, t: number) {
  const pair = [0.3, 3.9];
  c.strokeStyle = k.eye;
  c.fillStyle = k.eye;
  c.lineWidth = 0.75;
  c.lineCap = "round";
  for (const x of pair) {
    c.beginPath();
    if (face === "open" || face === "worry") {
      c.ellipse(x, face === "worry" ? 0.1 : 0, face === "worry" ? 0.75 : 0.85, face === "worry" ? 1.05 : 1.45, 0, 0, TAU);
      c.fill();
      if (face === "open") dot(c, x + 0.25, -0.6, 0.3, "#ffffff");
      else line(c, k.eye, 0.5, x < 2 ? [x - 0.8, -1.3, x + 0.7, -1.9] : [x - 0.7, -1.9, x + 0.8, -1.3]);
      c.fillStyle = k.eye;
      c.lineWidth = 0.75;
    } else if (face === "blink") {
      c.moveTo(x - 0.8, 0.3);
      c.lineTo(x + 0.8, 0.3);
      c.stroke();
    } else if (face === "joy") {
      c.arc(x, 0.6, 1, Math.PI * 1.1, Math.PI * 1.9);
      c.stroke();
    } else if (face === "off") {
      c.globalAlpha *= 0.55;
      c.arc(x, -0.5, 0.9, Math.PI * 0.15, Math.PI * 0.85);
      c.stroke();
      c.globalAlpha /= 0.55;
    } else if (face === "crossed") {
      c.moveTo(x - 0.75, -0.75);
      c.lineTo(x + 0.75, 0.75);
      c.moveTo(x + 0.75, -0.75);
      c.lineTo(x - 0.75, 0.75);
      c.stroke();
    } else {
      // Dizzy: a little spiral.
      for (let i = 0; i < 14; i++) {
        const a = i * 0.75 + t / 5,
          r = i * 0.095;
        c.lineTo(x + Math.cos(a) * r, Math.sin(a) * r);
      }
      c.stroke();
    }
  }
}

/** Helmet, centred on the origin and facing +x. */
export function drawHead(c: Brush, k: Colors, face: Face, t: number, o: { back?: boolean; lid?: boolean } = {}) {
  c.beginPath();
  c.moveTo(-5.9, 0.4);
  c.bezierCurveTo(-6.1, -4.2, -3.4, -5, 0.4, -5);
  c.bezierCurveTo(4.6, -5, 6.6, -3.6, 6.6, 0.2);
  c.bezierCurveTo(6.6, 3.6, 4.6, 4.5, 0.6, 4.5);
  c.bezierCurveTo(-3.4, 4.5, -5.8, 3.8, -5.9, 0.4);
  c.closePath();
  c.strokeStyle = k.ink;
  c.lineWidth = OUTLINE;
  c.stroke();
  const g = c.createLinearGradient(-3, -5, 2, 5);
  g.addColorStop(0, k.light);
  g.addColorStop(0.5, k.shell);
  g.addColorStop(1, k.shade);
  c.fillStyle = g;
  c.fill();
  if (o.back) {
    line(c, k.shade, 0.6, [-4, 0.8, 4.6, 0.8]);
    dot(c, 0.3, -1.4, 1.5, k.joint);
    dot(c, 0.3, -1.4, 0.7, k.eye);
    return;
  }
  // Visor: a dark window wrapping round the front.
  c.beginPath();
  c.moveTo(-2, -0.1);
  c.bezierCurveTo(-2, -2.7, -0.9, -2.9, 2.2, -2.9);
  c.bezierCurveTo(5.2, -2.9, 6.1, -2.4, 6.1, 0);
  c.bezierCurveTo(6.1, 2.6, 5, 3, 2, 3);
  c.bezierCurveTo(-0.9, 3, -2, 2.6, -2, -0.1);
  c.closePath();
  const v = c.createLinearGradient(0, -3, 0, 3);
  v.addColorStop(0, k.visor);
  v.addColorStop(1, "#1b4650");
  c.fillStyle = v;
  c.fill();
  eyes(c, face, k, t);
  // A slice of sky on the glass.
  c.globalAlpha *= 0.28;
  line(c, "#ffffff", 0.7, [-0.9, -1.6, 0.4, -2.3]);
  c.globalAlpha /= 0.28;
  // Ear, or Pell's pot lid once it has been rebuilt.
  const r = o.lid ? 2.3 : 1.75;
  dot(c, -3.9, 0.3, r + OUTLINE / 2, k.ink);
  dot(c, -3.9, 0.3, r, o.lid ? "#b9c4e6" : k.trim);
  dot(c, -3.9, 0.3, r * 0.62, o.lid ? "#e9efff" : k.joint);
  dot(c, -3.9, 0.3, r * 0.28, o.lid ? "#6d78a8" : k.eye);
  // Shine.
  c.globalAlpha *= 0.85;
  line(c, "#ffffff", 0.8, [-2.6, -3.5, -0.4, -4]);
  c.globalAlpha /= 0.85;
}

/** The sprout on top. `bend` comes from the rig's spring. */
export function drawSprout(c: Brush, x: number, y: number, bend: number, k: Colors, size = 1) {
  c.save();
  c.translate(x, y);
  c.rotate(bend * 0.6);
  const tipX = bend * 2.2 * size,
    tipY = -2.8 * size;
  c.beginPath();
  c.moveTo(0, 0.4);
  c.quadraticCurveTo(0, tipY * 0.6, tipX, tipY);
  c.strokeStyle = k.leafDark;
  c.lineWidth = 0.8;
  c.lineCap = "round";
  c.stroke();
  leaf(c, tipX, tipY, 4.4 * size, -2.65 + bend * 0.7, k.leafDark, 0.52);
  leaf(c, tipX, tipY, 4.8 * size, -0.5 + bend * 0.7, k.leaf, 0.52);
  c.restore();
}

/** Bolt or horseshoe worn by charged and magnetized bodies instead of the sprout. */
function drawTopper(c: Brush, trait: "magnet" | "charged") {
  if (trait === "charged") {
    poly(c, palette.ink, [0.9, -5.2, -2.7, -0.6, -0.4, -0.8, -1.2, 2.2, 2.8, -2.2, 0.6, -2.1, 2.3, -5.2]);
    poly(c, "#ffe36b", [1.1, -4.6, -1.6, -1.2, 0.3, -1.3, -0.4, 1, 1.9, -1.7, 0, -1.6, 1.6, -4.6]);
    return;
  }
  for (const [width, color] of [[2.9, palette.ink], [1.9, "#ff4d63"]] as const) {
    c.beginPath();
    c.moveTo(-2.2, -3.6);
    c.lineTo(-2.2, -1.2);
    c.arc(0, -1.2, 2.2, Math.PI, 0, true);
    c.lineTo(2.2, -3.6);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.lineCap = "butt";
    c.stroke();
  }
  for (const x of [-3.15, 1.25]) box(c, x, -4.2, 1.9, 1.4, 0, "#eef2ff");
}

export type RobotLook = {
  colors?: Colors;
  face?: Face;
  t?: number;
  /** Limbs that are not attached right now. */
  missing?: ReadonlySet<PartKind>;
  sprout?: number | null;
  /** Seen from behind, for climbing. */
  back?: boolean;
  rebuilt?: boolean;
  topper?: "magnet" | "charged";
  /** 0–1 while the replicator assembles it. */
  assembled?: number;
};

const NONE: ReadonlySet<PartKind> = new Set();
/** Where each part flies in from, and when, while being printed. */
const arrivals = {
  legs: [0, 7, 0],
  torso: [0, -9, 0.12],
  near: [-13, -3, 0.3],
  far: [13, -3, 0.38],
  head: [0, -15, 0.46],
  sprout: [0, -8, 0.68],
} as const;

/** The whole android in local space, facing +x, feet at the origin. */
export function drawRobot(c: Brush, pose: Pose, look: RobotLook = {}) {
  const k = look.colors ?? ivory,
    s = solve(pose),
    t = look.t ?? 0,
    missing = look.missing ?? NONE;
  const part = (name: keyof typeof arrivals, draw: () => void) => {
    if (look.assembled === undefined || look.assembled >= 1) return draw();
    const [dx, dy, at] = arrivals[name];
    const q = clamp((look.assembled - at) / 0.32);
    if (q <= 0) return;
    const away = Math.pow(1 - q, 3);
    c.save();
    c.globalAlpha *= smooth(q * 1.6);
    c.translate(dx * away, dy * away);
    draw();
    c.restore();
  };
  const socket = (p: Point) => {
    // An empty shoulder still has its wiring.
    dot(c, p.x, p.y, 1.5, k.ink);
    dot(c, p.x, p.y, 0.8, k.eye);
  };
  const limb = (side: Side) =>
    part(side, () => {
      const arm = s.arms[side];
      if (missing.has(`${side}Arm`)) return socket(arm.shoulder);
      drawArm(c, arm, k, look.rebuilt && side === "near");
      if (look.rebuilt && side === "far") leaf(c, arm.shoulder.x, arm.shoulder.y - 0.6, 3.6, -1.2, k.leaf, 0.5);
    });
  // A raised near arm goes behind the helmet so it never hides the face.
  const raised = !look.back && Math.cos(pose.nearArm) < -0.35;
  if (!look.back) limb("far");
  if (raised) limb("near");
  part("legs", () => {
    if (!missing.has("farLeg")) drawLeg(c, s.legs.far, k);
    if (!missing.has("nearLeg")) drawLeg(c, s.legs.near, k);
  });
  if (look.back) {
    // Arms are on the far side of the body when it faces the wall.
    limb("far");
    limb("near");
  }
  part("torso", () => drawTorso(c, s, k, pose.spread, t, !!look.back));
  part("head", () => {
    line(c, k.ink, 2.6, [s.neck.x, s.neck.y + 0.4, s.head.x, s.head.y]);
    line(c, k.joint, 1.5, [s.neck.x, s.neck.y + 0.4, s.head.x, s.head.y]);
    c.save();
    c.translate(s.head.x, s.head.y);
    c.rotate(s.tilt);
    if (look.sprout !== null && !look.topper) part("sprout", () => drawSprout(c, -0.6, -4.8, look.sprout ?? 0, k));
    drawHead(c, k, look.face ?? "open", t, { back: look.back, lid: look.rebuilt });
    if (look.topper) {
      c.translate(0, -5.4);
      drawTopper(c, look.topper);
    }
    c.restore();
  });
  if (!look.back && !raised) limb("near");
  return s;
}

// ---------------------------------------------------------------- Loose limbs

/** A part on its own, centred on the origin and pointing down. */
export function drawPart(c: Brush, kind: PartKind, bend: number, k: Colors, toy = false) {
  if (kind === "bolt") {
    box(c, -1, -1.3, 2, 2.6, 0.5, k.ink);
    box(c, -0.6, -0.9, 1.2, 1.8, 0.3, "#c9d2ff");
    return;
  }
  const arm = kind.endsWith("Arm");
  const upper = 3.6,
    lower = 3.6;
  const a = { x: 0, y: -upper },
    b = { x: 0, y: 0 },
    end = { x: Math.sin(bend) * lower, y: Math.cos(bend) * lower };
  if (arm) drawArm(c, { shoulder: a, elbow: b, hand: end, angle: bend }, k, toy);
  else drawLeg(c, { hip: a, knee: b, ankle: { x: -end.x, y: end.y }, pitch: 0.2 }, k);
}

/** Which limbs an old body lost. Fixed by its attempt number, so it never changes. */
export function partsLost(b: { attempt?: number; pose?: string; trait?: string }): Set<PartKind> {
  const n = b.attempt ?? 0;
  if (b.trait === "spring") return new Set(["nearLeg", "farLeg"]);
  if (b.pose === "cube" && !b.trait) return new Set(["nearArm", "farArm", "nearLeg", "farLeg"]);
  if (!n || (b.trait && b.trait !== "charged")) return new Set();
  const lost = new Set<PartKind>();
  if (hash(n, 1) < 0.8) lost.add(hash(n, 2) < 0.5 ? "nearArm" : "farArm");
  if (b.pose === "flat" && hash(n, 3) < 0.4) lost.add(hash(n, 4) < 0.5 ? "nearLeg" : "farLeg");
  return lost;
}

export const bodyColors = (b: { tint?: string; trait?: string }): Colors => ({
  ...ivory,
  ...(tints[b.tint ?? "none"] ?? {}),
  ...(traitColors[b.trait as TraitId] ?? {}),
});

// ---------------------------------------------------------------- Old bodies

export type OldBody = {
  pose?: string;
  tint?: string;
  trait?: string;
  attempt?: number;
  squash?: number;
  anchored?: boolean;
  grounded?: boolean;
};
/** How much the limbs hang, and which way they are swinging. */
export type Slack = { dangle: number; swing: number };
const STILL: Slack = { dangle: 0, swing: 0 };

function lying(c: Brush, b: OldBody, k: Colors, s: Slack, t: number, topper: RobotLook["topper"]) {
  const n = b.attempt ?? 0;
  // On its back, head to the left. Gravity now points along -x.
  const down = (rest: number, extra: number) => mix(rest, -Math.PI / 2 + extra + s.swing, s.dangle);
  c.translate(9.4, -4.7);
  c.rotate(-Math.PI / 2);
  c.scale(0.84, 0.84);
  drawRobot(
    c,
    {
      ...REST, hipY: 0.2, lean: 0, head: mix(-0.08, -0.4, s.dangle),
      nearArm: down(mix(-0.9, -0.2, hash(n, 5)), 0.2), nearElbow: mix(0.2, 0.9, hash(n, 6)),
      farArm: down(mix(0.7, 1.7, hash(n, 7)), -0.1), farElbow: mix(0.3, 1.1, hash(n, 8)),
      nearLeg: down(-0.05, 0.5), nearKnee: mix(0.15, 0.3, s.dangle),
      farLeg: down(mix(0.3, 1.1, hash(n, 9)), 0.8), farKnee: mix(0.6, 1.5, hash(n, 9)) * (1 - s.dangle * 0.7),
    },
    { colors: k, face: n % 3 ? "crossed" : "off", missing: partsLost(b), sprout: 0.5 + s.swing, topper, t },
  );
}

function slumped(c: Brush, b: OldBody, k: Colors, s: Slack, t: number, topper: RobotLook["topper"]) {
  c.scale(0.83, 0.83);
  const sway = s.swing;
  drawRobot(
    c,
    {
      ...REST, hipX: -0.6, hipY: 1.3, lean: 0.2, head: 0.42 + sway * 0.4,
      nearArm: 0.1 + sway, nearElbow: 0.08, farArm: 0.16 + sway, farElbow: 0.12,
      nearLeg: 0.62, nearKnee: 1.05, farLeg: 0.7, farKnee: 1.0,
    },
    { colors: k, face: "off", missing: partsLost(b), sprout: 0.9 + sway, topper, t },
  );
}

function headstand(c: Brush, b: OldBody, k: Colors, s: Slack, t: number, topper: RobotLook["topper"]) {
  c.scale(0.86, -0.86);
  c.translate(0, 21.4);
  const flop = s.swing;
  drawRobot(
    c,
    {
      ...REST, hipY: 0, lean: 0, head: 0.06, spread: 0.7,
      nearArm: -2.5 + flop, nearElbow: 0.5, farArm: 2.5 + flop, farElbow: -0.5,
      nearLeg: -1.15 + flop, nearKnee: 1.1, farLeg: 1.05 + flop, farKnee: -1.2,
    },
    { colors: k, face: "crossed", missing: partsLost(b), sprout: null, topper, t },
  );
}

function cube(c: Brush, k: Colors) {
  box(c, -5.3, -10.1, 10.6, 10.1, 1.8, k.ink);
  const g = c.createLinearGradient(-4, -10, 4, 0);
  g.addColorStop(0, k.light);
  g.addColorStop(0.5, k.shell);
  g.addColorStop(1, k.shade);
  box(c, -4.7, -9.5, 9.4, 8.9, 1.4, g);
  box(c, -3.7, -8.4, 7.4, 3.7, 1.1, k.visor);
  c.save();
  c.translate(-2, -6.6);
  c.rotate(0.12);
  c.scale(0.9, 0.9);
  eyes(c, "crossed", k, 0);
  c.restore();
  line(c, k.shade, 0.5, [-4.4, -3.8, -1, -3.2, 1.4, -4, 4.4, -3.4]);
  dot(c, 2.6, -2, 1.1, k.trim);
  dot(c, 2.6, -2, 0.5, k.eye);
  line(c, k.joint, 1.3, [-3.4, -1.7, -1, -2.2, 0, -1.4]);
  leaf(c, -1, -9.7, 3, -2.2, k.leaf, 0.5);
}

function spring(c: Brush, k: Colors, squash: number, s: Slack, t: number) {
  const height = mix(6.4, 2.2, squash);
  box(c, -6.6, -1.9, 13.2, 1.9, 0.9, k.ink);
  box(c, -6.1, -1.5, 12.2, 1, 0.5, k.trim);
  // Two coils, each drawn back half then front half.
  for (const x of [-3.3, 3.3])
    for (const [width, color] of [[2, k.ink], [1, "#ffd45c"]] as const) {
      c.beginPath();
      for (let i = 0; i <= 40; i++) {
        const f = i / 40;
        c.lineTo(x + Math.sin(f * TAU * 3) * 2.3, -1.9 - f * height + Math.cos(f * TAU * 3) * 0.55);
      }
      c.strokeStyle = color;
      c.lineWidth = width;
      c.lineCap = "round";
      c.lineJoin = "round";
      c.stroke();
    }
  c.translate(0, -height - 5.4);
  const hang = 0.5 + squash * 0.9;
  for (const side of [-1, 1]) {
    const shoulder = { x: side * 5.4, y: 1.8 },
      a = side * hang + s.swing,
      elbow = { x: shoulder.x + Math.sin(a) * 2.5, y: shoulder.y + Math.cos(a) * 2.5 };
    drawArm(c, { shoulder, elbow, hand: { x: elbow.x + Math.sin(a * 0.3) * 2.1, y: elbow.y + Math.cos(a * 0.3) * 2.1 }, angle: a }, k);
  }
  c.scale(0.92, 0.92);
  drawSprout(c, -0.4, -4.8, s.swing - squash * 0.5, k, 0.8);
  drawHead(c, k, squash > 0.2 ? "joy" : "open", t);
}

function flat(c: Brush, k: Colors) {
  // Rolled out like dough: boots at one end, helmet at the other.
  const plank = (x: number, w: number, h: number, fill: string) => {
    box(c, x - 0.5, -h - 0.5, w + 1, h + 0.5, 1.6, k.ink);
    box(c, x, -h, w, h - 0.4, 1.3, fill);
  };
  plank(11.4, 7.2, 3.2, k.shell);
  box(c, 16.2, -3.2, 2.4, 2.8, 1, k.trim);
  plank(-6, 18, 3.6, k.shell);
  box(c, -6, -1.5, 18, 1.1, 0.5, k.shade);
  for (const x of [-2.5, 8]) dot(c, x, -2.1, 1, k.joint);
  dot(c, 2.6, -2.1, 1.3, k.visor);
  dot(c, 2.6, -2.1, 0.7, k.eye);
  box(c, -19.2, -5, 14, 5, 2.4, k.ink);
  const g = c.createLinearGradient(0, -5, 0, 0);
  g.addColorStop(0, k.light);
  g.addColorStop(1, k.shade);
  box(c, -18.7, -4.5, 13, 4.1, 2, g);
  box(c, -16.6, -3.8, 8.6, 2.7, 1.3, k.visor);
  for (const x of [-14.5, -10.3]) box(c, x - 1, -2.8, 2, 0.8, 0.4, k.eye);
  leaf(c, -17, -4.6, 3.6, -2.8, k.leaf, 0.4);
  leaf(c, -17, -4.6, 3.4, -0.5, k.leafDark, 0.4);
}

function balloon(c: Brush, k: Colors, s: Slack, t: number) {
  // Stubby limbs behind the bulge, paddling.
  for (const [x, y, rest] of [[-6.4, -6.5, -1.2], [6.4, -6.5, 1.2], [-3, -2.4, -0.4], [3, -2.4, 0.4]]) {
    const a = rest + s.swing * 0.8 + Math.sin(t / 14 + x) * 0.14;
    const tip = { x: x + Math.sin(a) * 4, y: y + Math.cos(a) * 4 };
    bone(c, { x, y }, tip, 1.3, 1.5, k);
    dot(c, tip.x, tip.y, 1.1, k.joint);
  }
  const g = c.createRadialGradient(-3, -13, 1, 0, -9, 10.5);
  g.addColorStop(0, k.light);
  g.addColorStop(0.45, k.shell);
  g.addColorStop(1, k.shade);
  dot(c, 0, -9, 8.9, k.ink, 8.6);
  dot(c, 0, -9, 8.35, g, 8.05);
  c.beginPath();
  c.ellipse(0, -9, 3.4, 8, 0, Math.PI / 2, -Math.PI / 2);
  c.strokeStyle = k.shade;
  c.lineWidth = 0.5;
  c.stroke();
  c.save();
  c.translate(0.4, -9.6);
  c.scale(1.22, 1.15);
  c.beginPath();
  c.roundRect(-2.2, -2.9, 8, 5.8, 2.8);
  c.fillStyle = k.visor;
  c.fill();
  c.translate(-0.3, 0);
  eyes(c, "joy", k, t);
  c.restore();
  poly(c, k.trim, [-1.3, 0.4, 1.3, 0.4, 0.4, -1.4, -0.4, -1.4]);
  c.globalAlpha *= 0.8;
  line(c, "#ffffff", 1.2, [-5, -13.4, -3, -15.4]);
  c.globalAlpha /= 0.8;
  drawSprout(c, 0, -17.2, s.swing, k, 0.85);
}

/** An old body. Its property picks the silhouette, and its pose and tint show for the rest. */
export function drawBody(c: Brush, x: number, feetY: number, b: OldBody, t: number, reduced: boolean, slack: Slack = STILL) {
  const k = bodyColors(b),
    n = b.attempt ?? 0;
  const topper = b.trait === "magnet" || b.trait === "charged" ? b.trait : undefined;
  if (b.trait === "charged") glow(c, x, feetY - 7, 20, "120,235,255", reduced ? 0.5 : 0.46 + Math.sin(t / 9) * 0.12);
  c.save();
  c.translate(x, feetY);
  const flip = n % 2 === 1;
  if (flip) c.scale(-1, 1);
  const s = flip ? { ...slack, swing: -slack.swing } : slack;
  c.save();
  if (b.trait === "spring") spring(c, k, (b.squash ?? 0) / 12, s, t);
  else if (b.trait === "flat") flat(c, k);
  else if (b.trait === "balloon") {
    if (!b.grounded && !reduced) c.translate(0, Math.sin(t / 18 + n) * 0.8);
    balloon(c, k, s, reduced ? 0 : t);
  } else if (b.pose === "cube") {
    cube(c, k);
    if (topper) {
      c.translate(0, -10);
      drawTopper(c, topper);
    }
  } else if (b.pose === "upright") slumped(c, b, k, s, t, topper);
  else if (b.pose === "upside") headstand(c, b, k, s, t, topper);
  else lying(c, b, k, s, t, topper);
  c.restore();
  if (b.tint === "leafy")
    for (const [lx, a] of [[-3, -2.2], [0, -1.6], [3, -1]]) leaf(c, lx, -8, 4.4, a, k.leafDark, 0.4);
  if (b.trait === "charged" && !reduced) {
    // Little arcs that hop around the shell.
    const beat = Math.floor(t / 4) + n * 7;
    for (let i = 0; i < 2; i++) {
      const ax = -8 + hash(beat, i) * 16,
        ay = -2 - hash(beat, i + 5) * 13;
      const points = [ax, ay];
      for (let j = 1; j < 4; j++) points.push(ax + (hash(beat + j, i) - 0.5) * 7, ay - j * 1.7);
      line(c, "#eaffff", 0.6, points);
    }
  }
  if (b.trait === "magnet" && b.anchored)
    for (let i = 0; i < 2; i++) {
      const r = 10.5 + i * 2.6 + (reduced ? 0 : (t / 14) % 2.6);
      c.globalAlpha = 0.7 - i * 0.3;
      for (const a of [0, Math.PI]) {
        c.beginPath();
        c.arc(0, -7, r, a - 0.5, a + 0.5);
        c.strokeStyle = "#ff9fb4";
        c.lineWidth = 0.7;
        c.stroke();
      }
    }
  c.restore();
}
