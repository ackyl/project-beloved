// Midnight solarpunk: the forest block after dark. Ivory robot, teal glass,
// deep green moss and small warm lights.
import { liveDecor } from "../decor";
import { drawMachines, drawProp } from "../machinery";
import { drawNeighbour } from "../neighbours";
import { solve } from "../rig";
import { drawBody, drawPart, drawRobot } from "../robot";
import { drawWisps, scenery } from "../scenery";
import { cloth, leaf, palette, smooth, T } from "../vector";
import type { Skin } from "./skin";

const boughs = [[19, 24], [24, 19], [44, 25], [66, 22], [82, 19], [101, 9], [11, 27], [35, 10], [53, 14], [74, 15]];

export const solarpunk: Skin = {
  id: "solarpunk",
  name: "Midnight Solarpunk",
  swatch: ["#143036", "#3fae8a", "#ffcf70"],
  tones: {
    ink: palette.ink,
    accent: "#ffd873",
    aura: "150,240,225",
    auraStrength: 0.16,
    ring: "#d6fdf4",
    spark: ["#ffe9a0", "#8ff4e4"],
    embers: ["#ffd98a", "#8ff4e4", "#7fe0a0"],
    dust: "#cfd8b0",
    drop: "#8ff4e4",
    cloth,
    cord: "#c9a070",
    bird: { body: "#5f8f94", dark: "#3f6a70", head: "#7fb4b4", beak: "#e8a850", wing: "#a8d8d4" },
    leaf: ["#3f9a5a", "#27715f"],
    bowl: ["#f9ebca", "#50c2a8"],
    metal: "#c78a4a",
  },
  backdrop: scenery,
  decor: liveDecor,
  machines: drawMachines,
  prop: drawProp,
  neighbour: drawNeighbour,
  body: drawBody,
  player: (c, pose, look) =>
    void drawRobot(c, pose, { ...look, missing: look.missing, back: look.stance === "climb" }),
  part: drawPart,
  carry(pose) {
    const { head } = solve(pose);
    return { x: head.x * 0.6, y: head.y - 4.9 };
  },
  paper: { x: 6.6, y: -8 },
  scarf: true,
  air(c, camX, camY, w, h, t) {
    // Seeds drifting off the overhangs.
    for (const [tx, ty] of boughs) {
      const x = tx * T,
        y = ty * T;
      if (x < camX - 80 || x > camX + w + 80 || y < camY - 120 || y > camY + h + 40) continue;
      for (let i = 0; i < 3; i++) {
        const age = (t + i * 117 + tx * 15) % 360;
        if (age > 260) continue;
        c.globalAlpha = smooth(age / 30) * smooth((260 - age) / 40);
        leaf(c, x - 17 + age / 7 + Math.sin(age / 21 + i) * 8, y + 12 + age / 3.2, 3.2, age / 18 + i, i % 2 ? "#9fd8a8" : "#f0cf80", 0.6);
        c.globalAlpha = 1;
      }
    }
    drawWisps(c, camX, camY, camX + w, camY + h, t);
  },
};
