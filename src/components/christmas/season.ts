import { DOOM_TAKEOVER_CUTOFF } from "../doomsday/intro";

// Manila has no daylight saving time.
const MANILA_OFFSET_MS = 8 * 60 * 60 * 1000;

// December 1 through Three Kings on January 6, every year, by the calendar in Manila.
// Runs before paint. An open tab keeps its look until it reloads.
export const seasonBootstrap = `{
    const now = Date.now();
    const manila = new Date(now + ${MANILA_OFFSET_MS});
    const month = manila.getUTCMonth();
    const inSeason = month === 11 || (month === 0 && manila.getUTCDate() <= 6);
    // In 2026 the Doomsday takeover owns the page until its cutoff.
    if (inSeason && now >= ${DOOM_TAKEOVER_CUTOFF}) document.documentElement.dataset.season = 'christmas';
  }`;
