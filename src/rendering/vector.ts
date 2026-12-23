// Small vector drawing kit. Everything in the world is drawn from these paths
// and gradients, in world units (16 to a tile), at the screen's own resolution.

export type Brush = CanvasRenderingContext2D;
export type Point = { x: number; y: number };

/** World units per tile. */
export const T = 16;
export const TAU = Math.PI * 2;

export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (k: number) => {
  const x = clamp(k);
  return x * x * (3 - 2 * x);
};

/** Repeatable noise in 0–1, so authored scenery never shimmers. */
export function hash(a: number, b = 0) {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export const palette = {
  ink: "#1a1040",
  night: "#241a66",
  // Violet stone.
  stoneLight: "#6a4be0",
  stone: "#4a2fb4",
  stoneDark: "#2f1c80",
  stoneDeep: "#1e1258",
  pebble: "#d9b28c",
  pebbleDark: "#9a6f78",
  // Golden moss: always the top of something you can stand on.
  moss: "#ffc93c",
  mossLight: "#ffe98a",
  mossDark: "#f58a3c",
  // Magic and power.
  glow: "#6ff6ff",
  teal: "#22c3d6",
  tealDark: "#146a9c",
  steel: "#2b6fb0",
  steelDark: "#1c3f86",
  // Leaves and flowers.
  pink: "#ff6fb5",
  magenta: "#c03be0",
  leaf: "#4be0a4",
  leafDark: "#1c8f94",
  // Wood and copper.
  bark: "#5a2a6b",
  barkDark: "#371850",
  copper: "#f0935a",
  copperDark: "#a84a5c",
  cream: "#fff4dc",
  red: "#ff5d6c",
};

export const cloth = ["#ff8fb8", "#ffd166", "#6fe3e8", "#fff0d4", "#a98bff"];

/** Fills the current path, or a list of points, as a polygon. */
export function poly(c: Brush, fill: string | CanvasGradient, points: number[]) {
  c.beginPath();
  c.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}

/** A soft closed blob through the points. */
export function blob(c: Brush, points: number[]) {
  const n = points.length / 2;
  const at = (i: number) => [points[((i + n) % n) * 2], points[((i + n) % n) * 2 + 1]];
  c.beginPath();
  const [ax, ay] = at(0),
    [zx, zy] = at(-1);
  c.moveTo((ax + zx) / 2, (ay + zy) / 2);
  for (let i = 0; i < n; i++) {
    const [x, y] = at(i),
      [nx, ny] = at(i + 1);
    c.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
  }
  c.closePath();
}

export function box(c: Brush, x: number, y: number, w: number, h: number, r: number, fill: string | CanvasGradient) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = fill;
  c.fill();
}

export function dot(c: Brush, x: number, y: number, r: number, fill: string | CanvasGradient, ry = r) {
  c.beginPath();
  c.ellipse(x, y, r, ry, 0, 0, TAU);
  c.fillStyle = fill;
  c.fill();
}

export function line(c: Brush, color: string | CanvasGradient, width: number, points: number[]) {
  c.beginPath();
  c.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = "round";
  c.lineJoin = "round";
  c.stroke();
}

/** A sagging cord between two points. */
export function cord(c: Brush, color: string, width: number, x1: number, y1: number, x2: number, y2: number, sag: number) {
  c.beginPath();
  c.moveTo(x1, y1);
  c.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 + sag * 2, x2, y2);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = "round";
  c.stroke();
}

export function vertical(c: Brush, y1: number, y2: number, ...stops: string[]) {
  const g = c.createLinearGradient(0, y1, 0, y2);
  stops.forEach((s, i) => g.addColorStop(i / Math.max(1, stops.length - 1), s));
  return g;
}

/** Additive-looking halo. `rgb` is "r,g,b". */
export function glow(c: Brush, x: number, y: number, r: number, rgb: string, strength: number) {
  if (strength <= 0) return;
  const grad = c.createRadialGradient(x, y, 0, x, y, r);
  grad.addColorStop(0, `rgba(${rgb},${strength})`);
  grad.addColorStop(0.4, `rgba(${rgb},${strength * 0.36})`);
  grad.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = grad;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

/** The glass wisps that drift through the block. */
export function orb(c: Brush, x: number, y: number, r: number, strength = 1) {
  glow(c, x, y, r * 4, "90,240,255", 0.5 * strength);
  const g = c.createRadialGradient(x - r * 0.3, y - r * 0.4, 0, x, y, r);
  g.addColorStop(0, "#e9ffff");
  g.addColorStop(0.45, "#5cecff");
  g.addColorStop(1, "#1787d8");
  dot(c, x, y, r, g);
  dot(c, x - r * 0.35, y - r * 0.4, r * 0.24, "#ffffff");
}

/** A four-point twinkle. */
export function twinkle(c: Brush, x: number, y: number, r: number, color: string) {
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8 - Math.PI / 2,
      d = i % 2 ? r * 0.26 : r;
    c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  c.closePath();
  c.fillStyle = color;
  c.fill();
}

/** One pointed leaf from (x, y), `a` radians from pointing right. */
export function leaf(c: Brush, x: number, y: number, len: number, a: number, fill: string, width = 0.32) {
  const ux = Math.cos(a),
    uy = Math.sin(a),
    nx = -uy * len * width,
    ny = ux * len * width;
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(x + (ux * len) / 2 + nx, y + (uy * len) / 2 + ny, x + ux * len, y + uy * len);
  c.quadraticCurveTo(x + (ux * len) / 2 - nx, y + (uy * len) / 2 - ny, x, y);
  c.fillStyle = fill;
  c.fill();
}
