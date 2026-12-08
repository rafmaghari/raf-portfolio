export const TAKEOVER_OPT_OUT = "doom-takeover-optout";
export const INTRO_ORIGIN = "doom-intro-origin";
export const INTRO_READY = "doom-intro-ready";
export const INTRO_DELAY_MS = 2000;
// Offset of the song in the encoded score, independent of the visual takeover duration.
export const SCORE_FILM_OFFSET_SECONDS = 3.6;
// December 24, 2026 at midnight in Asia/Manila. Compare against the browser clock.
export const DOOM_TAKEOVER_CUTOFF = Date.parse('2026-12-23T16:00:00Z');
export const DOOM_RETIRE_THEME = false;

// Runs before paint. Guard input even if the visitor beats hydration.
export const introBootstrap = `
  const root = document.documentElement;
  const optedOut = localStorage.getItem(${JSON.stringify(TAKEOVER_OPT_OUT)}) === '1';
  if (optedOut) root.dataset.doomOptedOut = '';
  let stored = localStorage.getItem('theme');
  const retired = Date.now() >= ${DOOM_TAKEOVER_CUTOFF};
  if (retired) {
    root.dataset.doomRetired = '';
    if (${DOOM_RETIRE_THEME}) {
      root.dataset.doomThemeRetired = '';
      if (stored === 'doom') {
        stored = 'system';
        localStorage.setItem('theme', stored);
      }
    }
  }
  if (!retired && !optedOut) {
    if (stored !== 'doom') root.dataset.doomOpening = '';
    root.dataset.doomIntro = location.hash ? 'cancelled' : 'pending';
    if (!location.hash) {
      performance.mark(${JSON.stringify(INTRO_ORIGIN)});
      const early = new AbortController();
      const cancel = event => {
        const control = event.target?.closest?.('[data-doom-intro-control]');
        const clickedSkip = event.type === 'click' && control?.classList.contains('doom-intro-skip');
        if (!clickedSkip && (event.type === 'click' || (event.type !== 'keydown' && control))) return;
        root.dataset.doomIntro = clickedSkip || event.key === 'Escape' ? 'skip' : 'cancelled';
        early.abort();
      };
      for (const type of ['pointerdown', 'keydown', 'wheel', 'scroll', 'click']) {
        document.addEventListener(type, cancel, { capture: true, passive: true, signal: early.signal });
      }
      window.addEventListener(${JSON.stringify(INTRO_READY)}, () => early.abort(), { once: true });
    }
  }
`;
