import { useEffect, useRef, useState } from "react";
import {
  command,
  createGame,
  drainEvents,
  type Direction,
  type Game as GameState,
  type GameEvent,
} from "../game/simulation";
import { prompt } from "../game/interact";
import { uniqueDeaths } from "../game/death";
import { BOARD } from "../game/data/deaths";
import type { LastDeath } from "../game/state";
import { Sound } from "../game/sound";
import { TouchControls } from "./TouchControls";
import { useTouch } from "./useTouch";
import { HowToPlay } from "./HowToPlay";
import { GameCanvas } from "./GameCanvas";
import { SceneArt } from "./SceneArt";
import { Icon } from "./Icon";
import { DeathCard, PropertyNote } from "./DeathCard";
import { TRAIT_ORDER, type TraitId } from "../game/data/traits";
import { DeathBoard } from "./DeathBoard";
import { erase, load, save, type Store } from "../game/save";
import { newPlaytest, report, track } from "../game/playtest";
import { PAPER } from "../game/twist";
import { NEIGHBOURS } from "../game/data/neighbours";
import { view } from "../rendering/drawWorld";
import { T } from "../rendering/vector";
import { centerX } from "../game/physics";
import { nextSkin, rememberSkin } from "../rendering/skins";
import { Portrait } from "./Portrait";
import { SkinPicker } from "./SkinPicker";
import { useSkinnedPage } from "./useSkin";
import "../styles/menu.css";
import "../styles/skins.css";

type Bubble = { key: number; who: string; text: string; until: number };
const BUBBLE_MS = 3800;

const pad = (n: number) => String(n).padStart(3, "0");
const moveKeys: Record<string, Direction> = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "up",
  ArrowDown: "down",
};
const CARD_MS = 4800;
const NAME_MS = 1800;
const orientation = window.matchMedia("(orientation: portrait)");

type Modal = "guide" | "pause" | "board" | "paper" | "restart" | null;

/** Local storage, or null where the browser blocks it. */
function storage(): Store | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

rememberSkin(storage());

function MainMenu({ start }: { start: () => void }) {
  return (
    <main className="main-menu" aria-labelledby="main-menu-title">
      <SceneArt kind="menu" className="menu-hero" label="A small android on the edge of its block, with a few of its old bodies nearby." />
      <div className="menu-copy">
        <p className="menu-series">Project Beloved</p>
        <h1 id="main-menu-title">Every Death is a Toll</h1>
        <button className="menu-start" type="button" onClick={start}>
          Start
        </button>
        <SkinPicker />
        <section className="menu-help" aria-labelledby="menu-help-title">
          <h2 id="menu-help-title">How to play</h2>
          <ol>
            <li>Move, jump and climb with the arrow keys, or the joystick and Jump.</li>
            <li>Press E or Use to work machines and meet the neighbours.</li>
            <li>Grab and throw old bodies with Q or Grab / Throw. Stack them to reach new places.</li>
          </ol>
        </section>
      </div>
    </main>
  );
}

export function App() {
  useTouch();
  const worn = useSkinnedPage();
  const [g, setG] = useState<GameState>(() => load(storage()) ?? createGame()),
    [dark, setDark] = useState<{ who: string; text: string }[] | null>(null),
    [modal, setModal] = useState<Modal>(null),
    [started, setStarted] = useState(false),
    [sound] = useState(() => new Sound()),
    [audio, setAudio] = useState(false),
    [card, setCard] = useState<LastDeath | null>(null),
    [named, setNamed] = useState(false),
    [found, setFound] = useState<TraitId | null>(null),
    [hint, setHint] = useState<string | null>(null),
    [carrying, setCarrying] = useState(g.player.holding !== null),
    [bubbles, setBubbles] = useState<Bubble[]>([]),
    [, setRevision] = useState(0),
    [portrait, setPortrait] = useState(orientation.matches),
    [reduced, setReduced] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const dialog = useRef<HTMLDivElement>(null),
    returnFocus = useRef<HTMLElement | null>(null),
    cardTimer = useRef(0),
    foundTimer = useRef(0),
    nameTimer = useRef(0),
    bubbleKey = useRef(0),
    bubbleLayer = useRef<HTMLDivElement>(null),
    playtest = useRef(newPlaytest()),
    lastTicks = useRef(g.ticks);
  const [copied, setCopied] = useState<"" | "done" | "failed">("");
  const paused = !started || portrait || modal !== null;
  // Development builds expose the live game for inspection in the console.
  if (import.meta.env.DEV) (window as unknown as { __beloved: GameState }).__beloved = g;

  useEffect(() => {
    const rotate = () => setPortrait(orientation.matches);
    orientation.addEventListener("change", rotate);
    rotate();
    return () => orientation.removeEventListener("change", rotate);
  }, []);

  // Save on meaningful events (see handle), every few seconds, and on leaving.
  useEffect(() => {
    if (!started) return;
    const persist = () => save(storage(), g);
    const id = window.setInterval(persist, 5000);
    const hide = () => {
      if (document.hidden) persist();
    };
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", persist);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", persist);
    };
  }, [g, started]);

  // The street's ambient pigeons, when audio is on.
  useEffect(() => {
    const id = window.setInterval(() => {
      if (!paused && document.hasFocus()) sound.coo();
    }, 9000);
    return () => window.clearInterval(id);
  }, [sound, paused]);

  const startOver = () => {
    erase(storage());
    window.clearTimeout(cardTimer.current);
    window.clearTimeout(foundTimer.current);
    setCard(null);
    setFound(null);
    setBubbles([]);
    setDark(null);
    const fresh = createGame();
    lastTicks.current = fresh.ticks;
    setG(fresh);
    setModal(null);
  };

  const open = (next: Modal) => {
    if (next && !modal)
      returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    command(g, { type: "clear" });
    setCopied("");
    setModal(next);
  };

  /** Next look, without missing a step. The name shows briefly: it is hard to tell what you got otherwise. */
  const change = () => {
    nextSkin();
    sound.boing();
    setNamed(true);
    window.clearTimeout(nameTimer.current);
    nameTimer.current = window.setTimeout(() => setNamed(false), NAME_MS);
  };

  useEffect(() => {
    if (portrait) return;
    if (modal) {
      dialog.current?.querySelector<HTMLElement>("[data-dialog-focus], button")?.focus({ preventScroll: true });
      return;
    }
    returnFocus.current?.focus({ preventScroll: true });
    returnFocus.current = null;
  }, [modal, portrait]);

  useEffect(() => {
    command(g, { type: "clear" });
    if (!started || portrait) return;
    const key = (e: KeyboardEvent) => {
      const down = e.type === "keydown";
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Escape") {
        if (down && !e.repeat) {
          e.preventDefault();
          open(modal === "guide" ? "pause" : modal ? null : "pause");
        }
        return;
      }
      if (e.code === "Tab") {
        if (down && !e.repeat && (modal === null || modal === "board")) {
          e.preventDefault();
          open(modal ? null : "board");
        }
        return;
      }
      if (modal) return;
      const dir = moveKeys[e.code];
      if (dir) {
        e.preventDefault();
        if (!e.repeat) command(g, { type: "move", dir, pressed: down, source: e.code });
      } else if (e.code === "KeyQ") {
        e.preventDefault();
        if (down && !e.repeat) command(g, { type: "grab" });
      } else if (e.code === "KeyE") {
        e.preventDefault();
        if (down && !e.repeat) command(g, { type: "interact" });
      } else if (e.code === "KeyV") {
        e.preventDefault();
        if (down && !e.repeat) change();
      }
    };
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", key);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", key);
    };
  }, [g, modal, portrait, started]);

  useEffect(() => {
    const q = matchMedia("(prefers-reduced-motion: reduce)"),
      pref = () => setReduced(q.matches),
      active = () => {
        if (portrait || document.hidden || !document.hasFocus()) sound.silence();
        else sound.wake();
      };
    q.addEventListener("change", pref);
    window.addEventListener("blur", active);
    window.addEventListener("focus", active);
    document.addEventListener("visibilitychange", active);
    active();
    return () => {
      q.removeEventListener("change", pref);
      window.removeEventListener("blur", active);
      window.removeEventListener("focus", active);
      document.removeEventListener("visibilitychange", active);
    };
  }, [sound, portrait]);

  useEffect(
    () => () => {
      window.clearTimeout(cardTimer.current);
      window.clearTimeout(foundTimer.current);
      window.clearTimeout(nameTimer.current);
    },
    [],
  );

  const handle = (e: GameEvent) => {
    switch (e.type) {
      case "death":
        save(storage(), g);
        if (e.cause === "laughing") sound.laugh();
        else sound.death(e.isNew);
        if (e.traitNew) window.setTimeout(() => sound.discover(), 900);
        setCard(e);
        window.clearTimeout(cardTimer.current);
        cardTimer.current = window.setTimeout(() => setCard(null), CARD_MS);
        setRevision((n) => n + 1);
        return;
      case "respawn":
        sound.ding();
        setDark(null);
        save(storage(), g);
        return;
      case "twist":
        save(storage(), g);
        if (e.step === 2) setDark([]);
        if (e.step === 3) open("paper");
        setRevision((n) => n + 1);
        return;
      case "bonk":
        sound.bonk();
        return;
      case "boing":
        sound.boing();
        return;
      case "stick":
        sound.clank();
        return;
      case "power":
        sound.power(e.on);
        return;
      case "trait":
        // A machine changed a body you were carrying: show the property the first time.
        if (e.first) {
          sound.discover();
          save(storage(), g);
          setFound(e.trait);
          window.clearTimeout(foundTimer.current);
          foundTimer.current = window.setTimeout(() => setFound(null), CARD_MS);
          setRevision((n) => n + 1);
        }
        return;
      case "fetched":
        sound.slam();
        save(storage(), g);
        return;
      case "jump":
        sound.jump();
        return;
      case "land":
        sound.land();
        return;
      case "grab":
        sound.grab();
        return;
      case "throw":
        sound.throw();
        return;
      case "tramBell":
        sound.bell();
        return;
      case "compactorWarn":
        sound.warn();
        return;
      case "compactorSlam":
      case "thud":
        sound.slam();
        return;
      case "interact":
        sound.bonk();
        return;
      case "openBoard":
        open("board");
        return;
      case "speech": {
        sound.speak();
        if (g.phase === "twist") {
          setDark((lines) => [...(lines ?? []), { who: e.who, text: e.text }]);
          return;
        }
        const until = performance.now() + BUBBLE_MS + e.text.length * 25;
        setBubbles((list) => [
          ...list.filter((b) => b.who !== e.who),
          { key: ++bubbleKey.current, who: e.who, text: e.text, until },
        ]);
        return;
      }
      default:
        return;
    }
  };

  const onFrame = () => {
    const events = drainEvents(g);
    for (const e of events) handle(e);
    track(playtest.current, g, events, g.ticks - lastTicks.current);
    lastTicks.current = g.ticks;
    const next = g.phase === "alive" ? prompt(g) : null;
    if (next !== hint) setHint(next);
    if (carrying !== (g.player.holding !== null)) setCarrying(g.player.holding !== null);
    // Keep speech bubbles over whoever is talking.
    const now = performance.now();
    if (bubbles.some((b) => b.until < now)) setBubbles((list) => list.filter((b) => b.until >= now));
    for (const el of bubbleLayer.current?.children ?? []) {
      const who = (el as HTMLElement).dataset.who;
      const n = g.level.neighbours.find((n) => n.id === who);
      const p = g.player;
      const x = n ? n.x : centerX(p),
        y = n ? n.y - 2.35 : p.y - 0.95;
      (el as HTMLElement).style.setProperty("--speaker-x", (((x * T - view.camX) / view.w) * 100).toFixed(2) + "%");
      (el as HTMLElement).style.setProperty("--speaker-y", (((y * T - view.camY) / view.h) * 100).toFixed(2) + "%");
    }
  };

  if (portrait) {
    return (
      <main className="rotate-screen">
        <Portrait skin={worn} size={76} />
        <h1>Rotate to play</h1>
        <p>Turn your device to landscape.</p>
      </main>
    );
  }
  if (!started) {
    return (
      <MainMenu
        start={() => {
          sound.start();
          setAudio(sound.enabled);
          setStarted(true);
          // Phones lose half the block to browser bars. Those that can, hide them.
          if (matchMedia("(pointer: coarse)").matches) void document.documentElement.requestFullscreen?.({ navigationUI: "hide" }).catch(() => {});
        }}
      />
    );
  }

  const unique = uniqueDeaths(g);
  const properties = Object.keys(g.traits).length;
  return (
    <main className={reduced ? "reduce-motion" : ""}>
      <header className="topbar" inert={paused}>
        <div className="identity">
          <Portrait skin={worn} size={38} />
          <div>
            <h1 className="wordmark" aria-label="Project Beloved">Beloved</h1>
            <p className="status" aria-live="polite">
              <span>Attempts <b>{pad(g.attempts)}</b></span>
              {properties > 0 && <span className="properties">Bodies <b>{properties}/{TRAIT_ORDER.length}</b></span>}
              <span className="human">Human <b>{g.board.laughing ? "provisionally" : "not yet"}</b></span>
            </p>
          </div>
        </div>
        {g.twist === 1 && <p className="warning" role="status">Replicator feedstock low</p>}
        <div className="top-actions">
          <button
            className="board-btn"
            title="Death Board (Tab)"
            aria-label={`Death Board, ${unique} of ${BOARD.length} discoveries`}
            onClick={() => open("board")}
          >
            <span>Discoveries <b>{String(unique).padStart(2, "0")} / {BOARD.length}</b></span>
            <span className="board-key">Death Board <kbd>Tab</kbd></span>
            <span className="meter"><i style={{ width: (100 * unique / BOARD.length) + "%" }} /></span>
          </button>
          <button
            className="square"
            title={audio ? "Mute audio" : "Enable audio"}
            aria-label={audio ? "Mute audio" : "Enable audio"}
            aria-pressed={audio}
            onClick={() => {
              sound.toggle();
              setAudio(sound.enabled);
            }}
          >
            <Icon name={audio ? "sound" : "mute"} />
          </button>
          <button className="square" title={`Change skin (V). Wearing ${worn.name}`} aria-label={`Change skin. Wearing ${worn.name}`} onClick={change}>
            <Icon name="skin" />
          </button>
          <button className="square" title="Pause (Esc)" aria-label="Pause" onClick={() => open("pause")}>
            <Icon name="pause" />
          </button>
        </div>
      </header>
      <section className="viewport" aria-label="The block" inert={paused}>
        <GameCanvas game={g} paused={paused} reduced={reduced} onFrame={onFrame} />
        {hint && !paused && !dark ? (
          <p className="prompt">
            <kbd>E</kbd> {hint}
          </p>
        ) : null}
        {named ? <p className="skin-name" role="status" key={worn.id}>{worn.name}</p> : null}
        <div className="bubbles" ref={bubbleLayer} aria-live="polite">
          {bubbles.map((b) => (
            <p key={b.key} className={`bubble ${b.who}`} data-who={b.who}>
              <b>{b.who === "you" ? "You" : NEIGHBOURS[b.who as keyof typeof NEIGHBOURS].name}</b> {b.text}
            </p>
          ))}
        </div>
        {card ? <DeathCard death={card} /> : null}
        {found && !card ? (
          <div className="death-card discovery" role="status">
            <PropertyNote trait={found} isNew />
          </div>
        ) : null}
        {dark ? (
          <div className="dark" role="status">
            {dark.map((l, i) => (
              <p key={i}>
                <b>{l.who === "you" ? "You" : NEIGHBOURS[l.who as keyof typeof NEIGHBOURS].name}</b> {l.text}
              </p>
            ))}
          </div>
        ) : null}
        <ul className="legend" aria-label="Controls">
          <li>
            <kbd aria-label="Left arrow">←</kbd>
            <kbd aria-label="Right arrow">→</kbd> Walk
          </li>
          <li>
            <kbd aria-label="Up arrow">↑</kbd> Jump / climb
          </li>
          <li>
            <kbd aria-label="Down arrow">↓</kbd> Climb down / drop
          </li>
          <li>
            <kbd>Q</kbd> Grab / throw
          </li>
          <li>
            <kbd>E</kbd> Use
          </li>
          <li>
            <kbd>V</kbd> Skin
          </li>
          {carrying && <li className="hint">↑ + Q to throw high · ↓ + Q to set down</li>}
        </ul>
      </section>
      <TouchControls game={g} carrying={carrying} hint={hint} paused={paused} />
      {modal ? (
        <div className="scrim" ref={dialog}>
          {modal === "guide" ? (
            <HowToPlay play={() => open(null)} skip={() => open("pause")} />
          ) : modal === "board" ? (
            <DeathBoard g={g} close={() => open(null)} />
          ) : modal === "paper" ? (
            <div className="dialog paper-reveal" role="dialog" aria-modal="true" aria-labelledby="paper-title">
              <p className="eyebrow">Pinned to the Death Board by Rook</p>
              <h2 id="paper-title" className="paper">
                <span className="half">{PAPER.left}</span> <span className="half rook-half">{PAPER.right}</span>
              </h2>
              <p>
                It's from Rook's school poster, <i>Things Only Humans Do</i>. Every one of your deaths had the
                whole block dying laughing. And now, for the first time, so are you.
              </p>
              <button className="text-button" onClick={() => open(null)}>
                Laugh
              </button>
            </div>
          ) : modal === "restart" ? (
            <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="restart-title">
              <h2 id="restart-title">Start over?</h2>
              <p>
                This erases the Death Board, the attempt count and every old body. Bas will be thrilled. It can't be
                undone.
              </p>
              <div className="row">
                <button className="text-button" onClick={() => open("pause")}>
                  Keep my bodies
                </button>
                <button className="text-button danger" onClick={startOver}>
                  Erase and start over
                </button>
              </div>
            </div>
          ) : (
            <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="pause-title">
              <div className="dialog-head">
                <h2 id="pause-title">Paused</h2>
                <button className="square" aria-label="Close pause menu" onClick={() => open(null)}>
                  <Icon name="close" />
                </button>
              </div>
              <p>The block holds its breath. The pigeons do not, but they are polite about it.</p>
              <SkinPicker />
              <p className="micro">
                Human {g.board.laughing ? "provisionally" : "not yet"} · Bodies {properties}/{TRAIT_ORDER.length}
              </p>
              <p className="micro">
                Motion: {reduced ? "reduced (system setting)" : "full"} · Progress saves in this browser.
              </p>
              <div className="row">
                <button className="text-button" onClick={() => open(null)}>
                  Resume
                </button>
                <button className="text-button quiet" onClick={() => open("guide")}>
                  How to Play
                </button>
                <button className="text-button quiet" onClick={() => setModal("restart")}>
                  Start over…
                </button>
                <button
                  className="text-button quiet"
                  onClick={() => {
                    const notes = report(playtest.current, g);
                    navigator.clipboard
                      ?.writeText(notes)
                      .then(() => setCopied("done"))
                      .catch(() => setCopied("failed")) ?? setCopied("failed");
                  }}
                >
                  {copied === "done" ? "Notes copied" : "Copy playtest notes"}
                </button>
              </div>
              {copied === "failed" ? (
                <textarea
                  className="playtest-notes"
                  aria-label="Playtest notes"
                  readOnly
                  rows={6}
                  value={report(playtest.current, g)}
                  onFocus={(e) => e.currentTarget.select()}
                />
              ) : null}
            </div>
          )}
        </div>
      ) : null}
    </main>
  );
}
