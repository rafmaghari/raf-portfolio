import { expect, test, type Page } from '@playwright/test';
import { setBrowserDate } from './doomsday-season';

const before = new Date('2026-12-23T15:59:00Z');
const cutoff = new Date('2026-12-23T16:00:00Z');
const portrait = (page: Page) => page.getByRole('img', { name: 'Raf Maghari smiling' });
const replay = (page: Page) => page.getByRole('button', { name: 'Replay Doomsday', exact: true });
const choice = (page: Page) => page.getByRole('button', { name: 'Doomsday mode', exact: true });
const bag = (page: Page) => page.getByRole('button', { name: 'Open inventory' });
const inventory = (page: Page) => page.getByRole('dialog', { name: 'Inventory.' });
const doomMode = (page: Page) => inventory(page).getByRole('button', { name: 'Doom mode', exact: true });
const dialog = (page: Page) => page.getByRole('dialog', { name: 'Doomsday cinematic' });
const takeover = (page: Page) => page.locator('.doom-takeover');

async function savedDoom(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem('doom-takeover-optout', '1');
    localStorage.setItem('theme', 'doom');
  });
}

test.use({ storageState: { cookies: [], origins: [] }, colorScheme: 'light', reducedMotion: 'no-preference' });

test('an idle fresh visit still takes over before the Manila cutoff', async ({ page }) => {
  await setBrowserDate(page, before);
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(portrait(page)).toBeVisible();
  await expect(takeover(page)).toBeVisible();
  await expect(dialog(page)).toHaveAttribute('data-doom-automatic', '', { timeout: 6500 });
});

test('at the exact cutoff a fresh tab stays on the normal portfolio without requesting film or sound', async ({ page }) => {
  await page.clock.install({ time: before });
  await page.clock.pauseAt(cutoff);
  const lazyRequests: string[] = [];
  page.on('request', request => {
    if (/\/doomsday\/(score\.|ccc\/)/.test(new URL(request.url()).pathname)) lazyRequests.push(request.url());
  });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(portrait(page)).toBeVisible();
  await expect(choice(page)).toBeHidden();
  await expect(bag(page)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Skip Doomsday' })).toBeHidden();
  await page.clock.fastForward(8000);
  await expect(takeover(page)).toHaveCount(0);
  await expect(dialog(page)).toHaveCount(0);
  await expect(replay(page)).toBeHidden();
  expect(lazyRequests).toEqual([]);
  expect(await page.evaluate(() => localStorage.getItem('doom-takeover-optout'))).toBeNull();
});

test('after cutoff inventory Doom mode switches theme silently; Replay opens the film without a crack', async ({ page }) => {
  await setBrowserDate(page, cutoff);
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Light theme', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(choice(page)).toBeHidden();
  await expect(page.locator('.doom-hero-figure')).toBeHidden();
  await bag(page).click();
  await expect(doomMode(page)).toHaveAttribute('aria-pressed', 'false');
  await expect(replay(page)).toBeHidden();
  await doomMode(page).click();
  await expect(doomMode(page)).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('html')).toHaveClass('doom');
  await expect(dialog(page)).toHaveCount(0);
  await expect(page.locator('[data-doom-audio]')).not.toHaveAttribute('src');
  await replay(page).click();
  await expect(inventory(page)).toHaveCount(0);
  await expect(dialog(page).locator('[data-doomsday-stage]')).toBeVisible();
  await expect(dialog(page)).not.toHaveAttribute('data-doom-automatic');
  await expect(dialog(page).getByRole('button', { name: "Don't show me again" })).toBeHidden();
  await expect(takeover(page)).toHaveCount(0);
  await expect(page.locator('[data-doom-audio]')).toHaveJSProperty('muted', true);
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toHaveCount(0);
  await expect(bag(page)).toBeFocused();
  await expect(replay(page)).toBeHidden();
  await expect(page.locator('.doom-hero-figure')).toBeVisible();
  await page.reload();
  await expect(page.locator('html')).toHaveClass('doom');
  await bag(page).click();
  await expect(doomMode(page)).toHaveAttribute('aria-pressed', 'true');
  await expect(replay(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Dark theme', exact: true }).click();
  await expect(page.locator('html')).toHaveClass('dark');
  await page.getByRole('button', { name: 'Light theme', exact: true }).click();
  await expect(page.locator('html')).toHaveClass('light');
});

test('post-cutoff inventory Replay keeps a still in reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await savedDoom(page);
  await setBrowserDate(page, cutoff);
  await page.goto('/');
  await bag(page).click();
  await expect(replay(page)).toBeVisible();
  await replay(page).click();
  await expect(inventory(page)).toHaveCount(0);
  await expect(dialog(page)).toHaveCount(0);
  await expect(takeover(page)).toHaveCount(0);
  await expect(page.getByRole('status').filter({ hasText: 'Showing the Doomsday still' })).toBeVisible();
  await expect(page.locator('[data-doom-audio]')).not.toHaveAttribute('src');
  await expect(bag(page)).toBeFocused();
});

test('a saved Doom theme survives the cutoff but its Replay is hidden from first paint', async ({ page }) => {
  await savedDoom(page);
  await setBrowserDate(page, new Date(+cutoff + 1000));
  await page.route('**/_next/static/**/*.js', route => route.abort());
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('html')).toHaveClass('doom');
  await expect(portrait(page)).toBeHidden();
  await expect(choice(page)).toBeHidden();
  await expect(replay(page)).toBeHidden();
  await expect(page.locator('.doom-hero-figure')).toBeVisible();
  await expect(page.locator('.doom-hero-figure')).toHaveAttribute('aria-hidden', 'true');
  await expect(bag(page)).toBeVisible();
});

test('an open tab hides Replay and the pill shortcut at cutoff without changing saved Doom', async ({ page }) => {
  await savedDoom(page);
  await page.clock.install({ time: before });
  await page.goto('/');
  const shortcut = page.getByRole('button', { name: 'Start Doomsday', exact: true });
  await expect(replay(page)).toBeVisible();
  await expect(shortcut).toBeVisible();
  await page.clock.fastForward(61_000);
  await expect(replay(page)).toBeHidden();
  await expect(shortcut).toBeHidden();
  await expect(page.locator('[data-doom-cameo="loki"]')).toBeHidden();
  await expect(page.locator('html')).toHaveClass('doom');
  await expect(choice(page)).toBeHidden();
  await expect(bag(page)).toBeVisible();
  await bag(page).click();
  await expect(replay(page)).toBeVisible();
});

test('an inventory already open at cutoff keeps the Doom row without starting the film', async ({ page }) => {
  await page.clock.install({ time: before });
  await page.goto('/');
  await expect(choice(page)).toBeHidden();
  await bag(page).click();
  await expect(inventory(page)).toBeVisible();
  await expect(doomMode(page)).toHaveAttribute('aria-pressed', 'false');
  await page.clock.fastForward(61_000);
  await expect(doomMode(page)).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('html')).toHaveClass('light');
  await expect(dialog(page)).toHaveCount(0);
  await expect(page.locator('[data-doom-audio]')).not.toHaveAttribute('src');
});

test('Replay starts the takeover in the click task and opens a manual film after it', async ({ page }) => {
  await savedDoom(page);
  await setBrowserDate(page, before);
  await page.goto('/');
  await expect(replay(page)).toBeVisible();
  await page.evaluate(() => {
    document.addEventListener('click', event => {
      if (event.target instanceof Element && event.target.closest('.doom-replay')) {
        performance.mark('doom-test-replay-click');
      }
    }, { capture: true });
  });
  await replay(page).click();
  await expect(takeover(page)).toBeVisible();
  await expect(dialog(page)).toHaveCount(0);
  const times = await page.evaluate(() => ({
    click: performance.getEntriesByName('doom-test-replay-click')[0]?.startTime,
    takeover: performance.getEntriesByName('doom-takeover-start')[0]?.startTime,
  }));
  expect(times.takeover - times.click).toBeGreaterThanOrEqual(0);
  expect(times.takeover - times.click).toBeLessThan(200);
  await expect(dialog(page).locator('[data-doomsday-stage]')).toBeVisible({ timeout: 6500 });
  await expect(dialog(page)).not.toHaveAttribute('data-doom-automatic');
  await page.keyboard.press('Escape');
  await expect(replay(page)).toBeFocused();
});

test('crossing the cutoff during a replay takeover prevents the film handoff', async ({ page }) => {
  await savedDoom(page);
  await page.clock.install({ time: before });
  await page.clock.pauseAt(new Date(+cutoff - 1000));
  await page.goto('/');
  await replay(page).click();
  await expect(takeover(page)).toBeVisible();
  await page.clock.fastForward(4500);
  await expect(takeover(page)).toHaveCount(0);
  await expect(page.locator('.doom-page')).not.toHaveAttribute('data-shards-ready');
  await expect(page.locator('.doom-page')).not.toHaveAttribute('inert');
  await expect(dialog(page)).toHaveCount(0);
  await expect(replay(page)).toBeHidden();
  await expect(page.locator('[data-doom-audio]')).toHaveJSProperty('paused', true);
});

test('Escape skips a replay takeover and leaves focus on its trigger', async ({ page }) => {
  await savedDoom(page);
  await setBrowserDate(page, before);
  await page.goto('/');
  await replay(page).click();
  await expect(takeover(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(takeover(page)).toHaveCount(0);
  await expect(page.locator('.doom-page')).not.toHaveAttribute('data-shards-ready');
  await expect(dialog(page)).toHaveCount(0);
  await expect(replay(page)).toBeFocused();
});
