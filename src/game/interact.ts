import { INTERACT_RANGE, VENDING_SHAKES } from "./balance";
import { NEIGHBOURS, talk } from "./data/neighbours";
import { kill } from "./death";
import { isSolid, type Interactable, type NeighbourId } from "./level/level";
import { runCompactor, runCrane } from "./machines";
import { bottom, centerX } from "./physics";
import { emit, firstTime, type Body, type Game } from "./state";
import { heldBody } from "./props";
import { readPaper } from "./twist";
import { fetchStrays, isStray, setTrait } from "./traits";
import { TRAITS, type TraitId } from "./data/traits";

/** Seconds Bas waits for you to take him up on fetching your strays. */
const FETCH_WINDOW = 60 * 12;

type Target = Interactable | { kind: "crumbs"; x: number; y: number };

/** Everything E can use, including the neighbours. */
function candidates(g: Game): Interactable[] {
  return [
    ...g.level.interactables,
    ...g.level.neighbours.map((n) => ({ kind: "neighbour" as const, x: n.x, y: n.y, id: n.id })),
  ];
}

/** The open sky directly above the player, all the way up. */
export function outdoors(g: Game) {
  const p = g.player,
    col = Math.floor(centerX(p));
  for (let y = Math.floor(p.y); y >= 0; y--) if (isSolid(g.level, col, y)) return false;
  return true;
}

export function target(g: Game): Target | null {
  const p = g.player;
  if (g.phase !== "alive" || p.zip || p.planted || p.pigeons || p.lifted) return null;
  let best: Interactable | null = null,
    bestD = Infinity;
  for (const c of candidates(g)) {
    const dx = Math.abs(c.x - centerX(p)),
      dy = Math.abs(c.y - bottom(p));
    if (dx > INTERACT_RANGE.x || dy > INTERACT_RANGE.y) continue;
    const d = dx + dy;
    if (d < bestD) {
      best = c;
      bestD = d;
    }
  }
  if (best) return best;
  if (p.crumbs && p.grounded) return { kind: "crumbs", x: centerX(p), y: bottom(p) };
  return null;
}

const heldCorpse = (g: Game) => {
  const held = heldBody(g);
  return held?.kind === "corpse" ? held : null;
};

/** Label for the interaction prompt, or null when nothing is in reach. */
export function prompt(g: Game): string | null {
  const t = target(g);
  if (!t) return null;
  const body = heldCorpse(g);
  switch (t.kind) {
    case "serviceStation":
      return body ? "Tighten this body's springs" : "Tighten your knee springs";
    case "inflator":
      return body ? "Inflate this body" : "Inflate yourself";
    case "craneLever":
      return g.crane?.phase === "idle" ? "Run the crane" : null;
    case "vending":
      return g.vending?.phase === "up" ? "Shake the vending machine" : null;
    case "powerStrip":
      return body ? "Plug this body in" : "Plug yourself in";
    case "planter":
      return "Plant yourself";
    case "zipline":
      return "Ride the washing line";
    case "compactorButton":
      return g.compactor?.phase === "idle" ? "Run the compactor" : null;
    case "deathBoard":
      return g.twist === 2 && !g.board.laughing ? "Read the paper Rook pinned up" : "Read the Death Board";
    case "neighbour":
      return `Talk to ${NEIGHBOURS[t.id as NeighbourId].name}`;
    case "crumbs":
      return "Scatter crumbs";
  }
}

export function say(g: Game, who: NeighbourId | "you", text: string) {
  emit(g, { type: "speech", who, text });
}

/** E: use the nearest interactable. */
export function interact(g: Game) {
  const t = target(g),
    p = g.player;
  if (!t) return;
  switch (t.kind) {
    case "vending": {
      const v = g.vending;
      if (!v || v.phase !== "up") return;
      v.shakes++;
      v.dir = centerX(p) >= t.x ? 1 : -1;
      emit(g, { type: "interact", label: "shake" });
      if (v.shakes >= VENDING_SHAKES) {
        v.phase = "tipping";
        v.timer = 0;
      }
      return;
    }
    case "powerStrip":
      if (transformHeld(g, "charged", "powerStrip")) return;
      kill(g, "power");
      return;
    case "serviceStation": {
      const held = heldBody(g);
      if (held && held.kind !== "corpse") {
        say(g, "you", `That's a ${held.kind}. It has no knees. I checked.`);
        return;
      }
      if (transformHeld(g, "spring", "serviceStation")) return;
      emit(g, { type: "interact", label: "springs" });
      kill(g, "springs");
      return;
    }
    case "inflator": {
      const held = heldBody(g);
      if (held && held.kind !== "corpse") {
        say(g, "you", held.kind === "tire" ? "It's already a tyre. That's the whole point of it." : "It won't hold air. It's not a very good balloon.");
        return;
      }
      if (transformHeld(g, "balloon", "inflator")) return;
      emit(g, { type: "interact", label: "inflate" });
      kill(g, "inflator");
      return;
    }
    case "craneLever":
      if (runCrane(g)) {
        emit(g, { type: "interact", label: "lever" });
        if (firstTime(g, "lever")) say(g, "bas", "Oi! Get out of my crow's nest! ...Nice view, isn't it.");
      }
      return;
    case "planter": {
      const held = heldBody(g);
      if (held) return;
      p.planted = 1;
      p.x = t.x - p.w / 2;
      p.y = t.y - p.h + 0.35;
      p.vx = 0;
      p.vy = 0;
      say(g, "juniper", "Oh! A new seedling. I'll fetch the watering can.");
      return;
    }
    case "zipline":
      p.zip = 1;
      p.vx = 0;
      p.vy = 0;
      p.climbing = false;
      say(g, "you", "Wheee—");
      return;
    case "compactorButton":
      if (runCompactor(g)) say(g, "bas", "Oi! Who pressed that?");
      return;
    case "deathBoard":
      if (!readPaper(g)) emit(g, { type: "openBoard" });
      return;
    case "neighbour": {
      const id = t.id as NeighbourId;
      if (id === "bas" && fetchOrOffer(g)) {
        g.talks.bas++;
        return;
      }
      const text = talk(id, {
        attempts: g.attempts,
        board: g.board,
        carted: g.carted,
        twist: g.twist,
        talks: g.talks[id],
        hasCrumbs: p.crumbs,
        traits: Object.keys(g.traits) as TraitId[],
        bodies: g.bodies.filter((b) => b.kind === "corpse").length,
        lift: !!g.devices.lift?.powered,
        fan: !!g.devices.fan?.powered,
      });
      g.talks[id]++;
      if (id === "pell" && g.twist !== 1) p.crumbs = true;
      say(g, id, text);
      return;
    }
    case "crumbs":
      if (!outdoors(g)) {
        say(g, "you", "The pigeons can't get in here. Better go outside.");
        return;
      }
      p.crumbs = false;
      p.pigeons = 1;
      say(g, "you", "Here, pigeons. Here, community.");
      return;
  }
}

/**
 * A transforming machine used while carrying an old body works on the body
 * instead of on you. Returns true if it did.
 */
function transformHeld(g: Game, trait: TraitId, source: string) {
  const body: Body | null = heldCorpse(g);
  if (!body) return false;
  if (body.trait === trait) {
    say(g, "you", `This one's already ${TRAITS[trait].name.toLowerCase()}. Any more and it would be rude.`);
    return true;
  }
  setTrait(g, body, trait, source);
  emit(g, { type: "interact", label: source });
  return true;
}

/** Bas offers to fetch bodies stuck out of reach; talking to him again soon after accepts. */
function fetchOrOffer(g: Game) {
  const strays = g.bodies.filter((b) => isStray(g, b));
  if (!strays.length) return false;
  if (g.ticks - g.fetchOffer <= FETCH_WINDOW) {
    const n = fetchStrays(g, strays);
    g.fetchOffer = -9999;
    say(g, "bas", n > 1 ? `There. ${n} of you, by the fence. Try to keep your bodies where people can reach them.` : "There. One of you, by the fence. Don't make me climb again.");
    return true;
  }
  g.fetchOffer = g.ticks;
  say(g, "bas", strays.length > 1 ? `${strays.length} of you are stuck up where nobody can reach. Ask again and I'll fetch 'em.` : "One of you is stuck up where nobody can reach. Ask again and I'll fetch it.");
  return true;
}
