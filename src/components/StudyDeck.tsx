"use client";

import { useEffect, useState } from "react";
import type { DeckCard, Rating, SrsState } from "@/types";
import { RATINGS } from "@/lib/srs";
import { shuffle } from "@/lib/utils";
import { useProgress } from "@/state/progress-context";
import { RunBar } from "./RunBar";

type Srs = Record<string, SrsState>;

/* due cards first (oldest first), then new ones, then optionally the rest */
function buildQueue(deck: DeckCard[], srs: Srs, includeFuture: boolean, now: number): string[] {
  const due = deck
    .filter(c => srs[c.key] && srs[c.key].due <= now)
    .sort((a, b) => srs[a.key].due - srs[b.key].due);
  const fresh = shuffle(deck.filter(c => !srs[c.key]));
  const future = includeFuture ? shuffle(deck.filter(c => srs[c.key] && srs[c.key].due > now)) : [];
  return [...due, ...fresh, ...future].map(c => c.key);
}

function Deck({ onHome }: { onHome: () => void }) {
  const {
    deck,
    progress: { srs },
    rateCard,
    now,
  } = useProgress();
  const [queue, setQueue] = useState(() => buildQueue(deck, srs, false, Date.now()));
  const [flip, setFlip] = useState(false);
  const [done, setDone] = useState(0);
  const card = deck.find(c => c.key === queue[0]);

  const rate = (r: Rating) => {
    rateCard(queue[0], r);
    setFlip(false);
    setDone(d => d + 1);
    setQueue(q => (r === "again" ? [...q.slice(1), q[0]] : q.slice(1)));
  };

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        setFlip(f => !f);
        return;
      }
      if (!flip || !card) return;
      const n = parseInt(e.key, 10);
      if (n >= 1 && n <= RATINGS.length) rate(RATINGS[n - 1].r);
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  });

  if (!card) {
    const next = deck
      .map(c => srs[c.key]?.due)
      .filter(d => d && d > now)
      .sort((a, b) => a - b)[0];
    return (
      <div className="ep-cards">
        <RunBar onBack={onHome}>spaced repetition</RunBar>
        <div className="ep-card ep-deck-empty">
          <div className="ep-eyebrow">Nothing due</div>
          <p className="ep-flash-front">
            {done > 0 ? `${done} card${done === 1 ? "" : "s"} reviewed.` : "Your queue is empty."}
          </p>
          <p className="ep-sub">
            {next
              ? `Next card is due ${new Date(next).toLocaleDateString("en-GB", { day: "2-digit", month: "short" })}. `
              : ""}
            Spacing the reviews is what makes them stick, so coming back tomorrow beats pushing on
            today.
          </p>
          <div className="ep-actions">
            <button
              className="ep-ghost ep-mono"
              onClick={() => {
                setQueue(buildQueue(deck, srs, true, Date.now()));
                setDone(0);
              }}
            >
              Study ahead anyway
            </button>
            <button className="ep-btn" onClick={onHome}>
              Back to console
            </button>
          </div>
        </div>
      </div>
    );
  }

  const box = srs[card.key]?.box;
  return (
    <div className="ep-cards">
      <RunBar onBack={onHome} right={<span className="ep-mono ep-clock">spaced repetition</span>}>
        {queue.length} in queue<span className="ep-sep">·</span>
        {done} done
        <span className="ep-sep">·</span>
        {box === undefined ? "new card" : `box ${box + 1} of 5`}
      </RunBar>
      <button
        className={`ep-card ep-flash ${flip ? "ep-flash-back" : ""}`}
        onClick={() => setFlip(!flip)}
      >
        <div className="ep-eyebrow">{card.cat}</div>
        {!flip ? (
          <>
            <p className={card.gen ? "ep-flash-q" : "ep-flash-front"}>{card.front}</p>
            <span className="ep-hint ep-mono">tap to reveal</span>
          </>
        ) : (
          <p className="ep-flash-body">{card.back}</p>
        )}
      </button>
      {flip ? (
        <div className="ep-rate">
          {RATINGS.map((x, i) => (
            <button key={x.r} className={`ep-ratebtn ep-rate-${x.r}`} onClick={() => rate(x.r)}>
              <strong>{x.label}</strong>
              <span className="ep-mono">
                {i + 1} · {x.hint}
              </span>
            </button>
          ))}
        </div>
      ) : (
        <div className="ep-actions ep-actions-center">
          <button className="ep-btn" onClick={() => setFlip(true)}>
            Reveal answer
          </button>
        </div>
      )}
    </div>
  );
}

/* Study deck: spaced repetition over concept cards plus cards generated
   automatically from the questions the learner got wrong. */
export function StudyDeck({ onHome }: { onHome: () => void }) {
  const { loaded } = useProgress();
  /* the queue is built once, from saved progress, so it must wait until
     that has been read from the browser */
  if (!loaded)
    return (
      <div className="ep-cards">
        <RunBar onBack={onHome}>spaced repetition</RunBar>
      </div>
    );
  return <Deck onHome={onHome} />;
}
