export const INTRO_ORIGIN = "doom-intro-origin";
export const INTRO_READY = "doom-intro-ready";
export const INTRO_DELAY_MS = 2000;
// Offset of the song in the encoded score, independent of the visual takeover duration.
export const SCORE_FILM_OFFSET_SECONDS = 3.6;
// December 24, 2026 at midnight in Asia/Manila. Compare against the browser clock.
export const DOOM_TAKEOVER_CUTOFF = Date.parse('2026-12-23T16:00:00Z');

// Runs before paint. Guard input even if the visitor beats hydration.
export const introBootstrap = `
  const root = document.documentElement;
  const retired = Date.now() >= ${DOOM_TAKEOVER_CUTOFF};
  if (retired) root.dataset.doomRetired = '';
  const onHome = location.pathname === '/';
  const eligible = onHome && !retired && !location.hash;
  let stored;
  try {
    stored = localStorage.getItem('theme');
    // Doom is the destination, not the opening scene. Keep explicit base themes.
    if (eligible && stored === 'doom') {
      stored = 'system';
      localStorage.setItem('theme', stored);
    }
  } catch {}
  const baseThemeBeforeHydration = new AbortController();
  document.addEventListener('click', event => {
    const theme = event.target?.closest?.('[data-base-theme]')?.getAttribute('data-base-theme');
    if (theme !== 'light' && theme !== 'dark') return;
    root.classList.remove('light', 'dark', 'doom');
    root.classList.add(theme);
    root.style.colorScheme = theme;
    try { localStorage.setItem('theme', theme); } catch {}
  }, { capture: true, signal: baseThemeBeforeHydration.signal });
  window.addEventListener(${JSON.stringify(INTRO_READY)}, () => baseThemeBeforeHydration.abort(), { once: true });
  if (onHome && !retired) root.dataset.doomIntro = eligible ? 'pending' : 'cancelled';
  if (eligible) {
    performance.mark(${JSON.stringify(INTRO_ORIGIN)});
    const early = new AbortController();
    const skip = event => {
      if (root.dataset.doomIntro !== 'pending') return;
      if (event.key !== 'Escape' && !event.target?.closest?.('.doom-intro-skip')) return;
      root.dataset.doomIntro = 'skip';
      early.abort();
    };
    const options = { capture: true, signal: early.signal };
    document.addEventListener('keydown', event => { if (event.key === 'Escape') skip(event); }, options);
    document.addEventListener('click', skip, options);
    window.addEventListener(${JSON.stringify(INTRO_READY)}, () => early.abort(), { once: true });
  }
`;
