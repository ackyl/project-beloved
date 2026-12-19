import { tileAt, type Level } from "../game/level/level";
import { brush, type Brush, type Rect } from "./pixels";
import { DETAIL, stamp, type Art, type Plant } from "./art";

export const T = 16;

export function hash(a: number, b = 0) {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/** Slide across a single continuous panorama, keeping the horizon in view even on ultrawide screens. */
export function panorama(w: number, h: number, camX: number, camY: number, level: Pick<Level, "w" | "h">) {
  const overflow = Math.max(0, level.w * T - w);
  const width = Math.max(h * 2.4, w + overflow * 0.17);
  const height = width / 2;
  const x = (w - width) / 2 + (overflow / 2 - camX) * 0.17;
  const progress = camY / Math.max(1, level.h * T - h);
  const y = -(height - h) * (0.05 + 0.65 * progress);
  return { x: Math.round(x), y: Math.round(y), width: Math.ceil(width), height: Math.ceil(height) };
}

const shadow = "#503535";
const bronze = "#a25b35";

function masonry(r: Rect, x: number, y: number, tx: number, ty: number, ledge: boolean) {
  const seed = hash(tx, ty);
  r(x, y, T, T, seed < 0.3 ? "#e6a777" : "#edb588");
  r(x, y + 7, 16, 1, "#cf8c63");
  r(x + 6, y + 8, 1, 7, "#d08d63");
  r(x, y, 1, 7, "#c4815f");
  r(x + 1, y, 15, 1, "#ffdbac");
  for (let i = 0; i < 8; i++) {
    r(x + hash(tx + i, ty) * 14, y + hash(ty, tx + i) * 14, 1, 1, i % 2 ? "#ffd29c" : "#d9986e");
  }
  if (ledge) {
    r(x, y, 16, 2, "#fff6ce");
    r(x, y + 2, 16, 3, seed > 0.5 ? "#ffddab" : "#f8cd93");
    r(x, y + 1, 1, 4, "#bb7651");
    r(x + 1, y + 2, 1, 3, "#fff3cb");
    r(x, y + 5, 16, 2, bronze);
    r(x, y + 7, 16, 1, "#f6bf8a");
    r(x, y + 8, 16, 7, "rgba(128,57,44,.23)");
    r(x, y + 14, 16, 2, "#8f503c");
  }
}

function tile(r: Rect, level: Level, tx: number, ty: number) {
  const ch = tileAt(level, tx, ty);
  const above = tileAt(level, tx, ty - 1);
  const x = tx * T, y = ty * T;
  switch (ch) {
    case "#":
      if (above !== "#") masonry(r, x, y, tx, ty, true);
      break;
    case "B": {
      const left = tileAt(level, tx - 1, ty) === "B";
      const right = tileAt(level, tx + 1, ty) === "B";
      masonry(r, x, y, tx, ty, above !== "B" || ty === 18 || ty === 24);
      if (!left) {
        r(x, y, 1, 16, bronze);
        r(x + 1, y, 2, 16, "#ffe2b1");
      }
      if (!right) {
        r(x + 12, y + 2, 3, 14, "#cb8058");
        r(x + 15, y, 1, 16, bronze);
      }
      break;
    }
    case "M": {
      const bright = hash(tx, ty) > 0.6;
      r(x, y, T, T, "#263e46");
      r(x + 1, y + 1, 14, 13, bright ? "#568e89" : "#41767a");
      r(x, y, 16, 1, above === "M" ? "#76aba0" : "#ffdda0");
      r(x + 1, y + 1, 1, 12, "#8cba9e");
      r(x + 2, y + 12, 13, 2, "#346069");
      for (const i of [3, 12]) r(x + i, y + 2, 1, 1, "#f6c27d");
      for (let i = 5; i <= 10; i += 2) {
        r(x + 4, y + i, 8, 1, "#203947");
        r(x + 4, y + i + 1, 8, 1, "#689a92");
      }
      if (bright) r(x + 10, y + 12, 4, 1, "#efa248");
      break;
    }
    case "=":
    case "_":
      r(x, y, T, 6, shadow);
      r(x, y, T, 1, "#fff6ca");
      r(x, y + 1, T - 1, 2, "#f3b969");
      r(x, y + 3, T, 1, bronze);
      r(x + 5, y + 4, 6, 4, "#30454a");
      r(x + 6, y + 4, 4, 2, "#aa6b45");
      r(x + 7, y + 5, 2, 1, "#ffca66");
      break;
    case "H":
    case "L":
      for (const dx of [1, 12]) {
        r(x + dx, y, 3, T, "#412c31");
        r(x + dx + 1, y, 1, T, "#f59739");
      }
      for (let rung = 0; rung < T; rung += 8) {
        r(x + 2, y + rung, 12, 4, "#58332b");
        r(x + 2, y + rung, 12, 2, "#ffb443");
        r(x + 3, y + rung, 10, 1, "#fff1a5");
        r(x + 2, y + rung + 2, 1, 1, "#d67630");
      }
      break;
  }
}

// World-space planting plan. Hanging foliage starts below walkable edges.
type Planting = [Plant, number, number, number, number];
const gardens: Planting[] = [
  ["glasshouse", -1, 30.55, 124, 92], ["orange", 10.8, 27.25, 109, 78],
  ["flowers", 14, 30, 38, 22], ["flowers", 20.7, 30, 48, 26],
  ["pergola", 19.7, 24.1, 74, 53], ["flowers", 23.8, 18, 52, 29],
  ["glasshouse", 29.3, 18.55, 122, 92], ["orange", 35.5, 18.2, 99, 70],
  ["flowers", 37, 18.15, 78, 34], ["pergola", 43.4, 18, 72, 56],
  ["flowers", 48.7, 30, 42, 23], ["orange", 52.5, 30.16, 116, 83],
  ["flowers", 58, 30, 43, 22], ["pergola", 65, 22, 91, 65],
  ["glasshouse", 70, 22.5, 102, 76], ["flowers", 75, 30, 52, 26],
  ["orange", 79, 30, 93, 69], ["pergola", 82.4, 19.3, 109, 73],
  ["flowers", 88.9, 19, 35, 21], ["flowers", 96.4, 27, 43, 20],
  ["flowers", 97.6, 16, 56, 26], ["orange", 110.6, 30, 88, 64],
  ["flowers", 101, 9, 38, 19],
];

const trails: Planting[] = [
  ["ivy", 8.6, 27, 48, 29], ["blossoms", 21, 24, 42, 34],
  ["ivy", 22.6, 18, 49, 54], ["blossoms", 28, 18, 78, 45],
  ["ivy", 34.3, 18, 58, 32], ["ivy", 39, 18, 75, 38],
  ["blossoms", 45, 18, 58, 59], ["ivy", 23, 24, 47, 33],
  ["blossoms", 26, 24, 70, 43], ["ivy", 33, 24, 78, 30],
  ["ivy", 39, 24, 47, 28], ["blossoms", 44.4, 24, 61, 41],
  ["ivy", 62.3, 24, 37, 26], ["blossoms", 66, 22, 88, 50],
  ["ivy", 71.5, 22, 68, 48], ["ivy", 80, 19, 43, 26],
  ["ivy", 97.5, 16, 48, 26], ["blossoms", 101, 9, 42, 24],
];

/** Bake the static world once. Animation, interactive props and parallax stay live. */
function compose(level: Level, art: Art) {
  const layer = document.createElement("canvas");
  layer.width = level.w * T * DETAIL;
  layer.height = level.h * T * DETAIL;
  const c = layer.getContext("2d")!;
  c.scale(DETAIL, DETAIL);
  const r = brush(c);
  // Recessed arches below street level, clipped at the canal and compactor.
  for (let start = 0; start < level.w; start++) {
    if (tileAt(level, start, 30) !== "#") continue;
    let end = start + 1;
    while (end < level.w && tileAt(level, end, 30) === "#") end++;
    c.save();
    c.beginPath();
    c.rect(start * T, 30 * T, (end - start) * T, 3 * T);
    c.clip();
    for (let i = start; i < end; i += 20)
      c.drawImage(art.arcades, 0, 0, 1774, 430, i * T, 30 * T + 9, 20 * T, 80);
    r(start * T, 30 * T, (end - start) * T, 48, "rgba(49,28,36,.27)");
    c.restore();
    start = end - 1;
  }
  for (const [name, x, y, w, h] of gardens)
    stamp(c, art, name, Math.round(x * T - w / 2), Math.round(y * T - h), w, h);

  for (const d of level.decor) {
    if (d.kind !== "observationBay") continue;
    const ground = d.y === 30;
    const x = 23 * T, y = (d.y - 5) * T;
    c.drawImage(art.arcades, 0, ground ? 444 : 0, 1774, 430, x, y, 22 * T, 5 * T);
    const shade = c.createLinearGradient(0, y, 0, y + 80);
    shade.addColorStop(0, "rgba(44,32,45,.20)");
    shade.addColorStop(0.44, "rgba(44,32,45,.03)");
    shade.addColorStop(1, ground ? "rgba(22,44,58,.42)" : "rgba(31,46,51,.18)");
    c.fillStyle = shade;
    c.fillRect(x, y, 22 * T, 5 * T);
  }
  for (let y = 0; y < level.h; y++)
    for (let x = 0; x < level.w; x++) tile(r, level, x, y);

  // The tin shack has a scrap-metal end wall, with an inhabited facade behind it.
  c.drawImage(art.arcades, 0, 0, 554, 424, 64 * T, 22 * T + 12, 9 * T, 116);
  // The tank and salvage bales share the teal edging of magnetic walls.
  c.clearRect(38 * T, 15 * T, 4 * T, 3 * T);
  stamp(c, art, "tank", 38 * T - 7, 15 * T - 10, 79, 58);
  r(38 * T, 15 * T, 4 * T, 1, "#ffecb1");
  for (const [x, y, width, height] of [[80, 27, 3, 3], [83, 27, 3, 3], [82, 24, 3, 3],
    [95, 27, 3, 3], [98, 27, 4, 3], [97, 25, 3, 2]]) {
    c.clearRect(x * T, y * T, width * T, height * T);
    stamp(c, art, "bundle", x * T - 6, y * T - 3, width * T + 12, height * T + 3);
    r(x * T, y * T, width * T, 1, "#ffe5aa");
  }
  for (const [name, x, y, w, h] of trails)
    stamp(c, art, name, Math.round(x * T - w / 2), y * T + 4, w, h);
  for (let x = 0; x < level.w; x += 2) {
    if (tileAt(level, x, 30) !== "#" || tileAt(level, x + 1, 30) !== "#") continue;
    const h = 13 + Math.floor(hash(x, 2) * 27);
    stamp(c, art, x % 14 === 6 ? "blossoms" : "ivy", x * T - 2, 30 * T + 4, 37, h);
  }
  return layer;
}

export function scenery(art: Art) {
  let layer: HTMLCanvasElement | undefined;
  return (c: Brush, level: Level, w: number, h: number, camX: number, camY: number) => {
    layer ??= compose(level, art);
    const sky = panorama(w, h, camX, camY, level);
    c.drawImage(art.skyline, sky.x, sky.y, sky.width, sky.height);
    c.drawImage(layer, -camX, -camY, level.w * T, level.h * T);
  };
}
