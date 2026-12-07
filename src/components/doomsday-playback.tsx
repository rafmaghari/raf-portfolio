"use client";

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import { useTheme } from "next-themes";
import { INTRO_READY, INTRO_SEEN } from "./doomsday/intro";

const PlaybackContext = createContext<(trigger: HTMLElement) => void>(() => {});

export function useDoomsdayPlayback() {
  return useContext(PlaybackContext);
}

export function DoomsdayPlayback({ children }: { children: ReactNode }) {
  const { setTheme } = useTheme();
  const [trigger, setTrigger] = useState<HTMLElement | null>(null);
  const [still, setStill] = useState(false);
  const settle = useCallback(() => {
    const root = document.documentElement;
    delete root.dataset.doomIntro;
    delete root.dataset.doomOpening;
    try { localStorage.setItem(INTRO_SEEN, "1"); } catch { /* unavailable storage */ }
    setTheme("doom");
  }, [setTheme]);
  const skip = useCallback(() => {
    settle();
    document.querySelector<HTMLElement>(".doom-entry")?.focus({ preventScroll: true });
  }, [settle]);
  useEffect(() => {
    const root = document.documentElement;
    if (root.dataset.doomIntro === "skip") { skip(); return; }
    if (root.dataset.doomIntro !== "pending") return;
    const controller = new AbortController();
    const interrupt = (event: Event) => {
      if (root.dataset.doomIntro !== "pending") { controller.abort(); return; }
      if (event instanceof KeyboardEvent && event.key === "Escape") skip();
      else if ((event.target as Element | null)?.closest?.("[data-doom-intro-control]")) return;
      else {
        root.dataset.doomIntro = "cancelled";
        try { localStorage.setItem(INTRO_SEEN, "1"); } catch { /* unavailable storage */ }
      }
      controller.abort();
    };
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const reduce = () => { if (motion.matches) { settle(); controller.abort(); } };
    const options = { signal: controller.signal, capture: true, passive: true };
    for (const event of ["pointerdown", "keydown", "wheel", "scroll"]) document.addEventListener(event, interrupt, options);
    motion.addEventListener("change", reduce, { signal: controller.signal });
    window.dispatchEvent(new Event(INTRO_READY));
    reduce();
    return () => controller.abort();
  }, [settle, skip]);
  const play = useCallback((button: HTMLElement) => {
    settle();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStill(true);
      return;
    }
    setStill(false);
    setTrigger(button);
  }, [settle]);
  const close = useCallback(() => setTrigger(null), []);

  return (
    <PlaybackContext.Provider value={play}>
      {children}
      <button type="button" className="doom-intro-skip" data-doom-intro-control onClick={skip}>Skip Doomsday</button>
      <div className="sr-only doom-still-status" role="status">{still ? "Reduced motion is on. Showing the Doomsday still." : ""}</div>
      {trigger && <PlaybackDialog trigger={trigger} onClose={close} />}
    </PlaybackContext.Provider>
  );
}

function PlaybackDialog({ trigger, onClose }: { trigger: HTMLElement; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const exit = useRef<HTMLButtonElement>(null);
  const [Film, setFilm] = useState<ComponentType<{ onExit: () => void; focusExit: () => void }> | null>(null);
  const [failed, setFailed] = useState(false);

  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    exit.current?.focus();
    return () => {
      element.close();
      trigger.focus({ preventScroll: true });
    };
  }, [trigger]);

  useEffect(() => {
    let active = true;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const checkMotion = () => { if (motion.matches) onClose(); };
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
    <dialog ref={dialog} aria-label="Doomsday cinematic" className="doomsday-player" onCancel={event => { event.preventDefault(); onClose(); }}>
      <button ref={exit} type="button" className="doomsday-exit" onClick={onClose}>Exit (Esc)</button>
      {Film ? <Film onExit={onClose} focusExit={() => exit.current?.focus()} /> : (
        <p role="status" className="doomsday-player-status">
          {failed ? "The cinematic couldn’t load. Doom mode is on; try Replay Doomsday when you return." : "Loading Doomsday…"}
        </p>
      )}
    </dialog>
  );
}
