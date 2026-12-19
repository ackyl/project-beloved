import { BOARD, deathById } from "../game/data/deaths";
import { TRAIT_ORDER, TRAITS } from "../game/data/traits";
import type { Game } from "../game/state";
import { Icon } from "./Icon";
import { stars } from "./DeathCard";
import { BodySprite } from "./BodySprite";

export function DeathBoard({ g, close }: { g: Game; close: () => void }) {
  const found = BOARD.filter((d) => g.board[d.id]).length;
  const laughing = g.board.laughing ? deathById.laughing : null;
  return (
    <div className="dialog board" role="dialog" aria-modal="true" aria-labelledby="board-title">
      <div className="dialog-head">
        <div>
          <h2 id="board-title">Death Board</h2>
          <p className="micro">
            {found} of {BOARD.length} found · {g.attempts} {g.attempts === 1 ? "attempt" : "attempts"}
            {g.carted ? ` · ${g.carted} carted away by Bas` : ""}
          </p>
        </div>
        <button className="square" aria-label="Close Death Board" onClick={close}>
          <Icon name="close" />
        </button>
      </div>
      <section className="shelf" aria-labelledby="shelf-title">
        <h3 id="shelf-title">
          Useful bodies <span className="micro">{Object.keys(g.traits).length} of {TRAIT_ORDER.length} properties found</span>
        </h3>
        <ul>
          {TRAIT_ORDER.map((id) => {
            const t = TRAITS[id],
              found = g.traits[id];
            const count = g.bodies.filter((b) => b.trait === id).length;
            return (
              <li key={id} className={found ? "found" : "locked"}>
                <BodySprite trait={id} scale={2} dim={!found} />
                {found ? (
                  <>
                    <strong>{t.name}</strong>
                    <span className="line">{t.line}</span>
                    <span className="meta">
                      First: attempt {found.first} · {count} in the block
                    </span>
                  </>
                ) : (
                  <>
                    <strong>???</strong>
                    <span className="line">Some deaths leave a body that can do something.</span>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      </section>
      <h3 className="deaths-title">Deaths</h3>
      <ol className="polaroids">
        {BOARD.map((d) => {
          const entry = g.board[d.id];
          return (
            <li key={d.id} className={entry ? "found" : "locked"}>
              <span className="num">#{d.n}</span>
              {entry ? (
                <>
                  <strong>{d.name}</strong>
                  <span className="joke">{d.joke}</span>
                  <span className="meta">
                    <b className="stars">{stars(d.stars)}</b> ×{entry.count}
                    {d.trait ? <span className="leaves"> · leaves {TRAITS[d.trait].name.toLowerCase()}</span> : null}
                  </span>
                </>
              ) : (
                <>
                  <strong>{d.secret ? "Secret" : "???"}</strong>
                  <span className="hint">Rook: “{d.hint}”</span>
                  {d.corpses ? <span className="meta">Needs old bodies</span> : null}
                </>
              )}
            </li>
          );
        })}
        {laughing ? (
          <li className="found twist">
            <span className="num">#{laughing.n}</span>
            <strong>{laughing.name}</strong>
            <span className="joke">{laughing.joke}</span>
          </li>
        ) : null}
      </ol>
    </div>
  );
}
