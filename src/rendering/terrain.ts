// The ground itself: violet stone, golden moss, floating ledges, vine ladders
// and scrap metal, traced from the level's tiles.
import { INTERIOR, isSolid, tileAt, type Level } from "../game/level/level";
import { box, dot, glow, hash, line, mix, palette, poly, T, vertical, type Brush } from "./vector";

export type Span = { x: number; y: number; w: number };
export type Block = Span & { h: number };

const stony = (ch: string) => ch === "#" || ch === "B";

/** Runs of tiles along a row that pass a test. */
export function spans(level: Level, test: (x: number, y: number) => boolean): Span[] {
  const out: Span[] = [];
  for (let y = 0; y < level.h; y++)
    for (let x = 0; x < level.w; x++) {
      if (!test(x, y)) continue;
      const from = x;
      while (x + 1 < level.w && test(x + 1, y)) x++;
      out.push({ x: from, y, w: x - from + 1 });
    }
  return out;
}

/** Splits a kind of tile into as few rectangles as a greedy sweep finds. */
export function blocks(level: Level, ch: string): Block[] {
  const used = new Set<number>(),
    out: Block[] = [];
  const free = (x: number, y: number) => x < level.w && y < level.h && tileAt(level, x, y) === ch && !used.has(y * level.w + x);
  for (let y = 0; y < level.h; y++)
    for (let x = 0; x < level.w; x++) {
      if (!free(x, y)) continue;
      let w = 1,
        h = 1;
      while (free(x + w, y)) w++;
      const row = (yy: number) => Array.from({ length: w }, (_, i) => free(x + i, yy)).every(Boolean);
      while (row(y + h)) h++;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) used.add((y + j) * level.w + x + i);
      out.push({ x, y, w, h });
    }
  return out;
}

const GX = 27,
  GY = 19;
const corner = (i: number, j: number) => [(i + (hash(i, j) - 0.5) * 0.7) * GX, (j + (hash(j, i + 40) - 0.5) * 0.7) * GY] as const;
const violets = ["#4a2fb4", "#5637c4", "#4029a2", "#4c32b9", "#3a2496"];

/** Fills the current clip with big cracked slabs and the odd pale stone. */
export function stoneFill(c: Brush, x0: number, y0: number, x1: number, y1: number) {
  c.fillStyle = palette.stoneDeep;
  c.fillRect(x0, y0, x1 - x0, y1 - y0);
  const i0 = Math.floor(x0 / GX) - 1,
    i1 = Math.ceil(x1 / GX) + 1,
    j0 = Math.floor(y0 / GY) - 1,
    j1 = Math.ceil(y1 / GY) + 1;
  c.lineJoin = "round";
  for (let j = j0; j < j1; j++)
    for (let i = i0; i < i1; i++) {
      const a = corner(i, j),
        b = corner(i + 1, j),
        d = corner(i + 1, j + 1),
        e = corner(i, j + 1);
      const mx = (a[0] + b[0] + d[0] + e[0]) / 4,
        my = (a[1] + b[1] + d[1] + e[1]) / 4,
        k = 0.93;
      const pull = (p: readonly [number, number]) => [mix(mx, p[0], k), mix(my, p[1], k)];
      const quad = [a, b, d, e].map(pull).flat();
      const fill = violets[Math.floor(hash(i + 3, j) * violets.length)];
      c.beginPath();
      c.moveTo(quad[0], quad[1]);
      for (let q = 2; q < 8; q += 2) c.lineTo(quad[q], quad[q + 1]);
      c.closePath();
      c.fillStyle = fill;
      c.strokeStyle = fill;
      c.lineWidth = 1.6;
      c.fill();
      c.stroke();
      // Each slab catches light along its top and carries a strata line.
      line(c, "rgba(150,120,255,.35)", 1, [quad[0] + 1, quad[1] + 0.4, quad[2] - 1, quad[3] + 0.4]);
      if (hash(i, j + 7) > 0.55) {
        const sy = my + (hash(i, j + 8) - 0.5) * 6;
        line(c, "rgba(130,95,245,.5)", 1.7, [mx - 7, sy, mx + 4, sy + 0.6]);
      }
      if (hash(i + 11, j) > 0.78) pebble(c, b[0], b[1], mix(3, 6.2, hash(i, j + 12)), i + j * 9);
    }
}

export function pebble(c: Brush, x: number, y: number, r: number, seed: number) {
  const pts: number[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + hash(seed, i) * 0.5,
      d = r * mix(0.8, 1.1, hash(seed, i + 9));
    pts.push(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.85);
  }
  poly(c, palette.pebbleDark, pts);
  poly(c, palette.pebble, [pts[4], pts[5], pts[6], pts[7], pts[8], pts[9], pts[10], pts[11], x + r * 0.15, y + r * 0.05]);
  poly(c, "#f0d3ae", [pts[6], pts[7], pts[8], pts[9], x + r * 0.15, y + r * 0.05]);
}

/** Golden moss over a walkable edge. `drip` scales how far it hangs down. */
export function moss(c: Brush, x: number, y: number, w: number, seed: number, drip = 1, openLeft = true, openRight = true) {
  const x0 = x - (openLeft ? 1.6 : 0),
    x1 = x + w + (openRight ? 1.6 : 0);
  const drape = (depth: number, fill: string | CanvasGradient, salt: number, step: number) => {
    c.beginPath();
    c.moveTo(x0, y + 1.2);
    c.quadraticCurveTo(x0, y, x0 + 1.4, y);
    c.lineTo(x1 - 1.4, y);
    c.quadraticCurveTo(x1, y, x1, y + 1.2);
    let px = x1,
      i = 0;
    while (px > x0) {
      const span = Math.min(px - x0, step * mix(0.7, 1.4, hash(seed + salt, i))),
        len = 2 + depth * mix(0.15, 1, Math.pow(hash(seed + salt, i + 60), 1.7));
      const nx = px - span;
      c.bezierCurveTo(px - span * 0.12, y + 2 + len, nx + span * 0.12, y + 2 + len, nx, y + 2.6);
      px = nx;
      i++;
    }
    c.closePath();
    c.fillStyle = fill;
    c.fill();
  };
  drape(8.5 * drip, palette.mossDark, 5, 8);
  drape(4.6 * drip, vertical(c, y, y + 6, "#ffe06a", "#ffb02e"), 1, 6);
  // Sunlit lip, and a few blades that stand up.
  line(c, "#fff3a8", 1, [x0 + 1.6, y + 0.6, x1 - 1.6, y + 0.6]);
  const tufts = Math.floor(w / 13);
  for (let i = 0; i < tufts; i++) {
    const tx = x + ((i + hash(seed, i + 90)) / tufts) * w;
    for (const [dx, h, lean] of [[-1.1, 2.4, -1.2], [0, 3.6, 0.3], [1.2, 2.6, 1.4]])
      poly(c, i % 3 ? "#ffc93c" : "#ff9f43", [tx + dx - 0.7, y + 0.8, tx + dx + lean, y - h * mix(0.6, 1.1, hash(seed, i + 40)), tx + dx + 0.7, y + 0.8]);
  }
}

/** Orange roots looping out of the rock and back in. */
export function loops(c: Brush, x: number, y: number, w: number, seed: number) {
  const n = Math.max(1, Math.round(w / 60));
  for (let i = 0; i < n; i++) {
    if (hash(seed, i + 2) < 0.35) continue;
    const a = x + (i / n) * w + 4 + hash(seed, i) * 14,
      b = Math.min(x + w - 3, a + 14 + hash(seed, i + 6) * 22);
    if (b - a < 8) continue;
    c.beginPath();
    c.moveTo(a, y + 3);
    c.bezierCurveTo(a + 1, y + 16 + hash(seed, i + 8) * 9, b - 5, y + 18, b, y + 3);
    c.strokeStyle = "#ff9d5c";
    c.lineWidth = 0.9;
    c.stroke();
  }
}

/** A one-way ledge in open air: a sliver of floating rock. */
function island(c: Brush, s: Span) {
  const x = s.x * T,
    y = s.y * T,
    w = s.w * T,
    depth = Math.min(17, 6 + w * 0.13),
    seed = s.x * 3 + s.y;
  const pts = [x - 0.5, y + 2];
  const n = Math.max(3, Math.round(w / 15));
  const under: number[] = [];
  for (let i = 0; i <= n; i++) {
    const f = i / n;
    under.push(x + 2 + f * (w - 4), y + 3.5 + Math.sin(Math.PI * mix(0.1, 0.9, f)) * depth * mix(0.65, 1.1, hash(seed, i)));
  }
  pts.push(...under, x + w + 0.5, y + 2);
  c.save();
  c.beginPath();
  c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.closePath();
  c.clip();
  c.fillStyle = vertical(c, y, y + depth + 4, "#5a3bcb", "#2a1a78");
  c.fillRect(x - 2, y, w + 4, depth + 8);
  for (let i = 0; i < n; i++) {
    const ax = under[i * 2],
      ay = under[i * 2 + 1];
    poly(c, i % 2 ? "rgba(120,86,235,.55)" : "rgba(28,16,92,.5)", [ax, ay + 2, ax + 5, y, ax + 13, y, ax + 9, ay - 1]);
  }
  c.restore();
  for (let i = 0; i < n; i++) if (hash(seed, i + 20) > 0.62) pebble(c, under[i * 2] + 6, y + depth * 0.62, mix(2.4, 4, hash(seed, i + 21)), seed + i);
  loops(c, x, y + 2, w, seed + 1);
  moss(c, x, y, w, seed, 0.75);
}

function shelf(c: Brush, s: Span) {
  const x = s.x * T,
    y = s.y * T,
    w = s.w * T;
  for (const px of [x + 8, x + w - 10]) poly(c, palette.barkDark, [px, y + 3, px + 3, y + 3, px + 1.5, y + 11]);
  box(c, x - 1, y, w + 2, 4, 1.4, palette.ink);
  box(c, x - 0.5, y + 0.3, w + 1, 2.8, 1.2, vertical(c, y, y + 3, "#ffc078", "#d9694f"));
}

function ladder(c: Brush, x: number, y0: number, y1: number) {
  const cx = x * T + 8,
    top = y0 * T - 1,
    end = y1 * T;
  const rail = (side: number, width: number, color: string) => {
    c.beginPath();
    c.moveTo(cx + side * 5.6, top);
    for (let y = top; y < end; y += 8) c.quadraticCurveTo(cx + side * (5.6 + (Math.round(y / 8) % 2 ? 1 : -0.6)), y + 4, cx + side * 5.6, Math.min(end, y + 8));
    c.strokeStyle = color;
    c.lineWidth = width;
    c.lineCap = "round";
    c.stroke();
  };
  for (let y = top + 4; y < end - 1; y += 8) {
    line(c, palette.ink, 3.4, [cx - 5, y, cx + 5, y]);
    line(c, "#ffd45c", 2, [cx - 5, y, cx + 5, y]);
    line(c, "#fff3b0", 0.7, [cx - 4.4, y - 0.5, cx + 4, y - 0.5]);
  }
  for (const side of [-1, 1]) {
    rail(side, 3.4, palette.ink);
    rail(side, 2.1, "#ff9145");
    rail(side - side * 0.05, 0.6, "#ffd08a");
  }
}

function gear(c: Brush, x: number, y: number, r: number, fill: string) {
  c.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2,
      d = i % 4 < 2 ? r : r * 0.78;
    c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  dot(c, x, y, r * 0.38, "#142a66");
}

/** Magnetic scrap: always teal steel with a bright seam, so magnets have something to aim for. */
function scrap(c: Brush, b: Block) {
  const x = b.x * T,
    y = b.y * T,
    w = b.w * T,
    h = b.h * T;
  box(c, x, y, w, h, 2.4, "#0f1f5c");
  box(c, x + 0.7, y + 0.7, w - 1.4, h - 1.4, 2, vertical(c, y, y + h, "#3fa3c9", "#1d4f9c"));
  if (b.w === 1) {
    // A plate wall: ribs, rivets and a seam of light.
    for (let j = 0; j < b.h; j++) {
      const ty = y + j * T;
      box(c, x + 2.4, ty + 2.2, 11.2, 11.6, 1.6, j % 2 ? "#235f9f" : "#2a72ae");
      for (const [dx, dy] of [[4, 4], [12, 4], [4, 12], [12, 12]]) dot(c, x + dx, ty + dy, 0.6, "#9fe6f5");
      line(c, "#56e8f5", 0.9, [x + 6, ty + 8, x + 10, ty + 8]);
    }
  } else {
    c.save();
    c.beginPath();
    c.roundRect(x + 3, y + 3, w - 6, h - 6, 1.6);
    c.clip();
    c.fillStyle = "#173a7e";
    c.fillRect(x, y, w, h);
    const n = Math.round((w * h) / 190);
    for (let i = 0; i < n; i++) {
      const px = x + 4 + hash(b.x, i) * (w - 8),
        py = y + 5 + hash(b.y, i + 7) * (h - 9),
        s = mix(3.4, 7.5, hash(i, b.x)),
        tone = ["#3a86bd", "#2a62a8", "#58b4cf", "#7a5bd0", "#e08a5a"][Math.floor(hash(i, b.y) * 5)];
      const pick = Math.floor(hash(i, 3) * 4);
      if (pick === 0) gear(c, px, py, s, tone);
      else if (pick === 1) line(c, tone, s * 0.5, [px - s, py + s * 0.4, px + s, py - s * 0.5]);
      else {
        c.save();
        c.translate(px, py);
        c.rotate(hash(i, 4) * 3);
        box(c, -s, -s * 0.6, s * 2, s * 1.2, 1.2, tone);
        box(c, -s * 0.6, -s * 0.2, s * 1.2, s * 0.4, 0.4, "rgba(15,31,92,.5)");
        c.restore();
      }
    }
    c.restore();
    // Straps round the bale.
    for (const f of b.w > 4 ? [0.2, 0.5, 0.8] : [0.28, 0.72]) {
      box(c, x + w * f - 1.8, y + 0.6, 3.6, h - 1.2, 0.6, "#123072");
      line(c, "#56e8f5", 0.9, [x + w * f, y + 4, x + w * f, y + h - 4]);
    }
  }
  line(c, "#b6fbff", 1.1, [x + 2, y + 0.9, x + w - 2, y + 0.9]);
}

/** Roof water tank: solid and magnetic, but clearly full of water. */
function tank(c: Brush, b: Block) {
  const x = b.x * T,
    y = b.y * T,
    w = b.w * T,
    h = b.h * T;
  box(c, x, y, w, h, 5, "#0f1f5c");
  box(c, x + 1, y + 1, w - 2, h - 2, 4, vertical(c, y, y + h, "#5fd0e0", "#1d5fa8"));
  box(c, x + 6, y + 8, w - 12, h - 15, 5, "#0e2a72");
  box(c, x + 7.2, y + 9.2, w - 14.4, h - 17.4, 4, vertical(c, y + 9, y + h, "#1c4cae", "#1fb8d8"));
  c.save();
  c.beginPath();
  c.roundRect(x + 7.2, y + 9.2, w - 14.4, h - 17.4, 4);
  c.clip();
  c.fillStyle = "#38dcec";
  c.beginPath();
  c.moveTo(x, y + 21);
  for (let i = 0; i <= 8; i++) c.lineTo(x + (i * w) / 8, y + 19.5 + (i % 2) * 1.8);
  c.lineTo(x + w, y + h);
  c.lineTo(x, y + h);
  c.closePath();
  c.fill();
  for (let i = 0; i < 9; i++) dot(c, x + 10 + hash(i, 1) * (w - 20), y + 24 + hash(i, 2) * 14, 0.6 + hash(i, 3), "rgba(255,255,255,.55)");
  c.restore();
  line(c, "rgba(255,255,255,.7)", 1.4, [x + 11, y + 13, x + 11, y + 24]);
  for (const px of [x + 3.4, x + w - 3.4]) for (let i = 0; i < 4; i++) dot(c, px, y + 7 + i * 11, 0.9, "#d2fbff");
  line(c, "#d6fdff", 1.2, [x + 5, y + 1.1, x + w - 5, y + 1.1]);
  glow(c, x + w / 2, y + h / 2, 30, "90,235,255", 0.16);
}

/** All ground, in draw order. Interior dressing goes between the two calls. */
export function terrain(c: Brush, level: Level, x0: number, y0: number, x1: number, y1: number) {
  const near = (s: Span, h = 1) => s.x * T - 40 < x1 && (s.x + s.w) * T + 40 > x0 && s.y * T - 40 < y1 && (s.y + h) * T + 40 > y0;
  const rock = spans(level, (x, y) => stony(tileAt(level, x, y))).filter((s) => near(s));
  if (rock.length) {
    c.save();
    c.beginPath();
    for (const s of rock) {
      // Bleed into the row below so no seam shows between rows.
      const joined = s.y + 1 < level.h && stony(tileAt(level, s.x, s.y + 1)) && stony(tileAt(level, s.x + s.w - 1, s.y + 1));
      c.rect(s.x * T, s.y * T, s.w * T, T + (joined ? 1 : 0));
    }
    c.clip();
    stoneFill(c, x0, y0, x1, y1);
    // The street darkens with depth.
    c.fillStyle = vertical(c, 30 * T, 33 * T, "rgba(20,10,70,0)", "rgba(20,10,70,.55)");
    c.fillRect(x0, 30 * T, x1 - x0, 3 * T + 40);
    c.restore();
    for (const s of rock)
      for (let x = s.x; x < s.x + s.w; x++) {
        if (s.y + 1 < level.h && !isSolid(level, x, s.y + 1)) {
          c.fillStyle = "rgba(20,10,70,.5)";
          c.fillRect(x * T, (s.y + 1) * T - 3, T, 3);
        }
        for (const side of [-1, 1])
          if (x + side >= 0 && x + side < level.w && !isSolid(level, x + side, s.y)) {
            c.fillStyle = side < 0 ? "rgba(160,130,255,.55)" : "rgba(20,10,70,.45)";
            c.fillRect(side < 0 ? x * T : (x + 1) * T - 1.6, s.y * T, 1.6, T);
          }
      }
  }
  for (const b of blocks(level, "M")) if (near(b, b.h)) (b.w === 4 && b.h === 3 && b.y < 18 ? tank : scrap)(c, b);
  for (const s of spans(level, (x, y) => tileAt(level, x, y) === "=")) if (near(s)) island(c, s);
  for (const s of spans(level, (x, y) => tileAt(level, x, y) === "_")) if (near(s)) shelf(c, s);
  // Moss on every stone edge you can stand on.
  const exposed = (x: number, y: number) => stony(tileAt(level, x, y)) && (y === 0 || !isSolid(level, x, y - 1));
  for (const s of spans(level, exposed)) {
    if (!near(s)) continue;
    const inside = INTERIOR.has(tileAt(level, s.x + (s.w >> 1), s.y - 1));
    const seed = s.x * 7 + s.y;
    if (!inside) loops(c, s.x * T, s.y * T + 4, s.w * T, seed + 3);
    moss(c, s.x * T, s.y * T, s.w * T, seed, inside ? 0.5 : 1, !isSolid(level, s.x - 1, s.y), !isSolid(level, s.x + s.w, s.y));
  }
  for (let x = 0; x < level.w; x++)
    for (let y = 0; y < level.h; y++) {
      const ch = tileAt(level, x, y);
      if (ch !== "H" && ch !== "L") continue;
      const from = y;
      while (tileAt(level, x, y + 1) === ch) y++;
      if (near({ x, y: from, w: 1 }, y - from + 1)) ladder(c, x, from, y + 1);
    }
}
