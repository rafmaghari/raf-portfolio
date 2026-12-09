"use client";

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { useTheme } from "next-themes";
import { DOOM_TAKEOVER_CUTOFF, INTRO_DELAY_MS, INTRO_ORIGIN, INTRO_READY, TAKEOVER_OPT_OUT } from "./doomsday/intro";
import { useDoomsdaySound, type ScoreEntry } from "./doomsday/useDoomsdaySound";
import { prepareFilm, type FilmPreparation } from "./doomsday/prepareFilm";
import Takeover from "./doomsday/Takeover";
import ThemeSwitch, { type BaseTheme } from "./ThemeSwitch";

type Entry = "start" | "takeover" | "inventory";
const PlaybackContext = createContext<(trigger: HTMLElement, entry: Entry) => void>(() => {});
const BaseThemeContext = createContext<(theme: BaseTheme) => void>(() => {});
type Session = { trigger: HTMLElement | null; preparation: FilmPreparation };
type Taking = { trigger: HTMLElement | null; reduced: boolean; pill: { top: number; right: number } | null };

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
  const [taking, setTaking] = useState<Taking | null>(null);
  const preparation = useRef<FilmPreparation | null>(null);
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
  const { media, on, start, hold, mute, cueFilm, align, toggle, stop, readScoreTime, fadeOut } = useDoomsdaySound();
  const cancel = useCallback(() => {
    preparation.current?.cancel();
    preparation.current = null;
    stop(true);
  }, [stop]);
  useEffect(() => () => preparation.current?.cancel(), []);
  const prepare = useCallback((entry: ScoreEntry, waitForFilm = false) => {
    preparation.current?.cancel();
    return preparation.current = prepareFilm(start(entry, waitForFilm));
  }, [start]);
  const fail = useCallback(() => stop(true), [stop]);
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
    cancel();
    setStill(false);
    setTheme(theme);
  }, [cancel, setTheme]);
  const close = useCallback(() => { cancel(); setSession(null); }, [cancel]);
  const skip = useCallback((trigger?: HTMLElement | null) => {
    cancel();
    settle();
    restoreFocusTo.current = trigger ?? null;
    setTaking(null);
    requestAnimationFrame(restoreFocus);
  }, [cancel, restoreFocus, settle]);
  useLayoutEffect(() => {
    if (!taking) restoreFocus();
  }, [restoreFocus, taking]);
  const retireIfDue = useCallback(() => {
    const root = document.documentElement;
    if (root.hasAttribute("data-doom-retired")) return true;
    if (Date.now() < DOOM_TAKEOVER_CUTOFF) return false;
    root.dataset.doomRetired = "";
    if (root.dataset.doomIntro === "taking") {
      cancel();
      restoreFocusTo.current = null;
      setTaking(null);
    }
    delete root.dataset.doomIntro;
    return true;
  }, [cancel]);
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
  const beginTakeover = useCallback((trigger: HTMLElement | null, entry: ScoreEntry) => {
    document.documentElement.dataset.doomIntro = "taking";
    performance.mark("doom-takeover-start");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pill = page.current?.querySelector(".theme-switch")?.getBoundingClientRect();
    setTaking({ trigger, reduced, pill: pill ? { top: pill.top, right: window.innerWidth - pill.right } : null });
    if (!reduced) prepare(entry);
  }, [prepare]);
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
      beginTakeover(null, "idle");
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
        cancel();
        setTaking({ ...taking, reduced: true });
      }
    };
    motion.addEventListener("change", reduce, options);
    reduce();
    return () => controller.abort();
  }, [cancel, skip, taking]);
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
    if (preparation.current) setSession({ trigger: taking.trigger, preparation: preparation.current });
  }, [retireIfDue, skip, taking]);
  const play = useCallback((button: HTMLElement, entry: Entry) => {
    if (retireIfDue() && entry !== "inventory") return;
    settle();
    setTaking(null);
    setStill(false);
    if (entry !== "inventory") beginTakeover(button, entry);
    else if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStill(true);
      focusPortfolio(button, ".inventory-open-button");
    } else {
      setSession({ trigger: button, preparation: prepare("film", true) });
    }
  }, [beginTakeover, prepare, retireIfDue, settle]);
  const retry = useCallback(() => {
    if (!session) return;
    setSession({ ...session, preparation: prepare(session.trigger ? "film" : "idle", true) });
  }, [prepare, session]);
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
      {session && <PlaybackDialog session={session} settle={settle} onClose={close} onRetry={retry} onChooseTheme={chooseBaseTheme}
        audioOn={on} toggleAudio={toggle} holdAudio={hold} muteAudio={mute} stopAudio={fail}
        cueFilm={cueFilm} readScoreTime={readScoreTime} fadeOut={fadeOut} onReplay={replay} />}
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

function PlaybackDialog({ session, settle, onClose, onRetry, onChooseTheme, audioOn, toggleAudio, holdAudio, muteAudio, stopAudio, cueFilm, readScoreTime, fadeOut, onReplay }: {
  session: Session; settle: () => void; onClose: () => void; onRetry: () => void; onChooseTheme: (theme: BaseTheme) => void;
  audioOn: boolean; toggleAudio: () => void; holdAudio: () => void; muteAudio: () => void; stopAudio: () => void;
  cueFilm: () => void; readScoreTime: () => number | null; fadeOut: (duration: number) => void; onReplay: () => void;
}) {
  const { trigger, preparation } = session;
  const { Film, phase, count, total } = useSyncExternalStore(preparation.subscribe, preparation.getSnapshot, preparation.getSnapshot);
  const dialog = useRef<HTMLDialogElement>(null);
  const exit = useRef<HTMLButtonElement>(null);
  const retry = useRef<HTMLButtonElement>(null);
  const focusTheme = useRef<BaseTheme | null>(null);
  const loading = phase === "loading";
  const failed = phase === "failed";

  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    if (!trigger) settle();
    exit.current?.focus();
    return () => {
      element.close();
      const theme = focusTheme.current;
      const target = theme ? document.querySelector<HTMLElement>(`.doom-page [data-base-theme="${theme}"]`) : trigger;
      focusPortfolio(target, ".doom-replay");
    };
  }, [trigger, settle]);
  useLayoutEffect(() => {
    if (loading) holdAudio();
    if (failed) {
      stopAudio();
      retry.current?.focus();
    }
    if (phase === "silent") muteAudio();
  }, [failed, holdAudio, loading, muteAudio, phase, stopAudio]);
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const checkMotion = () => {
      // The held finale can finish with fades alone; stop earlier shots with character motion.
      if (motion.matches && !dialog.current?.querySelector(".doom-dim")) onClose();
    };
    motion.addEventListener("change", checkMotion);
    checkMotion();
    return () => motion.removeEventListener("change", checkMotion);
  }, [onClose]);

  return (
    <dialog ref={dialog} aria-label="Doomsday cinematic" className="doomsday-player" data-doom-automatic={!trigger ? "" : undefined} onCancel={event => { event.preventDefault(); onClose(); }}>
      {!failed && <SoundToggle on={audioOn} toggle={toggleAudio} />}
      <div className="doomsday-exit-actions">
        <button ref={exit} type="button" className="doomsday-exit" onClick={onClose}>Exit (Esc)</button>
        <TakeoverOptOut onExit={onClose} />
      </div>
      {loading || failed ? (
        <section className="doom-assembly" data-doom-assembly={phase} aria-labelledby="doom-assembly-title">
          <div className="doom-assembly-mask" aria-hidden="true" />
          <div className="doom-assembly-copy">
            <h2 id="doom-assembly-title">{failed ? "The cinematic couldn’t load" : "Assembling heroes…"}</h2>
            {failed ? <>
              <p>Doom mode is still on. Retry the cinematic or return to the portfolio.</p>
              <div className="doom-assembly-actions">
                <button ref={retry} type="button" onClick={() => { exit.current?.focus(); onRetry(); }}>Retry</button>
                <button type="button" onClick={onClose}>Back to portfolio</button>
              </div>
            </> : <>
              <div className="doom-assembly-progress" role="progressbar" aria-label="Cinematic assets ready" aria-valuemin={0} aria-valuemax={total} aria-valuenow={count} aria-valuetext={`${count} of ${total} ready`}>
                <span style={{ transform: `scaleX(${count / total})` }} />
              </div>
              <p aria-hidden="true">{count} / {total} ready</p>
              <div className="doom-assembly-theme"><ThemeSwitch onChoose={theme => {
                focusTheme.current = theme;
                onChooseTheme(theme);
                onClose();
              }} /></div>
            </>}
          </div>
        </section>
      ) : Film && <Film onExit={onClose} focusExit={() => exit.current?.focus()} cueFilm={cueFilm} readScoreTime={readScoreTime} fadeOut={fadeOut} onReplay={onReplay} automatic={!trigger} />}
    </dialog>
  );
}
