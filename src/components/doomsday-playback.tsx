"use client";

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import { useTheme } from "next-themes";
import { INTRO_DELAY_MS, INTRO_ORIGIN, INTRO_READY, INTRO_SEEN } from "./doomsday/intro";
import { useDoomsdaySound } from "./doomsday/useDoomsdaySound";

const PlaybackContext = createContext<(trigger: HTMLElement) => void>(() => {});
type Session = { trigger: HTMLElement | null };
type FilmProps = { onExit: () => void; focusExit: () => void; cueFilm: () => void; readScoreTime: () => number | null; fadeOut: (duration: number) => void; onReplay: () => void; automatic: boolean };

export function useDoomsdayPlayback() {
  return useContext(PlaybackContext);
}

function rememberIntro() {
  try { localStorage.setItem(INTRO_SEEN, "1"); } catch { /* unavailable storage */ }
}

export function DoomsdayPlayback({ children }: { children: ReactNode }) {
  const { setTheme } = useTheme();
  const [session, setSession] = useState<Session | null>(null);
  const [taking, setTaking] = useState(false);
  const [still, setStill] = useState(false);
  const skipButton = useRef<HTMLButtonElement>(null);
  const { media, on, start, cueFilm, align, toggle, stop, readScoreTime, fadeOut } = useDoomsdaySound();
  const settle = useCallback(() => {
    const root = document.documentElement;
    delete root.dataset.doomIntro;
    delete root.dataset.doomOpening;
    rememberIntro();
    setTheme("doom");
  }, [setTheme]);
  const close = useCallback(() => { stop(); setSession(null); }, [stop]);
  const skip = useCallback(() => {
    stop();
    settle();
    setTaking(false);
    requestAnimationFrame(() => document.querySelector<HTMLElement>(".doom-entry")?.focus({ preventScroll: true }));
  }, [settle, stop]);
  useEffect(() => {
    const root = document.documentElement;
    if (root.dataset.doomIntro === "skip") { skip(); return; }
    if (root.dataset.doomIntro !== "pending") return;
    const controller = new AbortController();
    const cancel = () => {
      root.dataset.doomIntro = "cancelled";
      rememberIntro();
    };
    const interrupt = (event: Event) => {
      const phase = root.dataset.doomIntro;
      if (event instanceof KeyboardEvent && event.key === "Escape" && (phase === "pending" || phase === "taking")) {
        event.preventDefault();
        skip();
      } else if (phase === "pending" && !(event.target as Element | null)?.closest?.("[data-doom-intro-control]")) cancel();
    };
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const reduce = () => {
      if (motion.matches && (root.dataset.doomIntro === "pending" || root.dataset.doomIntro === "taking")) skip();
    };
    const options = { signal: controller.signal, capture: true, passive: true };
    for (const event of ["pointerdown", "wheel", "scroll"]) document.addEventListener(event, interrupt, options);
    document.addEventListener("keydown", interrupt, { ...options, passive: false });
    motion.addEventListener("change", reduce, { signal: controller.signal });
    window.dispatchEvent(new Event(INTRO_READY));
    reduce();
    const origin = performance.getEntriesByName(INTRO_ORIGIN, "mark")[0]?.startTime ?? performance.now();
    const timer = window.setTimeout(() => {
      if (root.dataset.doomIntro !== "pending") return;
      if (document.hidden || window.scrollY > 0) { cancel(); return; }
      root.dataset.doomIntro = "taking";
      rememberIntro();
      performance.mark("doom-takeover-start");
      setTaking(true);
      start(true);
      void import("./doomsday/Cinematic").catch(() => {});
    }, Math.max(0, origin + INTRO_DELAY_MS - performance.now()));
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [skip, start]);
  useLayoutEffect(() => { if (taking) skipButton.current?.focus({ preventScroll: true }); }, [taking]);
  const finish = useCallback(() => {
    if (document.documentElement.dataset.doomIntro !== "taking") return;
    setTaking(false);
    setSession({ trigger: null });
  }, []);
  const play = useCallback((button: HTMLElement) => {
    settle();
    setTaking(false);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStill(true);
      return;
    }
    setStill(false);
    start(false);
    setSession({ trigger: button });
  }, [settle, start]);
  const replay = useCallback(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      close();
      setStill(true);
    } else start(false);
  }, [close, start]);

  return (
    <PlaybackContext.Provider value={play}>
      <div className="doom-page" inert={taking}>{children}</div>
      <audio ref={media} preload="none" onLoadedMetadata={align} data-doom-audio hidden />
      {taking && <div className="doom-takeover" aria-hidden="true" onAnimationEnd={event => {
        if (event.target === event.currentTarget && event.animationName === "doom-takeover-presence") finish();
      }}>
        <div className="doom-takeover-landscape" />
        <svg className="doom-takeover-fissures" viewBox="0 0 1000 690" preserveAspectRatio="none" fill="none">
          <path d="M-20 310 112 330l75 71 72-20 138 70 71-40 83 21 122-73 84 21 103-116L1020 206M187 401l-39 80-72 30-62 92m383-152-39 73 52 44-76 138m339-347 8-69 71-59 17-101m-12 250 49 56 73 5 74 72 62 7" />
        </svg>
        <div className="doom-takeover-mask" />
      </div>}
      <button ref={skipButton} type="button" className="doom-intro-skip" data-doom-intro-control onClick={skip}>Skip Doomsday</button>
      {taking && <SoundToggle on={on} toggle={toggle} />}
      <div className="sr-only doom-still-status" role="status">{still ? "Reduced motion is on. Showing the Doomsday still." : ""}</div>
      {session && <PlaybackDialog session={session} settle={settle} onClose={close} audioOn={on} toggleAudio={toggle} cueFilm={cueFilm} readScoreTime={readScoreTime} fadeOut={fadeOut} onReplay={replay} />}
    </PlaybackContext.Provider>
  );
}

function SoundToggle({ on, toggle }: { on: boolean; toggle: () => void }) {
  return <button type="button" className="doom-sound" data-doom-intro-control onClick={toggle}>
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 8h3l4-3v10l-4-3H3z" />
      {on ? <path d="M13 7q3 3 0 6m2-8q5 5 0 10" /> : <path d="m13 8 4 4m0-4-4 4" />}
    </svg>
    {on ? "Sound off" : "Sound on"}
  </button>;
}

function PlaybackDialog({ session, settle, onClose, audioOn, toggleAudio, cueFilm, readScoreTime, fadeOut, onReplay }: {
  session: Session; settle: () => void; onClose: () => void; audioOn: boolean; toggleAudio: () => void;
  cueFilm: () => void; readScoreTime: () => number | null; fadeOut: (duration: number) => void; onReplay: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const exit = useRef<HTMLButtonElement>(null);
  const [Film, setFilm] = useState<ComponentType<FilmProps> | null>(null);
  const [failed, setFailed] = useState(false);

  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    if (!session.trigger) settle();
    exit.current?.focus();
    return () => {
      element.close();
      const trigger = session.trigger;
      if (trigger?.getClientRects().length) trigger.focus({ preventScroll: true });
      else document.querySelector<HTMLElement>(".doom-replay")?.focus({ preventScroll: true });
    };
  }, [session, settle]);

  useEffect(() => {
    let active = true;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const checkMotion = () => {
      // The held finale can finish with fades alone; stop earlier shots with character motion.
      if (motion.matches && !dialog.current?.querySelector(".doom-dim")) onClose();
    };
    motion.addEventListener("change", checkMotion);
    if (motion.matches) onClose();
    else import("./doomsday/Cinematic")
      .then(({ default: Cinematic }) => { if (active) setFilm(() => Cinematic); })
      .catch(() => { if (active) setFailed(true); });
    return () => {
      active = false;
      motion.removeEventListener("change", checkMotion);
    };
  }, [onClose]);

  return (
    <dialog ref={dialog} aria-label="Doomsday cinematic" className="doomsday-player" data-doom-automatic={!session.trigger ? "" : undefined} onCancel={event => { event.preventDefault(); onClose(); }}>
      <SoundToggle on={audioOn} toggle={toggleAudio} />
      <button ref={exit} type="button" className="doomsday-exit" onClick={onClose}>Exit (Esc)</button>
      {Film ? <Film onExit={onClose} focusExit={() => exit.current?.focus()} cueFilm={cueFilm} readScoreTime={readScoreTime} fadeOut={fadeOut} onReplay={onReplay} automatic={!session.trigger} /> : (
        <p role="status" className="doomsday-player-status">
          {failed ? "The cinematic couldn’t load. Doom mode is on; try Replay Doomsday when you return." : "Loading Doomsday…"}
        </p>
      )}
    </dialog>
  );
}
