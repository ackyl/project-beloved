import { STEP } from "./balance";
import { DEATHS } from "./data/deaths";
import { TRAIT_ORDER, TRAITS } from "./data/traits";
import type { Game, GameEvent } from "./state";

// A plain-text log of one play session, for playtests. It answers the questions in the
// implementation plan: does the player find and use the first spring, power a machine
// with a charged body, and reach the loft, and how long each takes. It reads events and
// game state only; it never changes the game.

export type Moment = { tick: number; text: string };
export type Playtest = {
  /** Simulation ticks played this session (paused time is not simulated, so not counted). */
  ticks: number;
  deaths: number;
  newDeaths: number;
  moments: Moment[];
  /** Keys of one-off moments already logged. */
  logged: string[];
};

/** Bas's loft: its floor is row 19 between x 79 and 90 (see level/block.ts). */
const LOFT = { x1: 79, x2: 90, floor: 19 };
const DEVICE_NAMES: Record<string, string> = { lift: "Bas's freight lift", fan: "the yard fan" };

export function newPlaytest(): Playtest {
  return { ticks: 0, deaths: 0, newDeaths: 0, moments: [], logged: [] };
}

function once(p: Playtest, key: string, text: string) {
  if (p.logged.includes(key)) return;
  p.logged.push(key);
  p.moments.push({ tick: p.ticks, text });
}

/** Call once per frame with the ticks that frame simulated and the events it produced. */
export function track(p: Playtest, g: Game, events: readonly GameEvent[], ticks: number) {
  p.ticks += Math.max(0, ticks);
  for (const e of events) {
    switch (e.type) {
      case "death": {
        p.deaths++;
        once(p, "death", "First death this session");
        if (e.isNew && e.id) {
          p.newDeaths++;
          const def = DEATHS.find((d) => d.id === e.id);
          p.moments.push({ tick: p.ticks, text: `Found #${def?.n ?? "?"} ${def?.name ?? e.id}` });
        }
        break;
      }
      case "trait":
        once(p, `trait:${e.trait}`, `First ${TRAITS[e.trait].name} body this session`);
        break;
      case "boing":
        once(p, "boing", "First spring bounce");
        break;
      case "stick":
        once(p, "stick", "First magnet stuck to metal");
        break;
      case "power":
        if (e.on) once(p, `power:${e.device}`, `Powered ${DEVICE_NAMES[e.device] ?? e.device}`);
        break;
      case "twist":
        once(p, `twist:${e.step}`, e.step === 3 ? "Read Rook's paper (the twist)" : `Twist step ${e.step}`);
        break;
    }
  }
  const pl = g.player;
  const cx = pl.x + pl.w / 2;
  if (pl.grounded && Math.abs(pl.y + pl.h - LOFT.floor) < 0.05 && cx >= LOFT.x1 && cx <= LOFT.x2)
    once(p, "loft", "Reached Bas's loft");
}

export function clock(ticks: number) {
  const s = Math.floor(ticks * STEP);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

const goals: [string, string][] = [
  ["trait:spring", "a Spring-Loaded body"],
  ["boing", "a spring bounce"],
  ["power:lift", "power for the freight lift"],
  ["power:fan", "power for the yard fan"],
  ["loft", "Bas's loft"],
];

export function report(p: Playtest, g: Game): string {
  const found = DEATHS.filter((d) => g.board[d.id]).length;
  const bodies = TRAIT_ORDER.filter((t) => g.traits[t]).length;
  const missing = goals.filter(([key]) => !p.logged.includes(key)).map(([, text]) => text);
  return [
    "Project Beloved · playtest notes",
    `Session: ${clock(p.ticks)} of play since the page opened (paused time not counted)`,
    `Deaths this session: ${p.deaths} (${p.newDeaths} new) · Deaths found: ${found}/${DEATHS.length} · Body properties: ${bodies}/${TRAIT_ORDER.length}`,
    "",
    "Timeline (minutes:seconds of play)",
    ...(p.moments.length ? p.moments.map((m) => `${clock(m.tick)} ${m.text}`) : ["Nothing yet."]),
    "",
    `Not reached this session: ${missing.length ? missing.join(", ") : "nothing, all reached"}`,
  ].join("\n");
}
