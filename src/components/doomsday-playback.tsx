"use client";

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ComponentType, type ReactNode } from "react";

const PlaybackContext = createContext<(trigger: HTMLElement) => void>(() => {});

export function useDoomsdayPlayback() {
  return useContext(PlaybackContext);
}

export function DoomsdayPlayback({ children }: { children: ReactNode }) {
  const [trigger, setTrigger] = useState<HTMLElement | null>(null);
  const [still, setStill] = useState(false);
  const play = useCallback((button: HTMLElement) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStill(true);
      return;
    }
    setStill(false);
    setTrigger(button);
  }, []);
  const close = useCallback(() => setTrigger(null), []);

  return (
    <PlaybackContext.Provider value={play}>
      {children}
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
