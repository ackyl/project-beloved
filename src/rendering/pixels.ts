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
  k: "#171926", d: "#34313a", s: "#99604a", y: "#f1be84",
  w: "#fff1d1", h: "#fffef2", o: "#d77633", t: "#ffc759",
  c: "#137b78", l: "#64ffda", g: "#9cce37", a: "#effc68",
};

// Draw the android on the finer art grid, including on the board and death cards.
const helmet = [
  "......kkkkkkkkkkkkkkkkkkkkk...",
  "....kkhhhhhhhhhhhhhhhhhhhhhkk.",
  "...khhhwwwwwwwwwwwwwwwwwwwwwhk",
  "..khwwwwywwwwwwwwwwwwwwwwwwwwk",
  ".kkkwwwywwwwwwwwwwwwwwwwwwwwwk",
  "kkoookkywwwwwwwwwwwwwwwwwwwwwk",
  "kocttckywwwwwwwwwwwwwwwwwwwwwk",
  "kocclckywwwwwwwwwwwwwwwwwwwwwk",
  "kocllckywwwwwwwwwwwwwwwwwwwwwk",
  "kocccckywwwwwwwwwwwwwwwwwwwwwk",
  "kkoookkywwwwwwwwwwwwwwwwwwwwyk",
  ".kkkkysywwwwwwwwwwwwwwwwwwwwyk",
  "..ksyyysyyyyyyyyyyyyyyyyyyyyk.",
  "...kksssyyyyyyyyyyyyyyyyyykk..",
  ".....kkkkkkkkkkkkkkkkkkkkk....",
];
const sprout = [
  "...........ggggg",
  "kaaaag...ggaaag.",
  ".kgaaag.ggaagg..",
  "..kggggkkaag....",
  "......gkg.......",
  ".......k........",
  ".....kkokk......",
];
const torso = [
  "..kkkdddddkkk..",
  ".koyyyyyyyyyok.",
  "koywwwwwwwwwyok",
  "kkwwwwwwcwcwwkk",
  ".kywwwwwcccwwk.",
  ".kywwwwwwcwwwk.",
  ".kywwwwwwwwwyk.",
  ".kywwwwwwwwwyk.",
  ".kyyyyyyyyyyyk.",
  ".kkkkkkcckkkkk.",
  "..kdddkllkddk..",
  "..kkkkkkkkkkk..",
];
const arm = [
  "..kkkk..", ".kwhhwk.", "kywwwyyk", "kywwyyyk", ".koyyok.", "..kddk..",
  "..kddk..", ".kwwwwk.", "kwwwwwwk", "kywwyyyk", ".kkkkkk.",
];
const leg = [
  "kkwwwkk..", "koyyyok..", ".kdddk...", ".ksddk...", ".kwwwk...",
  ".kywwkk..", "kywwwwwk.", "kyywwwwwk", "ksoyyyyyk", "kkkkkkkkk",
];
const ANDROID_HEIGHT = 18;
export type Pose = "idle" | "walk" | "air" | "climb";
type Expression = "open" | "blink" | "joy" | "sleep";
type Colors = Record<string, string>;

function face(r: Rect, colors: Colors, y: number, expression: Expression) {
  sprite(r, -15, y, helmet, colors);
  for (const x of [0, 9]) {
    if (expression === "open") {
      r(x, y + 5, 3, 5, colors.k);
      r(x + 1, y + 4, 1, 7, colors.k);
    } else {
      const joy = expression === "joy";
      r(x, y + (joy ? 5 : 8), 3, 2, colors.k);
      if (expression !== "blink")
        for (const dx of [-1, 3]) r(x + dx, y + 7, 1, 2, colors.k);
    }
  }
}

function androidFrame(r: Rect, colors: Colors, pose: Pose, frame: number, expression: Expression) {
  const stride = pose === "walk" ? [0, 4, 0, -4][frame] : 0;
  const reach = pose === "climb" ? (frame < 2 ? 4 : -4) : 0;
  const air = pose === "air";
  const bob = stride || air ? 1 : 0;
  const shaded = { ...colors, w: colors.y, y: colors.s };
  sprite(r, 1 - stride + (air ? 4 : 0), -10 - Math.max(0, stride, -reach, air ? 6 : 0), leg, shaded);
  sprite(r, -9 + stride - (air ? 2 : 0), -10 - Math.max(stride < 0 ? 2 : 0, reach, air ? 1 : 0), leg, colors);
  if (air) {
    for (const side of [-1, 1]) {
      r(side * 11 - 6, -21, 12, 6, colors.k);
      r(side * 11 - 4, -20, 8, 3, colors.y);
      r(side * 17 - 3, -22, 7, 7, colors.k);
      r(side * 17 - 2, -21, 5, 4, colors.w);
    }
  } else sprite(r, 6 + Math.sign(stride) * 2, -21 - Math.max(0, reach), arm, shaded);
  sprite(r, -7, -22 - bob, torso, colors);
  if (!air) sprite(r, -13 - Math.sign(stride) * 2, -21 - Math.max(0, -reach), arm, colors);
  face(r, colors, -36 - bob, expression);
  if (expression !== "sleep") sprite(r, -10 - bob, -42 - bob, sprout, colors);
}

export function android(c: Brush, x: number, feetY: number, left: boolean, t: number, pose: Pose, reduced: boolean) {
  c.save();
  c.translate(Math.round(x), Math.round(feetY));
  c.scale(left ? -0.5 : 0.5, 0.5);
  const blink = !reduced && pose === "idle" && t % 206 >= 199;
  androidFrame(brush(c), androidColors, pose, Math.floor(t / 6) % 4, pose === "air" ? "joy" : blink ? "blink" : "open");
  c.restore();
}

const flatArt = [
  ".............kkkkkk.",
  ".....kkkk...kwwwwwwk",
  "..kkkwwcwkkkwwwkwkwk",
  ".kwwkywwwyskcywwwwwk",
  "kyydkywwsskkcywkwkwk",
  "kskdkksskkk.kyyyyyyk",
  "kkkkkkkk.....kkkkkk.",
];
const cubeArt = [
  "kkkkkkkkkk",
  "kwwyyyyyyk",
  "kywwwwwwyk",
  "kcwkwwkwyk",
  "kcwwwwwwyk",
  "kyyyyyyyyk",
  "ksssddsssk",
  "kyooyywyyk",
  "kssssssssk",
  "kkkkkkkkkk",
];
const tints: Record<string, Record<string, string>> = {
  none: {},
  fried: { w: "#d59a55", y: "#a8652f", s: "#6b3b1f", o: "#7a4321", t: "#c98a4a" },
  wet: { w: "#c6dde6", y: "#93b9cc", s: "#5f7f93", o: "#7c9aac" },
  zapped: { w: "#6a645d", y: "#4a4540", s: "#2f2b28", o: "#3a3531", t: "#5a5550" },
  melted: { w: "#f3c08a", y: "#e5964f", s: "#a8582c" },
  rusty: { w: "#c0794f", y: "#94512f", s: "#6e3a26", o: "#8a4728" },
  leafy: { w: "#b9d6a3", y: "#7fa866", s: "#4f7444", o: "#5f8a4c" },
};
const corpseColors = (tint = "none") => ({ ...androidColors, ...(tints[tint] ?? {}) });

export function corpse(c: Brush, x: number, feetY: number, pose: string, tint: string | undefined, facingLeft: boolean, override?: Record<string, string>) {
  const colors = override ? { ...corpseColors(tint), ...override } : corpseColors(tint);
  c.save();
  c.translate(Math.round(x), Math.round(feetY));
  if (facingLeft) c.scale(-1, 1);
  const r = brush(c);
  if (pose === "flat") sprite(r, -10, -7, flatArt, colors);
  else if (pose === "cube") sprite(r, -5, -10, cubeArt, colors);
  else {
    c.save();
    c.scale(0.5, 0.5);
    if (pose === "upside") {
      c.scale(1, -1);
      c.translate(0, ANDROID_HEIGHT * 2);
    }
    androidFrame(r, colors, "idle", 0, "sleep");
    c.restore();
  }
  if (tint === "leafy") {
    r(-2, pose === "flat" ? -12 : -21, 2, 3, "#6f9a5a");
    r(0, pose === "flat" ? -13 : -22, 3, 2, "#8fbf6a");
  }
  c.restore();
}

/** The android drawn only from the feet up to `fraction` of its height: the replicator printing it. */
export function printing(c: Brush, x: number, feetY: number, fraction: number) {
  const h = Math.round((ANDROID_HEIGHT + 3) * Math.max(0, Math.min(1, fraction)));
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

function springBody(c: Brush, colors: Colors, squash: number) {
  c.scale(0.5, 0.5);
  const r = brush(c);
  const press = Math.round(squash * 6);
  for (const x of [-11, 3]) {
    for (let i = 0; i < 3; i++) {
      const y = -14 + press + Math.round(i * (4 - press / 3));
      r(x + 1, y, 7, 5, colors.k);
      r(x, y, 10, 3, colors.k);
      r(x + 1, y + 1, 7, 1, colors.t);
      r(x + 2, y + 2, 3, 1, colors.h);
      r(x + 5, y + 3, 2, 1, colors.y);
    }
  }
  r(-14, -4, 28, 4, colors.k);
  r(-12, -3, 24, 2, colors.w);
  face(r, colors, -29 + press, "open");
}

function flatBody(r: Rect, colors: Colors) {
  r(-19, -5, 38, 5, colors.k);
  r(-18, -4, 36, 3, colors.w);
  r(-18, -2, 36, 1, colors.y);
  r(-19, -6, 10, 6, colors.k);
  r(-18, -5, 8, 4, colors.w);
  for (const x of [-16, -13]) r(x, -4, 1, 2, colors.k);
  for (const x of [-7, 2, 9]) r(x, -4, 1, 3, colors.s);
  r(-4, -4, 3, 2, colors.c);
  r(14, -4, 4, 3, colors.d);
  r(14, -2, 4, 1, colors.k);
}

const balloonMask = [
  "......kkkkkk......",
  "....kkwwwwwwkk....",
  "...kwwwwwwwwyyk...",
  "..kwwwwwwwwwwyyk..",
  ".kwwwwwwwwwwwwyyk.",
  ".kwwwwwwwwwwwwyyk.",
  "kwwwwwkwwwwkwwwyyk",
  "kwwwwwkwwwwkwwwyyk",
  "kwwwwwkwwwwkwwwyyk",
  "kwwwwwwwwwwwwwwyyk",
  "kwwwwwwwwwwwwwyysk",
  "kkwwwwwccwwwwyysk.",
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
