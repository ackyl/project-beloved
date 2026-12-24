// The four neighbours: drawn as simple jointed figures so they can breathe,
// turn to look at the android, and wave their hands about when they talk.
import type { NeighbourId } from "../game/level/level";
import { box, dot, glow, leaf, line, palette, poly, vertical, type Brush } from "./vector";

const ink = palette.ink;
type Mood = { t: number; look: 1 | -1; talk: number };

/** A sleeve and hand in two bones, with a dark edge. Returns the hand. */
function arm(c: Brush, x: number, y: number, a: number, b: number, sleeve: string, hand: string, w = 3.2) {
  const ex = x + Math.sin(a) * 5,
    ey = y + Math.cos(a) * 5,
    hx = ex + Math.sin(a + b) * 5,
    hy = ey + Math.cos(a + b) * 5;
  dot(c, hx, hy, 2.3, ink);
  line(c, ink, w + 1.3, [x, y, ex, ey, hx - Math.sin(a + b), hy - Math.cos(a + b)]);
  dot(c, hx, hy, 1.7, hand);
  line(c, sleeve, w, [x, y, ex, ey, hx - Math.sin(a + b) * 1.4, hy - Math.cos(a + b) * 1.4]);
  return { x: hx, y: hy };
}

function legs(c: Brush, color: string, boots: string, spread = 2.4) {
  for (const s of [-1, 1]) {
    line(c, ink, 4.6, [s * spread, -8, s * spread, -1.8]);
    line(c, color, 3.3, [s * spread, -8, s * spread, -2.4]);
    box(c, s * spread - 2.4, -2.9, 5.6, 3.1, 1.4, ink);
    box(c, s * spread - 1.9, -2.5, 4.7, 2.2, 1, boots);
  }
}

function coat(c: Brush, top: number, w: number, hem: number, light: string, dark: string) {
  c.beginPath();
  c.moveTo(-w * 0.72, top);
  c.quadraticCurveTo(0, top - 2, w * 0.72, top);
  c.quadraticCurveTo(w * 1.02, (top + hem) / 2, hem > -7 ? w * 1.15 : w * 0.95, hem);
  c.quadraticCurveTo(0, hem + 1.6, hem > -7 ? -w * 1.15 : -w * 0.95, hem);
  c.quadraticCurveTo(-w * 1.02, (top + hem) / 2, -w * 0.72, top);
  c.closePath();
  c.strokeStyle = ink;
  c.lineWidth = 1.3;
  c.lineJoin = "round";
  c.stroke();
  c.fillStyle = vertical(c, top, hem, light, dark);
  c.fill();
}

/** Head, facing +x, centred on the origin. */
function face(c: Brush, skin: string, shade: string, m: Mood, r = 5.6) {
  dot(c, 0, 0, r + 0.65, ink);
  dot(c, 0, 0, r, skin);
  c.save();
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.clip();
  dot(c, -r * 0.7, r * 0.5, r * 0.8, shade);
  c.restore();
  const blink = m.t % 230 > 223;
  for (const x of [0.9, 3.9])
    if (blink) line(c, ink, 0.7, [x - 0.6, 0.1, x + 0.6, 0.1]);
    else dot(c, x, 0, 0.7, ink, 1);
  dot(c, 0.2, 2, 1, "rgba(230,83,104,.45)", 0.7);
  if (m.talk > 0 && Math.sin(m.t / 2.4) > -0.2) dot(c, 2.6, 2.7, 1, "#523d2f", 0.9);
  else {
    c.beginPath();
    c.arc(2.5, 1.7, 1.2, 0.3, Math.PI - 0.5);
    c.strokeStyle = ink;
    c.lineWidth = 0.6;
    c.stroke();
  }
}

const people: Record<NeighbourId, (c: Brush, m: Mood, breath: number, wave: number) => void> = {
  // Pell: silver bun, kitchen apron, a bowl that is always full.
  pell(c, m, breath, wave) {
    legs(c, "#2a3e40", "#c6873b");
    arm(c, -4.4, -16 + breath, -0.5 - wave * 0.4, 0.7, "#e8607f", "#c1955f");
    coat(c, -18 + breath, 5.8, -5, "#ea6c86", "#8d6850");
    c.beginPath();
    c.moveTo(-3, -16 + breath);
    c.lineTo(4.2, -16 + breath);
    c.quadraticCurveTo(6, -9, 5.4, -4.6);
    c.quadraticCurveTo(0.6, -3.2, -4.4, -4.6);
    c.quadraticCurveTo(-5, -10, -3, -16 + breath);
    c.fillStyle = "#f9ebca";
    c.fill();
    box(c, -1.6, -10, 5, 3.6, 1.2, "#d3a266");
    c.save();
    c.translate(0.4, -23.4 + breath * 1.3);
    dot(c, -2.6, -6.4, 3.6, ink);
    dot(c, -2.6, -6.4, 2.9, "#afc7c4");
    face(c, "#c79b66", "#af8a5c", m);
    c.beginPath();
    c.arc(0, 0, 6, Math.PI * 0.72, Math.PI * 1.86);
    c.quadraticCurveTo(1, -3.6, -3.2, -1.4);
    c.quadraticCurveTo(-4, 1.6, -4.4, 3.8);
    c.closePath();
    c.fillStyle = "#b7d4d0";
    c.fill();
    line(c, "#e54755", 0.9, [-5.4, -8.8, 0.4, -4.4]);
    c.restore();
    const h = arm(c, 4, -15.4 + breath, 0.75, 1 + wave * 0.5, "#e8607f", "#c1955f");
    c.beginPath();
    c.arc(h.x + 2.4, h.y - 1.6, 4, 0, Math.PI);
    c.closePath();
    c.fillStyle = ink;
    c.fill();
    c.beginPath();
    c.arc(h.x + 2.4, h.y - 1.4, 3.3, 0, Math.PI);
    c.closePath();
    c.fillStyle = "#50c2a8";
    c.fill();
    line(c, "#eec669", 1, [h.x - 0.4, h.y - 1.8, h.x + 5, h.y - 1.8]);
    for (const i of [0, 1]) {
      const k = (m.t / 60 + i * 0.5) % 1;
      dot(c, h.x + 1.4 + i * 2 + Math.sin(m.t / 14 + i) * 0.8, h.y - 4 - k * 8, 0.8 + k * 1.3, `rgba(255,255,255,${0.5 * (1 - k)})`);
    }
  },
  // Rook: cropped bomber, headset, and the tablet used for scoring.
  rook(c, m, breath, wave) {
    legs(c, "#24383c", "#50c2a8", 2.1);
    arm(c, -3.8, -13.6 + breath, -0.35 - wave * 1.6, 0.4, "#2f646a", "#7c674e", 3);
    coat(c, -15.4 + breath, 5, -6.8, "#2d727a", "#2a474a");
    line(c, "#edc25d", 1, [1, -15 + breath, 1.2, -7]);
    box(c, -4.8, -8.2, 9.8, 1.9, 0.9, "#c78458");
    c.save();
    c.translate(0.3, -20.6 + breath * 1.3);
    // A big soft cloud of hair.
    for (const [x, y, r] of [[-3.6, -2.4, 4.4], [0, -4.8, 4.4], [3.4, -3.8, 3.2], [-4.6, 1.4, 3.2]]) dot(c, x, y, r + 0.7, ink);
    for (const [x, y, r] of [[-3.6, -2.4, 4.4], [0, -4.8, 4.4], [3.4, -3.8, 3.2], [-4.6, 1.4, 3.2]]) dot(c, x, y, r, "#23383a");
    face(c, "#8d7252", "#6b5b48", m, 5.1);
    for (const [x, y, r] of [[-2.6, -4.2, 2.6], [0.6, -4.9, 2.4], [-4.4, -1.6, 2]]) dot(c, x, y, r, "#2a4143");
    c.beginPath();
    c.arc(-0.6, -0.6, 6.8, Math.PI * 1.02, Math.PI * 1.7);
    c.strokeStyle = "#50c2a8";
    c.lineWidth = 1.3;
    c.stroke();
    box(c, -5, -1.4, 3, 4.4, 1.4, "#c6873b");
    line(c, "#50c2a8", 0.7, [-3.4, 2.6, 0.6, 4.2]);
    c.restore();
    const h = arm(c, 3.4, -13.4 + breath, 0.6, 1.15, "#2f646a", "#7c674e", 3);
    c.save();
    c.translate(h.x + 1, h.y - 1.4);
    c.rotate(-0.3);
    glow(c, 0, -2, 9, "86,228,195", 0.4);
    box(c, -3.2, -5, 6.4, 8, 1.2, ink);
    box(c, -2.5, -4.3, 5, 6.6, 0.8, "#38a3a7");
    for (const dy of [-2.8, -1, 0.8]) line(c, "#243d42", 0.6, [-1.6, dy, 1.4, dy]);
    c.restore();
  },
  // Bas: hard hat, respirator, big gauntlets.
  bas(c, m, breath, wave) {
    legs(c, "#243a3e", "#584940", 3);
    arm(c, -6.2, -18 + breath, -0.3, 0.35, "#ba7e36", "#3a6167", 4.2);
    coat(c, -20.6 + breath, 7.4, -6.4, "#355a5c", "#234648");
    c.beginPath();
    c.roundRect(-4.4, -17 + breath, 9.4, 10, 2);
    c.fillStyle = "#c6873b";
    c.fill();
    for (const x of [-3.4, 4]) line(c, "#c6873b", 1.7, [x, -20 + breath, x, -15 + breath]);
    box(c, -1.8, -13.6 + breath, 4.6, 3.8, 0.9, "#be584a");
    c.save();
    c.translate(0.6, -25.6 + breath * 1.2);
    face(c, "#a88357", "#9d645a", m, 6);
    // Moustache and half-lowered respirator.
    c.beginPath();
    c.ellipse(2.8, 1.8, 3.2, 1.4, 0.1, 0, Math.PI * 2);
    c.fillStyle = "#323e40";
    c.fill();
    box(c, 0, 4, 6.4, 3.8, 1.8, ink);
    box(c, 0.6, 4.5, 5.2, 2.8, 1.4, "#406065");
    dot(c, 1.6, 6, 0.9, "#edc25d");
    dot(c, 4.8, 6, 0.9, "#edc25d");
    c.beginPath();
    c.arc(-0.2, -1.8, 6.9, Math.PI, 0);
    c.closePath();
    c.strokeStyle = ink;
    c.lineWidth = 1.3;
    c.stroke();
    c.fillStyle = vertical(c, -9, -2, "#f0cb76", "#b47a34");
    c.fill();
    box(c, -8, -3, 17, 2.5, 1.2, ink);
    box(c, -7.4, -2.6, 15.8, 1.6, 0.8, "#ebbc4d");
    dot(c, 3.4, -5.6, 2, ink);
    dot(c, 3.4, -5.6, 1.3, "#a3f0de");
    c.restore();
    arm(c, 6, -17.8 + breath, 0.4 + wave * 0.9, 0.5 + wave * 0.6, "#ba7e36", "#3a6167", 4.2);
  },
  // Juniper: an enormous garden hat, grow coat, watering can.
  juniper(c, m, breath, wave) {
    legs(c, "#305054", "#3f9a84", 2.2);
    arm(c, -4.2, -16.4 + breath, -0.55 - wave, 0.6, "#3c7d49", "#5f5243");
    coat(c, -18.6 + breath, 5.6, -3.6, "#3d8e4e", "#27715f");
    line(c, "#1d6151", 0.8, [1, -17.6 + breath, 1.6, -4.4]);
    for (const y of [-14, -10.6, -7.2]) dot(c, 2.6, y, 0.7, "#f1d184");
    leaf(c, -3.4, -13.6 + breath, 4, -1, "#49c261", 0.5);
    c.save();
    c.translate(0.4, -23.8 + breath * 1.3);
    line(c, "#131c1c", 4, [-3.4, 0, -5, 6]);
    face(c, "#675948", "#634243", m, 5.4);
    c.beginPath();
    c.ellipse(-0.2, -2.8, 12.6, 3.3, -0.06, 0, Math.PI * 2);
    c.fillStyle = ink;
    c.fill();
    c.beginPath();
    c.ellipse(-0.2, -3.1, 11.8, 2.6, -0.06, 0, Math.PI * 2);
    c.fillStyle = "#ebbc4d";
    c.fill();
    c.beginPath();
    c.moveTo(-5.8, -3.6);
    c.bezierCurveTo(-5.2, -10.6, 4.6, -10.8, 5.2, -4);
    c.quadraticCurveTo(0, -2.6, -5.8, -3.6);
    c.fillStyle = vertical(c, -10, -3, "#f1d184", "#eab844");
    c.fill();
    line(c, "#c78458", 1.5, [-5.5, -4.6, -0.2, -3.8, 5, -5]);
    leaf(c, -4, -5, 5, -2, palette.leaf, 0.44);
    dot(c, -4, -5.2, 1.5, "#d19a75");
    c.restore();
    const h = arm(c, 4, -16 + breath, 0.7, 0.6, "#3c7d49", "#5f5243");
    c.save();
    c.translate(h.x + 1, h.y + 2);
    c.rotate(0.12 + wave * 0.25);
    c.beginPath();
    c.arc(0, -2.4, 3, Math.PI, 0);
    c.strokeStyle = "#c6873b";
    c.lineWidth = 1.2;
    c.stroke();
    box(c, -3.6, -2.4, 7.2, 6.4, 1.4, ink);
    box(c, -3, -1.8, 6, 5.2, 1, "#c6873b");
    line(c, "#c6873b", 1.6, [2.6, 2, 7, -2.4]);
    poly(c, "#ce9755", [6, -4, 8.6, -1.4, 7.2, -0.6, 5.4, -2.6]);
    c.restore();
  },
};

/** `look` is the way to face, and `talk` runs 1 → 0 after they are spoken to. */
export function drawNeighbour(c: Brush, id: NeighbourId, x: number, feet: number, mood: Mood) {
  const phase = id.length * 9 + x;
  const breath = Math.sin((mood.t + phase) / 28) * 0.45;
  c.save();
  c.translate(x, feet);
  c.beginPath();
  c.ellipse(0, 0.4, 9, 1.6, 0, 0, Math.PI * 2);
  c.fillStyle = "rgba(13,22,23,.35)";
  c.fill();
  c.scale(mood.look, 1);
  people[id](c, mood, breath, mood.talk * (0.5 + 0.5 * Math.sin(mood.t / 5)));
  c.restore();
}
