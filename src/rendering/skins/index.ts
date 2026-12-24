// Which skin is on. Changing it repaints everything from the next frame, in
// the middle of a jump if need be: the game underneath is never touched.
import { jungle } from "./jungle";
import { noir } from "./noir";
import { porcelain } from "./porcelain";
import { solarpunk } from "./solarpunk";
import type { Skin, SkinId } from "./skin";

export const SKINS: readonly Skin[] = [solarpunk, porcelain, jungle, noir];
/** Kept apart from the save, so starting over does not undress anyone. */
export const SKIN_KEY = "project-beloved/skin";

type Store = Pick<Storage, "getItem" | "setItem">;
const listeners = new Set<() => void>();
let current: Skin = solarpunk;
let store: Store | null = null;

const find = (id: string | null) => SKINS.find((s) => s.id === id);

/** Remembers choices in `to`, and puts on whatever was chosen last. */
export function rememberSkin(to: Store | null) {
  store = to;
  try {
    current = find(store?.getItem(SKIN_KEY) ?? null) ?? current;
  } catch {
    // Storage blocked: the default is fine.
  }
}
export const skin = () => current;
export function setSkin(id: SkinId) {
  const next = find(id);
  if (!next || next === current) return;
  current = next;
  try {
    store?.setItem(SKIN_KEY, id);
  } catch {
    // Still changes, just not next time.
  }
  for (const tell of [...listeners]) tell();
}
export const nextSkin = () => setSkin(SKINS[(SKINS.indexOf(current) + 1) % SKINS.length].id);
export function onSkin(tell: () => void) {
  listeners.add(tell);
  return () => void listeners.delete(tell);
}
export type { Skin, SkinId } from "./skin";
