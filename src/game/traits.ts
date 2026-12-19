import {
  CORPSE_SIZES,
  FLOAT_SINK,
  MAGNET_SNAP,
  PROP_SIZES,
  SPRING_BODY_BOUNCE,
  SPRING_DAMPING,
  SPRING_MIN_SPEED,
  SPRING_SQUASH_TICKS,
  STRANDED_TICKS,
  STRAY_HEIGHT,
  WATER_SURFACE,
} from "./balance";
import { TRAITS, type TraitDef, type TraitId } from "./data/traits";
import { isMagnetic, isPlatform, isSolid, isLadderTop } from "./level/level";
import { bottom, centerX, EPS, isFree, overlaps, type Box } from "./physics";
import { emit, firstTime, fx, type Body, type Game } from "./state";

// The rules every transformed body follows, wherever it is. Machines and
// devices only ever ask what a body can do, through the helpers below.

export const traitOf = (b: Body): TraitDef | null => (b.trait ? TRAITS[b.trait] : null);
export const bounces = (b: Body) => !b.held && !b.lifted && !!traitOf(b)?.bounces;
export const powers = (b: Body) => !b.held && !b.lifted && !!traitOf(b)?.powers;
export const isBody = (o: unknown): o is Body => !!o && typeof o === "object" && "kind" in o && "id" in o;

/** Box size for any body: props by kind, corpses by property, then by pose. */
export function bodySize(b: Pick<Body, "kind" | "pose" | "trait">) {
  if (b.kind !== "corpse") return PROP_SIZES[b.kind];
  if (b.trait && TRAITS[b.trait].size) return TRAITS[b.trait].size!;
  return CORPSE_SIZES[b.pose ?? "flat"];
}

/** Nearest free spot for a box, searching outwards and upwards. */
export function freeSpot(g: Game, w: number, h: number, cx: number, bottomY: number) {
  const steps = [0];
  for (let i = 1; i <= 12; i++) steps.push(i * 0.25, -i * 0.25);
  for (let up = 0; up <= 16; up++)
    for (const dx of steps) {
      const spot = { x: cx - w / 2 + dx, y: bottomY - h - up * 0.25 };
      if (isFree(g.level, { ...spot, w, h })) return spot;
    }
  return null;
}

/** Records a property the first time it turns up. Returns true if it is new. */
export function discover(g: Game, trait: TraitId) {
  if (g.traits[trait]) return false;
  g.traits[trait] = { first: g.attempts };
  return true;
}

/**
 * Gives a corpse a property (or clears it), keeping its feet where they were.
 * Props have no properties: a crate is just a crate.
 */
export function setTrait(g: Game, b: Body, trait: TraitId | undefined, source: string, announce = true) {
  if (b.kind !== "corpse" || b.trait === trait) return false;
  const cx = centerX(b),
    by = bottom(b);
  b.trait = trait;
  b.anchored = false;
  b.launched = false;
  b.stranded = 0;
  const size = bodySize(b);
  b.w = size.w;
  b.h = size.h;
  b.x = cx - b.w / 2;
  b.y = by - b.h;
  if (!b.held && !isFree(g.level, b)) {
    const spot = freeSpot(g, b.w, b.h, cx, by);
    if (spot) Object.assign(b, spot);
  }
  if (trait) {
    const first = discover(g, trait);
    fx(g, trait === "charged" ? "spark" : trait === "balloon" ? "pop" : "dust", cx, by - b.h / 2);
    if (announce) emit(g, { type: "trait", id: b.id, trait, first, source });
    if (first && announce) emit(g, { type: "speech", who: "you", text: TRAITS[trait].firstLine });
  }
  return true;
}

/** Something landed on a spring at this speed: throw it back up. */
export function springLaunch(g: Game, spring: Body, b: Body, speed: number) {
  // A body already in the air off a spring loses height each bounce, so a
  // spring never becomes a perpetual-motion machine.
  const out = b.launched ? speed * SPRING_DAMPING : SPRING_BODY_BOUNCE;
  if (out < SPRING_MIN_SPEED) return false;
  b.vy = -out;
  b.vx *= 0.7;
  b.grounded = false;
  b.launched = true;
  boing(g, spring);
  return true;
}

export function boing(g: Game, spring: Body) {
  spring.squash = SPRING_SQUASH_TICKS;
  fx(g, "boing", centerX(spring), spring.y);
  emit(g, { type: "boing", id: spring.id });
}

/** True when this side of the box is flush against scrap metal. */
function metalBeside(g: Game, b: Box, side: -1 | 1) {
  const col = side < 0 ? Math.floor(b.x - MAGNET_SNAP) : Math.floor(b.x + b.w + MAGNET_SNAP - EPS);
  const r0 = Math.floor(b.y + 0.15),
    r1 = Math.floor(b.y + b.h - 0.15);
  for (let y = r0; y <= r1; y++) if (isMagnetic(g.level, col, y)) return col;
  return null;
}

function metalAbove(g: Game, b: Box) {
  const row = Math.floor(b.y - MAGNET_SNAP);
  for (let x = Math.floor(b.x + 0.1); x <= Math.floor(b.x + b.w - 0.1); x++)
    if (isMagnetic(g.level, x, row)) return row;
  return null;
}

/** Two boxes side by side, close enough for one magnet to hold the other. */
function magnetsTouch(a: Box, b: Box) {
  const vertical = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  if (vertical < 0.3) return false;
  const left = a.x - (b.x + b.w),
    right = b.x - (a.x + a.w);
  return Math.abs(left) <= MAGNET_SNAP || Math.abs(right) <= MAGNET_SNAP;
}

/**
 * Lets go of any stuck magnet that no longer touches scrap metal, directly or through a
 * chain of stuck magnets. A loaded save can hold one whose metal is gone (a level change or
 * an edited save); it then falls instead of hanging in the air. Returns how many let go.
 */
export function releaseLooseMagnets(g: Game) {
  const stuck = g.bodies.filter((b) => b.anchored);
  const held = new Set(stuck.filter((b) => metalBeside(g, b, -1) !== null || metalBeside(g, b, 1) !== null || metalAbove(g, b) !== null));
  for (let grew = true; grew; ) {
    grew = false;
    for (const b of stuck)
      if (!held.has(b) && [...held].some((a) => magnetsTouch(a, b))) {
        held.add(b);
        grew = true;
      }
  }
  let released = 0;
  for (const b of stuck)
    if (!held.has(b)) {
      b.anchored = false;
      b.grounded = false;
      released++;
    }
  return released;
}

/**
 * A magnetized body in the air snaps onto scrap metal beside or above it, or
 * onto the side of another magnetized body that is already stuck. Once stuck
 * it ignores gravity and can be stood on, until somebody grabs it.
 */
export function trySnap(g: Game, b: Body) {
  if (!traitOf(b)?.magnetic || b.anchored || b.held || b.lifted || b.grounded) return false;
  let spot: { x: number; y: number } | null = null;
  for (const side of [-1, 1] as const) {
    const col = metalBeside(g, b, side);
    if (col !== null) {
      spot = { x: side < 0 ? col + 1 : col - b.w, y: b.y };
      break;
    }
  }
  if (!spot) {
    const row = metalAbove(g, b);
    if (row !== null) spot = { x: b.x, y: row + 1 };
  }
  if (!spot)
    for (const a of g.bodies) {
      if (a === b || !a.anchored) continue;
      const vertical = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (vertical < 0.3) continue;
      const left = a.x - (b.x + b.w),
        right = b.x - (a.x + a.w);
      if (left > MAGNET_SNAP || right > MAGNET_SNAP) continue;
      spot = { x: centerX(b) < centerX(a) ? a.x - b.w : a.x + a.w, y: b.y };
      break;
    }
  if (!spot || !isFree(g.level, { ...b, ...spot })) return false;
  Object.assign(b, spot);
  b.anchored = true;
  b.vx = 0;
  b.vy = 0;
  b.launched = false;
  fx(g, "clank", centerX(b), b.y + b.h / 2);
  emit(g, { type: "stick", id: b.id });
  return true;
}

/** Every body floats in the canal, so nothing is lost in it: they become stepping stones. */
export function floatInWater(g: Game, b: Body) {
  const cx = centerX(b);
  const water = g.level.zones.find((z) => z.kind === "canal" && cx >= z.x && cx <= z.x + z.w);
  if (!water) return false;
  const level = WATER_SURFACE + Math.min(FLOAT_SINK, b.h * 0.5);
  if (bottom(b) <= level) return false;
  if (b.vy > 4 && firstTime(g, "float")) emit(g, { type: "speech", who: "you", text: "My old bodies float! Good to know. The warranty never said." });
  if (b.vy > 4) fx(g, "splash", cx, WATER_SURFACE);
  b.y = level - b.h;
  b.vy = 0;
  b.vx *= 0.9;
  b.grounded = true;
  b.launched = false;
  return true;
}

/** Highest thing to stand on straight below a point: a tile, a platform or a ledge. */
function floorBelow(g: Game, x: number, y: number) {
  const col = Math.floor(x);
  for (let row = Math.max(0, Math.floor(y)); row < g.level.h; row++)
    if (isSolid(g.level, col, row) || isPlatform(g.level, col, row) || isLadderTop(g.level, col, row)) return row;
  return g.level.h;
}

/**
 * Bodies the android can't get back on its own: anything hanging in the air
 * (stuck magnets, hovering balloons) well above the nearest thing to stand on.
 */
export function isStray(g: Game, b: Body) {
  if (b.held || b.lifted || b.kind !== "corpse") return false;
  if (b.x + b.w < 0 || b.x > g.level.w || b.y > g.level.h) return true;
  if (!b.anchored && b.trait !== "balloon" && b.y >= 0) return false;
  return floorBelow(g, centerX(b), bottom(b)) - bottom(b) > STRAY_HEIGHT;
}

/** Bas wheels stray bodies back to the yard, by the fence. Returns how many. */
export function fetchStrays(g: Game, only?: Body[]) {
  const strays = only ?? g.bodies.filter((b) => isStray(g, b));
  let x = 77.2;
  for (const b of strays) {
    b.anchored = false;
    b.launched = false;
    b.stranded = 0;
    b.vx = 0;
    b.vy = 0;
    const spot = freeSpot(g, b.w, b.h, x, 30);
    if (spot) Object.assign(b, spot);
    x = x > 78.6 ? 77.2 : x + 0.7;
  }
  if (strays.length) emit(g, { type: "fetched", count: strays.length });
  return strays.length;
}

/** Bodies stuck at the very top of the sky get fetched after a while, without asking. */
export function updateStranded(g: Game) {
  const lost: Body[] = [];
  for (const b of g.bodies) {
    if (b.held || b.lifted) continue;
    if (b.y < 0.5 && !b.grounded) b.stranded = (b.stranded ?? 0) + 1;
    else b.stranded = 0;
    if ((b.stranded ?? 0) >= STRANDED_TICKS || b.x + b.w < -1 || b.x > g.level.w + 1) lost.push(b);
  }
  if (!lost.length) return;
  fetchStrays(g, lost);
  emit(g, { type: "speech", who: "bas", text: lost.length > 1 ? `Got ${lost.length} of you down off the sky. Again.` : "Got one of you down off the sky. Again." });
}

export { overlaps };
