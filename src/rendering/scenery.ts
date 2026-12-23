// Everything that stands still: the enchanted forest behind the block, the
// rooms inside the walk-up, and the gardens growing over it.
import { type Level } from "../game/level/level";
import { stillDecor } from "./decor";
import * as flora from "./flora";
import { Layer, type Painter } from "./layers";
import { terrain } from "./terrain";
import { box, clamp, dot, glow, hash, line, mix, orb, palette, poly, T, TAU, twinkle, vertical, type Brush } from "./vector";

/** Backdrop layers, far to near: how much each follows the camera. */
export const DEPTHS = [0.08, 0.17, 0.3, 0.48] as const;

/** Where a backdrop layer's view starts for a camera position. Always inside the painted area. */
export const parallax = (depth: number, camX: number, camY: number) => ({ x: camX * depth, y: camY * depth });

/** Street level in a layer's own coordinates, lined up for a camera down on the street. */
const STREET_CAM = 250;
const horizon = (depth: number) => 30 * T - STREET_CAM * (1 - depth);

const overlaps = (x: number, reach: number, x0: number, x1: number) => x + reach > x0 && x - reach < x1;

// ---------------------------------------------------------------- Backdrop

/** Tall glass-capped towers grown like toadstools, with gardens on top. */
function tower(c: Brush, x: number, y: number, h: number, w: number, seed: number) {
  c.beginPath();
  c.moveTo(x - w * 0.7, y);
  c.bezierCurveTo(x - w * 0.25, y - h * 0.3, x - w * 0.32, y - h * 0.6, x - w * 0.36, y - h);
  c.lineTo(x + w * 0.36, y - h);
  c.bezierCurveTo(x + w * 0.32, y - h * 0.6, x + w * 0.25, y - h * 0.3, x + w * 0.7, y);
  c.closePath();
  c.fillStyle = vertical(c, y - h, y, "#4a7cf2", "#3f8ff5");
  c.fill();
  for (let i = 0; i < 9; i++) {
    const wy = y - h * (0.18 + i * 0.09);
    if (hash(seed, i) > 0.3) box(c, x + (hash(seed, i + 3) - 0.5) * w * 0.36 - 1.2, wy, 2.4, 4.2, 1.2, hash(seed, i + 5) > 0.4 ? "#ffe9a0" : "#a5f5ff");
  }
  for (const [f, s] of [[1, 1], [0.62, 0.62]]) {
    const cy = y - h * f,
      r = w * 0.95 * s;
    dot(c, x, cy, r, "#3566dd", r * 0.2);
    c.beginPath();
    c.ellipse(x, cy, r, r * (f === 1 ? 0.82 : 0.45), 0, Math.PI, 0);
    c.closePath();
    c.fillStyle = vertical(c, cy - r * 0.8, cy, "#8fd8ff", "#4f8cf5");
    c.fill();
    c.strokeStyle = "rgba(225,250,255,.5)";
    c.lineWidth = 0.7;
    for (const k of [-0.5, 0, 0.5]) {
      c.beginPath();
      c.moveTo(x + k * r * 1.6, cy);
      c.quadraticCurveTo(x + k * r * 1.2, cy - r * 0.6, x, cy - r * (f === 1 ? 0.82 : 0.45));
      c.stroke();
    }
  }
}

const far: Painter = (c, x0, y0, x1) => {
  const g = horizon(DEPTHS[0]);
  // Great pale trunks, half lost in the light.
  for (let i = 0; i < 12; i++) {
    const x = i * 78 + hash(i, 1) * 40;
    if (!overlaps(x, 70, x0, x1)) continue;
    c.globalAlpha = 0.5;
    flora.trunk(c, x, g + 30, 330, mix(12, 24, hash(i, 2)), "#3a63e8", "#3040c8", i + 3);
    c.globalAlpha = 1;
  }
  for (let i = 0; i < 9; i++) {
    const x = 40 + i * 104 + hash(i, 6) * 44;
    if (overlaps(x, 60, x0, x1)) tower(c, x, g + 10, mix(90, 170, hash(i, 7)), mix(16, 26, hash(i, 8)), i);
  }
  for (let i = 0; i < 9; i++) {
    const x = i * 110 - 20;
    if (overlaps(x + 70, 130, x0, x1)) flora.bushes(c, x, g + 34, 150, 34 + hash(i, 4) * 26, "#5fb4ff", "#3f7ff2", i + 20);
  }
  c.fillStyle = "#3f7ff2";
  c.fillRect(x0, g + 33, x1 - x0, 400);
};

const middle: Painter = (c, x0, y0, x1) => {
  const g = horizon(DEPTHS[1]);
  for (let i = 0; i < 11; i++) {
    const x = 20 + i * 96 + hash(i, 11) * 50;
    if (!overlaps(x, 120, x0, x1)) continue;
    c.globalAlpha = 0.8;
    flora.trunk(c, x, g + 26, 260 + hash(i, 12) * 50, mix(8, 14, hash(i, 13)), "#3346c4", "#36309f", i + 40);
    c.globalAlpha = 1;
  }
  for (let i = 0; i < 9; i++) {
    const x = i * 130 + hash(i, 14) * 30;
    if (overlaps(x, 130, x0, x1)) flora.crown(c, x, g - 178 + hash(i, 15) * 26, 190, 90, "#6a48e6", "#4633c0", i + 60);
  }
  for (let i = 0; i < 12; i++) {
    const x = i * 92 - 30;
    if (overlaps(x + 60, 110, x0, x1)) flora.bushes(c, x, g + 40, 126, 34 + hash(i, 16) * 22, "#3c86f0", "#2a50d0", i + 80);
  }
  c.fillStyle = "#2a50d0";
  c.fillRect(x0, g + 39, x1 - x0, 400);
};

const woods: Painter = (c, x0, y0, x1) => {
  const g = horizon(DEPTHS[2]);
  for (let i = 0; i < 9; i++) {
    const x = 30 + i * 150 + hash(i, 21) * 60;
    if (overlaps(x, 150, x0, x1)) flora.trunk(c, x, g + 34, 230 + hash(i, 22) * 40, mix(9, 14, hash(i, 23)), "#6b2f72", "#43206a", i + 100);
  }
  for (let i = 0; i < 10; i++) {
    const x = i * 142 + hash(i, 24) * 46,
      y = g - 158 + hash(i, 25) * 30;
    if (!overlaps(x, 160, x0, x1)) continue;
    flora.crown(c, x, y, 230, 104, "#c23df0", "#5a2bc4", i + 120);
    for (let j = 0; j < 16; j++) {
      const px = x + (hash(i, j + 30) - 0.5) * 170,
        py = y - 14 - hash(i, j + 50) * 54;
      if (j % 5 === 0) twinkle(c, px, py, 3, "#ffc8f6");
      else dot(c, px, py, 0.6 + hash(i, j) * 0.7, "rgba(255,190,250,.8)");
    }
  }
  for (let i = 0; i < 12; i++) {
    const x = i * 116 - 40;
    if (overlaps(x + 70, 120, x0, x1)) flora.bushes(c, x, g + 48, 140, 30 + hash(i, 26) * 20, "#3a4fd8", "#2c2ba0", i + 140);
  }
  c.fillStyle = "#2c2ba0";
  c.fillRect(x0, g + 47, x1 - x0, 400);
};

const thicket: Painter = (c, x0, y0, x1) => {
  const g = horizon(DEPTHS[3]);
  for (let i = 0; i < 16; i++) {
    const x = i * 108 - 40;
    if (overlaps(x + 66, 120, x0, x1)) flora.bushes(c, x, g + 62, 134, 26 + hash(i, 31) * 26, "#33309f", "#211869", i + 160);
  }
  for (let i = 0; i < 34; i++) {
    const x = i * 48 + hash(i, 33) * 26,
      y = g + 34 + hash(i, 34) * 14;
    if (!overlaps(x, 40, x0, x1)) continue;
    const pick = i % 5;
    if (pick === 0) flora.reeds(c, x, y, 34, i);
    else if (pick === 1) flora.mushroom(c, x, y, 18 + hash(i, 35) * 12, "#8a5cf5", "#3c2a9c");
    else if (pick === 2) flora.fern(c, x, y, 30, "#2f8fc0", "#24539c");
    else if (pick === 3) flora.solarBloom(c, x, y, 46);
    else flora.crystals(c, x, y, 16);
  }
  c.fillStyle = "#211869";
  c.fillRect(x0, g + 61, x1 - x0, 400);
};

/** Slow turbines among the far towers. The only part of the backdrop that moves. */
function turbines(c: Brush, camX: number, camY: number, w: number, t: number) {
  const view = parallax(DEPTHS[0], camX, camY),
    g = horizon(DEPTHS[0]);
  for (let i = 0; i < 6; i++) {
    const x = 92 + i * 150 + hash(i, 41) * 40 - view.x,
      h = 120 + hash(i, 42) * 60,
      y = g + 10 - view.y;
    if (x < -50 || x > w + 50) continue;
    poly(c, "#7fb8ff", [x - 1.8, y, x - 0.8, y - h, x + 0.8, y - h, x + 1.8, y]);
    for (let b = 0; b < 3; b++) {
      const a = t / 90 + i + (b * TAU) / 3;
      c.save();
      c.translate(x, y - h);
      c.rotate(a);
      poly(c, "#b9dcff", [0, -1.1, 25, -0.5, 27, 0.3, 3, 1.7]);
      c.restore();
    }
    dot(c, x, y - h, 2, "#e4f3ff");
  }
}

// ---------------------------------------------------------------- Rooms

function archWindow(c: Brush, x: number, y: number, w: number, h: number, seed: number) {
  const arch = (inset: number) => {
    c.beginPath();
    c.moveTo(x - w / 2 + inset, y);
    c.lineTo(x - w / 2 + inset, y - h + w / 2);
    c.arc(x, y - h + w / 2, w / 2 - inset, Math.PI, 0);
    c.lineTo(x + w / 2 - inset, y);
    c.closePath();
  };
  arch(-2.6);
  c.fillStyle = "#2b1670";
  c.fill();
  arch(-1.2);
  c.fillStyle = vertical(c, y - h, y, "#ffb45e", "#c65b6a");
  c.fill();
  arch(1);
  c.fillStyle = vertical(c, y - h, y, "#2e4fe0", "#46a6ff", "#7be0ff");
  c.fill();
  c.save();
  arch(1);
  c.clip();
  flora.bushes(c, x - w * 0.6, y + 2, w * 1.2, h * 0.3, "#3f7ff2", "#2c49c8", seed);
  flora.trunk(c, x + (hash(seed, 2) - 0.5) * w * 0.6, y, h * 1.1, 2.6, "#3b41b8", "#4a3ac8", seed);
  dot(c, x + w * 0.2, y - h * 0.62, 1.3, "#d5fbff");
  poly(c, "rgba(255,255,255,.14)", [x - w * 0.4, y, x - w * 0.12, y - h, x + w * 0.08, y - h, x - w * 0.2, y]);
  c.restore();
  line(c, "#e88a58", 1.2, [x, y - h + 1.4, x, y]);
  line(c, "#e88a58", 1.2, [x - w / 2 + 1, y - h * 0.46, x + w / 2 - 1, y - h * 0.46]);
}

function lantern(c: Brush, x: number, y: number, drop: number) {
  line(c, palette.ink, 0.9, [x, y, x, y + drop]);
  glow(c, x, y + drop + 5, 28, "255,200,100", 0.5);
  poly(c, palette.copperDark, [x - 2.4, y + drop, x + 2.4, y + drop, x + 3.6, y + drop + 2, x - 3.6, y + drop + 2]);
  dot(c, x, y + drop + 5.4, 3.7, "#ffb13f", 4.2);
  dot(c, x, y + drop + 5.4, 2.1, "#fff3b8", 2.8);
}

/** One storey, seen in cutaway: a hollow in a very large tree. */
function room(c: Brush, top: number, floor: number, upstairs: boolean) {
  const x0 = 23 * T,
    x1 = 45 * T;
  c.fillStyle = upstairs ? vertical(c, top, floor, "#3a1f8e", "#5431b4", "#6a3fc0") : vertical(c, top, floor, "#2a1974", "#39279a", "#4a32aa");
  c.fillRect(x0 - T, top, x1 - x0 + 2 * T, floor - top);
  // Wood grain.
  for (let i = 0; i < 26; i++) {
    const y = top + 6 + hash(i, top) * (floor - top - 10),
      x = x0 + hash(i, top + 1) * (x1 - x0 - 40);
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + 18, y - 3, x + 36, y + 1);
    c.strokeStyle = "rgba(20,8,80,.25)";
    c.lineWidth = 1;
    c.stroke();
  }
  const panes = upstairs ? [27.7, 31.9, 35.8, 39.4, 43.3] : [28.2, 32.4, 36.7, 39.6];
  panes.forEach((x, i) => archWindow(c, x * T, floor - (upstairs ? 14 : 18), i % 2 ? 30 : 34, upstairs ? 58 : 50, i + (upstairs ? 1 : 9)));
  // Curved ribs hold the hollow open.
  for (let x = x0; x <= x1; x += 5.5 * T) {
    for (const [width, color] of [[7, "#241160"], [4.4, "#4b2394"], [1.2, "#7d4ad2"]] as const) {
      c.beginPath();
      c.moveTo(x, floor);
      c.bezierCurveTo(x - 3, floor - 30, x + 2, top + 30, x - 16, top);
      c.moveTo(x + 0.5, top + 38);
      c.quadraticCurveTo(x + 4, top + 12, x + 18, top);
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke();
    }
  }
  // Skirting.
  box(c, x0, floor - 6, x1 - x0, 6, 0, "rgba(28,12,92,.55)");
  line(c, "#ff9d5c", 0.8, [x0, floor - 6, x1, floor - 6]);
  if (upstairs) {
    for (const x of [29.6, 38.2, 42]) lantern(c, x * T, top, 14);
    books(c, 30.2 * T, 21 * T, 60);
    flora.potted(c, 24.3 * T, floor, 17, 1);
    flora.potted(c, 33.6 * T, 21 * T, 9);
  } else {
    for (const x of [27, 36.6, 42.7]) lantern(c, x * T, top, 12);
    tools(c, 38 * T, floor - 40);
    flora.potted(c, 39.2 * T, floor, 18, 2);
  }
  flora.vines(c, x0, top + 1, 5 * T, 24, top, "#ff7fc4");
  flora.vines(c, x0 + 9 * T, top + 1, 4 * T, 18, top + 3, "#ffd166");
  flora.vines(c, x1 - 4 * T, top + 1, 3.6 * T, 26, top + 5, "#ff7fc4");
}

function books(c: Brush, x: number, y: number, w: number) {
  let px = x;
  const colors = ["#ff7fa8", "#ffd166", "#5fe0e0", "#a98bff", "#ff9d5c"];
  for (let i = 0; px < x + w - 10; i++) {
    const bw = 2.2 + hash(i, 1) * 2,
      bh = 7 + hash(i, 2) * 4;
    if (hash(i, 9) > 0.2) box(c, px, y - bh, bw, bh, 0.5, colors[i % 5]);
    px += bw + 0.4;
  }
}

function tools(c: Brush, x: number, y: number) {
  box(c, x - 17, y, 34, 20, 3, "#1f0f58");
  box(c, x - 16, y + 1, 32, 18, 2.4, "#472a9c");
  for (let i = 0; i < 4; i++) {
    const px = x - 11 + i * 7.4;
    line(c, "#ff9d5c", 1.5, [px, y + 5, px, y + 14]);
    if (i % 2) dot(c, px, y + 5, 2, "#bfe8ff");
    else box(c, px - 2.4, y + 3, 4.8, 2.8, 0.8, "#bfe8ff");
  }
}

/** The scrapyard shack: a stone cottage nobody has ever been seen entering. */
function cottage(c: Brush) {
  const x = 63 * T,
    y = 22 * T,
    base = 30 * T;
  for (const [wx, wy, r] of [[4.2, 2.8, 11], [7.6, 2.8, 11]]) {
    const cx = x + wx * T,
      cy = y + wy * T;
    glow(c, cx, cy, 34, "255,200,90", 0.45);
    dot(c, cx, cy, r + 2.4, palette.ink);
    dot(c, cx, cy, r + 1.3, "#ff9d5c");
    dot(c, cx, cy, r - 0.8, vertical(c, cy - r, cy + r, "#fff0a8", "#ffa53c"));
    line(c, "#a8485a", 1.4, [cx - r, cy, cx + r, cy]);
    line(c, "#a8485a", 1.4, [cx, cy - r, cx, cy + r]);
  }
  const dx = x + 5.9 * T;
  c.beginPath();
  c.moveTo(dx - 13, base);
  c.lineTo(dx - 13, base - 28);
  c.arc(dx, base - 28, 13, Math.PI, 0);
  c.lineTo(dx + 13, base);
  c.closePath();
  c.fillStyle = palette.ink;
  c.fill();
  c.beginPath();
  c.moveTo(dx - 11, base);
  c.lineTo(dx - 11, base - 28);
  c.arc(dx, base - 28, 11, Math.PI, 0);
  c.lineTo(dx + 11, base);
  c.closePath();
  c.fillStyle = vertical(c, base - 40, base, "#29c0d0", "#1a6aa8");
  c.fill();
  for (const k of [-5.5, 0, 5.5]) line(c, "rgba(12,50,110,.5)", 1, [dx + k, base - 34, dx + k, base]);
  box(c, dx - 17, base - 2.6, 34, 4.6, 2, palette.pebbleDark);
  box(c, dx - 16, base - 2.6, 32, 2.4, 1.2, palette.pebble);
  dot(c, dx + 7, base - 16, 1.6, "#ffe06a");
  dot(c, dx, base - 29, 4, "#fff0a8");
  // Copper stovepipe wandering up the wall.
  for (const [w, col] of [[5, palette.ink], [3.4, palette.copper]] as const) line(c, col, w, [x + 8.9 * T, base, x + 8.9 * T, y + 3.4 * T, x + 9.4 * T, y + 2.6 * T, x + 9.4 * T, y + 10]);
  flora.crystals(c, x + 2.2 * T, base, 14);
  flora.mushroom(c, x + 8 * T, base, 16);
}

type Plant = [x: number, y: number, draw: (c: Brush, x: number, y: number) => void];
const tree = (s: number): Plant[2] => (c, x, y) => flora.goldTree(c, x, y, s);
const bloom = (h: number): Plant[2] => (c, x, y) => flora.solarBloom(c, x, y, h);
const cap = (s: number, a?: string, b?: string): Plant[2] => (c, x, y) => flora.mushroom(c, x, y, s, a, b);
const reed = (s: number): Plant[2] => (c, x, y) => flora.reeds(c, x, y, s, x);
const frond = (s: number): Plant[2] => (c, x, y) => flora.fern(c, x, y, s);
const gems = (s: number): Plant[2] => (c, x, y) => flora.crystals(c, x, y, s);
const clumps = (w: number): Plant[2] => (c, x, y) => flora.mossClumps(c, x, y, w, x);

/** Planting plan, in tiles. Everything here grows behind the action. */
const gardens: Plant[] = [
  // West street.
  [2.6, 30, tree(1.15)], [6.6, 30, reed(30)], [10.6, 27, tree(0.72)], [13.2, 30, bloom(34)], [12, 30, frond(20)],
  [19.4, 30, cap(20)], [21.2, 30, reed(24)], [18.6, 24, cap(15, "#ffb04a", "#d4506a")], [20.6, 24, bloom(26)],
  // Roof.
  [24.2, 18, reed(22)], [33, 18, tree(1.02)], [38, 18, frond(18)], [42.6, 18, bloom(30)], [44.4, 18, cap(12)],
  // East street.
  [50.6, 30, gems(15)], [51.8, 30, frond(20)], [58.9, 30, reed(26)], [62.2, 30, cap(18)],
  [64.6, 22, bloom(34)], [68, 22, tree(0.86)], [71.6, 22, reed(24)],
  // Scrapyard.
  [75.2, 30, cap(26)], [78, 30, reed(28)], [86.9, 30, frond(16)], [87.4, 19, frond(16)], [88.8, 19, bloom(28)],
  [93.8, 30, gems(16)], [94.6, 30, reed(26)], [96.6, 16, cap(16, "#ffb04a", "#d4506a")], [98.4, 16, bloom(30)], [102.6, 30, frond(18)],
  [106.8, 30, cap(22)], [109.8, 30, tree(0.94)], [103, 9, reed(18)], [101.2, 9, cap(12)],
  [4.6, 30, clumps(70)], [54, 30, clumps(60)], [76.4, 30, clumps(50)], [105, 30, clumps(56)], [28, 18, clumps(60)],
];

const world =
  (level: Level): Painter =>
  (c, x0, y0, x1, y1) => {
    const hit = (x: number, y: number, r: number) => overlaps(x, r, x0, x1) && overlaps(y, r, y0, y1);
    if (x1 > 21 * T && x0 < 47 * T && y1 > 18 * T && y0 < 31 * T) {
      c.save();
      c.beginPath();
      c.rect(22 * T, 18 * T, 24 * T, 12 * T);
      c.clip();
      room(c, 19 * T, 24 * T, true);
      room(c, 25 * T, 30 * T, false);
      c.restore();
    }
    for (const [x, y, draw] of gardens) if (hit(x * T, y * T, 130)) draw(c, x * T, y * T + 1);
    for (const d of level.decor) if (stillDecor.behind.has(d.kind) && overlaps(((d.x + (d.x2 ?? d.x)) / 2) * T, 400, x0, x1)) stillDecor.draw(c, d);
    terrain(c, level, x0, y0, x1, y1);
    if (x1 > 60 * T && x0 < 75 * T) cottage(c);
    // Vines trailing off the big overhangs.
    for (const [x, y, w, h] of [[23, 19, 3, 20], [63.2, 23, 4, 22], [70, 23, 2.6, 30], [17.2, 25, 4.4, 22], [79.4, 20.6, 5, 18], [97, 17, 5, 22], [100.4, 10, 5, 16], [8.4, 28, 5, 16]])
      if (hit((x + w / 2) * T, y * T, 90)) flora.vines(c, x * T, y * T - 8, w * T, h, x + y);
    for (const d of level.decor) if (stillDecor.front.has(d.kind) && overlaps(((d.x + (d.x2 ?? d.x)) / 2) * T, 400, x0, x1)) stillDecor.draw(c, d);
  };

export function scenery() {
  const backdrop = [new Layer(far, 0.5), new Layer(middle, 0.5), new Layer(woods), new Layer(thicket)];
  let block: Layer | undefined, owner: Level | undefined;
  return (c: Brush, level: Level, w: number, h: number, camX: number, camY: number, scale: number, t: number) => {
    if (owner !== level) {
      owner = level;
      block = new Layer(world(level));
    }
    // Sky, with the light coming from low between the trees.
    const up = clamp(1 - camY / 260);
    c.fillStyle = vertical(c, 0, h, `rgb(${mix(30, 14, up)},${mix(20, 8, up)},${mix(112, 66, up)})`, "#2a2fc0", "#2f74f0", "#58c4ff");
    c.fillRect(0, 0, w, h);
    glow(c, w * 0.56 - camX * 0.03, h * 0.66, h * 0.8, "150,225,255", 0.5);
    for (let i = 0; i < 46; i++) {
      const x = (((hash(i, 91) * 900 - camX * 0.04) % w) + w) % w,
        y = hash(i, 92) * h * 0.7 - camY * 0.05 + 6;
      const pulse = 0.45 + 0.4 * Math.sin(t / 40 + i * 2);
      if (i % 9 === 0) twinkle(c, x, y, 2.6 * (0.7 + pulse * 0.5), "rgba(230,245,255,.9)");
      else dot(c, x, y, 0.7, `rgba(220,235,255,${0.3 + pulse * 0.5})`);
    }
    backdrop.forEach((layer, i) => {
      const view = parallax(DEPTHS[i], camX, camY);
      layer.draw(c, view.x, view.y, w, h, scale);
      if (i === 0) turbines(c, camX, camY, w, t);
      // Mist between the layers.
      if (i < 3) {
        c.fillStyle = vertical(c, h * 0.35, h, "rgba(90,190,255,0)", ["rgba(110,205,255,.34)", "rgba(80,150,255,.28)", "rgba(70,90,235,.26)"][i]);
        c.fillRect(0, h * 0.35, w, h * 0.65);
      }
    });
    block!.draw(c, camX, camY, w, h, scale);
  };
}

/** The floating wisps, in world coordinates. Ambient only. */
const wisps: [number, number][] = [[6, 24.6], [7.2, 24.2], [14, 23.4], [19.5, 21], [28, 13.6], [35.2, 12.8], [50, 20.4], [57.6, 23], [66, 18.4], [74.6, 24.6], [84, 15.4], [92, 23], [95, 13], [104, 5.6], [107, 21]];
export function drawWisps(c: Brush, x0: number, y0: number, x1: number, y1: number, t: number) {
  wisps.forEach(([wx, wy], i) => {
    const x = wx * T + Math.sin(t / 70 + i * 2) * 5,
      y = wy * T + Math.sin(t / 46 + i) * 4;
    if (x > x0 - 20 && x < x1 + 20 && y > y0 - 20 && y < y1 + 20) orb(c, x, y, i % 3 ? 2.6 : 3.4);
  });
}
