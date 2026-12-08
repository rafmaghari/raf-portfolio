type Film = typeof import("./Cinematic").default;
type Phase = "loading" | "ready" | "silent" | "failed";

// The cast is authored in the renderer; only these external images need decoding.
const images = [
  "/doomsday/mask.svg",
  "/doomsday/battlefield-sky.svg",
  "/doomsday/battlefield-ridges.svg",
  "/doomsday/battlefield-ground.svg",
  "/doomsday/ccc/raf-arnis.webp",
  "/doomsday/ccc/lockup-A3-dark.svg",
];
const deadlineMs = 6000;
const visualTotal = images.length + 1; // images and renderer (including its CSS)
const total = visualTotal + 2; // font check and score

type Snapshot = { phase: Phase; count: number; total: number; Film: Film | null };

function decodeImage(src: string, signal: AbortSignal) {
  const image = new Image();
  const abort = () => { image.removeAttribute("src"); };
  signal.addEventListener("abort", abort, { once: true });
  image.src = src;
  return image.decode().finally(() => signal.removeEventListener("abort", abort));
}

async function loadFonts() {
  const style = getComputedStyle(document.body);
  const syne = style.getPropertyValue("--font-syne").split(",")[0].trim();
  const body = style.fontFamily.split(",")[0].trim();
  const faces = [syne && `800 16px ${syne}`, body && `400 16px ${body}`, body && `700 16px ${body}`].filter(Boolean);
  await Promise.allSettled(faces.map(face => document.fonts.load(face)));
}

export function prepareFilm(score: Promise<boolean>) {
  const controller = new AbortController();
  const listeners = new Set<() => void>();
  let snapshot: Snapshot = { phase: "loading", count: 0, total, Film: null };
  let visuals = 0;
  let fontsReady = false;
  let scoreReady = false;
  let Film: Film | null = null;

  function update(phase: Phase) {
    if (controller.signal.aborted || snapshot.phase !== "loading") return;
    snapshot = { phase, count: visuals + Number(fontsReady) + Number(scoreReady), total, Film };
    if (phase !== "loading") {
      window.clearTimeout(timer);
      controller.abort();
    }
    listeners.forEach(listener => listener());
  }

  function check() {
    update(visuals === visualTotal && fontsReady && scoreReady ? "ready" : "loading");
  }

  const timer = window.setTimeout(() => {
    update(visuals !== visualTotal ? "failed" : scoreReady ? "ready" : "silent");
  }, deadlineMs);
  const jobs = [
    import("./Cinematic").then(module => { Film = module.default; }),
    ...images.map(src => decodeImage(src, controller.signal)),
  ];
  for (const job of jobs) void job.then(() => { visuals++; check(); }, () => update("failed"));
  void loadFonts().then(() => { fontsReady = true; check(); }, () => { fontsReady = true; check(); });
  void score.then(ready => { scoreReady = ready; check(); });

  return {
    getSnapshot: () => snapshot,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    cancel() {
      window.clearTimeout(timer);
      controller.abort();
      listeners.clear();
    },
  };
}

export type FilmPreparation = ReturnType<typeof prepareFilm>;
