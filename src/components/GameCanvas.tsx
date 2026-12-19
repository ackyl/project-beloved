import { useEffect, useRef, useState } from "react";
import { command, tick, type Game } from "../game/simulation";
import { STEP } from "../game/balance";
import { DETAIL, loadArt } from "../rendering/art";
import { scene } from "../rendering/drawWorld";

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
  const [status, setStatus] = useState("Growing the gardens…");
  const ref = useRef<HTMLCanvasElement>(null),
    latest = useRef({ paused, reduced, onFrame });
  latest.current = { paused, reduced, onFrame };
  useEffect(() => {
    const canvas = ref.current!,
      ctx = canvas.getContext("2d")!,
      viewport = canvas.parentElement!,
      art = loadArt(),
      draw = scene(art);
    let disposed = false;
    let id = 0,
      last = 0,
      acc = 0,
      active = document.hasFocus();
    const resize = () => {
      const { width, height } = viewport.getBoundingClientRect();
      // Keep the street, both stories and the roof in frame on desktop.
      const worldHeight = height < 500 ? 238 : 304;
      const scale = Math.max(height / worldHeight, width / 730, 0.1);
      const w = Math.ceil(width / scale) * DETAIL;
      const h = Math.ceil(height / scale) * DETAIL;
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
      ctx.setTransform(DETAIL, 0, 0, DETAIL, 0, 0);
      ctx.imageSmoothingEnabled = true;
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
      draw(ctx, game, latest.current.reduced);
      latest.current.onFrame();
      id = requestAnimationFrame(frame);
    };
    // A returning player can skip the guide. Wait for every layer before ticking.
    Promise.all(Object.values(art).map(image => image.decode())).then(() => {
      if (disposed) return;
      setStatus("");
      id = requestAnimationFrame(frame);
    }, () => {
      if (!disposed) setStatus("The neighborhood couldn’t load. Reload to try again.");
    });
    return () => {
      disposed = true;
      cancelAnimationFrame(id);
      observer.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("focus", reset);
      window.removeEventListener("blur", reset);
      document.removeEventListener("visibilitychange", reset);
    };
  }, [game]);
  return (
    <>
      <canvas ref={ref} aria-label="Side view of the block, including the walk-up, the street and the scrapyard." />
      {status && <p className="loading" role="status">{status}</p>}
    </>
  );
}
