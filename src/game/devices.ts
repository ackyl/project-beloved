import { LIFT_SPEED, STEP } from "./balance";
import type { Device } from "./level/level";
import { overlaps, type Box } from "./physics";
import { carryRiders } from "./props";
import { emit, firstTime, fx, type Game } from "./state";
import { powers } from "./traits";

// Machines that run on energy sockets. The rule is universal: any body that
// powers things (see data/traits.ts), resting on a socket pad, runs whatever
// that pad is wired to. Take the body away and the machine stops.

export const socketPowered = (g: Game, d: Device) => g.bodies.some((b) => powers(b) && overlaps(b, d.socket));

export const devicePowered = (g: Game, id: string) => !!g.devices[id]?.powered;

/** Lift platforms, as surfaces to stand on. */
export function liftTops(g: Game): Box[] {
  const list: Box[] = [];
  for (const d of g.level.devices)
    if (d.kind === "lift") list.push({ x: d.x, y: g.devices[d.id].y, w: d.w, h: 0.2 });
  return list;
}

/** True when a running fan's updraft reaches this box. */
export function inUpdraft(g: Game, box: Box) {
  for (const d of g.level.devices) if (d.kind === "fan" && g.devices[d.id].powered && overlaps(d.air, box)) return true;
  return false;
}

const POWER_LINES: Record<string, { who: "bas" | "rook" | "you"; text: string }> = {
  lift: { who: "bas", text: "Oi, my lift's running. Off a dead you. ...Cleanest power I've had in years." },
  fan: { who: "bas", text: "Who switched the big fan on? Mind your hat. Mind your everything." },
};

export function updateDevices(g: Game) {
  for (const d of g.level.devices) {
    const state = g.devices[d.id];
    const on = socketPowered(g, d);
    if (on !== state.powered) {
      state.powered = on;
      state.ticks = 0;
      fx(g, "spark", d.socket.x + d.socket.w / 2, d.socket.y);
      emit(g, { type: "power", device: d.id, on });
      const line = POWER_LINES[d.id];
      if (on && line && firstTime(g, `power:${d.id}`)) emit(g, { type: "speech", who: line.who, text: line.text });
    }
    state.ticks++;
    if (d.kind === "lift") {
      const target = state.powered ? d.top : d.bottom;
      if (state.y === target) continue;
      const step = LIFT_SPEED * STEP;
      const prev = state.y;
      state.y = Math.abs(target - prev) <= step ? target : prev + Math.sign(target - prev) * step;
      carryRiders(g, { x: d.x, w: d.w }, prev, state.y - prev);
    }
  }
}
