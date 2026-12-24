// Reads the level once and hands every surface to a skin's own painters, then
// stacks the result behind the play: sky, parallax layers, rooms, ground.
import { INTERIOR, isSolid, tileAt, type Decor, type Level } from "../../game/level/level";
import { stillDecor } from "../decor";
import { Layer, type Painter } from "../layers";
import { blocks, spans, type Block, type Span } from "../terrain";
import { T, type Brush } from "../vector";
import type { Backdrop } from "./skin";

export type Edge = Span & { inside: boolean; left: boolean; right: boolean; seed: number };
export type Ground = {
  /** Fills the clip of all stone and brick. Called once per cell. */
  mass(c: Brush, x0: number, y0: number, x1: number, y1: number): void;
  /** Dressing over the mass, still clipped to it. */
  inlay?(c: Brush, x0: number, y0: number, x1: number, y1: number): void;
  /** The top of something you can stand on. `left` and `right` say which ends are open air. */
  edge(c: Brush, e: Edge): void;
  /** Exposed side of a wall, one tile tall. */
  side(c: Brush, x: number, y: number, facing: -1 | 1): void;
  /** Exposed underside, one tile wide. */
  under(c: Brush, x: number, y: number): void;
  ledge(c: Brush, s: Span): void;
  shelf(c: Brush, s: Span): void;
  ladder(c: Brush, x: number, y0: number, y1: number, inside: boolean): void;
  metal(c: Brush, b: Block): void;
  tank(c: Brush, b: Block): void;
};
export type Sight = [x: number, y: number, draw: (c: Brush, x: number, y: number) => void];

const stony = (ch: string) => ch === "#" || ch === "B";

function ground(c: Brush, level: Level, p: Ground, x0: number, y0: number, x1: number, y1: number) {
  const near = (s: Span, h = 1) => s.x * T - 40 < x1 && (s.x + s.w) * T + 40 > x0 && s.y * T - 40 < y1 && (s.y + h) * T + 40 > y0;
  const rock = spans(level, (x, y) => stony(tileAt(level, x, y))).filter((s) => near(s));
  if (rock.length) {
    c.save();
    c.beginPath();
    for (const s of rock) {
      const joined = s.y + 1 < level.h && stony(tileAt(level, s.x, s.y + 1)) && stony(tileAt(level, s.x + s.w - 1, s.y + 1));
      c.rect(s.x * T, s.y * T, s.w * T, T + (joined ? 1 : 0));
    }
    c.clip();
    p.mass(c, x0, y0, x1, y1);
    p.inlay?.(c, x0, y0, x1, y1);
    c.restore();
    for (const s of rock)
      for (let x = s.x; x < s.x + s.w; x++) {
        if (s.y + 1 < level.h && !isSolid(level, x, s.y + 1)) p.under(c, x * T, (s.y + 1) * T);
        for (const side of [-1, 1] as const)
          if (x + side >= 0 && x + side < level.w && !isSolid(level, x + side, s.y)) p.side(c, side < 0 ? x * T : (x + 1) * T, s.y * T, side);
      }
  }
  for (const b of blocks(level, "M")) if (near(b, b.h)) p[b.w === 4 && b.h === 3 && b.y < 18 ? "tank" : "metal"](c, b);
  for (const s of spans(level, (x, y) => tileAt(level, x, y) === "=")) if (near(s)) p.ledge(c, s);
  for (const s of spans(level, (x, y) => tileAt(level, x, y) === "_")) if (near(s)) p.shelf(c, s);
  const exposed = (x: number, y: number) => stony(tileAt(level, x, y)) && (y === 0 || !isSolid(level, x, y - 1));
  const covered = (x: number, y: number) => INTERIOR.has(tileAt(level, x, y - 1));
  for (const inside of [false, true])
    for (const s of spans(level, (x, y) => exposed(x, y) && covered(x, y) === inside)) {
      if (!near(s)) continue;
      p.edge(c, {
        ...s,
        inside,
        left: !isSolid(level, s.x - 1, s.y),
        right: !isSolid(level, s.x + s.w, s.y),
        seed: s.x * 7 + s.y,
      });
    }
  for (let x = 0; x < level.w; x++)
    for (let y = 0; y < level.h; y++) {
      const ch = tileAt(level, x, y);
      if (ch !== "H" && ch !== "L") continue;
      const from = y;
      while (tileAt(level, x, y + 1) === ch) y++;
      if (near({ x, y: from, w: 1 }, y - from + 1)) p.ladder(c, x, from, y + 1, ch === "L");
    }
}

export type Stage = {
  /** Fills the frame, in view coordinates. */
  sky(c: Brush, w: number, h: number, camX: number, camY: number, t: number): void;
  layers: { depth: number; detail?: number; paint: Painter; /** Drawn over the layer, in view coordinates. */ after?(c: Brush, w: number, h: number, camX: number, camY: number, t: number): void }[];
  /** One storey of the walk-up, between these heights in world units. */
  room(c: Brush, x0: number, x1: number, top: number, floor: number, upstairs: boolean): void;
  /** Things that stand behind the action, in tiles. */
  sights: Sight[];
  ground: Ground;
  decor(c: Brush, d: Decor): void;
  /** The shack wall, once the ground is in. */
  shack(c: Brush, x: number, y: number, base: number): void;
  finish?: Painter;
};

export function stage(s: Stage): () => Backdrop {
  return () => {
    const layers = s.layers.map((l) => ({ ...l, layer: new Layer(l.paint, l.detail) }));
    let block: Layer | undefined, owner: Level | undefined;
    const world =
      (level: Level): Painter =>
      (c, x0, y0, x1, y1) => {
        const shown = (d: Decor) => ((d.x + (d.x2 ?? d.x)) / 2) * T + 400 > x0 && ((d.x + (d.x2 ?? d.x)) / 2) * T - 400 < x1;
        if (x1 > 21 * T && x0 < 47 * T && y1 > 18 * T && y0 < 31 * T) {
          c.save();
          c.beginPath();
          c.rect(22 * T, 18 * T, 24 * T, 12 * T);
          c.clip();
          s.room(c, 22 * T, 46 * T, 19 * T, 24 * T, true);
          s.room(c, 22 * T, 46 * T, 25 * T, 30 * T, false);
          c.restore();
        }
        for (const [x, y, draw] of s.sights) if (x * T + 150 > x0 && x * T - 150 < x1 && y * T + 60 > y0 && y * T - 190 < y1) draw(c, x * T, y * T);
        for (const d of level.decor) if (stillDecor.behind.has(d.kind) && shown(d)) s.decor(c, d);
        ground(c, level, s.ground, x0, y0, x1, y1);
        if (x1 > 60 * T && x0 < 75 * T) s.shack(c, 63 * T, 22 * T, 30 * T);
        for (const d of level.decor) if (stillDecor.front.has(d.kind) && shown(d)) s.decor(c, d);
        s.finish?.(c, x0, y0, x1, y1);
      };
    return (c, level, w, h, camX, camY, scale, t) => {
      if (owner !== level) {
        owner = level;
        block = new Layer(world(level));
      }
      s.sky(c, w, h, camX, camY, t);
      for (const { layer, depth, after } of layers) {
        layer.draw(c, camX * depth, camY * depth, w, h, scale);
        after?.(c, w, h, camX, camY, t);
      }
      block!.draw(c, camX, camY, w, h, scale);
    };
  };
}
