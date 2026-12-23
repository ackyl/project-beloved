import { useEffect, useRef } from "react";
import { createGame, type Body } from "../game/simulation";
import { PLAYER_H, PLAYER_W } from "../game/balance";
import { scene } from "../rendering/drawWorld";
import { REST, sitting } from "../rendering/rig";
import { drawRobot } from "../rendering/robot";
import { box, dot, line, T } from "../rendering/vector";

type Shot = {
  /** World units shown from top to bottom. */
  height: number;
  /** World point to hold at a fraction of the frame. */
  at: { x: number; y: number };
  frame: { x: number; y: number };
};
const FLOOR = 30 * T;
/** Between the golden tree and the tram sign. */
const STAND = 92;
const shots: Record<"menu" | "question", Shot> = {
  menu: { height: 128, at: { x: STAND, y: FLOOR }, frame: { x: 0.31, y: 0.82 } },
  question: { height: 84, at: { x: STAND, y: FLOOR }, frame: { x: 0.5, y: 0.88 } },
};

const body = (id: number, x: number, extra: Partial<Body>): Body => ({
  id, kind: "corpse", x, y: 30 - 1.15, w: 0.7, h: 1.15, vx: 0, vy: 0, grounded: true, held: false, bonked: true, pose: "upright", tint: "none", attempt: 2, ...extra,
});

/** A corner of the block, posed. Nothing here is simulated or saved. */
function staged(kind: "menu" | "question") {
  const g = createGame();
  g.player.x = STAND / T - PLAYER_W / 2;
  g.player.y = 30 - PLAYER_H;
  g.bodies = [
    ...g.bodies.filter((b) => b.kind !== "corpse"),
    body(900, 3.3, { attempt: 4, pose: "flat", w: 1.2, h: 0.6, y: 29.4 }),
    body(901, 8.3, { attempt: 2, trait: "spring", w: 0.8, h: 0.9, y: 29.1 }),
    body(902, 4.6, { attempt: 6, trait: "balloon", w: 1.1, h: 1.1, y: 25.4, grounded: false }),
  ];
  // Hide the player: this one is drawn by hand, reading.
  if (kind === "question") g.phase = "dead";
  return g;
}

/** The world as illustration, drawn live with the game's own art. */
export function SceneArt({ kind, className, label }: { kind: "menu" | "question"; className: string; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!,
      c = canvas.getContext("2d")!,
      draw = scene(),
      g = staged(kind),
      shot = shots[kind],
      cast = g.bodies,
      motion = matchMedia("(prefers-reduced-motion: reduce)");
    let id = 0,
      last = 0,
      clock = 0;
    const frame = (now: number) => {
      const reduced = motion.matches;
      clock += last ? Math.min(now - last, 100) / (1000 / 60) : 0;
      last = now;
      g.ticks = Math.floor(clock);
      // It fidgets, and now and then an arm drops off and comes back.
      g.player.idleTicks = 180 + (g.ticks % 1260);
      if (kind === "menu" && !reduced && g.ticks % 900 === 520 && g.player.bonks.at(-1)?.tick !== g.ticks)
        g.player.bonks = [{ tick: g.ticks, kind: "prop", speed: 1, launched: false }];
      const { width, height } = canvas.getBoundingClientRect(),
        density = Math.min(window.devicePixelRatio || 1, 2),
        w = Math.max(1, Math.round(width * density)),
        h = Math.max(1, Math.round(height * density));
      // On short screens the menu text reaches the street, right where the springy one stands.
      if (kind === "menu") g.bodies = height < 480 ? cast.filter((b) => b.trait !== "spring") : cast;
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
      const scale = h / shot.height,
        camera = { x: Math.max(0, shot.at.x - (w / scale) * shot.frame.x), y: shot.at.y - shot.height * shot.frame.y };
      c.setTransform(scale, 0, 0, scale, 0, 0);
      draw(c, g, reduced, scale, camera);
      if (kind === "question") reading(c, shot.at.x - camera.x, shot.at.y - camera.y, reduced ? 0 : g.ticks);
      id = requestAnimationFrame(frame);
    };
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, [kind]);
  return <canvas ref={ref} className={className} role="img" aria-label={label} />;
}

/** The android and its scrap of paper. */
function reading(c: CanvasRenderingContext2D, x: number, y: number, t: number) {
  c.save();
  c.translate(x, y);
  c.scale(2, 2);
  dot(c, 1, 0.2, 13, "rgba(26,16,64,.4)", 1.6);
  const tilt = Math.sin(t / 60) * 0.06;
  const s = drawRobot(
    c,
    { ...REST, ...sitting(0), lean: 0.02, head: 0.16 + tilt, nearArm: 0.75, nearElbow: 0.75, farArm: 1, farElbow: 0.6 },
    { t, sprout: 0.2 + tilt * 2, face: t % 260 > 252 ? "blink" : "open" },
  );
  c.translate((s.arms.near.hand.x + s.arms.far.hand.x) / 2 + 2, s.arms.near.hand.y - 2.6);
  c.rotate(-0.16 + tilt);
  box(c, -4, -3.6, 8, 6.6, 0.7, "#2a1650");
  box(c, -3.4, -3, 6.8, 5.4, 0.4, "#fff4dc");
  for (const dy of [-1.4, 0.1, 1.5]) line(c, "#8a6cc0", 0.6, [-2.2, dy, dy > 1 ? 0.4 : 2.2, dy]);
  c.restore();
}
