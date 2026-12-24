import { useLayoutEffect, useSyncExternalStore } from "react";
import { onSkin, skin } from "../rendering/skins";

/** The skin being worn, for anything in the page that has to change with it. */
export const useSkin = () => useSyncExternalStore(onSkin, skin);

/** Dresses the page itself: styles/skins.css does the rest from this attribute. */
export function useSkinnedPage() {
  const worn = useSkin();
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.skin = worn.id;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", getComputedStyle(root).getPropertyValue("--page").trim());
  }, [worn]);
  return worn;
}
