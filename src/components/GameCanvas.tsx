import { useEffect, useRef } from "react";
import { command, tick, type Game } from "../game/simulation";
import { STEP } from "../game/balance";
import { scene } from "../rendering/drawWorld";

/** Widest the canvas gets, in device pixels. Keeps very large screens smooth. */
const MAX_PIXELS = 2880;

/** Fixed-step loop: requestAnimationFrame is the clock, the simulation runs at 60 Hz. */
export function GameCanvas({
  game,
  paused,
  reduced,
  onFrame,
}: {
  game: Game;
  paused: boolean;
  reduced: boolean;
  onFrame: () => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    latest = useRef({ paused, reduced, onFrame });
  latest.current = { paused, reduced, onFrame };
  useEffect(() => {
    const canvas = ref.current!,
      ctx = canvas.getContext("2d")!,
      viewport = canvas.parentElement!,
      draw = scene();
    let id = 0,
      last = 0,
      acc = 0,
      active = document.hasFocus(),
      scale = 1;
    const resize = () => {
      const { width, height } = viewport.getBoundingClientRect();
      // Both storeys on desktop. Closer on phones, where the android would be tiny.
      const worldHeight = height < 500 ? 196 : 280;
      const zoom = Math.max(height / worldHeight, width / 730, 0.1);
      // Vector art is drawn at the screen's own resolution, within reason.
      const density = Math.min(window.devicePixelRatio || 1, 2, MAX_PIXELS / Math.max(1, width));
      const w = Math.max(1, Math.round(width * density));
      const h = Math.max(1, Math.round(height * density));
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
      scale = zoom * density;
    };
    const observer = new ResizeObserver(resize);
    observer.observe(viewport);
    window.addEventListener("resize", resize);
    resize();
    const reset = () => {
      last = 0;
      acc = 0;
      active = document.hasFocus();
      command(game, { type: "clear" });
    };
    document.addEventListener("visibilitychange", reset);
    window.addEventListener("blur", reset);
    window.addEventListener("focus", reset);
    const frame = (now: number) => {
      if (active && !document.hidden && !latest.current.paused) {
        acc += last ? Math.min((now - last) / 1000, 0.09) : 0;
        while (acc >= STEP) {
          tick(game);
          acc -= STEP;
        }
      } else acc = 0;
      last = now;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      draw(ctx, game, latest.current.reduced, scale);
      latest.current.onFrame();
      id = requestAnimationFrame(frame);
    };
    id = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(id);
      observer.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("focus", reset);
      window.removeEventListener("blur", reset);
      document.removeEventListener("visibilitychange", reset);
    };
  }, [game]);
  return (
    <canvas ref={ref} aria-label="Side view of the block, including the walk-up, the street and the scrapyard." />
  );
}
