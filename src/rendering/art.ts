import type { Brush } from "./pixels";

// Two art pixels per simulation pixel. The indices below refer to the original
// 1536 × 1024 atlas grid so the sheets can be encoded at independent sizes.
export const DETAIL = 2;

const garden = {
  orange: [6, 125, 499, 356],
  glasshouse: [514, 113, 497, 393],
  pergola: [1027, 136, 503, 359],
  blossoms: [8, 586, 495, 374],
  ivy: [510, 601, 511, 329],
  flowers: [1024, 618, 510, 280],
};
const hardware = {
  ring: [18, 34, 484, 424],
  station: [560, 30, 425, 428],
  charger: [1032, 103, 493, 355],
  cart: [16, 535, 485, 453],
  cabinet: [523, 520, 461, 469],
  panels: [1004, 638, 530, 288],
};

const yard = {
  tank: [48, 115, 456, 330],
  bundle: [566, 108, 410, 337],
  pump: [1070, 141, 425, 302],
  lift: [40, 620, 443, 271],
  fan: [534, 580, 369, 316],
  tram: [969, 591, 540, 311],
};
const sprites = { ...garden, ...hardware, ...yard };

function load(name: string) {
  const image = new Image();
  image.src = "/art/" + name + ".webp";
  return image;
}

export function loadArt() {
  return {
    skyline: load("skyline"),
    arcades: load("arcades"),
    gardens: load("gardens"),
    machines: load("machines"),
    yard: load("yard"),
  };
}
export type Art = ReturnType<typeof loadArt>;
export type Plant = keyof typeof garden;

export function stamp(c: Brush, art: Art, key: keyof typeof sprites, x: number, y: number, w: number, h: number) {
  const sheet = key in garden ? art.gardens : key in hardware ? art.machines : art.yard;
  const scale = sheet.naturalWidth / 1536;
  if (!scale) return;
  const [u, v, sw, sh] = sprites[key];
  c.drawImage(sheet, u * scale, v * scale, sw * scale, sh * scale, x, y, w, h);
}
