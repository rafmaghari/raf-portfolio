import { useCallback, useEffect, useRef, useState } from "react";
import { SCORE_FILM_OFFSET_SECONDS } from "./intro";

const SOUND_KEY = "doom-sound";
export type ScoreEntry = "idle" | "start" | "takeover" | "film";

export function useDoomsdaySound() {
  const media = useRef<HTMLAudioElement>(null);
  const cue = useRef<{ offset: number; at: number } | null>(null);
  const pending = useRef<{ controller: AbortController; ready: Promise<boolean> } | null>(null);
  const source = useRef<string | null>(null);
  const buffered = useRef(false);
  const fadeFrame = useRef(0);
  const [on, setOn] = useState(false);
  useEffect(() => () => {
    pending.current?.controller.abort();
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
      if (cue.current) void audio.play().catch(() => {});
    });
  }, []);
  const load = useCallback((): Promise<boolean> => {
    if (buffered.current) return Promise.resolve(true);
    if (pending.current) return pending.current.ready;
    const audio = media.current!;
    const controller = new AbortController();
    const { signal } = controller;
    const opus = audio.canPlayType('audio/ogg; codecs="opus"') === "probably";
    let url: string | undefined;
    // A local source can seek even when the asset server ignores byte ranges.
    const ready = fetch(`/doomsday/score.${opus ? "opus" : "m4a"}`, { signal })
      .then(response => {
        if (!response.ok) throw new Error("Score unavailable");
        return response.blob();
      })
      .then(blob => new Promise<boolean>(resolve => {
        if (signal.aborted) { resolve(false); return; }
        const finish = (ok: boolean) => {
          audio.removeEventListener("canplay", playable);
          audio.removeEventListener("error", failed);
          signal.removeEventListener("abort", failed);
          buffered.current = ok;
          resolve(ok);
        };
        const playable = () => finish(true);
        const failed = () => finish(false);
        audio.addEventListener("canplay", playable);
        audio.addEventListener("error", failed);
        signal.addEventListener("abort", failed, { once: true });
        if (!cue.current) audio.pause();
        audio.preload = "auto";
        source.current = url = URL.createObjectURL(blob);
        audio.src = url;
        if (cue.current) play(audio);
      }))
      .catch(() => false)
      .then(ok => {
        if (!ok && url) {
          URL.revokeObjectURL(url);
          if (source.current === url) {
            source.current = null;
            audio.removeAttribute("src");
          }
        }
        if (pending.current?.controller === controller) pending.current = null;
        return ok;
      });
    pending.current = { controller, ready };
    return ready;
  }, [play]);
  const hold = useCallback(() => {
    cue.current = null;
    if (source.current) media.current?.pause();
  }, []);
  const mute = useCallback(() => {
    if (media.current) media.current.muted = true;
    setOn(false);
  }, []);
  const start = useCallback((entry: ScoreEntry, waitForFilm = false) => {
    const audio = media.current!;
    let choice: string | null = null;
    try { choice = localStorage.getItem(SOUND_KEY); } catch { /* unavailable storage */ }
    cancelAnimationFrame(fadeFrame.current);
    audio.volume = 1;
    // The explicit Start tap enables sound by default. Idle stays silent,
    // Replay still uses the saved choice, and saved Sound off wins on Start.
    audio.muted = entry === "idle" || (entry === "start" ? choice === "off" : choice !== "on");
    setOn(!audio.muted);
    cue.current = waitForFilm ? null : { offset: entry === "film" ? SCORE_FILM_OFFSET_SECONDS : 0, at: performance.now() };
    // Prime the same element on the tap even when its blob has not arrived yet.
    if (!audio.muted || (cue.current && source.current)) {
      align();
      play(audio);
    }
    if (waitForFilm) hold();
    return load();
  }, [align, hold, load, play]);
  const cueFilm = useCallback(() => {
    const audio = media.current!;
    const filmCue = { offset: SCORE_FILM_OFFSET_SECONDS, at: performance.now() };
    cue.current = filmCue;
    align();
    if (source.current) play(audio);
    // A slow load keeps running; retry a failed load once without resetting the film clock.
    if (!buffered.current) {
      const wasPending = pending.current !== null;
      void load().then(ok => {
        if (!ok && wasPending && cue.current === filmCue) void load();
      });
    }
  }, [align, load, play]);
  const toggle = useCallback(() => {
    const audio = media.current!;
    audio.muted = !audio.muted;
    setOn(!audio.muted);
    try { localStorage.setItem(SOUND_KEY, audio.muted ? "off" : "on"); } catch { /* unavailable storage */ }
    if (!audio.muted && !audio.ended) {
      play(audio);
      if (!cue.current) hold();
      void load();
    }
  }, [hold, load, play]);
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
      pending.current?.controller.abort();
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
  return { media, on, start, hold, mute, cueFilm, align, toggle, stop, readScoreTime, fadeOut };
}
