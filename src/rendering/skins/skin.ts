// What a skin is. The simulation never hears about any of this: a skin only
// decides how the same block, machines, people and bodies are painted.
import type { Game } from "../../game/state";
import type { Decor, Level, NeighbourId } from "../../game/level/level";
import type { PartKind } from "../loose";
import type { Pose } from "../rig";
import type { Colors, Face, OldBody, Slack } from "../robot";
import type { Brush, Point } from "../vector";

export type SkinId = "solarpunk" | "porcelain" | "jungle" | "noir";
export type Mood = { t: number; look: 1 | -1; talk: number };

/** What the player's body is up to, for skins whose hero is not shaped like a person. */
export type Stance = "ground" | "air" | "climb" | "hang" | "plant" | "sit";
export type PlayerLook = {
  face: Face;
  t: number;
  stance: Stance;
  carrying?: boolean;
  missing?: Set<PartKind>;
  /** Lag of anything springy on the head. Null for none. */
  sprout: number;
  rebuilt: boolean;
  /** 0 to 1 while the replicator builds it. */
  assembled?: number;
};

export type Backdrop = (c: Brush, level: Level, w: number, h: number, camX: number, camY: number, scale: number, t: number) => void;

export type Skin = {
  id: SkinId;
  name: string;
  /** Three colours that say it all, for the picker. */
  swatch: [string, string, string];
  tones: {
    ink: string;
    /** Prompt arrow and grab brackets. */
    accent: string;
    /** Halo round the player, as "r,g,b", and how strong. */
    aura: string;
    auraStrength: number;
    ring: string;
    spark: [string, string];
    embers: [string, string, string];
    dust: string;
    drop: string;
    cloth: string[];
    cord: string;
    bird: { body: string; dark: string; head: string; beak: string; wing: string };
    leaf: [string, string];
    bowl: [string, string];
    metal: string;
  };
  /** Builds the still world. Called when the skin goes on, so nothing is kept for skins not in use. */
  backdrop(): Backdrop;
  decor(c: Brush, d: Decor, t: number, reduced: boolean, g: Game): void;
  machines(c: Brush, g: Game, t: number, reduced: boolean): void;
  prop(c: Brush, kind: string, x: number, y: number, w: number, h: number): void;
  neighbour(c: Brush, id: NeighbourId, x: number, feet: number, mood: Mood): void;
  body(c: Brush, x: number, feet: number, b: OldBody, t: number, reduced: boolean, slack?: Slack): void;
  /** Faces +x, with its feet on the origin. */
  player(c: Brush, pose: Pose, look: PlayerLook): void;
  /** A limb or bolt that has come off, centred on the origin and pointing down. */
  part(c: Brush, kind: PartKind, bend: number, colors: Colors, toy: boolean): void;
  /** Where a carried thing rests, from the feet. */
  carry(pose: Pose): Point;
  /** Where the scrap of paper goes while it sits and reads. */
  paper: Point;
  scarf?: boolean;
  /** Weather, in world coordinates, over everything. Not drawn for reduced motion. */
  air(c: Brush, camX: number, camY: number, w: number, h: number, t: number): void;
};
