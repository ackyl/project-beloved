// Early jungle civilisation: ochre terraces, rope and thatch cut out against
// felt-blue sky, and a stone automaton that was meant to be helping.
import { box, dot, glow, hash, leaf, line, mix, poly, T, TAU, vertical, type Brush, type Point } from "../vector";
import { bolt, fittings, gear, stroke, type Materials } from "./fittings";
import { finish, horizon, overlaps, rough, texture } from "./kit";
import { stage, type Sight } from "./stage";
import type { Mood, Skin } from "./skin";
import { flicker, walker, type Shell, type Tone } from "./walker";

const LIME = "#cfe03a",
  LIME_DARK = "#93a322",
  TEAL = "#3ba79d",
  TEAL_DARK = "#257c80",
  EARTH = "#c0622a",
  EARTH_LIGHT = "#d18a3c",
  EARTH_DARK = "#6b3216",
  MOSS = "#98a233",
  MOSS_LIGHT = "#c3cc52",
  MOSS_DARK = "#5c6720",
  WOOD = "#8a5530",
  WOOD_LIGHT = "#bd8450",
  WOOD_DARK = "#4a2813",
  ROPE = "#cfa66c",
  ROPE_DARK = "#8c6233",
  STONE = "#d2c3a6",
  STONE_LIGHT = "#eee3ca",
  STONE_DARK = "#96876b",
  WEAVE = "#c7593a",
  CREAM = "#f0dfb8";

// ---------------------------------------------------------------- Plants and carpentry

function frond(c: Brush, x: number, y: number, len: number, a: number, droop: number, color: string, vein: string) {
  const at = (f: number) => ({ x: x + Math.cos(a) * len * f, y: y + Math.sin(a) * len * f + droop * f * f * len });
  for (let i = 1; i <= 8; i++) {
    const p = at(i / 8.6),
      q = at(i / 8.6 + 0.04),
      dir = Math.atan2(q.y - p.y, q.x - p.x),
      size = len * 0.36 * Math.sin(Math.PI * mix(0.16, 0.92, i / 8));
    for (const s of [-1, 1]) leaf(c, p.x, p.y, size, dir + s * mix(1, 0.5, i / 8), color, 0.2);
  }
  const tip = at(1);
  leaf(c, at(0.8).x, at(0.8).y, len * 0.24, Math.atan2(tip.y - at(0.8).y, tip.x - at(0.8).x), color, 0.2);
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(at(0.5).x, at(0.5).y - droop * 0.06 * len, tip.x, tip.y);
  c.strokeStyle = vein;
  c.lineWidth = Math.max(0.5, len * 0.022);
  c.stroke();
}
function palm(c: Brush, x: number, y: number, s: number, seed: number, color = TEAL, vein = TEAL_DARK) {
  for (let i = 0; i < 7; i++) frond(c, x, y, s * mix(0.75, 1.1, hash(seed, i)), -Math.PI + ((i + 0.5) / 7) * Math.PI, mix(0.25, 0.62, hash(seed, i + 9)), i % 2 ? color : vein, i % 2 ? vein : color);
}
/** The big split leaf that hangs into frame. `a` points along its midrib. */
function monstera(c: Brush, x: number, y: number, len: number, a: number, color: string, vein: string, grain = false) {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.beginPath();
  c.moveTo(0, 0);
  const n = 5;
  for (const s of [-1, 1]) {
    const list = s < 0 ? [0, 1, 2, 3, 4] : [4, 3, 2, 1, 0];
    if (s > 0) c.lineTo(len, 0);
    for (const i of list) {
      const f0 = i / n,
        f1 = (i + 0.78) / n,
        wide = len * 0.44 * Math.sin(Math.PI * mix(0.24, 0.93, (i + 0.5) / n));
      const inner = [len * (f1 + 0.02), s * len * 0.07],
        tip = [len * (f1 + 0.12), s * wide],
        near = [len * f0, s * wide * 0.72];
      if (s < 0) {
        c.quadraticCurveTo(near[0], near[1], tip[0], tip[1]);
        c.lineTo(inner[0], inner[1]);
      } else {
        c.lineTo(inner[0], inner[1]);
        c.lineTo(tip[0], tip[1]);
        c.quadraticCurveTo(near[0], near[1], len * Math.max(0, f0 - 0.02), s * len * (i ? 0.07 : 0));
      }
    }
  }
  c.closePath();
  c.fillStyle = color;
  c.fill();
  if (grain) {
    c.save();
    c.clip();
    texture(c, "felt", -len * 0.1, -len * 0.6, len * 1.2, len * 0.6, 0.35, 0.3);
    c.restore();
  }
  line(c, vein, len * 0.014, [0, 0, len * 0.96, 0]);
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) line(c, vein, len * 0.008, [len * ((i + 0.2) / n), 0, len * ((i + 0.8) / n), s * len * 0.26 * Math.sin(Math.PI * mix(0.24, 0.93, (i + 0.5) / n))]);
  c.restore();
}
function tuft(c: Brush, x: number, y: number, s: number, color = LIME, dark = LIME_DARK) {
  for (const [a, k] of [[-2.7, 0.7], [-2.25, 0.95], [-1.8, 1.05], [-1.35, 1.05], [-0.9, 0.95], [-0.45, 0.7]]) leaf(c, x, y, s * k, a, k > 1 ? dark : color, 0.16);
}
/** A pole with bark on it, and lashings where asked. */
function pole(c: Brush, x0: number, y0: number, x1: number, y1: number, w: number, lash: number[] = []) {
  line(c, WOOD_DARK, w + 0.8, [x0, y0, x1, y1]);
  line(c, WOOD, w, [x0, y0, x1, y1]);
  line(c, WOOD_LIGHT, w * 0.3, [x0 - w * 0.2, y0, x1 - w * 0.2, y1]);
  for (const f of lash) {
    const x = mix(x0, x1, f),
      y = mix(y0, y1, f),
      a = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2;
    for (const d of [-1.1, 0, 1.1]) {
      const px = x + Math.cos(a - Math.PI / 2) * d,
        py = y + Math.sin(a - Math.PI / 2) * d;
      line(c, d ? ROPE : ROPE_DARK, 1.1, [px - Math.cos(a) * w * 0.7, py - Math.sin(a) * w * 0.7, px + Math.cos(a) * w * 0.7, py + Math.sin(a) * w * 0.7]);
    }
  }
}
/** Ragged thatch between two eaves, with a ridge. */
function thatch(c: Brush, x: number, y: number, w: number, h: number, seed: number) {
  const rows = Math.max(3, Math.round(h / 5));
  for (let r = rows - 1; r >= 0; r--) {
    const f = (r + 1) / rows,
      half = mix(w * 0.22, w * 0.5, f),
      top = y - h + (r / rows) * h - 1,
      n = Math.round(half / 1.5);
    poly(c, "#6d4a26", [x - half * 0.8, top, x + half * 0.8, top, x + half, top + h / rows + 2, x - half, top + h / rows + 2]);
    for (let i = 0; i <= n; i++) {
      const px = x - half + (i / n) * half * 2,
        lean = (i / n - 0.5) * 3;
      line(c, ["#b78a4c", "#94693a", "#cfa55f", "#7e562c"][Math.floor(hash(seed + r, i) * 4)], 1.5, [px - lean * 0.6, top, px + lean, top + (h / rows) * 1.25 + hash(i, seed + r) * 2.6]);
    }
  }
  line(c, WOOD_LIGHT, 2, [x - w * 0.24, y - h, x + w * 0.24, y - h]);
}
function weave(c: Brush, x: number, y: number, w: number, h: number, seed: number) {
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.fillStyle = CREAM;
  c.fillRect(x, y, w, h);
  const bands = Math.max(3, Math.round(h / 4));
  for (let i = 0; i < bands; i++) {
    const by = y + (i / bands) * h,
      bh = h / bands;
    if (i % 2) {
      c.fillStyle = [WEAVE, "#d99a3c", "#8c3a22"][Math.floor(hash(seed, i) * 3)];
      c.fillRect(x, by, w, bh * 0.8);
    } else for (let px = x + 1; px < x + w; px += 3) poly(c, WEAVE, [px, by + bh * 0.8, px + 1.1, by + bh * 0.2, px + 2.2, by + bh * 0.8]);
  }
  c.restore();
  for (let px = x + 0.6; px < x + w; px += 1.8) line(c, ROPE, 0.6, [px, y + h, px, y + h + 2.4]);
}
function hut(c: Brush, x: number, y: number, s: number, seed: number) {
  const w = 40 * s,
    deck = y - 46 * s;
  for (const [a, b] of [[-0.62, -0.42], [0.62, 0.42], [-0.3, -0.24], [0.3, 0.24]]) pole(c, x + a * w, y, x + b * w, deck, 2.6 * s);
  pole(c, x - w * 0.55, y - 20 * s, x + w * 0.5, y - 34 * s, 1.6 * s);
  box(c, x - w * 0.36, deck - 25 * s, w * 0.72, 25 * s, 0.6, "#b58a60");
  for (let i = 0; i < 9; i++) line(c, i % 2 ? "#9a7048" : "#cba070", 1.6 * s, [x - w * 0.33 + i * w * 0.083, deck - 24 * s, x - w * 0.33 + i * w * 0.083, deck]);
  box(c, x + w * 0.08, deck - 18 * s, w * 0.17, 18 * s, 0, "#1c0f0a");
  box(c, x - w * 0.24, deck - 16 * s, w * 0.13, 7 * s, 0, "#1c0f0a");
  thatch(c, x, deck - 20 * s, w * 1.12, 22 * s, seed);
  pole(c, x - w * 0.62, deck, x + w * 0.62, deck, 3 * s);
  for (const f of [-0.6, -0.45, 0.45, 0.6]) pole(c, x + f * w, deck, x + f * w, deck - 9 * s, 1.4 * s);
  line(c, ROPE, 1 * s, [x - w * 0.6, deck - 8 * s, x - w * 0.36, deck - 8 * s]);
  line(c, ROPE, 1 * s, [x + w * 0.38, deck - 8 * s, x + w * 0.6, deck - 8 * s]);
  weave(c, x - w * 0.2, deck - 8 * s, 7 * s, 13 * s, seed);
}
function stoneBlock(c: Brush, x: number, y: number, w: number, h: number, seed: number, light = STONE_LIGHT, mid = STONE, dark = STONE_DARK) {
  rough(c, [x, y, x + w, y, x + w, y + h, x, y + h], seed, 0.9, 6);
  c.fillStyle = vertical(c, y, y + h, light, mid, dark);
  c.fill();
  for (let i = 0; i < (w * h) / 40; i++) dot(c, x + hash(seed, i) * w, y + hash(i, seed) * h, 0.4 + hash(i, 2) * 0.5, i % 2 ? dark : light);
}
/** A gateway nobody remembers building. */
function ruin(c: Brush, x: number, y: number, s: number, seed: number) {
  for (const d of [-1, 1]) {
    stoneBlock(c, x + d * 17 * s - 7 * s, y - 14 * s, 14 * s, 14 * s, seed);
    stoneBlock(c, x + d * 16 * s - 5.4 * s, y - 28 * s, 11 * s, 14 * s, seed + 1);
    stoneBlock(c, x + d * 15 * s - 5 * s, y - 40 * s, 10 * s, 12 * s, seed + 2);
  }
  stoneBlock(c, x - 23 * s, y - 50 * s, 46 * s, 10 * s, seed + 3);
  stoneBlock(c, x - 11 * s, y - 66 * s, 22 * s, 16 * s, seed + 4);
  dot(c, x, y - 58 * s, 4.4 * s, "#12207c");
  for (let i = 0; i < 9; i++) dot(c, x - 22 * s + hash(seed, i) * 44 * s, y - (i % 2 ? 50 : 14) * s, (1 + hash(i, 1) * 2) * s, i % 2 ? MOSS : MOSS_DARK);
}
function trunk(c: Brush, x: number, y: number, h: number, w: number, seed: number, light = "#8a5430", mid = "#5d3219", dark = "#331a0d") {
  const g = c.createLinearGradient(x - w, 0, x + w, 0);
  g.addColorStop(0, light);
  g.addColorStop(0.4, mid);
  g.addColorStop(1, dark);
  rough(c, [x - w * 1.5, y, x - w * 0.62, y - h * 0.24, x - w * 0.5, y - h, x + w * 0.5, y - h, x + w * 0.62, y - h * 0.24, x + w * 1.6, y], seed, 1.4, 12);
  c.fillStyle = g;
  c.fill();
  for (let i = 0; i < h / 7; i++) {
    const py = y - hash(seed, i) * h,
      px = x + (hash(i, seed) - 0.5) * w * 0.9;
    line(c, i % 2 ? light : dark, 0.9, [px, py, px + (hash(i, 5) - 0.5) * 2, py - 5 - hash(i, 6) * 9]);
  }
}

// ---------------------------------------------------------------- Sights

const sight = {
  palm: (s: number): Sight[2] => (c, x, y) => palm(c, x, y, s, x),
  tuft: (s: number): Sight[2] => (c, x, y) => tuft(c, x, y, s),
  hut: (s: number): Sight[2] => (c, x, y) => hut(c, x, y, s, x),
  ruin: (s: number): Sight[2] => (c, x, y) => ruin(c, x, y, s, x),
  tree: (h: number, side: 1 | -1): Sight[2] => (c, x, y) => {
    trunk(c, x, y, h, 13, x);
    const by = y - h * 0.72;
    line(c, "#5d3219", 8, [x, by + 8, x + side * 24, by - 4, x + side * 54, by - 8]);
    line(c, "#8a5430", 2, [x, by + 5, x + side * 24, by - 7, x + side * 54, by - 10]);
    // A swing nobody has told the automaton is for children.
    for (const dx of [26, 44]) line(c, ROPE, 1.4, [x + side * dx, by - 6, x + side * dx, by + 38]);
    pole(c, x + side * 23, by + 38, x + side * 47, by + 38, 3);
  },
  jars: (n: number): Sight[2] => (c, x, y) => {
    for (let i = 0; i < n; i++) {
      const h = mix(8, 15, hash(x, i)),
        px = x + (i - (n - 1) / 2) * 10;
      dot(c, px, y - h * 0.45, h * 0.42, vertical(c, y - h, y, "#d98e56", "#8c4524"), h * 0.45);
      box(c, px - h * 0.2, y - h, h * 0.4, h * 0.24, 0.6, "#b86a38");
      line(c, CREAM, 0.7, [px - h * 0.36, y - h * 0.5, px - h * 0.12, y - h * 0.62, px + h * 0.12, y - h * 0.5, px + h * 0.36, y - h * 0.62]);
    }
  },
  loom: (): Sight[2] => (c, x, y) => {
    for (const d of [-11, 11]) pole(c, x + d, y, x + d, y - 30, 2, [0.86]);
    pole(c, x - 13, y - 27, x + 13, y - 27, 2);
    weave(c, x - 8, y - 25, 16, 19, 4);
  },
  fire: (): Sight[2] => (c, x, y) => {
    for (const a of [-0.5, 0.5, 0]) line(c, WOOD_DARK, 2, [x - a * 14, y - 1, x + a * 10, y - 7]);
    for (let i = 0; i < 6; i++) dot(c, x - 9 + i * 3.6, y - 1, 2, STONE_DARK, 1.4);
  },
};

function room(c: Brush, x0: number, x1: number, top: number, floor: number, upstairs: boolean) {
  c.fillStyle = upstairs ? vertical(c, top, floor, "#6d3b1d", "#8a5028") : vertical(c, top, floor, "#4b2713", "#69381b");
  c.fillRect(x0, top, x1 - x0, floor - top);
  // Reed walls, tied in panels.
  for (let i = 0; i < 128; i++) line(c, ["rgba(210,150,84,.16)", "rgba(30,12,4,.26)", "rgba(210,150,84,.09)"][i % 3], 1.8, [x0 + i * 3, top, x0 + i * 3 + (hash(i, 1) - 0.5) * 1.4, floor]);
  for (const f of [0.18, 0.55, 0.9]) line(c, "rgba(207,166,108,.4)", 1.1, [x0, mix(top, floor, f), x1, mix(top, floor, f)]);
  const panes = upstairs ? [27.7, 31.9, 35.8, 39.4, 43.3] : [28.2, 32.4, 36.7, 39.6];
  panes.forEach((px, i) => {
    const x = px * T,
      w = i % 2 ? 24 : 30,
      h = upstairs ? 44 : 40,
      y = floor - (upstairs ? 16 : 20);
    const frame = [x - w * 0.54, y, x - w * 0.44, y - h, x + w * 0.44, y - h, x + w * 0.54, y];
    c.save();
    rough(c, frame, i, 0.6);
    c.fillStyle = "#1a2d9e";
    c.fill();
    c.clip();
    palm(c, x + (hash(i, 3) - 0.5) * 16, y + 4, 22, i + 7, "#2f7fa0", "#1f5c92");
    if (i % 2) monstera(c, x + 10, y - h - 6, 26, 2, LIME, LIME_DARK);
    c.restore();
    pole(c, frame[0], frame[1], frame[2], frame[3], 2.4);
    pole(c, frame[6], frame[7], frame[4], frame[5], 2.4);
    pole(c, x - w * 0.6, y - h, x + w * 0.6, y - h, 2.6, [0.12, 0.88]);
    pole(c, x - w * 0.66, y, x + w * 0.66, y, 2.8, [0.1, 0.9]);
  });
  for (let x = x0 + T; x <= x1; x += 5.5 * T) {
    pole(c, x, floor, x - 1, top, 6, [0.2, 0.86]);
    pole(c, x, top + 20, x + 14, top + 2, 2.6);
  }
  pole(c, x0, top + 3, x1, top + 3, 4);
  if (upstairs) {
    weave(c, 33.4 * T, top + 9, 15, 34, 2);
    weave(c, 41.2 * T, top + 9, 13, 30, 5);
    sight.jars(4)(c, 32 * T, 21 * T);
    sight.loom()(c, 24.4 * T, floor);
  } else {
    weave(c, 34.2 * T, top + 8, 14, 22, 3);
    sight.jars(3)(c, 39 * T, floor);
    for (let i = 0; i < 4; i++) line(c, i % 2 ? STONE_DARK : WOOD_LIGHT, 1.6, [37 * T + i * 7, floor - 40, 37 * T + i * 7 + 2, floor - 26]);
  }
  for (const x of upstairs ? [29.7, 37.6, 42] : [27, 35, 42.7]) {
    // Gourd lamps.
    line(c, ROPE_DARK, 0.9, [x * T, top, x * T, top + 14]);
    glow(c, x * T, top + 20, 34, "255,170,70", 0.5);
    dot(c, x * T, top + 20, 4.6, "#c9762c", 5.4);
    for (const dx of [-2, 0.2, 2.2]) for (const dy of [18, 21.6]) dot(c, x * T + dx, top + dy, 0.8, "#ffe9a0");
  }
}

function shack(c: Brush, x: number, y: number, base: number) {
  // A temple front, long since lived in.
  for (let j = 0; j < 7; j++)
    for (let i = 0; i < 6; i++) {
      const w = 26,
        bx = x + 18 + i * w - (j % 2) * 13,
        by = y + 12 + j * 17;
      if (bx < x + 16 || bx + w > x + 160 || hash(i, j) < 0.42) continue;
      c.globalAlpha = 0.8;
      stoneBlock(c, bx + 0.8, by + 0.8, w - 1.6, 15.4, i + j * 9);
      c.globalAlpha = 1;
    }
  for (const [wx, wy] of [[4.2, 2.8], [7.6, 2.8]]) {
    const cx = x + wx * T,
      cy = y + wy * T;
    dot(c, cx, cy, 13, STONE_DARK);
    dot(c, cx, cy, 11.6, STONE);
    dot(c, cx, cy, 8.4, "#2a1208");
    glow(c, cx, cy, 30, "255,160,60", 0.55);
    for (let i = 0; i < 12; i++) dot(c, cx + Math.cos((i / 12) * TAU) * 10, cy + Math.sin((i / 12) * TAU) * 10, 0.9, WEAVE);
    dot(c, cx, cy, 3, "#ffc860");
  }
  const dx = x + 5.9 * T;
  poly(c, STONE_DARK, [dx - 18, base, dx - 14, base - 42, dx + 14, base - 42, dx + 18, base]);
  poly(c, STONE, [dx - 16, base, dx - 12.6, base - 40, dx + 12.6, base - 40, dx + 16, base]);
  poly(c, "#1c0d07", [dx - 11, base, dx - 9, base - 34, dx + 9, base - 34, dx + 11, base]);
  weave(c, dx - 8, base - 34, 16, 22, 8);
  gear(c, dx, base - 46, 7, STONE, "#4a3a26", 0, 8);
  sight.jars(2)(c, x + 8.4 * T, base);
}

// ---------------------------------------------------------------- Materials

const m: Materials = {
  ink: "#1f0f08",
  shell: ["#c48a54", "#7c4a28"],
  metal: [WOOD_LIGHT, WOOD, WOOD_DARK],
  face: CREAM,
  mark: WEAVE,
  alarm: "#e0402a",
  live: "#ffb43c",
  liveRgb: "255,160,60",
  idle: "#7a5a38",
  lampRgb: "255,170,70",
  lamp: "#ffd27a",
  hazard: [CREAM, WEAVE],
  cloth: [WEAVE, CREAM, "#d99a3c", "#8c3a22", TEAL, LIME],
  cord: ROPE,
  water: ["#7cc4ee", "#2f78cc", "#1a3f9e", "#eef8ff"],
  outline: 0,
  casing(c, x, y, w, h, r) {
    // A lashed crate of split logs.
    box(c, x, y, w, h, Math.min(1.4, r), WOOD_DARK);
    const rows = Math.max(1, Math.round(h / 4.6));
    for (let i = 0; i < rows; i++) {
      const ry = y + (i / rows) * h + 0.4,
        rh = h / rows - 0.8;
      box(c, x + 0.5, ry, w - 1, rh, 1, vertical(c, ry, ry + rh, WOOD_LIGHT, "#a56c3c", WOOD));
    }
    if (w > 14)
      for (const f of [0.16, 0.84])
        for (const d of [-0.9, 0.9]) line(c, d < 0 ? ROPE : ROPE_DARK, 1.1, [x + w * f + d, y + 0.4, x + w * f + d, y + h - 0.4]);
  },
  plant(c, x, y, s, kind) {
    const top = kind > 1 ? 0 : s * 0.42;
    if (kind % 2) palm(c, x, y - top, s * 0.72, x);
    else tuft(c, x, y - top, s * 0.72);
    if (kind > 1) return;
    dot(c, x, y - s * 0.24, s * 0.27, vertical(c, y - s * 0.5, y, "#d98e56", "#8c4524"), s * 0.24);
    box(c, x - s * 0.2, y - s * 0.5, s * 0.4, s * 0.09, 0.6, "#b86a38");
    if (s > 11) line(c, CREAM, 0.6, [x - s * 0.22, y - s * 0.24, x - s * 0.08, y - s * 0.32, x + s * 0.08, y - s * 0.24, x + s * 0.22, y - s * 0.32]);
  },
};
function flame(c: Brush, x: number, y: number, s: number, t: number) {
  const lick = (w: number, h: number, color: string, k: number) => {
    const sway = Math.sin(t / 7 + k + x) * w * 0.3;
    c.beginPath();
    c.moveTo(x - w, y);
    c.quadraticCurveTo(x - w * 1.1, y - h * 0.5, x + sway, y - h * (1 + Math.sin(t / 5 + k) * 0.1));
    c.quadraticCurveTo(x + w * 1.1, y - h * 0.5, x + w, y);
    c.closePath();
    c.fillStyle = color;
    c.fill();
  };
  glow(c, x, y - s * 0.5, s * 5, m.lampRgb, 0.46);
  lick(s * 0.5, s * 1.5, "#e8642a", 0);
  lick(s * 0.34, s * 1.05, "#ffb43c", 2);
  lick(s * 0.18, s * 0.6, "#fff0b0", 4);
}

const kit = fittings(m, {
  still: {
    bulkhead(c, x, y) {
      for (const s of [-1, 1]) stoneBlock(c, x + s * 7 - 3.4, y - 40, 6.8, 40, x + s);
      stoneBlock(c, x - 13, y - 48, 26, 9, x);
      dot(c, x, y - 43.6, 2.4, "#4a3a26");
    },
    lamp(c, x, y) {
      for (const d of [-5, 0, 5]) line(c, WOOD_DARK, 1.5, [x + d, y, x - d * 0.4, y - 16]);
      poly(c, "#8c4524", [x - 6.4, y - 18, x + 6.4, y - 18, x + 4, y - 13, x - 4, y - 13]);
    },
    streetLamp(c, x, y) {
      pole(c, x, y, x + 1, y - 38, 3, [0.3, 0.86]);
      pole(c, x + 1, y - 34, x + 10, y - 36, 2);
      poly(c, "#8c4524", [x + 4, y - 40, x + 16, y - 40, x + 13, y - 34, x + 7, y - 34]);
    },
    sofa(c, x, y) {
      pole(c, x - 20, y - 7, x + 20, y - 7, 5);
      for (const d of [-14, 14]) pole(c, x + d, y, x + d, y - 6, 3.4);
      pole(c, x - 17, y - 7, x - 19, y - 20, 2.6);
      pole(c, x + 17, y - 7, x + 19, y - 20, 2.6);
      pole(c, x - 20, y - 18, x + 20, y - 18, 2.4, [0.08, 0.92]);
      weave(c, x - 13, y - 19, 26, 13, 6);
    },
    solar(c, x, y) {
      // Sun-drying racks.
      pole(c, x - 13, y, x - 9, y - 18, 1.8);
      pole(c, x + 13, y, x + 17, y - 18, 1.8);
      poly(c, WOOD_DARK, [x - 19, y - 8, x + 15, y - 8, x + 21, y - 21, x - 13, y - 21]);
      for (let i = 0; i < 8; i++) line(c, i % 2 ? "#dfc078" : "#b98a48", 1.4, [x - 17 + i * 4.4, y - 9, x - 11 + i * 4.4, y - 20]);
      for (let i = 0; i < 5; i++) leaf(c, x - 10 + i * 5.4, y - 12 - (i % 2) * 4, 5, -0.4, i % 2 ? WEAVE : LIME_DARK, 0.4);
    },
    dumpster(c, x, y) {
      // The communal basket.
      poly(c, "#8c6233", [x - 21, y - 23, x + 21, y - 23, x + 16, y, x - 16, y]);
      for (let j = 0; j < 6; j++)
        for (let i = 0; i < 11; i++) {
          const f = j / 6,
            half = mix(20, 16, f);
          line(c, (i + j) % 2 ? ROPE : "#a77a44", 2.4, [x - half + (i / 11) * half * 2 + 0.8, y - 21 + j * 3.6, x - half + ((i + 0.8) / 11) * half * 2, y - 21 + j * 3.6]);
        }
      line(c, ROPE, 3, [x - 21, y - 23, x + 21, y - 23]);
      for (let i = 0; i < 5; i++) dot(c, x - 13 + i * 6.4, y - 25, 3, [LIME_DARK, "#d9762c", LIME][i % 3], 2.4);
    },
    crane(c, x, _y, d) {
      const top = (d.y2 ?? 16) * T,
        hook = (d.x2 ?? d.x) * T;
      pole(c, x + 9, 30 * T, x + 9, top - 33, 6, [0.94]);
      pole(c, x + 13, top - 31, hook - 6 * T, top - 31, 5, [0.03, 0.4]);
      pole(c, x + 8, top - 6, x - 18, top - 30, 3);
      gear(c, hook, top - 27, 6, WOOD_LIGHT, WOOD_DARK, 0, 5);
      for (let i = 0; i < 4; i++) leaf(c, x - 20 - i * 26, top - 34, 10, -2 + (i % 2) * 0.9, i % 2 ? LIME : LIME_DARK, 0.4);
    },
  },
  live: {
    lamp: (c, x, y, t) => flame(c, x, y - 17, 9, t),
    streetLamp: (c, x, y, t) => flame(c, x + 10, y - 39, 9, t),
    canal(c, x, y, t, reduced, _g, d) {
      const x2 = (d.x2 ?? d.x) * T,
        top = y + 5;
      // The falls, off the terrace above.
      const fx = x + 34,
        fw = 25,
        head = 24 * T + 6;
      c.save();
      poly(c, vertical(c, head, top, "#cfeaff", "#7cc0f0", "#d8f0ff"), [fx, head, fx + fw, head, fx + fw + 2, top + 2, fx - 3, top + 2]);
      c.beginPath();
      c.rect(fx - 3, head, fw + 6, top - head + 2);
      c.clip();
      for (let i = 0; i < 26; i++) {
        const px = fx + 1 + hash(i, 1) * (fw - 2),
          py = head - 20 + ((hash(i, 2) * 130 + (reduced ? 0 : t * (1.7 + hash(i, 4)))) % 130);
        line(c, i % 3 ? "rgba(255,255,255,.85)" : "rgba(50,120,205,.6)", 1.1, [px, py, px + 0.4, py + 9 + hash(i, 3) * 12]);
      }
      c.restore();
      c.fillStyle = vertical(c, top, y + 32, "#3f90dc", "#2361b8", "#173a8e");
      c.fillRect(x, top, x2 - x, y + 32 - top);
      for (let i = 0; i < 8; i++) {
        const k = reduced ? 0.4 : (t / 40 + i / 8) % 1;
        stroke(c, [[0.9, `rgba(230,246,255,${0.8 * (1 - k)})`]], () => c.ellipse(fx + fw / 2, top + 4 + (i % 3) * 3, 4 + k * 26, 1 + k * 3, 0, 0, TAU));
      }
      for (let i = 0; i < 12; i++) dot(c, fx - 4 + hash(i, 6) * (fw + 8), top - Math.abs(Math.sin(t / 9 + i * 1.7)) * 5, 1.4 + hash(i, 7) * 1.6, "rgba(255,255,255,.85)");
    },
    replicator(c, x, y, t, reduced, g) {
      const low = g.twist === 1 || g.twist === 1.5,
        cy = y - 22,
        rgb = low ? "220,60,40" : m.liveRgb;
      glow(c, x, cy, 46, rgb, 0.44 + Math.sin(t / 16) * 0.08);
      const pool = c.createRadialGradient(x, cy, 1, x, cy, 17);
      pool.addColorStop(0, "#fff6d8");
      pool.addColorStop(0.5, `rgba(${rgb},.9)`);
      pool.addColorStop(1, "#5a1f0e");
      dot(c, x, cy, 17, pool);
      for (let i = 0; i < 3; i++) stroke(c, [[1.2, "rgba(255,240,200,.6)"]], () => c.arc(x, cy, 5 + i * 4, t / (30 + i * 12) + i * 2, t / (30 + i * 12) + i * 2 + 2));
      // Twelve carved stones, one glyph each.
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        c.save();
        c.translate(x + Math.cos(a) * 20, cy + Math.sin(a) * 20);
        c.rotate(a);
        box(c, -3.6, -5.1, 7.4, 10.2, 1.2, STONE_DARK);
        box(c, -3.2, -4.7, 6.4, 8.8, 1, i % 2 ? STONE : STONE_LIGHT);
        const on = low ? reduced || t % 48 < 30 : (Math.floor(t / 14) + i) % 12 < 4;
        line(c, on ? (low ? m.alarm : "#ff8a2c") : STONE_DARK, 0.9, i % 3 ? [-1.4, -2, 1.4, 0, -1.4, 2] : [0, -2.4, 0, 2.4]);
        c.restore();
      }
      stoneBlock(c, x - 16, y - 5, 32, 5, 3);
      if (g.rebuilt) dot(c, x + 9, y - 3, 1.8, WEAVE);
    },
    noodleCart: (c, x, y, t) => {
      for (let i = 0; i < 4; i++) {
        const age = (t / 60 + i / 4) % 1;
        dot(c, x - 6 + i * 4 + Math.sin(t / 22 + i) * 3, y - 36 - age * 26, 2 + age * 5, `rgba(255,240,220,${(1 - age) * 0.4})`);
      }
      glow(c, x, y - 34, 26, m.lampRgb, 0.5);
    },
  },
  prop: {
    crate(c, x, y, w, h) {
      m.casing(c, x, y, w, h, 1);
      line(c, ROPE, 1.3, [x + 1, y + 1, x + w - 1, y + h - 1]);
      line(c, ROPE, 1.3, [x + w - 1, y + 1, x + 1, y + h - 1]);
      dot(c, x + w / 2, y + h / 2, 1.5, ROPE_DARK);
    },
  },
  vending(c) {
    // A shrine with snacks in it.
    stoneBlock(c, -13, -9, 26, 9, 2);
    stoneBlock(c, -11, -31, 22, 23, 3);
    stoneBlock(c, -13, -37, 26, 7, 4);
    for (let i = 0; i < 6; i++) {
      const x = -7.4 + (i % 3) * 5.4,
        y = -26.6 + Math.floor(i / 3) * 8.4;
      box(c, x - 0.2, y - 0.4, 4.4, 6, 1, "#38200f");
      dot(c, x + 2, y + 3.8, 1.6, ["#e08a2c", LIME, WEAVE][i % 3]);
    }
    for (const dx of [-4, 4]) dot(c, dx, -33.6, 1.5, "#38200f");
    dot(c, 7.4, -5, 1.4, m.live);
    for (let i = 0; i < 6; i++) dot(c, -12 + i * 5, -37, 1.6 + (i % 2), i % 2 ? MOSS : MOSS_DARK, 1.2);
  },
  tram(c, x, y, w, h, roll) {
    // The bus: logs, thatch and four stone wheels.
    const base = y + h;
    for (const f of [0.06, 0.36, 0.66, 0.94]) pole(c, x + w * f, base - 9, x + w * f, y + 5, 2.4, [0.9]);
    weave(c, x + w * 0.38, y + 6, 14, 15, 4);
    weave(c, x + w * 0.7, y + 6, 10, 12, 7);
    line(c, ROPE, 1.2, [x + 6, base - 17, x + w - 6, base - 17]);
    m.casing(c, x, base - 13, w, 9, 1);
    thatch(c, x + w / 2, y + 7, w * 1.04, 12, 5);
    for (const f of [0.15, 0.4, 0.62, 0.86]) {
      dot(c, x + w * f, base - 5, 5, STONE_DARK);
      dot(c, x + w * f, base - 5.3, 4.2, STONE);
      gear(c, x + w * f, base - 5.3, 2.6, "#6b5a40", STONE, roll, 5);
    }
    glow(c, x + w, base - 14, 26, m.lampRgb, 0.5);
    dot(c, x + w - 1, base - 15, 2.2, "#ffe2a0");
  },
});

// ---------------------------------------------------------------- The automaton

const tones: Record<string, Partial<Tone>> = {
  fried: { light: "#8c7a66", mid: "#5f5042", dark: "#3a2f26" },
  wet: { light: "#b9bdb4", mid: "#8d968f", dark: "#5e6b69" },
  zapped: { light: "#857d8c", mid: "#5d5665", dark: "#393440" },
  melted: { light: "#e8b478", mid: "#c98048", dark: "#874522" },
  rusty: { light: "#c4875a", mid: "#99582f", dark: "#5f3218" },
  leafy: { light: "#c5cc84", mid: "#98a256", dark: "#5c6a2e" },
};
const HULL = [-10, -0.6, -8.4, -3.6, -2, -4.9, 6.6, -5.6, 9.8, -4.4, 10.2, 0.2, 8.6, 2.8, 1, 3.9, -7.4, 4, -10, 2.2];
const shell: Shell = {
  fresh: { light: "#f3e9d2", mid: "#d9caac", dark: "#9c8b6c", limb: "#94603a", limbLight: "#c08a58", limbDark: "#4f2e18", visor: "#241812", eye: "#ff3a24", eyeRgb: "255,60,36" },
  worn: { light: "#cfc3aa", mid: "#ab9c80", dark: "#75674f", limb: "#745036", limbLight: "#98714e", limbDark: "#432a1a", visor: "#241812", eye: "#7a2a1c", eyeRgb: "120,40,28" },
  tint: (k, b) => ({ ...k, ...(tones[b.tint ?? ""] ?? {}), ...(b.trait === "magnet" ? { light: "#d98a72", mid: "#b04c38", dark: "#6e2620" } : {}) }),
  hull(c, k, seed) {
    rough(c, HULL, 3 + seed, 0.3, 3);
    c.fillStyle = vertical(c, -5.6, 4, k.light, k.mid, k.dark);
    c.fill();
    c.save();
    c.clip();
    // The upper facet catches the light, and the chisel marks show.
    poly(c, k.light, [-9, -3, -2, -5.4, 7, -6, 10, -4.4, 6.4, -2.9, -3, -2.2]);
    for (let i = 0; i < 16; i++) dot(c, -9.4 + hash(i, 4) * 19, -5 + hash(i, 5) * 8.6, 0.3 + hash(i, 6) * 0.4, i % 2 ? k.dark : k.light);
    texture(c, "felt", -11, -7, 11, 5, 0.32, 0.12);
    line(c, k.dark, 0.4, [-9, -2.6, -3, -2.2, 6.4, -2.9, 10, -4]);
    c.restore();
    dot(c, -7.2, 0.7, 1.25, k.dark);
    dot(c, -7.1, 0.8, 0.9, k.visor);
  },
  back(c, k) {
    rough(c, [-4.6, -8.6, 0, -10.4, 4.6, -8.6, 5.4, 0, 4.4, 9, 0, 10.4, -4.4, 9, -5.4, 0], 5, 0.3, 3);
    c.fillStyle = vertical(c, -10, 10, k.light, k.mid, k.dark);
    c.fill();
    c.save();
    c.clip();
    texture(c, "felt", -7, -11, 7, 11, 0.32, 0.12);
    c.restore();
    line(c, k.dark, 0.5, [0, -9.6, 0, 9.6]);
    for (const y of [-3, 0, 3]) dot(c, 0, y, 0.9, k.visor);
  },
  eyes(c, k, face, t) {
    box(c, 4.4, -3.4, 5.2, 3.6, 0.5, k.dark);
    box(c, 4.8, -3, 4.8, 2.9, 0.4, k.visor);
    if (face === "crossed") return;
    if (face === "off" || face === "blink") return dot(c, 7.4, -1.6, 0.5, "#5a2018");
    const on = flicker(face, t),
      x = 7.4 + (face === "dizzy" ? Math.sin(t / 3) * 1.2 : 0);
    glow(c, x, -1.6, 5.4, k.eyeRgb, 0.75 * on);
    if (face === "joy") stroke(c, [[0.9, k.eye]], () => c.arc(x, -1, 1.2, Math.PI * 1.1, Math.PI * 1.9));
    else dot(c, x, -1.6, 0.95, k.eye);
    dot(c, x - 0.25, -1.85, 0.3, "#ffd8c8");
  },
  leg(c, root, knee, foot, k, far) {
    const mid = far ? k.limbDark : k.limb,
      edge = far ? "#2e190d" : k.limbDark,
      lit = far ? k.limb : k.limbLight;
    const bar = (a: Point, b: Point, w: number) => {
      line(c, edge, w + 0.7, [a.x, a.y, b.x, b.y]);
      line(c, mid, w, [a.x, a.y, b.x, b.y]);
      line(c, lit, w * 0.3, [a.x - w * 0.18, a.y - w * 0.18, b.x - w * 0.18, b.y - w * 0.18]);
    };
    bar(root, knee, 2.3);
    bar(knee, { x: foot.x, y: foot.y - 1.6 }, 1.9);
    poly(c, edge, [foot.x - 1.6, foot.y - 2.4, foot.x + 1.6, foot.y - 2.4, foot.x + 2.9, foot.y, foot.x - 2.9, foot.y]);
    poly(c, mid, [foot.x - 1.2, foot.y - 2, foot.x + 1.2, foot.y - 2, foot.x + 2.2, foot.y - 0.5, foot.x - 2.2, foot.y - 0.5]);
    for (const [p, r] of [[root, 1.7], [knee, 1.45]] as const) {
      dot(c, p.x, p.y, r + 0.4, edge);
      dot(c, p.x, p.y, r, mid);
      dot(c, p.x, p.y, r * 0.42, lit);
    }
  },
  plank(c, k) {
    rough(c, [-19, -3.4, -17, -4.9, 16.6, -4.9, 19, -3.2, 18.4, 0, -18.4, 0], 9, 0.25, 4);
    c.fillStyle = vertical(c, -5, 0, k.light, k.mid, k.dark);
    c.fill();
    c.save();
    c.clip();
    texture(c, "felt", -20, -6, 20, 1, 0.32, 0.12);
    c.restore();
    for (const x of [-15, -11.6, -8.2]) dot(c, x, -2.4, 1.1, k.visor);
    dot(c, 15.4, -2.5, 1.7, k.dark);
    dot(c, 15.4, -2.5, 1.2, k.visor);
  },
  cube(c, k) {
    rough(c, [-5, -9.8, 5, -9.8, 5, 0, -5, 0], 4, 0.3, 3);
    c.fillStyle = vertical(c, -10, 0, k.light, k.mid, k.dark);
    c.fill();
    box(c, -0.4, -8, 4.6, 3, 0.4, k.visor);
    dot(c, 2.2, -6.5, 0.5, "#5a2018");
    line(c, k.limbDark, 1.7, [-3.6, -1.4, -1, -4, 1.8, -1.4]);
    line(c, k.limb, 1.1, [-3.6, -1.4, -1, -4, 1.8, -1.4]);
    dot(c, -3, -7, 0.9, k.visor);
  },
  ball(c, k) {
    const g = c.createRadialGradient(-3, -4, 1, 0, 0, 9);
    g.addColorStop(0, k.light);
    g.addColorStop(0.55, k.mid);
    g.addColorStop(1, k.dark);
    dot(c, 0, 0, 8.7, g, 8.4);
    stroke(c, [[0.5, k.dark]], () => c.ellipse(0, 0, 8.4, 3, 0, 0.1, Math.PI - 0.1));
    dot(c, -5, 1, 1, k.visor);
  },
  bolt(c) {
    box(c, -1, -1.2, 2, 2.4, 0.3, "#4f2e18");
    box(c, -0.6, -0.8, 1.2, 1.6, 0.2, "#c08a58");
  },
};
const hero = walker(shell);

// ---------------------------------------------------------------- People

type Look = { skin: string; shade: string; cloth: string; trim: string; tall: number; head: "bun" | "wrap" | "brim" | "cap"; pack?: boolean };
/** Long, angular, slightly disapproving. */
function person(c: Brush, k: Mood, breath: number, wave: number, p: Look, hold: (c: Brush, hand: Point) => void) {
  const hip = -p.tall * 0.42,
    neck = -p.tall * 0.78 + breath;
  for (const s of [-1, 1]) {
    poly(c, s < 0 ? p.shade : p.skin, [s * 2 - 1.2, hip, s * 2 + 1.3, hip, s * 2.1 + 0.8, -1.4, s * 2.1 - 0.8, -1.4]);
    poly(c, s < 0 ? p.shade : p.skin, [s * 2.1 - 1, -1.6, s * 2.1 + 1, -1.6, s * 2.1 + 4, 0, s * 2.1 - 1.2, 0]);
  }
  if (p.pack) {
    // A basket on the back.
    box(c, -10, neck + 3, 7, 10, 2, "#8c6233");
    for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) line(c, (i + j) % 2 ? ROPE : "#a77a44", 1.4, [-9.2 + i * 2.1, neck + 4.6 + j * 2.3, -7.8 + i * 2.1, neck + 4.6 + j * 2.3]);
  }
  const reach = (sx: number, a: number, b: number, tone: string) => {
    const e = { x: sx + Math.sin(a) * 6.6, y: neck + 2.6 + Math.cos(a) * 6.6 },
      hand = { x: e.x + Math.sin(a + b) * 6, y: e.y + Math.cos(a + b) * 6 };
    line(c, tone, 2, [sx, neck + 2.6, e.x, e.y, hand.x, hand.y]);
    dot(c, hand.x, hand.y, 1.4, tone);
    return hand;
  };
  reach(-3.2, -0.25 - wave * 0.9, 0.3, p.shade);
  // Tunic.
  poly(c, p.cloth, [-3.8, neck + 1, 3.6, neck + 1, 4.4, hip - 2, 5.6, hip + p.tall * 0.12, -5.4, hip + p.tall * 0.12, -4.2, hip - 2]);
  poly(c, "rgba(60,25,8,.24)", [-3.8, neck + 1, -1.4, neck + 1, -2, hip + p.tall * 0.12, -5.4, hip + p.tall * 0.12]);
  for (let i = 0; i < 5; i++) poly(c, p.trim, [-4.6 + i * 2.1, hip + p.tall * 0.1, -3.7 + i * 2.1, hip + p.tall * 0.02, -2.8 + i * 2.1, hip + p.tall * 0.1]);
  line(c, p.trim, 1, [-4, hip - 2.6, 4.2, hip - 2.6]);
  for (let i = 0; i < 5; i++) dot(c, -2.4 + i * 1.3, neck + 2.4, 0.6, p.trim);
  poly(c, p.skin, [-1.3, neck - 2.4, 1.3, neck - 2.4, 1.6, neck + 2, -1.6, neck + 2]);
  c.save();
  c.translate(0.4, neck - 5.6 + breath * 0.3);
  c.rotate(k.talk > 0 ? Math.sin(k.t / 6) * 0.05 : 0);
  // Profile: brow, long nose, chin.
  poly(c, p.skin, [-3, -4.4, 1.4, -4.8, 3, -2.6, 2.8, -1.4, 5.4, 1.2, 3.2, 1.7, 3.4, 2.7, 2.6, 4.4, 0, 5, -2.4, 2.4]);
  poly(c, p.shade, [-3, -4.4, -0.6, -4.6, -0.8, 4.4, -2.4, 2.4]);
  if (k.t % 230 > 223) line(c, "#1f0f08", 0.6, [1, -1, 2.6, -1]);
  else {
    dot(c, 1.7, -1, 0.95, CREAM, 0.7);
    dot(c, 2, -1, 0.5, "#1f0f08", 0.65);
  }
  line(c, p.shade, 0.7, [0.7, -2.4, 2.8, -2]);
  if (k.talk > 0 && Math.sin(k.t / 2.4) > -0.2) dot(c, 2.2, 3, 0.9, "#4a160c", 0.7);
  else line(c, "#4a160c", 0.6, [1.4, 3, 3, 2.7]);
  if (p.head === "bun") {
    poly(c, "#21130d", [-3.4, 1.6, -4, -3.4, -1, -6, 2, -5.2, 2.8, -3.6, -0.6, -3, -1.4, 0.6]);
    dot(c, -3.8, -5.4, 2.4, "#21130d");
  } else if (p.head === "wrap") {
    poly(c, p.trim, [-3.8, -2.4, -3.6, -6.4, 0.4, -7.8, 3, -5.4, 3.2, -3.2]);
    line(c, p.cloth, 0.9, [-3.6, -4, 3, -4.6]);
  } else if (p.head === "brim") {
    dot(c, -0.4, -4.4, 10, "#94693a", 2.2);
    dot(c, -0.4, -4.8, 9.4, "#cfa55f", 1.8);
    poly(c, "#b78a4c", [-4.4, -5, -2.4, -8.8, 1.8, -8.8, 3.8, -5]);
    line(c, WEAVE, 1.1, [-4, -5.6, 3.5, -5.6]);
  } else {
    poly(c, "#21130d", [-3.6, 1, -3.8, -4, 0, -6.4, 2.8, -4.4, 0.6, -3.6, -1, -1]);
    for (let i = 0; i < 3; i++) leaf(c, -2.4, -5, 7 - i, -2.5 + i * 0.4, [LIME, TEAL, WEAVE][i], 0.28);
  }
  c.restore();
  hold(c, reach(3, 0.55 + wave * 0.5, 0.9 + wave * 0.5, p.skin));
}
const folk: Record<string, (c: Brush, k: Mood, b: number, w: number) => void> = {
  pell: (c, k, b, w) =>
    person(c, k, b, w, { skin: "#8a5030", shade: "#5f341d", cloth: "#d8b26e", trim: WEAVE, tall: 30, head: "wrap" }, (c, h) => {
      dot(c, h.x + 2.4, h.y - 0.6, 4, "#8c4524", 3);
      dot(c, h.x + 2.4, h.y - 2.4, 3.8, "#ffcf7a", 1);
      for (let i = 0; i < 2; i++) {
        const a = (k.t / 60 + i * 0.5) % 1;
        dot(c, h.x + 2 + i * 2, h.y - 4 - a * 9, 0.9 + a * 1.6, `rgba(255,244,226,${0.55 * (1 - a)})`);
      }
    }),
  rook: (c, k, b, w) =>
    person(c, k, b, w, { skin: "#7a4428", shade: "#54301a", cloth: CREAM, trim: TEAL_DARK, tall: 25, head: "cap" }, (c, h) => {
      c.save();
      c.translate(h.x + 1.4, h.y - 1.6);
      c.rotate(-0.25);
      box(c, -3, -4.4, 6.4, 8, 0.6, STONE_DARK);
      box(c, -2.6, -4, 5.6, 7, 0.4, STONE_LIGHT);
      for (const y of [-2.6, -0.8, 1]) line(c, WEAVE, 0.6, [-1.6, y, 1.6, y]);
      c.restore();
    }),
  bas: (c, k, b, w) =>
    person(c, k, b, w, { skin: "#6e3c22", shade: "#482614", cloth: "#a8683a", trim: "#e0b45c", tall: 34, head: "bun", pack: true }, (c, h) => {
      pole(c, h.x + 1, 0, h.x + 1, h.y - 14, 1.6, [0.9]);
      stoneBlock(c, h.x - 3, h.y - 18, 8, 5, 3);
    }),
  juniper: (c, k, b, w) =>
    person(c, k, b, w, { skin: "#7c4629", shade: "#54301a", cloth: "#7f9440", trim: CREAM, tall: 32, head: "brim" }, (c, h) => {
      dot(c, h.x + 2, h.y + 3.4, 3.8, "#b86a38", 3.6);
      line(c, "#b86a38", 1.4, [h.x + 5, h.y + 3, h.x + 9, h.y - 0.6]);
      tuft(c, h.x + 1.6, h.y + 0.6, 6);
    }),
};

// ---------------------------------------------------------------- The skin

function mossEdge(c: Brush, x: number, y: number, w: number, seed: number, depth: number) {
  c.fillStyle = MOSS_DARK;
  c.fillRect(x, y, w, 2.4);
  const n = Math.round(w / 1.7);
  for (let pass = 0; pass < 3; pass++)
    for (let i = 0; i <= n; i++) {
      const px = x + (i / n) * w,
        hang = depth * (0.3 + 0.7 * hash(Math.floor(px / 5), seed)) * hash(seed + pass, i);
      dot(c, px, y + 1.2 + hang * (1 - pass * 0.36), 1.1 + hash(i, pass) * 1.1, [MOSS_DARK, MOSS, MOSS_LIGHT][pass]);
    }
}

export const jungle: Skin = {
  id: "jungle",
  name: "Jungle Automaton",
  swatch: ["#13299a", "#c96f2e", "#cfe03a"],
  tones: {
    ink: "#1f0f08",
    accent: LIME,
    aura: "255,226,170",
    auraStrength: 0.12,
    ring: "#fff0d0",
    spark: ["#ffd27a", "#ff8a4a"],
    embers: ["#ff6a3a", "#ffd27a", LIME],
    dust: "#d99a5c",
    drop: "#8fd0f4",
    cloth: m.cloth,
    cord: ROPE,
    bird: { body: "#e0562f", dark: "#a83320", head: "#f0a03a", beak: "#2a1a10", wing: TEAL },
    leaf: [LIME, LIME_DARK],
    bowl: [CREAM, "#b86a38"],
    metal: WOOD_LIGHT,
  },
  backdrop: stage({
    sky(c, w, h, camX, camY) {
      c.fillStyle = vertical(c, 0, h, "#0b1c84", "#10279a", "#15309f");
      c.fillRect(0, 0, w, h);
      c.save();
      c.translate(-((camX * 0.04) % 138), -((camY * 0.04) % 138));
      texture(c, "felt", 0, 0, w + 140, h + 140, 0.16, 0.36);
      c.restore();
    },
    layers: [
      {
        depth: 0.08,
        detail: 0.6,
        paint(c, x0, y0, x1, y1) {
          const g = horizon(0.08);
          for (let i = 0; i < 16; i++) {
            const x = i * 62 + hash(i, 1) * 30;
            if (overlaps(x, 90, x0, x1)) palm(c, x, g - 10 - hash(i, 2) * 90, 46 + hash(i, 3) * 26, i, "#1d3fb4", "#1834a2");
          }
          for (let i = 0; i < 9; i++) {
            const x = i * 120 + 20;
            if (overlaps(x, 100, x0, x1)) for (let k = 0; k < 4; k++) box(c, x - 58 + k * 13, g - 6 - k * 15, 116 - k * 26, 60, 1, k % 2 ? "#1a3398" : "#17308f");
          }
          c.fillStyle = "#17308f";
          c.fillRect(x0, g + 20, x1 - x0, 400);
          finish(c, "felt", x0, y0, x1, y1, 0.2);
        },
      },
      {
        depth: 0.18,
        detail: 0.8,
        paint(c, x0, y0, x1, y1) {
          const g = horizon(0.18);
          for (let i = 0; i < 9; i++) {
            const x = 40 + i * 122 + hash(i, 11) * 30;
            if (!overlaps(x, 120, x0, x1)) continue;
            if (i % 3 === 0) hut(c, x, g + 16, 1.15, i);
            else if (i % 3 === 1) {
              for (let k = 0; k < 4; k++) box(c, x - 54 + k * 12, g + 4 - k * 11, 108 - k * 24, 40, 1, k % 2 ? "#7c4a3a" : "#8c5640");
              ruin(c, x, g - 28, 0.9, i);
            } else palm(c, x, g + 14, 64, i, "#2c8aa6", "#1f6a98");
          }
          for (let i = 0; i < 22; i++) {
            const x = i * 48 + hash(i, 15) * 20;
            if (overlaps(x, 60, x0, x1)) palm(c, x, g + 26, 28 + hash(i, 16) * 14, i + 30, "#24749c", "#1a568e");
          }
          // Distance, in blue.
          c.save();
          c.globalCompositeOperation = "source-atop";
          c.fillStyle = "rgba(18,42,156,.42)";
          c.fillRect(x0, y0, x1 - x0, y1 - y0);
          c.restore();
          c.fillStyle = "#1a3a8e";
          c.fillRect(x0, g + 24, x1 - x0, 400);
          finish(c, "felt", x0, y0, x1, y1, 0.3);
        },
      },
      {
        depth: 0.36,
        paint(c, x0, y0, x1, y1) {
          const g = horizon(0.36);
          for (let i = 0; i < 8; i++) {
            const x = 20 + i * 190 + hash(i, 21) * 70;
            if (overlaps(x, 60, x0, x1)) trunk(c, x, g + 70, 460, 13 + hash(i, 22) * 6, i, "#4c3560", "#33264f", "#1c1840");
          }
          for (let i = 0; i < 26; i++) {
            const x = i * 58 + hash(i, 23) * 26;
            if (overlaps(x, 80, x0, x1)) palm(c, x, g + 58 + hash(i, 24) * 12, 40 + hash(i, 25) * 24, i + 60, i % 3 ? "#2a8f96" : "#8fa52c", i % 3 ? "#1d6a80" : "#66791f");
          }
          c.fillStyle = "#143a6e";
          c.fillRect(x0, g + 62, x1 - x0, 400);
          c.save();
          c.globalCompositeOperation = "source-atop";
          c.fillStyle = "rgba(16,36,140,.2)";
          c.fillRect(x0, y0, x1 - x0, y1 - y0);
          c.restore();
          finish(c, "felt", x0, y0, x1, y1, 0.36);
        },
        after(c, w, _h, camX, camY, t) {
          // The canopy: big leaves let down from the top of the frame.
          for (let i = 0; i < 9; i++) {
            const span = w + 220,
              x = ((((i * 97 + hash(i, 31) * 50 - camX * 0.55) % span) + span) % span) - 110,
              y = -16 - camY * 0.12 + 18,
              a = Math.PI / 2 + (hash(i, 32) - 0.5) * 1.5 + Math.sin(t / 90 + i) * 0.025;
            if (y > -90) monstera(c, x, y - 8, 62 + hash(i, 33) * 42, a, i % 4 === 3 ? TEAL_DARK : LIME, i % 4 === 3 ? TEAL : LIME_DARK, true);
          }
        },
      },
    ],
    room,
    shack,
    decor: kit.still,
    sights: [
      [3.4, 30, sight.tree(230, 1)], [6.8, 30, sight.tuft(16)], [9.6, 27, sight.tuft(11)], [12.4, 27, sight.palm(20)], [13.6, 30, sight.palm(26)], [19.6, 30, sight.jars(2)], [21.2, 24, sight.tuft(13)], [18, 24, sight.palm(18)],
      [24.2, 18, sight.tuft(13)], [33.6, 18, sight.hut(0.92)], [42.8, 18, sight.palm(24)], [38.2, 18, sight.jars(2)],
      [50.8, 30, sight.palm(26)], [58.8, 30, sight.jars(3)], [62, 30, sight.tuft(14)], [66.4, 22, sight.hut(1.05)], [71.6, 22, sight.palm(26)],
      [75.2, 30, sight.palm(32)], [77.8, 30, sight.fire()], [87, 30, sight.tuft(14)], [88.8, 19, sight.tuft(13)], [93.6, 30, sight.jars(2)], [94.8, 30, sight.palm(24)], [98, 16, sight.palm(20)], [103, 30, sight.tuft(14)], [106.8, 30, sight.ruin(1)], [109.8, 30, sight.palm(34)], [101.8, 9, sight.tuft(12)], [104.6, 9, sight.jars(2)],
    ],
    ground: {
      mass(c, x0, y0, x1, y1) {
        c.fillStyle = EARTH;
        c.fillRect(x0, y0, x1 - x0, y1 - y0);
        for (let i = Math.floor(x0 / 15) - 1; i <= x1 / 15 + 1; i++)
          for (let j = Math.floor(y0 / 12) - 1; j <= y1 / 12 + 1; j++) {
            const n = hash(i, j);
            dot(c, i * 15 + n * 12, j * 12 + hash(j, i) * 9, 5 + n * 8, n > 0.5 ? "rgba(107,50,22,.24)" : "rgba(222,150,70,.22)", 3 + n * 5);
            if (n > 0.9) stoneBlock(c, i * 15, j * 12, 5 + hash(j, 3) * 5, 3.6, i + j, "#c98a50", "#94552a", "#5f2f14");
          }
        c.fillStyle = vertical(c, 30 * T, 33 * T, "rgba(70,28,10,0)", "rgba(60,22,8,.62)");
        c.fillRect(x0, 30 * T, x1 - x0, 90);
        texture(c, "felt", x0, y0, x1, y1, 0.4, 0.3);
      },
      edge(c, e) {
        const x = e.x * T,
          y = e.y * T,
          w = e.w * T;
        c.fillStyle = vertical(c, y, y + 6, EARTH_LIGHT, "rgba(209,138,60,0)");
        c.fillRect(x, y, w, 6);
        if (e.inside) {
          // Split-log floor.
          for (let px = x; px < x + w; px += 9) box(c, px + 0.3, y, Math.min(8.4, x + w - px), 3.4, 1.2, hash(px, 1) > 0.5 ? WOOD_LIGHT : "#a56c3c");
          return;
        }
        mossEdge(c, x - (e.left ? 1.5 : 0), y, w + (e.left ? 1.5 : 0) + (e.right ? 1.5 : 0), e.seed, 9);
        for (let i = 0; i < w / 40; i++) if (hash(e.seed, i) > 0.4) tuft(c, x + hash(i, e.seed) * w, y + 1.6, 4 + hash(i, 2) * 3);
      },
      side(c, x, y, facing) {
        c.fillStyle = facing < 0 ? "rgba(232,164,84,.5)" : "rgba(60,22,8,.5)";
        c.fillRect(facing < 0 ? x : x - 2.6, y, 2.6, T);
      },
      under(c, x, y) {
        c.fillStyle = "rgba(60,22,8,.55)";
        c.fillRect(x, y - 3.6, T, 3.6);
      },
      ledge(c, s) {
        const [x, y, w] = [s.x * T, s.y * T, s.w * T];
        for (const px of [x + 7, x + w - 7]) pole(c, px, y + 3, px + (px < x + w / 2 ? 9 : -9), y + 13, 2);
        for (let px = x + 3; px < x + w; px += 9) {
          dot(c, px + 1.5, y + 5.4, 3.1, WOOD_DARK);
          dot(c, px + 1.5, y + 5.4, 2.4, WOOD_LIGHT);
          dot(c, px + 1.5, y + 5.4, 1.1, WOOD);
        }
        pole(c, x + 1, y + 1.7, x + w - 1, y + 1.7, 3.4, w > 60 ? [0.06, 0.35, 0.65, 0.94] : [0.1, 0.9]);
        for (let i = 0; i < w / 12; i++) if (hash(x, i) > 0.5) dot(c, x + hash(i, x) * w, y + 0.8, 2 + hash(i, 3) * 2, i % 2 ? MOSS : MOSS_LIGHT, 1.2);
      },
      shelf: (c, s) => pole(c, s.x * T, s.y * T + 1.8, (s.x + s.w) * T, s.y * T + 1.8, 3.4, [0.1, 0.9]),
      ladder(c, x, y0, y1) {
        const cx = x * T + 8,
          top = y0 * T - 3,
          end = y1 * T;
        for (let y = top + 6; y < end - 1; y += 8) pole(c, cx - 6.4, y, cx + 6.4, y + (hash(y, x) - 0.5) * 1.4, 1.7);
        for (const s of [-1, 1]) pole(c, cx + s * 5.4, end, cx + s * 5.2, top, 2.4);
        for (let y = top + 6; y < end - 1; y += 8) for (const s of [-1, 1]) line(c, ROPE, 1.6, [cx + s * 5.3 - 1.2, y - 0.8, cx + s * 5.3 + 1.2, y + 1]);
      },
      metal(c, b) {
        // Wreckage of whatever built the automaton: iron, and still warm.
        const [x, y, w, h] = [b.x * T, b.y * T, b.w * T, b.h * T];
        box(c, x, y, w, h, 1.2, "#231c1a");
        const cols = Math.max(1, Math.round(w / 26)),
          rows = Math.max(1, Math.round(h / 17));
        for (let i = 0; i < cols; i++)
          for (let j = 0; j < rows; j++) {
            const pw = w / cols,
              ph = h / rows,
              px = x + i * pw,
              py = y + j * ph,
              n = hash(b.x + i, b.y + j);
            box(c, px + 0.8, py + 0.8, pw - 1.6, ph - 1.6, 1, vertical(c, py, py + ph, "#837a72", "#5b524d", "#3d3531"));
            for (const [dx, dy] of [[3, 3], [pw - 3, 3], [3, ph - 3], [pw - 3, ph - 3]]) dot(c, px + dx, py + dy, 0.8, "#a89c8e");
            if (n > 0.5) dot(c, px + pw * n, py + ph - 3, 5, "rgba(190,92,40,.5)", 3);
            if (n < 0.45 && pw > 14) line(c, "#ff6a3a", 0.9, n < 0.2 ? [px + pw * 0.3, py + ph * 0.5, px + pw * 0.5, py + ph * 0.32, px + pw * 0.7, py + ph * 0.5] : [px + pw * 0.32, py + ph / 2, px + pw * 0.68, py + ph / 2]);
          }
        line(c, "#b8aea0", 1, [x + 2, y + 0.8, x + w - 2, y + 0.8]);
        if (b.w > 1) mossEdge(c, x + 2, y - 0.4, w * 0.34, b.x, 5);
      },
      tank(c, b) {
        const [x, y, w, h] = [b.x * T, b.y * T, b.w * T, b.h * T];
        box(c, x, y, w, h, 3, WOOD_DARK);
        for (let i = 0; i < 9; i++) box(c, x + 1 + (i * (w - 2)) / 9, y + 1, (w - 2) / 9 - 0.6, h - 2, 1, i % 2 ? "#a56c3c" : WOOD_LIGHT);
        box(c, x + 12, y + 14, w - 24, h - 25, 3, "#231c1a");
        box(c, x + 13.4, y + 20, w - 26.8, h - 32.4, 2, vertical(c, y + 20, y + h - 12, m.water[0], m.water[1]));
        for (const dy of [4, h - 8]) {
          box(c, x - 0.4, y + dy, w + 0.8, 4, 0.6, "#5b524d");
          for (let px = x + 4; px < x + w; px += 9) dot(c, px, y + dy + 2, 0.8, "#a89c8e");
        }
        bolt(c, x + 7, y + h / 2, 3, m.live);
      },
    },
    finish: (c, x0, y0, x1, y1) => finish(c, "felt", x0, y0, x1, y1, 0.16, 0.24),
  }),
  decor: kit.live,
  machines: kit.machines,
  prop: kit.prop,
  neighbour(c, id, x, feet, mood) {
    c.save();
    c.translate(x, feet);
    dot(c, 0, 0.4, 9, "rgba(30,10,4,.4)", 1.5);
    c.scale(mood.look, 1);
    folk[id](c, mood, Math.sin((mood.t + x) / 28) * 0.4, mood.talk * (0.5 + 0.5 * Math.sin(mood.t / 5)));
    c.restore();
  },
  body: hero.body,
  player: hero.player,
  part: hero.part,
  carry: hero.carry,
  paper: { x: 15, y: -5 },
  air(c, camX, camY, w, h, t) {
    // Pollen, and a pair of butterflies with somewhere to be.
    for (let i = 0; i < 18; i++) {
      const x = camX + ((((hash(i, 71) * (w + 40) + t * 0.09 - camX * 1.1) % (w + 40)) + w + 40) % (w + 40)) - 20,
        y = camY + ((((hash(i, 73) * (h + 30) - t * 0.05 - camY * 1.1) % (h + 30)) + h + 30) % (h + 30)) - 15;
      dot(c, x + Math.sin(t / 50 + i) * 5, y, 0.7, "rgba(255,232,150,.7)");
    }
    for (const [bx, by, col] of [[10, 24, LIME], [52, 25, "#ff8a4a"], [70, 18, LIME], [100, 13, "#ff8a4a"]] as const) {
      const x = bx * T + Math.sin(t / 60 + bx) * 40,
        y = by * T + Math.sin(t / 23 + bx) * 9,
        flap = 0.25 + Math.abs(Math.sin(t / 5)) * 0.75;
      for (const s of [-1, 1]) {
        leaf(c, x, y, 4 * flap + 1, -1.57 + s * 1, col, 0.6);
        leaf(c, x, y, 3 * flap, 1.57 - s * 1.1, col, 0.6);
      }
    }
  },
};
