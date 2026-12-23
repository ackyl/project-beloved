// Plants, trees and the glowing things that grow between them. Each is drawn
// from its base point (x, y) in world units.
import { blob, box, dot, glow, hash, leaf, line, mix, palette, poly, TAU, vertical, type Brush } from "./vector";

const at = (c: Brush, x: number, y: number, s: number, draw: () => void) => {
  c.save();
  c.translate(x, y);
  c.scale(s, Math.abs(s));
  draw();
  c.restore();
};

function scales(c: Brush, points: [number, number, number][], color: string) {
  c.strokeStyle = color;
  c.lineWidth = 1.1;
  c.lineCap = "round";
  for (const [x, y, r] of points) {
    c.beginPath();
    c.arc(x, y, r, 0.25, Math.PI * 0.8);
    c.stroke();
  }
}

/** The golden dripping tree: about 76 units tall and 72 wide at scale 1. */
export function goldTree(c: Brush, x: number, y: number, s = 1) {
  at(c, x, y, s, () => {
    glow(c, -4, -46, 58, "255,196,80", 0.32);
    // Trunk, coiled round itself.
    c.beginPath();
    c.moveTo(-19, 1);
    c.bezierCurveTo(-12, -3, -20, -12, -10, -18);
    c.bezierCurveTo(-1, -23, 6, -19, 4, -27);
    c.bezierCurveTo(1, -35, -10, -34, -13, -46);
    c.lineTo(-6, -48);
    c.bezierCurveTo(-3, -38, 11, -38, 12, -26);
    c.bezierCurveTo(13, -15, 4, -13, 7, -7);
    c.bezierCurveTo(9, -3, 16, -2, 21, 1);
    c.closePath();
    c.fillStyle = vertical(c, -48, 0, "#5b2ba0", "#35177a", "#1f0f55");
    c.fill();
    c.beginPath();
    c.moveTo(9, -22);
    c.bezierCurveTo(19, -22, 22, -28, 21, -38);
    c.moveTo(-10, -38);
    c.bezierCurveTo(-18, -42, -20, -47, -19, -53);
    c.strokeStyle = "#3f1c86";
    c.lineWidth = 3.4;
    c.lineCap = "round";
    c.stroke();
    c.beginPath();
    c.moveTo(-13, -2);
    c.bezierCurveTo(-9, -8, -13, -14, -5, -17);
    c.bezierCurveTo(4, -20, 9, -19, 8, -27);
    c.strokeStyle = "#7b4ad0";
    c.lineWidth = 1.3;
    c.stroke();
    for (const [gx, gy, r] of [[-9, -6, 1.9], [-2, -10, 1.3], [3, -3.5, 1.7], [-3, -2.5, 1.2], [8, -24, 1.1]]) {
      glow(c, gx, gy, r * 4, "80,240,255", 0.55);
      dot(c, gx, gy, r * 0.75, "#7ff6ff", r);
    }
    // Main crown: one heavy drape of leaves, melting down the left.
    c.beginPath();
    c.moveTo(-36, -13);
    c.bezierCurveTo(-41, -38, -34, -72, -6, -75);
    c.bezierCurveTo(20, -78, 34, -62, 32, -49);
    c.bezierCurveTo(28, -52, 25, -44, 20, -47);
    c.bezierCurveTo(16, -40, 9, -48, 4, -45);
    c.bezierCurveTo(-1, -38, -7, -48, -13, -43);
    c.bezierCurveTo(-18, -40, -17, -28, -20, -17);
    c.bezierCurveTo(-21, -8, -26, -14, -28, -8);
    c.bezierCurveTo(-30, -4, -35, -6, -36, -13);
    c.closePath();
    const crown = c.createLinearGradient(-20, -76, 6, -20);
    crown.addColorStop(0, "#fff08a");
    crown.addColorStop(0.3, "#ffc93c");
    crown.addColorStop(0.75, "#ff9f38");
    crown.addColorStop(1, "#f0703f");
    c.fillStyle = crown;
    c.fill();
    scales(c, [[-22, -58, 7], [-9, -64, 7], [5, -62, 7], [17, -57, 6], [-28, -44, 6], [-15, -50, 7], [-1, -53, 7], [12, -52, 6], [-29, -30, 6], [-24, -22, 5]], "rgba(232,105,40,.55)");
    c.beginPath();
    c.moveTo(-28, -56);
    c.bezierCurveTo(-23, -69, -12, -72, -3, -71);
    c.strokeStyle = "rgba(255,255,230,.8)";
    c.lineWidth = 2;
    c.stroke();
    // Second crown on the right branch.
    c.beginPath();
    c.moveTo(12, -22);
    c.bezierCurveTo(10, -36, 16, -44, 24, -43);
    c.bezierCurveTo(33, -42, 36, -34, 35, -27);
    c.bezierCurveTo(33, -30, 31, -25, 28, -28);
    c.bezierCurveTo(25, -24, 22, -29, 19, -26);
    c.bezierCurveTo(17, -16, 13, -17, 12, -22);
    c.closePath();
    c.fillStyle = vertical(c, -44, -18, "#ffe06a", "#ff9a3a");
    c.fill();
    scales(c, [[20, -35, 4], [28, -34, 4]], "rgba(232,105,40,.55)");
    for (const [dx, dy, len] of [[-32, -8, 7], [-24, -10, 10], [31, -27, 13], [20, -27, 6], [18, -45, 6]])
      line(c, "#ffb63d", 0.8, [dx, dy, dx, dy + len]);
  });
}

/** A rounded forest crown with leafy lower edge. Used big in the distance and small nearby. */
export function crown(c: Brush, x: number, y: number, w: number, h: number, light: string, dark: string, seed: number) {
  const n = Math.max(6, Math.round(w / (h * 0.32)));
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const f = i / (n - 1),
      r = h * mix(0.3, 0.46, hash(seed, i)) * (0.72 + Math.sin(f * Math.PI) * 0.4);
    const px = x - w / 2 + r * 0.8 + f * (w - r * 1.6),
      py = y - h * 0.32 - Math.sin(f * Math.PI) * h * 0.3 + (hash(seed, i + 9) - 0.5) * h * 0.14;
    c.moveTo(px + r, py);
    c.arc(px, py, r, 0, TAU);
  }
  c.fillStyle = vertical(c, y - h, y + h * 0.1, light, dark);
  c.fill();
  const tips = Math.round(w / 9);
  for (let i = 0; i < tips; i++) {
    const f = (i + 0.5) / tips,
      px = x - w * 0.46 + f * w * 0.92;
    const drop = y - h * 0.12 + (Math.sin(f * Math.PI) - 1) * h * 0.14 + hash(seed, i + 30) * h * 0.08;
    leaf(c, px, drop - h * 0.12, h * mix(0.18, 0.34, hash(seed, i + 50)), Math.PI / 2 + (hash(seed, i + 70) - 0.5), dark, 0.42);
  }
}

/** A leaning, forked trunk. */
export function trunk(c: Brush, x: number, y: number, h: number, w: number, color: string, shade: string, seed: number) {
  const lean = (hash(seed, 1) - 0.5) * h * 0.3;
  c.beginPath();
  c.moveTo(x - w * 1.5, y);
  c.bezierCurveTo(x - w * 0.4, y - h * 0.1, x - w * 0.8 + lean * 0.3, y - h * 0.6, x - w * 0.45 + lean, y - h);
  c.lineTo(x + w * 0.4 + lean, y - h);
  c.bezierCurveTo(x + w * 0.6 + lean * 0.3, y - h * 0.6, x + w * 0.5, y - h * 0.12, x + w * 1.6, y);
  c.closePath();
  c.fillStyle = vertical(c, y - h, y, shade, color);
  c.fill();
  c.strokeStyle = shade;
  c.lineCap = "round";
  for (let i = 0; i < 3; i++) {
    const side = i % 2 ? 1 : -1,
      from = y - h * (0.5 + i * 0.14),
      bx = x + lean * (0.5 + i * 0.14);
    c.lineWidth = w * (0.55 - i * 0.1);
    c.beginPath();
    c.moveTo(bx, from);
    c.quadraticCurveTo(bx + side * h * 0.12, from - h * 0.04, bx + side * h * (0.2 + hash(seed, i) * 0.1), from - h * 0.24);
    c.stroke();
  }
}

/** Overlapping round bushes, paler where the light catches the top. */
export function bushes(c: Brush, x: number, y: number, w: number, h: number, light: string, dark: string, seed: number) {
  const n = Math.max(3, Math.round(w / (h * 0.8)));
  for (let i = 0; i < n; i++) {
    const r = h * mix(0.55, 1, hash(seed, i)),
      px = x + ((i + 0.5) / n) * w + (hash(seed, i + 5) - 0.5) * h * 0.4;
    c.beginPath();
    c.arc(px, y, r, Math.PI, 0);
    c.closePath();
    c.fillStyle = vertical(c, y - r, y, light, dark);
    c.fill();
  }
}

export function fern(c: Brush, x: number, y: number, s: number, light = palette.leaf, dark = palette.leafDark) {
  const n = 7;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.36;
    leaf(c, x, y, s * (1 - Math.abs(i - 3) * 0.1), a, i % 2 ? light : dark, 0.2);
  }
}

/** Tall grass-like glow reeds. */
export function reeds(c: Brush, x: number, y: number, s: number, seed: number, color = "#ff8fd0") {
  for (let i = 0; i < 5; i++) {
    const dx = (i - 2) * s * 0.16,
      h = s * mix(0.6, 1.1, hash(seed, i)),
      bend = (hash(seed, i + 8) - 0.5) * s * 0.4;
    c.beginPath();
    c.moveTo(x + dx, y);
    c.quadraticCurveTo(x + dx, y - h * 0.6, x + dx + bend, y - h);
    c.strokeStyle = "#3f9fb8";
    c.lineWidth = Math.max(0.6, s * 0.035);
    c.stroke();
    glow(c, x + dx + bend, y - h, s * 0.22, "255,150,220", 0.45);
    dot(c, x + dx + bend, y - h, s * 0.06, color, s * 0.09);
  }
}

export function mushroom(c: Brush, x: number, y: number, s: number, cap = "#ff6fb5", under = "#7a2bb0") {
  c.beginPath();
  c.moveTo(x - s * 0.12, y);
  c.quadraticCurveTo(x - s * 0.02, y - s * 0.4, x - s * 0.08, y - s * 0.7);
  c.lineTo(x + s * 0.1, y - s * 0.7);
  c.quadraticCurveTo(x + s * 0.08, y - s * 0.3, x + s * 0.16, y);
  c.closePath();
  c.fillStyle = "#e8c9ff";
  c.fill();
  dot(c, x, y - s * 0.66, s * 0.46, under, s * 0.12);
  c.beginPath();
  c.moveTo(x - s * 0.52, y - s * 0.66);
  c.bezierCurveTo(x - s * 0.46, y - s * 1.2, x + s * 0.46, y - s * 1.2, x + s * 0.52, y - s * 0.66);
  c.quadraticCurveTo(x, y - s * 0.8, x - s * 0.52, y - s * 0.66);
  c.fillStyle = vertical(c, y - s * 1.1, y - s * 0.6, cap, under);
  c.fill();
  for (const [dx, dy, r] of [[-0.2, 0.86, 0.06], [0.06, 0.96, 0.05], [0.26, 0.82, 0.05]]) dot(c, x + dx * s, y - dy * s, r * s, "#fff1b8");
}

/** Solarpunk's sunflower: the petals are little solar panels. */
export function solarBloom(c: Brush, x: number, y: number, h: number, face = -0.35) {
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(x - h * 0.08, y - h * 0.5, x + h * 0.02, y - h * 0.8);
  c.strokeStyle = "#1f8c9a";
  c.lineWidth = h * 0.05;
  c.lineCap = "round";
  c.stroke();
  leaf(c, x - h * 0.02, y - h * 0.3, h * 0.3, -2.7, palette.leafDark, 0.3);
  leaf(c, x - h * 0.02, y - h * 0.42, h * 0.3, -0.5, palette.leaf, 0.3);
  c.save();
  c.translate(x + h * 0.02, y - h * 0.8);
  c.rotate(face);
  c.scale(1, 0.72);
  const r = h * 0.27;
  for (let i = 0; i < 7; i++) {
    c.save();
    c.rotate((i * TAU) / 7);
    box(c, r * 0.28, -r * 0.36, r * 0.86, r * 0.72, r * 0.2, "#1a49b8");
    box(c, r * 0.34, -r * 0.29, r * 0.74, r * 0.58, r * 0.15, i % 2 ? "#4fb4ff" : "#3a93f8");
    line(c, "#c4f1ff", r * 0.06, [r * 0.71, -r * 0.24, r * 0.71, r * 0.24]);
    c.restore();
  }
  dot(c, 0, 0, r * 0.4, "#ff9d3c");
  dot(c, 0, 0, r * 0.26, "#ffe98a");
  c.restore();
}

export function crystals(c: Brush, x: number, y: number, s: number) {
  glow(c, x, y - s * 0.4, s * 1.3, "90,235,255", 0.4);
  for (const [dx, h, w, a] of [[-0.3, 0.7, 0.14, -0.35], [0.28, 0.6, 0.13, 0.4], [0, 1, 0.18, 0.03]]) {
    c.save();
    c.translate(x + dx * s, y);
    c.rotate(a);
    poly(c, "#1c9fd8", [-w * s, 0, -w * s, -h * s * 0.7, 0, -h * s, w * s, -h * s * 0.7, w * s, 0]);
    poly(c, "#8ff6ff", [-w * s, 0, -w * s, -h * s * 0.7, 0, -h * s, -w * s * 0.1, 0]);
    c.restore();
  }
}

/** A pot of something, for windowsills and corners. */
export function potted(c: Brush, x: number, y: number, s: number, kind = 0) {
  poly(c, palette.copperDark, [x - s * 0.34, y - s * 0.42, x + s * 0.34, y - s * 0.42, x + s * 0.24, y, x - s * 0.24, y]);
  poly(c, palette.copper, [x - s * 0.34, y - s * 0.42, x + s * 0.05, y - s * 0.42, x, y, x - s * 0.24, y]);
  box(c, x - s * 0.4, y - s * 0.5, s * 0.8, s * 0.14, s * 0.05, "#ffb27a");
  if (kind === 0) fern(c, x, y - s * 0.48, s * 0.95);
  else if (kind === 1) reeds(c, x, y - s * 0.48, s * 0.9, x);
  else solarBloom(c, x, y - s * 0.46, s * 1.4);
}

/** Vines hanging from a ceiling or ledge. */
export function vines(c: Brush, x: number, y: number, w: number, h: number, seed: number, bloom = "#ff7fc4") {
  const n = Math.round(w / 7);
  for (let i = 0; i < n; i++) {
    const px = x + ((i + 0.5) / n) * w,
      len = h * mix(0.35, 1, hash(seed, i)),
      sway = (hash(seed, i + 4) - 0.5) * 6;
    c.beginPath();
    c.moveTo(px, y);
    c.quadraticCurveTo(px + sway, y + len * 0.5, px + sway * 0.5, y + len);
    c.strokeStyle = "#1f7f96";
    c.lineWidth = 0.9;
    c.stroke();
    for (let j = 2; j < len; j += 4) {
      const f = j / len,
        lx = px + sway * (f < 0.5 ? f * 1.4 : 0.7 - (f - 0.5) * 0.4);
      leaf(c, lx, y + j, 3.6, j % 8 < 4 ? 0.5 : 2.6, (i + j) % 3 ? palette.leafDark : "#35c79f", 0.42);
    }
    if (hash(seed, i + 11) > 0.5) {
      dot(c, px + sway * 0.5, y + len, 1.7, bloom);
      dot(c, px + sway * 0.5, y + len, 0.7, "#fff0b0");
    }
  }
}

/** Rounded stepping stone or fallen fruit clumps along the moss, as in a storybook. */
export function mossClumps(c: Brush, x: number, y: number, w: number, seed: number) {
  const n = Math.round(w / 9);
  for (let i = 0; i < n; i++) {
    const px = x + ((i + hash(seed, i) * 0.7) / n) * w,
      r = mix(2.6, 5.4, hash(seed, i + 3));
    blob(c, [px - r, y, px - r * 0.8, y - r * 0.9, px, y - r * 1.25, px + r * 0.9, y - r * 0.8, px + r, y]);
    c.fillStyle = i % 2 ? "#ff9a4a" : "#ffad4f";
    c.fill();
  }
}
