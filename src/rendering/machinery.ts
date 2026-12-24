// Machines and loose props that move, in world coordinates.
import type { Game } from "../game/state";
import { tramBox } from "../game/props";
import { box, cloth, dot, glow, leaf, line, palette, poly, T, TAU, vertical, type Brush } from "./vector";

const ink = palette.ink;
function casing(c: Brush, x: number, y: number, w: number, h: number, r: number, top: string, base: string) {
  box(c, x - 0.8, y - 0.8, w + 1.6, h + 1.6, r + 0.8, ink);
  box(c, x, y, w, h, r, vertical(c, y, y + h, top, base));
  line(c, "rgba(255,255,255,.5)", 0.9, [x + r, y + 1, x + w - r, y + 1]);
}
function bolt(c: Brush, x: number, y: number, s: number, fill: string) {
  poly(c, fill, [x + s * 0.3, y - s, x - s * 0.6, y + s * 0.15, x, y + s * 0.15, x - s * 0.3, y + s, x + s * 0.6, y - s * 0.2, x + s * 0.05, y - s * 0.2]);
}

/** Socket pads, their vines of cable, Bas's lift and the yard fan. */
function devices(c: Brush, g: Game, t: number, reduced: boolean) {
  for (const d of g.level.devices) {
    const on = g.devices[d.id].powered;
    const sx = d.socket.x * T,
      sy = (d.socket.y + d.socket.h - 0.1) * T,
      sw = d.socket.w * T;
    const end = d.kind === "lift" ? { x: d.x + 0.2, y: d.bottom } : { x: d.air.x + d.air.w / 2, y: d.socket.y + d.socket.h - 0.1 };
    const ex = end.x * T,
      ey = end.y * T - 1,
      from = ex > sx ? sx + sw : sx;
    for (const [w, col] of [[3.4, ink], [1.9, on ? "#2f5f61" : "#766357"], [0.7, on ? "#b2f2e3" : "#c6873b"]] as const) {
      c.beginPath();
      c.moveTo(from, sy - 1.4);
      c.lineTo(ex, sy - 1.4);
      if (Math.abs(ey - sy) > 4) c.lineTo(ex, ey);
      c.strokeStyle = col;
      c.lineWidth = w;
      c.lineCap = c.lineJoin = "round";
      c.stroke();
    }
    if (on && !reduced) {
      const k = (t / 26) % 1;
      glow(c, from + (ex - from) * k, sy - 1.4, 7, "123,234,208", 0.9);
    }
    if (on) glow(c, sx + sw / 2, sy - 4, 26, "51,150,153", 0.55);
    box(c, sx - 2, sy - 3.6, sw + 4, 4, 1.6, ink);
    box(c, sx - 1.2, sy - 3, sw + 2.4, 2.2, 1, on ? "#57e4c3" : "#3a6167");
    const bx = sx + sw / 2;
    dot(c, bx, sy - 11, 5.4, ink);
    dot(c, bx, sy - 11, 4.4, on ? "#2f5f61" : "#283d40");
    bolt(c, bx, sy - 11, 3.3, on ? "#f0cb76" : "#c6883c");
    line(c, ink, 2, [bx, sy - 6, bx, sy - 3]);

    if (d.kind === "lift") {
      const x = d.x * T,
        w = d.w * T,
        top = (d.top - 2.2) * T,
        base = d.bottom * T,
        y = g.devices[d.id].y * T;
      box(c, x - 1, top, w + 2, base - top, 3, "rgba(18,33,35,.55)");
      for (const rx of [x - 1, x + w + 1]) {
        line(c, ink, 4.2, [rx, top, rx, base]);
        line(c, "#283d40", 2.6, [rx, top, rx, base]);
        line(c, on ? "#38a3a7" : "#81b7af", 0.8, [rx, top, rx, base]);
        for (let yy = top + 12; yy < base - 4; yy += 22) leaf(c, rx, yy, 5, rx > x ? -0.5 : -2.6, palette.leafDark, 0.42);
      }
      for (let yy = top + 24; yy < base; yy += 40)
        line(c, on ? "rgba(109,231,203,.8)" : "rgba(203,145,75,.5)", 1.2, [x + w / 2 - 4, yy + 4, x + w / 2, yy, x + w / 2 + 4, yy + 4]);
      line(c, "#d19f62", 0.9, [x + w / 2, top, x + w / 2, y - 13]);
      casing(c, x - 6, top - 9, w + 12, 9, 4, "#c6883c", "#a34b5e");
      dot(c, x + w / 2, top - 4.4, 2.8, ink);
      dot(c, x + w / 2, top - 4.4, 1.9, on ? "#49a45c" : "#e54755");
      if (on) glow(c, x + w / 2, top - 4.4, 13, "73,164,92", 0.5);
      // A basket like an upturned flower.
      for (const s of [-1, 1]) line(c, "#c6873b", 1.2, [x + w / 2, y - 13, x + w / 2 + s * (w / 2 - 1), y]);
      box(c, x - 1.6, y - 0.2, w + 3.2, 5.6, 2.4, ink);
      box(c, x - 0.8, y, w + 1.6, 4.4, 1.8, vertical(c, y, y + 5, on ? "#38a3a7" : "#eec669", "#a7773d"));
    } else {
      const x = d.air.x * T,
        w = d.air.w * T,
        base = (d.air.y + d.air.h) * T,
        cx = x + w / 2;
      if (on) {
        const top = d.air.y * T;
        const shaft = c.createLinearGradient(0, base - 20, 0, base - 330);
        shaft.addColorStop(0, "rgba(109,231,203,.4)");
        shaft.addColorStop(1, "rgba(109,231,203,0)");
        poly(c, shaft, [x, base - 16, x + w, base - 16, x + w + 5, top, x - 5, top]);
        for (let i = 0; i < 16; i++) {
          const rise = reduced ? i * 33 : (t * 2.4 + i * 47) % (base - top),
            px = cx + Math.sin(rise / 26 + i) * (w * 0.4);
          c.globalAlpha = 0.7;
          line(c, "#aff2e2", 0.9, [px, base - 18 - rise, px + Math.cos(rise / 26 + i) * 1.4, base - 26 - rise]);
          c.globalAlpha = 1;
        }
        glow(c, cx, base - 12, 26, "83,227,193", 0.6);
      }
      casing(c, x - 4, base - 7, w + 8, 7, 3, "#336163", "#224748");
      dot(c, cx, base - 14, 12, ink, 8.4);
      dot(c, cx, base - 14, 10.8, "#1b3135", 7.3);
      c.save();
      c.translate(cx, base - 14);
      c.scale(1, 0.66);
      c.rotate(on && !reduced ? t / 3.2 : 0.4);
      for (let i = 0; i < 5; i++) {
        c.rotate(TAU / 5);
        leaf(c, 0, 0, 9.8, 0, on ? "#86ebd4" : "#83c3bb", 0.62);
      }
      dot(c, 0, 0, 2.4, "#edc25d");
      c.restore();
      c.beginPath();
      c.ellipse(cx, base - 14, 11.4, 7.8, 0, 0, TAU);
      c.strokeStyle = "#c6883c";
      c.lineWidth = 1.2;
      c.stroke();
    }
  }
}

function crane(c: Brush, g: Game) {
  const m = g.level.machines.crane,
    k = g.crane;
  if (!m || !k) return;
  const x = k.x * T,
    y = k.y * T,
    top = (m.liftY - 1.1) * T;
  const busy = k.phase === "lowering" || k.phase === "lifting" || k.phase === "moving";
  casing(c, x - 7, top - 6, 14, 6, 2.6, "#c6883c", "#a34b5e");
  line(c, ink, 2.2, [x, top, x, y - 12]);
  line(c, "#d19f62", 0.9, [x, top, x, y - 12]);
  if (busy) glow(c, x, y - 1, 24, "230,83,114", 0.55);
  // A horseshoe, poles down.
  for (const [w, col] of [[7, ink], [5, "#e54755"], [1.2, "#ee8590"]] as const) {
    c.beginPath();
    c.moveTo(x - 7, y - 3);
    c.lineTo(x - 7, y - 6);
    c.arc(x, y - 6, 7, Math.PI, 0);
    c.lineTo(x + 7, y - 3);
    c.strokeStyle = col;
    c.lineWidth = w;
    c.lineCap = "butt";
    c.stroke();
  }
  for (const s of [-1, 1]) {
    box(c, x + s * 7 - 3.5, y - 4, 7, 4.2, 0.8, ink);
    box(c, x + s * 7 - 2.6, y - 4, 5.2, 3.4, 0.5, busy ? "#ffffff" : "#a3d3cc");
  }
}

function vending(c: Brush, g: Game, t: number, reduced: boolean) {
  const m = g.level.machines.vending,
    v = g.vending;
  if (!m || !v) return;
  const x = m.x * T,
    y = m.y * T;
  const shake = v.phase === "up" && v.shakes && !reduced ? Math.sin(t * 1.9) * Math.min(2, v.shakes) * 0.7 : 0;
  const angle = v.phase === "tipping" ? (v.timer / 18) ** 2 * (Math.PI / 2) * v.dir : v.phase === "down" ? (Math.PI / 2) * v.dir : 0;
  const pivot = v.dir > 0 ? 9 : -9;
  c.save();
  c.translate(x + shake + (angle ? pivot : 0), y);
  c.rotate(angle);
  if (angle) c.translate(-pivot, 0);
  casing(c, -12, -34, 24, 33, 5, "#ce936b", "#294244");
  box(c, -9.4, -30, 13, 22, 3, "#142528");
  for (let i = 0; i < 9; i++) {
    const px = -7 + (i % 3) * 4.2,
      py = -26 + Math.floor(i / 3) * 7;
    dot(c, px, py, 1.5, cloth[i % 5]);
    line(c, "#30626a", 0.6, [px - 1.8, py + 2.6, px + 1.8, py + 2.6]);
  }
  c.globalAlpha = 0.3;
  poly(c, "#ffffff", [-8, -9, -4, -29, -1, -29, -5, -9]);
  c.globalAlpha = 1;
  dot(c, 7.6, -24, 1.9, "#eec669");
  for (const dy of [-18, -14.4]) dot(c, 7.6, dy, 1, "#38a3a7");
  box(c, -8, -6, 16, 3.2, 1.2, ink);
  leaf(c, 0, -34.4, 6, -2.2, palette.leafDark, 0.46);
  leaf(c, 0, -34.4, 6.4, -0.8, palette.leaf, 0.46);
  c.restore();
}

function tram(c: Brush, g: Game, t: number) {
  const b = tramBox(g);
  if (!b) return;
  const x = b.x * T,
    y = b.y * T,
    w = b.w * T,
    h = b.h * T,
    base = y + h;
  // A long glass beetle that runs on time.
  c.beginPath();
  c.moveTo(x, base - 5);
  c.lineTo(x, y + 10);
  c.quadraticCurveTo(x, y, x + 12, y);
  c.lineTo(x + w - 18, y);
  c.quadraticCurveTo(x + w, y + 2, x + w, base - 12);
  c.quadraticCurveTo(x + w, base - 5, x + w - 5, base - 5);
  c.closePath();
  c.strokeStyle = ink;
  c.lineWidth = 2;
  c.stroke();
  c.fillStyle = vertical(c, y, base, "#f0cb76", "#eab741", "#c65041");
  c.fill();
  for (let i = 0; i < 4; i++) {
    const wx = x + 7 + i * 24;
    box(c, wx, y + 7, 19, 13, 5, ink);
    box(c, wx + 1, y + 8, 17, 11, 4, vertical(c, y + 8, y + 19, "#a3f0de", "#328183"));
    poly(c, "rgba(255,255,255,.4)", [wx + 4, y + 18.6, wx + 8, y + 8.4, wx + 11, y + 8.4, wx + 7, y + 18.6]);
  }
  line(c, "#f9ebca", 1.6, [x + 3, base - 13, x + w - 4, base - 13]);
  leaf(c, x + w / 2, base - 7, 6, -2.5, "#624a3a", 0.5);
  leaf(c, x + w / 2, base - 7, 6, -0.6, "#624a3a", 0.5);
  box(c, x + 14, y - 5, 46, 4, 2, ink);
  box(c, x + 15, y - 4.4, 44, 2.6, 1.3, "#2d8386");
  for (const f of [0.16, 0.34, 0.66, 0.84]) {
    c.save();
    c.translate(x + w * f, base - 4.4);
    dot(c, 0, 0, 4.6, ink);
    dot(c, 0, 0, 3.3, "#83c3bb");
    c.rotate(b.x * 4);
    line(c, ink, 0.9, [-2.6, 0, 2.6, 0]);
    line(c, ink, 0.9, [0, -2.6, 0, 2.6]);
    c.restore();
  }
  dot(c, x + w - 3, base - 11, 2.6, "#faecce");
  glow(c, x + w, base - 11, 34 + Math.sin(t / 9) * 2, "242,212,142", 0.6);
}

function compactor(c: Brush, g: Game, t: number, reduced: boolean) {
  const m = g.level.machines.compactor,
    k = g.compactor;
  if (!m || !k) return;
  const x = m.x * T,
    w = m.w * T,
    plate = k.plate * T,
    top = (m.floor - 8) * T;
  box(c, x + w / 2 - 5, top, 10, plate - 8 - top, 2, ink);
  box(c, x + w / 2 - 4, top, 8, plate - 8 - top, 1, "#83c3bb");
  line(c, "#aad6d0", 1.2, [x + w / 2 - 2, top + 2, x + w / 2 - 2, plate - 9]);
  casing(c, x + 0.8, plate - 9, w - 1.6, 8.4, 2.6, "#edc25d", "#9c723e");
  c.save();
  c.beginPath();
  c.roundRect(x + 2, plate - 6, w - 4, 4, 1);
  c.clip();
  for (let i = -1; i < 10; i++) poly(c, "#23383b", [x + i * 10, plate, x + 5 + i * 10, plate, x + 10 + i * 10, plate - 7, x + 5 + i * 10, plate - 7]);
  c.restore();
  if (k.phase === "warning") {
    const lit = reduced || Math.floor(t / 8) % 2;
    for (const px of [x - 5, x + w + 5]) {
      dot(c, px, top - 12, 4, ink);
      dot(c, px, top - 12, 3, lit ? "#e54755" : "#554236");
      if (lit) glow(c, px, top - 12, 26, "228,68,88", 0.6);
    }
  }
}

export function drawMachines(c: Brush, g: Game, t: number, reduced: boolean) {
  devices(c, g, t, reduced);
  crane(c, g);
  vending(c, g, t, reduced);
  tram(c, g, t);
  compactor(c, g, t, reduced);
}

export function drawProp(c: Brush, kind: string, x: number, y: number, w: number, h: number) {
  switch (kind) {
    case "crate":
      box(c, x - 0.6, y - 0.4, w + 1.2, h + 0.4, 2, ink);
      box(c, x + 0.2, y + 0.4, w - 0.4, h - 1, 1.5, vertical(c, y, y + h, "#edc25d", "#957144"));
      box(c, x + 2.2, y + 2.4, w - 4.4, h - 5, 1, "#755c4b");
      line(c, "#f0cb76", 1.7, [x + 2.6, y + 2.8, x + w - 2.6, y + h - 3.2]);
      line(c, "#f0cb76", 1.7, [x + w - 2.6, y + 2.8, x + 2.6, y + h - 3.2]);
      return;
    case "pot":
      leaf(c, x + w / 2, y + 2, 7, -2.3, palette.leafDark, 0.46);
      leaf(c, x + w / 2, y + 2, 8, -1.5, palette.leaf, 0.42);
      leaf(c, x + w / 2, y + 2, 7, -0.7, "#49a45c", 0.46);
      poly(c, ink, [x - 0.4, y + 2, x + w + 0.4, y + 2, x + w - 1, y + h, x + 1, y + h]);
      poly(c, "#a47842", [x + 0.6, y + 2, x + w - 0.6, y + 2, x + w - 1.8, y + h - 0.6, x + 1.8, y + h - 0.6]);
      box(c, x - 1, y + 0.6, w + 2, 3.2, 1.4, ink);
      box(c, x - 0.4, y + 1.1, w + 0.8, 2.1, 1, "#cb924c");
      return;
    case "cube":
      box(c, x, y, w, h, 1.6, ink);
      box(c, x + 0.7, y + 0.7, w - 1.4, h - 1.4, 1.2, "#38565b");
      return;
    case "tire":
      dot(c, x + w / 2, y + h / 2, w / 2 + 0.4, ink, h / 2);
      dot(c, x + w / 2, y + h / 2, w / 2 - 0.8, "#293a3c", h / 2 - 0.9);
      dot(c, x + w / 2, y + h / 2, w / 4, "#c6873b", h / 4.4);
      dot(c, x + w / 2, y + h / 2, w / 7, ink, h / 8);
      return;
  }
}
