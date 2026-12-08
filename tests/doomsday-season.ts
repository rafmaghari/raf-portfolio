import { test as base, type Page } from '@playwright/test';

export const seasonDate = new Date('2026-12-08T00:00:00Z');

// Shift wall time without stubbing the film's real User Timing marks or animations.
export async function setBrowserDate(page: Page, date: Date) {
  await page.addInitScript(timestamp => {
    const now = Date.now.bind(Date);
    const delta = timestamp - now();
    Date.now = () => now() + delta;
  }, date.getTime());
}

// Existing tribute tests must keep working after the real retirement date.
export const test = base.extend({
  page: async ({ page }, use) => {
    await setBrowserDate(page, seasonDate);
    await use(page);
  },
});

export { expect } from '@playwright/test';
export type { Page } from '@playwright/test';
