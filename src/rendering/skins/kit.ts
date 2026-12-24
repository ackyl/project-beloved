// Materials that paths alone cannot fake: grain, felt and crackled glaze. Each
// is a small tile made once and laid over whatever has just been painted.
import { hash, mix, T, type Brush } from "../vector";

type Sheet = "felt" | "paper" | "clay" | "glaze";
const SIZE = 384;
const sheets = new Map<Sheet, HTMLCanvasElement>();

function noise(c: CanvasRenderingContext2D, grain: number, strength: number, tall = 1) {
  const image = c.createImageData(SIZE, SIZE);
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++) {
      const n = hash(Math.floor(x / grain), Math.floor(y / (grain * tall)) + grain * 91) - 0.5,
        i = (y * SIZE + x) * 4;
      image.data[i] = image.data[i + 1] = image.data[i + 2] = n > 0 ? 255 : 0;
      image.data[i + 3] = Math.abs(n) * 2 * strength * 255;
    }
  const layer = document.createElement("canvas");
  layer.width = layer.height = SIZE;
  layer.getContext("2d")!.putImageData(image, 0, 0);
  c.drawImage(layer, 0, 0);
}

function make(kind: Sheet) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const c = canvas.getContext("2d")!;
  /** Strokes that wrap round the tile's edges. */
  const wrapped = (draw: () => void) => {
    for (const dx of [-SIZE, 0, SIZE])
      for (const dy of [-SIZE, 0, SIZE]) {
        c.save();
        c.translate(dx, dy);
        draw();
        c.restore();
      }
  };
  if (kind === "felt") {
    noise(c, 1, 0.5);
    noise(c, 2, 0.45);
    wrapped(() => {
      for (let i = 0; i < 620; i++) {
        const x = hash(i, 1) * SIZE,
          y = hash(i, 2) * SIZE,
          a = hash(i, 3) * 6.3;
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(x + Math.cos(a) * 6, y + Math.sin(a) * 6, x + Math.cos(a + 0.8) * 11, y + Math.sin(a + 0.8) * 11);
        c.strokeStyle = i % 2 ? "rgba(255,255,255,.28)" : "rgba(0,0,0,.34)";
        c.lineWidth = 1;
        c.stroke();
      }
    });
  } else if (kind === "paper") {
    noise(c, 1, 0.5);
    noise(c, 3, 0.35);
    noise(c, 2, 0.3, 4);
  } else if (kind === "clay") {
    noise(c, 2, 0.35);
    // Thumbprints: nested, slightly squashed arcs.
    wrapped(() => {
      for (let i = 0; i < 40; i++) {
        const x = hash(i, 11) * SIZE,
          y = hash(i, 12) * SIZE,
          a = hash(i, 13) * 6.3;
        for (let r = 5; r < 30; r += 4.5) {
          c.beginPath();
          c.ellipse(x, y, r, r * 0.7, a, 0.3, mix(2, 4.4, hash(i, r)));
          c.strokeStyle = (r / 4.5) % 2 < 1 ? "rgba(60,14,6,.42)" : "rgba(255,214,190,.34)";
          c.lineWidth = 1.7;
          c.stroke();
        }
      }
    });
  } else {
    // Crackle: a jittered net of hairlines.
    const n = 9,
      step = SIZE / n;
    const at = (i: number, j: number) => {
      const wi = ((i % n) + n) % n,
        wj = ((j % n) + n) % n;
      return [(i + (hash(wi, wj) - 0.5) * 0.9) * step, (j + (hash(wj, wi + 50) - 0.5) * 0.9) * step];
    };
    for (let j = -1; j <= n; j++)
      for (let i = -1; i <= n; i++) {
        const [ax, ay] = at(i, j);
        for (const [di, dj] of [[1, 0], [0, 1]]) {
          if (hash(((i % n) + n) % n + di * 9, ((j % n) + n) % n) < 0.18) continue;
          const [bx, by] = at(i + di, j + dj);
          c.beginPath();
          c.moveTo(ax, ay);
          c.lineTo((ax + bx) / 2 + (hash(i & 7, j & 7) - 0.5) * 9, (ay + by) / 2 + (hash(j & 7, i & 7) - 0.5) * 9);
          c.lineTo(bx, by);
          c.strokeStyle = "rgba(112,86,58,.55)";
          c.lineWidth = 1.1;
          c.stroke();
        }
      }
    noise(c, 2, 0.1);
  }
  return canvas;
}

/** Fills the current clip, or a rectangle, with a texture. `unit` is world units per texel. */
export function texture(c: Brush, kind: Sheet, x0: number, y0: number, x1: number, y1: number, strength: number, unit = 0.36) {
  let sheet = sheets.get(kind);
  if (!sheet) sheets.set(kind, (sheet = make(kind)));
  const pattern = c.createPattern(sheet, "repeat")!;
  pattern.setTransform(new DOMMatrix().scale(unit));
  c.save();
  c.globalAlpha *= strength;
  c.fillStyle = pattern;
  c.fillRect(x0, y0, x1 - x0, y1 - y0);
  c.restore();
}

/** Lays a texture over everything a layer has painted so far, and nothing else. */
export function finish(c: Brush, kind: Sheet, x0: number, y0: number, x1: number, y1: number, strength: number, unit = 0.36) {
  c.save();
  c.globalCompositeOperation = "source-atop";
  texture(c, kind, x0, y0, x1, y1, strength, unit);
  c.restore();
}

export const overlaps = (x: number, reach: number, x0: number, x1: number) => x + reach > x0 && x - reach < x1;

/** Street level in a backdrop layer's own coordinates, for a camera down on the street. */
export const horizon = (depth: number) => 30 * T - 250 * (1 - depth);

/** An arch-topped opening as a path. */
export function arch(c: Brush, x: number, y: number, w: number, h: number) {
  c.beginPath();
  c.moveTo(x - w / 2, y);
  c.lineTo(x - w / 2, y - h + w / 2);
  c.arc(x, y - h + w / 2, w / 2, Math.PI, 0);
  c.lineTo(x + w / 2, y);
  c.closePath();
}

/** Outlines a wobbly polygon, so nothing in a handmade world is quite straight. */
export function rough(c: Brush, points: number[], seed: number, amount: number, step = 9) {
  c.beginPath();
  const n = points.length / 2;
  let k = 0;
  for (let i = 0; i < n; i++) {
    const ax = points[i * 2],
      ay = points[i * 2 + 1],
      bx = points[((i + 1) % n) * 2],
      by = points[((i + 1) % n) * 2 + 1];
    const len = Math.hypot(bx - ax, by - ay),
      cuts = Math.max(1, Math.round(len / step));
    for (let j = 0; j < cuts; j++) {
      const f = j / cuts,
        off = j ? (hash(seed, k) - 0.5) * 2 * amount : 0;
      c.lineTo(ax + (bx - ax) * f + ((by - ay) / (len || 1)) * off, ay + (by - ay) * f - ((bx - ax) / (len || 1)) * off);
      k++;
    }
  }
  c.closePath();
}
