"use client";

import { useEffect, useRef, useState } from "react";
import { playCinematic } from "./timeline";
import { rafLockup } from "./raf-chibi";
import "./cinematic.css";

const AUTO_CARD_MS = 6000;
const OUTRO_FADE_MS = 2000;

export default function Cinematic({ onExit, focusExit, cueFilm, readScoreTime, fadeOut, onReplay, automatic }: {
  onExit: () => void; focusExit: () => void; cueFilm: () => void; readScoreTime: () => number | null;
  fadeOut: (duration: number) => void; onReplay: () => void; automatic: boolean;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const [take, setTake] = useState(0);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    cueFilm();
    return playCinematic(stage.current!, () => setFinished(true), readScoreTime);
  }, [cueFilm, readScoreTime, take]);
  useEffect(() => {
    if (finished) back.current?.focus();
  }, [finished]);
  useEffect(() => {
    if (!finished || !automatic || take !== 0) return;
    const fade = window.setTimeout(() => fadeOut(OUTRO_FADE_MS), AUTO_CARD_MS - OUTRO_FADE_MS);
    const exit = window.setTimeout(onExit, AUTO_CARD_MS);
    return () => {
      window.clearTimeout(fade);
      window.clearTimeout(exit);
    };
  }, [automatic, fadeOut, finished, onExit, take]);

  return (
    <div data-doomsday-stage ref={stage}>
      <svg width="0" height="0" className="film-defs" aria-hidden="true">
        <defs>
          <radialGradient id="tShadeHead" cx="38%" cy="30%" r="75%">
            <stop offset="0" stopColor="#fff" stopOpacity=".28" />
            <stop offset=".55" stopColor="#fff" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity=".22" />
          </radialGradient>
          <linearGradient id="tShadeBody" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity=".18" />
            <stop offset=".5" stopColor="#fff" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity=".3" />
          </linearGradient>
          <filter id="tOutline" x="-20%" y="-20%" width="140%" height="140%">
            <feMorphology in="SourceAlpha" operator="dilate" radius="1.6" result="d" />
            <feFlood floodColor="#17141f" />
            <feComposite in2="d" operator="in" result="o" />
            <feMerge><feMergeNode in="o" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>
      </svg>
      <div aria-hidden="true">
        <div className="bar t" /><div className="bar b" />
        <div data-doom-role="cam">
          <div className="film-landscape" data-doom-role="landscape" />
          <div data-doom-role="cast" />
        </div>
        <div className="film-dim" />
        <svg className="raf-set-lockup" viewBox="72 498 676 85"><image href={rafLockup} width="820" height="760" /></svg>
        <div data-doom-role="chapter" />
        <div data-doom-role="trip" />
        <div data-doom-role="flash" />
        <div data-doom-role="bubble" />
      </div>
      {finished && (
        <section className="end" aria-labelledby="doomsday-end-title">
          <div className="end-copy">
            <div className="end-title">
              <h2 id="doomsday-end-title">See you in cinemas</h2>
              <p>Avengers: Doomsday · in cinemas <time dateTime="2026-12-18">December 18, 2026</time></p>
            </div>
            <div className="end-footer">
              <div className="end-actions">
                <button ref={back} type="button" onClick={onExit}>Back to portfolio</button>
                <button type="button" onClick={() => {
                  // Return to the persistent Exit control before unmounting the focused end card.
                  focusExit();
                  onReplay();
                  setFinished(false);
                  setTake(current => current + 1);
                }}>Replay</button>
              </div>
              <p className="credit">Fan tribute by Raf Maghari. Not affiliated with Marvel Studios.</p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
