// Body properties. A death (or a machine) can leave a body with one trait.
// Traits are physical rules, not keys: every rule below applies to any body
// with the trait, anywhere in the block. Interaction code asks what a body
// can do (bounces? powers? sticks? floats?), never which body it is.

export type TraitId = "flat" | "spring" | "magnet" | "charged" | "balloon";

export type TraitDef = {
  id: TraitId;
  name: string;
  /** One short sentence: the property, in the android's words. */
  line: string;
  /** Fixed box size. Without one, the body keeps the size of its pose. */
  size?: { w: number; h: number };
  /** Multiplies gravity. Inflated bodies barely fall. */
  gravity: number;
  /** Fastest fall, tiles per second. */
  maxFall: number;
  /** Throws anything that lands on top back up. */
  bounces?: boolean;
  /** Snaps onto scrap metal and anchored magnetized bodies. */
  magnetic?: boolean;
  /** Runs anything plugged into an energy socket it rests on. */
  powers?: boolean;
  /** Glides when thrown, instead of dropping. */
  glides?: boolean;
  /** Rises in an updraft at this speed (tiles per second), carrying riders. */
  airLift?: number;
  /** Held overhead, it slows your fall and stops fall damage. */
  parachute?: boolean;
  /** What Rook calls it when it shows up in a lineup. */
  nickname: string;
  /** The android's first reaction, the first time this property turns up. */
  firstLine: string;
};

export const TRAITS: Record<TraitId, TraitDef> = {
  spring: {
    id: "spring",
    name: "Spring-Loaded",
    line: "This body is surprisingly good at bouncing things.",
    size: { w: 0.8, h: 0.9 },
    gravity: 1,
    maxFall: 18,
    bounces: true,
    nickname: "the springy one",
    firstLine: "Huh. That one came out springy. I wonder what it bounces.",
  },
  flat: {
    id: "flat",
    name: "Flattened",
    line: "This body is now mostly bridge.",
    size: { w: 2.4, h: 0.3 },
    gravity: 1,
    maxFall: 18,
    glides: true,
    airLift: 2.5,
    nickname: "the flat one",
    firstLine: "That one's flat. Very flat. Bridge-shaped, even.",
  },
  charged: {
    id: "charged",
    name: "Charged",
    line: "This body still has enough buzz to run a machine.",
    gravity: 1,
    maxFall: 18,
    powers: true,
    nickname: "the buzzy one",
    firstLine: "That one's still humming. Somebody could plug something into that.",
  },
  magnet: {
    id: "magnet",
    name: "Magnetized",
    line: "This body sticks to scrap metal and refuses to let go.",
    gravity: 1,
    maxFall: 18,
    magnetic: true,
    nickname: "the clingy one",
    firstLine: "That one's clinging to things. Scrap metal, mostly.",
  },
  balloon: {
    id: "balloon",
    name: "Inflated",
    line: "This body floats. Gently. Like a regret.",
    size: { w: 1.1, h: 1.1 },
    gravity: 0.08,
    maxFall: 0.8,
    airLift: 4,
    parachute: true,
    nickname: "the floaty one",
    firstLine: "That one floats! I should hold onto it. Literally.",
  },
};

/** Board order for the Bodies shelf. */
export const TRAIT_ORDER: TraitId[] = ["spring", "charged", "flat", "magnet", "balloon"];
export const isTrait = (t: unknown): t is TraitId => typeof t === "string" && t in TRAITS;
