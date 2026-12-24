import { useEffect, useRef, useState } from "react";
import { SceneArt } from "./SceneArt";

export function HowToPlay({ play, skip }: { play: () => void; skip: () => void }) {
  const [showControls, setShowControls] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    title.current?.focus({ preventScroll: true });
  }, [showControls]);

  return (
    <section className={showControls ? "dialog guide" : "dialog guide welcome"} role="dialog" aria-modal="true" aria-labelledby="guide-title">
      {!showControls && <SceneArt kind="question" className="cover" label="A little android sitting on the ground, puzzling over a torn piece of paper." />}
      <header className="guide-header">
        <div>
          {showControls && <p className="eyebrow">Project Beloved</p>}
          <h2 id="guide-title" ref={title} tabIndex={-1} data-dialog-focus>
            {showControls ? "How to Play" : "Project Beloved"}
          </h2>
        </div>
        <button className="guide-secondary" type="button" onClick={skip}>Skip</button>
      </header>
      {showControls ? (
        <div className="guide-content" key="controls" role="region" aria-label="Controls" tabIndex={0}>
          <p>
            Discover 25 ways to die around the block. Some deaths leave a body that can do something.
            Stack, throw and use your old bodies to reach new places, and ask Rook if you need a hint.
          </p>
          <dl className="guide-controls">
            <div><dt><span className="guide-key"><kbd>←</kbd> <kbd>→</kbd></span><span className="guide-touch">Joystick</span></dt><dd>Walk</dd></div>
            <div><dt><kbd className="guide-key">↑</kbd><span className="guide-touch">Jump</span></dt><dd>Jump<span className="guide-key">, or climb a nearby ladder</span></dd></div>
            <div><dt><kbd className="guide-key">↓</kbd><span className="guide-touch">Stick up / down</span></dt><dd><span className="guide-touch">Climb a ladder, or d</span><span className="guide-key">Climb down or d</span>rop through a platform</dd></div>
            <div>
              <dt><kbd className="guide-key">E</kbd><span className="guide-touch">Use</span></dt>
              <dd>Talk to neighbours or use objects</dd>
            </div>
            <div>
              <dt><kbd className="guide-key">Q</kbd><span className="guide-touch">Grab / Throw</span></dt>
              <dd>Pick up an object or throw what you’re carrying</dd>
            </div>
            <div className="guide-key"><dt><kbd>V</kbd></dt><dd>Change the skin, any time</dd></div>
          </dl>
          <p className="guide-tip">
            Hold <span className="guide-key">↑</span><span className="guide-touch">the stick up</span> while throwing to aim high, or <span className="guide-key">↓</span><span className="guide-touch">down</span> to set the object down.
          </p>
          <p className="guide-tip">
            Open the Death Board<span className="guide-key"> with <kbd>Tab</kbd></span> to track discoveries.
          </p>
        </div>
      ) : (
        <div className="guide-content" key="premise" role="region" aria-label="Premise" tabIndex={0}>
          <p>A little android found a scrap of paper. It said <strong>“Only humans die.”</strong></p>
          <p>It’s always wanted to be human. Luckily, the replicator can print a new body for every experiment.</p>
          <p>The old ones tend to pile up.</p>
        </div>
      )}
      <footer className="guide-footer">
        {showControls && (
          <button className="guide-secondary" type="button" onClick={() => setShowControls(false)}>Back</button>
        )}
        <button
          className="text-button guide-continue"
          type="button"
          onClick={showControls ? play : () => setShowControls(true)}
        >
          {showControls ? "Play" : "How to play →"}
        </button>
      </footer>
    </section>
  );
}
