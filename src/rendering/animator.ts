// Turns what the game says about the player into a pose, every tick. Owns the
// bits that need memory: stride phase, blends, springs, the scarf, and the arm
// that comes off when it is hit too hard.
import { JUMP_SPEED, PIGEON_GATHER_TICKS, PRINT_TICKS, WALK_SPEED } from "../game/balance";
import { bottom, centerX } from "../game/physics";
import type { Body, Game } from "../game/state";
import { fading, LooseParts, type Loose, type PartKind } from "./loose";
import * as clip from "./rig";
import { solve, Spring, type Pose } from "./rig";
import { bodyColors, ivory, partsLost, type Face, type Slack } from "./robot";
import type { Skin, Stance } from "./skins/skin";
import { clamp, dot, glow, hash, line, mix, smooth, T, TAU, type Brush, type Point } from "./vector";

/** Falls this long (in tiles) knock an arm off without being fatal. */
const JOLT = 4.6;
const ARM_AWAY = 46;
const ARM_BACK = 16;
const THROW = 20;
const USE = 24;
const LAND = 13;
const PICKUP = 9;
const SCARF = 6;
const SCARF_LINK = 2.1;

const STANCE: Record<string, Stance> = { ground: "ground", land: "ground", air: "air", climb: "climb", hang: "hang", dangle: "hang", plant: "plant" };
type Clip = "ground" | "air" | "climb" | "hang" | "dangle" | "plant" | "land";
/** How fast each clip takes over, as a share of the gap closed per tick. */
const RATE: Record<Clip, number> = { ground: 0.42, air: 0.34, climb: 0.4, hang: 0.3, dangle: 0.22, plant: 0.16, land: 0.6 };

export class Animator {
  readonly loose = new LooseParts();
  private game: Game | null = null;
  private tick = 0;
  private pose: Pose = clip.idle(0);
  private phase = 0;
  private climb = 0;
  private turn = 1;
  private last: Point = { x: 0, y: 0 };
  private speed: Point = { x: 0, y: 0 };
  private sprout = new Spring(0, 0.16, 0.86);
  private headLag = new Spring(0, 0.2, 0.7);
  private swing = new Spring(0, 0.05, 0.94);
  private scarf: (Point & { px: number; py: number })[] = [];
  private airborne = false;
  private running = false;
  /** Ticks since the current clip, or gait, took over. */
  private held = 0;
  private clip = "";
  private stance: Stance = "ground";
  private top = 0;
  private landAt = -99;
  private landHard = 0;
  private throwAt = -99;
  private useAt = -99;
  private holdAt = -99;
  private holding: number | null = null;
  private carriedFrom = 0;
  private bonkAt = -99;
  private useMark = "";
  private deaths = 0;
  private arm: { part: Loose; since: number } | null = null;
  private slack = new Map<number, { dangle: number; spring: Spring; vx: number }>();

  /** Catches up with the simulation. Safe to call any number of times per tick. */
  update(g: Game, reduced: boolean) {
    const jumped = this.game !== g || g.ticks < this.tick || g.ticks - this.tick > 30;
    if (jumped) this.reset(g);
    const steps = g.ticks - this.tick;
    this.tick = g.ticks;
    if (!steps) return;
    this.watch(g, reduced);
    const p = this.foot(g);
    const d = { x: (p.x - this.last.x) / steps, y: (p.y - this.last.y) / steps };
    // A respawn is a jump cut, not a sprint.
    if (Math.hypot(d.x, d.y) > 40) this.settle(p);
    else {
      for (let i = steps - 1; i >= 0; i--)
        this.step(g, { x: p.x - d.x * i, y: p.y - d.y * i }, d, g.ticks - i, reduced);
    }
    this.last = p;
  }

  private foot = (g: Game): Point => ({ x: centerX(g.player) * T, y: bottom(g.player) * T });

  private reset(g: Game) {
    this.game = g;
    this.tick = g.ticks;
    this.loose.parts = [];
    this.arm = null;
    this.slack.clear();
    this.deaths = g.attempts;
    this.holding = g.player.holding;
    this.useMark = this.mark(g);
    this.turn = g.player.facing;
    this.pose = clip.idle(g.ticks);
    this.bonkAt = this.landAt = this.throwAt = this.useAt = this.holdAt = -99;
    this.settle(this.foot(g));
  }

  private settle(p: Point) {
    this.last = p;
    this.speed = { x: 0, y: 0 };
    this.airborne = false;
    this.top = p.y;
    this.sprout.reset();
    this.headLag.reset();
    this.swing.reset();
    this.scarf = Array.from({ length: SCARF }, (_, i) => {
      const x = p.x - this.turn * i * SCARF_LINK * 0.6,
        y = p.y - 13 + i * SCARF_LINK * 0.8;
      return { x, y, px: x, py: y };
    });
  }

  private mark = (g: Game) => Object.values(g.talks).join() + "|" + (g.vending?.shakes ?? 0) + (g.crane?.phase === "idle" ? "i" : "r") + (g.compactor?.phase ?? "");

  /** Notices one-off moments by comparing with the last tick seen. */
  private watch(g: Game, reduced: boolean) {
    const p = g.player,
      t = g.ticks;
    if (p.holding !== this.holding) {
      if (p.holding !== null) {
        this.holdAt = t;
        this.carriedFrom = p.facing * 11;
        this.recall();
      } else if (g.phase === "alive") this.throwAt = t;
      this.holding = p.holding;
    }
    const mark = this.mark(g);
    if (mark !== this.useMark) {
      if (Object.values(g.talks).join() !== this.useMark.split("|")[0] || (g.vending?.shakes && g.phase === "alive")) this.useAt = t;
      this.useMark = mark;
    }
    const bonk = p.bonks.at(-1);
    if (bonk && bonk.tick > this.bonkAt) {
      this.bonkAt = bonk.tick;
      if (g.phase === "alive" && !reduced) this.popArm(p.facing * -1.4);
    }
    if (g.attempts !== this.deaths) {
      if (g.attempts > this.deaths && g.last && !reduced) this.burst(g);
      this.deaths = g.attempts;
      this.arm = null;
    }
  }

  /** Limbs leave from wherever the skeleton had them at the moment it died. */
  private burst(g: Game) {
    const body = g.bodies.find((b) => b.id === g.last!.corpse);
    if (!body) return;
    const colors = bodyColors(body),
      at = this.last,
      s = solve(this.pose),
      seed = g.last!.attempt;
    const throwOff = (kind: PartKind, from: Point, a: number, i: number) => {
      const side = hash(seed, i + 20) - 0.5;
      this.loose.add({
        kind, colors, a, bend: 0.8,
        x: at.x + from.x * this.turn, y: at.y + from.y,
        vx: side * 4.4 + this.speed.x * 0.35, vy: -2.4 - hash(seed, i + 30) * 2.4,
        va: (hash(seed, i + 40) - 0.5) * 0.7,
      });
    };
    let i = 0;
    for (const kind of partsLost(body)) {
      const arm = kind.endsWith("Arm"),
        side = kind.startsWith("near") ? "near" : "far";
      throwOff(kind, arm ? s.arms[side].elbow : s.legs[side].knee, arm ? -this.pose[`${side}Arm`] : -this.pose[`${side}Leg`], i++);
    }
    for (let j = 0; j < 7; j++) throwOff("bolt", s.chest, j, i + j + 3);
  }

  /** Knocks the near arm loose. It finds its own way home. */
  private popArm(vx: number) {
    if (this.arm || this.holding !== null) return;
    const s = solve(this.pose);
    const part = this.loose.add({
      kind: "nearArm", colors: ivory, a: -this.pose.nearArm * this.turn,
      x: this.last.x + s.arms.near.elbow.x * this.turn, y: this.last.y + s.arms.near.elbow.y,
      vx, vy: -3.2, va: vx > 0 ? 0.32 : -0.32,
    });
    this.arm = { part, since: this.tick };
  }
  private recall() {
    if (this.arm) this.loose.parts = this.loose.parts.filter((p) => p !== this.arm!.part);
    this.arm = null;
  }

  private step(g: Game, at: Point, d: Point, t: number, reduced: boolean) {
    const p = g.player;
    const push = { x: d.x - this.speed.x, y: d.y - this.speed.y };
    this.speed = d;
    this.turn += clamp(p.facing - this.turn, -0.34, 0.34);

    // Bodies' limbs lag behind however the body is moving.
    const seen = new Set<number>();
    for (const b of g.bodies) {
      if (b.kind !== "corpse") continue;
      const loose = b.held || b.lifted || !b.grounded;
      let s = this.slack.get(b.id);
      if (!s) {
        if (!loose) continue;
        this.slack.set(b.id, (s = { dangle: 0, spring: new Spring(0, 0.045, 0.95), vx: 0 }));
      }
      seen.add(b.id);
      const vx = b.held ? d.x : b.vx * (T / 60);
      s.dangle += ((loose && !b.anchored ? 1 : 0) - s.dangle) * 0.16;
      s.spring.step(0, clamp((s.vx - vx) * 0.09, -0.2, 0.2));
      s.vx = vx;
      if (!loose && s.dangle < 0.01 && Math.abs(s.spring.v) < 0.001) this.slack.delete(b.id);
    }
    for (const id of this.slack.keys()) if (!seen.has(id)) this.slack.delete(id);
    this.loose.step(g.level);
    if (this.arm) {
      const age = t - this.arm.since;
      if (age > ARM_AWAY) this.homeArm(at, (age - ARM_AWAY) / ARM_BACK);
      else this.arm.part.age = 0;
    }
    if (g.phase !== "alive") return;

    // Landings, measured from the top of the arc.
    const hung = !!(p.zip || p.climbing || g.crane?.player || p.pigeons > PIGEON_GATHER_TICKS);
    const air = !p.grounded && !hung && !p.planted;
    if (air) this.top = this.airborne ? Math.min(this.top, at.y) : at.y;
    else if (this.airborne && p.grounded) {
      const fell = (at.y - this.top) / T;
      this.landAt = t;
      this.landHard = clamp(fell / 5, 0.25, 1);
      if (fell > JOLT && !reduced) this.popArm(this.turn * -1.6);
    }
    this.airborne = air;

    const [name, target] = this.choose(g, d, t);
    // Ease into a clip, then follow it exactly, so a planted foot never lags behind its stride.
    this.stance = STANCE[name];
    const key = name + this.running;
    this.held = key === this.clip ? this.held + 1 : 0;
    this.clip = key;
    const k = reduced && name === "ground" ? 1 : Math.min(1, RATE[name] + this.held * 0.05);
    this.pose = clip.blend(this.pose, target, k);
    if (name === "ground" || name === "land") this.pose = clip.ground(this.pose, this.running ? target : undefined);

    if (reduced) {
      this.sprout.reset();
      this.headLag.reset();
    } else {
      const ahead = d.x * this.turn;
      this.sprout.step(clamp(-ahead * 0.22, -0.7, 0.7) + clamp(d.y * 0.05, -0.3, 0.3), clamp(-push.x * this.turn * 0.16, -0.2, 0.2) + (t - this.landAt === 1 ? 0.22 * this.landHard : 0));
      this.headLag.step(0, clamp(push.y * 0.012 - push.x * this.turn * 0.02, -0.06, 0.06));
      this.swing.step(0, clamp(-push.x * this.turn * 0.05, -0.1, 0.1));
      if (t - this.bonkAt < 30) this.headLag.step(Math.sin((t - this.bonkAt) / 2) * 0.16);
    }
    this.trail(at, t, reduced);
  }

  /** The clip for right now, with arm work layered on top. */
  private choose(g: Game, d: Point, t: number): [Clip, Pose] {
    const p = g.player;
    this.running = false;
    if (p.planted) return ["plant", clip.planted(t)];
    if (g.crane?.player) return ["dangle", clip.dangling(t)];
    if (p.zip) return ["hang", clip.hanging(clamp(-d.x * this.turn * 0.12, -0.7, 0.7) + this.swing.x, t)];
    if (p.pigeons > PIGEON_GATHER_TICKS) return ["dangle", clip.dangling(t)];
    if (p.climbing) {
      this.climb += Math.abs(d.y) / 17;
      return ["climb", clip.climbing(this.climb)];
    }
    let name: Clip = "ground",
      pose: Pose;
    const effort = clamp(Math.abs(d.x) / ((WALK_SPEED * T) / 60));
    if (!p.grounded) {
      name = "air";
      pose = clip.airborne(p.vy / JUMP_SPEED, t);
    } else if (effort > 0.06) {
      this.running = true;
      this.phase += (d.x * this.turn) / clip.cycleLength(effort);
      pose = clip.run(this.phase, effort);
      const since = t - this.landAt;
      if (since < 6) pose = { ...pose, hipY: pose.hipY + (6 - since) * 0.2 * this.landHard };
    } else {
      const since = t - this.landAt;
      if (since < LAND) {
        name = "land";
        pose = clip.landing(Math.pow(1 - since / LAND, 1.6) * this.landHard);
      } else pose = clip.fidget(p.idleTicks > 170 && !p.pigeons && !p.heat && !p.damp && this.holding === null ? p.idleTicks : Math.min(p.idleTicks, 170));
      if (p.heat > 20 || p.damp > 20) pose = { ...pose, head: pose.head - 0.15 + Math.sin(t * 1.7) * 0.03, lean: pose.lean + Math.sin(t * 2.1) * 0.015 };
    }
    if (p.holding !== null) pose = clip.carrying(pose, Math.sin(t / 9));
    else if (t - this.throwAt < THROW) pose = clip.throwing(pose, (t - this.throwAt) / THROW);
    else if (t - this.useAt < USE) pose = clip.using(pose, (t - this.useAt) / USE);
    return [name, pose];
  }

  /** Verlet scarf, pinned at the neck. */
  private trail(at: Point, t: number, reduced: boolean) {
    const s = solve(this.pose);
    const pin = { x: at.x + (s.neck.x - 1.7) * this.turn, y: at.y + s.neck.y + 0.7 };
    const chain = this.scarf;
    chain[0].x = pin.x;
    chain[0].y = pin.y;
    for (let i = 1; i < chain.length; i++) {
      const n = chain[i],
        vx = (n.x - n.px) * 0.86,
        vy = (n.y - n.py) * 0.86;
      n.px = n.x;
      n.py = n.y;
      const breeze = reduced ? 0 : Math.sin(t / 15 - i * 0.8) * 0.035;
      n.x += vx - this.turn * 0.05 + breeze;
      n.y += vy + 0.11 + breeze;
    }
    for (let pass = 0; pass < 3; pass++)
      for (let i = 1; i < chain.length; i++) {
        const a = chain[i - 1],
          b = chain[i],
          dx = b.x - a.x,
          dy = b.y - a.y,
          len = Math.hypot(dx, dy) || 1,
          fix = (len - SCARF_LINK) / len;
        const share = i === 1 ? 1 : 0.5;
        b.x -= dx * fix * share;
        b.y -= dy * fix * share;
        if (i > 1) {
          a.x += dx * fix * 0.5;
          a.y += dy * fix * 0.5;
        }
      }
    for (const n of chain) n.y = Math.min(n.y, at.y + (this.airborne ? 40 : -0.8));
  }

  private homeArm(at: Point, k: number) {
    const { part } = this.arm!;
    const s = solve(this.pose).arms.near;
    const to = { x: at.x + s.elbow.x * this.turn, y: at.y + s.elbow.y };
    const pull = smooth(k) * 0.55 + 0.08;
    part.resting = true;
    part.age = 0;
    part.x = mix(part.x, to.x, pull);
    part.y = mix(part.y, to.y, pull);
    part.a = mix(part.a, -this.pose.nearArm * this.turn, pull);
    part.bend = mix(part.bend, this.pose.nearElbow, pull);
    if (k >= 1) {
      this.recall();
      this.sprout.v += 0.12;
    }
  }

  // -------------------------------------------------------------- Drawing

  slackOf(b: Body): Slack {
    const s = this.slack.get(b.id);
    return s ? { dangle: s.dangle, swing: s.spring.x } : { dangle: 0, swing: 0 };
  }

  private face(g: Game): Face {
    const p = g.player,
      t = g.ticks;
    if (t - this.bonkAt < 50) return "dizzy";
    if (p.heat > 20 || p.damp > 60 || (p.vy > 13 && !p.grounded) || this.arm) return "worry";
    if (g.crane?.player || p.pigeons > PIGEON_GATHER_TICKS) return "worry";
    if (p.zip || p.planted || (!p.grounded && !p.climbing) || t - this.throwAt < 26 || (g.party && t % 400 > 200)) return "joy";
    return t % 206 >= 199 || t % 517 >= 510 ? "blink" : "open";
  }

  /** The player, in world coordinates. */
  player(c: Brush, g: Game, reduced: boolean, skin: Skin) {
    const p = this.foot(g);
    const printing = g.phase === "printing";
    const back = g.player.climbing && g.phase === "alive";
    if (skin.scarf && !printing) this.drawScarf(c, back);
    c.save();
    c.translate(p.x, p.y);
    c.scale(Math.abs(this.turn) < 0.12 ? 0.12 * g.player.facing : this.turn, 1);
    skin.player(c, printing ? clip.idle(0) : { ...this.pose, head: this.pose.head + this.headLag.x }, {
      face: printing ? "blink" : reduced && g.ticks % 206 >= 199 ? "open" : this.face(g),
      t: reduced ? 0 : g.ticks,
      stance: printing ? "ground" : this.stance,
      carrying: this.holding !== null,
      missing: this.arm ? new Set<PartKind>(["nearArm"]) : undefined,
      sprout: this.holding !== null ? 1.5 : this.sprout.x,
      rebuilt: g.rebuilt,
      assembled: printing ? g.phaseTicks / PRINT_TICKS : undefined,
    });
    c.restore();
    if (back && skin.scarf) this.drawScarf(c, true);
  }

  private drawScarf(c: Brush, back: boolean) {
    const n = this.scarf;
    if (!n.length) return;
    const ribbon = (width: number, color: string, from = 0) => {
      c.beginPath();
      const left: number[] = [],
        right: number[] = [];
      for (let i = from; i < n.length; i++) {
        const a = n[Math.max(0, i - 1)],
          b = n[Math.min(n.length - 1, i + 1)],
          len = Math.hypot(b.x - a.x, b.y - a.y) || 1,
          w = width * mix(0.75, 1.25, i / (n.length - 1));
        left.push(n[i].x - ((b.y - a.y) / len) * w, n[i].y + ((b.x - a.x) / len) * w);
        right.unshift(n[i].x + ((b.y - a.y) / len) * w, n[i].y - ((b.x - a.x) / len) * w);
      }
      const pts = [...left, ...right];
      c.moveTo(pts[0], pts[1]);
      for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
      c.closePath();
      c.fillStyle = color;
      c.strokeStyle = color;
      c.lineWidth = 0.4;
      c.lineJoin = "round";
      c.fill();
      c.stroke();
    };
    ribbon(1.75, ivory.ink);
    ribbon(1.25, "#c78458");
    ribbon(1.25, "#ebbb4b", n.length - 2);
    if (back) return;
    // The wrap around its neck.
    line(c, ivory.ink, 3.1, [n[0].x, n[0].y, n[0].x + this.turn * 3.4, n[0].y + 0.2]);
    line(c, "#c78458", 2, [n[0].x, n[0].y, n[0].x + this.turn * 3.4, n[0].y + 0.2]);
  }

  /** Everything that has come off, in world coordinates. */
  drawLoose(c: Brush, g: Game, skin: Skin) {
    for (const l of this.loose.parts) {
      const mine = this.arm?.part === l,
        alpha = mine ? 1 : clamp(fading(l));
      if (alpha <= 0) continue;
      if (mine && this.tick - this.arm!.since > ARM_AWAY - 8) {
        // A thread of light reels the arm back in.
        const s = solve(this.pose).arms.near.shoulder,
          p = this.foot(g);
        const x = p.x + s.x * this.turn,
          y = p.y + s.y;
        glow(c, l.x, l.y, 12, "86,228,195", 0.5);
        for (const [w, col] of [[1.6, "rgba(86,228,195,.35)"], [0.6, "#aff2e2"]] as const) {
          c.beginPath();
          c.moveTo(x, y);
          c.quadraticCurveTo((x + l.x) / 2, (y + l.y) / 2 - 6, l.x, l.y);
          c.strokeStyle = col;
          c.lineWidth = w;
          c.stroke();
        }
      }
      c.save();
      c.globalAlpha = alpha;
      c.translate(l.x, l.y);
      c.rotate(l.a);
      skin.part(c, l.kind, l.bend, l.colors, mine && g.rebuilt);
      c.restore();
    }
  }

  /** Eases a picked-up thing from where it was to the top of the player. */
  carryOffset(g: Game, skin: Skin): Point {
    const k = smooth((g.ticks - this.holdAt) / PICKUP);
    const top = skin.carry(this.pose);
    // The simulation carries things level with the top of the player's box.
    const carriedAt = -(g.player.h - 0.05) * T;
    return { x: mix(this.carriedFrom, top.x * this.turn, k), y: mix(0, top.y, k) - carriedAt };
  }

  stars(c: Brush, g: Game) {
    const age = g.ticks - this.bonkAt;
    if (age > 50 || g.phase !== "alive") return;
    const p = this.foot(g);
    for (let i = 0; i < 3; i++) {
      const a = age / 6 + (i * TAU) / 3;
      dot(c, p.x + Math.cos(a) * 8.5, p.y - 25 + Math.sin(a) * 2.2, 1.1, i ? "#f1d184" : "#57e4c3");
    }
  }
}
