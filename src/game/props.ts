import {
  BONK_SPEED,
  FAN_ACCEL,
  FAN_SOFT_FALL,
  GLIDE_DRAG,
  GLIDE_FALL,
  GLIDE_GRAVITY,
  GLIDE_MIN_SPEED,
  GRAB_REACH,
  GRAVITY,
  PROP_FRICTION,
  SKY_LIMIT,
  SPRING_MIN_SPEED,
  STEP,
  THROW_FORWARD,
  THROW_UP,
} from "./balance";
import {
  bottom,
  centerX,
  clampVelocity,
  EPS,
  isFree,
  moveX,
  moveY,
  overlaps,
  type Box,
  type Surfaces,
} from "./physics";
import { emit, firstTime, fx, type Body, type Game, type Player } from "./state";
import { axis } from "./input";
import { inUpdraft, liftTops } from "./devices";
import { bounces, floatInWater, freeSpot, isBody, springLaunch, traitOf, trySnap } from "./traits";

export const heldBody = (g: Game) =>
  g.player.holding === null ? null : (g.bodies.find((b) => b.id === g.player.holding) ?? null);

/** Surfaces you can stand on that are not tiles: loose bodies, ledges, lifts and the tram roof. */
export function tops(g: Game): Box[] {
  const list: Box[] = g.bodies.filter((b) => !b.held && !b.lifted);
  list.push(...g.level.ledges, ...liftTops(g));
  const tram = tramBox(g);
  if (tram) list.push(tram);
  return list;
}

export function tramBox(g: Game): Box | null {
  const m = g.level.machines.tram;
  if (!m || !g.tram || g.tram.x <= m.hiddenX + 0.01) return null;
  return { x: g.tram.x, y: m.rail - m.height, w: m.length, h: m.height };
}

const approach = (v: number, target: number, rate: number) =>
  v < target ? Math.min(target, v + rate) : Math.max(target, v - rate);

/** Where a held prop rides: centred on top of the player's head. */
export function carryPosition(p: Player, b: Body) {
  return { x: centerX(p) - b.w / 2, y: p.y - b.h + 0.05 };
}

/** Nearest free spot to (cx, bottomY) for a box of this size. */
export function findSpot(g: Game, w: number, h: number, cx: number, bottomY: number) {
  return freeSpot(g, w, h, cx, bottomY);
}

/**
 * Puts a released body at the first free spot among the candidates, then
 * inside the player's own box (always free), then nearby.
 */
export function place(g: Game, b: Body, candidates: { x: number; y: number }[]) {
  const p = g.player;
  const all = [...candidates];
  if (b.w <= p.w + 1e-9 && b.h <= p.h + 1e-9)
    all.push({ x: centerX(p) - b.w / 2, y: bottom(p) - b.h });
  for (const c of all)
    if (isFree(g.level, { ...b, ...c })) {
      b.x = c.x;
      b.y = c.y;
      return;
    }
  const spot = findSpot(g, b.w, b.h, centerX(p), bottom(p));
  if (spot) {
    b.x = spot.x;
    b.y = spot.y;
  }
}

export function release(g: Game) {
  const held = heldBody(g);
  if (!held) return null;
  held.held = false;
  g.player.holding = null;
  place(g, held, [carryPosition(g.player, held)]);
  held.vx = 0;
  held.vy = 0;
  return held;
}

/** The body Q would pick up right now, if any. Shared with the renderer's highlight. */
export function grabTarget(g: Game): Body | null {
  const p = g.player;
  if (g.phase !== "alive" || p.holding !== null || p.climbing || p.zip || p.planted || p.lifted) return null;
  const reach: Box = {
    x: p.facing > 0 ? p.x : p.x - GRAB_REACH,
    y: p.y - 0.1,
    w: p.w + GRAB_REACH,
    h: p.h + 0.3,
  };
  let best: Body | null = null,
    bestDistance = Infinity;
  for (const b of g.bodies) {
    if (b.held || b.lifted || !overlaps(reach, b)) continue;
    // Nearest edge, not nearest centre, so a long flat body is as easy to grab as a crate.
    const nx = Math.max(b.x, Math.min(centerX(p), b.x + b.w));
    const d = Math.hypot(nx - centerX(p), bottom(b) - bottom(p)) + (b.kind === "corpse" ? 0 : 0.05);
    if (d < bestDistance) {
      best = b;
      bestDistance = d;
    }
  }
  return best;
}

export function grabOrThrow(g: Game) {
  const p = g.player,
    held = heldBody(g),
    vertical = axis(g, "up", "down");
  if (held) {
    held.held = false;
    held.grounded = false;
    p.holding = null;
    held.vx = 0;
    held.vy = 0;
    if (vertical > 0) {
      const front = { x: p.facing > 0 ? p.x + p.w + 0.05 : p.x - held.w - 0.05, y: bottom(p) - held.h };
      // In the air, down drops it straight below your feet: how towers get built.
      const below = { x: centerX(p) - held.w / 2, y: bottom(p) + 0.02 };
      place(g, held, !p.grounded && !p.climbing ? [below, front] : [front]);
      emit(g, { type: "throw" });
      return;
    }
    place(g, held, [carryPosition(p, held)]);
    const t = vertical < 0 ? THROW_UP : THROW_FORWARD;
    held.vx = p.facing * t.vx + p.vx * t.carry;
    held.vy = t.vy;
    emit(g, { type: "throw" });
    return;
  }
  const best = grabTarget(g);
  if (!best) return;
  if (best.anchored) fx(g, "clank", centerX(best), best.y + best.h / 2);
  best.held = true;
  best.anchored = false;
  best.launched = false;
  best.vx = 0;
  best.vy = 0;
  p.holding = best.id;
  emit(g, { type: "grab" });
}

/**
 * Moves everything standing on a surface that just moved by dy: the player
 * and any loose bodies, and whatever is stacked on those in turn.
 */
export function carryRiders(g: Game, top: { x: number; w: number }, prevTop: number, dy: number, seen = new Set<number>()) {
  if (!dy) return;
  const p = g.player;
  const on = (b: Box) => Math.abs(bottom(b) - prevTop) < 0.04 && b.x < top.x + top.w - EPS && b.x + b.w > top.x + EPS;
  if (!seen.has(-1) && g.phase !== "twist" && (p.grounded || dy > 0) && !p.climbing && !p.lifted && on(p)) {
    seen.add(-1);
    const moved = { ...p, y: p.y + dy };
    if (isFree(g.level, moved)) {
      p.y = moved.y;
      p.peak = Math.min(p.peak, bottom(p));
      if (dy < 0) p.peak = bottom(p);
    }
  }
  for (const b of g.bodies) {
    if (seen.has(b.id) || b.held || b.lifted || b.anchored || !on(b)) continue;
    seen.add(b.id);
    const prev = b.y;
    if (!isFree(g.level, { ...b, y: b.y + dy })) continue;
    b.y += dy;
    carryRiders(g, b, prev, dy, seen);
  }
}

export function updateBodies(g: Game) {
  const p = g.player,
    alive = g.phase === "alive";
  // Lowest first, so a stack settles from the bottom up in one tick.
  const loose = g.bodies
    .filter((b) => !b.held && !b.lifted)
    .sort((a, b) => bottom(b) - bottom(a) || a.id - b.id);
  const surfaces = tops(g);
  for (const b of loose) {
    if (b.squash) b.squash--;
    if (b.anchored) {
      b.vx = 0;
      b.vy = 0;
      b.grounded = true;
      continue;
    }
    const t = traitOf(b);
    let gravity = GRAVITY * (t?.gravity ?? 1);
    // A thrown flattened body glides like a tray.
    const gliding = !!t?.glides && !b.grounded && Math.abs(b.vx) > GLIDE_MIN_SPEED && b.vy > -2;
    if (gliding) {
      gravity *= GLIDE_GRAVITY;
      b.vx = approach(b.vx, 0, GLIDE_DRAG * STEP);
    }
    const updraft = inUpdraft(g, b);
    if (updraft && t?.airLift) {
      // Light bodies ride the updraft instead of falling.
      b.vy = approach(b.vy, -t.airLift, FAN_ACCEL * STEP);
      b.grounded = false;
    } else {
      b.vy += gravity * STEP;
      if (gliding) b.vy = Math.min(b.vy, GLIDE_FALL);
      if (updraft) b.vy = Math.min(b.vy, FAN_SOFT_FALL);
    }
    if (t) b.vy = Math.min(b.vy, t.maxFall);
    if (b.grounded) b.vx = approach(b.vx, 0, PROP_FRICTION * STEP);
    clampVelocity(b);
    if (moveX(g.level, b, b.vx * STEP)) {
      b.vx *= -0.2;
      trySnap(g, b);
      if (b.anchored) continue;
    }
    const prevBottom = bottom(b),
      prevY = b.y,
      speed = b.vy,
      s: Surfaces = { tops: surfaces };
    const hit = moveY(g.level, b, b.vy * STEP, s);
    if (b.y < SKY_LIMIT) {
      b.y = SKY_LIMIT;
      b.vy = Math.max(0, b.vy);
    }
    b.grounded = hit === "floor";
    if (hit === "floor") {
      const under = isBody(s.landed) ? s.landed : null;
      b.bonked = false;
      if (under && bounces(under) && speed > SPRING_MIN_SPEED && springLaunch(g, under, b, speed)) {
        // Thrown back up.
      } else if (t?.bounces && speed > 7) {
        // Spring-loaded bodies are boingy themselves.
        b.vy = -speed * 0.35;
        b.grounded = false;
        b.squash = 8;
      } else {
        if (speed > 5) {
          b.landed = g.ticks;
          fx(g, "dust", centerX(b), bottom(b));
          if (speed > 9) emit(g, { type: "thud" });
        }
        b.vy = 0;
        b.launched = false;
      }
    } else if (hit === "ceiling") {
      b.vy = 0;
      trySnap(g, b);
    }
    if (!b.grounded && !b.anchored) trySnap(g, b);
    if (b.anchored) continue;
    if (b.y < prevY - 1e-6) carryRiders(g, b, prevY, b.y - prevY);
    floatInWater(g, b);
    // A body dropping onto the android's head.
    if (alive && speed > 2 && !b.bonked && overlaps(b, p) && prevBottom <= p.y + 0.35) {
      b.bonked = true;
      p.bonks.push({ tick: g.ticks, kind: b.kind === "corpse" ? "corpse" : "prop", speed, launched: !!b.launched });
      emit(g, { type: "bonk" });
      if (b.launched && speed < BONK_SPEED && firstTime(g, "sender"))
        emit(g, { type: "speech", who: "you", text: "It came back! Faster next time, and it might really count." });
    }
  }
  const held = heldBody(g);
  if (held) Object.assign(held, carryPosition(p, held));
}

export { BONK_SPEED };
