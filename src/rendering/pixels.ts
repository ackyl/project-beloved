export type Brush = CanvasRenderingContext2D;
export type Rect = (
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
) => void;
export function brush(c: Brush): Rect {
  return (x, y, w, h, col) => {
    c.fillStyle = col;
    c.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h));
  };
}
export function poly(c: Brush, col: string, points: number[]) {
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(Math.round(points[0]), Math.round(points[1]));
  for (let i = 2; i < points.length; i += 2)
    c.lineTo(Math.round(points[i]), Math.round(points[i + 1]));
  c.closePath();
  c.fill();
}
export function glow(
  c: Brush,
  x: number,
  y: number,
  r: number,
  rgb: string,
  strength: number,
) {
  const grad = c.createRadialGradient(x, y, 0, x, y, r);
  grad.addColorStop(0, "rgba(" + rgb + "," + strength + ")");
  grad.addColorStop(0.46, "rgba(" + rgb + "," + strength * 0.33 + ")");
  grad.addColorStop(1, "rgba(" + rgb + ",0)");
  c.fillStyle = grad;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}
export function sprite(
  r: Rect,
  x: number,
  y: number,
  rows: string[],
  colors: Record<string, string>,
  scale = 1,
) {
  for (let j = 0; j < rows.length; j++)
    for (let i = 0; i < rows[j].length; i++) {
      const color = colors[rows[j][i]];
      if (color) r(x + i * scale, y + j * scale, scale, scale, color);
    }
}
const androidColors: Record<string, string> = {
  k: "#101626", // outline
  d: "#222b43", // joints and faceplate
  s: "#485d78", // shaded alloy
  y: "#8ba7b4", // brushed alloy
  w: "#e5f1ea", // ceramic shell
  o: "#df884d", // hazard orange
  t: "#ffca78",
  c: "#429ba9", // lens housing
  l: "#a8fff2", // powered optics
};

const helmet = [
  "..kkkkkkkk...",
  ".kwwwwyyyyk..",
  "kwwywwyyyyyk.",
  "koywdddddddk.",
  "ktywddlclddk.",
  "koywdkllllck.",
  ".ksyydddddk..",
  "..kkssyykk...",
];
const torso = [
  ".kddkddk.",
  "kywwwwsyk",
  "kwwowwysk",
  "kwyooyssk",
  ".ksyyssk.",
  ".kddkddk.",
];
const nearArm = [
  ".kk.",
  "kwwk",
  "kyyk",
  ".kd.",
  "kyyk",
  "kssk",
  ".kk.",
];
const farArm = [
  ".kk.",
  "ksyk",
  "kss.",
  ".kd.",
  ".ksk",
  ".kk.",
];
const nearLeg = [
  "kywk.",
  "ksyk.",
  ".kdk.",
  ".kwk.",
  ".kyyk",
  ".kkkk",
];
const farLeg = [
  "kssk.",
  "kddk.",
  ".kdk.",
  ".ksk.",
  ".kssk",
  ".kkkk",
];
const ANDROID_HEIGHT = 20;

export type Pose = "idle" | "walk" | "air" | "climb";

function androidFrame(r: Rect, colors: Record<string, string>, pose: Pose, frame: number) {
  const stride = pose === "walk" ? [0, 2, 0, -2][frame] : 0;
  const reach = pose === "climb" ? (frame < 2 ? 2 : -2) : 0;
  const tuck = pose === "air" ? 1 : 0;
  const bob = Math.abs(stride) ? 1 : 0;
  sprite(r, 0 - stride + tuck, -6 - Math.max(0, stride, -reach), farLeg, colors);
  sprite(r, -5 + stride, -6 - Math.max(stride < 0 ? 1 : 0, reach, tuck), nearLeg, colors);
  sprite(r, 4 + Math.sign(stride), -11 - Math.max(0, reach) - tuck, farArm, colors);
  sprite(r, -4, -13 - bob, torso, colors);
  sprite(r, -8 - Math.sign(stride), -12 - Math.max(0, -reach) - tuck, nearArm, colors);
  sprite(r, -6, -ANDROID_HEIGHT - bob, helmet, colors);
}

/** Feet stay anchored to the player box as limbs move through each pose. */
export function android(
  c: Brush,
  x: number,
  feetY: number,
  left: boolean,
  t: number,
  pose: Pose,
  reduced: boolean,
) {
  c.save();
  c.translate(Math.round(x), Math.round(feetY));
  if (left) c.scale(-1, 1);
  androidFrame(brush(c), androidColors, pose, reduced && pose !== "walk" ? 0 : Math.floor(t / 6) % 4);
  c.restore();
}

const flatArt = [
  ".............kkkkk..",
  ".....kkkk...kwwyyyk.",
  "..kkkwwowkkkwwyddddk",
  ".kssyyyooyskoywddddk",
  "kyydkywwsskksyyddddk",
  "kskdkksskkk.kssyyyk.",
  "kkkkkkkk.....kkkkk..",
];
const cubeArt = [
  "kkkkkkkkkk",
  "kwwyyyysyk",
  "kwkdddddok",
  "kwkdddddok",
  "kyssssssyk",
  "kyowyyssyk",
  "kyssyyssyk",
  "ksyssysykk",
  "kksssskkk.",
  "kkkkkkkk..",
];
const offVisor = { c: "#364458", l: "#364458" };
const tints: Record<string, Record<string, string>> = {
  none: {},
  fried: { w: "#d59a55", y: "#a8652f", s: "#6b3b1f", o: "#7a4321", t: "#c98a4a" },
  wet: { w: "#c6dde6", y: "#93b9cc", s: "#5f7f93", o: "#7c9aac" },
  zapped: { w: "#6a645d", y: "#4a4540", s: "#2f2b28", o: "#3a3531", t: "#5a5550" },
  melted: { w: "#f3c08a", y: "#e5964f", s: "#a8582c" },
  rusty: { w: "#c0794f", y: "#94512f", s: "#6e3a26", o: "#8a4728" },
  leafy: { w: "#b9d6a3", y: "#7fa866", s: "#4f7444", o: "#5f8a4c" },
};
const corpseColors = (tint = "none") => ({ ...androidColors, ...offVisor, ...(tints[tint] ?? {}) });

export function corpse(c: Brush, x: number, feetY: number, pose: string, tint: string | undefined, facingLeft: boolean, override?: Record<string, string>) {
  const colors = override ? { ...corpseColors(tint), ...override } : corpseColors(tint);
  c.save();
  c.translate(Math.round(x), Math.round(feetY));
  if (facingLeft) c.scale(-1, 1);
  const r = brush(c);
  if (pose === "flat") sprite(r, -10, -7, flatArt, colors);
  else if (pose === "cube") sprite(r, -5, -10, cubeArt, colors);
  else if (pose === "upside") {
    c.scale(1, -1);
    c.translate(0, ANDROID_HEIGHT);
    androidFrame(r, colors, "idle", 0);
  } else androidFrame(r, colors, "idle", 0);
  if (tint === "leafy") {
    r(-2, pose === "flat" ? -12 : -21, 2, 3, "#6f9a5a");
    r(0, pose === "flat" ? -13 : -22, 3, 2, "#8fbf6a");
  }
  c.restore();
}

/** The android drawn only from the feet up to `fraction` of its height: the replicator printing it. */
export function printing(c: Brush, x: number, feetY: number, fraction: number) {
  const h = Math.round(ANDROID_HEIGHT * Math.max(0, Math.min(1, fraction)));
  c.save();
  c.beginPath();
  c.rect(Math.round(x) - 11, Math.round(feetY) - h, 22, h);
  c.clip();
  android(c, x, feetY, false, 0, "idle", true);
  c.restore();
  brush(c)(Math.round(x) - 9, Math.round(feetY) - h - 1, 18, 1, "#a8fff2");
}

// Transformed bodies. Each property has its own silhouette and material, so a
// body reads at a glance without a label: a coil, a plank, a balloon, red
// magnet paint, or a crackling blue glow.
const traitTints: Record<string, Record<string, string>> = {
  magnet: { w: "#d4574b", y: "#c9d2d8", s: "#8e3b35", o: "#f0ede4", t: "#f0ede4" },
  charged: { w: "#ecfdff", y: "#8fe3ff", s: "#3e86b0", o: "#ffe37a", t: "#ffe37a", d: "#1d3f63" },
};

// Brass coil rings under the helmet: a spring before anything else.
const coil = [
  "..kkkkkkkk...",
  ".kttttttttk..",
  "..kooooook...",
  ".kttttttttk..",
  "..kooooook...",
  ".kkkkk.kkkk..",
];
const springTop = [
  "..kkkkkkkk...",
  ".kwwwwyyyyk..",
  "kwwywwyyyyyk.",
  "koywdddddddk.",
  "kkywddcccddkk",
  "kokwdkcccdkok",
  ".kkssyyyyskk.",
  "..kkkkkkkkk..",
];

function springBody(c: Brush, colors: Record<string, string>, squash: number) {
  const r = brush(c);
  // The coil compresses when something bounces off it, then springs back.
  const press = Math.round(squash * 3);
  for (let i = 0; i < coil.length; i++) {
    const row = coil[i];
    const y = -6 + Math.round(i * (1 - press / 8));
    sprite(r, -6, y, [row], colors);
  }
  sprite(r, -6, -14 + press, springTop, colors);
}

function flatBody(r: Rect, colors: Record<string, string>) {
  // 38 x 5: a steamrolled android, helmet at one end and boots at the other.
  r(-19, -5, 38, 5, colors.k);
  r(-18, -4, 36, 3, colors.w);
  r(-18, -2, 36, 1, colors.y);
  r(-18, -4, 7, 3, colors.y); // helmet
  r(-17, -3, 5, 1, colors.d); // visor
  r(-16, -3, 2, 1, colors.c);
  r(-10, -4, 1, 3, colors.k); // neck seam
  for (const x of [-6, 2, 9]) r(x, -4, 1, 3, colors.s); // pressed creases
  r(-4, -4, 3, 1, colors.o); // hazard stripe
  r(4, -1, 6, 1, colors.s); // an arm, very flat
  r(14, -4, 4, 3, colors.d); // boots
  r(14, -2, 4, 1, colors.k);
}

const balloonMask = [
  "......kkkkkk......",
  "....kkwwwwwwkk....",
  "...kwwwwwwwwyyk...",
  "..kwwwwwwwwwwyyk..",
  ".kwwwwwwwwwwwwyyk.",
  ".kwwdddddddddwyyk.",
  "kwwdddcllcddddwyyk",
  "kwwddcllllcdddwyyk",
  "kwwwdddddddddwwyyk",
  "kwwwwwwwwwwwwwwyyk",
  "kwwwowwwwwwwwwyysk",
  "kkwwoowwwwwwwyysk.",
  ".kwwwwwwwwwwyyssk.",
  ".kkywwwwwwwyysskk.",
  "..kkyyyyyyyssskk..",
  "...kkkssssssskk...",
  ".....kkkookkk.....",
  "........kk........",
];

/** Draws an old body. Properties pick the silhouette; poses and tints still show for the rest. */
export function bodySprite(
  c: Brush,
  x: number,
  feetY: number,
  b: { pose?: string; tint?: string; trait?: string; attempt?: number; squash?: number; anchored?: boolean; grounded?: boolean },
  t: number,
  reduced: boolean,
) {
  const left = (b.attempt ?? 0) % 2 === 1;
  if (b.trait === "magnet" || b.trait === "charged") {
    if (b.trait === "charged") glow(c, x, feetY - 8, 18, "130,220,255", reduced ? 0.22 : 0.18 + Math.sin(t / 9) * 0.06);
    corpse(c, x, feetY, b.pose ?? "flat", b.tint, left, traitTints[b.trait]);
    const r = brush(c);
    if (b.trait === "charged" && !reduced) {
      // Crackles that hop around the body.
      const seed = Math.floor(t / 5) + (b.attempt ?? 0) * 7;
      for (let i = 0; i < 2; i++) {
        const a = ((seed * 37 + i * 101) % 100) / 100;
        const px = Math.round(x - 7 + a * 14),
          py = Math.round(feetY - 4 - ((seed * 13 + i * 53) % 12));
        r(px, py, 1, 3, "#dffaff");
        r(px + 1, py + 2, 2, 1, "#8fe3ff");
      }
    }
    if (b.trait === "magnet" && b.anchored) {
      // Little field lines while it's clinging to something.
      const f = reduced ? 0 : Math.floor(t / 10) % 2;
      r(Math.round(x) - 9 - f, Math.round(feetY) - 12, 1, 4, "rgba(240,120,110,0.8)");
      r(Math.round(x) + 8 + f, Math.round(feetY) - 12, 1, 4, "rgba(240,120,110,0.8)");
    }
    return;
  }
  const colors: Record<string, string> = corpseColors(b.tint);
  c.save();
  c.translate(Math.round(x), Math.round(feetY));
  if (left) c.scale(-1, 1);
  const r = brush(c);
  if (b.trait === "spring") springBody(c, colors, (b.squash ?? 0) / 12);
  else if (b.trait === "flat") flatBody(r, colors);
  else if (b.trait === "balloon") {
    const bob = b.grounded || reduced ? 0 : Math.round(Math.sin(t / 18 + (b.attempt ?? 0)) * 1);
    sprite(r, -9, -18 + bob, balloonMask, { ...colors, o: "#e7a35b", c: "#364458", l: "#4b5d73" });
    r(-1, -1 + bob, 1, 1, "#5b4a40");
  } else {
    c.restore();
    corpse(c, x, feetY, b.pose ?? "flat", b.tint, left);
    return;
  }
  c.restore();
}
