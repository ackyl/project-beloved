import { drawNeighbour } from "./neighbours";
import type { Game } from "../game/simulation";
import { grabTarget, tramBox } from "../game/props";
import type { Decor } from "../game/level/level";
import { bottom, centerX } from "../game/physics";
import { android, bodySprite, brush, glow, poly, printing, type Brush, type Pose, type Rect } from "./pixels";
import { KINDNESS_TICKS, PARTY_TICKS, PIGEON_GATHER_TICKS, PRINT_TICKS, SOLAR_TICKS } from "../game/balance";

import { scenery, hash, T } from "./scenery";
import { DETAIL, stamp, type Art } from "./art";
import { target as useTarget } from "../game/interact";

const palette = {
  trim: "#161f2c",
  leaf: "#92be44",
  leafDark: "#39774e",
  pot: "#8d6164",
  dumpster: "#486271",
  cloth: ["#bf827a", "#dcc38c", "#88b1bd", "#e2d7c4", "#92b0a2"],
};

function plant(r: Rect, x: number, y: number, size: number) {
  r(x - 4, y - 5, 8, 5, palette.pot);
  r(x - 3, y - 5, 6, 1, "#d27b5d");
  r(x - 3, y - 5 - size, 6, size, palette.leaf);
  r(x - 5, y - 3 - size, 3, size - 2, palette.leafDark);
  r(x + 2, y - 2 - size, 3, size - 3, palette.leafDark);
}

function laundry(c: Brush, r: Rect, x1: number, y1: number, x2: number, y2: number, t: number, reduced: boolean) {
  c.strokeStyle = "#5b4a40";
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(x1, y1);
  c.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 + 10, x2, y2);
  c.stroke();
  const count = Math.max(3, Math.floor(Math.abs(x2 - x1) / 28));
  for (let i = 0; i < count; i++) {
    const f = (i + 0.7) / (count + 0.4),
      x = x1 + (x2 - x1) * f,
      y = y1 + (y2 - y1) * f + 20 * f * (1 - f) - 1,
      sway = reduced ? 0 : Math.round(Math.sin(t / 40 + i));
    const width = [8, 6, 10][i % 3], height = [7, 11, 8][i % 3];
    r(x + sway, y, width, height, palette.cloth[i % palette.cloth.length]);
    if (i % 3 === 0) {
      r(x + sway - 2, y, width + 4, 3, palette.cloth[i % palette.cloth.length]);
      r(x + sway + 2, y, 4, 1, "#905341");
    }
    r(x + sway + 1, y + 2, 1, height - 3, "rgba(255,255,198,.5)");
    r(x + sway, y + height - 2, width, 1, "rgba(47,50,66,0.25)");
    r(x + sway + 2, y - 1, 1, 2, "#4f5363");
  }
}

function drawDecor(c: Brush, r: Rect, art: Art, d: Decor, camX: number, camY: number, t: number, reduced: boolean, g: Game) {
  const x = Math.round(d.x * T - camX),
    y = Math.round(d.y * T - camY);
  switch (d.kind) {
    case "observationBay":
      return; // Baked into the arcade layer.
    case "serviceStation":
      stamp(c, art, "station", x - 19, y - 41, 37, 41);
      glow(c, x, y - 38, 9, "75,255,232", reduced ? 0.4 : 0.38 + Math.sin(t / 16) * 0.2);
      return;
    case "bulkhead":
      r(x - 9, y - 48, 18, 48, "#254756");
      r(x - 6, y - 41, 12, 41, "#386571");
      r(x - 5, y - 39, 1, 39, "#618c8a");
      r(x + 4, y - 39, 2, 39, "#294e57");
      r(x - 5, y - 37, 9, 1, "#254756");
      r(x - 5, y - 10, 9, 1, "#254756");
      r(x - 9, y - 48, 18, 4, "#724434");
      for (const dx of [-9, 6]) {
        r(x + dx, y - 45, 3, 45, "#855038");
        r(x + dx, y - 45, 1, 45, "#f2ba78");
        r(x + dx, y - 42, 3, 3, "#b17d4e");
      }
      r(x - 4, y - 46, 8, 2, "#87ffef");
      for (let i = -2; i <= 2; i++)
        r(x + (2 - Math.abs(i)) * (d.x < 30 ? -1 : 1), y - 25 + i, 2, 1, "#ffe0a3");
      return;
    case "replicator": {
      const low = g.twist === 1 || g.twist === 1.5;
      glow(c, x, y - 21, 29, "58,255,235", reduced ? 0.45 : 0.42 + Math.sin(t / 16) * 0.13);
      stamp(c, art, "ring", x - 24, y - 44, 48, 44);
      if (low && (reduced || t % 48 < 30)) r(x - 3, y - 40, 7, 2, "#ff6044");
      if (g.rebuilt) r(x + 8, y - 5, 3, 3, "#d27b5d");
      return;
    }
    case "deathBoard":
      r(x - 20, y - 24, 40, 24, "#1b2437");
      r(x - 19, y - 23, 38, 21, "#d49555");
      r(x - 17, y - 20, 34, 16, "#884934");
      for (const dx of [-16, 14]) {
        r(x + dx, y - 52, 2, 28, "#453232");
        r(x + dx, y - 52, 1, 28, "#d69957");
      }
      r(x - 19, y - 23, 38, 1, "#ffe6af");
      r(x - 19, y - 3, 38, 2, "#a35d3b");
      for (let i = 0; i < 4; i++) {
        const px = x - 15 + i * 8, py = y - 18 + (i % 2) * 3;
        r(px, py, 6, 8, "#fff6db");
        r(px + 2, py - 1, 2, 2, "#f47351");
        r(px + 1, py + 1, 4, 4, "#6c7885");
        r(px + 2, py + 6, 3, 1, "#a59b88");
      }
      if (g.twist >= 2) {
        r(x + 8, y - 21, 10, 6, "#fffaf0");
        r(x + 9, y - 19, 7, 1, "#3b332e");
        r(x + 9, y - 17, 5, 1, "#3b332e");
        r(x + 12, y - 22, 2, 2, "#e05a45");
      }
      return;
    case "sofa":
      r(x - 17, y - 14, 34, 13, "#61393a");
      r(x - 16, y - 15, 32, 11, "#bb5b42");
      for (const dx of [-15, 0]) {
        r(x + dx, y - 14, 14, 8, "#f69562");
        r(x + dx, y - 7, 14, 2, "#ffbb82");
        r(x + dx + 6, y - 11, 2, 2, "#cf6946");
      }
      for (const dx of [-19, 15]) {
        r(x + dx, y - 10, 5, 9, "#a9543d");
        r(x + dx, y - 10, 5, 2, "#ffc38a");
      }
      return;
    case "lamp":
      glow(c, x, y - 22, 20, "255,214,150", 0.35);
      r(x - 1, y - 18, 2, 18, palette.trim);
      r(x - 5, y - 26, 10, 8, "#e3954d");
      r(x - 4, y - 26, 7, 7, "#ffdd86");
      r(x - 6, y - 19, 12, 1, "#fff9af");
      return;
    case "plant":
      stamp(c, art, "flowers", x - 18, y - 22, 36, 22);
      return;
    case "solar":
      stamp(c, art, "panels", x - 21, y - 22, 42, 22);
      return;
    case "antenna":
      r(x - 8, y - 3, 16, 2, "#566a7e");
      r(x - 5, y - 8, 10, 2, "#8a9ca7");
      r(x - 1, y - 14, 2, 13, "#657a8d");
      r(x - 1, y - 16, 2, 2, "#df8975");
      return;
    case "dumpster":
      r(x - 20, y - 23, 40, 23, "#212b3d");
      r(x - 19, y - 22, 38, 18, palette.dumpster);
      r(x - 22, y - 25, 44, 4, "#627e85");
      r(x - 22, y - 25, 44, 1, "#8aa1a3");
      r(x - 18, y - 20, 36, 2, "#334c60");
      for (const dx of [-15, -7, 7, 15]) {
        r(x + dx, y - 17, 2, 11, "#365162");
        r(x + dx - 1, y - 17, 1, 11, "#587586");
      }
      r(x - 5, y - 14, 10, 4, "#b4956b");
      r(x - 3, y - 13, 6, 1, "#655953");
      r(x - 15, y - 4, 5, 4, "#111b2b");
      r(x + 10, y - 4, 5, 4, "#111b2b");
      plant(r, x, y - 25, 8);
      r(x + 2, y - 33, 3, 3, "#d98670");
      return;
    case "noodleCart": {
      stamp(c, art, "cart", x - 28, y - 56, 56, 56);
      glow(c, x, y - 31, 15, "255,190,110", 0.54);
      r(x - 11, y - 31, 22, 6, "#4c3839");
      r(x - 11, y - 32, 22, 2, "#ff9230");
      r(x - 9, y - 32, 18, 1, "#fffa9a");
      const bubble = reduced ? 0 : Math.floor(t / 9) % 4;
      r(x - 7 + bubble * 3, y - 34, 2, 2, "#fff7a0");
      r(x + 4 - bubble, y - 33, 2, 1, "#ffd04a");
      return;
    }
    case "vending":
      return; // Drawn with the moving machines.
    case "streetLamp":
      r(x - 2, y - 45, 4, 45, "#233942");
      r(x - 1, y - 44, 1, 42, "#628784");
      r(x - 3, y - 45, 15, 3, "#34343b");
      r(x - 3, y - 44, 14, 1, "#d29657");
      r(x + 7, y - 42, 2, 4, "#37303a");
      r(x + 4, y - 39, 8, 8, "#503439");
      r(x + 3, y - 39, 10, 2, "#af6338");
      r(x + 5, y - 37, 6, 5, "#ffc35d");
      r(x + 6, y - 37, 4, 4, "#fff5b7");
      glow(c, x + 8, y - 34, 16, "255,183,63", 0.55);
      r(x - 4, y - 4, 8, 4, "#294849");
      for (const dy of [-43, -21, -6]) r(x - 3, y + dy, 6, 2, "#c18a50");
      return;
    case "tramSign":
      r(x - 2, y - 34, 4, 34, "#303e50");
      r(x - 1, y - 33, 1, 31, "#5f7283");
      r(x - 9, y - 43, 18, 11, "#232e42");
      r(x - 8, y - 42, 16, 8, "#4c697c");
      r(x - 6, y - 40, 3, 4, "#e0a576");
      r(x - 1, y - 40, 7, 1, "#bbced0");
      r(x - 1, y - 37, 5, 1, "#83a7ad");
      return;
    case "compactor": {
      const top = y - 8 * T;
      r(x - 42, top, 4, 8 * T, "#55504a");
      r(x + 38, top, 4, 8 * T, "#55504a");
      r(x - 44, top - 6, 88, 6, "#d29a3d");
      for (let i = 0; i < 10; i++) r(x - 42 + i * 8, top - 5, 4, 4, "#3b332e");
      return;
    }
    case "compactorButton":
      r(x - 1, y - 14, 3, 14, "#55504a");
      r(x - 4, y - 19, 9, 6, "#3b332e");
      r(x - 2, y - 18, 5, 4, "#e05a45");
      return;
    case "canal": {
      const x2 = Math.round((d.x2 ?? d.x) * T - camX);
      const water = c.createLinearGradient(0, y + 5, 0, y + 32);
      water.addColorStop(0, "#4ddace");
      water.addColorStop(0.33, "#2c96ac");
      water.addColorStop(1, "#255576");
      c.fillStyle = water;
      c.fillRect(x, y + 5, x2 - x, 27);
      r(x, y + 5, x2 - x, 1, "#e6fff4");
      for (let i = 0; i < 30; i++) {
        const u = i * 11 % (x2 - x - 9);
        const wave = Math.floor((reduced ? 0 : t) / 15 + i * 7) % 6;
        r(x + u + wave, y + 6 + i * 7 % 25, 1 + i % 4, 1, i % 3 ? "#93ffe366" : "#e7fff6aa");
      }
      return;
    }
    case "powerStrip":
      stamp(c, art, "charger", x - 17, y - 26, 34, 26);
      return;
    case "powerline": {
      const x2 = Math.round((d.x2 ?? d.x) * T - camX),
        ground = Math.round(30 * T - camY);
      for (const px of [x, x2]) {
        r(px - 1, y - 6, 3, ground - y + 6, "#5b524b");
        r(px - 5, y - 6, 11, 2, "#5b524b");
        r(px - 4, y - 4, 2, 3, "#c7d9cf");
        r(px + 3, y - 4, 2, 3, "#c7d9cf");
      }
      c.strokeStyle = "#2f2b28";
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo((x + x2) / 2, y + 3, x2, y);
      c.stroke();
      if (!reduced && Math.floor(t / 7) % 9 === 0) r((x + x2) / 2 + ((t * 7) % 20) - 10, y + 1, 2, 2, "#ffe58a");
      r(x + 6, y + 8, 18, 6, "#f0dca0");
      r(x + 8, y + 10, 14, 1, "#d65f49");
      return;
    }
    case "planterBox":
      r(x - 18, y - 10, 36, 10, "#603839");
      r(x - 17, y - 9, 34, 7, "#ba6240");
      r(x - 18, y - 9, 36, 2, "#ffc873");
      r(x - 16, y - 11, 32, 2, "#543331");
      for (const dx of [-14, -7, 8, 14]) {
        r(x + dx, y - 17, 2, 7, palette.leaf);
        r(x + dx - 2, y - 15, 3, 2, palette.leafDark);
        r(x + dx - 1, y - 18, 4, 3, "#ff7586");
        r(x + dx, y - 17, 2, 1, "#ffdb67");
        r(x + dx, y - 7, 1, 6, "#843d33");
      }
      r(x - 3, y - 7, 7, 5, "#167674");
      r(x, y - 5, 1, 2, "#fbec99");
      for (const dx of [-2, 1]) r(x + dx, y - 6, 2, 2, "#fbec99");
      return;
    case "drip": {
      const top = y - 3 * T;
      r(x + 1, top - 1, 32, 5, "#443037");
      r(x + 2, top, 31, 2, "#db8b45");
      r(x + 2, top, 31, 1, "#ffdf86");
      r(x + 1, top, 4, 8, "#50342a");
      r(x + 2, top, 2, 7, "#f6ba63");
      r(x, top + 6, 6, 3, "#2a4650");
      r(x + 1, top + 7, 4, 1, "#75dcd3");
      const fall = reduced ? 12 : (t * 2) % 38;
      r(x + 2, top + 9 + fall, 2, 4, "#1599ce");
      r(x + 2, top + 10 + fall, 1, 2, "#e0ffff");
      plant(r, x, y, 5);
      return;
    }
    case "mirrors": {
      const spots = [
        [-2.9, 27],
        [2.4, 27],
        [5.5, 30],
        [8, 30],
      ];
      for (const [dx, my] of spots) {
        const mx = Math.round((d.x + dx) * T - camX),
          mY = Math.round(my * T - camY);
        c.strokeStyle = "rgba(255,247,170,0.86)";
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(mx, mY - 12);
        c.lineTo(x, y);
        c.stroke();
        r(mx - 1, mY - 8, 2, 8, "#5b524b");
        r(mx - 6, mY - 17, 12, 10, "#784537");
        r(mx - 5, mY - 16, 10, 8, "#8fdaeb");
        r(mx - 5, mY - 16, 10, 1, "#fff0bb");
        r(mx - 4, mY - 15, 3, 6, "#ffffff");
      }
      glow(c, x, y, 16, "255,230,160", 0.4 + (reduced ? 0 : Math.sin(t / 12) * 0.08));
      return;
    }
    case "crane": {
      const top = Math.round((d.y2 ?? 16) * T - camY),
        hookX = Math.round((d.x2 ?? d.x) * T - camX);
      for (let yy = top - 30; yy < y; yy += 10) {
        r(x - 6, yy, 2, 10, "#c9913f");
        r(x + 4, yy, 2, 10, "#c9913f");
        r(x - 6, yy + 4, 12, 1, "#a87632");
      }
      r(hookX - 6 * T - 6, top - 32, x - hookX + 6 * T + 12, 4, "#c9913f");
      return;
    }
    case "laundry":
      r(x - 1, y - 2, 3, Math.round(18 * T - camY) - y + 2, "#684534");
      r(x - 2, y - 3, 5, 3, "#ffbf65");
      if (d.x2 && d.y2 && d.y2 < 22) {
        const farX = Math.round(d.x2 * T - camX), farY = Math.round(d.y2 * T - camY);
        r(farX - 1, farY, 3, Math.round(22 * T - camY) - farY, "#684534");
        r(farX - 2, farY - 2, 5, 3, "#ffbf65");
      }
      laundry(c, r, x, y, Math.round((d.x2 ?? d.x) * T - camX), Math.round((d.y2 ?? d.y) * T - camY), t, reduced);
      return;
    case "brokenLadder": {
      // The fire escape's lower flight rusted off: two stubs, and the rest on the pavement.
      r(x - 7, y, 2, 9, "#5b524b");
      r(x + 5, y, 2, 6, "#5b524b");
      r(x - 7, y + 4, 14, 1, "#7b6f63");
      r(x - 5, y + 8, 1, 2, "#7b6f63");
      const ground = Math.round(30 * T - camY);
      r(x + 4, ground - 3, 26, 3, "#4d463f");
      for (let i = 0; i < 5; i++) r(x + 6 + i * 5, ground - 4, 1, 4, "#7b6f63");
      return;
    }
    case "loft": {
      // Bas's loft: braces down to the bracket, a railing, a hand-painted sign.
      const x2 = Math.round((d.x2 ?? d.x) * T - camX);
      r(x, y - 9, x2 - x, 1, "#8e8a80");
      for (let px = x; px <= x2; px += 12) r(px, y - 9, 1, 9, "#6e6a62");
      c.strokeStyle = "#55504a";
      c.beginPath();
      c.moveTo(x + 8, y + 2);
      c.lineTo(x + 24, y + 3 * T);
      c.stroke();
      r(x + 30, y - 18, 30, 8, "#3b332e");
      r(x + 31, y - 17, 28, 6, "#d29a3d");
      r(x + 34, y - 15, 3, 2, "#3b332e");
      r(x + 39, y - 15, 3, 2, "#3b332e");
      r(x + 44, y - 15, 3, 2, "#3b332e");
      r(x + 50, y - 15, 6, 2, "#3b332e");
      return;
    }
    case "inflator":
      stamp(c, art, "pump", x - 14, y - 23, 32, 23);
      if (!reduced && Math.floor(t / 30) % 4 === 0) r(x + 18, y - 3, 2, 1, "#fff9d8");
      return;
    case "crowsNest": {
      const x2 = Math.round((d.x2 ?? d.x) * T - camX);
      r(x, y - 8, x2 - x, 1, "#a87632");
      for (let px = x; px <= x2; px += 14) r(px, y - 8, 1, 8, "#a87632");
      r(x2 - 2, y - 26, 1, 18, "#55504a");
      const wave = reduced ? 0 : Math.floor(t / 12) % 2;
      r(x2 - 1, y - 26, 8, 5 - wave, "#d29a3d");
      return;
    }
    case "craneLever": {
      r(x - 4, y - 8, 8, 8, "#3b332e");
      r(x - 3, y - 7, 6, 3, "#55504a");
      const pulled = g.crane?.phase !== "idle";
      r(x + (pulled ? 1 : -1), y - 15, 1, 8, "#8e8a80");
      r(x + (pulled ? 0 : -2), y - 17, 3, 3, "#e05a45");
      return;
    }
    case "tank":
      return;
  }
}

function drawProp(r: Rect, kind: string, x: number, y: number, w: number, h: number) {
  switch (kind) {
    case "crate":
      r(x, y, w, h, "#2d262c");
      r(x + 1, y + 1, w - 2, h - 2, "#ba6633");
      r(x + 1, y + 1, w - 2, 2, "#ffd777");
      r(x + 1, y + h - 3, w - 2, 2, "#ec9e43");
      for (let i = 0; i < w - 4; i++) {
        r(x + 2 + i, y + 2 + i, 1, 1, "#ffcf69");
        r(x + w - 3 - i, y + 2 + i, 1, 1, "#ffca62");
      }
      return;
    case "pot":
      r(x, y + 1, w, h - 1, "#342731");
      r(x - 1, y, w + 2, 4, "#392629");
      r(x + 1, y + 3, w - 2, h - 4, "#d26437");
      r(x, y + 1, w, 2, "#ffc46c");
      r(x + 2, y + 4, 1, 3, "#ffa461");
      r(x + 3, y - 4, 2, 4, "#3c722d");
      r(x, y - 4, 4, 2, "#80ae2e");
      r(x + 5, y - 6, 4, 3, "#b8ce36");
      return;
    case "cube":
      r(x, y, w, h, "#7d6f62");
      r(x + 1, y + 1, w - 2, 2, "#9a5d3c");
      r(x + 2, y + h - 3, w - 4, 1, "#5c524a");
      return;
    case "tire":
      r(x, y, w, h, "#3b3632");
      r(x + 3, y + 2, w - 6, h - 4, "#58514b");
      r(x + 5, y + 3, w - 10, h - 6, "#3b3632");
      return;
  }
}

export function scene(art: Art) {
  const cam = { x: 0, y: 0, width: 0, height: 0 };
  const background = scenery(art);
  return (c: Brush, g: Game, reduced: boolean) => {
    const w = c.canvas.width / DETAIL,
      h = c.canvas.height / DETAIL,
      r = brush(c),
      t = g.ticks,
      level = g.level,
      p = g.player;
    // Camera follows the player, or the fresh body while dead.
    const dead = g.phase === "dead" && g.last;
    const focusX = dead ? g.last!.x : centerX(p),
      focusY = dead ? g.last!.y : bottom(p);
    const maxX = Math.max(0, level.w * T - w),
      maxY = Math.max(0, level.h * T - h);
    const tx = Math.min(maxX, Math.max(0, focusX * T - w / 2)),
      ty = Math.min(maxY, Math.max(0, focusY * T - h * 0.68));
    if (cam.width !== w || cam.height !== h || reduced) {
      cam.x = tx;
      cam.y = ty;
      cam.width = w;
      cam.height = h;
    } else {
      cam.x += (tx - cam.x) * 0.16;
      cam.y += (ty - cam.y) * 0.12;
    }
    const camX = Math.round(cam.x),
      camY = Math.round(cam.y);
    view.camX = camX;
    view.camY = camY;
    view.w = w;
    view.h = h;

    background(c, level, w, h, camX, camY);
    for (const d of level.decor)
      drawDecor(c, r, art, d, camX, camY, t, reduced, g);
    if (!reduced) {
      // Petals drift from the flowering vines into the open air.
      for (const [tx, ty] of [[21, 24], [26, 24], [28, 18], [44, 18], [66, 22], [101, 9]]) {
        const x = tx * T - camX, y = ty * T - camY;
        if (x < -40 || x > w + 40 || y < -96 || y > h) continue;
        for (let i = 0; i < 3; i++) {
          const age = (t + i * 117 + tx * 15) % 360;
          if (age > 255) continue;
          const px = x - 17 + age / 8 + Math.sin(age / 21 + i) * 6;
          const py = y + 17 + age / 3.4;
          r(px, py, 2, 1, "#ff79a0");
          r(px + Math.sign(Math.sin(age / 9)), py + 1, 1, 1, "#dc396a");
        }
      }
    }
    if (g.board.laughing) drawBunting(c, camX, camY, t, reduced);
    drawMachines(c, r, art, g, camX, camY, t, reduced);

    // Link the prompt to the exact E target in a busy room.
    const use = useTarget(g);
    if (use && use.kind !== "crumbs") {
      const x = Math.round(use.x * T - camX);
      const offset = use.kind === "deathBoard" ? 60 : use.kind === "serviceStation" ? 46 : 35;
      const y = Math.round(use.y * T - camY) - offset + (reduced ? 0 : Math.round(Math.sin(t / 10)));
      for (let i = 0; i < 5; i++) {
        r(x - 5 + i, y + i, 11 - i * 2, 2, "#233337");
      }
      for (let i = 0; i < 4; i++) {
        r(x - 3 + i, y + i + 1, 7 - i * 2, 1, "#ffe574");
      }
    }

    // Props and bodies, then the player, then the carried thing above the head.
    const held = p.holding;
    const drawBody = (b: Game["bodies"][number]) => {
      const bx = Math.round(b.x * T - camX),
        by = Math.round(b.y * T - camY),
        bw = Math.round(b.w * T),
        bh = Math.round(b.h * T);
      if (bx > w + 12 || bx + bw < -12 || by > h + 12 || by + bh < -12) return;
      if (b.kind === "corpse") {
        // Bodies settle with a little squash when they land.
        const age = b.landed === undefined ? 99 : t - b.landed;
        const feetX = (b.x + b.w / 2) * T - camX,
          feetY = (b.y + b.h) * T - camY;
        if (age < 8 && !reduced) {
          c.save();
          c.translate(Math.round(feetX), Math.round(feetY));
          c.scale(1 + (8 - age) * 0.015, 1 - (8 - age) * 0.02);
          bodySprite(c, 0, 0, b, t, reduced);
          c.restore();
        } else bodySprite(c, feetX, feetY, b, t, reduced);
      } else drawProp(r, b.kind, bx, by, bw, bh);
    };
    for (const b of g.bodies) if (b.id !== held || g.phase !== "alive") drawBody(b);
    // Four amber corners mark the nearest grabbable body.
    const target = grabTarget(g);
    if (target) {
      const x0 = Math.round(target.x * T - camX) - 3,
        y0 = Math.round(target.y * T - camY) - 2,
        x1 = Math.round((target.x + target.w) * T - camX) + 2,
        y1 = Math.round((target.y + target.h) * T - camY) + 1;
      const col = reduced || Math.floor(t / 20) % 3 ? "#ffd27a" : "#fff0c2";
      for (const [cx, cy, dx, dy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) {
        r(cx - 1, cy - 1, 3, 3, "#293230");
        r(cx - 1, cy, 3, dy * 4, "#293230");
        r(cx, cy - 1, dx * 4, 3, "#293230");
        r(cx, cy, 1, 1, col);
        r(cx + dx, cy, 1, 1, col);
        r(cx + dx * 2, cy, 1, 1, col);
        r(cx, cy + dy, 1, 1, col);
        r(cx, cy + dy * 2, 1, 1, col);
      }
    }

    if (g.phase === "alive") {
      const pose: Pose = p.climbing ? "climb" : p.zip || p.pigeons > PIGEON_GATHER_TICKS || g.crane?.player ? "air" : !p.grounded ? "air" : Math.abs(p.vx) > 0.4 ? "walk" : "idle";
      const px = centerX(p) * T - camX,
        py = bottom(p) * T - camY;
      if (p.heat > 0) glow(c, px, py - 9, 22, "255,170,90", Math.min(0.7, p.heat / SOLAR_TICKS));
      if (p.grounded) r(px - 8, py - 1, 16, 2, "rgba(46,29,35,.4)");
      android(c, px, py, p.facing < 0, pose === "climb" && p.vy === 0 ? 0 : t, pose, reduced);
      if (g.rebuilt) rebuiltParts(r, px, py, p.facing < 0);
      if (p.zip) {
        r(px - 1, py - 26, 2, 8, "#5b4a40");
        r(px - 4, py - 27, 8, 2, "#5b4a40");
      }
      if (p.planted) {
        const grow = Math.min(8, Math.floor(p.planted / 20));
        r(px - 1, py - 20 - grow, 2, grow, palette.leaf);
        r(px - 4, py - 20 - grow, 3, 2, palette.leafDark);
        r(px + 1, py - 19 - grow, 3, 2, palette.leaf);
      }
      if (p.damp > 0 && !reduced) r(px - 3 + ((t * 3) % 6), py - 20 + ((t * 2) % 14), 1, 2, "#9cc7cf");
      if (p.pigeons) {
        const lifting = p.pigeons > PIGEON_GATHER_TICKS,
          n = lifting ? 6 : Math.min(6, Math.floor(p.pigeons / 14) + 1);
        for (let i = 0; i < n; i++) {
          const flap = reduced ? 0 : Math.floor(t / 4 + i) % 2;
          const bx = lifting ? px - 14 + i * 5 : px - 16 + i * 6 + (i % 2) * 2,
            by = lifting ? py - 24 - (i % 2) * 3 : py - 3;
          r(bx, by, 5, 3, "#8f949a");
          r(bx + 3, by - 2, 3, 3, "#a5a9ae");
          if (lifting) r(bx - 1, by - 2 - flap * 2, 3, 2, "#c4c8cc");
        }
      }
      if (g.kindness > 0) {
        const bowls = Math.min(8, Math.ceil((KINDNESS_TICKS - g.kindness) / 5));
        for (let i = 0; i < bowls; i++) {
          const fall = Math.max(0, (KINDNESS_TICKS - g.kindness) * 2 - i * 10);
          r(px - 5, py - 24 - i * 3 - Math.max(0, 60 - fall), 10, 3, i % 2 ? "#f4efe3" : "#a9cbd8");
        }
      }
      const lastBonk = p.bonks.at(-1);
      if (lastBonk && t - lastBonk.tick < 24)
        for (let i = 0; i < 3; i++) {
          const a = t / 5 + (i * Math.PI * 2) / 3;
          r(centerX(p) * T - camX + Math.cos(a) * 8 - 1, p.y * T - camY - 4 + Math.sin(a) * 2, 2, 2, "#ffe58a");
        }
    } else if (g.phase === "printing") {
      glow(c, centerX(p) * T - camX, bottom(p) * T - camY - 14, 28, "255,240,200", 0.5);
      printing(c, centerX(p) * T - camX, bottom(p) * T - camY, g.phaseTicks / PRINT_TICKS);
      if (g.rebuilt && g.phaseTicks >= PRINT_TICKS - 2) rebuiltParts(r, centerX(p) * T - camX, bottom(p) * T - camY, p.facing < 0);
    }
    for (const b of g.bodies) if (b.id === held && g.phase === "alive") drawBody(b);
    drawFx(r, g, camX, camY, t, reduced);
    // Rooftop party confetti.
    if (g.party && g.party < PARTY_TICKS && !reduced)
      for (let i = 0; i < 40; i++) {
        const fx = (hash(i, 3) * w + Math.sin(t / 30 + i) * 12) % w,
          fy = ((hash(i, 9) * h + t * (0.6 + hash(i, 5))) % h);
        r(fx, fy, 2, 3, palette.cloth[i % palette.cloth.length]);
      }
    // Death sparks and loose bolts, computed from time since death.
    if (dead && g.phaseTicks < 45 && !reduced) {
      const ox = g.last!.x * T - camX,
        oy = (g.last!.y - 0.6) * T - camY,
        s = g.phaseTicks / 60;
      for (let i = 0; i < 16; i++) {
        const a = hash(i, g.last!.attempt) * Math.PI * 2,
          v = 3 + hash(i + 7, g.last!.attempt) * 5;
        const px = ox + Math.cos(a) * v * s * T,
          py = oy + (Math.sin(a) * v * s - 0.5 * -18 * s * s) * T;
        r(px, py, 2, 2, i % 3 ? "#ffd27a" : "#8e8a80");
      }
    }
  };
}

/** Shared with the DOM shell so it can place speech bubbles over the canvas. */
export const view = { camX: 0, camY: 0, w: 1, h: 1 };

/** Dust, boings, sparks, clanks, pops and splashes, each short-lived. */
function drawFx(r: Rect, g: Game, camX: number, camY: number, t: number, reduced: boolean) {
  for (const f of g.fx) {
    const age = t - f.tick;
    if (age > 24 || age < 0) continue;
    const x = Math.round(f.x * T - camX),
      y = Math.round(f.y * T - camY);
    const k = reduced ? 0.5 : age / 24;
    switch (f.kind) {
      case "dust":
        for (let i = -2; i <= 2; i++) if (i) r(x + i * (3 + k * 8), y - 1 - k * 3 - (i % 2 ? 1 : 0), 2, 1, "rgba(190,184,170," + (1 - k) + ")");
        break;
      case "boing":
        if (age < 14) {
          const w = 6 + age;
          r(x - w, y - 3 - age, 2, 1, "#fff0c2");
          r(x + w - 2, y - 3 - age, 2, 1, "#fff0c2");
          r(x - w / 2, y - 6 - age, 2, 1, "#ffd27a");
          r(x + w / 2 - 2, y - 6 - age, 2, 1, "#ffd27a");
        }
        break;
      case "spark":
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + f.tick;
          r(x + Math.cos(a) * (2 + k * 12), y + Math.sin(a) * (2 + k * 9) - k * 4, 1, 2, i % 2 ? "#ffe37a" : "#8fe3ff");
        }
        break;
      case "clank":
        if (age < 10) {
          r(x - 4 - age, y, 3, 1, "#f2f4f5");
          r(x + 2 + age, y, 3, 1, "#f2f4f5");
          r(x, y - 4 - age, 1, 3, "#f2f4f5");
        }
        break;
      case "pop":
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          r(x + Math.cos(a) * (4 + k * 14), y + Math.sin(a) * (4 + k * 14), 2, 2, palette.cloth[i % 5]);
        }
        break;
      case "splash":
        for (let i = -2; i <= 2; i++) r(x + i * 4 * (0.5 + k), y - 6 * Math.sin(Math.PI * k) - Math.abs(i), 1, 2, "#9cc7cf");
        break;
    }
  }
}

/** Socket pads, cables, Bas's lift and the yard fan. */
function drawDevices(c: Brush, r: Rect, art: Art, g: Game, camX: number, camY: number, t: number, reduced: boolean) {
  for (const d of g.level.devices) {
    const on = g.devices[d.id].powered;
    const sx = Math.round(d.socket.x * T - camX),
      sy = Math.round((d.socket.y + d.socket.h - 0.1) * T - camY),
      sw = Math.round(d.socket.w * T);
    // The cable, run along the ground to the machine it feeds.
    const end = d.kind === "lift" ? { x: d.x + 0.2, y: d.bottom } : { x: d.air.x + d.air.w / 2, y: d.socket.y + d.socket.h - 0.1 };
    const ex = Math.round(end.x * T - camX),
      ey = Math.round(end.y * T - camY) - 1;
    const cable = on ? "#4dfff1" : "#ab7844";
    for (const [size, color] of [[3, "#26363a"], [1, cable]] as const) {
      const edge = (size - 1) / 2;
      r(Math.min(sx + sw, ex) - edge, sy - 1 - edge, Math.abs(ex - (sx + sw)) + size, size, color);
      if (ey !== sy - 1) r(ex - edge, Math.min(sy - 1, ey) - edge, size, Math.abs(ey - (sy - 1)) + size, color);
    }
    if (on && !reduced) {
      const pulse = (t * 2) % Math.max(8, Math.abs(ex - sx));
      r(Math.min(sx, ex) + pulse, sy - 1, 2, 1, "#dffaff");
    }
    // The pad: a plate with a bolt on it that lights up.
    if (on) glow(c, sx + sw / 2, sy - 3, 16, "130,220,255", 0.35);
    r(sx - 1, sy - 3, sw + 2, 3, "#1b2437");
    r(sx, sy - 3, sw, 1, on ? "#8fe3ff" : "#5f6f82");
    const bx = sx + Math.round(sw / 2) - 2;
    r(bx - 3, sy - 10, 10, 8, "#203842");
    r(bx - 2, sy - 10, 8, 1, on ? "#67ffe1" : "#d59148");
    r(bx + 2, sy - 8, 2, 3, on ? "#ffe37a" : "#ffc049");
    r(bx, sy - 6, 4, 1, on ? "#ffe37a" : "#ffc049");
    r(bx, sy - 5, 2, 2, on ? "#ffe37a" : "#ffc049");
    if (d.kind === "lift") {
      const x = Math.round(d.x * T - camX),
        w = Math.round(d.w * T),
        top = Math.round((d.top - 2.2) * T - camY),
        base = Math.round(d.bottom * T - camY),
        y = Math.round(g.devices[d.id].y * T - camY);
      r(x, top, w, base - top, "rgba(23,52,63,.68)");
      for (const rx of [x - 2, x + w - 2]) {
        r(rx, top, 4, base - top, "#304145");
        r(rx + 1, top, 1, base - top, "#ce8745");
        for (let yy = top + 8; yy < base - 4; yy += 18)
          r(rx, yy, 4, 2, "#eeb759");
      }
      for (let yy = top + 28; yy < base; yy += 46)
        for (let i = -4; i <= 4; i++)
          r(x + w / 2 + i, yy + Math.abs(i), 1, 2, on ? "#88fff6" : "#edbe73");
      // Winch housing with its status light.
      r(x - 4, top - 6, w + 8, 7, "#3b332e");
      r(x - 3, top - 5, w + 6, 1, "#6e6a62");
      r(x + w / 2 - 1, top - 4, 3, 3, on ? "#8ff0a8" : "#e05a45");
      if (on) glow(c, x + w / 2, top - 3, 10, "143,240,168", 0.3);
      r(x + w / 2, top + 1, 1, Math.max(0, y - top - 1), "#2d2a28");
      stamp(c, art, "lift", x - 3, y - 14, w + 6, 21);
      r(x, y, w, 1, on ? "#83ffef" : "#ffe89a");
    } else {
      const x = Math.round(d.air.x * T - camX),
        w = Math.round(d.air.w * T),
        base = Math.round((d.air.y + d.air.h) * T - camY);
      stamp(c, art, "fan", x - 4, base - 26, 30, 26);
      if (on) {
        glow(c, x + 13, base - 13, 16, "105,255,244", 0.65);
        for (let i = 0; i < 5; i++) {
          const a = i * 2 * Math.PI / 5 + (reduced ? 0 : t / 4);
          r(x + 12 + Math.cos(a) * 6, base - 14 + Math.sin(a) * 6, 2, 2, "#aaffee");
        }
      }
      if (on) {
        // Streaks rising through the updraft.
        const top = Math.max(0, Math.round(d.air.y * T - camY));
        for (let i = 0; i < 10; i++) {
          const rise = reduced ? i * 37 : (t * 3 + i * 53) % Math.max(1, base - top);
          const yy = base - 12 - rise;
          if (yy > top) r(x + 2 + ((i * 5) % (w - 4)), yy, 1, 4, "rgba(220,240,245,0.35)");
        }
      }
    }
  }
}

function drawMachines(c: Brush, r: Rect, art: Art, g: Game, camX: number, camY: number, t: number, reduced: boolean) {
  drawDevices(c, r, art, g, camX, camY, t, reduced);
  for (const n of g.level.neighbours)
    drawNeighbour(r, n.id, Math.round(n.x * T - camX), Math.round(n.y * T - camY));
  const crane = g.crane,
    cm = g.level.machines.crane;
  if (crane && cm) {
    const mx = Math.round(crane.x * T - camX),
      my = Math.round(crane.y * T - camY),
      top = Math.round((cm.liftY - 1.1) * T - camY);
    r(mx - 5, top - 3, 10, 4, "#55504a"); // trolley
    r(mx, top, 1, my - 6 - top, "#3b332e");
    r(mx - 8, my - 6, 16, 6, "#55504a");
    r(mx - 7, my - 2, 14, 2, crane.phase === "lowering" || crane.phase === "lifting" || crane.phase === "moving" ? "#e05a45" : "#8e8a80");
  }
  const vm = g.level.machines.vending,
    v = g.vending;
  if (vm && v) {
    const x = Math.round(vm.x * T - camX),
      y = Math.round(vm.y * T - camY);
    const shake = v.phase === "up" && v.shakes && !reduced ? (Math.floor(t / 2) % 2 ? 1 : -1) * Math.min(2, v.shakes) : 0;
    const angle = v.phase === "tipping" ? (v.timer / 18) * (Math.PI / 2) * v.dir : v.phase === "down" ? (Math.PI / 2) * v.dir : 0;
    c.save();
    c.translate(x + shake + (v.dir > 0 ? 9 : -9) * (angle ? 1 : 0), y);
    c.rotate(angle);
    c.translate(angle ? (v.dir > 0 ? -9 : 9) : 0, 0);
    stamp(c, art, "cabinet", -12, -31, 24, 31);
    c.restore();
  }

  const tram = tramBox(g);
  if (tram) {
    const x = Math.round(tram.x * T - camX),
      y = Math.round(tram.y * T - camY),
      w = Math.round(tram.w * T),
      h = Math.round(tram.h * T);
    stamp(c, art, "tram", x - 1, y - 7, w + 2, h + 7);
    glow(c, x + 3, y + h - 9, 12, "255,207,85", 0.45);
  }
  const m = g.level.machines.compactor,
    k = g.compactor;
  if (m && k) {
    const x = Math.round(m.x * T - camX),
      w = Math.round(m.w * T),
      plate = Math.round(k.plate * T - camY),
      top = Math.round((m.floor - 8) * T - camY);
    r(x + w / 2 - 3, top, 6, plate - 8 - top, "#8e8a80");
    r(x, plate - 8, w, 8, "#6e6a62");
    r(x, plate - 2, w, 2, "#3b332e");
    for (let i = 0; i < w / 8; i++) r(x + i * 8 + 2, plate - 6, 4, 2, "#d29a3d");
    if (k.phase === "warning" && (reduced || Math.floor(t / 8) % 2)) {
      r(x - 6, top - 12, 5, 5, "#e05a45");
      r(x + w + 1, top - 12, 5, 5, "#e05a45");
      glow(c, x + w / 2, top - 10, 30, "240,110,80", 0.35);
    }
  }
}

/** Pot-lid cheek from Pell, a toy arm from Rook, a sprouting shoulder from Juniper. */
function rebuiltParts(r: Rect, x: number, feetY: number, left: boolean) {
  const X = (dx: number, w: number) => Math.round(x + (left ? -dx - w : dx));
  const y = Math.round(feetY);
  r(X(-5, 3), y - 14, 3, 2, "#9a948c"); // pot lid cheek
  r(X(-5, 2), y - 14, 2, 1, "#c9c3ba");
  r(X(-8, 3), y - 10, 3, 4, "#e05a45"); // toy arm
  r(X(-8, 3), y - 7, 3, 2, "#4d7a9c");
  r(X(6, 1), y - 14, 1, 4, "#6f9a5a"); // sprout
  r(X(7, 2), y - 14, 2, 2, "#8fbf6a");
}

/** Bunting across the roof once the block has thrown its party. */
function drawBunting(c: Brush, camX: number, camY: number, t: number, reduced: boolean) {
  const x1 = Math.round(22.5 * T - camX),
    x2 = Math.round(45.5 * T - camX),
    y = Math.round(15.6 * T - camY);
  c.strokeStyle = "#5b4a40";
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(x1, y);
  c.quadraticCurveTo((x1 + x2) / 2, y + 10, x2, y);
  c.stroke();
  for (let i = 1; i < 18; i++) {
    const f = i / 18,
      px = x1 + (x2 - x1) * f,
      py = y + 20 * f * (1 - f) + (reduced ? 0 : Math.round(Math.sin(t / 25 + i) * 0.6));
    poly(c, palette.cloth[i % palette.cloth.length], [px - 3, py, px + 3, py, px, py + 6]);
  }
}
