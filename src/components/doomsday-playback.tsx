"use client";

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import { useTheme } from "next-themes";
import { DOOM_TAKEOVER_CUTOFF, INTRO_DELAY_MS, INTRO_ORIGIN, INTRO_READY, TAKEOVER_OPT_OUT } from "./doomsday/intro";
import { useDoomsdaySound } from "./doomsday/useDoomsdaySound";
import Takeover from "./doomsday/Takeover";
import ThemeSwitch, { type BaseTheme } from "./ThemeSwitch";

type Entry = "takeover" | "inventory";
const PlaybackContext = createContext<(trigger: HTMLElement, entry: Entry) => void>(() => {});
const BaseThemeContext = createContext<(theme: BaseTheme) => void>(() => {});
type Session = { trigger: HTMLElement | null };
type FilmProps = { onExit: () => void; focusExit: () => void; cueFilm: () => void; readScoreTime: () => number | null; fadeOut: (duration: number) => void; onReplay: () => void; automatic: boolean };

export function useDoomsdayPlayback() {
  return useContext(PlaybackContext);
}

export function useBaseTheme() {
  return useContext(BaseThemeContext);
}

function focusPortfolio(trigger: HTMLElement | null, inSeason: string) {
  const fallback = document.documentElement.hasAttribute("data-doom-retired") ? ".inventory-open-button" : inSeason;
  const target = trigger?.getClientRects().length ? trigger : document.querySelector<HTMLElement>(fallback);
  target?.focus({ preventScroll: true });
}

function optOutOfTakeover() {
  document.documentElement.dataset.doomOptedOut = "";
  try { localStorage.setItem(TAKEOVER_OPT_OUT, "1"); } catch { /* no persistent storage */ }
}

function TakeoverOptOut({ onExit }: { onExit: () => void }) {
  return <button type="button" className="doom-optout" data-doom-intro-control onClick={() => {
    optOutOfTakeover();
    onExit();
  }}>{"Don't show me again"}</button>;
}

export function DoomsdayPlayback({ children }: { children: ReactNode }) {
  const { setTheme } = useTheme();
  const [session, setSession] = useState<Session | null>(null);
  const [taking, setTaking] = useState<(Session & { reduced: boolean; pill: { top: number; right: number } | null }) | null>(null);
  const [still, setStill] = useState(false);
  const page = useRef<HTMLDivElement>(null);
  const skipButton = useRef<HTMLButtonElement>(null);
  const restoreFocusTo = useRef<HTMLElement | null | undefined>(undefined);
  const restoreFocus = useCallback(() => {
    if (restoreFocusTo.current === undefined || page.current?.inert) return;
    const trigger = restoreFocusTo.current;
    restoreFocusTo.current = undefined;
    focusPortfolio(trigger, ".doom-replay");
  }, []);
  const { media, on, start, cueFilm, align, toggle, stop, readScoreTime, fadeOut } = useDoomsdaySound();
  const settle = useCallback(() => {
    const root = document.documentElement;
    delete root.dataset.doomIntro;
    setTheme("doom");
  }, [setTheme]);
  const chooseBaseTheme = useCallback((theme: BaseTheme) => {
    const root = document.documentElement;
    if (root.dataset.doomIntro === "taking") {
      restoreFocusTo.current = page.current?.querySelector<HTMLElement>(`[data-base-theme="${theme}"]`) ?? null;
      setTaking(null);
    }
    root.dataset.doomIntro = "cancelled";
    stop(true);
    setStill(false);
    setTheme(theme);
  }, [setTheme, stop]);
  const close = useCallback(() => { stop(); setSession(null); }, [stop]);
  const skip = useCallback((trigger?: HTMLElement | null) => {
    stop();
    settle();
    restoreFocusTo.current = trigger ?? null;
    setTaking(null);
    requestAnimationFrame(restoreFocus);
  }, [restoreFocus, settle, stop]);
  useLayoutEffect(() => {
    if (!taking) restoreFocus();
  }, [restoreFocus, taking]);
  const retireIfDue = useCallback(() => {
    const root = document.documentElement;
    if (root.hasAttribute("data-doom-retired")) return true;
    if (Date.now() < DOOM_TAKEOVER_CUTOFF) return false;
    root.dataset.doomRetired = "";
    if (root.dataset.doomIntro === "taking") {
      stop();
      restoreFocusTo.current = null;
      setTaking(null);
    }
    delete root.dataset.doomIntro;
    return true;
  }, [stop]);
  useEffect(() => {
    let timer: number;
    const schedule = () => {
      window.clearTimeout(timer);
      if (!retireIfDue()) {
        // setTimeout stops accepting positive delays above a signed 32-bit integer.
        timer = window.setTimeout(schedule, Math.min(DOOM_TAKEOVER_CUTOFF - Date.now() + 1, 2_147_483_647));
      }
    };
    schedule();
    window.addEventListener("pageshow", schedule);
    document.addEventListener("visibilitychange", schedule);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pageshow", schedule);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [retireIfDue]);
  const beginTakeover = useCallback((trigger: HTMLElement | null) => {
    document.documentElement.dataset.doomIntro = "taking";
    performance.mark("doom-takeover-start");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pill = page.current?.querySelector(".theme-switch")?.getBoundingClientRect();
    setTaking({ trigger, reduced, pill: pill ? { top: pill.top, right: window.innerWidth - pill.right } : null });
    if (!reduced) {
      start(trigger ? "takeover" : "idle");
      void import("./doomsday/Cinematic").catch(() => {});
    }
  }, [start]);
  useEffect(() => {
    const root = document.documentElement;
    window.dispatchEvent(new Event(INTRO_READY));
    if (root.dataset.doomIntro === "skip") { skip(); return; }
    if (root.dataset.doomIntro !== "pending") return;
    const controller = new AbortController();
    const cancel = () => { root.dataset.doomIntro = "cancelled"; };
    const interrupt = (event: Event) => {
      if (root.dataset.doomIntro !== "pending") return;
      if (event instanceof KeyboardEvent && event.key === "Escape") {
        event.preventDefault();
        skip();
      } else if (!(event.target as Element | null)?.closest?.("[data-doom-intro-control]")) cancel();
    };
    const options = { signal: controller.signal, capture: true, passive: true };
    for (const event of ["pointerdown", "wheel", "scroll"]) document.addEventListener(event, interrupt, options);
    document.addEventListener("keydown", interrupt, { ...options, passive: false });
    const origin = performance.getEntriesByName(INTRO_ORIGIN, "mark")[0]?.startTime ?? performance.now();
    const timer = window.setTimeout(() => {
      if (retireIfDue() || root.dataset.doomIntro !== "pending") return;
      if (document.hidden || window.scrollY > 0) { cancel(); return; }
      beginTakeover(null);
    }, Math.max(0, origin + INTRO_DELAY_MS - performance.now()));
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [beginTakeover, retireIfDue, skip]);
  useLayoutEffect(() => {
    if (!taking) return;
    skipButton.current?.focus({ preventScroll: true });
    const controller = new AbortController();
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const options = { signal: controller.signal, capture: true };
    document.addEventListener("keydown", event => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      skip(taking.trigger);
    }, options);
    const reduce = () => {
      if (motion.matches && !taking.reduced) {
        stop();
        setTaking({ ...taking, reduced: true });
      }
    };
    motion.addEventListener("change", reduce, options);
    reduce();
    return () => controller.abort();
  }, [skip, stop, taking]);
  const finish = useCallback(() => {
    const root = document.documentElement;
    if (retireIfDue() || !taking || root.dataset.doomIntro !== "taking") return;
    if (taking.reduced) {
      setStill(true);
      skip(taking.trigger);
      return;
    }
    delete root.dataset.doomIntro;
    setTaking(null);
    setSession(taking);
  }, [retireIfDue, skip, taking]);
  const play = useCallback((button: HTMLElement, entry: Entry) => {
    if (retireIfDue() && entry === "takeover") return;
    settle();
    setTaking(null);
    setStill(false);
    if (entry === "takeover") beginTakeover(button);
    else if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStill(true);
      focusPortfolio(button, ".inventory-open-button");
    } else {
      start("film");
      setSession({ trigger: button });
    }
  }, [beginTakeover, retireIfDue, settle, start]);
  const replay = useCallback(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      close();
      setStill(true);
    } else start("film");
  }, [close, start]);

  return (
    <PlaybackContext.Provider value={play}>
      <div className="doom-page" ref={page} inert={!!taking} aria-hidden={taking ? true : undefined} data-doom-busy={taking || session ? "" : undefined}>
        <BaseThemeContext.Provider value={chooseBaseTheme}>{children}</BaseThemeContext.Provider>
      </div>
      <audio ref={media} preload="none" onLoadedMetadata={align} data-doom-audio hidden />
      {taking && <Takeover key={String(taking.reduced)} page={page} reduced={taking.reduced} onFinish={finish} />}
      {taking?.pill && <ThemeSwitch style={taking.pill} onChoose={chooseBaseTheme} />}
      <div className="doom-takeover-actions">
        <button ref={skipButton} type="button" className="doom-intro-skip" data-doom-intro-control onClick={() => skip(taking?.trigger)}>Skip Doomsday</button>
        {taking && <TakeoverOptOut onExit={() => skip(taking.trigger)} />}
      </div>
      {taking && !taking.reduced && <SoundToggle on={on} toggle={toggle} />}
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
      focusPortfolio(session.trigger, ".doom-replay");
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
      <div className="doomsday-exit-actions">
        <button ref={exit} type="button" className="doomsday-exit" onClick={onClose}>Exit (Esc)</button>
        <TakeoverOptOut onExit={onClose} />
      </div>
      {Film ? <Film onExit={onClose} focusExit={() => exit.current?.focus()} cueFilm={cueFilm} readScoreTime={readScoreTime} fadeOut={fadeOut} onReplay={onReplay} automatic={!session.trigger} /> : (
        <p role="status" className="doomsday-player-status">
          {failed ? "The cinematic couldn’t load. Doom mode is on; try Replay Doomsday when you return." : "Loading Doomsday…"}
        </p>
      )}
    </dialog>
  );
}
