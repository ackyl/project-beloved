// Industrial noir: a paper-cut city in the rain. Charcoal, amber windows, and
// one mint-green automaton nobody is looking at.
import { box, dot, glow, hash, line, mix, poly, T, TAU, vertical, type Brush, type Point } from "../vector";
import { bolt, fittings, gear, stroke, type Materials } from "./fittings";
import { arch, finish, horizon, overlaps, texture } from "./kit";
import { stage, type Sight } from "./stage";
import type { Mood, Skin } from "./skin";
import { flicker, walker, type Shell, type Tone } from "./walker";

const BLACK = "#16161a",
  COAL = "#212126",
  IRON = "#303036",
  SLATE = "#45444b",
  STONE = "#5f5d63",
  PALE = "#8d8a88",
  LIP = "#b0aca4",
  AMBER = "#efcd7c",
  GOLD = "#c4a04c",
  GOLD_DARK = "#80672c",
  OLIVE = "#8f8636",
  CREAM = "#f3e8cc",
  MINT = "#93dabb";

// ---------------------------------------------------------------- Deco

/** The city's crest: a fan of gold bars. */
function fan(c: Brush, x: number, y: number, s: number, color = GOLD, back?: string) {
  if (back) {
    c.beginPath();
    c.moveTo(x - s * 0.42, y);
    for (const [dx, h] of [[-0.62, 0.62], [-0.38, 0.9], [-0.14, 1.12], [0.14, 1.12], [0.38, 0.9], [0.62, 0.62]]) c.lineTo(x + dx * s, y - h * s);
    c.lineTo(x + s * 0.42, y);
    c.closePath();
    c.fillStyle = back;
    c.fill();
  }
  for (const [i, h] of [[-2, 0.56], [-1, 0.82], [0, 1.02], [1, 0.82], [2, 0.56]]) {
    const top = i * s * 0.23,
      foot = i * s * 0.12;
    poly(c, color, [x + foot - s * 0.045, y - s * 0.06, x + top - s * 0.085, y - h * s, x + top + s * 0.085, y - h * s, x + foot + s * 0.045, y - s * 0.06]);
  }
}
/** Three concentric lines turning a corner. */
function speedLines(c: Brush, x: number, y: number, w: number, h: number, color: string, flip = 1) {
  for (let i = 0; i < 3; i++) {
    const o = i * 4;
    c.beginPath();
    c.moveTo(x + flip * o, y);
    c.lineTo(x + flip * o, y - h + 14 + o * 0.4);
    c.quadraticCurveTo(x + flip * o, y - h + o, x + flip * (14 + o * 0.6), y - h + o);
    c.lineTo(x + flip * w, y - h + o);
    c.strokeStyle = color;
    c.lineWidth = 1.9;
    c.lineCap = "butt";
    c.lineJoin = "miter";
    c.stroke();
  }
}
function lit(c: Brush, x: number, y: number, w: number, h: number, bright = 1) {
  c.fillStyle = vertical(c, y, y + h, `rgba(246,218,146,${bright})`, `rgba(222,180,96,${bright})`);
  c.fillRect(x, y, w, h);
}
function waterTower(c: Brush, x: number, y: number, s: number, fill: string, hoop: string) {
  for (const d of [-0.34, 0.34, 0]) line(c, fill, s * 0.055, [x + d * s, y, x + d * s * 0.84, y - s * 0.5]);
  line(c, fill, s * 0.04, [x - s * 0.33, y - s * 0.08, x + s * 0.28, y - s * 0.46]);
  line(c, fill, s * 0.04, [x + s * 0.33, y - s * 0.08, x - s * 0.28, y - s * 0.46]);
  poly(c, fill, [x - s * 0.4, y - s * 0.5, x + s * 0.4, y - s * 0.5, x + s * 0.36, y - s * 1.06, x - s * 0.36, y - s * 1.06]);
  poly(c, fill, [x - s * 0.44, y - s * 1.05, x + s * 0.44, y - s * 1.05, x + s * 0.05, y - s * 1.34, x - s * 0.05, y - s * 1.34]);
  for (const f of [0.6, 0.76, 0.92]) line(c, hoop, s * 0.02, [x - s * 0.38, y - s * f, x + s * 0.38, y - s * f]);
}
function block(c: Brush, x: number, y: number, w: number, h: number, seed: number, fill: string, light: number, edge: string) {
  c.fillStyle = fill;
  c.fillRect(x, y - h, w, h + 60);
  const step = hash(seed, 1);
  if (step > 0.5) c.fillRect(x + w * 0.18, y - h - 9, w * 0.5, 10);
  if (step > 0.78) c.fillRect(x + w * 0.3, y - h - 20, w * 0.24, 12);
  c.fillStyle = edge;
  c.fillRect(x, y - h, w, 1.2);
  const cols = Math.floor(w / 9),
    rows = Math.floor(h / 13);
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) {
      const n = hash(seed + i * 3, j);
      if (n > 0.9) lit(c, x + 4 + i * 9, y - h + 8 + j * 13, 4.4, 6.4, light);
      else if (n > 0.5) {
        c.fillStyle = "rgba(0,0,0,.13)";
        c.fillRect(x + 4 + i * 9, y - h + 8 + j * 13, 4.4, 6.4);
      }
    }
}
/** The tower with light running up its ribs. */
function palace(c: Brush, x: number, y: number, h: number, w: number, fill: string, light: number) {
  for (const [k, f] of [[1, 0.6], [0.74, 0.8], [0.5, 0.94], [0.26, 1.06]]) box(c, x - (w * k) / 2, y - h * f, w * k, h * f + 60, w * 0.06, fill);
  for (const [i, h0] of [[-3, 0.54], [-2, 0.7], [-1, 0.86], [0, 0.98], [1, 0.86], [2, 0.7], [3, 0.54]]) {
    c.fillStyle = `rgba(240,206,128,${light})`;
    c.fillRect(x + i * w * 0.115 - w * 0.02, y - h * h0, w * 0.04, h * 0.42);
  }
}
/** Silhouetted commuter, seen through glass. */
function commuter(c: Brush, x: number, y: number, s: number, hat: number, fill = BLACK) {
  poly(c, fill, [x - 3.6 * s, y, x - 2.6 * s, y - 4.6 * s, x + 2.6 * s, y - 4.6 * s, x + 3.6 * s, y]);
  dot(c, x, y - 6.8 * s, 1.9 * s, fill, 2.2 * s);
  if (hat > 0.3) {
    box(c, x - 3 * s, y - 8.4 * s, 6 * s, 0.9 * s, 0.3, fill);
    box(c, x - 1.9 * s, y - 10.4 * s, 3.8 * s, 2.4 * s, 0.6 * s, fill);
  }
}
function pendant(c: Brush, x: number, y: number, drop: number, floor: number) {
  line(c, BLACK, 0.8, [x, y, x, y + drop]);
  const cone = c.createLinearGradient(0, y + drop, 0, floor);
  cone.addColorStop(0, "rgba(246,214,138,.3)");
  cone.addColorStop(1, "rgba(246,214,138,.02)");
  poly(c, cone, [x - 7, y + drop + 4, x + 7, y + drop + 4, x + 30, floor, x - 30, floor]);
  c.beginPath();
  c.moveTo(x - 10, y + drop + 4.6);
  c.quadraticCurveTo(x - 6, y + drop - 1, x, y + drop - 2);
  c.quadraticCurveTo(x + 6, y + drop - 1, x + 10, y + drop + 4.6);
  c.closePath();
  c.fillStyle = BLACK;
  c.fill();
  dot(c, x, y + drop + 4.6, 7.4, "#ffe6a4", 1.5);
}

// ---------------------------------------------------------------- Sights

const sight = {
  tower: (s: number): Sight[2] => (c, x, y) => {
    waterTower(c, x, y, s, "#26262b", "#4c4a50");
    line(c, "#55535a", s * 0.02, [x - s * 0.35, y - s * 1.04, x - s * 0.39, y - s * 0.52]);
  },
  stack: (h: number): Sight[2] => (c, x, y) => {
    poly(c, "#28282d", [x - 7, y, x - 5, y - h, x + 5, y - h, x + 7, y]);
    box(c, x - 6.4, y - h - 2, 12.8, 5, 1, "#38373d");
    line(c, "#4a484f", 1, [x - 4.4, y - h + 6, x - 6, y - 2]);
  },
  pot: (s: number): Sight[2] => (c, x, y) => m.plant(c, x, y, s, 1),
  pipes: (h: number): Sight[2] => (c, x, y) => {
    for (const [dx, k] of [[-5, 1], [3, 0.7]])
      stroke(c, [[5.4, BLACK], [4, "#3a393f"], [1, "#5c5a60"]], () => {
        c.moveTo(x + dx, y);
        c.lineTo(x + dx, y - h * k + 7);
        c.quadraticCurveTo(x + dx, y - h * k, x + dx + 7, y - h * k);
        c.lineTo(x + dx + 13, y - h * k);
      }, "butt");
    for (const f of [0.3, 0.6]) box(c, x - 8.4, y - h * f, 7, 2.4, 0.4, "#5c5a60");
  },
  banner: (h: number): Sight[2] => (c, x, y) => {
    line(c, BLACK, 2.4, [x, y, x, y - h]);
    line(c, BLACK, 1.8, [x - 1, y - h, x + 15, y - h]);
    poly(c, "#3c3b41", [x + 2, y - h + 1, x + 14, y - h + 1, x + 14, y - h * 0.42, x + 8, y - h * 0.34, x + 2, y - h * 0.42]);
    fan(c, x + 8, y - h * 0.62, 7.6);
    dot(c, x + 8, y - h * 0.52, 1.7, GOLD);
  },
  kiosk: (): Sight[2] => (c, x, y) => {
    box(c, x - 13, y - 17, 26, 17, 0.6, "#29292e");
    lit(c, x - 11, y - 33, 22, 16);
    commuter(c, x, y - 17, 1.1, 1);
    for (const d of [-11.6, 0, 11.6]) line(c, BLACK, 1.4, [x + d, y - 34, x + d, y - 16]);
    box(c, x - 15, y - 38, 30, 5, 1, BLACK);
    box(c, x - 11, y - 41, 22, 3.6, 1, BLACK);
    line(c, "#5c5a60", 0.8, [x - 13.6, y - 37.4, x + 13.6, y - 37.4]);
    for (const d of [-8, 0, 8]) box(c, x + d - 2.6, y - 13, 5.2, 10, 0.4, "#38373d");
  },
  roof: (w: number, h: number): Sight[2] => (c, x, y) => {
    // A station canopy with the crest on top.
    for (const d of [-0.4, 0.4]) {
      box(c, x + d * w - 2, y - h, 4, h, 0.4, BLACK);
      for (const s of [-1, 1]) stroke(c, [[2, BLACK]], () => c.arc(x + d * w + s * 13, y - h + 13, 11.6, s < 0 ? -Math.PI / 2 : Math.PI, s < 0 ? 0 : Math.PI * 1.5));
    }
    poly(c, COAL, [x - w * 0.6, y - h, x - w * 0.52, y - h - 7, x + w * 0.52, y - h - 7, x + w * 0.6, y - h]);
    line(c, "#6c6a6e", 1, [x - w * 0.52, y - h - 7, x + w * 0.52, y - h - 7]);
    fan(c, x, y - h - 4, 19, GOLD, BLACK);
    pendant(c, x, y - h, 4, y);
  },
  barrier: (w: number): Sight[2] => (c, x, y) => kit.rail(c, x - w / 2, x + w / 2, y, 13),
  gears: (r: number): Sight[2] => (c, x, y) => {
    gear(c, x, y - r * 0.86, r, "#3c3b40", "#212126", 0.2, 12);
    gear(c, x + r * 1.3, y - r * 0.55, r * 0.6, "#4a484d", "#212126", 0, 9);
  },
};

function room(c: Brush, x0: number, x1: number, top: number, floor: number, upstairs: boolean) {
  c.fillStyle = upstairs ? vertical(c, top, floor, "#2f2e33", "#3f3d42") : vertical(c, top, floor, "#242429", "#333237");
  c.fillRect(x0, top, x1 - x0, floor - top);
  const panes = upstairs ? [27.7, 31.9, 35.8, 39.4, 43.3] : [28.2, 32.4, 36.7, 39.6];
  panes.forEach((px, i) => {
    const x = px * T,
      w = i % 2 ? 28 : 33,
      h = upstairs ? 52 : 46,
      y = floor - (upstairs ? 14 : 18),
      on = hash(i, upstairs ? 5 : 8) > 0.4;
    arch(c, x, y + 2, w + 7, h + 5);
    c.fillStyle = BLACK;
    c.fill();
    arch(c, x, y, w, h);
    c.fillStyle = on ? vertical(c, y - h, y, "#f0cf82", "#d2a452") : vertical(c, y - h, y, "#4a4950", "#5a585e");
    c.fill();
    c.save();
    c.clip();
    if (on) {
      if (i % 2) commuter(c, x + 4, y, 1.7, 1, "rgba(26,24,24,.82)");
      else for (const [a, l] of [[-2.2, 13], [-1.8, 17], [-1.3, 17], [-0.9, 13]]) line(c, "rgba(26,24,24,.8)", 2.4, [x - 5, y, x - 5 + Math.cos(a) * l, y + Math.sin(a) * l]);
    } else {
      block(c, x - 18, y, 16, 26, i, "#3b3a40", 0.9, "#4a4950");
      block(c, x + 1, y, 20, 17, i + 4, "#34333a", 0.9, "#4a4950");
      for (let k = 0; k < 7; k++) line(c, "rgba(200,200,206,.2)", 0.6, [x - 14 + k * 5, y - h + hash(k, i) * h, x - 16 + k * 5, y - h + hash(k, i) * h + 9]);
    }
    c.restore();
    for (const d of [-w / 6, w / 6]) line(c, BLACK, 1.2, [x + d, y - h + 2, x + d, y]);
    for (const f of [0.36, 0.7]) line(c, BLACK, 1.2, [x - w / 2, y - h * f, x + w / 2, y - h * f]);
    if (on) glow(c, x, y - h * 0.5, w * 1.3, "240,200,120", 0.2);
  });
  // Pilasters with fan capitals.
  for (let x = x0 + T; x <= x1; x += 5.5 * T) {
    box(c, x - 5, top, 10, floor - top, 0, "#1d1d21");
    c.fillStyle = "#4c4a50";
    for (const d of [-3, 0, 3]) c.fillRect(x + d - 0.5, top + 22, 1, floor - top - 32);
    fan(c, x, top + 20, 13, GOLD_DARK);
  }
  box(c, x0, floor - 9, x1 - x0, 9, 0, "#1d1d21");
  line(c, GOLD_DARK, 0.9, [x0, floor - 9, x1, floor - 9]);
  line(c, GOLD_DARK, 0.9, [x0, top + 3, x1, top + 3]);
  for (const x of upstairs ? [29.7, 38, 42] : [27, 35, 42.7]) pendant(c, x * T, top, upstairs ? 14 : 12, floor);
  if (upstairs) {
    for (let i = 0; i < 13; i++) box(c, 30.3 * T + i * 4.1, 21 * T - 8 - hash(i, 1) * 4, 3.3, 8 + hash(i, 1) * 4, 0.2, [SLATE, "#6b5a2c", STONE, OLIVE, "#38373d"][i % 5]);
    m.plant(c, 24.3 * T, floor, 24, 1);
  } else {
    box(c, 38 * T - 17, floor - 41, 34, 19, 0.4, BLACK);
    for (let i = 0; i < 4; i++) {
      line(c, PALE, 1.3, [38 * T - 11 + i * 7.4, floor - 37, 38 * T - 11 + i * 7.4, floor - 27]);
      box(c, 38 * T - 13 + i * 7.4, floor - 38.4, 4, 2.6, 0.3, i % 2 ? GOLD : PALE);
    }
  }
}

function shack(c: Brush, x: number, y: number, base: number) {
  // The late diner on the corner.
  const wx = x + 2.1 * T,
    ww = 5.1 * T;
  box(c, wx - 3, base - 45, ww + 6, 37, 0.6, BLACK);
  lit(c, wx, base - 42, ww, 31);
  for (const [f, s] of [[0.2, 1], [0.52, 1.1], [0.8, 0.95]]) commuter(c, wx + ww * f, base - 11, s * 1.35, hash(f, 2), "#1d1a18");
  box(c, wx + ww * 0.3, base - 17, 12, 1.4, 0, "#1d1a18");
  for (const f of [0.18, 0.5, 0.82]) {
    line(c, "#1d1a18", 0.7, [wx + ww * f, base - 42, wx + ww * f, base - 37]);
    poly(c, "#1d1a18", [wx + ww * f - 4, base - 35, wx + ww * f + 4, base - 35, wx + ww * f + 1, base - 38, wx + ww * f - 1, base - 38]);
  }
  for (const f of [0.34, 0.67]) line(c, BLACK, 1.7, [wx + ww * f, base - 42, wx + ww * f, base - 11]);
  awning(c, wx - 6, base - 57, ww + 12, 14, 9);
  glow(c, wx + ww / 2, base - 22, 72, "240,200,120", 0.24);
  const dx = x + 8.6 * T;
  arch(c, dx, base, 25, 43);
  c.fillStyle = BLACK;
  c.fill();
  arch(c, dx, base, 19, 40);
  c.fillStyle = "#3a393f";
  c.fill();
  arch(c, dx, base - 21, 11, 14);
  c.fillStyle = AMBER;
  c.fill();
  line(c, BLACK, 1, [dx, base - 35, dx, base - 21]);
  dot(c, dx + 6, base - 14, 1.2, GOLD);
  fan(c, dx, base - 47, 15, GOLD, BLACK);
  // Two windows upstairs, blinds half down.
  for (const [px, py] of [[4.2, 2.6], [7.4, 2.6]]) {
    const cx = x + px * T,
      cy = y + py * T;
    box(c, cx - 12, cy - 15, 24, 28, 0.4, BLACK);
    lit(c, cx - 10, cy - 13, 20, 24);
    for (let i = 0; i < 5; i++) {
      c.fillStyle = "rgba(33,30,28,.6)";
      c.fillRect(cx - 10, cy - 12.4 + i * 2.8, 20, 1.7);
    }
    line(c, BLACK, 1.3, [cx, cy - 13, cx, cy + 11]);
    box(c, cx - 14, cy + 13, 28, 2.6, 0.3, PALE);
    glow(c, cx, cy, 30, "240,200,120", 0.2);
  }
  speedLines(c, x + 20, base - 64, 0.6 * T, 40, "#6b696e");
}
function awning(c: Brush, x: number, y: number, w: number, h: number, n: number) {
  const step = w / n;
  for (let i = 0; i < n; i++) {
    const a = x + i * step,
      inset = 3 - (6 * i) / n,
      next = 3 - (6 * (i + 1)) / n;
    c.beginPath();
    c.moveTo(a + inset, y);
    c.lineTo(a + step + next, y);
    c.lineTo(a + step, y + h - 3);
    c.arc(a + step / 2, y + h - 3, step / 2, 0, Math.PI);
    c.closePath();
    c.fillStyle = i % 2 ? OLIVE : "#a89d46";
    c.fill();
  }
  c.fillStyle = "rgba(0,0,0,.2)";
  c.fillRect(x, y + h * 0.55, w, h * 0.25);
}

// ---------------------------------------------------------------- Materials

const m: Materials = {
  ink: BLACK,
  shell: ["#6d6b70", "#3e3d43"],
  metal: ["#8d8a88", "#55535a", "#232328"],
  face: CREAM,
  mark: "#33312f",
  alarm: "#e0512f",
  live: "#a6f2cf",
  liveRgb: "150,240,200",
  idle: "#8a7138",
  lampRgb: "244,206,120",
  lamp: "#ffe6a4",
  hazard: ["#cfa540", BLACK],
  cloth: [GOLD, CREAM, OLIVE, "#a89d46", "#8d8a88", "#6fae98"],
  cord: "#8d8a88",
  water: ["#34343c", "#232329", "#151518", "#e2b85e"],
  outline: 0,
  casing(c, x, y, w, h, r) {
    // Cut paper: a flat face, a lit top edge, a shadow side.
    box(c, x, y, w, h, Math.min(2.4, r), "#4b4a50");
    c.save();
    c.beginPath();
    c.roundRect(x, y, w, h, Math.min(2.4, r));
    c.clip();
    c.fillStyle = "rgba(0,0,0,.24)";
    c.fillRect(x + w * 0.74, y, w * 0.26, h);
    c.fillStyle = PALE;
    c.fillRect(x, y, w, 1.3);
    c.fillStyle = BLACK;
    c.fillRect(x, y + h - 1.2, w, 1.2);
    if (h > 11) {
      c.fillStyle = GOLD_DARK;
      for (const d of [0, 2.2]) c.fillRect(x + 2, y + h - 4.6 - d, w - 4, 0.8);
    }
    c.restore();
  },
  plant(c, x, y, s, kind) {
    const top = kind > 1 ? 0 : s * 0.36;
    for (const [a, l] of [[-2.7, 0.42], [-2.25, 0.62], [-1.85, 0.74], [-1.4, 0.76], [-0.95, 0.62], [-0.5, 0.42]]) {
      const ex = x + Math.cos(a) * s * l,
        ey = y - top + Math.sin(a) * s * l;
      poly(c, a < -1.6 ? "#1f2422" : "#2c3431", [x, y - top, (x + ex) / 2 - s * 0.07, (y - top + ey) / 2, ex, ey, (x + ex) / 2 + s * 0.07, (y - top + ey) / 2 + s * 0.03]);
    }
    if (kind % 2) dot(c, x + s * 0.12, y - top - s * 0.72, s * 0.08, AMBER);
    if (kind > 1) return;
    poly(c, GOLD, [x - s * 0.26, y - s * 0.34, x + s * 0.26, y - s * 0.34, x + s * 0.18, y, x - s * 0.18, y]);
    poly(c, GOLD_DARK, [x + s * 0.06, y - s * 0.34, x + s * 0.26, y - s * 0.34, x + s * 0.18, y, x + s * 0.04, y]);
    box(c, x - s * 0.3, y - s * 0.4, s * 0.6, s * 0.1, 0.3, AMBER);
  },
};
const kit = fittings(m, {
  still: {
    bulkhead(c, x, y) {
      box(c, x - 10, y - 45, 20, 45, 0.6, BLACK);
      box(c, x - 7, y - 42, 14, 42, 0.4, "#39383e");
      for (const d of [-4.4, 4.4]) line(c, PALE, 1.1, [x + d, y - 38, x + d, y]);
      fan(c, x, y - 40, 11, GOLD, BLACK);
    },
    streetLamp(c, x, y) {
      stroke(c, [[3, BLACK]], () => {
        c.moveTo(x, y);
        c.lineTo(x, y - 46);
        c.arc(x + 5, y - 46, 5, Math.PI, 0);
        c.lineTo(x + 10, y - 43);
      });
      line(c, "#5c5a60", 0.7, [x - 0.8, y - 8, x - 0.8, y - 46]);
      box(c, x - 3, y - 13, 6, 13, 0.6, BLACK);
      c.beginPath();
      c.moveTo(x + 1.6, y - 35);
      c.quadraticCurveTo(x + 4, y - 43, x + 10, y - 43.6);
      c.quadraticCurveTo(x + 16, y - 43, x + 18.4, y - 35);
      c.closePath();
      c.fillStyle = BLACK;
      c.fill();
      dot(c, x + 10, y - 35, 6.8, "#ffe6a4", 1.9);
      const cone = c.createLinearGradient(0, y - 35, 0, y);
      cone.addColorStop(0, "rgba(246,214,138,.36)");
      cone.addColorStop(1, "rgba(246,214,138,.03)");
      poly(c, cone, [x + 3.6, y - 34, x + 16.4, y - 34, x + 34, y, x - 14, y]);
    },
    sofa(c, x, y) {
      // Club chair for two, brass feet.
      box(c, x - 20, y - 18, 40, 16, 5, "#5a4f2a");
      for (const d of [-17, 0.6]) box(c, x + d, y - 9.6, 16.4, 7, 2, OLIVE);
      for (const d of [-22, 14]) {
        box(c, x + d, y - 13, 8, 11.6, 3.6, "#6d6330");
        line(c, "#a89d46", 0.8, [x + d + 2, y - 12, x + d + 6, y - 12]);
      }
      for (let i = 0; i < 5; i++) line(c, "#463d1f", 0.7, [x - 13 + i * 6.5, y - 16.6, x - 13 + i * 6.5, y - 10.6]);
      for (const d of [-18, 16]) box(c, x + d, y - 1.8, 2.4, 1.8, 0.2, GOLD);
    },
    noodleCart(c, x, y) {
      for (const d of [-20, 20]) {
        dot(c, x + d, y - 5, 5, BLACK);
        dot(c, x + d, y - 5, 3, STONE);
        dot(c, x + d, y - 5, 1, BLACK);
      }
      m.casing(c, x - 27, y - 28, 54, 20, 1);
      fan(c, x, y - 11, 13);
      for (const d of [-1, 1]) for (const k of [0, 3, 6]) line(c, GOLD_DARK, 0.9, [x + d * (12 + k), y - 23, x + d * (12 + k), y - 12]);
      box(c, x - 29, y - 30, 58, 3, 0.4, PALE);
      box(c, x - 13, y - 34.4, 26, 5, 0.8, BLACK);
      dot(c, x, y - 34, 11, AMBER, 1.3);
      for (const d of [-25, 25]) box(c, x + d - 1, y - 54, 2, 25, 0, BLACK);
      awning(c, x - 32, y - 63, 64, 15, 8);
      for (const [d, col] of [[19, CREAM], [-20, GOLD]] as const) {
        c.beginPath();
        c.arc(x + d, y - 33.4, 3.6, 0, Math.PI);
        c.closePath();
        c.fillStyle = col;
        c.fill();
      }
    },
  },
  live: {
    canal(c, x, y, t, _r, _g, d) {
      const x2 = (d.x2 ?? d.x) * T,
        top = y + 5;
      c.fillStyle = vertical(c, top, y + 32, "#3a3941", "#1c1c21");
      c.fillRect(x, top, x2 - x, y + 32 - top);
      line(c, "#6b696e", 0.8, [x, top, x2, top]);
      // The lamps, in pieces.
      for (let i = 0; i < 16; i++) {
        const near = i % 2 ? 0.76 : 0.28,
          w = (4 + hash(i, 1) * 13) * (0.7 + 0.3 * Math.sin(t / 14 + i * 2)),
          px = x + (x2 - x) * near + (hash(i, 2) - 0.5) * 12 + Math.sin(t / 20 + i) * 2,
          py = top + 2.4 + i * 1.6;
        c.fillStyle = `rgba(240,200,110,${0.75 - i * 0.035})`;
        c.fillRect(Math.max(x, px - w / 2), py, Math.min(w, x2 - x), 0.9);
      }
      for (let i = 0; i < 5; i++) {
        const k = (t / 34 + i / 5) % 1;
        stroke(c, [[0.5, `rgba(210,208,204,${0.5 * (1 - k)})`]], () => c.ellipse(x + 6 + hash(i, 9) * (x2 - x - 12), top + 3 + (i % 3) * 5, 1 + k * 6, 0.4 + k * 1.3, 0, 0, TAU));
      }
    },
    replicator(c, x, y, t, reduced, g) {
      // The awakening chamber: an octagon lined with light.
      const low = g.twist === 1 || g.twist === 1.5,
        cy = y - 22,
        rgb = low ? "224,81,47" : "244,206,120";
      const octagon = (r: number) => Array.from({ length: 8 }, (_, i) => [x + Math.cos(((i + 0.5) * TAU) / 8) * r, cy + Math.sin(((i + 0.5) * TAU) / 8) * r]).flat();
      poly(c, BLACK, octagon(25));
      poly(c, "#55535a", octagon(23.6));
      poly(c, "#2a2a2f", octagon(20.6));
      const inside = c.createLinearGradient(0, cy - 17, 0, cy + 17);
      inside.addColorStop(0, `rgba(${rgb},.85)`);
      inside.addColorStop(1, `rgba(${rgb},.25)`);
      poly(c, "#1a1a1e", octagon(17.6));
      poly(c, inside, octagon(17.6));
      glow(c, x, cy, 42, rgb, 0.4 + Math.sin(t / 16) * 0.08);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU,
          on = low ? reduced || t % 48 < 30 : (Math.floor(t / 12) + i) % 8 < 4;
        c.save();
        c.translate(x + Math.cos(a) * 20.4, cy + Math.sin(a) * 20.4);
        c.rotate(a);
        box(c, -0.8, -5, 1.6, 10, 0.4, on ? (low ? m.alarm : "#ffe6a4") : GOLD_DARK);
        c.restore();
      }
      for (const d of [-7, -2, 4]) stroke(c, [[0.9, "#1a1a1e"]], () => c.arc(x + d, cy - 15, 5 + Math.abs(d), 0.2, Math.PI - 0.2));
      m.casing(c, x - 18, y - 5, 36, 5, 0.6);
      fan(c, x, cy - 19, 12, GOLD, BLACK);
      if (g.rebuilt) dot(c, x + 9, y - 3, 1.8, m.alarm);
    },
  },
  vending(c) {
    m.casing(c, -12, -33, 24, 33, 1);
    fan(c, 0, -30, 13, GOLD, BLACK);
    lit(c, -9, -28, 13, 19);
    for (let i = 0; i < 6; i++) box(c, -8 + (i % 2) * 6.4, -26.4 + Math.floor(i / 2) * 6.3, 4.6, 4, 0.3, ["#3a2f1c", "#6b5a2c", "#2c3431"][i % 3]);
    for (let i = 1; i < 3; i++) line(c, BLACK, 0.8, [-9, -28 + i * 6.3, 4, -28 + i * 6.3]);
    for (const [y, col] of [[-24, MINT], [-19, GOLD], [-15.4, GOLD]] as const) dot(c, 8, y, 1.3, col);
    box(c, -8, -7, 16, 3, 0.3, BLACK);
  },
  tram(c, x, y, w, h, roll, t) {
    // The 6:15, on time and full of people not looking out.
    const base = y + h;
    c.beginPath();
    c.moveTo(x, base - 5);
    c.lineTo(x, y + 4);
    c.lineTo(x + w - 30, y);
    c.bezierCurveTo(x + w - 10, y, x + w, y + 16, x + w + 1, base - 9);
    c.lineTo(x + w - 5, base - 5);
    c.closePath();
    c.fillStyle = "#3b3a40";
    c.fill();
    line(c, PALE, 1.4, [x, y + 4, x + w - 30, y + 0.4]);
    line(c, "#6b696e", 1, [x + 4, y + 6.4, x + w - 26, y + 3.4]);
    for (let i = 0; i < 4; i++) {
      const wx = x + 5 + i * 21;
      box(c, wx - 0.8, y + 8.2, 18.6, 12.6, 2, BLACK);
      lit(c, wx, y + 9, 17, 11);
      commuter(c, wx + 5 + hash(i, 1) * 7, y + 20, 0.95, hash(i, 2));
    }
    poly(c, AMBER, [x + w - 24, y + 9, x + w - 13, y + 9, x + w - 7.4, y + 20, x + w - 24, y + 20]);
    for (const d of [0, 3]) line(c, d ? GOLD_DARK : GOLD, 1.1, [x + 2, base - 11 + d, x + w - 4, base - 11 + d]);
    for (const f of [0.12, 0.26, 0.68, 0.82]) {
      dot(c, x + w * f, base - 4.4, 4.4, BLACK);
      gear(c, x + w * f, base - 4.4, 3, STONE, BLACK, roll, 6);
    }
    dot(c, x + w - 2, base - 12, 2, "#fff3cc");
    glow(c, x + w, base - 12, 36 + Math.sin(t / 9) * 2, m.lampRgb, 0.55);
  },
});

// ---------------------------------------------------------------- The automaton

const tones: Record<string, Partial<Tone>> = {
  fried: { light: "#7c6c54", mid: "#57493a", dark: "#352c24" },
  wet: { light: "#7f949c", mid: "#5d7079", dark: "#3d4b52" },
  zapped: { light: "#716f7a", mid: "#504e59", dark: "#323138" },
  melted: { light: "#c49a62", mid: "#99713c", dark: "#5f4422" },
  rusty: { light: "#a37a50", mid: "#7c5531", dark: "#4d331d" },
  leafy: { light: "#a2ac68", mid: "#79843f", dark: "#4a5226" },
};
const HULL = [-10.2, 1, -9.2, -2, -5.6, -5.4, 4.8, -5.9, 9.4, -1.8, 9.6, 1.4, 6.4, 3.4, -6.8, 3.4];
const shell: Shell = {
  fresh: { light: "#c2f2da", mid: "#8fd8b8", dark: "#4f9a80", limb: "#8fd8b8", limbLight: "#c2f2da", limbDark: "#3f7f6a", visor: "#1b2422", eye: "#ff9a4a", eyeRgb: "255,140,70" },
  worn: { light: "#a8a896", mid: "#7f8173", dark: "#54564b", limb: "#7f8173", limbLight: "#a8a896", limbDark: "#474a41", visor: "#1d1f1c", eye: "#6b4a30", eyeRgb: "110,80,50" },
  tint(k, b) {
    const t = b.trait === "magnet" ? { light: "#d9836c", mid: "#ac4a38", dark: "#6a2a22" } : tones[b.tint ?? ""];
    return t ? { ...k, ...t, limb: t.mid ?? k.limb, limbLight: t.light ?? k.limbLight, limbDark: t.dark ?? k.limbDark } : k;
  },
  hull(c, k) {
    // Folded card: roof, side and sill, each a flat tone.
    poly(c, k.mid, HULL);
    poly(c, k.light, [-9.2, -2, -5.6, -5.4, 4.8, -5.9, 6.4, -4.2, -4.6, -3.7, -8.6, -1]);
    poly(c, k.dark, [-10.2, 1, 9.6, 1.4, 6.4, 3.4, -6.8, 3.4]);
    line(c, k.light, 0.5, [-10, 0.9, -8.6, -1, -4.6, -3.7]);
    line(c, k.dark, 0.5, [-4.6, -3.7, -3.4, 1]);
    box(c, -8, -0.6, 2.4, 0.8, 0.2, k.dark);
  },
  back(c, k) {
    poly(c, k.mid, [-3.4, -9.8, 3.4, -9.8, 5.6, -4, 5.6, 7, 3.4, 10, -3.4, 10, -5.6, 7, -5.6, -4]);
    poly(c, k.light, [-2.4, -8.6, 2.4, -8.6, 3.4, -3, 3.4, 7, -3.4, 7, -3.4, -3]);
    poly(c, k.visor, [-2, -8, 2, -8, 2.8, -4.4, -2.8, -4.4]);
    line(c, k.dark, 0.5, [0, -3, 0, 7]);
  },
  eyes(c, k, face, t) {
    poly(c, k.visor, [-1.4, -3.4, 5.6, -3.8, 8.6, -1, 8.4, 0.2, -0.8, 0.2]);
    const on = flicker(face, t);
    if (face === "crossed") return;
    for (const x of [2.6, 6.4]) {
      if (!on) {
        line(c, k.eye, 0.5, [x - 0.8, -1.6, x + 0.8, -1.6]);
        continue;
      }
      glow(c, x, -1.6, 3.6, k.eyeRgb, 0.6 * on);
      if (face === "joy") stroke(c, [[0.8, k.eye]], () => c.arc(x, -1.1, 0.95, Math.PI * 1.05, Math.PI * 1.95));
      else if (face === "dizzy") {
        line(c, k.eye, 0.6, [x - 0.8, -2.4, x + 0.8, -0.8]);
        line(c, k.eye, 0.6, [x + 0.8, -2.4, x - 0.8, -0.8]);
      } else dot(c, x, face === "worry" ? -2 : -1.6, 0.85, k.eye);
    }
  },
  leg(c, root, knee, foot, k, far) {
    const mid = far ? k.limbDark : k.limb,
      lit = far ? k.limb : k.limbLight,
      dark = far ? "#1d2a26" : k.limbDark;
    /** A blade of card, broad at one end. */
    const blade = (a: Point, b: Point, wa: number, wb: number, fill: string, edge: string) => {
      const d = Math.hypot(b.x - a.x, b.y - a.y) || 1,
        nx = -(b.y - a.y) / d,
        ny = (b.x - a.x) / d;
      poly(c, fill, [a.x + nx * wa, a.y + ny * wa, b.x + nx * wb, b.y + ny * wb, b.x - nx * wb, b.y - ny * wb, a.x - nx * wa, a.y - ny * wa]);
      const up = ny < 0 ? 1 : -1;
      poly(c, edge, [a.x + nx * wa * up, a.y + ny * wa * up, b.x + nx * wb * up, b.y + ny * wb * up, b.x + nx * wb * up * 0.3, b.y + ny * wb * up * 0.3, a.x + nx * wa * up * 0.45, a.y + ny * wa * up * 0.45]);
    };
    blade(root, knee, 2, 1.5, mid, lit);
    blade(knee, foot, 1.8, 0.65, mid, lit);
    dot(c, knee.x, knee.y, 1.6, mid);
    dot(c, root.x, root.y, 2.5, dark);
    dot(c, root.x, root.y, 2, mid);
    dot(c, root.x, root.y, 0.95, dark);
    box(c, foot.x - 1.3, foot.y - 0.8, 2.8, 0.8, 0.3, dark);
  },
  plank(c, k) {
    poly(c, k.mid, [-19, -2.4, -16, -4.8, 14.6, -4.8, 19, -2.2, 17.4, 0, -17.6, 0]);
    poly(c, k.light, [-16, -4.8, 14.6, -4.8, 16, -3.6, -17, -3.6]);
    poly(c, k.dark, [-18.6, -1.4, 18.4, -1.4, 17.4, 0, -17.6, 0]);
    poly(c, k.visor, [6, -3.4, 13, -3.4, 15, -1.6, 5.4, -1.6]);
    for (const x of [-12, -4]) {
      dot(c, x, -2.4, 1.5, k.dark);
      dot(c, x, -2.4, 0.7, k.light);
    }
  },
  cube(c, k) {
    poly(c, k.mid, [-5, 0, -5, -8, -3.4, -9.8, 3.4, -9.8, 5, -8, 5, 0]);
    poly(c, k.light, [-5, -8, -3.4, -9.8, 3.4, -9.8, 5, -8]);
    poly(c, k.dark, [-5, 0, -5, -2, 5, -2, 5, 0]);
    poly(c, k.visor, [-2.6, -6.6, 3, -6.6, 4, -4, -3, -4]);
    dot(c, -2.4, -1.4, 1.6, k.dark);
    dot(c, -2.4, -1.4, 0.7, k.light);
  },
  ball(c, k) {
    dot(c, 0, 0, 8.7, k.mid, 8.4);
    c.save();
    c.beginPath();
    c.ellipse(0, 0, 8.7, 8.4, 0, 0, TAU);
    c.clip();
    dot(c, -2.4, -4.4, 8, k.light, 6);
    dot(c, -1, -1.4, 8.6, k.mid, 6.6);
    dot(c, 0, 9.4, 9, k.dark, 5);
    c.restore();
    line(c, k.dark, 0.5, [-3.6, -7.6, -4.6, 0, -3.6, 7.4]);
  },
  bolt(c) {
    dot(c, 0, 0, 1.3, "#3f7f6a");
    dot(c, 0, 0, 0.6, "#c2f2da");
  },
};
const hero = walker(shell);

// ---------------------------------------------------------------- People

/** Cut from black paper, with a sliver of lamplight down the front edge. */
function silhouette(c: Brush, k: Mood, breath: number, wave: number, p: { tall: number; coat: number; hem: number; head(c: Brush): void; skirt?: boolean }, hold: (c: Brush, hand: Point) => void) {
  const neck = -p.tall * 0.8 + breath,
    rim = "#d9b665";
  for (const s of [-1, 1]) {
    poly(c, BLACK, [s * 2 - 1.7, p.hem - 2, s * 2 + 1.7, p.hem - 2, s * 2.2 + 1.1, -1.6, s * 2.2 - 1.1, -1.6]);
    poly(c, BLACK, [s * 2.2 - 1.5, -2.2, s * 2.2 + 1.2, -2.2, s * 2.2 + 4, 0, s * 2.2 - 1.5, 0]);
  }
  const reach = (sx: number, a: number, b: number) => {
    const e = { x: sx + Math.sin(a) * 6.2, y: neck + 3 + Math.cos(a) * 6.2 },
      h = { x: e.x + Math.sin(a + b) * 5.6, y: e.y + Math.cos(a + b) * 5.6 };
    line(c, BLACK, 3, [sx, neck + 3, e.x, e.y, h.x, h.y]);
    return h;
  };
  reach(-2.6, -0.3 - wave * 0.8, 0.2);
  const w = p.coat;
  c.beginPath();
  c.moveTo(-w * 0.7, neck + 1.4);
  c.quadraticCurveTo(0, neck - 0.8, w * 0.7, neck + 1.4);
  c.quadraticCurveTo(w * (p.skirt ? 0.42 : 0.8), neck + 8, w * (p.skirt ? 1.15 : 0.95), p.hem);
  c.quadraticCurveTo(0, p.hem + 1.6, -w * (p.skirt ? 1.25 : 1.05), p.hem + 0.6);
  c.quadraticCurveTo(-w * 0.8, neck + 8, -w * 0.7, neck + 1.4);
  c.fillStyle = BLACK;
  c.fill();
  // Rim light, collar and buttons are all the detail there is.
  c.beginPath();
  c.moveTo(w * 0.7, neck + 1.8);
  c.quadraticCurveTo(w * (p.skirt ? 0.42 : 0.8), neck + 8, w * (p.skirt ? 1.12 : 0.93), p.hem);
  c.strokeStyle = rim;
  c.lineWidth = 0.7;
  c.stroke();
  line(c, "#4a484f", 0.8, [-1, neck + 1.6, 1.6, neck + 5, 2.6, neck + 1.8]);
  c.save();
  c.translate(0.6, neck - 4.6 + breath * 0.4);
  c.rotate(k.talk > 0 ? Math.sin(k.t / 6) * 0.07 : 0);
  poly(c, BLACK, [-3, -3.4, 2, -3.8, 3, -1.4, 4.7, 0.6, 3.2, 1.2, 3.3, 2.6, 1.8, 4.2, 1.4, 6.4, -2.2, 6.4, -2.8, 2]);
  line(c, rim, 0.7, [2.9, -1.4, 4.5, 0.6, 3.1, 1.2, 3.2, 2.6]);
  if (k.talk > 0 && Math.sin(k.t / 2.4) > -0.2) poly(c, "#5a5055", [3.4, 1.8, 1.8, 2.2, 3.2, 3]);
  p.head(c);
  c.restore();
  hold(c, reach(2.8, 0.5 + wave * 0.6, 0.9 + wave * 0.4));
}
const brim = (c: Brush, w: number, h: number, band: string) => {
  poly(c, BLACK, [-3.4, -3, -2.8, -3 - h, 2.4, -3.2 - h, 3, -3]);
  box(c, -w * 0.52, -3.6, w, 1.5, 0.7, BLACK);
  line(c, band, 0.9, [-3.1, -4.4, 2.8, -4.4]);
  line(c, "#d9b665", 0.5, [0, -3.6, w * 0.46, -3.6]);
};
const folk: Record<string, (c: Brush, k: Mood, b: number, w: number) => void> = {
  // Pell in her apron, bringing something hot.
  pell: (c, k, b, w) =>
    silhouette(c, k, b, w, { tall: 28, coat: 5.4, hem: -7, skirt: true, head(c) {
      dot(c, -2.4, -4.4, 2.6, BLACK);
      box(c, -3.4, -4.6, 6, 1.7, 0.6, CREAM);
    } }, (c, h) => {
      poly(c, CREAM, [0, -18, 4, -18, 5.4, -8, -0.6, -8]);
      box(c, h.x - 2, h.y - 0.6, 10, 1.1, 0.5, PALE);
      c.beginPath();
      c.arc(h.x + 3, h.y - 3.4, 3.1, 0, Math.PI);
      c.closePath();
      c.fillStyle = CREAM;
      c.fill();
      for (let i = 0; i < 2; i++) {
        const a = (k.t / 60 + i * 0.5) % 1;
        dot(c, h.x + 2 + i * 2, h.y - 5 - a * 9, 0.8 + a * 1.6, `rgba(244,232,206,${0.5 * (1 - a)})`);
      }
    }),
  // Rook sells papers and marks them.
  rook: (c, k, b, w) =>
    silhouette(c, k, b, w, { tall: 22, coat: 4.4, hem: -7, head(c) {
      c.beginPath();
      c.ellipse(-0.4, -3.6, 4.6, 2.6, -0.1, Math.PI, 0);
      c.closePath();
      c.fillStyle = OLIVE;
      c.fill();
      box(c, 1, -4, 5, 1.1, 0.5, OLIVE);
      dot(c, -0.4, -6, 0.7, GOLD);
    } }, (c, h) => {
      c.save();
      c.translate(h.x + 1, h.y - 1.6);
      c.rotate(-0.24);
      box(c, -3, -5, 7, 9, 0.2, CREAM);
      box(c, -2.2, -4.2, 5.4, 1.5, 0, BLACK);
      for (const y of [-1.8, -0.4, 1, 2.4]) line(c, STONE, 0.5, [-2, y, 3, y]);
      c.restore();
      line(c, OLIVE, 1.2, [-3.6, -14, 3.4, -9]);
    }),
  // Bas pushes luggage for a living and has opinions about it.
  bas: (c, k, b, w) =>
    silhouette(c, k, b, w, { tall: 31, coat: 7, hem: -8, head(c) {
      box(c, -3.6, -6, 6.8, 3.2, 1, BLACK);
      box(c, 0.6, -3.6, 5.4, 1.1, 0.5, BLACK);
      dot(c, 1.4, -4.6, 0.8, GOLD);
      poly(c, "#3a393f", [1, 1.4, 4.4, 1.2, 4, 2.6, 1.4, 2.8]);
    } }, (c, h) => {
      line(c, STONE, 1.6, [h.x, h.y, h.x + 3, -3, h.x + 15, -3]);
      box(c, h.x + 4, -10, 10, 7, 0.6, "#6b5a2c");
      box(c, h.x + 5, -15, 8, 5, 0.6, OLIVE);
      for (const d of [5, 13]) dot(c, h.x + d, -1.6, 1.6, STONE);
      line(c, GOLD, 0.6, [h.x + 4, -6.6, h.x + 14, -6.6]);
    }),
  // Juniper keeps the only garden in the city, and an umbrella over it.
  juniper: (c, k, b, w) =>
    silhouette(c, k, b, w, { tall: 29, coat: 5, hem: -5, skirt: true, head(c) {
      brim(c, 15, 4, MINT);
      for (const a of [-2.4, -1.9]) line(c, "#4f9a80", 1.2, [-3, -4.6, -3 + Math.cos(a) * 5, -4.6 + Math.sin(a) * 5]);
    } }, (c, h) => {
      box(c, h.x - 1, h.y - 0.4, 6.4, 6, 0.6, GOLD);
      stroke(c, [[0.9, GOLD]], () => c.arc(h.x + 2, h.y, 3, Math.PI, 0));
      line(c, GOLD, 1.2, [h.x + 5, h.y + 4, h.x + 9.4, h.y - 1]);
    }),
};

// ---------------------------------------------------------------- The skin

export const noir: Skin = {
  id: "noir",
  name: "Noir Automaton",
  swatch: ["#25252a", "#efcd7c", "#8fd8b8"],
  tones: {
    ink: BLACK,
    accent: AMBER,
    aura: "160,230,200",
    auraStrength: 0.14,
    ring: "#fff0c4",
    spark: ["#ffe6a4", MINT],
    embers: [AMBER, MINT, CREAM],
    dust: "#9a978f",
    drop: "#a9c8d0",
    cloth: m.cloth,
    cord: "#77757a",
    bird: { body: "#55535a", dark: "#33323a", head: "#6d6b70", beak: GOLD, wing: PALE },
    leaf: ["#5f9a80", "#2c4a3e"],
    bowl: [CREAM, GOLD],
    metal: PALE,
  },
  backdrop: stage({
    sky(c, w, h, camX, camY, t) {
      c.fillStyle = vertical(c, 0, h, "#34333a", "#4b4a51", "#67646a");
      c.fillRect(0, 0, w, h);
      const x = w * 0.36 - camX * 0.03,
        y = h * 0.27 - camY * 0.05 + 8,
        r = Math.min(25, h * 0.1);
      glow(c, x, y, r * 4.4, "240,205,124", 0.24);
      dot(c, x, y, r, "#e6c878");
      dot(c, x - r * 0.2, y - r * 0.1, r * 0.8, "#efd48a");
      for (let i = 0; i < 7; i++) {
        const cx = ((((hash(i, 1) * (w + 260) + t * 0.05 - camX * 0.04) % (w + 260)) + w + 260) % (w + 260)) - 130,
          cy = h * mix(0.06, 0.42, hash(i, 2)) - camY * 0.05 + 8;
        box(c, cx - 50, cy, 100, 5, 2.5, "rgba(38,37,43,.42)");
        box(c, cx - 26, cy - 4.4, 62, 6, 3, "rgba(38,37,43,.42)");
      }
    },
    layers: [
      {
        depth: 0.08,
        detail: 0.7,
        paint(c, x0, y0, x1, y1) {
          const g = horizon(0.08);
          for (let i = 0; i < 24; i++) {
            const x = i * 42 + hash(i, 1) * 12,
              h = 50 + hash(i, 2) * 90;
            if (!overlaps(x + 20, 50, x0, x1)) continue;
            if (i % 8 === 5) palace(c, x + 18, g + 10, 196, 62, "#48464d", 0.75);
            else block(c, x, g + 10, 32 + hash(i, 3) * 20, h, i, "#4c4a51", 0.6, "#58565d");
            if (i % 3 === 1) waterTower(c, x + 16, g + 11 - h, 22, "#48464d", "#5a585f");
          }
          c.fillStyle = "#4c4a51";
          c.fillRect(x0, g + 8, x1 - x0, 500);
          finish(c, "paper", x0, y0, x1, y1, 0.16);
        },
      },
      {
        depth: 0.18,
        detail: 0.8,
        paint(c, x0, y0, x1, y1) {
          const g = horizon(0.18);
          for (let i = 0; i < 22; i++) {
            const x = i * 58 + hash(i, 11) * 18,
              h = 44 + hash(i, 12) * 96;
            if (!overlaps(x + 24, 70, x0, x1)) continue;
            block(c, x, g + 20, 40 + hash(i, 13) * 26, h, i + 30, "#3a393f", 0.92, "#4d4b52");
            if (i % 3 === 0) waterTower(c, x + 20, g + 21 - h, 32, "#323137", "#4a484f");
            else if (i % 3 === 1) sight.stack(26)(c, x + 14, g + 21 - h);
          }
          c.fillStyle = "#3a393f";
          c.fillRect(x0, g + 18, x1 - x0, 500);
          finish(c, "paper", x0, y0, x1, y1, 0.2);
        },
        after(c, w, h) {
          c.fillStyle = vertical(c, h * 0.35, h, "rgba(103,100,106,0)", "rgba(103,100,106,.5)");
          c.fillRect(0, h * 0.35, w, h * 0.65);
        },
      },
      {
        depth: 0.34,
        paint(c, x0, y0, x1, y1) {
          // The elevated line, on its iron arches.
          const g = horizon(0.34),
            deck = g - 62,
            span = 92;
          for (let i = Math.floor(x0 / span) - 1; i <= x1 / span + 1; i++) {
            const x = i * span;
            box(c, x - 4.4, deck, 8.8, 170, 0, "#2b2a30");
            line(c, "#46444b", 1, [x - 3, deck + 26, x - 3, g + 80]);
            c.beginPath();
            c.moveTo(x, deck);
            c.lineTo(x + span, deck);
            c.lineTo(x + span, deck + 40);
            c.quadraticCurveTo(x + span - 6, deck + 9, x + span / 2, deck + 9);
            c.quadraticCurveTo(x + 6, deck + 9, x, deck + 40);
            c.closePath();
            c.fillStyle = "#2b2a30";
            c.fill();
            for (let k = 0; k < 9; k++) box(c, x + 5 + k * 10, deck + 2, 4, 4, 0.4, "#3d3c42");
            for (let k = 0; k < 8; k++) line(c, "#2b2a30", 1, [x + k * 11.5, deck - 11, x + k * 11.5, deck]);
          }
          box(c, x0, deck - 2, x1 - x0, 3.4, 0, "#514f56");
          line(c, "#2b2a30", 1.6, [x0, deck - 11, x1, deck - 11]);
          for (let i = 0; i < 18; i++) {
            const x = i * 84 + hash(i, 21) * 20;
            if (overlaps(x + 24, 60, x0, x1)) block(c, x, g + 70, 48 + hash(i, 22) * 22, 38 + hash(i, 23) * 46, i + 70, "#2a292f", 1, "#3f3e44");
          }
          c.fillStyle = "#2a292f";
          c.fillRect(x0, g + 66, x1 - x0, 400);
          finish(c, "paper", x0, y0, x1, y1, 0.24);
        },
        after(c, w, h, camX, camY, t) {
          // A train every half minute, whether or not anyone wants one.
          const deck = horizon(0.34) - 62 - camY * 0.34,
            lap = 1500,
            nose = ((t + 900) % lap) * 2.1 - 60 - camX * 0.02;
          if (nose < w + 330 && nose > -40)
            for (let i = 0; i < 4; i++) {
              const x = nose - 74 - i * 77;
              if (x > w || x < -80) continue;
              box(c, x, deck - 27, 74, 25, i ? 2 : 7, "#1f1f24");
              line(c, "#6b696e", 1, [x + 5, deck - 26, x + 68, deck - 26]);
              for (let k = 0; k < 5; k++) {
                lit(c, x + 5 + k * 13.6, deck - 20, 10, 8);
                if (hash(i, k) > 0.35) commuter(c, x + 10 + k * 13.6, deck - 12, 0.74, hash(k, i));
              }
            }
          c.fillStyle = vertical(c, h * 0.5, h, "rgba(90,88,94,0)", "rgba(90,88,94,.36)");
          c.fillRect(0, h * 0.5, w, h * 0.5);
        },
      },
    ],
    room,
    shack,
    decor: kit.still,
    sights: [
      [3, 30, sight.kiosk()], [6.2, 30, sight.banner(46)], [11, 27, sight.pipes(18)], [13.4, 30, sight.barrier(26)], [18.8, 24, sight.pot(20)], [21, 24, sight.stack(26)],
      [24.4, 18, sight.pipes(26)], [33, 18, sight.tower(48)], [38, 18, sight.pot(15)], [42.7, 18, sight.stack(38)],
      [50.8, 30, sight.pot(24)], [59, 30, sight.banner(40)], [62.2, 30, sight.pipes(30)], [65, 22, sight.pipes(24)], [68.2, 22, sight.roof(74, 46)], [72, 22, sight.stack(30)],
      [75, 30, sight.tower(56)], [78, 30, sight.gears(15)], [87, 30, sight.pipes(24)], [88.8, 19, sight.stack(26)], [94, 30, sight.gears(12)], [98, 16, sight.stack(30)], [102.8, 30, sight.pipes(28)], [106.6, 30, sight.tower(50)], [109.8, 30, sight.banner(54)], [102.6, 9, sight.pot(15)],
    ],
    ground: {
      mass(c, x0, y0, x1, y1) {
        c.fillStyle = SLATE;
        c.fillRect(x0, y0, x1 - x0, y1 - y0);
        // Brick, barely.
        for (let j = Math.floor(y0 / 8); j <= Math.min(y1 / 8, (30 * T) / 8 - 1); j++)
          for (let i = Math.floor(x0 / 16) - 1; i <= x1 / 16 + 1; i++) {
            const n = hash(i, j);
            if (n > 0.6) box(c, i * 16 + (j % 2) * 8 + 0.6, j * 8 + 0.6, 14.8, 6.8, 0.4, n > 0.82 ? "rgba(255,240,210,.055)" : "rgba(0,0,0,.12)");
          }
        if (y1 > 30 * T) {
          c.fillStyle = vertical(c, 30 * T, 34 * T, "#4b4a50", "#2a292e");
          c.fillRect(x0, 30 * T, x1 - x0, 200);
          for (let i = Math.floor(x0 / 80) - 1; i <= x1 / 80 + 1; i++) {
            const x = i * 80 + 40,
              base = 34.4 * T;
            arch(c, x, base, 58, 50);
            c.fillStyle = "#19191d";
            c.fill();
            stroke(c, [[2.4, "#5a585e"]], () => c.arc(x, base - 21, 30.4, Math.PI, 0), "butt");
            c.save();
            arch(c, x, base, 58, 50);
            c.clip();
            if (i % 2) gear(c, x + 6, base - 14, 20, "#35343a", "#19191d", i, 13);
            else stroke(c, [[7, "#35343a"], [1.4, "#55535a"]], () => c.arc(x - 20, base, 26, -1.6, 0.4), "butt");
            for (let k = 0; k < 5; k++) {
              c.fillStyle = `rgba(236,196,108,${0.55 - k * 0.09})`;
              c.fillRect(x - 13 + hash(i, k) * 9, base - 24 + k * 2.6, 8 + hash(k, i) * 9, 0.9);
            }
            c.restore();
            for (const d of [-3, 0, 3]) line(c, "#66646a", 1, [x + 40 + d, 30 * T + 12, x + 40 + d, 33 * T]);
          }
        }
        texture(c, "paper", x0, y0, x1, y1, 0.3, 0.3);
      },
      edge(c, e) {
        const x = e.x * T - (e.left ? 2 : 0),
          y = e.y * T,
          w = e.w * T + (e.left ? 2 : 0) + (e.right ? 2 : 0);
        box(c, x, y, w, e.inside ? 2.6 : 4, 0.4, e.inside ? "#77747a" : PALE);
        c.fillStyle = e.inside ? PALE : LIP;
        c.fillRect(x, y, w, 1.1);
        c.fillStyle = "rgba(0,0,0,.42)";
        c.fillRect(x, y + (e.inside ? 2.6 : 4), w, 2.2);
      },
      side(c, x, y, facing) {
        c.fillStyle = facing < 0 ? "rgba(190,186,178,.4)" : "rgba(0,0,0,.4)";
        c.fillRect(facing < 0 ? x : x - 1.8, y, 1.8, T);
      },
      under(c, x, y) {
        c.fillStyle = "rgba(0,0,0,.45)";
        c.fillRect(x, y - 3, T, 3);
      },
      ledge(c, s) {
        const [x, y, w] = [s.x * T, s.y * T, s.w * T];
        // Riveted girder with a run of small arches beneath.
        const n = Math.max(1, Math.round(w / 20));
        for (let i = 0; i < n; i++) {
          const a = x + (i / n) * w,
            b = a + w / n;
          c.beginPath();
          c.moveTo(a, y + 6);
          c.lineTo(b, y + 6);
          c.lineTo(b, y + 14);
          c.quadraticCurveTo(b - 2, y + 8.4, (a + b) / 2, y + 8.4);
          c.quadraticCurveTo(a + 2, y + 8.4, a, y + 14);
          c.fillStyle = "#1f1f24";
          c.fill();
        }
        box(c, x - 1, y, w + 2, 7.4, 0.4, "#2b2a30");
        c.fillStyle = PALE;
        c.fillRect(x - 1.4, y, w + 2.8, 2);
        c.fillStyle = LIP;
        c.fillRect(x - 1.4, y, w + 2.8, 0.8);
        for (let px = x + 5; px < x + w; px += 10) dot(c, px, y + 4.6, 0.8, "#6b696e");
        for (const px of [x, x + w - 9]) {
          c.save();
          c.beginPath();
          c.rect(px, y + 2, 9, 5.4);
          c.clip();
          c.fillStyle = "#cfa540";
          c.fillRect(px, y + 2, 9, 5.4);
          for (let i = -1; i < 3; i++) poly(c, BLACK, [px + i * 5, y + 7.4, px + 2.5 + i * 5, y + 7.4, px + 7 + i * 5, y + 2, px + 4.5 + i * 5, y + 2]);
          c.restore();
        }
      },
      shelf(c, s) {
        box(c, s.x * T - 1, s.y * T, s.w * T + 2, 3.4, 0.4, "#6b5a2c");
        c.fillStyle = GOLD;
        c.fillRect(s.x * T - 1, s.y * T, s.w * T + 2, 0.9);
        for (const px of [s.x * T + 6, (s.x + s.w) * T - 6]) poly(c, BLACK, [px - 2, s.y * T + 3.4, px + 2, s.y * T + 3.4, px, s.y * T + 11]);
      },
      ladder(c, x, y0, y1) {
        const cx = x * T + 8,
          top = y0 * T - 1,
          end = y1 * T;
        for (let y = top + 4; y < end - 1; y += 8) {
          line(c, BLACK, 2.8, [cx - 5, y, cx + 5, y]);
          line(c, LIP, 1.3, [cx - 5, y, cx + 5, y]);
        }
        for (const s of [-1, 1]) {
          line(c, BLACK, 3.4, [cx + s * 5.6, top, cx + s * 5.6, end]);
          line(c, PALE, 1.9, [cx + s * 5.6, top, cx + s * 5.6, end]);
        }
      },
      metal(c, b) {
        // Bright riveted plate, cross-braced: the city's only honest steel.
        const [x, y, w, h] = [b.x * T, b.y * T, b.w * T, b.h * T];
        box(c, x, y, w, h, 0.8, BLACK);
        const cols = Math.max(1, Math.round(w / 32)),
          rows = Math.max(1, Math.round(h / 24));
        for (let i = 0; i < cols; i++)
          for (let j = 0; j < rows; j++) {
            const px = x + (i * w) / cols + 1,
              py = y + (j * h) / rows + 1,
              pw = w / cols - 2,
              ph = h / rows - 2;
            box(c, px, py, pw, ph, 0.6, (i + j) % 2 ? "#77757b" : "#6b696f");
            line(c, "#55535a", 2, [px + 2.4, py + 2.4, px + pw - 2.4, py + ph - 2.4]);
            line(c, "#55535a", 2, [px + pw - 2.4, py + 2.4, px + 2.4, py + ph - 2.4]);
            box(c, px, py, pw, 1.2, 0.3, "#a09c98");
            for (const [dx, dy] of [[2.4, 3], [pw - 2.4, 3], [2.4, ph - 2.4], [pw - 2.4, ph - 2.4]]) dot(c, px + dx, py + dy, 0.9, LIP);
            if (pw > 16) {
              dot(c, px + pw / 2, py + ph / 2, 2.6, "#55535a");
              dot(c, px + pw / 2, py + ph / 2, 1.3, GOLD);
            }
          }
      },
      tank(c, b) {
        const [x, y, w, h] = [b.x * T, b.y * T, b.w * T, b.h * T];
        box(c, x, y, w, h, 1.4, BLACK);
        for (let i = 0; i < 12; i++) box(c, x + 1 + (i * (w - 2)) / 12, y + 1.4, (w - 2) / 12 - 0.7, h - 2.4, 0.2, i % 3 ? "#4b4a50" : "#57555b");
        for (const dy of [6, h / 2 - 1, h - 9]) {
          box(c, x - 1, y + dy, w + 2, 2.6, 0.3, PALE);
          for (let px = x + 5; px < x + w; px += 10) dot(c, px, y + dy + 1.3, 0.7, BLACK);
        }
        box(c, x + w / 2 - 13, y + 11, 26, 26, 1, BLACK);
        fan(c, x + w / 2, y + 34, 20);
        c.fillStyle = LIP;
        c.fillRect(x, y, w, 1.1);
        bolt(c, x + w - 7, y + 16, 3, m.live);
      },
    },
    finish: (c, x0, y0, x1, y1) => finish(c, "paper", x0, y0, x1, y1, 0.14, 0.26),
  }),
  decor: kit.live,
  machines: kit.machines,
  prop: kit.prop,
  neighbour(c, id, x, feet, mood) {
    c.save();
    c.translate(x, feet);
    glow(c, 0, -15, 26, "236,200,120", 0.2);
    dot(c, 0, 0.4, 9, "rgba(0,0,0,.45)", 1.4);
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
    // Rain, everywhere but indoors.
    const x0 = 22 * T,
      x1 = 46 * T,
      y0 = 18 * T,
      y1 = 30 * T;
    c.beginPath();
    for (let i = 0; i < 74; i++) {
      const fall = 3.4 + hash(i, 4) * 2.2,
        x = camX + ((((hash(i, 1) * (w + 60) - t * fall * 0.24 - camX) % (w + 60)) + w + 60) % (w + 60)) - 30,
        y = camY + ((((hash(i, 2) * (h + 40) + t * fall - camY) % (h + 40)) + h + 40) % (h + 40)) - 20;
      if ((x > x0 && x < x1 && y > y0 && y < y1) || y > y1) continue;
      const len = 7 + hash(i, 3) * 9;
      c.moveTo(x, y);
      c.lineTo(x + len * 0.24, y - len);
    }
    c.strokeStyle = "rgba(216,214,210,.3)";
    c.lineWidth = 0.6;
    c.lineCap = "butt";
    c.stroke();
    // Splashes along the street.
    for (let i = 0; i < 12; i++) {
      const age = (t + i * 13) % 26,
        lap = Math.floor((t + i * 13) / 26),
        x = camX + hash(i, lap) * w;
      if ((x > x0 && x < x1) || (x > 15 * T && x < 19 * T) || (x > 88 * T && x < 93 * T)) continue;
      const k = age / 26;
      for (const s of [-1, 1]) dot(c, x + s * k * 3.4, y1 - Math.sin(k * Math.PI) * 3, 0.4, `rgba(230,228,222,${0.6 * (1 - k)})`);
    }
  },
};
