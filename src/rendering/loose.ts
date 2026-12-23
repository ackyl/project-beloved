// Limbs and bolts that have come off. Purely for show: they fall, bounce off
// the level and fade, and never touch the simulation or the save.
import { isPlatform, isSolid, type Level } from "../game/level/level";
import { T } from "./vector";
import type { Colors } from "./robot";

export type PartKind = "nearArm" | "farArm" | "nearLeg" | "farLeg" | "bolt";
export type Loose = {
  kind: PartKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  a: number;
  va: number;
  /** Elbow or knee. Flops while it tumbles. */
  bend: number;
  age: number;
  resting: boolean;
  colors: Colors;
};

const GRAVITY = 0.24;
const LIFE = 60 * 14;
const FADE = 60;
const CAP = 48;
const RADIUS = 1.7;

export const fading = (l: Loose) => Math.min(1, ((l.kind === "bolt" ? 150 : LIFE) - l.age) / FADE);

/** One tick for one part. */
export function fall(l: Loose, level: Level) {
  l.age++;
  if (l.resting) return;
  l.vy = Math.min(5, l.vy + GRAVITY);
  const nx = l.x + l.vx;
  if (isSolid(level, Math.floor((nx + Math.sign(l.vx) * RADIUS) / T), Math.floor(l.y / T))) l.vx *= -0.45;
  else l.x = nx;
  const ny = l.y + l.vy,
    col = Math.floor(l.x / T),
    row = Math.floor((ny + RADIUS) / T),
    was = Math.floor((l.y + RADIUS - 0.01) / T);
  if (l.vy < 0 && isSolid(level, col, Math.floor((ny - RADIUS) / T))) l.vy *= -0.3;
  else if (l.vy > 0 && (isSolid(level, col, row) || (row > was && isPlatform(level, col, row)))) {
    l.y = row * T - RADIUS;
    if (l.vy > 0.9) {
      l.vy *= -0.42;
      l.vx *= 0.7;
      l.va *= -0.6;
    } else {
      // Settle lying flat, whichever way is nearer.
      l.vy = 0;
      l.vx *= 0.8;
      l.va = 0;
      const flat = Math.round((l.a - Math.PI / 2) / Math.PI) * Math.PI + Math.PI / 2;
      l.a += (flat - l.a) * 0.3;
      l.bend += (0.25 - l.bend) * 0.2;
      if (Math.abs(flat - l.a) < 0.02 && Math.abs(l.vx) < 0.05) l.resting = true;
    }
  } else l.y = ny;
  l.a += l.va;
  if (l.vy) l.bend += (0.5 + Math.sin(l.age / 3) * 0.7 - l.bend) * 0.15;
}

export class LooseParts {
  parts: Loose[] = [];
  add(p: Omit<Loose, "age" | "resting" | "bend"> & { bend?: number }) {
    const part = { bend: 0.3, ...p, age: 0, resting: false };
    this.parts.push(part);
    if (this.parts.length > CAP) this.parts.shift();
    return part;
  }
  step(level: Level) {
    for (const p of this.parts) fall(p, level);
    this.parts = this.parts.filter((p) => fading(p) > 0);
  }
}
