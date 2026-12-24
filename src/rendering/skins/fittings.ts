// Machines and fittings every skin needs, built from a skin's own materials.
// Skins replace whichever of these they have a better idea for.
import type { Decor, DecorKind } from "../../game/level/level";
import { tramBox } from "../../game/props";
import type { Game } from "../../game/state";
import type { OldBody } from "../robot";
import { box, clamp, cord, dot, glow, hash, leaf, line, poly, T, TAU, vertical, type Brush } from "../vector";

export type Materials = {
  /** Contact lines and holes. */
  ink: string;
  /** Machine casings, lit side then shaded side. */
  shell: [string, string];
  /** Everything structural: posts, brackets, pipes. */
  metal: [light: string, mid: string, dark: string];
  /** Panels and signs. */
  face: string;
  mark: string;
  alarm: string;
  /** Power: lit colour, its glow, and the same thing switched off. */
  live: string;
  liveRgb: string;
  idle: string;
  lampRgb: string;
  lamp: string;
  hazard: [string, string];
  cloth: string[];
  cord: string;
  water: [string, string, string, line: string];
  /** Dark outline width. Zero for paper and clay. */
  outline: number;
  casing(c: Brush, x: number, y: number, w: number, h: number, r: number): void;
  plant(c: Brush, x: number, y: number, s: number, kind: number): void;
};
type Still = (c: Brush, x: number, y: number, d: Decor) => void;
type Live = (c: Brush, x: number, y: number, t: number, reduced: boolean, g: Game, d: Decor) => void;
export type Overrides = {
  still?: Partial<Record<DecorKind, Still>>;
  live?: Partial<Record<DecorKind, Live>>;
  prop?: Partial<Record<string, (c: Brush, x: number, y: number, w: number, h: number) => void>>;
  tram?(c: Brush, x: number, y: number, w: number, h: number, roll: number, t: number): void;
  vending?(c: Brush, t: number): void;
};

export function post(c: Brush, x: number, y0: number, y1: number, w: number, m: Materials) {
  if (m.outline) box(c, x - w / 2 - m.outline, y0 - 0.2, w + m.outline * 2, y1 - y0 + 0.2, w * 0.3, m.ink);
  box(c, x - w / 2, y0, w, y1 - y0, w * 0.25, m.metal[1]);
  c.fillStyle = m.metal[0];
  c.fillRect(x - w / 2 + w * 0.12, y0 + 0.5, w * 0.24, y1 - y0 - 1);
  c.fillStyle = m.metal[2];
  c.fillRect(x + w * 0.24, y0 + 0.5, w * 0.26, y1 - y0 - 1);
}
export function stroke(c: Brush, colors: [number, string][], path: () => void, cap: CanvasLineCap = "round") {
  for (const [w, color] of colors) {
    c.beginPath();
    path();
    c.strokeStyle = color;
    c.lineWidth = w;
    c.lineCap = cap;
    c.lineJoin = "round";
    c.stroke();
  }
}
export function gear(c: Brush, x: number, y: number, r: number, fill: string, hole: string, turn = 0, teeth = 9) {
  c.beginPath();
  for (let i = 0; i < teeth * 4; i++) {
    const a = turn + (i / (teeth * 4)) * TAU,
      d = i % 4 < 2 ? r : r * 0.8;
    c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  for (let i = 0; i < 5; i++) dot(c, x + Math.cos(turn + (i / 5) * TAU) * r * 0.48, y + Math.sin(turn + (i / 5) * TAU) * r * 0.48, r * 0.15, hole);
  dot(c, x, y, r * 0.16, hole);
}
export function bolt(c: Brush, x: number, y: number, s: number, fill: string) {
  poly(c, fill, [x + s * 0.3, y - s, x - s * 0.6, y + s * 0.15, x, y + s * 0.15, x - s * 0.3, y + s, x + s * 0.6, y - s * 0.2, x + s * 0.05, y - s * 0.2]);
}
/** What marks a magnetized or charged body, whatever it is made of. `top` is its highest point. */
export function charms(c: Brush, b: OldBody, top: number, t: number, reduced: boolean) {
  if (b.trait === "magnet") {
    stroke(c, [[3.4, "#5c1c16"], [2.4, "#d0432f"]], () => {
      c.moveTo(-3, top - 5);
      c.lineTo(-3, top - 2.6);
      c.arc(0, top - 2.6, 3, Math.PI, 0, true);
      c.lineTo(3, top - 5);
    }, "butt");
    for (const dx of [-3, 3]) line(c, "#f2eee2", 2.2, [dx, top - 5.4, dx, top - 5]);
    if (b.anchored)
      for (let i = 0; i < 2; i++) {
        const r = 11 + i * 2.6 + (reduced ? 0 : (t / 14) % 2.6);
        for (const a of [0, Math.PI]) stroke(c, [[0.7, `rgba(255,150,120,${0.7 - i * 0.3})`]], () => c.arc(0, -7, r, a - 0.5, a + 0.5));
      }
  }
  if (b.trait === "charged") {
    bolt(c, 0, top - 3.6, 3.4, "#ffe06a");
    if (reduced) return;
    const beat = Math.floor(t / 4) + (b.attempt ?? 0) * 7;
    for (let i = 0; i < 2; i++) {
      const ax = -8 + hash(beat, i) * 16,
        ay = -2 - hash(beat, i + 5) * 13,
        points = [ax, ay];
      for (let j = 1; j < 4; j++) points.push(ax + (hash(beat + j, i) - 0.5) * 7, ay - j * 1.7);
      line(c, "#fffbd8", 0.6, points);
    }
  }
}
const stripes = (c: Brush, x: number, y: number, w: number, h: number, m: Materials) => {
  c.save();
  c.beginPath();
  c.roundRect(x, y, w, h, 1.4);
  c.clip();
  c.fillStyle = m.hazard[0];
  c.fillRect(x, y, w, h);
  for (let i = -1; i < w / 10 + 1; i++) poly(c, m.hazard[1], [x + i * 10, y + h, x + 5 + i * 10, y + h, x + 5 + h + i * 10, y, x + h + i * 10, y]);
  c.restore();
};
const mirrorSpots = (d: Decor) =>
  ([[-2.9, 27], [2.4, 27], [5.5, 30], [8, 30]] as const).map(([dx, my]) => {
    const mx = (d.x + dx) * T;
    return [mx, my * T, clamp((d.x * T - mx) / 260, -0.5, 0.5)] as const;
  });

export function fittings(m: Materials, over: Overrides = {}) {
  const [light, mid, dark] = m.metal;
  const rod = (c: Brush, w: number, points: number[]) => {
    if (m.outline) line(c, m.ink, w + m.outline * 2, points);
    line(c, mid, w, points);
    line(c, light, w * 0.35, points);
  };
  const dial = (c: Brush, x: number, y: number, r: number) => {
    dot(c, x, y, r + 1, dark);
    dot(c, x, y, r, m.face);
    for (let i = 0; i < 5; i++) {
      const a = Math.PI + (i * Math.PI) / 4;
      line(c, i > 2 ? m.alarm : m.mark, r * 0.14, [x + Math.cos(a) * r * 0.82, y + Math.sin(a) * r * 0.82, x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6]);
    }
    line(c, m.alarm, r * 0.18, [x, y, x + r * 0.45, y - r * 0.5]);
  };
  const rail = (c: Brush, x: number, x2: number, y: number, h: number) => {
    for (let px = x + 1; px <= x2; px += 14) line(c, dark, 1.4, [px, y - h, px, y]);
    rod(c, 1.6, [x, y - h, x2, y - h]);
  };

  const still: Partial<Record<DecorKind, Still>> = {
    bulkhead(c, x, y) {
      stroke(c, [[6.4, m.ink], [4.6, mid], [1.2, light]], () => {
        c.moveTo(x - 8, y);
        c.lineTo(x - 8, y - 38);
        c.quadraticCurveTo(x - 8, y - 46, x, y - 46);
        c.quadraticCurveTo(x + 8, y - 46, x + 8, y - 38);
        c.lineTo(x + 8, y);
      }, "butt");
      dot(c, x, y - 45.6, 2.2, m.lamp);
    },
    serviceStation(c, x, y) {
      m.casing(c, x - 15, y - 9, 30, 9, 2.4);
      for (const side of [-1, 1]) post(c, x + side * 12, y - 36, y - 8, 3.4, m);
      m.casing(c, x - 15, y - 40, 30, 8, 2.4);
      const coil = () => {
        for (let i = 0; i <= 60; i++) c.lineTo(x + Math.sin((i / 60) * TAU * 4) * 6.5, y - 31 + (i / 60) * 21 + Math.cos((i / 60) * TAU * 4) * 1.3);
      };
      stroke(c, [[3.6, m.ink], [2.3, mid], [0.7, light]], coil);
      dial(c, x, y - 43, 5.4);
    },
    sofa(c, x, y) {
      box(c, x - 19, y - 16, 38, 14.6, 6, vertical(c, y - 16, y, m.shell[0], m.shell[1]));
      for (const dx of [-15, 0.6]) box(c, x + dx, y - 9, 14.4, 6.4, 2.4, m.cloth[0]);
      for (const dx of [-20.6, 13.4]) box(c, x + dx, y - 11.6, 7.2, 10.4, 3, m.cloth[1]);
      for (const dx of [-16, 13.4]) box(c, x + dx, y - 1.8, 2.6, 1.8, 0.4, dark);
    },
    lamp(c, x, y) {
      box(c, x - 5, y - 2, 10, 2, 1, dark);
      post(c, x, y - 22, y - 1, 1.8, m);
      poly(c, m.lamp, [x - 4, y - 30, x + 4, y - 30, x + 7.5, y - 20, x - 7.5, y - 20]);
    },
    plant: (c, x, y, d) => m.plant(c, x, y, 19, d.x > 40 ? 1 : 0),
    solar(c, x, y) {
      post(c, x, y - 9, y, 2.6, m);
      c.save();
      c.translate(x, y - 14);
      c.transform(1, 0, -0.32, 1, 0, 0);
      box(c, -18, -7, 36, 15, 1.4, dark);
      box(c, -16.8, -5.9, 33.6, 12.8, 0.8, vertical(c, -6, 7, m.water[0], m.water[1]));
      for (let i = -1; i <= 1; i++) line(c, m.water[3], 0.6, [i * 8.5, -6, i * 8.5, 7]);
      line(c, m.water[3], 0.6, [-17, 0.5, 17, 0.5]);
      c.restore();
    },
    antenna(c, x, y) {
      poly(c, dark, [x - 7, y, x + 7, y, x + 2, y - 4, x - 2, y - 4]);
      post(c, x, y - 16, y - 3, 1.8, m);
      for (const r of [4, 7]) stroke(c, [[1, light]], () => c.arc(x, y - 13, r, Math.PI * 1.15, Math.PI * 1.85));
    },
    dumpster(c, x, y) {
      m.casing(c, x - 20, y - 23, 40, 22, 2.4);
      for (const dx of [-12, 0, 12]) box(c, x + dx - 1.4, y - 19, 2.8, 15, 1, "rgba(0,0,0,.18)");
      box(c, x - 22, y - 26, 44, 4, 1.4, mid);
      line(c, light, 0.7, [x - 21, y - 25.4, x + 21, y - 25.4]);
      for (const dx of [-14, 14]) dot(c, x + dx, y - 1.6, 2.2, dark);
    },
    streetLamp(c, x, y) {
      stroke(c, [[3.6 + m.outline * 2, m.ink], [3.2, mid], [0.9, light]], () => {
        c.moveTo(x, y);
        c.lineTo(x, y - 44);
        c.quadraticCurveTo(x, y - 50, x + 6, y - 50);
        c.quadraticCurveTo(x + 10, y - 50, x + 10, y - 45);
      });
      box(c, x - 3.4, y - 7, 6.8, 7, 1, dark);
      poly(c, dark, [x + 7, y - 45, x + 13, y - 45, x + 18, y - 38, x + 2, y - 38]);
      dot(c, x + 10, y - 38, 6.4, m.lamp, 2.4);
    },
    tramSign(c, x, y) {
      x -= 17;
      post(c, x, y - 36, y, 2.6, m);
      m.casing(c, x - 10, y - 46, 20, 13, 2);
      box(c, x - 6.4, y - 43, 12.8, 6.4, 1.4, m.face);
      for (const dx of [-4, 0.6]) box(c, x + dx, y - 41.6, 3.4, 2.4, 0.4, m.mark);
    },
    compactor(c, x, y) {
      const top = y - 8 * T;
      for (const dx of [-42, 42]) post(c, x + dx, top, y, 5, m);
      stripes(c, x - 46, top - 7, 92, 7, m);
    },
    compactorButton(c, x, y) {
      post(c, x, y - 14, y, 3, m);
      m.casing(c, x - 5, y - 21, 10, 8, 1.6);
      dot(c, x, y - 17, 3.1, dark);
      dot(c, x, y - 17.5, 2.4, m.alarm);
      dot(c, x - 0.8, y - 18.3, 0.6, "rgba(255,255,255,.7)");
    },
    powerStrip(c, x, y) {
      m.casing(c, x - 13, y - 25, 26, 25, 3);
      box(c, x - 9, y - 21, 18, 11, 1.6, m.ink);
      bolt(c, x, y - 15.5, 4.8, m.live);
      for (const dx of [-7, 0, 7]) {
        dot(c, x + dx, y - 5, 2.6, m.ink);
        for (const s of [-0.9, 0.9]) box(c, x + dx + s - 0.4, y - 6.2, 0.8, 2.2, 0.3, m.live);
      }
    },
    powerline(c, x, y, d) {
      const x2 = (d.x2 ?? d.x) * T;
      for (const px of [x, x2]) {
        post(c, px, y - 8, 30 * T, 3.4, m);
        box(c, px - 7, y - 6.4, 14, 2.6, 0.8, dark);
        for (const dx of [-5, 5]) dot(c, px + dx, y - 2.6, 1.6, m.live);
      }
      box(c, x + 6, y + 9, 22, 9, 1.2, m.face);
      bolt(c, x + 12.4, y + 13.6, 3.2, m.alarm);
      line(c, m.mark, 1, [x + 18, y + 12.2, x + 25, y + 12.2]);
      line(c, m.mark, 1, [x + 18, y + 15, x + 23, y + 15]);
    },
    planterBox(c, x, y) {
      for (const [dx, k] of [[-13, 0], [-5, 1], [5.6, 0], [13.2, 1]]) m.plant(c, x + dx, y - 9, 13, k + 2);
      m.casing(c, x - 18, y - 10, 36, 10, 1.6);
    },
    drip(c, x, y) {
      const top = y - 3 * T;
      rod(c, 3.2, [x + 34, top + 2, x + 6, top + 2, x + 3, top + 5, x + 3, top + 8]);
      box(c, x - 0.4, top + 7, 6.8, 3.2, 0.8, dark);
      m.plant(c, x, y, 12, 0);
    },
    mirrors(c, _x, _y, d) {
      for (const [mx, my, tilt] of mirrorSpots(d)) {
        post(c, mx, my - 9, my, 2.4, m);
        c.save();
        c.translate(mx, my - 14);
        c.rotate(tilt);
        dot(c, 0, 0, 8, dark, 6.3);
        dot(c, 0, 0, 7, mid, 5.4);
        dot(c, 0, 0, 5.8, vertical(c, -5, 5, m.face, m.water[0]), 4.3);
        c.restore();
      }
    },
    crane(c, x, _y, d) {
      const top = (d.y2 ?? 16) * T,
        hook = (d.x2 ?? d.x) * T;
      rod(c, 6, [x + 9, 30 * T, x + 9, top - 31, hook - 6 * T, top - 31]);
      rod(c, 2.4, [x + 9, top - 8, x - 16, top - 31]);
      for (let px = hook - 5.6 * T; px < x - 8; px += 14) line(c, dark, 1.2, [px, top - 28, px + 7, top - 33]);
    },
    laundry(c, x, y, d) {
      post(c, x, y - 4, 18 * T, 2.8, m);
      if (d.x2 && d.y2 && d.y2 < 22) post(c, d.x2 * T, d.y2 * T - 3, 22 * T, 2.8, m);
    },
    brokenLadder(c, x, y) {
      for (const [dx, h] of [[-6, 9], [6, 6]]) rod(c, 1.7, [x + dx, y, x + dx + 0.8, y + h]);
      rod(c, 1.4, [x - 6, y + 5, x + 5, y + 6]);
      c.save();
      c.translate(x + 18, 30 * T - 2);
      c.rotate(-0.06);
      for (let i = 0; i < 4; i++) line(c, dark, 1.6, [-9 + i * 6.4, 0, -9 + i * 6.4, -5]);
      for (const dy of [0, -5]) rod(c, 1.6, [-13, dy, 14, dy]);
      c.restore();
    },
    loft(c, x, y, d) {
      rail(c, x, (d.x2 ?? d.x) * T, y, 11);
      box(c, x + 62, y - 24, 38, 11, 1.8, m.face);
      gear(c, x + 71, y - 18.5, 4, m.mark, m.face, 0, 7);
      line(c, m.mark, 1.7, [x + 80, y - 16.6, x + 91, y - 20]);
      dot(c, x + 92.4, y - 20.5, 2.1, m.mark);
    },
    inflator(c, x, y) {
      m.casing(c, x - 12, y - 14, 24, 13.6, 3);
      post(c, x - 4, y - 24, y - 13, 2.6, m);
      rod(c, 2.4, [x - 10, y - 25.4, x + 2, y - 25.4]);
      stroke(c, [[2 + m.outline * 2, m.ink], [2, m.cord]], () => {
        c.moveTo(x + 9, y - 8);
        c.bezierCurveTo(x + 24, y - 12, x + 10, y - 26, x + 20, y - 22);
      });
      dial(c, x + 4, y - 7.4, 3.4);
    },
    crowsNest(c, x, y, d) {
      const x2 = (d.x2 ?? d.x) * T;
      rail(c, x, x2, y, 10);
      post(c, x2 - 2, y - 30, y, 2, m);
    },
    noodleCart(c, x, y) {
      for (const dx of [-20, 20]) {
        dot(c, x + dx, y - 5, 5.2, dark);
        dot(c, x + dx, y - 5, 3.8, mid);
        for (let i = 0; i < 3; i++) line(c, dark, 0.8, [x + dx - Math.cos(i * 1.05) * 3.6, y - 5 - Math.sin(i * 1.05) * 3.6, x + dx + Math.cos(i * 1.05) * 3.6, y - 5 + Math.sin(i * 1.05) * 3.6]);
      }
      m.casing(c, x - 27, y - 27, 54, 20, 2.4);
      box(c, x - 29, y - 29, 58, 3.4, 1.2, mid);
      box(c, x - 13, y - 34, 26, 5.4, 1.8, dark);
      dot(c, x, y - 33.4, 11, m.lamp, 1.5);
      for (const dx of [-25, 25]) post(c, x + dx, y - 54, y - 28, 2, m);
      for (let i = 0; i < 6; i++) {
        const a = x - 30 + i * 10,
          top = (px: number) => y - 51 - 9 * (1 - ((px - x) / 31) ** 2);
        c.beginPath();
        c.moveTo(a, top(a));
        c.lineTo(a + 10, top(a + 10));
        c.lineTo(a + 10, y - 48);
        c.arc(a + 5, y - 48, 5, 0, Math.PI);
        c.closePath();
        c.fillStyle = m.cloth[i % 2 ? 2 : 3];
        c.fill();
      }
    },
    ...over.still,
  };

  const live: Partial<Record<DecorKind, Live>> = {
    serviceStation: (c, x, y, t) => glow(c, x, y - 22, 22, m.lampRgb, 0.2 + Math.sin(t / 16) * 0.05),
    lamp: (c, x, y) => glow(c, x, y - 24, 40, m.lampRgb, 0.36),
    streetLamp: (c, x, y, t) => glow(c, x + 10, y - 36, 46, m.lampRgb, 0.5 + Math.sin(t / 50 + x) * 0.04),
    replicator(c, x, y, t, reduced, g) {
      const low = g.twist === 1 || g.twist === 1.5,
        cy = y - 22,
        rgb = low ? "230,80,60" : m.liveRgb;
      glow(c, x, cy, 44, rgb, 0.42 + Math.sin(t / 16) * 0.08);
      const pool = c.createRadialGradient(x, cy, 1, x, cy, 17);
      pool.addColorStop(0, "#ffffff");
      pool.addColorStop(0.45, `rgba(${rgb},.85)`);
      pool.addColorStop(1, m.ink);
      dot(c, x, cy, 17, pool);
      for (let i = 0; i < 3; i++) stroke(c, [[1.1, "rgba(255,255,255,.55)"]], () => c.arc(x, cy, 5 + i * 4, t / (30 + i * 12) + i * 2, t / (30 + i * 12) + i * 2 + 2));
      stroke(c, [[6.4, dark], [4.8, mid], [1.1, light]], () => c.arc(x, cy, 19.5, 0, TAU));
      for (let i = 0; i < 8; i++) {
        const a = (i * TAU) / 8 + 0.39,
          on = low ? reduced || t % 48 < 30 : (Math.floor(t / 12) + i) % 8 < 3;
        dot(c, x + Math.cos(a) * 19.5, cy + Math.sin(a) * 19.5, 1.7, on ? (low ? m.alarm : m.live) : m.ink);
      }
      m.casing(c, x - 15, y - 6, 30, 6, 1.6);
      if (g.rebuilt) dot(c, x + 9, y - 3, 1.8, m.alarm);
    },
    deathBoard(c, x, y, _t, _r, g) {
      for (const dx of [-15, 15]) line(c, m.cord, 1.2, [x + dx, y - 52, x + dx * 1.05, y - 24]);
      box(c, x - 21.6, y - 26.6, 43.2, 27, 1.8, dark);
      box(c, x - 20.6, y - 25.6, 41.2, 25, 1.2, mid);
      box(c, x - 18, y - 23, 36, 20, 1, m.ink);
      for (let i = 0; i < 4; i++) {
        c.save();
        c.translate(x - 13 + i * 8.6, y - 13 + (i % 2) * 2.4 - 1);
        c.rotate((hash(i, 2) - 0.5) * 0.3);
        box(c, -3.4, -4.6, 6.8, 9.2, 0.3, m.face);
        box(c, -2.6, -3.8, 5.2, 5, 0.2, m.cloth[i % m.cloth.length]);
        dot(c, 0, -4.6, 0.9, m.alarm);
        c.restore();
      }
      if (g.twist >= 2) {
        c.save();
        c.translate(x + 13, y - 20);
        c.rotate(0.12);
        box(c, -6, -4, 12, 8, 0.4, "#ffffff");
        for (const dy of [-1.4, 1]) line(c, "#3a3030", 0.8, [-4, dy, 4 - dy, dy]);
        dot(c, 0, -4, 1.3, m.alarm);
        c.restore();
      }
    },
    noodleCart(c, x, y, t) {
      glow(c, x, y - 34, 26, m.lampRgb, 0.4);
      for (let i = 0; i < 4; i++) {
        const age = (t / 60 + i / 4) % 1;
        dot(c, x - 6 + i * 4 + Math.sin(t / 22 + i) * 3, y - 36 - age * 26, 2 + age * 5, `rgba(255,255,255,${(1 - age) * 0.34})`);
      }
    },
    canal(c, x, y, t, _r, _g, d) {
      const x2 = (d.x2 ?? d.x) * T,
        top = y + 5;
      c.beginPath();
      c.moveTo(x, y + 32);
      c.lineTo(x, top);
      for (let px = x; px < x2; px += 8) c.quadraticCurveTo(px + 4, top - 1.4 + Math.sin(t / 18 + px) * 1.1, px + 8, top);
      c.lineTo(x2, y + 32);
      c.closePath();
      c.fillStyle = vertical(c, top, y + 32, m.water[0], m.water[1], m.water[2]);
      c.fill();
      line(c, m.water[3], 1, [x + 1, top, x2 - 1, top]);
      for (let i = 0; i < 9; i++) {
        const px = x + 4 + ((hash(i, 1) * (x2 - x) + t / 12) % (x2 - x - 12));
        c.globalAlpha = 0.5;
        line(c, m.water[3], 0.9, [px, y + 9 + (i % 5) * 4.6, px + 4 + (i % 3) * 3, y + 9 + (i % 5) * 4.6]);
        c.globalAlpha = 1;
      }
    },
    powerline(c, x, y, t, _r, _g, d) {
      const x2 = (d.x2 ?? d.x) * T,
        k = (t / 50) % 1;
      cord(c, m.ink, 1.6, x, y, x2, y, 1.5);
      cord(c, m.live, 0.6, x, y, x2, y, 1.5);
      glow(c, x + (x2 - x) * k, y + 6 * k * (1 - k), 9, m.liveRgb, 0.8);
    },
    drip(c, x, y, t, reduced) {
      const top = y - 3 * T + (reduced ? 12 : (t * 0.9) % 38);
      dot(c, x + 3, top + 13, 1.3, m.water[0], 2.4);
    },
    mirrors(c, x, y, t, _r, _g, d) {
      for (const [mx, my] of mirrorSpots(d)) {
        const beam = c.createLinearGradient(mx, my - 14, x, y);
        beam.addColorStop(0, `rgba(${m.lampRgb},.6)`);
        beam.addColorStop(1, `rgba(${m.lampRgb},.1)`);
        poly(c, beam, [mx - 3, my - 16, mx + 3, my - 12, x + 1.4, y + 1, x - 1.4, y - 1]);
      }
      glow(c, x, y, 24, m.lampRgb, 0.6 + Math.sin(t / 12) * 0.1);
    },
    laundry(c, x, y, t, _r, _g, d) {
      const x2 = (d.x2 ?? d.x) * T,
        y2 = (d.y2 ?? d.y) * T;
      cord(c, m.cord, 0.9, x, y, x2, y2, 6);
      const count = Math.max(3, Math.floor(Math.abs(x2 - x) / 28));
      for (let i = 0; i < count; i++) {
        const f = (i + 0.7) / (count + 0.4),
          px = x + (x2 - x) * f,
          py = y + (y2 - y) * f + 24 * f * (1 - f),
          w = [9, 7, 11][i % 3],
          h = [10, 13, 9][i % 3],
          sway = Math.sin(t / 30 + i * 1.3) * 1.8;
        poly(c, m.cloth[i % m.cloth.length], [px - w / 2, py, px + w / 2, py, px + w / 2 + sway, py + h, px - w / 2 + sway, py + h]);
        poly(c, "rgba(0,0,0,.14)", [px + w * 0.1, py, px + w / 2, py, px + w / 2 + sway, py + h, px + w * 0.2 + sway, py + h]);
      }
    },
    inflator(c, x, y, t, reduced) {
      if (!reduced && t % 120 < 30) dot(c, x + 23 + (t % 120) * 0.3, y - 22, 1.2, `rgba(255,255,255,${0.6 - (t % 120) / 50})`);
    },
    crowsNest(c, _x, y, t, _r, _g, d) {
      const px = (d.x2 ?? d.x) * T - 2,
        wave = Math.sin(t / 10) * 1.6;
      c.beginPath();
      c.moveTo(px, y - 30);
      c.bezierCurveTo(px + 5, y - 32 + wave, px + 9, y - 27 - wave, px + 16, y - 27 + wave);
      c.bezierCurveTo(px + 9, y - 21 - wave, px + 5, y - 24 + wave, px, y - 21);
      c.closePath();
      c.fillStyle = m.cloth[0];
      c.fill();
      dot(c, px, y - 31, 1.6, light);
    },
    craneLever(c, x, y, _t, _r, g) {
      const pulled = g.crane?.phase !== "idle",
        tip = x + (pulled ? 6 : -6);
      rod(c, 1.6, [x, y - 6, tip, y - 17]);
      dot(c, tip, y - 18, 2.6, m.alarm);
      m.casing(c, x - 6, y - 8, 12, 8, 1.8);
      dot(c, x, y - 4, 1.2, pulled ? m.live : m.idle);
    },
    ...over.live,
  };

  const prop = {
    crate(c: Brush, x: number, y: number, w: number, h: number) {
      box(c, x, y, w, h, 0.8, dark);
      box(c, x + 0.7, y + 0.7, w - 1.4, h - 1.4, 0.4, mid);
      box(c, x + 2.4, y + 2.4, w - 4.8, h - 4.8, 0.2, dark);
      line(c, light, 1.5, [x + 2.4, y + 2.4, x + w - 2.4, y + h - 2.4]);
      line(c, light, 1.5, [x + w - 2.4, y + 2.4, x + 2.4, y + h - 2.4]);
    },
    pot: (c: Brush, x: number, y: number, w: number, h: number) => m.plant(c, x + w / 2, y + h, h * 1.6, 0),
    cube(c: Brush, x: number, y: number, w: number, h: number) {
      m.casing(c, x + 0.4, y + 0.4, w - 0.8, h - 0.8, 1);
    },
    tire(c: Brush, x: number, y: number, w: number, h: number) {
      dot(c, x + w / 2, y + h / 2, w / 2, m.ink, h / 2);
      dot(c, x + w / 2, y + h / 2, w / 3.4, mid, h / 3.6);
      dot(c, x + w / 2, y + h / 2, w / 7, m.ink, h / 8);
    },
    ...over.prop,
  } as Record<string, (c: Brush, x: number, y: number, w: number, h: number) => void>;

  function devices(c: Brush, g: Game, t: number, reduced: boolean) {
    for (const d of g.level.devices) {
      const on = g.devices[d.id].powered,
        sx = d.socket.x * T,
        sy = (d.socket.y + d.socket.h - 0.1) * T,
        sw = d.socket.w * T;
      const end = d.kind === "lift" ? { x: d.x + 0.2, y: d.bottom } : { x: d.air.x + d.air.w / 2, y: d.socket.y + d.socket.h - 0.1 };
      const ex = end.x * T,
        ey = end.y * T - 1,
        from = ex > sx ? sx + sw : sx;
      stroke(c, [[3, m.ink], [1.6, on ? m.live : m.idle]], () => {
        c.moveTo(from, sy - 1.4);
        c.lineTo(ex, sy - 1.4);
        if (Math.abs(ey - sy) > 4) c.lineTo(ex, ey);
      });
      if (on && !reduced) glow(c, from + (ex - from) * ((t / 26) % 1), sy - 1.4, 7, m.liveRgb, 0.9);
      if (on) glow(c, sx + sw / 2, sy - 4, 26, m.liveRgb, 0.5);
      box(c, sx - 1.4, sy - 3.4, sw + 2.8, 3.4, 0.8, dark);
      box(c, sx - 0.6, sy - 3, sw + 1.2, 1.6, 0.5, on ? m.live : light);
      const bx = sx + sw / 2;
      line(c, dark, 1.8, [bx, sy - 6, bx, sy - 3]);
      dot(c, bx, sy - 11, 5.2, dark);
      dot(c, bx, sy - 11, 4.3, m.ink);
      bolt(c, bx, sy - 11, 3.4, on ? m.live : m.idle);
      if (d.kind === "lift") {
        const x = d.x * T,
          w = d.w * T,
          top = (d.top - 2.2) * T,
          base = d.bottom * T,
          y = g.devices[d.id].y * T;
        c.globalAlpha = 0.4;
        c.fillStyle = m.ink;
        c.fillRect(x - 1, top, w + 2, base - top);
        c.globalAlpha = 1;
        for (const rx of [x - 1, x + w + 1]) post(c, rx, top, base, 3, m);
        for (let yy = top + 14; yy < base; yy += 28) line(c, dark, 1, [x + 1, yy, x + w - 1, yy + 10]);
        line(c, m.cord, 0.9, [x + w / 2, top, x + w / 2, y - 13]);
        m.casing(c, x - 6, top - 9, w + 12, 9, 1.8);
        gear(c, x + w / 2, top - 4.5, 3.6, dark, light, y / 14, 7);
        dot(c, x + w / 2 + 12, top - 4.4, 1.7, on ? m.live : m.alarm);
        for (const s of [-1, 1]) line(c, m.cord, 1.1, [x + w / 2, y - 13, x + w / 2 + s * (w / 2 - 1), y]);
        box(c, x - 1.2, y, w + 2.4, 5, 0.8, dark);
        box(c, x - 0.6, y + 0.2, w + 1.2, 2.4, 0.5, on ? m.live : light);
      } else {
        const x = d.air.x * T,
          w = d.air.w * T,
          base = (d.air.y + d.air.h) * T,
          cx = x + w / 2;
        if (on) {
          const top = d.air.y * T,
            shaft = c.createLinearGradient(0, base - 20, 0, base - 330);
          shaft.addColorStop(0, `rgba(${m.liveRgb},.36)`);
          shaft.addColorStop(1, `rgba(${m.liveRgb},0)`);
          poly(c, shaft, [x, base - 16, x + w, base - 16, x + w + 5, top, x - 5, top]);
          for (let i = 0; i < 16; i++) {
            const rise = reduced ? i * 33 : (t * 2.4 + i * 47) % (base - top),
              px = cx + Math.sin(rise / 26 + i) * (w * 0.4);
            line(c, "rgba(255,255,255,.6)", 0.9, [px, base - 18 - rise, px + Math.cos(rise / 26 + i) * 1.4, base - 26 - rise]);
          }
        }
        m.casing(c, x - 4, base - 7, w + 8, 7, 1.6);
        dot(c, cx, base - 14, 11.6, dark, 8);
        dot(c, cx, base - 14, 10.4, m.ink, 7);
        c.save();
        c.translate(cx, base - 14);
        c.scale(1, 0.66);
        c.rotate(on && !reduced ? t / 3.2 : 0.4);
        for (let i = 0; i < 5; i++) {
          c.rotate(TAU / 5);
          leaf(c, 0, 0, 9.4, 0, on ? m.live : light, 0.6);
        }
        dot(c, 0, 0, 2.2, mid);
        c.restore();
        stroke(c, [[1.1, light]], () => c.ellipse(cx, base - 14, 11, 7.6, 0, 0, TAU));
      }
    }
  }

  function crane(c: Brush, g: Game) {
    const at = g.level.machines.crane,
      k = g.crane;
    if (!at || !k) return;
    const x = k.x * T,
      y = k.y * T,
      top = (at.liftY - 1.1) * T,
      busy = k.phase === "lowering" || k.phase === "lifting" || k.phase === "moving";
    m.casing(c, x - 7, top - 6, 14, 6, 1.4);
    line(c, m.cord, 1.2, [x, top, x, y - 12]);
    if (busy) glow(c, x, y - 1, 24, m.liveRgb, 0.55);
    const shoe = () => {
      c.moveTo(x - 7, y - 3);
      c.lineTo(x - 7, y - 6);
      c.arc(x, y - 6, 7, Math.PI, 0);
      c.lineTo(x + 7, y - 3);
    };
    stroke(c, [[6.4, dark], [4.8, m.alarm], [1, "rgba(255,255,255,.4)"]], shoe, "butt");
    for (const s of [-1, 1]) box(c, x + s * 7 - 2.7, y - 4, 5.4, 3.6, 0.4, busy ? "#ffffff" : light);
  }

  function vending(c: Brush, g: Game, t: number, reduced: boolean) {
    const at = g.level.machines.vending,
      v = g.vending;
    if (!at || !v) return;
    const shake = v.phase === "up" && v.shakes && !reduced ? Math.sin(t * 1.9) * Math.min(2, v.shakes) * 0.7 : 0;
    const angle = v.phase === "tipping" ? (v.timer / 18) ** 2 * (Math.PI / 2) * v.dir : v.phase === "down" ? (Math.PI / 2) * v.dir : 0;
    const pivot = v.dir > 0 ? 9 : -9;
    c.save();
    c.translate(at.x * T + shake + (angle ? pivot : 0), at.y * T);
    c.rotate(angle);
    if (angle) c.translate(-pivot, 0);
    if (over.vending) over.vending(c, t);
    else {
      m.casing(c, -12, -34, 24, 34, 2.4);
      box(c, -9.4, -30.4, 13.4, 22, 1, m.ink);
      for (let i = 0; i < 9; i++) {
        const px = -7 + (i % 3) * 4.2,
          py = -26 + Math.floor(i / 3) * 7;
        dot(c, px, py, 1.5, m.cloth[i % m.cloth.length]);
        line(c, mid, 0.6, [px - 1.8, py + 2.6, px + 1.8, py + 2.6]);
      }
      dot(c, 7.6, -24, 1.9, m.lamp);
      for (const dy of [-18, -14.4]) dot(c, 7.6, dy, 1, dark);
      box(c, -8, -6, 16, 3, 0.8, m.ink);
    }
    c.restore();
  }

  function tram(c: Brush, g: Game, t: number) {
    const b = tramBox(g);
    if (!b) return;
    const [x, y, w, h] = [b.x * T, b.y * T, b.w * T, b.h * T];
    if (over.tram) over.tram(c, x, y, w, h, b.x * 4, t);
  }

  function compactor(c: Brush, g: Game, t: number, reduced: boolean) {
    const at = g.level.machines.compactor,
      k = g.compactor;
    if (!at || !k) return;
    const x = at.x * T,
      w = at.w * T,
      plate = k.plate * T,
      top = (at.floor - 8) * T;
    post(c, x + w / 2, top, plate - 8, 8, m);
    m.casing(c, x + 0.8, plate - 9, w - 1.6, 9, 1.4);
    stripes(c, x + 2, plate - 5.6, w - 4, 4, m);
    if (k.phase === "warning") {
      const lit = reduced || Math.floor(t / 8) % 2;
      for (const px of [x - 5, x + w + 5]) {
        dot(c, px, top - 12, 3.6, dark);
        dot(c, px, top - 12, 2.8, lit ? m.alarm : m.ink);
        if (lit) glow(c, px, top - 12, 26, "235,70,50", 0.6);
      }
    }
  }

  return {
    still: (c: Brush, d: Decor) => still[d.kind]?.(c, d.x * T, d.y * T, d),
    live: (c: Brush, d: Decor, t: number, reduced: boolean, g: Game) => live[d.kind]?.(c, d.x * T, d.y * T, t, reduced, g, d),
    machines(c: Brush, g: Game, t: number, reduced: boolean) {
      devices(c, g, t, reduced);
      crane(c, g);
      vending(c, g, t, reduced);
      tram(c, g, t);
      compactor(c, g, t, reduced);
    },
    prop: (c: Brush, kind: string, x: number, y: number, w: number, h: number) => prop[kind]?.(c, x, y, w, h),
    post: (c: Brush, x: number, y0: number, y1: number, w: number) => post(c, x, y0, y1, w, m),
    rod,
    rail,
  };
}
