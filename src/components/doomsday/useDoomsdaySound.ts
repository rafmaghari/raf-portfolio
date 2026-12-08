import { useCallback, useEffect, useRef, useState } from "react";
import { SCORE_FILM_OFFSET_SECONDS } from "./intro";

const SOUND_KEY = "doom-sound";

export function useDoomsdaySound() {
  const media = useRef<HTMLAudioElement>(null);
  const cue = useRef<{ offset: number; at: number } | null>(null);
  const pending = useRef<AbortController | null>(null);
  const source = useRef<string | null>(null);
  const fadeFrame = useRef(0);
  const [on, setOn] = useState(false);
  useEffect(() => () => {
    pending.current?.abort();
    cancelAnimationFrame(fadeFrame.current);
    if (source.current) URL.revokeObjectURL(source.current);
  }, []);
  const align = useCallback(() => {
    const audio = media.current!;
    const start = cue.current;
    if (start && audio.readyState >= HTMLMediaElement.HAVE_METADATA) {
      audio.currentTime = start.offset + (performance.now() - start.at) / 1000;
    }
  }, []);
  const play = useCallback((audio: HTMLAudioElement) => {
    void audio.play().catch(error => {
      // A saved choice does not grant autoplay permission on a fresh page.
      if (error.name !== "NotAllowedError" || !audio.paused || audio.muted) return;
      audio.muted = true;
      setOn(false);
      void audio.play().catch(() => {});
    });
  }, []);
  const start = useCallback((entry: "idle" | "takeover" | "film") => {
    const audio = media.current!;
    let choice: string | null = null;
    try { choice = localStorage.getItem(SOUND_KEY); } catch { /* unavailable storage */ }
    cancelAnimationFrame(fadeFrame.current);
    audio.volume = 1;
    // An idle takeover always starts silent, even on a page with prior activation.
    audio.muted = entry === "idle" || choice !== "on";
    setOn(!audio.muted);
    cue.current = { offset: entry === "film" ? SCORE_FILM_OFFSET_SECONDS : 0, at: performance.now() };
    if (source.current) {
      align();
      play(audio);
      return;
    }
    // Authorize this element on the tap, before the score can outlast WebKit's activation window.
    // The same element resumes from the blob once it is ready; setting src can abort this first call.
    if (!audio.muted) play(audio);
    if (pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    const opus = audio.canPlayType('audio/ogg; codecs="opus"');
    // A local source can seek even when the asset server ignores byte ranges.
    void fetch(`/doomsday/score.${opus ? "opus" : "m4a"}`, { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error("Score unavailable");
        return response.blob();
      })
      .then(blob => {
        if (controller.signal.aborted) return;
        source.current = URL.createObjectURL(blob);
        audio.src = source.current;
        if (cue.current) play(audio);
      })
      .catch(() => {})
      .finally(() => { if (pending.current === controller) pending.current = null; });
  }, [align, play]);
  const cueFilm = useCallback(() => {
    cue.current = { offset: SCORE_FILM_OFFSET_SECONDS, at: performance.now() };
    align();
  }, [align]);
  const toggle = useCallback(() => {
    const audio = media.current!;
    audio.muted = !audio.muted;
    setOn(!audio.muted);
    try { localStorage.setItem(SOUND_KEY, audio.muted ? "off" : "on"); } catch { /* unavailable storage */ }
    if (!audio.muted && !audio.ended) play(audio);
  }, [play]);
  const fadeOut = useCallback((duration: number) => {
    const audio = media.current;
    if (!audio || audio.paused || audio.ended) return;
    const from = audio.volume;
    const began = performance.now();
    cancelAnimationFrame(fadeFrame.current);
    const tick = (now: number) => {
      const progress = Math.min(1, Math.max(0, (now - began) / duration));
      audio.volume = from * (1 - progress) ** 2;
      if (progress < 1 && !audio.ended) fadeFrame.current = requestAnimationFrame(tick);
    };
    fadeFrame.current = requestAnimationFrame(tick);
  }, []);
  const stop = useCallback((abortLoad = false) => {
    if (abortLoad) {
      pending.current?.abort();
      pending.current = null;
    }
    cue.current = null;
    cancelAnimationFrame(fadeFrame.current);
    media.current?.pause();
  }, []);
  const readScoreTime = useCallback(() => {
    const audio = media.current;
    return audio && !audio.seeking && !audio.paused && audio.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA
      ? audio.currentTime - SCORE_FILM_OFFSET_SECONDS : null;
  }, []);
  return { media, on, start, cueFilm, align, toggle, stop, readScoreTime, fadeOut };
}
