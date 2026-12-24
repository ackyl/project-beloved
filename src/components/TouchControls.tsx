import { useEffect, useRef, type MouseEvent, type PointerEvent } from "react";
import { isLadder } from "../game/level/level";
import { command, type Direction, type Game } from "../game/simulation";

/** How far the stick travels, and how far it must move to count, in CSS pixels. */
const REACH = 46;
const DEAD = 11;
/** Up and down need a clearly vertical push, so walking never climbs or drops by accident. */
const STEEP = 1.15;

/** Whether pushing up would catch a ladder. Otherwise it does nothing: jumping has its own button. */
function atLadder(g: Game) {
  const p = g.player;
  if (p.climbing) return true;
  const x = p.x + p.w / 2;
  for (let y = Math.floor(p.y); y <= Math.floor(p.y + p.h - 0.01); y++)
    for (const reach of [0, -0.3, 0.3]) if (isLadder(g.level, Math.floor(x + reach), y)) return true;
  return false;
}

const buzz = () => navigator.vibrate?.(8);

/** Joystick under the left thumb, actions under the right. Every finger is tracked on its own. */
export function TouchControls({ game, carrying, hint, paused }: { game: Game; carrying: boolean; hint: string | null; paused: boolean }) {
  const zone = useRef<HTMLDivElement>(null),
    base = useRef<HTMLDivElement>(null),
    knob = useRef<HTMLDivElement>(null);
  const stick = useRef({ id: -1, x: 0, y: 0, dx: 0, dy: 0, held: new Set<Direction>() });

  const steer = (want: Direction[]) => {
    const { held } = stick.current;
    for (const dir of [...held])
      if (!want.includes(dir)) {
        held.delete(dir);
        command(game, { type: "move", dir, pressed: false, source: `stick-${dir}` });
      }
    for (const dir of want)
      if (!held.has(dir)) {
        held.add(dir);
        command(game, { type: "move", dir, pressed: true, source: `stick-${dir}` });
      }
  };

  const read = () => {
    const { id, dx, dy } = stick.current;
    if (id < 0) return steer([]);
    const want: Direction[] = [];
    const steep = Math.abs(dy) > Math.abs(dx) * STEEP;
    if (steep && dy < -DEAD * 1.6 && atLadder(game)) want.push("up");
    if (steep && dy > DEAD * 1.8) want.push("down");
    if (!want.length && Math.abs(dx) > DEAD) want.push(dx < 0 ? "left" : "right");
    steer(want);
  };

  const place = () => {
    const s = stick.current,
      far = Math.hypot(s.dx, s.dy) || 1,
      k = Math.min(1, REACH / far);
    if (knob.current) knob.current.style.transform = `translate(${s.dx * k}px, ${s.dy * k}px)`;
  };

  const grip = (e: PointerEvent<HTMLDivElement>) => {
    const s = stick.current;
    if (paused || s.id >= 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    // The stick comes to the thumb, wherever it lands.
    const area = e.currentTarget.getBoundingClientRect(),
      edge = REACH + 14;
    s.id = e.pointerId;
    s.x = Math.min(Math.max(e.clientX, area.left + edge), area.right - edge);
    s.y = Math.min(Math.max(e.clientY, area.top + edge), area.bottom - edge);
    s.dx = e.clientX - s.x;
    s.dy = e.clientY - s.y;
    if (base.current) {
      base.current.style.left = `${s.x - area.left}px`;
      base.current.style.top = `${s.y - area.top}px`;
      base.current.style.bottom = "auto";
      base.current.dataset.held = "true";
    }
    place();
    read();
  };

  const drag = (e: PointerEvent<HTMLDivElement>) => {
    const s = stick.current;
    if (e.pointerId !== s.id) return;
    s.dx = e.clientX - s.x;
    s.dy = e.clientY - s.y;
    // Push past the rim and the base follows, so turning back is always instant.
    const over = Math.hypot(s.dx, s.dy) - REACH * 1.35;
    if (over > 0) {
      const a = Math.atan2(s.dy, s.dx);
      s.x += Math.cos(a) * over;
      s.y += Math.sin(a) * over;
      s.dx = e.clientX - s.x;
      s.dy = e.clientY - s.y;
      const area = e.currentTarget.getBoundingClientRect();
      if (base.current) {
        base.current.style.left = `${s.x - area.left}px`;
        base.current.style.top = `${s.y - area.top}px`;
      }
    }
    place();
    read();
  };

  const letGo = () => {
    Object.assign(stick.current, { id: -1, dx: 0, dy: 0 });
    if (base.current) {
      base.current.removeAttribute("style");
      delete base.current.dataset.held;
    }
    place();
    steer([]);
  };

  useEffect(() => {
    // A ladder can come within reach while the thumb stays still.
    let frame = 0;
    const poll = () => {
      if (stick.current.id >= 0) read();
      frame = requestAnimationFrame(poll);
    };
    frame = requestAnimationFrame(poll);
    const clear = () => {
      letGo();
      command(game, { type: "jump", pressed: false });
    };
    window.addEventListener("blur", clear);
    document.addEventListener("visibilitychange", clear);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("blur", clear);
      document.removeEventListener("visibilitychange", clear);
      clear();
    };
  }, [game, paused]);

  const grab = () => {
    // Stick up throws high and stick down sets the thing down.
    const { id, dx, dy } = stick.current;
    const aim: Direction | null = id < 0 || !carrying || Math.abs(dy) < DEAD * 1.6 || Math.abs(dy) < Math.abs(dx) * 0.7 ? null : dy < 0 ? "up" : "down";
    if (aim) {
      command(game, { type: "move", dir: aim, pressed: true, source: "throw" });
      window.setTimeout(() => command(game, { type: "move", dir: aim, pressed: false, source: "throw" }), 60);
    }
    command(game, { type: "grab" });
  };

  /** Acts the moment a finger lands, however many others are already down. */
  const press = (down: () => void, up?: () => void) => ({
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      if (paused) return;
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      e.currentTarget.dataset.held = "true";
      buzz();
      down();
    },
    onLostPointerCapture: (e: PointerEvent<HTMLButtonElement>) => {
      delete e.currentTarget.dataset.held;
      up?.();
    },
    // Keyboards and switch access still click.
    onClick: (e: MouseEvent) => {
      if (e.detail !== 0) return;
      down();
      if (up) window.setTimeout(up, 120);
    },
  });

  return (
    <div className="touch-controls" role="group" aria-label="Touch controls" inert={paused} onContextMenu={(e) => e.preventDefault()}>
      <div
        className="stick-zone"
        ref={zone}
        aria-label="Movement joystick"
        onPointerDown={grip}
        onPointerMove={drag}
        onPointerUp={(e) => e.pointerId === stick.current.id && letGo()}
        onPointerCancel={(e) => e.pointerId === stick.current.id && letGo()}
      >
        <div className="stick" ref={base}>
          <div className="stick-knob" ref={knob} />
        </div>
      </div>
      <div className="touch-actions">
        <button className="touch-use" type="button" data-ready={hint !== null} aria-label={hint ?? "Use"} {...press(() => command(game, { type: "interact" }))}>
          Use
        </button>
        <button className="touch-grab" type="button" {...press(grab)}>
          {carrying ? "Throw" : "Grab"}
        </button>
        <button className="touch-jump" type="button" {...press(() => command(game, { type: "jump", pressed: true }), () => command(game, { type: "jump", pressed: false }))}>
          Jump
        </button>
      </div>
    </div>
  );
}
