export const INTRO_SEEN = "doom-intro-seen";
export const INTRO_ORIGIN = "doom-intro-origin";
export const INTRO_READY = "doom-intro-ready";
export const INTRO_DELAY_MS = 2000;
export const TAKEOVER_SECONDS = 3.6;

// Runs before paint. Guard input even if the visitor beats hydration.
export const introBootstrap = `
  const root = document.documentElement;
  const seenKey = ${JSON.stringify(INTRO_SEEN)};
  const seen = localStorage.getItem(seenKey) === '1';
  let stored = localStorage.getItem('theme');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if ((seen && !stored) || (!seen && reduced)) {
    stored = 'doom';
    localStorage.setItem('theme', stored);
  }
  if (!seen && (reduced || stored === 'doom')) localStorage.setItem(seenKey, '1');
  if (!seen && !reduced && stored !== 'doom') {
    root.dataset.doomOpening = '';
    root.dataset.doomIntro = location.hash ? 'cancelled' : 'pending';
    if (location.hash) localStorage.setItem(seenKey, '1');
    else {
      performance.mark(${JSON.stringify(INTRO_ORIGIN)});
      const early = new AbortController();
      const cancel = event => {
        const control = event.target?.closest?.('[data-doom-intro-control]');
        const clickedSkip = event.type === 'click' && control?.classList.contains('doom-intro-skip');
        if (!clickedSkip && (event.type === 'click' || (event.type !== 'keydown' && control))) return;
        root.dataset.doomIntro = clickedSkip || event.key === 'Escape' ? 'skip' : 'cancelled';
        localStorage.setItem(seenKey, '1');
        early.abort();
      };
      for (const type of ['pointerdown', 'keydown', 'wheel', 'scroll', 'click']) {
        document.addEventListener(type, cancel, { capture: true, passive: true, signal: early.signal });
      }
      window.addEventListener(${JSON.stringify(INTRO_READY)}, () => early.abort(), { once: true });
    }
  }
`;
