// Puts the frame together: camera, still layers, then everything that moves.
import { KINDNESS_TICKS, PARTY_TICKS, PIGEON_GATHER_TICKS, SOLAR_TICKS } from "../game/balance";
import { target as useTarget } from "../game/interact";
import type { NeighbourId } from "../game/level/level";
import { bottom, centerX } from "../game/physics";
import { grabTarget } from "../game/props";
import type { Game } from "../game/simulation";
import { Animator } from "./animator";
import { prepare } from "./layers";
import { skin as worn } from "./skins";
import type { Backdrop, Skin } from "./skins/skin";
import { box, clamp, cord, dot, glow, hash, leaf, line, poly, T, TAU, twinkle, type Brush, type Point } from "./vector";

/** Shared with the DOM shell so it can place speech bubbles over the canvas. */
export const view = { camX: 0, camY: 0, w: 1, h: 1 };

const TALK_TICKS = 150;
/** How long a change of skin takes to spread across the frame. */
const WIPE_MS = 520;
/** Time a frame may spend painting the next skin's world while the current one plays on. */
const PREPARE_MS = 5;

export function scene() {
  const cam = { x: 0, y: 0, width: 0, height: 0 };
  const robot = new Animator();
  let skin: Skin = worn(),
    background: Backdrop = skin.backdrop();
  /** Chosen, but still being painted. */
  let next: { skin: Skin; background: Backdrop } | null = null;
  const nowhere = document.createElement("canvas").getContext("2d")!;
  nowhere.canvas.width = nowhere.canvas.height = 1;
  /** The last frame in the old skin, peeled away from the player outwards. */
  let old: { canvas: HTMLCanvasElement; at: number; x: number; y: number } | null = null;
  const talked: Partial<Record<NeighbourId, { count: number; at: number }>> = {};
  /** `scale` is device pixels per world unit. `fixed` holds the camera still, for the menu. */
  return (c: Brush, g: Game, reduced: boolean, scale: number, fixed?: Point) => {
    const w = c.canvas.width / scale,
      h = c.canvas.height / scale,
      t = g.ticks,
      still = reduced ? 0 : t,
      level = g.level,
      p = g.player;
    if (worn() === skin) next = null;
    else if (next?.skin !== worn()) next = { skin: worn(), background: worn().backdrop() };
    const coming = next;
    if (coming && (!cam.width || prepare(PREPARE_MS, () => coming.background(nowhere, level, w, h, view.camX, view.camY, scale, 0)))) {
      ({ skin, background } = coming);
      next = null;
      if (!reduced) {
        const canvas = document.createElement("canvas");
        canvas.width = c.canvas.width;
        canvas.height = c.canvas.height;
        canvas.getContext("2d")!.drawImage(c.canvas, 0, 0);
        old = { canvas, at: 0, x: (centerX(p) * T - view.camX) * scale, y: (bottom(p) * T - 12 - view.camY) * scale };
      }
    }
    const k = skin.tones;
    robot.update(g, reduced);

    // Camera follows the player, or the fresh body while dead.
    const dead = g.phase === "dead" && g.last;
    const focusX = dead ? g.last!.x : centerX(p),
      focusY = dead ? g.last!.y : bottom(p);
    const tx = clamp(focusX * T - w / 2, 0, Math.max(0, level.w * T - w)),
      ty = clamp(focusY * T - h * 0.7, 0, Math.max(0, level.h * T - h));
    if (fixed) Object.assign(cam, fixed);
    else if (cam.width !== w || cam.height !== h || reduced) Object.assign(cam, { x: tx, y: ty, width: w, height: h });
    else {
      cam.x += (tx - cam.x) * 0.16;
      cam.y += (ty - cam.y) * 0.12;
    }
    // Whole device pixels keep the painted layers crisp.
    const camX = Math.round(cam.x * scale) / scale,
      camY = Math.round(cam.y * scale) / scale;
    Object.assign(view, { camX, camY, w, h });
    const seen = (x: number, y: number, r: number) => x + r > camX && x - r < camX + w && y + r > camY && y - r < camY + h;

    background(c, level, w, h, camX, camY, scale, still);
    c.save();
    c.translate(-camX, -camY);

    for (const d of level.decor) {
      const x2 = d.x2 ?? d.x,
        mid = ((d.x + x2) / 2) * T;
      if (seen(mid, d.y * T, Math.abs(x2 - d.x) * 8 + 190)) skin.decor(c, d, still, reduced, g);
    }
    if (g.board.laughing) bunting(c, still, skin);
    skin.machines(c, g, t, reduced);
    for (const n of level.neighbours) {
      const heard = (talked[n.id] ??= { count: g.talks[n.id], at: -999 });
      if (heard.count !== g.talks[n.id]) Object.assign(heard, { count: g.talks[n.id], at: t });
      if (!seen(n.x * T, n.y * T, 60)) continue;
      const dx = centerX(p) - n.x;
      skin.neighbour(c, n.id, n.x * T, n.y * T, {
        t: still,
        look: Math.abs(dx) < 9 ? (dx < 0 ? -1 : 1) : n.id === "bas" || n.id === "juniper" ? 1 : -1,
        talk: reduced || t < heard.at ? 0 : clamp(1 - (t - heard.at) / TALK_TICKS),
      });
    }

    // Link the prompt to the exact E target in a busy room.
    const use = useTarget(g);
    if (use && use.kind !== "crumbs") {
      const x = use.x * T,
        y = use.y * T - (use.kind === "deathBoard" ? 64 : use.kind === "serviceStation" ? 58 : use.kind === "neighbour" ? 44 : 40) + Math.sin(still / 10) * 1.4;
      glow(c, x, y + 3, 14, k.aura, 0.4);
      poly(c, k.ink, [x - 6.4, y - 1.4, x + 6.4, y - 1.4, x, y + 8.4]);
      poly(c, k.accent, [x - 4.4, y - 0.2, x + 4.4, y - 0.2, x, y + 6.2]);
    }

    // Props and bodies, then the player, then the carried thing on its head.
    const held = p.holding;
    const drawThing = (b: Game["bodies"][number], dx = 0, dy = 0) => {
      const x = (b.x + b.w / 2) * T + dx,
        y = (b.y + b.h) * T + dy;
      if (!seen(x, y, 48)) return;
      if (b.kind !== "corpse") return skin.prop(c, b.kind, x - (b.w * T) / 2, y - b.h * T, b.w * T, b.h * T);
      const age = b.landed === undefined ? 99 : t - b.landed;
      const squash = age < 9 && !reduced ? Math.sin((1 - age / 9) * Math.PI) * 0.12 : 0;
      c.save();
      c.translate(x, y);
      c.scale(1 + squash, 1 - squash);
      skin.body(c, 0, 0, b, t, reduced, robot.slackOf(b));
      c.restore();
    };
    for (const b of g.bodies) if (b.id !== held || g.phase !== "alive") drawThing(b);
    robot.drawLoose(c, g, skin);
    const target = grabTarget(g);
    if (target) corners(c, target.x * T - 3, target.y * T - 3, (target.x + target.w) * T + 3, (target.y + target.h) * T + 2, still, skin);

    const px = centerX(p) * T,
      py = bottom(p) * T;
    if (g.phase === "alive") {
      if (p.heat > 0) glow(c, px, py - 11, 30, "255,190,90", Math.min(0.8, p.heat / SOLAR_TICKS));
      if (p.grounded) dot(c, px, py + 0.3, 8.5, "rgba(8,8,14,.32)", 1.5);
      glow(c, px, py - 12, 26, k.aura, k.auraStrength);
      if (p.pigeons && p.pigeons <= PIGEON_GATHER_TICKS) pigeons(c, p.pigeons, px, py, t, reduced, skin);
      robot.player(c, g, reduced, skin);
      extras(c, g, px, py, t, reduced, skin);
      robot.stars(c, g);
    } else if (g.phase === "printing") {
      glow(c, px, py - 13, 40, k.aura, 0.75);
      robot.player(c, g, reduced, skin);
    }
    if (g.phase === "alive" && held !== null) {
      const b = g.bodies.find((b) => b.id === held),
        o = robot.carryOffset(g, skin);
      if (b) drawThing(b, o.x, o.y);
    }
    effects(c, g, t, reduced, skin);
    if (dead && g.phaseTicks < 40 && !reduced) sparks(c, g, skin);
    if (!reduced) skin.air(c, camX, camY, w, h, t);
    c.restore();
    if (g.party && g.party < PARTY_TICKS && !reduced) confetti(c, w, h, t, k.cloth);
    if (old) old = peel(c, old, k.accent, scale);
  };
}

/** Gold brackets round the thing Grab would pick up. */
function corners(c: Brush, x0: number, y0: number, x1: number, y1: number, t: number, skin: Skin) {
  const s = 3.6 + Math.sin(t / 9) * 0.4;
  for (const [w, col] of [[2.6, skin.tones.ink], [1.3, skin.tones.accent]] as const)
    for (const [x, y, dx, dy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) line(c, col, w, [x + dx * s, y, x, y, x, y + dy * s]);
}

/** What the current predicament adds to the android. */
function extras(c: Brush, g: Game, x: number, y: number, t: number, reduced: boolean, skin: Skin) {
  const p = g.player;
  if (p.zip) {
    line(c, skin.tones.ink, 2.6, [x - 6, y - 21, x + 6, y - 21]);
    line(c, skin.tones.metal, 1.3, [x - 6, y - 21, x + 6, y - 21]);
  }
  if (p.planted) {
    const grow = Math.min(1, p.planted / 150);
    for (const [a, len] of [[-2.5, 9], [-2, 12], [-1.57, 14], [-1.1, 12], [-0.6, 9]]) leaf(c, x, y - 24, len * grow, a, skin.tones.leaf[a < -1.6 ? 1 : 0], 0.4);
    if (grow === 1) twinkle(c, x + 8, y - 34, 3, "#fff3b0");
  }
  if (p.damp > 0 && !reduced)
    for (let i = 0; i < 3; i++) {
      const k = (t / 24 + i / 3) % 1;
      dot(c, x - 5 + i * 5, y - 24 + k * 20, 0.8, skin.tones.drop, 1.4);
    }
  if (p.pigeons > PIGEON_GATHER_TICKS) pigeons(c, p.pigeons, x, y, t, reduced, skin);
  if (g.kindness > 0) {
    const gone = KINDNESS_TICKS - g.kindness;
    for (let i = 0; i < Math.min(8, Math.ceil(gone / 5)); i++) {
      const drop = Math.max(0, 60 - Math.max(0, gone * 2 - i * 10)),
        by = y - 24 - i * 3.6 - drop;
      c.beginPath();
      c.arc(x, by, 5, 0, Math.PI);
      c.closePath();
      c.fillStyle = skin.tones.ink;
      c.fill();
      c.beginPath();
      c.arc(x, by + 0.3, 4.2, 0, Math.PI);
      c.closePath();
      c.fillStyle = skin.tones.bowl[i % 2];
      c.fill();
    }
  }
}

function pigeons(c: Brush, ticks: number, x: number, y: number, t: number, reduced: boolean, skin: Skin) {
  const lifting = ticks > PIGEON_GATHER_TICKS,
    bird = skin.tones.bird,
    n = lifting ? 6 : Math.min(6, Math.floor(ticks / 14) + 1);
  for (let i = 0; i < n; i++) {
    const side = i % 2 ? 1 : -1;
    const bx = lifting ? x - 16 + i * 6.4 : x + side * (9 + i * 2.6),
      peck = !lifting && !reduced ? Math.max(0, Math.sin(t / 6 + i * 2)) * 1.4 : 0,
      by = lifting ? y - 32 - (i % 2) * 5 + Math.sin(t / 5 + i) * 1.4 : y - 3.4;
    if (lifting) line(c, "rgba(255,244,220,.7)", 0.5, [bx, by + 2, x + (i - 2.5) * 1.6, y - 20]);
    c.save();
    c.translate(bx, by);
    c.scale(lifting ? 1 : -side, 1);
    poly(c, bird.dark, [-3, 0, -7, -1.4, -6.4, 1.2]);
    dot(c, 0, 0, 3.6, bird.body, 2.6);
    dot(c, 3, -2.4 + peck, 1.9, bird.head);
    dot(c, 3.5, -2.8 + peck, 0.45, skin.tones.ink);
    poly(c, bird.beak, [4.6, -2.6 + peck, 6.4, -2 + peck, 4.6, -1.6 + peck]);
    if (lifting) {
      const flap = reduced ? -0.6 : Math.sin(t / 2 + i) * 0.9;
      leaf(c, -0.4, -1, 8, -2 + flap, bird.wing, 0.36);
    } else leaf(c, 1.6, -0.6, 5.4, 2.9, bird.dark, 0.4);
    c.restore();
  }
}

/** Dust, boings, sparks, clanks, pops and splashes, each short-lived. */
function effects(c: Brush, g: Game, t: number, reduced: boolean, skin: Skin) {
  c.lineCap = "round";
  for (const f of g.fx) {
    const age = t - f.tick;
    if (age > 24 || age < 0) continue;
    const x = f.x * T,
      y = f.y * T,
      k = reduced ? 0.5 : age / 24,
      out = 1 - (1 - k) ** 2;
    c.globalAlpha = 1 - k;
    switch (f.kind) {
      case "dust":
        for (const i of [-2, -1, 1, 2]) dot(c, x + i * (3 + out * 6), y - 1.4 - out * 3, 1.4 + out * 1.8, skin.tones.dust);
        break;
      case "boing":
        for (const r of [0, 0.35]) {
          const q = clamp(out - r);
          c.beginPath();
          c.ellipse(x, y - 4 - q * 10, 5 + q * 12, 1.6 + q * 3, 0, 0, TAU);
          c.strokeStyle = r ? skin.tones.accent : "#ffffff";
          c.lineWidth = 1.3;
          c.stroke();
        }
        break;
      case "spark":
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * TAU + f.tick,
            d = 3 + out * 13;
          line(c, skin.tones.spark[i % 2], 1.1, [x + Math.cos(a) * d, y + Math.sin(a) * d, x + Math.cos(a + 0.2) * (d + 3.4), y + Math.sin(a + 0.2) * (d + 3.4)]);
        }
        break;
      case "clank":
        twinkle(c, x, y - 2, 3 + out * 7, "#ffffff");
        for (const s of [-1, 1]) line(c, skin.tones.accent, 1.1, [x + s * (5 + out * 7), y, x + s * (8 + out * 7), y]);
        break;
      case "pop":
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * TAU;
          dot(c, x + Math.cos(a) * (4 + out * 16), y + Math.sin(a) * (4 + out * 16), 1.8 * (1 - k * 0.6), skin.tones.cloth[i % skin.tones.cloth.length]);
        }
        break;
      case "splash":
        for (let i = -3; i <= 3; i++) dot(c, x + i * 3.6 * (0.4 + out), y - 11 * Math.sin(Math.PI * k) * (1 - Math.abs(i) * 0.16), 1.3, skin.tones.drop, 1.9);
        break;
    }
    c.globalAlpha = 1;
  }
}

/** A ring of light and embers where it happened. */
function sparks(c: Brush, g: Game, skin: Skin) {
  const x = g.last!.x * T,
    y = (g.last!.y - 0.6) * T,
    k = g.phaseTicks / 40,
    out = 1 - (1 - k) ** 3;
  c.globalAlpha = 1 - k;
  c.beginPath();
  c.arc(x, y, 6 + out * 34, 0, TAU);
  c.strokeStyle = skin.tones.ring;
  c.lineWidth = 3 * (1 - k) + 0.3;
  c.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU + g.last!.attempt,
      d = out * (22 + (i % 4) * 8);
    twinkle(c, x + Math.cos(a) * d, y + Math.sin(a) * d - out * 6, 3.4 * (1 - k * 0.5), skin.tones.embers[i % 3]);
  }
  c.globalAlpha = 1;
}

/** Bunting across the roof once the block has thrown its party. */
function bunting(c: Brush, t: number, skin: Skin) {
  const x1 = 22.5 * T,
    x2 = 45.5 * T,
    y = 14.6 * T;
  cord(c, skin.tones.cord, 1, x1, y, x2, y, 8);
  for (let i = 1; i < 18; i++) {
    const f = i / 18,
      x = x1 + (x2 - x1) * f,
      py = y + 32 * f * (1 - f),
      s = Math.sin(t / 25 + i) * 1.2;
    poly(c, skin.tones.cloth[i % skin.tones.cloth.length], [x - 4, py, x + 4, py, x + s, py + 9]);
  }
}

/** Confetti, spread by index so it never repeats in stripes. */
function confetti(c: Brush, w: number, h: number, t: number, colors: string[]) {
  for (let i = 0; i < 60; i++) {
    c.save();
    c.translate((hash(i, 3) * w + Math.sin(t / 30 + i) * 12 + w) % w, (hash(i, 9) * h + t * (0.5 + hash(i, 5) * 0.6)) % h);
    c.rotate(t / 14 + i);
    c.scale(1, Math.cos(t / 9 + i));
    box(c, -1.4, -1, 2.8, 2, 0.5, colors[i % colors.length]);
    c.restore();
  }
}

/** Shows the new skin through a widening circle. Runs on real time, so play never waits for it. */
function peel<O extends { canvas: HTMLCanvasElement; at: number; x: number; y: number }>(c: Brush, old: O, rim: string, scale: number): O | null {
  const now = performance.now();
  old.at ||= now;
  const k = (now - old.at) / WIPE_MS,
    { width, height } = c.canvas;
  if (k >= 1 || old.canvas.width !== width || old.canvas.height !== height) return null;
  const r = k * k * (3 - 2 * k) * Math.hypot(Math.max(old.x, width - old.x), Math.max(old.y, height - old.y));
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.beginPath();
  c.rect(0, 0, width, height);
  c.arc(old.x, old.y, r, 0, TAU, true);
  c.clip();
  c.drawImage(old.canvas, 0, 0);
  c.beginPath();
  c.arc(old.x, old.y, r, 0, TAU);
  c.strokeStyle = rim;
  c.lineWidth = 5 * scale;
  c.stroke();
  c.restore();
  return old;
}
