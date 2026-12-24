// Still scenery is painted once into fixed-size cells at screen resolution, and
// only the cells in view are kept. The world stays sharp at any window size
// without ever holding one enormous canvas.
import type { Brush } from "./vector";

const CELL = 512;

/** Paints everything that touches the given world rectangle. */
export type Painter = (c: Brush, x0: number, y0: number, x1: number, y1: number) => void;

/** While preparing, painting stops at `until` and whatever is missing is left for the next frame. */
const pace = { until: Infinity, behind: false };

/** Runs `draw` for its painting alone, for about `ms`. True once nothing it needs is missing. */
export function prepare(ms: number, draw: () => void) {
  pace.until = performance.now() + ms;
  pace.behind = false;
  try {
    draw();
  } finally {
    pace.until = Infinity;
  }
  return !pace.behind;
}

export class Layer {
  private cells = new Map<string, { canvas: HTMLCanvasElement; used: number }>();
  private scale = 0;
  private frame = 0;
  constructor(
    private readonly paint: Painter,
    /** Distant layers can be painted at a fraction of the resolution: it reads as haze. */
    private readonly detail = 1,
  ) {}

  private cell(i: number, j: number) {
    const key = i + "," + j;
    let cell = this.cells.get(key);
    if (!cell) {
      if (performance.now() > pace.until) {
        pace.behind = true;
        return null;
      }
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = CELL;
      const c = canvas.getContext("2d")!,
        s = this.scale * this.detail,
        size = CELL / s;
      c.setTransform(s, 0, 0, s, -i * CELL, -j * CELL);
      this.paint(c, i * size, j * size, (i + 1) * size, (j + 1) * size);
      cell = { canvas, used: this.frame };
      this.cells.set(key, cell);
    }
    cell.used = this.frame;
    return cell.canvas;
  }

  /** Draws the view whose top left is (x, y). `scale` is device pixels per world unit. */
  draw(c: Brush, x: number, y: number, w: number, h: number, scale: number) {
    if (scale !== this.scale) {
      this.cells.clear();
      this.scale = scale;
    }
    this.frame++;
    const size = CELL / this.detail,
      px = Math.round(x * scale),
      py = Math.round(y * scale);
    const i0 = Math.floor(px / size),
      i1 = Math.floor((px + w * scale) / size),
      j0 = Math.floor(py / size),
      j1 = Math.floor((py + h * scale) / size);
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const cell = this.cell(i, j);
        if (cell) c.drawImage(cell, i * size - px, j * size - py, size, size);
      }
    c.restore();
    if (pace.until < Infinity) return;
    // Paint at most one cell ahead of the camera each frame, and forget the stale ones.
    const ahead: [number, number][] = [];
    for (let j = j0; j <= j1; j++) ahead.push([i1 + 1, j], [i0 - 1, j]);
    const next = ahead.find(([i, j]) => !this.cells.has(i + "," + j));
    if (next) this.cell(...next);
    else for (const [i, j] of ahead) this.cell(i, j);
    for (const [key, cell] of this.cells) if (this.frame - cell.used > 240) this.cells.delete(key);
  }
}
