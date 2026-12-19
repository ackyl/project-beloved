import { describe, expect, it } from "vitest";
import { buildBlock, STREET } from "../game/level/block";
import { parseLevel, type Device, type Level } from "../game/level/level";
import { command, createGame, drainEvents, tick, type Game } from "../game/simulation";
import type { Body } from "../game/state";
import type { CorpsePose } from "../game/data/deaths";
import { TRAITS, type TraitId } from "../game/data/traits";
import { bodySize, isStray } from "../game/traits";
import { kill } from "../game/death";
import { bottom, centerX, isFree } from "../game/physics";
import { CORPSE_CAP, SPRING_BOOST, SPRING_BOUNCE, STRANDED_TICKS } from "../game/balance";
import { restore, serialize } from "../game/save";
import { assertNoOverlap, fuzz, holdUntil, press, release, run, settle } from "./helpers";

const at = (x: number, y: number, extra: Partial<Level> = {}) => createGame({ ...buildBlock(), spawn: { x, y }, ...extra });
const corpses = (g: Game) => g.bodies.filter((b) => b.kind === "corpse");

/** Puts an old body in the world: feet centre at (x, bottomY). */
function corpse(g: Game, x: number, bottomY: number, trait?: TraitId, pose: CorpsePose = "upright"): Body {
  const b: Body = {
    id: g.nextId++, kind: "corpse", pose, tint: "none", attempt: 0,
    x: 0, y: 0, w: 0, h: 0, vx: 0, vy: 0, grounded: false, held: false, bonked: true,
    ...(trait ? { trait } : {}),
  };
  const size = bodySize(b);
  Object.assign(b, size, { x: x - size.w / 2, y: bottomY - size.h });
  g.bodies.push(b);
  return b;
}
const untilDead = (g: Game, max = 2400) => {
  for (let i = 0; i < max && g.phase === "alive"; i++) tick(g);
  expect(g.phase).toBe("dead");
  return g.last!;
};
const untilAlive = (g: Game) => {
  for (let i = 0; i < 400 && g.phase !== "alive"; i++) tick(g);
  expect(g.phase).toBe("alive");
};
const interact = (g: Game) => {
  command(g, { type: "interact" });
  tick(g);
};
const grab = (g: Game) => {
  command(g, { type: "grab" });
  tick(g);
};

// A tall empty room: floor top at row 22, walls of brick, with a scrap-metal
// column at x 14 (rows 6–21) and a brick column at x 4 (rows 6–21).
const tall = (devices: Device[] = []) => {
  const rows: string[] = [];
  for (let y = 0; y < 24; y++) {
    if (y === 0 || y >= 22) rows.push("B".repeat(24));
    else {
      const r = ["B", ..."......................", "B"];
      if (y >= 6) {
        r[14] = "M";
        r[4] = "B";
      }
      rows.push(r.join(""));
    }
  }
  return { ...parseLevel("tall", rows, { x: 9, y: 22 }), devices };
};

describe("property registry", () => {
  it("has five properties, each with a name and one short sentence", () => {
    expect(Object.keys(TRAITS)).toHaveLength(5);
    for (const t of Object.values(TRAITS)) {
      expect(t.name.length).toBeGreaterThan(3);
      expect(t.line.split(". ").length).toBeLessThanOrEqual(3);
    }
  });

  it("each transformed body has its own silhouette", () => {
    const sizes = (["spring", "flat", "balloon"] as TraitId[]).map((trait) => bodySize({ kind: "corpse", pose: "upright", trait }));
    expect(new Set(sizes.map((s) => `${s.w}x${s.h}`)).size).toBe(3);
    expect(bodySize({ kind: "corpse", pose: "flat", trait: "charged" })).toEqual(bodySize({ kind: "corpse", pose: "flat" }));
  });
});

describe("spring-loaded bodies", () => {
  it("tightening your own springs at the service station is Wound Too Tight, and leaves a spring", () => {
    const g = at(30.5, STREET);
    settle(g, 5);
    interact(g);
    const last = untilDead(g, 5);
    expect(last.id).toBe("woundUp");
    expect(last.trait).toBe("spring");
    expect(last.traitNew).toBe(true);
    expect(g.traits.spring).toEqual({ first: 1 });
    expect(corpses(g)[0].trait).toBe("spring");
  });

  it("holding an old body at the service station tunes that body instead", () => {
    const g = at(30.5, STREET);
    corpse(g, 31, STREET);
    settle(g, 5);
    grab(g);
    expect(g.player.holding).not.toBeNull();
    drainEvents(g);
    interact(g);
    expect(g.phase).toBe("alive");
    expect(corpses(g)[0].trait).toBe("spring");
    expect(drainEvents(g)).toContainEqual(expect.objectContaining({ type: "trait", trait: "spring", first: true }));
  });

  const dropOnSpring = (hold: "none" | "jump" | "down") => {
    const g = createGame(tall());
    const spring = corpse(g, 9, 22, "spring");
    g.player.x = 9 - g.player.w / 2;
    g.player.y = 15;
    g.player.grounded = false;
    if (hold === "jump") command(g, { type: "jump", pressed: true });
    if (hold === "down") press(g, "down");
    let apex = Infinity,
      bounced = false;
    for (let i = 0; i < 200; i++) {
      tick(g);
      if (drainEvents(g).some((e) => e.type === "boing")) bounced = true;
      if (bounced) apex = Math.min(apex, bottom(g.player));
    }
    return { g, spring, bounced, height: spring.y - apex };
  };

  it("bounces the player about six tiles, or higher holding jump", () => {
    const plain = dropOnSpring("none");
    expect(plain.bounced).toBe(true);
    expect(plain.height).toBeCloseTo((SPRING_BOUNCE * SPRING_BOUNCE) / 120, 0);
    const boosted = dropOnSpring("jump");
    expect(boosted.height).toBeCloseTo((SPRING_BOOST * SPRING_BOOST) / 120, 0);
    expect(boosted.height).toBeGreaterThan(plain.height + 1);
    expect(plain.g.phase).toBe("alive");
  });

  it("holding down lands on it instead", () => {
    const { bounced, g, spring } = dropOnSpring("down");
    expect(bounced).toBe(false);
    expect(bottom(g.player)).toBeCloseTo(spring.y, 3);
  });

  it("a boosted bounce that misses on the way down is Overshot", () => {
    const g = createGame(tall());
    corpse(g, 9, 22, "spring");
    g.player.x = 9 - g.player.w / 2;
    g.player.y = 18;
    g.player.grounded = false;
    command(g, { type: "jump", pressed: true });
    for (let i = 0; i < 40 && g.player.vy >= 0; i++) tick(g);
    expect(g.player.launched).toBe(true);
    press(g, "right");
    expect(untilDead(g, 300).id).toBe("overshot");
  });

  it("an ordinary bounce that misses is survivable", () => {
    const g = createGame(tall());
    corpse(g, 9, 22, "spring");
    g.player.x = 9 - g.player.w / 2;
    g.player.y = 18;
    g.player.grounded = false;
    for (let i = 0; i < 40 && g.player.vy >= 0; i++) tick(g);
    press(g, "right");
    run(g, 120);
    expect(g.phase).toBe("alive");
    expect(g.player.launched).toBe(false);
  });

  it("throws other bodies and props back up, from anywhere in the block", () => {
    for (const [x, y] of [[57.4, STREET], [34, 18], [90.6, STREET + 2]] as const) {
      const g = at(27, STREET);
      const spring = corpse(g, x, y, "spring");
      const crate = g.bodies.find((b) => b.kind === "crate")!;
      Object.assign(crate, { x: x - crate.w / 2, y: spring.y - 4, vx: 0, vy: 0, grounded: false });
      let top = Infinity;
      for (let i = 0; i < 90; i++) {
        tick(g);
        top = Math.min(top, bottom(crate));
      }
      expect(spring.y - top).toBeGreaterThan(4);
    }
  });

  it("an old body bounced off a spring, landing on you, is Return to Sender", () => {
    const setup = () => {
      const g = createGame(tall());
      corpse(g, 9, 22, "spring");
      const thrown = corpse(g, 7, 17);
      thrown.vx = 5;
      g.player.x = 2;
      g.player.y = 22 - g.player.h;
      return { g, thrown };
    };
    // Dry run: where does the bounced body come down?
    const dry = setup();
    let landX = 0;
    for (let i = 0; i < 300; i++) {
      tick(dry.g);
      if (dry.thrown.launched && dry.thrown.vy > 11 && bottom(dry.thrown) > 20) {
        landX = centerX(dry.thrown);
        break;
      }
    }
    expect(landX).toBeGreaterThan(10);
    const { g } = setup();
    g.player.x = landX - g.player.w / 2;
    expect(untilDead(g, 300).id).toBe("returnToSender");
  });
});

describe("magnetized bodies", () => {
  const throwAt = (wall: "metal" | "brick") => {
    const g = createGame(tall());
    g.player.x = wall === "metal" ? 11 : 6.5;
    g.player.facing = wall === "metal" ? 1 : -1;
    const b = corpse(g, centerX(g.player), 22, "magnet");
    settle(g, 5);
    grab(g);
    grab(g);
    run(g, 90);
    return { g, b };
  };

  it("stick to scrap metal when thrown at it, and can be stood on", () => {
    const { g, b } = throwAt("metal");
    expect(b.anchored).toBe(true);
    expect(b.x + b.w).toBeCloseTo(14, 3);
    expect(bottom(b)).toBeLessThan(22);
    const y = b.y;
    run(g, 120);
    expect(b.y).toBe(y);
    g.player.x = b.x;
    g.player.y = b.y - g.player.h - 0.5;
    run(g, 30);
    expect(bottom(g.player)).toBeCloseTo(b.y, 3);
  });

  it("do not stick to brick", () => {
    const { b } = throwAt("brick");
    expect(b.anchored).toBeFalsy();
    expect(bottom(b)).toBeCloseTo(22, 3);
  });

  it("let go when grabbed", () => {
    const g = createGame(tall());
    const b = corpse(g, 13.5, 20, "magnet");
    b.anchored = true;
    g.player.x = 12.5;
    g.player.y = 22 - g.player.h;
    g.player.facing = 1;
    b.y = 22 - g.player.h - 0.1;
    settle(g, 3);
    grab(g);
    expect(g.player.holding).toBe(b.id);
    expect(b.anchored).toBe(false);
  });

  it("stick to each other once one is stuck, so they can be chained along", () => {
    const g = createGame(tall());
    const first = corpse(g, 13.65, 18, "magnet");
    run(g, 2);
    expect(first.anchored).toBe(true);
    const second = corpse(g, 12.9, 18.2, "magnet");
    second.vx = 1;
    run(g, 5);
    expect(second.anchored).toBe(true);
    expect(second.x + second.w).toBeCloseTo(first.x, 3);
  });

  it("are re-checked when a save loads: stuck ones stay, ones with no metal fall", () => {
    const g = createGame(tall());
    const first = corpse(g, 13.65, 18, "magnet");
    run(g, 2);
    const second = corpse(g, 12.9, 18.2, "magnet");
    second.vx = 1;
    run(g, 5);
    expect(first.anchored && second.anchored).toBe(true);
    const loose = corpse(g, 8, 12, "magnet");
    loose.anchored = true;
    loose.vy = 0;
    const back = restore(serialize(g), () => createGame(tall()))!;
    const [a, b, c] = back.bodies;
    expect(a.anchored).toBe(true);
    expect(b.anchored).toBe(true);
    expect(c.anchored).toBe(false);
    run(back, 120);
    expect(bottom(c)).toBeCloseTo(22, 3);
    expect(a.anchored && b.anchored).toBe(true);
  });

  it("a spring can launch one onto a high metal wall: an unplanned platform", () => {
    const g = createGame(tall());
    corpse(g, 11.5, 22, "spring");
    const magnet = corpse(g, 10.6, 17, "magnet");
    magnet.vx = 4;
    run(g, 120);
    expect(magnet.anchored).toBe(true);
    expect(bottom(magnet)).toBeLessThan(22 - 3);
    expect(magnet.x + magnet.w).toBeCloseTo(14, 3);
  });

  it("are picked up by the crane magnet from further away", () => {
    const g = at(30, STREET);
    const near = corpse(g, 105.4, STREET, "magnet");
    const plain = corpse(g, 102.2, STREET);
    for (let i = 0; i < 1500 && !near.lifted; i++) tick(g);
    expect(near.lifted).toBe(true);
    expect(plain.lifted).toBeFalsy();
  });
});

describe("charged bodies and sockets", () => {
  it("plugging into the power strip leaves a charged body", () => {
    const g = at(47.3, STREET);
    interact(g);
    expect(untilDead(g, 5).id).toBe("overclocked");
    expect(corpses(g)[0].trait).toBe("charged");
  });

  it("any charged body on the lift's socket runs Bas's lift, carrying you to the loft", () => {
    const g = at(87, STREET);
    settle(g, 5);
    const lift = g.level.devices.find((d) => d.id === "lift")!;
    const battery = corpse(g, 83, 24, "charged");
    run(g, 2);
    expect(g.devices.lift.powered).toBe(true);
    run(g, 60 * 5);
    expect(lift.kind === "lift" && g.devices.lift.y === lift.top).toBe(true);
    expect(bottom(g.player)).toBeCloseTo(19, 2);
    expect(g.phase).toBe("alive");
    // Take the battery away and the lift goes back down, with you on it.
    g.bodies.splice(g.bodies.indexOf(battery), 1);
    run(g, 60 * 5);
    expect(g.devices.lift.y).toBe(STREET);
    expect(bottom(g.player)).toBeCloseTo(STREET, 2);
  });

  it("the same body runs the yard fan when moved to its socket", () => {
    const g = at(27, STREET);
    const battery = corpse(g, 83, 24, "charged");
    run(g, 2);
    expect(g.devices.lift.powered).toBe(true);
    Object.assign(battery, { x: 105.3 - battery.w / 2, y: STREET - battery.h });
    run(g, 2);
    expect(g.devices.lift.powered).toBe(false);
    expect(g.devices.fan.powered).toBe(true);
  });

  it("a plain body on a socket does nothing, and a charged one works on any socket in any level", () => {
    const fan: Device = { id: "test", kind: "fan", socket: { x: 18, y: 21.8, w: 1.2, h: 0.3 }, air: { x: 8, y: 0, w: 2, h: 22 } };
    const g = createGame(tall([fan]));
    const plain = corpse(g, 18.6, 22);
    run(g, 3);
    expect(g.devices.test.powered).toBe(false);
    g.bodies.splice(g.bodies.indexOf(plain), 1);
    corpse(g, 18.6, 22, "charged");
    run(g, 3);
    expect(g.devices.test.powered).toBe(true);
  });

  it("old bodies that touch the power line come away charged", () => {
    const g = at(27, STREET);
    const b = corpse(g, 54, 19.6, undefined, "upright");
    b.vy = -2;
    run(g, 3);
    expect(b.trait).toBe("charged");
  });
});

describe("Bas's loft can be reached more than one way", () => {
  it("by the powered lift", () => {
    const g = at(87, STREET);
    corpse(g, 83, 24, "charged");
    run(g, 60 * 5);
    expect(bottom(g.player)).toBeCloseTo(19, 2);
  });

  it("by bouncing off a spring on top of the scrap pile", () => {
    const g = at(83.2, 24);
    corpse(g, 84.4, 24, "spring");
    settle(g, 5);
    // A short hop onto the spring, then straight up through the loft's deck.
    press(g, "right");
    command(g, { type: "jump", pressed: true });
    run(g, 8);
    release(g, "right");
    for (let i = 0; i < 90 && !drainEvents(g).some((e) => e.type === "boing"); i++) tick(g);
    command(g, { type: "jump", pressed: false });
    run(g, 120);
    expect(g.phase).toBe("alive");
    expect(bottom(g.player)).toBeCloseTo(19, 2);
  });

  it("by a magnetized body stuck to the loft's scrap bracket", () => {
    const g = at(82.8, 24);
    const step = corpse(g, 80.35, 23, "magnet");
    run(g, 3);
    expect(step.anchored).toBe(true);
    settle(g, 5);
    // Hop left from the top of the pile onto the stuck body...
    press(g, "left");
    command(g, { type: "jump", pressed: true });
    for (let i = 0; i < 60; i++) {
      tick(g);
      if (centerX(g.player) <= step.x + step.w / 2) release(g, "left");
    }
    command(g, { type: "jump", pressed: false });
    run(g, 30);
    expect(bottom(g.player)).toBeCloseTo(step.y, 2);
    // ...then straight up through the deck.
    command(g, { type: "jump", pressed: true });
    run(g, 40);
    command(g, { type: "jump", pressed: false });
    run(g, 60);
    expect(bottom(g.player)).toBeCloseTo(19, 2);
  });
});

describe("inflated bodies and the yard fan", () => {
  it("inflating yourself in Bas's loft is Full of Hot Air, and leaves a floating body", () => {
    const g = at(81.2, 19);
    settle(g, 5);
    interact(g);
    expect(untilDead(g, 5).id).toBe("hotAir");
    const b = corpses(g)[0];
    expect(b.trait).toBe("balloon");
    let fastest = 0;
    for (let i = 0; i < 300; i++) {
      tick(g);
      fastest = Math.max(fastest, b.vy);
    }
    expect(fastest).toBeLessThanOrEqual(TRAITS.balloon.maxFall + 1e-9);
  });

  it("held overhead, a floating body lets you drop from the loft without dying", () => {
    const g = at(84.5, 19);
    corpse(g, 85, 19, "balloon");
    settle(g, 5);
    grab(g);
    expect(g.player.holding).not.toBeNull();
    holdUntil(g, "right", (g) => !g.player.grounded, 60);
    for (let i = 0; i < 900 && !g.player.grounded; i++) tick(g);
    expect(g.player.grounded).toBe(true);
    expect(bottom(g.player)).toBeGreaterThan(STREET - 0.01 - 3);
    expect(g.phase).toBe("alive");
  });

  it("the fan only blows when a charged body is on its socket, and lifts floating bodies", () => {
    const g = at(27, STREET);
    const balloon = corpse(g, 102.9, STREET, "balloon");
    run(g, 120);
    expect(bottom(balloon)).toBeCloseTo(STREET, 2);
    corpse(g, 105.3, STREET, "charged");
    run(g, 240);
    expect(bottom(balloon)).toBeLessThan(STREET - 8);
  });

  it("holding a floating body in a running fan's updraft carries you off the top: Weather Balloon", () => {
    const g = at(102.9, STREET);
    corpse(g, 105.3, STREET, "charged");
    corpse(g, 102.3, STREET, "balloon");
    settle(g, 5);
    g.player.facing = -1;
    grab(g);
    expect(g.player.holding).not.toBeNull();
    expect(untilDead(g, 60 * 12).id).toBe("weatherBalloon");
    // The floating body is left near the top of the sky. Bas fetches it eventually.
    untilAlive(g);
    run(g, STRANDED_TICKS + 30);
    const balloon = corpses(g).find((b) => b.trait === "balloon")!;
    expect(bottom(balloon)).toBeGreaterThan(25);
  });

  it("a flattened body rides the updraft like a carpet, with you on it", () => {
    const g = at(102.9, 16);
    corpse(g, 105.3, STREET, "charged");
    const carpet = corpse(g, 102.9, 16, "flat");
    settle(g, 2);
    g.player.x = 102.9 - g.player.w / 2;
    g.player.y = carpet.y - g.player.h;
    const start = bottom(g.player);
    run(g, 90);
    expect(bottom(g.player)).toBeCloseTo(carpet.y, 2);
    expect(bottom(g.player)).toBeLessThan(start - 2);
  });

  it("without a body to hold, an updraft only softens a fall", () => {
    const fan: Device = { id: "test", kind: "fan", socket: { x: 18, y: 21.8, w: 1.2, h: 0.3 }, air: { x: 8, y: 0, w: 2, h: 22 } };
    const fall = (powered: boolean) => {
      const g = createGame(tall([fan]));
      if (powered) corpse(g, 18.6, 22, "charged");
      g.player.y = 2;
      g.player.grounded = false;
      for (let i = 0; i < 600 && !g.player.grounded && g.phase === "alive"; i++) tick(g);
      return g.phase;
    };
    expect(fall(false)).toBe("dead");
    expect(fall(true)).toBe("alive");
  });
});

describe("flattened bodies", () => {
  it("glide much further than an ordinary body when thrown", () => {
    const distance = (trait?: TraitId) => {
      const g = createGame(tall());
      g.player.x = 5.5;
      g.player.facing = 1;
      const b = corpse(g, centerX(g.player) + 0.3, 22, trait, "flat");
      settle(g, 3);
      grab(g);
      const x0 = centerX(b);
      grab(g);
      run(g, 120);
      return centerX(b) - x0;
    };
    expect(distance("flat")).toBeGreaterThan(distance() + 2);
  });

  it("come out of the tram and the vending machine, and bridge gaps that old bodies fall into", () => {
    const g = at(4, STREET);
    const last = untilDead(g, 1200);
    expect(last.id).toBe("tram");
    expect(corpses(g)[0].trait).toBe("flat");
  });

  it("any old body caught under the vending machine comes out flat", () => {
    const g = at(61.2, STREET);
    const b = corpse(g, 62.2, STREET);
    settle(g, 5);
    for (let i = 0; i < 4; i++) interact(g);
    run(g, 30);
    expect(b.trait).toBe("flat");
  });
});

describe("water", () => {
  it("every old body floats in the canal, and you can stand on one", () => {
    const g = at(13.4, STREET);
    const raft = corpse(g, 16.2, STREET - 1, "flat");
    run(g, 40);
    expect(raft.grounded).toBe(true);
    expect(bottom(raft)).toBeLessThan(31);
    g.player.x = 16.2 - g.player.w / 2;
    g.player.y = raft.y - g.player.h - 0.3;
    run(g, 60);
    expect(g.phase).toBe("alive");
    expect(bottom(g.player)).toBeCloseTo(raft.y, 2);
  });
});

describe("machines work on any old body", () => {
  it("the crane magnetizes what it carries", () => {
    const g = at(30, STREET);
    const b = corpse(g, 104, STREET);
    for (let i = 0; i < 2400 && !(b.trait === "magnet"); i++) tick(g);
    expect(b.trait).toBe("magnet");
  });

  it("the compactor squashes any property out of a body", () => {
    const g = at(27, STREET);
    const b = corpse(g, 90, 32, "spring");
    for (let i = 0; i < 900 && b.pose !== "cube"; i++) tick(g);
    expect(b.pose).toBe("cube");
    expect(b.trait).toBeUndefined();
  });

  it("the crane lever in the crow's nest runs the crane on demand", () => {
    const g = at(105.6, 9);
    settle(g, 5);
    expect(g.crane!.phase).toBe("idle");
    interact(g);
    expect(g.crane!.phase).toBe("lowering");
  });
});

describe("keeping the sandbox stable", () => {
  it("Bas carts plain bodies away before useful ones", () => {
    const g = createGame({ ...buildBlock(), spawn: { x: 27, y: STREET } });
    const spring = corpse(g, 29, STREET, "spring");
    spring.attempt = 0;
    for (let i = 0; i < CORPSE_CAP + 3; i++) {
      kill(g, "fall", { fall: 9, watchers: 0 });
      untilAlive(g);
    }
    expect(corpses(g)).toHaveLength(CORPSE_CAP);
    expect(g.bodies).toContain(spring);
  });

  it("Bas offers to fetch bodies stuck out of reach, then brings them to the fence", () => {
    const g = at(79.5, STREET);
    const stuck = corpse(g, 111 - 0.35, 23, "magnet");
    run(g, 2);
    expect(stuck.anchored).toBe(true);
    expect(isStray(g, stuck)).toBe(true);
    settle(g, 3);
    interact(g);
    expect(stuck.anchored).toBe(true);
    interact(g);
    expect(stuck.anchored).toBe(false);
    expect(centerX(stuck)).toBeLessThan(80);
    expect(isFree(g.level, stuck)).toBe(true);
  });

  it("bodies stuck at the top of the sky come back down on their own", () => {
    const g = at(27, STREET);
    const b = corpse(g, 50, 0.4, "balloon");
    b.y = -1.6;
    g.level.devices.push({ id: "sky", kind: "fan", socket: { x: 30, y: 29.8, w: 1, h: 0.3 }, air: { x: 49, y: -3, w: 2, h: 5 } });
    g.devices.sky = { powered: false, y: 0, ticks: 0 };
    corpse(g, 30.5, STREET, "charged");
    run(g, STRANDED_TICKS + 5);
    expect(bottom(b)).toBeGreaterThan(25);
  });

  it("random play with every kind of body never pushes anything into a wall", () => {
    const g = at(26.5, STREET);
    const traits: (TraitId | undefined)[] = [undefined, "spring", "flat", "magnet", "charged", "balloon"];
    traits.forEach((t, i) => corpse(g, 27.5 + i * 0.8, STREET, t));
    fuzz(g, 99, 5000, assertNoOverlap);
    const h = at(83, 24);
    traits.forEach((t, i) => corpse(h, 82.3 + i * 0.3, 24 - i * 1.2, t));
    corpse(h, 83, 24, "charged");
    fuzz(h, 7, 5000, assertNoOverlap);
  });
});

describe("saving properties", () => {
  it("round-trips properties, stuck magnets, discoveries and remarks", () => {
    const g = at(27, STREET);
    // Flush against the scrap bracket hanging under Bas's loft (x 79, rows 20–26).
    const m = corpse(g, 81, 24, "magnet");
    m.x = 80;
    m.anchored = true;
    corpse(g, 30, STREET, "balloon");
    g.traits = { magnet: { first: 3 }, balloon: { first: 5 } };
    g.seen = ["bounce", "power:lift"];
    const r = restore(JSON.parse(JSON.stringify(serialize(g))))!;
    expect(r).not.toBeNull();
    const rm = r.bodies.find((b) => b.trait === "magnet")!;
    expect(rm.anchored).toBe(true);
    expect(rm.w).toBeCloseTo(m.w, 5);
    expect(r.bodies.find((b) => b.trait === "balloon")!.w).toBe(TRAITS.balloon.size!.w);
    expect(r.traits).toEqual(g.traits);
    expect(r.seen).toEqual(["bounce", "power:lift"]);
  });

  it("still loads a version 1 save, with plain bodies", () => {
    const g = at(27, STREET);
    corpse(g, 30, STREET);
    const v1 = { ...serialize(g), v: 1 } as Record<string, unknown>;
    delete v1.traits;
    delete v1.seen;
    const r = restore(v1)!;
    expect(r).not.toBeNull();
    expect(r.bodies.filter((b) => b.kind === "corpse")).toHaveLength(1);
    expect(r.traits).toEqual({});
  });

  it("drops unknown properties instead of rejecting the save", () => {
    const g = at(27, STREET);
    corpse(g, 30, STREET, "spring");
    const data = serialize(g);
    (data.bodies.find((b) => b.kind === "corpse") as { trait: string }).trait = "laser";
    const r = restore(JSON.parse(JSON.stringify(data)))!;
    expect(r.bodies.find((b) => b.kind === "corpse")!.trait).toBeUndefined();
  });
});

describe("onboarding, by input alone", () => {
  it("make a spring at the service station, carry it outside, bounce onto Rook's balcony", () => {
    const g = createGame();
    settle(g, 10);
    holdUntil(g, "right", (g) => centerX(g.player) >= 30.2);
    interact(g);
    expect(untilDead(g, 5).id).toBe("woundUp");
    untilAlive(g);
    settle(g, 30);
    const spring = corpses(g)[0];
    holdUntil(g, "right", (g) => centerX(g.player) >= centerX(spring) - 0.9);
    grab(g);
    expect(g.player.holding).toBe(spring.id);
    // Out of the east door with it, to just under the fire escape balcony.
    holdUntil(g, "right", (g) => centerX(g.player) >= 46.6, 900);
    settle(g, 20);
    press(g, "down");
    grab(g);
    release(g, "down");
    settle(g, 30);
    expect(spring.held).toBe(false);
    expect(centerX(spring)).toBeGreaterThan(46.5);
    expect(centerX(spring)).toBeLessThan(48.5);
    // Step back, hop on, and up.
    holdUntil(g, "left", (g) => centerX(g.player) <= 45.9, 120);
    settle(g, 10);
    press(g, "right");
    command(g, { type: "jump", pressed: true });
    for (let i = 0; i < 90 && !drainEvents(g).some((e) => e.type === "boing"); i++) {
      tick(g);
      if (centerX(g.player) >= centerX(spring) - 0.1) release(g, "right");
    }
    release(g, "right");
    command(g, { type: "jump", pressed: false });
    run(g, 120);
    expect(g.phase).toBe("alive");
    expect(bottom(g.player)).toBeCloseTo(24, 2);
    expect(g.seen).toContain("springLanded");
  });
});
