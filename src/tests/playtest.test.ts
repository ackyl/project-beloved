import { describe, expect, it } from "vitest";
import { buildBlock } from "../game/level/block";
import { newPlaytest, report, track } from "../game/playtest";
import { createGame, type GameEvent } from "../game/simulation";

const death = (id: string | null, isNew: boolean): GameEvent =>
  ({ type: "death", attempt: 1, cause: "fall", id, isNew, count: 1, bonus: [], corpse: null, x: 0, y: 0, trait: null, traitNew: false }) as GameEvent;

describe("playtest notes", () => {
  it("log each first moment once, with its time in the session", () => {
    const g = createGame();
    const p = newPlaytest();
    track(p, g, [death("gravity", true)], 60 * 41);
    track(p, g, [death("gravity", false), { type: "trait", id: 1, trait: "spring", first: true, source: "service" }], 60 * 30);
    track(p, g, [{ type: "boing", id: 1 }, { type: "boing", id: 1 }], 60 * 9);
    track(p, g, [{ type: "power", device: "lift", on: true }, { type: "power", device: "lift", on: false }], 60 * 60);
    const notes = report(p, g);
    expect(notes).toContain("Session: 2:20 of play");
    expect(notes).toContain("Deaths this session: 2 (1 new)");
    expect(notes).toContain("0:41 First death this session");
    expect(notes).toContain("0:41 Found #1 Gravity Research");
    expect(notes).toContain("1:11 First Spring-Loaded body this session");
    expect(notes).toContain("1:20 First spring bounce");
    expect(notes).toContain("2:20 Powered Bas's freight lift");
    expect(notes.match(/spring bounce/g)).toHaveLength(1);
    expect(notes).toContain("Not reached this session: power for the yard fan, Bas's loft");
  });

  it("notice the player standing on Bas's loft", () => {
    const g = createGame(buildBlock());
    const p = newPlaytest();
    g.player.x = 82 - g.player.w / 2;
    g.player.y = 19 - g.player.h;
    g.player.grounded = true;
    track(p, g, [], 1);
    expect(report(p, g)).toContain("Reached Bas's loft");
  });

  it("start empty", () => {
    const notes = report(newPlaytest(), createGame());
    expect(notes).toContain("Nothing yet.");
    expect(notes).toContain("Not reached this session: a Spring-Loaded body, a spring bounce");
  });
});
