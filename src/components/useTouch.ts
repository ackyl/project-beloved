import { useEffect } from "react";

/**
 * Marks the page as touch-driven, which lays out the controls for thumbs. Some
 * phones claim to have a mouse, so the first real touch counts as well.
 */
export function useTouch() {
  useEffect(() => {
    const root = document.documentElement,
      coarse = matchMedia("(pointer: coarse)"),
      narrow = matchMedia("(max-width: 719px)");
    let touched = false;
    const apply = () => root.toggleAttribute("data-touch", touched || coarse.matches || narrow.matches);
    const first = (e: PointerEvent) => {
      if (e.pointerType !== "touch" || touched) return;
      touched = true;
      apply();
    };
    apply();
    window.addEventListener("pointerdown", first, true);
    coarse.addEventListener("change", apply);
    narrow.addEventListener("change", apply);
    return () => {
      window.removeEventListener("pointerdown", first, true);
      coarse.removeEventListener("change", apply);
      narrow.removeEventListener("change", apply);
    };
  }, []);
}
