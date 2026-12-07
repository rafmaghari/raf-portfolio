import { useCallback, useRef, useState } from "react";
import { TAKEOVER_SECONDS } from "./intro";

const SOUND_KEY = "doom-sound";

export function useDoomsdaySound() {
  const media = useRef<HTMLAudioElement>(null);
  const [on, setOn] = useState(false);
  const play = useCallback((audio: HTMLAudioElement) => {
    void audio.play().catch(error => {
      // A saved choice does not grant autoplay permission on a fresh page.
      if (error.name !== "NotAllowedError" || !audio.paused || audio.muted) return;
      audio.muted = true;
      setOn(false);
      void audio.play().catch(() => {});
    });
  }, []);
  const start = useCallback((fromIntro: boolean) => {
    const audio = media.current!;
    let choice: string | null = null;
    try { choice = localStorage.getItem(SOUND_KEY); } catch { /* unavailable storage */ }
    audio.muted = fromIntro ? choice !== "on" || !navigator.userActivation?.hasBeenActive : choice === "off";
    setOn(!audio.muted);
    if (!audio.hasAttribute("src")) {
      const opus = audio.canPlayType('audio/ogg; codecs="opus"');
      audio.src = `/doomsday/score.${opus ? "opus" : "m4a"}`;
    }
    audio.currentTime = fromIntro ? 0 : TAKEOVER_SECONDS;
    play(audio);
  }, [play]);
  const cueFilm = useCallback(() => {
    const audio = media.current!;
    if (audio.hasAttribute("src")) audio.currentTime = TAKEOVER_SECONDS;
  }, []);
  const toggle = useCallback(() => {
    const audio = media.current!;
    audio.muted = !audio.muted;
    setOn(!audio.muted);
    try { localStorage.setItem(SOUND_KEY, audio.muted ? "off" : "on"); } catch { /* unavailable storage */ }
    if (!audio.muted) play(audio);
  }, [play]);
  const stop = useCallback(() => media.current?.pause(), []);
  return { media, on, start, cueFilm, toggle, stop };
}
