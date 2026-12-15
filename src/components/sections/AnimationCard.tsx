import Image from "next/image";
import { useEffect, useRef, useState } from "react";

type Film = {
  slug: string;
  title: string;
  description: string;
  seconds: number;
};

type Playback = "poster" | "preview" | "watch";
const previewSeconds = 4;

export default function AnimationCard({ film, onWatch }: {
  film: Film;
  onWatch: (video: HTMLVideoElement) => void;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const player = useRef<HTMLVideoElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const mode = useRef<Playback>("poster");
  const [watching, setWatching] = useState(false);
  const [failed, setFailed] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);
  const [previewReady, setPreviewReady] = useState(false);
  const source = `/animation/play/${film.slug}`;
  const title = film.title.trim() || "Untitled short";
  const titleId = `film-${film.slug}`;
  const showPoster = !watching && !previewReady;
  const duration = `${Math.floor(film.seconds / 60)}:${String(film.seconds % 60).padStart(2, "0")}`;

  useEffect(() => {
    const element = frame.current;
    const video = player.current;
    if (!element || !video || !("IntersectionObserver" in window)) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    let inView = false;
    let hovering = false;
    let previewedOnTouch = false;
    let timer: number | undefined;

    function stopPreview() {
      window.clearTimeout(timer);
      if (mode.current !== "preview") return;
      mode.current = "poster";
      video?.pause();
      setPreviewReady(false);
    }

    function updatePreview() {
      stopPreview();
      if (reducedMotion.matches || document.hidden || !inView || mode.current !== "poster") return;
      if (finePointer.matches ? !hovering : previewedOnTouch) return;

      timer = window.setTimeout(() => {
        if (!video || mode.current !== "poster" || video.error || reducedMotion.matches || document.hidden) return;
        if (!finePointer.matches) previewedOnTouch = true;
        mode.current = "preview";
        video.muted = true;
        if (!video.hasAttribute("src")) video.src = source;
        else video.currentTime = 0;
        void video.play().catch(() => {
          if (mode.current === "preview") stopPreview();
        });
      }, finePointer.matches ? 180 : 350);
    }

    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.intersectionRatio >= 0.6;
      updatePreview();
    }, { threshold: 0.6 });
    const enter = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      hovering = true;
      updatePreview();
    };
    const leave = () => {
      hovering = false;
      if (finePointer.matches) stopPreview();
    };
    const limitPreview = () => {
      if (video.currentTime >= previewSeconds) stopPreview();
    };

    observer.observe(element);
    element.addEventListener("pointerenter", enter);
    element.addEventListener("pointerleave", leave);
    video.addEventListener("timeupdate", limitPreview);
    video.addEventListener("ended", stopPreview);
    reducedMotion.addEventListener("change", updatePreview);
    document.addEventListener("visibilitychange", updatePreview);
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
      element.removeEventListener("pointerenter", enter);
      element.removeEventListener("pointerleave", leave);
      video.removeEventListener("timeupdate", limitPreview);
      video.removeEventListener("ended", stopPreview);
      reducedMotion.removeEventListener("change", updatePreview);
      document.removeEventListener("visibilitychange", updatePreview);
    };
  }, [source]);

  useEffect(() => {
    if (watching) player.current?.focus({ preventScroll: true });
    else if (failed) trigger.current?.focus({ preventScroll: true });
  }, [failed, watching]);

  function showFailure() {
    if (mode.current !== "watch") return;
    mode.current = "poster";
    setWatching(false);
    setFailed(true);
  }

  function watch() {
    const video = player.current;
    if (!video) return;
    onWatch(video);
    mode.current = "watch";
    setWatching(true);
    setPreviewReady(false);
    setFailed(false);
    if (!video.hasAttribute("src")) video.src = source;
    else if (video.error) video.load();
    else video.currentTime = 0;
    video.muted = false;
    void video.play().catch(showFailure);
  }

  return (
    <article aria-labelledby={titleId} className="min-w-0 [overflow-wrap:anywhere]">
      <div ref={frame} className="group relative aspect-[9/16] overflow-hidden rounded-xl bg-zinc-900 ring-1 ring-zinc-900/10 dark:ring-white/15">
        <video
          ref={player}
          aria-hidden={!watching}
          aria-labelledby={titleId}
          tabIndex={watching ? 0 : -1}
          controls={watching}
          playsInline
          preload="none"
          className="absolute inset-0 h-full w-full object-contain focus-visible:outline focus-visible:-outline-offset-4 focus-visible:outline-white"
          onPlaying={() => {
            if (mode.current === "preview") setPreviewReady(true);
          }}
          onPlay={event => {
            if (mode.current === "watch") onWatch(event.currentTarget);
          }}
          onError={showFailure}
        />
        {!posterFailed && (
          <Image
            src={`/animation/${film.slug}.webp`}
            alt=""
            fill
            loading="lazy"
            unoptimized
            className={`pointer-events-none object-cover ${showPoster ? "" : "invisible"}`}
            onError={() => setPosterFailed(true)}
          />
        )}
        {!watching && (
          <button
            ref={trigger}
            type="button"
            aria-label={`Play ${title}`}
            onClick={watch}
            className="absolute inset-0 rounded-xl text-white focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white"
          >
            <span className="absolute bottom-3 left-3 grid h-11 w-11 place-items-center rounded-full bg-zinc-950/90 motion-safe:transition-transform motion-safe:duration-150 motion-safe:ease-[cubic-bezier(0.23,1,0.32,1)] motion-safe:group-hover:-translate-y-0.5 motion-safe:group-active:scale-95">
              <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                <path d="M9 5.7a.75.75 0 0 0-1.15.64v11.32a.75.75 0 0 0 1.15.64l9.06-5.66a.75.75 0 0 0 0-1.28z" />
              </svg>
            </span>
          </button>
        )}
      </div>
      <div className="mt-4 flex items-baseline justify-between gap-3">
        <h3 id={titleId} dir="auto" className="text-lg font-semibold leading-snug text-zinc-950 dark:text-white">{title}</h3>
        {film.seconds > 0 && <time dateTime={`PT${film.seconds}S`} className="shrink-0 text-sm font-medium tabular-nums text-zinc-600 dark:text-zinc-400">{duration}</time>}
      </div>
      {film.description.trim() && <p dir="auto" className="mt-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{film.description}</p>}
      {failed && <p role="status" className="mt-2 text-sm text-zinc-800 dark:text-zinc-200">Video unavailable. Try playing again.</p>}
    </article>
  );
}
