import { expect, test, seasonDate, type Page } from './doomsday-season';

const portrait = (page: Page) => page.getByRole('img', { name: 'Raf Maghari smiling' });
const skip = (page: Page) => page.getByRole('button', { name: 'Skip Doomsday' });
const replay = (page: Page) => page.getByRole('button', { name: 'Replay Doomsday', exact: true });
const cinematic = (page: Page) => page.getByRole('dialog', { name: 'Doomsday cinematic' });

test.use({ storageState: { cookies: [], origins: [] }, colorScheme: 'light', reducedMotion: 'no-preference' });

test('the original portrait is visible before 2 seconds, and Skip applies only to this visit', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(portrait(page)).toBeVisible();
  await expect(page.locator('.profile-hero')).toHaveCSS('background-color', 'rgb(238, 233, 223)');
  await expect(page.getByRole('button', { name: 'Open inventory' })).toBeVisible();
  await expect(skip(page)).toBeVisible();
  await skip(page).click();
  await expect(replay(page)).toBeVisible();
  await expect(cinematic(page)).toHaveCount(0);
  await page.reload();
  await expect(replay(page)).toBeVisible();
  await expect(skip(page)).toBeVisible();
  await expect(portrait(page)).toBeHidden();
  expect(await page.evaluate(() => localStorage.getItem('doom-takeover-optout'))).toBeNull();
});

test('Skip works before the client bundle hydrates', async ({ page }) => {
  let release!: () => void;
  const hydration = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/_next/static/**/*.js', async route => {
    await hydration;
    await route.continue();
  });
  try {
    await page.goto('/', { waitUntil: 'commit' });
    await skip(page).click();
    await expect(page.locator('html')).toHaveAttribute('data-doom-intro', 'skip');
  } finally {
    release();
  }
  await expect(replay(page)).toBeVisible();
  await expect(cinematic(page)).toHaveCount(0);
  await expect(page.locator('[data-doom-audio]')).not.toHaveAttribute('src');
});

test('scroll, pointer and keyboard interaction leave the opening page in place', async ({ page }) => {
  await page.clock.install({ time: seasonDate });
  for (const action of ['scroll', 'pointer', 'key']) {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(portrait(page)).toBeVisible();
    if (action === 'scroll') await page.evaluate(() => scrollTo(0, 300));
    if (action === 'pointer') await portrait(page).click();
    if (action === 'key') await page.keyboard.press('Tab');
    await expect(page.locator('html')).toHaveAttribute('data-doom-intro', 'cancelled');
    await expect(skip(page)).toBeHidden();
    await expect(portrait(page)).toBeVisible();
    await page.clock.fastForward(6500);
    await expect(cinematic(page)).toHaveCount(0);
    await expect(page.locator('[data-doom-audio]')).not.toHaveAttribute('src');
    await page.evaluate(() => localStorage.clear());
  }
});

test('reduced motion uses a short crossfade to the still, without cracks, film or audio', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    document.addEventListener('animationstart', event => {
      if (event.animationName !== 'doom-takeover-crossfade' || !(event.target as Element).matches('.doom-takeover-landscape')) return;
      const root = document.documentElement;
      root.dataset.testFades = String(Number(root.dataset.testFades ?? 0) + 1);
      root.dataset.testHasShards = String(!!document.querySelector('.doom-takeover-cracks, .doom-shard'));
    });
  });
  await page.goto('/');
  await expect(portrait(page)).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-test-fades', '1');
  await expect(page.locator('html')).toHaveAttribute('data-test-has-shards', 'false');
  await expect(replay(page)).toBeVisible();
  await expect(portrait(page)).toBeHidden();
  await expect(skip(page)).toBeHidden();
  await expect(cinematic(page)).toHaveCount(0);
  await expect(page.locator('[data-doom-audio]')).not.toHaveAttribute('src');
  await replay(page).click();
  await expect(page.locator('html')).toHaveAttribute('data-test-fades', '2');
  await expect(replay(page)).toBeFocused();
});

test('idle visits load muted audio on demand and manual Replay honors saved sound', async ({ page }) => {
  const assets = new Set<string>();
  page.on('request', request => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith('/doomsday/score.') || path.startsWith('/doomsday/ccc/raf-')) assets.add(path);
  });
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    const shifts: number[] = [];
    Object.assign(window, { doomUnexpectedShifts: shifts });
    if (!PerformanceObserver.supportedEntryTypes.includes('layout-shift')) return;
    new PerformanceObserver(list => {
      for (const entry of list.getEntries() as (PerformanceEntry & { hadRecentInput: boolean; value: number })[]) {
        if (!entry.hadRecentInput) shifts.push(entry.value);
      }
    }).observe({ type: 'layout-shift', buffered: true });
  });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(portrait(page)).toBeVisible();
  const audio = page.locator('[data-doom-audio]');
  await expect(audio).not.toHaveAttribute('src');
  expect(assets.size).toBe(0);
  await expect(page.locator('.doom-takeover-mask')).toBeVisible();
  const timing = await page.evaluate(() => performance.getEntriesByName('doom-takeover-start')[0].startTime - performance.getEntriesByName('doom-intro-origin')[0].startTime);
  expect(timing).toBeGreaterThanOrEqual(1990);
  expect(timing).toBeLessThan(2400);
  await expect(audio).toHaveJSProperty('muted', true);
  await expect.poll(() => [...assets].some(path => path.startsWith('/doomsday/score.'))).toBe(true);
  await page.getByRole('button', { name: 'Sound on' }).click();
  await expect(audio).toHaveJSProperty('muted', false);
  await expect(audio).toHaveJSProperty('paused', false);
  await expect(cinematic(page)).toBeVisible({ timeout: 6000 });
  await expect(cinematic(page).getByText('To me, my X-Men!', { exact: true })).toBeVisible();
  await expect(cinematic(page).getByRole('button', { name: 'Sound off' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(cinematic(page)).toHaveCount(0);
  await expect(audio).toHaveJSProperty('paused', true);
  await expect(replay(page)).toBeFocused();
  const shifts = await page.evaluate(() => (window as Window & { doomUnexpectedShifts?: number[] }).doomUnexpectedShifts ?? []);
  expect(shifts.reduce((total, shift) => total + shift, 0)).toBeLessThanOrEqual(.01);
  assets.clear();
  await page.reload();
  await expect(replay(page)).toBeVisible();
  await expect(portrait(page)).toBeHidden();
  expect(await page.evaluate(() => localStorage.getItem('doom-sound'))).toBe('on');
  await expect(page.locator('html')).toHaveAttribute('data-doom-intro', 'pending');
  expect(assets.size).toBe(0);
  await expect(page.locator('.doom-takeover-mask')).toBeVisible();
  await expect(audio).toHaveJSProperty('muted', true);
  await page.keyboard.press('Escape');
  await replay(page).click();
  await expect(audio).toHaveJSProperty('muted', false);
  await expect(cinematic(page)).toBeVisible();
  await cinematic(page).getByRole('button', { name: 'Sound off' }).click();
  await expect(audio).toHaveJSProperty('muted', true);
  await page.keyboard.press('Escape');
  await replay(page).click();
  await expect(audio).toHaveJSProperty('muted', true);
  expect(errors).toEqual([]);
});

test('a saved sound choice stays muted on an idle first visit until a gesture', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('doom-sound', 'on'));
  await page.goto('/');
  await expect(page.locator('.doom-takeover-mask')).toBeVisible();
  const audio = page.locator('[data-doom-audio]');
  await expect(audio).toHaveJSProperty('muted', true);
  await page.getByRole('button', { name: 'Sound on' }).click();
  await expect(audio).toHaveJSProperty('paused', false);
  await expect(audio).toHaveJSProperty('muted', false);
  await page.keyboard.press('Escape');
  await expect(audio).toHaveJSProperty('paused', true);
});

test('Escape during the takeover skips the film and stops the audio', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.doom-takeover-mask')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.doom-takeover-mask')).toHaveCount(0);
  await expect(cinematic(page)).toHaveCount(0);
  await expect(replay(page)).toBeVisible();
  await expect(page.locator('[data-doom-audio]')).toHaveJSProperty('paused', true);
});
