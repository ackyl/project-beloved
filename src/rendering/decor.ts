// Furniture and fittings, in world coordinates. The still parts are painted
// into the cached scenery; anything that lights up, drips or flaps is live.
import type { Decor, DecorKind } from "../game/level/level";
import type { Game } from "../game/state";
import * as flora from "./flora";
import { loops, moss } from "./terrain";
import { box, clamp, cloth, cord, dot, glow, hash, leaf, line, palette, poly, T, TAU, vertical, type Brush } from "./vector";

const ink = palette.ink;

/** A post with a dark edge and a lit side. */
function post(c: Brush, x: number, y0: number, y1: number, w: number, color = palette.bark, light = "#2d3c3e") {
  box(c, x - w / 2 - 0.6, y0, w + 1.2, y1 - y0, w * 0.4, ink);
  box(c, x - w / 2, y0 + 0.5, w, y1 - y0 - 0.5, w * 0.35, color);
  box(c, x - w / 2 + 0.3, y0 + 1, w * 0.3, y1 - y0 - 2, w * 0.15, light);
}
/** A rounded machine casing. */
function casing(c: Brush, x: number, y: number, w: number, h: number, r: number, top: string, base: string) {
  box(c, x - 0.8, y - 0.8, w + 1.6, h + 1.6, r + 0.8, ink);
  box(c, x, y, w, h, r, vertical(c, y, y + h, top, base));
  line(c, "rgba(255,255,255,.55)", 0.9, [x + r, y + 1, x + w - r, y + 1]);
}

function solarPanel(c: Brush, x: number, y: number) {
  post(c, x, y - 9, y, 2.6, palette.copperDark, palette.copper);
  c.save();
  c.translate(x, y - 14);
  c.transform(1, 0, -0.32, 1, 0, 0);
  box(c, -18, -7, 36, 15, 2, ink);
  box(c, -17, -6, 34, 13, 1.4, vertical(c, -7, 8, "#2f898c", "#26454a"));
  for (let i = -1; i <= 1; i++) line(c, "rgba(62,183,187,.75)", 0.7, [i * 8.5, -6, i * 8.5, 7]);
  line(c, "rgba(62,183,187,.75)", 0.7, [-17, 0.5, 17, 0.5]);
  poly(c, "rgba(255,255,255,.28)", [-15, 6, -4, -6, 2, -6, -9, 6]);
  c.restore();
}

function still(c: Brush, d: Decor) {
  const x = d.x * T,
    y = d.y * T;
  switch (d.kind) {
    case "bulkhead": {
      // A round-topped doorway through the bark.
      for (const [w, color] of [[6.4, ink], [4.4, "#23383b"], [1.3, "#336166"]] as const) {
        c.beginPath();
        c.moveTo(x - 8, y);
        c.lineTo(x - 8, y - 38);
        c.quadraticCurveTo(x - 8, y - 46, x, y - 46);
        c.quadraticCurveTo(x + 8, y - 46, x + 8, y - 38);
        c.lineTo(x + 8, y);
        c.strokeStyle = color;
        c.lineWidth = w;
        c.lineCap = "butt";
        c.stroke();
      }
      dot(c, x, y - 45.6, 3, ink);
      dot(c, x, y - 45.6, 2, palette.glow);
      return;
    }
    case "serviceStation":
      casing(c, x - 15, y - 9, 30, 9, 3, "#336163", "#224748");
      for (const side of [-1, 1]) {
        post(c, x + side * 12, y - 36, y - 8, 3.6, "#9e7747", "#ce9755");
        dot(c, x + side * 12, y - 22, 2.6, ink);
        dot(c, x + side * 12, y - 22, 1.7, palette.glow);
      }
      casing(c, x - 15, y - 40, 30, 8, 4, "#336163", "#224748");
      for (const [w, col] of [[3.8, ink], [2.3, "#edc25d"]] as const) {
        c.beginPath();
        for (let i = 0; i <= 60; i++) {
          const f = i / 60;
          c.lineTo(x + Math.sin(f * TAU * 4) * 6.5, y - 31 + f * 21 + Math.cos(f * TAU * 4) * 1.3);
        }
        c.strokeStyle = col;
        c.lineWidth = w;
        c.lineCap = "round";
        c.stroke();
      }
      dot(c, x, y - 43, 6.4, ink);
      dot(c, x, y - 43, 5.4, "#f9ebca");
      for (let i = 0; i < 5; i++) {
        const a = Math.PI + (i * Math.PI) / 4;
        line(c, i > 2 ? "#e54755" : "#2a3738", 0.8, [x + Math.cos(a) * 4.4, y - 42 + Math.sin(a) * 4.4, x + Math.cos(a) * 3.2, y - 42 + Math.sin(a) * 3.2]);
      }
      line(c, "#e54755", 1, [x, y - 42, x + 2.6, y - 45]);
      return;
    case "sofa":
      box(c, x - 19, y - 16, 38, 15, 7, ink);
      box(c, x - 18, y - 15, 36, 13, 6, vertical(c, y - 15, y, "#d19a75", "#87654e"));
      for (const dx of [-15, 0.6]) box(c, x + dx, y - 9, 14.4, 6.4, 3, "#d8a98a");
      for (const dx of [-20, 13.6]) {
        box(c, x + dx - 0.8, y - 11.8, 8, 11, 4, ink);
        box(c, x + dx, y - 11, 6.4, 9.6, 3.2, "#b37d59");
      }
      for (const dx of [-15, 13]) box(c, x + dx, y - 2, 2.4, 2.4, 0.8, "#c6883c");
      return;
    case "lamp":
      post(c, x, y - 20, y, 2, palette.copperDark, palette.copper);
      box(c, x - 5, y - 2, 10, 2.4, 1.2, ink);
      flora.mushroom(c, x, y - 12, 18, "#f0cb76", "#bd8037");
      return;
    case "plant":
      flora.potted(c, x, y, 18, d.x > 40 ? 2 : 0);
      return;
    case "solar":
      solarPanel(c, x, y);
      return;
    case "antenna":
      poly(c, ink, [x - 7, y, x + 7, y, x + 2, y - 4, x - 2, y - 4]);
      post(c, x, y - 16, y - 3, 1.8, "#3a6167", "#a3d3cc");
      for (const r of [4, 7]) {
        c.beginPath();
        c.arc(x, y - 13, r, Math.PI * 1.15, Math.PI * 1.85);
        c.strokeStyle = "#8cc8c0";
        c.lineWidth = 1;
        c.stroke();
      }
      return;
    case "dumpster":
      box(c, x - 21, y - 24, 42, 23, 4, ink);
      box(c, x - 20, y - 23, 40, 21, 3, vertical(c, y - 23, y, "#3d8f7c", "#203e40"));
      for (const dx of [-12, 0, 12]) box(c, x + dx - 1.4, y - 19, 2.8, 15, 1.2, "rgba(19,43,44,.4)");
      box(c, x - 23, y - 26.6, 46, 5, 2.4, ink);
      box(c, x - 22, y - 25.6, 44, 3.2, 1.6, "#52c3a8");
      leaf(c, x - 4, y - 8, 9, -1.1, "#49c261", 0.42);
      leaf(c, x - 3, y - 8, 8, -2.2, "#49a45c", 0.42);
      for (const dx of [-14, 14]) {
        dot(c, x + dx, y - 1.6, 2.6, ink);
        dot(c, x + dx, y - 1.6, 1.2, "#83c3bb");
      }
      return;
    case "noodleCart":
      cart(c, x, y);
      return;
    case "streetLamp":
      // A bellflower with a light inside.
      for (const [w, col] of [[4.6, ink], [3, "#213538"], [0.9, "#32676e"]] as const) {
        c.beginPath();
        c.moveTo(x, y);
        c.bezierCurveTo(x - 4, y - 20, x - 3, y - 48, x + 5, y - 49);
        c.quadraticCurveTo(x + 10, y - 49, x + 10, y - 43);
        c.strokeStyle = col;
        c.lineWidth = w;
        c.lineCap = "round";
        c.stroke();
      }
      leaf(c, x - 2, y - 14, 10, -2.6, palette.leafDark, 0.4);
      leaf(c, x - 2.4, y - 22, 9, -0.5, palette.leaf, 0.4);
      dot(c, x + 10, y - 33, 3.4, "#f5dda5", 4);
      c.beginPath();
      c.moveTo(x + 10, y - 45);
      c.bezierCurveTo(x + 2, y - 44, x + 4, y - 36, x + 2, y - 33);
      c.quadraticCurveTo(x + 6, y - 36, x + 10, y - 33);
      c.quadraticCurveTo(x + 14, y - 36, x + 18, y - 33);
      c.bezierCurveTo(x + 16, y - 36, x + 18, y - 44, x + 10, y - 45);
      c.fillStyle = vertical(c, y - 45, y - 33, "#c6873b", "#eec669");
      c.fill();
      return;
    case "tramSign":
      // Stands clear of the shelter's underside.
      c.save();
      c.translate(-17, 0);
      post(c, x, y - 36, y, 2.6, "#2d464a", "#83c3bb");
      casing(c, x - 10, y - 46, 20, 13, 4, "#336163", "#224748");
      box(c, x - 6, y - 43, 12, 5.4, 2, "#f9ebca");
      for (const dx of [-3.4, 0.6]) box(c, x + dx, y - 41.8, 2.8, 2.2, 0.6, "#253d42");
      for (const dx of [-3, 3]) dot(c, x + dx, y - 37, 1.1, "#eec669");
      c.restore();
      return;
    case "compactor": {
      const top = y - 8 * T;
      for (const dx of [-42, 42]) post(c, x + dx, top, y, 5, "#2c5052", "#3d8285");
      box(c, x - 47, top - 8, 94, 9, 3, ink);
      box(c, x - 46, top - 7, 92, 7, 2.4, "#eab741");
      c.save();
      c.beginPath();
      c.roundRect(x - 46, top - 7, 92, 7, 2.4);
      c.clip();
      for (let i = -6; i < 12; i++) poly(c, "#23383b", [x - 46 + i * 11, top, x - 41 + i * 11, top, x - 35 + i * 11, top - 7, x - 40 + i * 11, top - 7]);
      c.restore();
      return;
    }
    case "compactorButton":
      post(c, x, y - 14, y, 3, "#2c5052", "#3d8285");
      casing(c, x - 5, y - 21, 10, 8, 2.6, "#edc25d", "#9c723e");
      dot(c, x, y - 17, 3, "#5f4533");
      dot(c, x, y - 17.6, 2.4, "#e54755");
      dot(c, x - 0.8, y - 18.4, 0.7, "#f0939c");
      return;
    case "powerStrip":
      casing(c, x - 13, y - 25, 26, 25, 5, "#edc25d", "#a7773d");
      box(c, x - 9, y - 21, 18, 11, 3, "#192a2d");
      poly(c, "#f0cb76", [x + 1.6, y - 20.4, x - 3.6, y - 14.8, x - 0.6, y - 14.8, x - 1.8, y - 10.8, x + 3.8, y - 16.8, x + 0.6, y - 16.8]);
      for (const dx of [-7, 0, 7]) {
        dot(c, x + dx, y - 5, 2.7, "#554236");
        for (const s of [-0.9, 0.9]) box(c, x + dx + s - 0.4, y - 6.2, 0.8, 2.2, 0.3, "#f3d897");
      }
      return;
    case "powerline": {
      const x2 = (d.x2 ?? d.x) * T;
      for (const px of [x, x2]) {
        post(c, px, y - 8, 30 * T, 3.4);
        box(c, px - 7, y - 6.6, 14, 3, 1.4, ink);
        box(c, px - 6.4, y - 6, 12.8, 1.8, 0.9, "#2d3c3e");
        for (const dx of [-5, 5]) dot(c, px + dx, y - 2.6, 1.6, "#3aaaae");
        flora.vines(c, px - 4, y + 34, 8, 26, px);
      }
      casing(c, x + 6, y + 9, 22, 9, 2, "#f9ebca", "#b69772");
      poly(c, "#e54755", [x + 13, y + 10.4, x + 10, y + 14.2, x + 12.2, y + 14.2, x + 11.4, y + 17, x + 14.8, y + 13, x + 12.6, y + 13]);
      line(c, "#2a3738", 1, [x + 18, y + 12.4, x + 25, y + 12.4]);
      line(c, "#2a3738", 1, [x + 18, y + 15, x + 23, y + 15]);
      return;
    }
    case "planterBox":
      for (const [dx, k] of [[-13, 0], [-6.4, 1], [6.6, 0], [13.2, 1]]) (k ? flora.reeds(c, x + dx, y - 8, 15, dx + 20) : flora.fern(c, x + dx, y - 8, 11));
      box(c, x - 19, y - 11, 38, 11, 3, ink);
      box(c, x - 18, y - 10, 36, 9.4, 2.4, vertical(c, y - 10, y, "#c6873b", "#8c4b5a"));
      moss(c, x - 17, y - 10.6, 34, 77, 0.45);
      dot(c, x, y - 4, 2.6, "#554236");
      leaf(c, x, y - 3, 4, -2.2, "#49a45c", 0.5);
      leaf(c, x, y - 3, 4, -0.9, "#49c261", 0.5);
      return;
    case "drip": {
      const top = y - 3 * T;
      for (const [w, col] of [[5.4, ink], [3.6, palette.copper], [1, "#d19f62"]] as const) line(c, col, w, [x + 34, top + 2, x + 6, top + 2, x + 3, top + 5, x + 3, top + 8]);
      box(c, x - 1, top + 7, 8, 4, 1.4, ink);
      box(c, x - 0.2, top + 7.6, 6.4, 2.6, 1, "#50c2a8");
      flora.potted(c, x, y, 11, 0);
      return;
    }
    case "mirrors":
      for (const [mx, my, tilt] of mirrorSpots(d)) {
        post(c, mx, my - 9, my, 2.4, "#2d464a", "#83c3bb");
        c.save();
        c.translate(mx, my - 14);
        c.rotate(tilt);
        dot(c, 0, 0, 8.4, ink, 6.6);
        dot(c, 0, 0, 7.4, "#c6883c", 5.7);
        dot(c, 0, 0, 6, vertical(c, -5, 5, "#b1f2e3", "#308d90"), 4.5);
        line(c, "#ffffff", 1, [-3, 1.6, 0, -2.6]);
        c.restore();
      }
      return;
    case "crane": {
      const top = (d.y2 ?? 16) * T,
        hookX = (d.x2 ?? d.x) * T;
      // A bent trunk doing a crane's job.
      for (const [w, col] of [[8.6, ink], [6.4, palette.bark], [1.6, "#364e50"]] as const) line(c, col, w, [x + 9, 30 * T, x + 9, top - 22, x + 1, top - 31, hookX - 6 * T, top - 31]);
      for (let i = 0; i < 7; i++) {
        const lx = hookX - 5 * T + i * 26;
        if (lx < x - 6) leaf(c, lx, top - 34, 9, -1.2 - (i % 2) * 0.8, i % 2 ? palette.leaf : palette.leafDark, 0.4);
      }
      loops(c, hookX - 5 * T, top - 31, 8 * T, 3);
      return;
    }
    case "laundry":
      post(c, x, y - 4, 18 * T, 2.8);
      if (d.x2 && d.y2 && d.y2 < 22) post(c, d.x2 * T, d.y2 * T - 3, 22 * T, 2.8);
      return;
    case "brokenLadder": {
      const g = 30 * T;
      for (const [dx, h] of [[-6, 9], [6, 6]]) line(c, "#ba7e36", 2, [x + dx, y, x + dx + 0.8, y + h]);
      line(c, "#edc25d", 1.8, [x - 6, y + 5, x + 5, y + 6]);
      c.save();
      c.translate(x + 18, g - 2);
      c.rotate(-0.06);
      for (const dy of [0, -5]) {
        line(c, ink, 3, [-13, dy, 14, dy]);
        line(c, "#ba7e36", 1.8, [-13, dy, 14, dy]);
      }
      for (let i = 0; i < 4; i++) line(c, "#edc25d", 1.6, [-9 + i * 6.4, 0, -9 + i * 6.4, -5]);
      c.restore();
      return;
    }
    case "loft": {
      const x2 = (d.x2 ?? d.x) * T;
      line(c, ink, 2.2, [x, y - 11, x2, y - 11]);
      line(c, "#c6873b", 1.1, [x, y - 11, x2, y - 11]);
      for (let px = x; px <= x2; px += 14) line(c, "#93725c", 1.4, [px, y - 11, px, y]);
      casing(c, x + 62, y - 24, 38, 11, 3, "#edc25d", "#a7773d");
      // Bas's sign: a gear, a spanner, no words.
      dot(c, x + 70, y - 18.5, 3, "#554236");
      dot(c, x + 70, y - 18.5, 1.2, "#edc25d");
      line(c, "#554236", 1.7, [x + 79, y - 16.6, x + 90, y - 20]);
      dot(c, x + 91.4, y - 20.5, 2.1, "#554236");
      return;
    }
    case "inflator":
      casing(c, x - 12, y - 14, 24, 13.4, 4, "#d19a75", "#7d5e49");
      post(c, x - 4, y - 24, y - 13, 2.6, "#c6883c", "#f3d897");
      box(c, x - 11, y - 27, 14, 3.6, 1.8, ink);
      box(c, x - 10.4, y - 26.4, 12.8, 2.4, 1.2, "#50c2a8");
      for (const [w, col] of [[3.6, ink], [2.2, "#edc25d"]] as const) {
        c.beginPath();
        c.moveTo(x + 9, y - 8);
        c.bezierCurveTo(x + 24, y - 12, x + 10, y - 26, x + 20, y - 22);
        c.strokeStyle = col;
        c.lineWidth = w;
        c.lineCap = "round";
        c.stroke();
      }
      dot(c, x + 4, y - 7.4, 3.9, "#f9ebca");
      line(c, "#e54755", 0.9, [x + 4, y - 7.4, x + 6.2, y - 9.4]);
      return;
    case "crowsNest": {
      const x2 = (d.x2 ?? d.x) * T;
      line(c, ink, 2.2, [x, y - 10, x2, y - 10]);
      line(c, "#c6873b", 1.1, [x, y - 10, x2, y - 10]);
      for (let px = x; px <= x2; px += 14) line(c, "#93725c", 1.4, [px, y - 10, px, y]);
      post(c, x2 - 2, y - 30, y, 2);
      return;
    }
  }
}

function mirrorSpots(d: Decor): [number, number, number][] {
  return ([[-2.9, 27], [2.4, 27], [5.5, 30], [8, 30]] as const).map(([dx, my]) => {
    const mx = (d.x + dx) * T,
      y = my * T;
    return [mx, y, clamp((d.x * T - mx) / 260, -0.5, 0.5)];
  });
}

function cart(c: Brush, x: number, y: number) {
  // Wheels, counter, fryer, awning.
  for (const dx of [-20, 20]) {
    dot(c, x + dx, y - 5, 5.6, ink);
    dot(c, x + dx, y - 5, 4.2, "#c6883c");
    dot(c, x + dx, y - 5, 1.6, "#554236");
  }
  casing(c, x - 27, y - 26, 54, 20, 4, "#e8607f", "#785b48");
  for (let i = 0; i < 5; i++) box(c, x - 23 + i * 9.6, y - 22, 7.4, 13, 2.4, i % 2 ? "#ed7f93" : "#b27c59");
  box(c, x - 29, y - 29, 58, 4.4, 2, ink);
  box(c, x - 28.2, y - 28.2, 56.4, 2.8, 1.4, "#eec669");
  // The fryer. Do not fall in.
  box(c, x - 13, y - 34, 26, 6.6, 2.6, ink);
  box(c, x - 12, y - 33, 24, 5, 2, "#83c3bb");
  dot(c, x, y - 33, 11, "#ad7532", 1.6);
  for (const dx of [-25, 25]) post(c, x + dx, y - 54, y - 28, 2.2, "#93725c", "#d8a98a");
  c.beginPath();
  c.moveTo(x - 32, y - 50);
  c.quadraticCurveTo(x, y - 72, x + 32, y - 50);
  c.closePath();
  c.fillStyle = ink;
  c.fill();
  for (let i = 0; i < 6; i++) {
    const a = x - 30 + i * 10,
      top = (px: number) => y - 51 - 9 * (1 - ((px - x) / 31) ** 2);
    c.beginPath();
    c.moveTo(a, top(a));
    c.lineTo(a + 10, top(a + 10));
    c.lineTo(a + 10, y - 48);
    c.arc(a + 5, y - 48, 5, 0, Math.PI);
    c.closePath();
    c.fillStyle = i % 2 ? "#f9ebca" : "#369982";
    c.fill();
  }
  // Bowls and a steamer at the end of the counter.
  for (const [dx, col] of [[19, "#f9ebca"], [-20, "#50c2a8"]] as const) {
    c.beginPath();
    c.arc(x + dx, y - 32.4, 3.8, 0, Math.PI);
    c.closePath();
    c.fillStyle = col;
    c.fill();
  }
}

export const stillDecor = {
  /** Painted before the ground, so moss grows over their feet. */
  behind: new Set<DecorKind>(["bulkhead", "powerline", "crane", "laundry", "streetLamp", "tramSign", "compactor"]),
  front: new Set<DecorKind>(["serviceStation", "sofa", "lamp", "plant", "solar", "antenna", "dumpster", "noodleCart", "compactorButton", "powerStrip", "planterBox", "drip", "mirrors", "brokenLadder", "loft", "inflator", "crowsNest"]),
  draw: still,
};

function laundry(c: Brush, x1: number, y1: number, x2: number, y2: number, t: number) {
  cord(c, "#d19f62", 0.9, x1, y1, x2, y2, 6);
  const count = Math.max(3, Math.floor(Math.abs(x2 - x1) / 28));
  for (let i = 0; i < count; i++) {
    const f = (i + 0.7) / (count + 0.4),
      x = x1 + (x2 - x1) * f,
      y = y1 + (y2 - y1) * f + 24 * f * (1 - f),
      w = [9, 7, 11][i % 3],
      h = [10, 13, 9][i % 3],
      sway = Math.sin(t / 30 + i * 1.3) * 1.8;
    const color = cloth[i % cloth.length];
    c.beginPath();
    c.moveTo(x - w / 2, y);
    c.lineTo(x + w / 2, y);
    c.quadraticCurveTo(x + w / 2 + sway * 0.4, y + h * 0.6, x + w / 2 + sway, y + h);
    c.quadraticCurveTo(x + sway, y + h - 1.6, x - w / 2 + sway, y + h);
    c.quadraticCurveTo(x - w / 2 + sway * 0.4, y + h * 0.6, x - w / 2, y);
    c.closePath();
    c.fillStyle = color;
    c.fill();
    line(c, "rgba(18,31,33,.22)", 1, [x + sway * 0.5, y + 3, x + sway * 0.8, y + h - 2.4]);
    for (const dx of [-w / 2 + 1, w / 2 - 1]) box(c, x + dx - 0.5, y - 1.2, 1, 2.4, 0.4, "#f9ebca");
  }
}

/** The parts that move or glow. `t` is frozen for reduced motion. */
export function liveDecor(c: Brush, d: Decor, t: number, reduced: boolean, g: Game) {
  const x = d.x * T,
    y = d.y * T;
  switch (d.kind) {
    case "serviceStation":
      glow(c, x, y - 22, 22, "238,196,100", 0.24 + Math.sin(t / 16) * 0.06);
      return;
    case "lamp":
      glow(c, x, y - 25, 34, "241,206,125", 0.42);
      return;
    case "streetLamp":
      glow(c, x + 10, y - 33, 40, "239,199,108", 0.52 + Math.sin(t / 50 + x) * 0.05);
      return;
    case "replicator": {
      const low = g.twist === 1 || g.twist === 1.5;
      const cy = y - 22;
      glow(c, x, cy, 42, low ? "232,91,91" : "48,142,145", 0.46 + Math.sin(t / 16) * 0.1);
      // A pool of light, slowly stirring.
      const pool = c.createRadialGradient(x, cy, 1, x, cy, 17);
      pool.addColorStop(0, low ? "#f19d9d" : "#aff2e2");
      pool.addColorStop(0.5, low ? "rgba(177,122,86,.75)" : "rgba(44,129,132,.8)");
      pool.addColorStop(1, "rgba(37,65,69,.85)");
      dot(c, x, cy, 17, pool);
      c.lineCap = "round";
      for (let i = 0; i < 3; i++) {
        c.beginPath();
        c.arc(x, cy, 5 + i * 4, t / (30 + i * 12) + i * 2, t / (30 + i * 12) + i * 2 + 2);
        c.strokeStyle = "rgba(179,243,228,.6)";
        c.lineWidth = 1.1;
        c.stroke();
      }
      for (const [r, w, col] of [[19.5, 7, ink], [19.5, 5, "#f9ebca"], [19.5, 1.2, "#91b0ac"]] as const) {
        c.beginPath();
        c.arc(x, cy, r, 0, TAU);
        c.strokeStyle = col;
        c.lineWidth = w;
        c.stroke();
      }
      for (let i = 0; i < 8; i++) {
        const a = (i * TAU) / 8 + 0.39;
        dot(c, x + Math.cos(a) * 19.5, cy + Math.sin(a) * 19.5, 2.1, ink);
        dot(c, x + Math.cos(a) * 19.5, cy + Math.sin(a) * 19.5, 1.4, low && (reduced || t % 48 < 30) ? "#e54755" : (Math.floor(t / 12) + i) % 8 < 3 ? "#ffffff" : palette.glow);
      }
      casing(c, x - 15, y - 6, 30, 6, 2.6, "#c6883c", "#a34b5e");
      leaf(c, x, y - 41, 8, -2.4, palette.leafDark, 0.46);
      leaf(c, x, y - 41, 8.6, -0.7, palette.leaf, 0.46);
      if (g.rebuilt) dot(c, x + 9, y - 3, 1.8, "#e54755");
      return;
    }
    case "deathBoard":
      for (const dx of [-15, 15]) line(c, "#c6873b", 1.2, [x + dx, y - 52, x + dx * 1.05, y - 24]);
      box(c, x - 22, y - 27, 44, 28, 4, ink);
      box(c, x - 21, y - 26, 42, 26, 3, "#c6873b");
      box(c, x - 18, y - 23, 36, 20, 2, vertical(c, y - 23, y, "#213335", "#192a2c"));
      for (let i = 0; i < 4; i++) {
        c.save();
        c.translate(x - 13 + i * 8.6, y - 13 + (i % 2) * 2.4 - 1);
        c.rotate((hash(i, 2) - 0.5) * 0.3);
        box(c, -3.4, -4.6, 6.8, 9.2, 0.6, "#f9ebca");
        box(c, -2.6, -3.8, 5.2, 5, 0.4, ["#50c2a8", "#d19a75", "#eec565", "#81c2ba"][i]);
        dot(c, 0, -4.6, 1, "#e54755");
        c.restore();
      }
      if (g.twist >= 2) {
        c.save();
        c.translate(x + 13, y - 20);
        c.rotate(0.12);
        box(c, -6, -4, 12, 8, 0.6, "#ffffff");
        for (const dy of [-1.4, 1]) line(c, "#192a2d", 0.8, [-4, dy, 4 - dy, dy]);
        dot(c, 0, -4, 1.3, "#e54755");
        c.restore();
      }
      return;
    case "noodleCart":
      glow(c, x, y - 34, 26, "186,127,54", 0.5);
      for (let i = 0; i < 4; i++) {
        const age = (t / 60 + i / 4) % 1;
        c.globalAlpha = (1 - age) * 0.45;
        dot(c, x - 6 + i * 4 + Math.sin(t / 22 + i) * 3, y - 36 - age * 26, 2 + age * 5, "#fff4ff");
      }
      c.globalAlpha = 1;
      for (let i = 0; i < 3; i++) dot(c, x - 7 + ((t / 5 + i * 9) % 15), y - 33.4, 0.9, "#f3d897");
      return;
    case "canal": {
      const x2 = (d.x2 ?? d.x) * T;
      const top = y + 5;
      c.beginPath();
      c.moveTo(x, y + 32);
      c.lineTo(x, top);
      for (let px = x; px < x2; px += 8) c.quadraticCurveTo(px + 4, top - 1.4 + Math.sin(t / 18 + px) * 1.1, px + 8, top);
      c.lineTo(x2, y + 32);
      c.closePath();
      c.fillStyle = vertical(c, top, y + 32, "rgba(86,228,195,.9)", "rgba(45,103,105,.88)", "rgba(36,61,65,.95)");
      c.fill();
      line(c, "#b2f2e3", 1, [x + 1, top, x2 - 1, top]);
      for (let i = 0; i < 9; i++) {
        const px = x + 4 + ((hash(i, 1) * (x2 - x) + t / 12) % (x2 - x - 12));
        line(c, "rgba(175,242,226,.5)", 0.9, [px, y + 9 + (i % 5) * 4.6, px + 4 + (i % 3) * 3, y + 9 + (i % 5) * 4.6]);
      }
      return;
    }
    case "powerline": {
      const x2 = (d.x2 ?? d.x) * T;
      cord(c, ink, 2.2, x, y, x2, y, 1.5);
      cord(c, "#38a3a7", 0.8, x, y, x2, y, 1.5);
      const k = (t / 50) % 1;
      glow(c, x + (x2 - x) * k, y + 6 * k * (1 - k), 9, "58,170,174", 0.8);
      return;
    }
    case "drip": {
      const top = y - 3 * T,
        fall = reduced ? 12 : (t * 0.9) % 38;
      c.beginPath();
      c.moveTo(x + 3, top + 10 + fall);
      c.bezierCurveTo(x + 5.6, top + 14 + fall, x + 4.6, top + 16.6 + fall, x + 3, top + 16.6 + fall);
      c.bezierCurveTo(x + 1.4, top + 16.6 + fall, x + 0.4, top + 14 + fall, x + 3, top + 10 + fall);
      c.fillStyle = "#38a3a7";
      c.fill();
      return;
    }
    case "mirrors":
      for (const [mx, my] of mirrorSpots(d)) {
        const beam = c.createLinearGradient(mx, my - 14, x, y);
        beam.addColorStop(0, "rgba(244,219,159,.7)");
        beam.addColorStop(1, "rgba(240,203,117,.12)");
        poly(c, beam, [mx - 3, my - 16, mx + 3, my - 12, x + 1.4, y + 1, x - 1.4, y - 1]);
      }
      glow(c, x, y, 24, "242,209,134", 0.65 + Math.sin(t / 12) * 0.1);
      return;
    case "laundry":
      laundry(c, x, y, (d.x2 ?? d.x) * T, (d.y2 ?? d.y) * T, t);
      return;
    case "inflator":
      if (!reduced && t % 120 < 30) dot(c, x + 23 + (t % 120) * 0.3, y - 22, 1.2, `rgba(255,255,255,${0.6 - (t % 120) / 50})`);
      return;
    case "crowsNest": {
      const px = (d.x2 ?? d.x) * T - 2,
        wave = Math.sin(t / 10) * 1.6;
      c.beginPath();
      c.moveTo(px, y - 30);
      c.bezierCurveTo(px + 5, y - 32 + wave, px + 9, y - 27 - wave, px + 15, y - 28 + wave);
      c.lineTo(px + 11, y - 24.5);
      c.lineTo(px + 14, y - 21 + wave);
      c.bezierCurveTo(px + 9, y - 20 - wave, px + 5, y - 24 + wave, px, y - 22);
      c.closePath();
      c.fillStyle = "#c78458";
      c.fill();
      dot(c, px, y - 31, 1.8, "#edc25d");
      return;
    }
    case "craneLever": {
      const pulled = g.crane?.phase !== "idle";
      line(c, ink, 3, [x, y - 6, x + (pulled ? 6 : -6), y - 17]);
      line(c, "#a3d3cc", 1.6, [x, y - 6, x + (pulled ? 6 : -6), y - 17]);
      dot(c, x + (pulled ? 6 : -6), y - 18, 3, ink);
      dot(c, x + (pulled ? 6 : -6), y - 18, 2.2, "#e54755");
      casing(c, x - 6, y - 8, 12, 8, 3, "#336163", "#224748");
      dot(c, x, y - 4, 1.2, pulled ? "#49a45c" : "#eec669");
      return;
    }
  }
}
