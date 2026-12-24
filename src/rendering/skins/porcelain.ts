// Clay and porcelain: a rigid, glossy, blue-and-cream civilisation under a
// smug ceramic sun, and one matte lump of terracotta loose in it.
import { hash, box, dot, glow, leaf, line, mix, poly, T, TAU, vertical, type Brush } from "../vector";
import { clayBody, clayCarry, clayPart, clayPlayer } from "./clay";
import { bolt, fittings, gear, post, stroke, type Materials } from "./fittings";
import { arch, finish, horizon, overlaps, texture } from "./kit";
import { stage, type Sight } from "./stage";
import type { Mood, Skin } from "./skin";

const CREAM = "#f1e9d6",
  LIGHT = "#fffaf0",
  SHADE = "#cbbb9b",
  UMBER = "#6d573a",
  BLUE = "#2a3fae",
  BLUE_SOFT = "#6f82d2",
  JADE = "#7ec3ad",
  JADE_LIGHT = "#b4e2d0",
  JADE_DARK = "#4c8f7e",
  BRASS = "#bd8f3e",
  BRASS_LIGHT = "#efcf80",
  BRASS_DARK = "#77541f";

// ---------------------------------------------------------------- Brushwork

/** One dab of cobalt: a leaf with a paler heart, as a loaded brush leaves it. */
function dab(c: Brush, x: number, y: number, len: number, a: number, color = BLUE) {
  leaf(c, x, y, len, a, color, 0.42);
  c.globalAlpha *= 0.35;
  line(c, "#ffffff", len * 0.07, [x + Math.cos(a) * len * 0.2, y + Math.sin(a) * len * 0.2, x + Math.cos(a) * len * 0.75, y + Math.sin(a) * len * 0.75]);
  c.globalAlpha /= 0.35;
}
function flower(c: Brush, x: number, y: number, r: number, color = BLUE) {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU - 1.57;
    dot(c, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.46, color);
  }
  dot(c, x, y, r * 0.26, CREAM);
}
/** A painted sprig growing `h` along angle `a` from (x, y). */
function sprig(c: Brush, x: number, y: number, h: number, seed: number, a = -Math.PI / 2, color = BLUE) {
  const n = Math.max(3, Math.round(h / 5)),
    curl = (hash(seed, 1) - 0.5) * 0.9;
  let px = x,
    py = y,
    dir = a - curl / 2;
  for (let i = 0; i < n; i++) {
    const nx = px + Math.cos(dir) * (h / n),
      ny = py + Math.sin(dir) * (h / n);
    line(c, color, 0.7, [px, py, nx, ny]);
    const len = mix(5.4, 3, i / n) * Math.min(1, h / 16);
    dab(c, nx, ny, len, dir - 0.9, color);
    dab(c, nx, ny, len, dir + 0.9, color);
    px = nx;
    py = ny;
    dir += curl / n;
  }
  if (hash(seed, 2) > 0.4) flower(c, px, py, Math.min(3, h / 7), color);
  else dab(c, px, py, 4, dir, color);
}
/** Checkered tile strip. */
function checks(c: Brush, x: number, y: number, w: number, h: number, step = 10, color = BLUE, base = LIGHT) {
  c.fillStyle = base;
  c.fillRect(x, y, w, h);
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  for (let i = Math.floor(x / step); i * step < x + w; i++) {
    if (i & 1) box(c, i * step + 0.5, y + 0.7, step - 1, h - 1.4, 0.7, color);
    c.fillStyle = "rgba(90,70,40,.4)";
    c.fillRect(i * step - 0.25, y, 0.5, h);
  }
  c.restore();
}
/** A blue-trimmed arch opening. The colour is what shows through it. */
function archway(c: Brush, x: number, y: number, w: number, h: number, fill: string | CanvasGradient, trim = 5, color = BLUE, base = CREAM) {
  arch(c, x, y, w + trim * 2, h + trim);
  c.fillStyle = color;
  c.fill();
  arch(c, x, y, w + trim * 2 - 1.4, h + trim - 0.7);
  c.fillStyle = base;
  c.fill();
  arch(c, x, y, w + trim * 1.3, h + trim * 0.65);
  c.fillStyle = color;
  c.fill();
  arch(c, x, y, w, h);
  c.fillStyle = fill;
  c.fill();
}
/** A lathe-turned profile: [half width, height] pairs from the base up. */
function turned(c: Brush, x: number, y: number, profile: [number, number][], fill: string | CanvasGradient) {
  c.beginPath();
  profile.forEach(([r, h], i) => {
    if (!i) return c.moveTo(x - r, y - h);
    const [pr, ph] = profile[i - 1];
    c.bezierCurveTo(x - pr, y - mix(ph, h, 0.5), x - r, y - mix(ph, h, 0.5), x - r, y - h);
  });
  for (let i = profile.length - 1; i >= 0; i--) {
    const [r, h] = profile[i];
    if (i === profile.length - 1) c.lineTo(x + r, y - h);
    else {
      const [pr, ph] = profile[i + 1];
      c.bezierCurveTo(x + pr, y - mix(ph, h, 0.5), x + r, y - mix(ph, h, 0.5), x + r, y - h);
    }
  }
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}
const across = (c: Brush, x: number, r: number, ...stops: string[]) => {
  const g = c.createLinearGradient(x - r, 0, x + r, 0);
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
  return g;
};
const glaze = (c: Brush, x: number, r: number) => across(c, x, r, "#d8c9aa", LIGHT, CREAM, "#b9a582");

function column(c: Brush, x: number, y: number, h: number, r: number, light = JADE_LIGHT, mid = JADE, dark = JADE_DARK) {
  const fill = across(c, x, r * 1.3, dark, light, mid, dark);
  turned(c, x, y, [[r * 1.3, 0], [r * 1.3, h * 0.05], [r * 0.95, h * 0.08], [r * 0.82, h * 0.5], [r * 0.95, h * 0.9], [r * 1.35, h * 0.94], [r * 1.35, h]], fill);
  c.save();
  c.globalAlpha *= 0.3;
  for (const k of [-0.5, -0.1, 0.35]) line(c, dark, r * 0.1, [x + k * r, y - h * 0.1, x + k * r * 0.86, y - h * 0.88]);
  c.restore();
  for (const f of [0.3, 0.66]) turned(c, x, y - h * f, [[r * 0.9, 0], [r * 1.16, h * 0.018], [r * 0.9, h * 0.036]], fill);
}
function vase(c: Brush, x: number, y: number, h: number, seed: number) {
  const r = h * 0.3;
  turned(c, x, y, [[r * 0.6, 0], [r * 0.5, h * 0.06], [r, h * 0.42], [r * 0.86, h * 0.66], [r * 0.42, h * 0.84], [r * 0.66, h]], glaze(c, x, r));
  checks(c, x - r * 0.5, y - h * 0.86, r, h * 0.045, h * 0.05);
  c.save();
  c.translate(x, y - h * 0.16);
  for (const [dx, a, s] of [[0, -1.57, 1], [-r * 0.3, -2.1, 0.7], [r * 0.3, -1.05, 0.7]]) sprig(c, dx, 0, h * 0.46 * s, seed + dx, a);
  c.restore();
  line(c, "rgba(255,255,255,.75)", h * 0.02, [x - r * 0.62, y - h * 0.38, x - r * 0.56, y - h * 0.58]);
  turned(c, x, y + 0.4, [[r * 0.66, 0], [r * 0.62, h * 0.035]], BRASS);
}
function cup(c: Brush, x: number, y: number, w: number, seed: number, plain = false) {
  stroke(c, [[w * 0.1, SHADE], [w * 0.06, LIGHT]], () => c.arc(x + w * 0.5 * (seed % 2 ? 1 : -1), y - w * 0.32, w * 0.17, 0, TAU));
  turned(c, x, y, [[w * 0.24, 0], [w * 0.22, w * 0.05], [w * 0.44, w * 0.3], [w * 0.5, w * 0.6]], glaze(c, x, w * 0.5));
  dot(c, x, y - w * 0.6, w * 0.5, BLUE, w * 0.07);
  dot(c, x, y - w * 0.6, w * 0.44, SHADE, w * 0.05);
  if (!plain) {
    flower(c, x - w * 0.05, y - w * 0.32, w * 0.11);
    dab(c, x + w * 0.1, y - w * 0.28, w * 0.16, -0.6);
    dab(c, x - w * 0.2, y - w * 0.28, w * 0.16, -2.5);
  }
}
/** Dome, drum and windows, with a finial. */
function dome(c: Brush, x: number, y: number, w: number, h: number, roof: string, wall: string, ink: string) {
  box(c, x - w / 2, y - h, w, h, 1, wall);
  c.beginPath();
  c.ellipse(x, y - h, w * 0.58, w * 0.5, 0, Math.PI, 0);
  c.closePath();
  c.fillStyle = roof;
  c.fill();
  box(c, x - w * 0.6, y - h - 1.4, w * 1.2, 3, 1, wall);
  dot(c, x, y - h - w * 0.55, w * 0.07, roof);
  line(c, roof, w * 0.05, [x, y - h - w * 0.5, x, y - h - w * 0.72]);
  for (let i = -1; i <= 1; i++) {
    arch(c, x + i * w * 0.28, y - h * 0.3, w * 0.13, h * 0.42);
    c.fillStyle = ink;
    c.fill();
  }
}
/** Two storeys of arches marching off, hazy with distance. */
function aqueduct(c: Brush, x0: number, x1: number, y: number, span: number, h: number, wall: string, trim: string) {
  for (let i = Math.floor(x0 / span) - 1; i <= x1 / span + 1; i++) {
    const x = i * span;
    c.beginPath();
    c.rect(x, y - h, span + 0.5, h);
    c.moveTo(x + span * 0.86, y);
    c.lineTo(x + span * 0.86, y - h * 0.5);
    c.arc(x + span / 2, y - h * 0.5, span * 0.36, 0, Math.PI, true);
    c.lineTo(x + span * 0.14, y);
    c.closePath();
    c.fillStyle = wall;
    c.fill("evenodd");
    stroke(c, [[2, trim]], () => c.arc(x + span / 2, y - h * 0.5, span * 0.36 + 1.6, 0, Math.PI, true), "butt");
    for (let k = 0; k < 4; k++) if (k % 2) box(c, x + (k * span) / 4, y - h, span / 4, 4, 0, trim);
  }
}

// ---------------------------------------------------------------- Sky

function sun(c: Brush, x: number, y: number, r: number, t: number) {
  glow(c, x, y, r * 2.8, "255,248,200", 0.55);
  c.save();
  c.translate(x, y);
  for (let i = 0; i < 16; i++) {
    c.save();
    c.rotate((i / 16) * TAU + Math.sin(t / 160) * 0.05);
    const long = i % 2 ? 1.5 : 1.78,
      bend = Math.sin(t / 50 + i) * r * 0.03;
    c.beginPath();
    c.moveTo(r * 0.9, -r * 0.17);
    c.bezierCurveTo(r * 1.15, -r * 0.24, r * 1.28, r * 0.06 + bend, r * long, -r * 0.05 + bend);
    c.bezierCurveTo(r * 1.36, r * 0.24 + bend, r * 1.18, r * 0.08, r * 0.9, r * 0.17);
    c.closePath();
    c.fillStyle = i % 2 ? "#e6d488" : "#f2e4a4";
    c.fill();
    c.restore();
  }
  const g = c.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r * 1.05);
  g.addColorStop(0, "#fffbe2");
  g.addColorStop(0.6, "#f4e9b6");
  g.addColorStop(1, "#cdb86c");
  dot(c, 0, 0, r, g);
  // Very pleased with itself.
  const ink = "#9c8340";
  for (const s of [-1, 1]) {
    stroke(c, [[r * 0.045, ink]], () => c.arc(s * r * 0.36, -r * 0.16, r * 0.17, 0.25, Math.PI - 0.25));
    stroke(c, [[r * 0.04, ink]], () => c.arc(s * r * 0.36, -r * 0.24, r * 0.24, Math.PI * 1.2, Math.PI * 1.8));
    dot(c, s * r * 0.58, r * 0.16, r * 0.14, "rgba(226,150,96,.35)", r * 0.1);
  }
  stroke(c, [[r * 0.04, ink]], () => {
    c.moveTo(0, -r * 0.2);
    c.quadraticCurveTo(r * 0.14, r * 0.1, r * 0.02, r * 0.14);
  });
  c.beginPath();
  c.moveTo(-r * 0.46, r * 0.3);
  c.quadraticCurveTo(0, r * 0.74, r * 0.46, r * 0.3);
  c.quadraticCurveTo(0, r * 0.5, -r * 0.46, r * 0.3);
  c.fillStyle = ink;
  c.fill();
  c.restore();
}
function cloud(c: Brush, x: number, y: number, s: number) {
  for (const [dx, dy, r, col] of [[-1.1, 0.1, 0.5, "#efba90"], [0.2, 0.1, 0.8, "#efba90"], [1.2, 0.2, 0.5, "#efba90"], [-0.6, -0.2, 0.55, "#f9d6b4"], [0.3, -0.35, 0.62, "#fbe0c4"]] as const) dot(c, x + dx * s, y + dy * s, r * s, col, r * s * 0.62);
}

// ---------------------------------------------------------------- Rooms and sights

function pane(c: Brush, x: number, y: number, w: number, h: number) {
  archway(c, x, y, w, h, vertical(c, y - h, y, "#a9c65c", "#d3d98a", "#f0cfa0"), 4);
  c.save();
  arch(c, x, y, w, h);
  c.clip();
  aqueduct(c, x - w, x + w, y + 4, 20, 26, "#cbd3b4", "#8f9fc4");
  dome(c, x + w * 0.2, y - 12, 9, 9, "#93c4b2", "#dcdcc2", "#8f9fc4");
  poly(c, "rgba(255,255,255,.22)", [x - w * 0.4, y, x - w * 0.1, y - h, x + w * 0.1, y - h, x - w * 0.2, y]);
  c.restore();
  line(c, BRASS, 1.1, [x, y - h, x, y]);
  line(c, BRASS, 1.1, [x - w / 2, y - h * 0.5, x + w / 2, y - h * 0.5]);
  box(c, x - w / 2 - 5, y, w + 10, 2.6, 1, LIGHT);
}
function pendant(c: Brush, x: number, y: number, drop: number) {
  line(c, BRASS_DARK, 0.8, [x, y, x, y + drop]);
  glow(c, x, y + drop + 8, 32, "255,226,150", 0.5);
  poly(c, BRASS, [x - 2, y + drop, x + 2, y + drop, x + 7, y + drop + 6, x - 7, y + drop + 6]);
  line(c, BRASS_LIGHT, 0.9, [x - 1, y + drop + 0.8, x - 5, y + drop + 5]);
  dot(c, x, y + drop + 6.2, 4.4, "#fff3c0", 2);
}

const sight = {
  vase: (h: number): Sight[2] => (c, x, y) => vase(c, x, y, h, x),
  cups: (w: number, n: number): Sight[2] => (c, x, y) => {
    for (let i = 0; i < n; i++) cup(c, x + (hash(x, i) - 0.5) * w * 0.12, y - i * w * 0.58, w * (1 - i * 0.07), i + 1);
  },
  column: (h: number, r: number): Sight[2] => (c, x, y) => {
    column(c, x, y, h, r);
    dot(c, x, y - h - r * 0.8, r * 0.9, across(c, x, r, "#d8c9aa", LIGHT, SHADE));
  },
  key: (s: number): Sight[2] => (c, x, y) => {
    // A wind-up key the size of a door.
    line(c, BRASS_DARK, s * 0.17, [x, y, x, y - s]);
    line(c, BRASS_LIGHT, s * 0.05, [x - s * 0.03, y, x - s * 0.03, y - s]);
    for (const d of [-1, 1]) stroke(c, [[s * 0.18, BRASS_DARK], [s * 0.12, BRASS], [s * 0.03, BRASS_LIGHT]], () => c.arc(x + d * s * 0.25, y - s * 1.12, s * 0.2, 0, TAU));
  },
  arbour: (w: number, h: number): Sight[2] => (c, x, y) => {
    for (const d of [-1, 1]) column(c, x + d * w * 0.5, y, h * 0.7, w * 0.085);
    stroke(c, [[w * 0.19, SHADE], [w * 0.17, CREAM]], () => c.arc(x, y - h * 0.7, w * 0.5, Math.PI, 0), "butt");
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI + (i / 8) * Math.PI;
      dab(c, x + Math.cos(a) * w * 0.5, y - h * 0.7 + Math.sin(a) * w * 0.5, w * 0.1, a + (i % 2 ? 0.7 : 2.4));
    }
    dot(c, x, y - h * 0.7 - w * 0.62, w * 0.06, BRASS);
  },
  topiary: (h: number): Sight[2] => (c, x, y) => {
    line(c, BRASS_DARK, 1.6, [x, y - h * 0.24, x, y - h * 0.5]);
    for (const [f, r] of [[0.48, 0.2], [0.72, 0.15], [0.9, 0.1]]) dot(c, x, y - h * f, h * r, across(c, x, h * r, JADE_DARK, JADE_LIGHT, JADE, JADE_DARK));
    for (let i = 0; i < 6; i++) flower(c, x + (hash(x, i) - 0.5) * h * 0.24, y - h * mix(0.42, 0.9, hash(i, x)), h * 0.034, LIGHT);
    cup(c, x, y, h * 0.38, 1);
  },
  pots: (w: number): Sight[2] => (c, x, y) => {
    for (let i = 0; i < 3; i++) m.plant(c, x + (i - 1) * w * 0.36, y, mix(12, 19, hash(x, i)), i);
  },
};

function room(c: Brush, x0: number, x1: number, top: number, floor: number, upstairs: boolean) {
  c.fillStyle = upstairs ? vertical(c, top, floor, "#c9b998", "#b9a784") : vertical(c, top, floor, "#b5a37f", "#9d8b69");
  c.fillRect(x0, top, x1 - x0, floor - top);
  // Large wall tiles, every so often a painted one.
  for (let i = 0; i < 23; i++)
    for (let j = 0; j < 5; j++) {
      const x = x0 + i * 17,
        y = top + j * 17;
      line(c, "rgba(90,70,40,.22)", 0.5, [x, y, x + 17, y]);
      line(c, "rgba(90,70,40,.22)", 0.5, [x, y, x, y + 17]);
      if (hash(i + (upstairs ? 40 : 0), j) > 0.84) {
        c.globalAlpha = 0.45;
        flower(c, x + 8.5, y + 8.5, 4);
        c.globalAlpha = 1;
      }
    }
  const panes = upstairs ? [27.7, 31.9, 35.8, 39.4, 43.3] : [28.2, 32.4, 36.7, 39.6];
  panes.forEach((x, i) => pane(c, x * T, floor - (upstairs ? 14 : 18), i % 2 ? 26 : 30, upstairs ? 52 : 46));
  for (let x = x0 + T; x <= x1; x += 5.5 * T) column(c, x, floor, floor - top, 4.4);
  checks(c, x0, floor - 6, x1 - x0, 6, 8, BLUE_SOFT, CREAM);
  checks(c, x0, top, x1 - x0, 4, 8, BLUE_SOFT, CREAM);
  if (upstairs) {
    for (const x of [29.6, 38.2, 42]) pendant(c, x * T, top, 14);
    for (let i = 0; i < 5; i++) (i === 2 ? vase : cup)(c, (30.6 + i * 0.75) * T, 21 * T, i === 2 ? 15 : 9, i);
    m.plant(c, 24.3 * T, floor, 18, 1);
  } else {
    for (const x of [27, 36.6, 42.7]) pendant(c, x * T, top, 12);
    // Tools on a pegboard.
    box(c, 38 * T - 17, floor - 41, 34, 20, 1, BRASS_DARK);
    box(c, 38 * T - 16, floor - 40, 32, 18, 0.6, CREAM);
    for (let i = 0; i < 4; i++) {
      const px = 38 * T - 11 + i * 7.4;
      line(c, BRASS_DARK, 1.4, [px, floor - 36, px, floor - 27]);
      dot(c, px, floor - 36, 2, BRASS);
    }
  }
}

function shack(c: Brush, x: number, y: number, base: number) {
  for (const [wx, wy] of [[4.2, 2.8], [7.6, 2.8]]) {
    const cx = x + wx * T,
      cy = y + wy * T;
    glow(c, cx, cy, 32, "255,226,150", 0.4);
    dot(c, cx, cy, 13.6, BLUE);
    for (let i = 0; i < 12; i++) if (i % 2) stroke(c, [[3, LIGHT]], () => c.arc(cx, cy, 12, (i / 12) * TAU, ((i + 1) / 12) * TAU), "butt");
    dot(c, cx, cy, 10.4, BRASS_DARK);
    dot(c, cx, cy, 9.4, vertical(c, cy - 9, cy + 9, "#fff4c4", "#f0c468"));
    line(c, BRASS_DARK, 1.2, [cx - 9, cy, cx + 9, cy]);
    line(c, BRASS_DARK, 1.2, [cx, cy - 9, cx, cy + 9]);
  }
  const dx = x + 5.9 * T;
  archway(c, dx, base, 22, 38, vertical(c, base - 38, base, "#3a52c4", "#233291"), 5);
  for (const k of [-4, 4]) box(c, dx + k - 3, base - 26, 6, 20, 1, "rgba(255,255,255,.12)");
  dot(c, dx + 7, base - 15, 1.6, BRASS_LIGHT);
  flower(c, dx, base - 29, 4, CREAM);
  for (const [sx, h] of [[1.8, 46], [9.2, 56]]) sprig(c, x + sx * T, base - 8, h, sx);
  // Pipe wandering up the wall, collared in brass.
  const pipe = [x + 8.6 * T, base, x + 8.6 * T, y + 4.6 * T, x + 9.5 * T, y + 3.8 * T, x + 9.5 * T, y + 8];
  stroke(c, [[8.4, UMBER], [7.4, SHADE], [4, CREAM], [1.4, LIGHT]], () => {
    c.moveTo(pipe[0], pipe[1]);
    for (let i = 2; i < pipe.length; i += 2) c.lineTo(pipe[i], pipe[i + 1]);
  }, "butt");
  for (const [px, py] of [[8.6, 7], [8.6, 4.8], [9.5, 3.4]]) box(c, x + px * T - 5, y + py * T, 10, 4, 1, BRASS);
}

// ---------------------------------------------------------------- Materials

const m: Materials = {
  ink: "#33291c",
  shell: [LIGHT, "#d9caab"],
  metal: [BRASS_LIGHT, BRASS, BRASS_DARK],
  face: LIGHT,
  mark: BLUE,
  alarm: "#cf4030",
  live: "#ffe27a",
  liveRgb: "255,222,110",
  idle: "#8f7a4c",
  lampRgb: "255,226,150",
  lamp: "#fff0b8",
  hazard: [LIGHT, BLUE],
  cloth: [BLUE, "#c4573a", CREAM, JADE, BLUE_SOFT, "#e8b84a"],
  cord: "#a9854c",
  water: ["#8fd4c4", "#3f9c96", "#246a70", "#e6fff4"],
  outline: 0.5,
  casing(c, x, y, w, h, r) {
    box(c, x - 0.6, y - 0.6, w + 1.2, h + 1.2, r + 0.6, UMBER);
    box(c, x, y, w, h, r, vertical(c, y, y + h, LIGHT, CREAM, "#cdbc9a"));
    if (w > 11 && h > 5) {
      c.beginPath();
      c.roundRect(x + 1.4, y + 1.4, w - 2.8, h - 2.8, Math.max(0.4, r - 1));
      c.strokeStyle = BLUE;
      c.lineWidth = 0.9;
      c.stroke();
      if (h > 11 && w > 16)
        for (const [fx, a] of [[0.24, -1.2], [0.76, -1.9]]) {
          const px = x + w * fx,
            py = y + h - 3;
          sprig(c, px, py, Math.min(h - 7, 16), px, a);
        }
    }
    line(c, "rgba(255,255,255,.9)", 0.9, [x + r, y + 0.9, x + w - r, y + 0.9]);
  },
  plant(c, x, y, s, kind) {
    const top = kind > 1 ? 0 : s * 0.32;
    for (const [a, len] of [[-2.5, 0.42], [-2.05, 0.6], [-1.57, 0.72], [-1.1, 0.6], [-0.65, 0.42]]) leaf(c, x, y - top, s * len, a, a < -1.6 ? JADE_DARK : JADE, 0.3);
    if (kind % 2) {
      line(c, JADE_DARK, 0.9, [x, y - top, x + s * 0.06, y - top - s * 0.8]);
      flower(c, x + s * 0.06, y - top - s * 0.84, s * 0.17);
    } else for (const [dx, dy] of [[-0.24, 0.42], [0.26, 0.5]]) flower(c, x + dx * s, y - top - dy * s, s * 0.09, "#c4573a");
    if (kind < 2) cup(c, x, y, s * 0.56, 1, s < 12);
  },
};

const kit = fittings(m, {
  still: {
    bulkhead(c, x, y) {
      stroke(c, [[8.4, UMBER], [7.4, CREAM]], () => {
        c.moveTo(x - 7, y);
        c.lineTo(x - 7, y - 38);
        c.arc(x, y - 38, 7, Math.PI, 0);
        c.lineTo(x + 7, y);
      }, "butt");
      for (let i = 0; i < 8; i++) for (const s of [-1, 1]) if (i % 2) box(c, x + s * 7 - 3, y - 4 - i * 4.6, 6, 4.2, 0.6, BLUE);
      dot(c, x, y - 46, 3, BRASS);
    },
    sofa(c, x, y) {
      // A roll-top bath with cushions in it.
      c.beginPath();
      c.moveTo(x - 21, y - 16);
      c.bezierCurveTo(x - 20, y - 1, x - 15, y - 2, x, y - 2);
      c.bezierCurveTo(x + 15, y - 2, x + 20, y - 1, x + 21, y - 16);
      c.closePath();
      for (const dx of [-7, 7]) box(c, x + dx - 7.4, y - 19, 14.8, 9, 3, dx < 0 ? BLUE_SOFT : "#c4573a");
      c.fillStyle = vertical(c, y - 16, y, LIGHT, "#cdbc9a");
      c.fill();
      box(c, x - 22.4, y - 17, 44.8, 2.6, 1.3, LIGHT);
      for (const dx of [-11, 0, 11]) flower(c, x + dx, y - 8.4, 2.6);
      for (const dx of [-13, 12]) box(c, x + dx - 1.6, y - 2.6, 3.4, 2.6, 1, BRASS);
    },
    dumpster(c, x, y) {
      // A tureen for scraps.
      turned(c, x, y, [[13, 0], [12, 2], [19, 8], [21, 20]], glaze(c, x, 21));
      for (const dx of [-12, 0, 12]) sprig(c, x + dx * 0.8, y - 4, 11, dx, -1.57 + dx * 0.02);
      box(c, x - 22.4, y - 22.4, 44.8, 3, 1.4, BLUE);
      c.beginPath();
      c.ellipse(x, y - 22.4, 21, 4.6, 0, Math.PI, 0);
      c.fillStyle = LIGHT;
      c.fill();
      dot(c, x, y - 27.6, 2, BRASS);
    },
  },
  prop: {
    crate(c, x, y, w, h) {
      m.casing(c, x + 0.5, y + 0.5, w - 1, h - 1, 0.8);
      flower(c, x + w / 2, y + h / 2, w * 0.27);
      for (const [px, py] of [[1.7, 1.7], [w - 1.7, 1.7], [1.7, h - 1.7], [w - 1.7, h - 1.7]]) dot(c, x + px, y + py, 0.8, BRASS);
    },
  },
  vending(c) {
    m.casing(c, -12, -33, 24, 33, 5);
    turned(c, 0, -33, [[12, 0], [8, 3], [2, 5]], glaze(c, 0, 12));
    dot(c, 0, -39, 1.8, BRASS);
    box(c, -9.2, -29, 13.6, 20, 1.6, BRASS_DARK);
    box(c, -8.4, -28.2, 12, 18.4, 1, "#4a3c28");
    for (let i = 0; i < 6; i++) cup(c, -5.4 + (i % 2) * 6, -21.6 + Math.floor(i / 2) * 5.6, 5, i, true);
    gear(c, 8, -23, 2.6, BRASS, BRASS_DARK, 0, 7);
    for (const dy of [-17, -13.6]) dot(c, 8, dy, 1, "#c4573a");
    box(c, -8, -6.4, 16, 3, 1, m.ink);
  },
  tram(c, x, y, w, h, roll, t) {
    // The teapot express.
    const base = y + h;
    stroke(c, [[4.6, UMBER], [3.4, CREAM]], () => c.arc(x + 2, base - 18, 8, Math.PI * 0.5, Math.PI * 1.5));
    c.beginPath();
    c.moveTo(x + w - 14, base - 9);
    c.bezierCurveTo(x + w - 4, base - 10, x + w - 6, y + 9, x + w + 5, y + 5);
    c.lineTo(x + w - 1, y + 2);
    c.bezierCurveTo(x + w - 12, y + 4, x + w - 12, y + 8, x + w - 20, y + 9);
    c.closePath();
    c.fillStyle = CREAM;
    c.fill();
    m.casing(c, x, y + 1, w - 11, h - 6, 11);
    for (let i = 0; i < 4; i++) {
      const wx = x + 8 + i * 23;
      box(c, wx, y + 7, 17, 13, 5, BLUE);
      box(c, wx + 1.2, y + 8.2, 14.6, 10.6, 4, vertical(c, y + 8, y + 19, "#fff4c4", "#f2cf86"));
      flower(c, wx + 20, y + 13.6, 2.4);
    }
    checks(c, x + 6, base - 12, w - 24, 4, 8);
    turned(c, x + 44, y + 1.4, [[14, 0], [9, 3.4], [2, 4.6]], glaze(c, x + 44, 14));
    dot(c, x + 44, y - 4.6, 2, BRASS);
    for (const f of [0.14, 0.32, 0.62, 0.8]) gear(c, x + w * f, base - 4.6, 4.8, BRASS, BRASS_DARK, roll, 9);
    for (let i = 0; i < 3; i++) {
      const age = (t / 50 + i / 3) % 1;
      dot(c, x + w + 5 - age * 6, y + 2 - age * 16, 1.4 + age * 4, `rgba(255,255,255,${0.55 * (1 - age)})`);
    }
    glow(c, x + w - 6, base - 11, 28, "255,230,150", 0.45);
  },
});

const ledge = (c: Brush, x: number, y: number, w: number) => {
  // Scalloped underside on brass brackets.
  const n = Math.max(1, Math.round(w / 18));
  for (let i = 0; i < n; i++) {
    const px = x + (i / n) * w,
      pw = w / n;
    c.beginPath();
    c.moveTo(px, y + 7);
    c.quadraticCurveTo(px + pw / 2, y + 15, px + pw, y + 7);
    c.closePath();
    c.fillStyle = vertical(c, y + 7, y + 13, CREAM, SHADE);
    c.fill();
    dab(c, px + pw / 2, y + 7.4, 3.4, 2.5);
    dab(c, px + pw / 2, y + 7.4, 3.4, 0.64);
  }
  box(c, x - 1.2, y - 0.2, w + 2.4, 8, 1, UMBER);
  checks(c, x - 0.6, y + 0.4, w + 1.2, 6.8, 9);
  line(c, "#ffffff", 1.1, [x + 0.4, y + 0.7, x + w - 0.4, y + 0.7]);
  for (const px of [x - 1.6, x + w - 1.4]) box(c, px, y - 0.4, 3, 8.6, 0.8, BRASS);
};

// ---------------------------------------------------------------- Inhabitants

function eyes(c: Brush, x: number, y: number, gap: number, r: number, mood: Mood, lid = 0.5) {
  for (const s of [0, 1]) {
    const px = x + s * gap;
    dot(c, px, y, r, LIGHT);
    dot(c, px + r * 0.35, y + r * 0.2, r * 0.42, "#1d2130");
    c.beginPath();
    c.arc(px, y, r * 1.08, Math.PI, 0);
    c.lineTo(px + r * 1.08, y - r + r * 2 * (mood.t % 230 > 223 ? 0.95 : lid));
    c.lineTo(px - r * 1.08, y - r + r * 2 * (mood.t % 230 > 223 ? 0.95 : lid));
    c.closePath();
    c.fillStyle = CREAM;
    c.fill();
    line(c, UMBER, 0.6, [px - r, y - r + r * 2 * lid, px + r, y - r + r * 2 * lid]);
  }
}
const shank = (c: Brush, x: number, y0: number, y1: number, lean = 0) => {
  const mid = (y0 + y1) / 2;
  line(c, CREAM, 2.4, [x, y0, x + lean, mid]);
  line(c, CREAM, 2, [x + lean, mid, x, y1]);
  line(c, BLUE, 0.7, [x + 0.2, y0 + 2, x + lean, mid - 2]);
  for (const [px, py] of [[x, y0], [x + lean, mid]]) box(c, px - 1.8, py - 1.1, 3.6, 2.2, 0.8, BRASS);
  box(c, x - 2.4, y1 - 2, 5.4, 2, 0.8, BRASS_DARK);
};
const folk: Record<string, (c: Brush, k: Mood, breath: number, wave: number) => void> = {
  // Pell is a teapot who has been standing up since before you were kneaded.
  pell(c, k, breath, wave) {
    for (const x of [-3.4, 3]) shank(c, x, -15, 0, x < 0 ? -1.2 : 1.2);
    c.translate(0, breath);
    stroke(c, [[2.6, UMBER], [1.8, CREAM]], () => c.arc(-8.4, -22, 4.4, Math.PI * 0.4, Math.PI * 1.7));
    c.beginPath();
    c.moveTo(5, -19);
    c.bezierCurveTo(12, -18, 9, -26 - wave * 2, 16, -28 - wave * 3);
    c.lineTo(17, -26 - wave * 3);
    c.bezierCurveTo(13, -23, 13, -15, 5, -14.6);
    c.closePath();
    c.fillStyle = CREAM;
    c.fill();
    turned(c, 0, -13, [[5, 0], [9, 5], [8.6, 11], [5, 15.4]], glaze(c, 0, 9));
    flower(c, -3.4, -19, 2.6);
    dab(c, -1, -18, 4, 0.4);
    dab(c, -5.8, -18, 3.4, 2.6);
    c.save();
    c.translate(0, -28.4 - wave * 2.4);
    c.rotate(wave * 0.1);
    turned(c, 0, 0, [[5.8, 0], [5, 1.6], [1.6, 3.8]], glaze(c, 0, 6));
    line(c, BLUE, 0.8, [-5.2, -0.6, 5.2, -0.6]);
    dot(c, 0, -5, 1.6, BRASS);
    c.restore();
    eyes(c, 1.2, -23.4, 4.6, 1.9, k, 0.55);
    for (let i = 0; i < 3; i++) {
      const age = (k.t / 70 + i / 3) % 1;
      dot(c, 17 + age * 2, -29 - age * 12, 1 + age * 2.6, `rgba(255,255,255,${0.6 * (1 - age)})`);
    }
  },
  // Rook is a wind-up bird, and scores everything.
  rook(c, k, breath, wave) {
    for (const x of [-2, 2.2]) line(c, BRASS_DARK, 1.2, [x, -6, x + 0.6, -1, x + 3, -0.4]);
    c.save();
    c.translate(-6.6, -12);
    c.rotate(k.t / 30);
    c.scale(0.4 + Math.abs(Math.cos(k.t / 30)) * 0.6, 1);
    for (const d of [-1, 1]) stroke(c, [[1.3, BRASS]], () => c.arc(0, d * 2.6, 2, 0, TAU));
    c.restore();
    line(c, BRASS_DARK, 1.4, [-7, -12, -3, -12]);
    turned(c, 0, -5, [[5.6, 0], [6.2, 4], [3.4, 11 + breath]], glaze(c, 0, 6));
    sprig(c, 0.6, -6, 8, 3);
    c.save();
    c.translate(-1, -11);
    c.rotate(-wave * 1.1);
    leaf(c, 0, 0, 8, 2.2, BLUE_SOFT, 0.34);
    c.restore();
    box(c, -3.6, -17.6 + breath, 7.2, 2, 0.9, BRASS);
    c.save();
    c.translate(0.4, -21.4 + breath * 1.3);
    dot(c, 0, 0, 5, glaze(c, 0, 5));
    const gape = k.talk > 0 && Math.sin(k.t / 2.4) > -0.2 ? 1.5 : 0.2;
    poly(c, BRASS, [3.6, -1.8, 11, 0.2 - gape, 4, 0.2]);
    poly(c, BRASS_DARK, [4, 0.4, 9.6, 0.8 + gape, 3.4, 2]);
    dot(c, 1.8, -1.4, 1.7, LIGHT);
    dot(c, 2.2, -1.2, 0.9, "#1d2130");
    for (const a of [-2, -1.57, -1.1]) dab(c, -0.6, -4.4, 3.6, a);
    c.restore();
    box(c, 6, -13, 6.4, 8, 0.8, BRASS_DARK);
    box(c, 6.7, -12.3, 5, 6.6, 0.4, LIGHT);
    for (const dy of [-10.6, -9, -7.4]) line(c, BLUE, 0.5, [7.6, dy, 10.6, dy]);
  },
  // Bas is a stout ginger jar with brass arms and a moustache.
  bas(c, k, breath, wave) {
    for (const x of [-4, 4]) shank(c, x, -8, 0);
    const elbow = -14 + breath;
    line(c, BRASS_DARK, 2.4, [-8, -20, -12, elbow, -10, -8]);
    dot(c, -10, -7.4, 2.6, BRASS);
    turned(c, 0, -6, [[6, 0], [10.4, 8], [9.4, 17], [6.4, 20 + breath]], glaze(c, 0, 10.4));
    checks(c, -9.8, -13, 19.6, 3.6, 5);
    for (const dx of [-5, 5]) flower(c, dx, -9.6, 1.8);
    eyes(c, 0.6, -20.4 + breath, 5, 1.8, k, 0.35);
    c.beginPath();
    c.moveTo(3, -17.4 + breath);
    c.quadraticCurveTo(-0.6, -15.4 + breath, -2.6, -17.8 + breath);
    c.quadraticCurveTo(0, -13 + breath, 3, -15.6 + breath);
    c.quadraticCurveTo(6.4, -13 + breath, 9, -18 + breath);
    c.quadraticCurveTo(6.6, -15.4 + breath, 3, -17.4 + breath);
    c.fillStyle = BLUE;
    c.fill();
    turned(c, 0, -26 + breath, [[8, 0], [7.4, 3], [2, 6]], across(c, 0, 8, BRASS_DARK, BRASS_LIGHT, BRASS, BRASS_DARK));
    line(c, BRASS_DARK, 2.4, [8, -20, 12.4, -15 - wave * 5, 11.6 + wave * 2, -8 - wave * 12]);
    gear(c, 11.6 + wave * 2, -7.4 - wave * 12, 3.2, BRASS, BRASS_DARK, 0, 7);
  },
  // Juniper is a bud vase, permanently in bloom.
  juniper(c, k, breath, wave) {
    for (const x of [-2, 2.2]) shank(c, x, -8, 0);
    turned(c, 0, -6, [[4.6, 0], [7, 6], [3, 14], [4.4, 17 + breath]], across(c, 0, 7, JADE_DARK, JADE_LIGHT, JADE, JADE_DARK));
    sprig(c, -0.4, -8, 8, 5, -1.57, "#ffffff");
    eyes(c, -0.2, -16.6 + breath, 3.8, 1.5, k, 0.3);
    for (const [a, len, col] of [[-2.7, 9, JADE_DARK], [-2.2, 12, JADE], [-1.57, 13, JADE_DARK], [-0.95, 12, JADE], [-0.5, 9, JADE_DARK]] as const) {
      const sway = a + Math.sin(k.t / 40 + a) * 0.05 + wave * 0.06,
        hx = Math.cos(sway) * len,
        hy = -23 + breath + Math.sin(sway) * len * 0.8;
      line(c, JADE_DARK, 1, [0, -22 + breath, hx, hy]);
      leaf(c, hx * 0.4, -23 + (hy + 23) * 0.4, 5, sway, col, 0.4);
      flower(c, hx, hy, 3.6, a < -1.6 ? "#c4573a" : a > -1 ? "#e8b84a" : BLUE);
    }
    line(c, BRASS_DARK, 1.6, [5, -15, 9, -12 - wave * 3, 10, -9]);
    box(c, 7.6, -9, 7, 6, 1.2, BRASS);
    line(c, BRASS, 1.5, [14, -5, 18, -9.6]);
  },
};

// ---------------------------------------------------------------- The skin

export const porcelain: Skin = {
  id: "porcelain",
  name: "Clay & Porcelain",
  swatch: ["#c4573a", "#f1e9d6", "#2a3fae"],
  tones: {
    ink: "#33291c",
    accent: "#e0562f",
    aura: "255,244,214",
    auraStrength: 0.2,
    ring: "#fff6e0",
    spark: ["#ffe27a", "#ffffff"],
    embers: ["#e58a68", "#2a3fae", "#efcf80"],
    dust: "#d8a288",
    drop: "#8fd4c4",
    cloth: m.cloth,
    cord: m.cord,
    bird: { body: CREAM, dark: BLUE_SOFT, head: LIGHT, beak: BRASS, wing: BLUE },
    leaf: [JADE, JADE_DARK],
    bowl: [LIGHT, BLUE_SOFT],
    metal: BRASS,
  },
  backdrop: stage({
    sky(c, w, h, camX, camY, t) {
      c.fillStyle = vertical(c, 0, h, "#9dbf4e", "#c0d06a", "#ead9a0", "#efc79a");
      c.fillRect(0, 0, w, h);
      sun(c, w * 0.62 - camX * 0.045, h * 0.4 - camY * 0.05 + 6, Math.min(44, h * 0.17), t);
      for (let i = 0; i < 9; i++) cloud(c, ((((hash(i, 3) * (w + 200) - camX * (0.03 + hash(i, 5) * 0.03) + t * 0.02) % (w + 200)) + w + 200) % (w + 200)) - 100, h * mix(0.1, 0.62, hash(i, 4)) - camY * 0.05 + 10, 13 + hash(i, 6) * 13);
    },
    layers: [
      {
        depth: 0.08,
        detail: 0.6,
        paint(c, x0, _y0, x1) {
          const g = horizon(0.08);
          for (let i = 0; i < 26; i++) {
            const x = i * 38 + hash(i, 1) * 16,
              h = 34 + hash(i, 2) * 66;
            if (overlaps(x, 40, x0, x1)) dome(c, x, g + 10, 15 + hash(i, 3) * 14, h, "#a9cdb4", "#dfe0bd", "#a9b6c6");
          }
          aqueduct(c, x0, x1, g + 14, 34, 48, "#dcdcbc", "#a9b4cc");
          c.fillStyle = vertical(c, g + 10, g + 60, "#8fcab8", "#6fb4a8");
          c.fillRect(x0, g + 12, x1 - x0, 500);
        },
        after(c, w, h) {
          c.fillStyle = vertical(c, h * 0.3, h, "rgba(240,216,160,0)", "rgba(240,216,160,.4)");
          c.fillRect(0, h * 0.3, w, h * 0.7);
        },
      },
      {
        depth: 0.17,
        detail: 0.7,
        paint(c, x0, y0, x1, y1) {
          const g = horizon(0.17);
          for (let i = 0; i < 10; i++) {
            const x = 30 + i * 104 + hash(i, 11) * 34;
            if (!overlaps(x, 90, x0, x1)) continue;
            if (i % 3 === 0) column(c, x, g + 30, 210, 15, "#b9dcc8", "#96c8b4", "#78ae9c");
            else if (i % 3 === 1) {
              for (let k = 0; k < 3; k++) cup(c, x + (hash(i, k) - 0.5) * 5, g - 78 - k * 17, 30 - k * 2.4, k, false);
            } else dome(c, x, g - 70, 34, 34, "#8fc4b0", "#e6e0c6", "#8494c4");
          }
          aqueduct(c, x0, x1, g + 30, 62, 108, "#e2dcc4", "#8192cc");
          finish(c, "glaze", x0, y0, x1, y1, 0.3, 0.3);
          c.fillStyle = vertical(c, g + 26, g + 80, "#6db8aa", "#4c9a92");
          c.fillRect(x0, g + 28, x1 - x0, 500);
        },
        after(c, w, h) {
          c.fillStyle = vertical(c, h * 0.35, h, "rgba(226,222,170,0)", "rgba(210,224,184,.42)");
          c.fillRect(0, h * 0.35, w, h * 0.65);
        },
      },
      {
        depth: 0.34,
        paint(c, x0, y0, x1, y1) {
          const g = horizon(0.34);
          for (let i = 0; i < 10; i++) {
            const x = 60 + i * 148 + hash(i, 21) * 50;
            if (!overlaps(x, 110, x0, x1)) continue;
            if (i % 2) column(c, x, g + 60, 300, 20);
            else {
              // An eye on a plinth, which sees everything and does nothing.
              turned(c, x, g + 50, [[26, 0], [24, 30], [12, 60], [15, 74], [30, 84], [8, 96], [12, 112], [6, 126]], glaze(c, x, 30));
              dot(c, x, g - 30, 15, LIGHT, 7.6);
              dot(c, x, g - 30, 6.6, BLUE);
              dot(c, x, g - 30, 2.6, "#141a40");
              stroke(c, [[1.6, BLUE]], () => c.ellipse(x, g - 30, 17, 9.4, 0, 0, TAU));
              sprig(c, x, g + 40, 34, i);
            }
          }
          for (let i = Math.floor(x0 / 86) - 1; i <= x1 / 86 + 1; i++) {
            const x = i * 86;
            c.fillStyle = CREAM;
            c.fillRect(x, g + 22, 86.5, 400);
            archway(c, x + 43, g + 90, 44, 52, vertical(c, g + 30, g + 90, "#79bcae", "#3f8a86"), 5, BLUE_SOFT);
            sprig(c, x + 4, g + 74, 36, i, -1.57, BLUE_SOFT);
          }
          checks(c, x0, g + 18, x1 - x0, 7, 12, BLUE_SOFT);
          finish(c, "glaze", x0, y0, x1, y1, 0.4, 0.3);
          c.fillStyle = "rgba(196,206,160,.34)";
          c.fillRect(x0, g + 18, x1 - x0, 400);
        },
      },
    ],
    room,
    shack,
    decor: kit.still,
    sights: [
      [2.8, 30, sight.vase(96)], [6.4, 30, sight.pots(26)], [11, 27, sight.cups(20, 3)], [13.2, 30, sight.topiary(40)], [18.6, 24, sight.topiary(26)], [20.6, 24, sight.key(16)], [21.4, 30, sight.pots(18)],
      [24.4, 18, sight.pots(20)], [33, 18, sight.arbour(44, 66)], [38, 18, sight.pots(16)], [42.6, 18, sight.vase(40)],
      [50.8, 30, sight.key(26)], [58.8, 30, sight.topiary(34)], [62.2, 30, sight.cups(16, 2)], [65, 22, sight.vase(34)], [68.4, 22, sight.arbour(52, 74)], [71.8, 22, sight.pots(20)],
      [75, 30, sight.vase(46)], [78, 30, sight.key(24)], [87, 30, sight.pots(18)], [88.8, 19, sight.topiary(26)], [94, 30, sight.cups(18, 2)], [97.4, 16, sight.topiary(26)], [102.8, 30, sight.pots(22)], [106.6, 30, sight.vase(44)], [109.8, 30, sight.column(94, 10)], [102.4, 9, sight.pots(18)],
    ],
    ground: {
      mass(c, x0, y0, x1, y1) {
        c.fillStyle = CREAM;
        c.fillRect(x0, y0, x1 - x0, y1 - y0);
        // Sprigs climbing the walls.
        for (let i = Math.floor(x0 / 26) - 1; i <= x1 / 26 + 1; i++)
          for (let j = Math.floor(y0 / 34) - 1; j * 34 < Math.min(y1 + 34, 29.4 * T); j++) sprig(c, i * 26 + 21 + (j % 2) * 13, j * 34 + 20, 24, i * 7 + j);
        // Under the street, an arcade full of machinery.
        if (y1 > 30 * T)
          for (let i = Math.floor(x0 / 72) - 1; i <= x1 / 72 + 1; i++) {
            const x = i * 72 + 36,
              base = 34 * T;
            sprig(c, x - 36, base - 12, 36, i);
            archway(c, x, base, 40, 46, vertical(c, base - 46, base, "#6b5a40", "#3a2f22"), 5);
            if (hash(i, 4) > 0.45) {
              c.save();
              arch(c, x, base, 40, 46);
              c.clip();
              gear(c, x - 8, base - 22, 15, BRASS, BRASS_DARK, i, 12);
              gear(c, x + 14, base - 32, 9, "#a27a34", BRASS_DARK, i, 9);
              c.restore();
            }
          }
        texture(c, "glaze", x0, y0, x1, y1, 0.75, 0.3);
      },
      edge(c, e) {
        const x = e.x * T,
          y = e.y * T,
          w = e.w * T,
          h = e.inside ? 4 : 7;
        checks(c, x - (e.left ? 1.4 : 0), y, w + (e.left ? 1.4 : 0) + (e.right ? 1.4 : 0), h, 10);
        c.fillStyle = "rgba(70,50,20,.34)";
        c.fillRect(x, y + h, w, 1.6);
        line(c, "#ffffff", 1.4, [x, y + 0.7, x + w, y + 0.7]);
      },
      side(c, x, y, facing) {
        c.fillStyle = facing < 0 ? "rgba(255,255,255,.75)" : "rgba(80,58,28,.45)";
        c.fillRect(facing < 0 ? x : x - 2.2, y, 2.2, T);
        c.fillStyle = "rgba(80,58,28,.8)";
        c.fillRect(x - 0.3, y, 0.6, T);
      },
      under(c, x, y) {
        c.fillStyle = "rgba(70,50,20,.4)";
        c.fillRect(x, y - 3.4, T, 3.4);
      },
      ledge: (c, s) => ledge(c, s.x * T, s.y * T, s.w * T),
      shelf(c, s) {
        for (const px of [s.x * T + 8, (s.x + s.w) * T - 8]) stroke(c, [[1.4, BRASS]], () => c.arc(px, s.y * T + 4, 5, 0, Math.PI * 0.8));
        box(c, s.x * T - 1, s.y * T, s.w * T + 2, 4, 1.2, UMBER);
        checks(c, s.x * T - 0.4, s.y * T + 0.4, s.w * T + 0.8, 3.2, 6);
      },
      ladder(c, x, y0, y1) {
        const cx = x * T + 8,
          top = y0 * T - 1,
          end = y1 * T;
        for (let y = top + 4; y < end - 1; y += 8) kit.rod(c, 1.7, [cx - 5, y, cx + 5, y]);
        for (const s of [-1, 1]) {
          kit.rod(c, 2.3, [cx + s * 5.6, top, cx + s * 5.6, end]);
          dot(c, cx + s * 5.6, top - 0.6, 2, LIGHT);
          dot(c, cx + s * 5.6, top - 0.6, 1, BLUE);
        }
      },
      metal(c, b) {
        // Brass, riveted and bright: the only thing here a magnet can love.
        const [x, y, w, h] = [b.x * T, b.y * T, b.w * T, b.h * T];
        box(c, x, y, w, h, 1.6, BRASS_DARK);
        box(c, x + 0.7, y + 0.7, w - 1.4, h - 1.4, 1.2, across(c, x + w / 2, w / 2, BRASS_LIGHT, BRASS, "#946a28"));
        if (b.w === 1)
          for (let j = 0; j < b.h; j++) {
            box(c, x + 3, y + j * T + 2.4, 10, 11.2, 1, "rgba(80,54,16,.3)");
            for (const [dx, dy] of [[4.4, 4], [11.6, 4], [4.4, 12], [11.6, 12]]) dot(c, x + dx, y + j * T + dy, 0.8, BRASS_LIGHT);
          }
        else {
          c.save();
          c.beginPath();
          c.roundRect(x + 4, y + 4, w - 8, h - 8, 2);
          c.clip();
          c.fillStyle = "#4b381d";
          c.fillRect(x, y, w, h);
          for (let i = 0; i < Math.round((w * h) / 420); i++) gear(c, x + 6 + hash(b.x, i) * (w - 12), y + 6 + hash(b.y, i + 7) * (h - 12), mix(5, 12, hash(i, b.x)), ["#a87c34", "#8f6828", "#c79a4a"][i % 3], "#4b381d", i, 8 + (i % 4));
          c.restore();
          for (const f of b.w > 4 ? [0.25, 0.5, 0.75] : [0.5]) post(c, x + w * f, y + 1, y + h - 1, 4, m);
          for (let px = x + 3; px < x + w; px += 10) dot(c, px, y + 2.2, 0.8, BRASS_LIGHT);
        }
        line(c, "#fff0c0", 1.1, [x + 2, y + 0.9, x + w - 2, y + 0.9]);
      },
      tank(c, b) {
        const [x, y, w, h] = [b.x * T, b.y * T, b.w * T, b.h * T];
        m.casing(c, x + 0.6, y + 0.6, w - 1.2, h - 1.2, 6);
        for (const dy of [7, h - 9]) box(c, x, y + dy, w, 3.4, 0.8, BRASS);
        archway(c, x + w / 2, y + h - 11, 22, 24, vertical(c, y + 12, y + h - 10, "#dff4ea", "#5fb4aa", "#2f7f80"), 3);
        for (let i = 0; i < 6; i++) dot(c, x + w / 2 - 8 + hash(i, 1) * 16, y + h - 14 - hash(i, 2) * 12, 0.7 + hash(i, 3) * 0.6, "rgba(255,255,255,.7)");
        dot(c, x + w - 9, y + 13, 3, BRASS_DARK);
        bolt(c, x + w - 9, y + 13, 2.4, BRASS_LIGHT);
      },
    },
  }),
  decor: kit.live,
  machines: kit.machines,
  prop: kit.prop,
  neighbour(c, id, x, feet, mood) {
    c.save();
    c.translate(x, feet);
    dot(c, 0, 0.4, 9, "rgba(60,40,10,.28)", 1.5);
    c.scale(mood.look, 1);
    folk[id](c, mood, Math.sin((mood.t + x) / 28) * 0.45, mood.talk * (0.5 + 0.5 * Math.sin(mood.t / 5)));
    c.restore();
  },
  body: clayBody,
  player: clayPlayer,
  part: clayPart,
  carry: clayCarry,
  paper: { x: 8.4, y: -8 },
  air(c, camX, camY, w, h, t) {
    // Blue petals and a little steam.
    for (let i = 0; i < 16; i++) {
      const x = camX + ((((hash(i, 71) * (w + 40) + t * (0.1 + hash(i, 72) * 0.16) - camX * 1.1) % (w + 40)) + w + 40) % (w + 40)) - 20,
        y = camY + ((((hash(i, 73) * (h + 30) + t * 0.16 - camY * 1.1) % (h + 30)) + h + 30) % (h + 30)) - 15;
      leaf(c, x + Math.sin(t / 40 + i) * 6, y, 3.4, t / 60 + i, i % 3 ? "rgba(255,250,240,.9)" : BLUE_SOFT, 0.7);
    }
  },
};
