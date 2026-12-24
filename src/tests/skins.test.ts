import { afterEach, expect, it, vi } from "vitest";
import { createGame } from "../game/simulation";
import { nextSkin, onSkin, rememberSkin, setSkin, skin, SKIN_KEY, SKINS } from "../rendering/skins";

const shelf = (start: Record<string, string> = {}) => {
  const kept = new Map(Object.entries(start));
  return { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), kept };
};
afterEach(() => {
  rememberSkin(null);
  setSkin("solarpunk");
});

it("offers four skins, each with its own name and hero", () => {
  expect(SKINS.map((s) => s.id)).toEqual(["solarpunk", "porcelain", "jungle", "noir"]);
  expect(new Set(SKINS.map((s) => s.name)).size).toBe(4);
  expect(new Set(SKINS.map((s) => s.player)).size).toBe(4);
});

it("cycles through all of them and back, telling whoever listens", () => {
  const heard = vi.fn(),
    stop = onSkin(heard),
    seen = SKINS.map(() => {
      nextSkin();
      return skin().id;
    });
  expect(seen).toEqual(["porcelain", "jungle", "noir", "solarpunk"]);
  expect(heard).toHaveBeenCalledTimes(4);
  setSkin("solarpunk");
  expect(heard).toHaveBeenCalledTimes(4);
  stop();
  nextSkin();
  expect(heard).toHaveBeenCalledTimes(4);
});

it("remembers the choice, and ignores one it does not know", () => {
  const store = shelf();
  rememberSkin(store);
  setSkin("noir");
  expect(store.kept.get(SKIN_KEY)).toBe("noir");
  setSkin("solarpunk");
  rememberSkin(shelf({ [SKIN_KEY]: "jungle" }));
  expect(skin().id).toBe("jungle");
  rememberSkin(shelf({ [SKIN_KEY]: "tartan" }));
  expect(skin().id).toBe("jungle");
});

it("still changes where storage is blocked", () => {
  const no = () => {
    throw new Error("blocked");
  };
  rememberSkin({ getItem: no, setItem: no });
  setSkin("porcelain");
  expect(skin().id).toBe("porcelain");
});

it("leaves the game itself alone", () => {
  const g = createGame(),
    before = JSON.stringify(g);
  nextSkin();
  expect(JSON.stringify(g)).toBe(before);
});
