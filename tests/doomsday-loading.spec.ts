import type { Locator } from '@playwright/test';
import { expect, test, type Page } from './doomsday-season';

const score = '**/doomsday/score.*';
const opener = '**/doomsday/ccc/raf-arnis.webp';
const stage = '[data-doomsday-stage]';

async function activate(page: Page, target: Locator) {
  if (await page.evaluate(() => matchMedia('(pointer: coarse)').matches)) await target.tap();
  else await target.click();
}

async function hold(page: Page, url: string) {
  let release!: () => void;
  const wait = new Promise<void>(resolve => { release = resolve; });
  await page.route(url, async route => {
    await wait;
    await route.continue().catch(() => {});
  });
  return release;
}

async function enter(page: Page, saved = false) {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(sound => {
    localStorage.setItem('doom-takeover-optout', '1');
    localStorage.setItem('doom-sound', sound ? 'on' : 'off');
  }, saved);
  await page.goto('/');
  await activate(page, page.getByRole('button', { name: 'Start Doomsday' }));
}

test('the film waits for decoded art and reports completed assets', async ({ page }) => {
  let scoreRequests = 0;
  page.on('request', request => { if (/\/score\.(opus|m4a)$/.test(request.url())) scoreRequests++; });
  const release = await hold(page, opener);
  try {
    await enter(page);
    const progress = page.getByRole('progressbar', { name: 'Cinematic assets ready' });
    await expect(page.getByRole('heading', { name: 'Assembling heroes…' })).toBeVisible();
    await expect.poll(async () => Number(await progress.getAttribute('aria-valuenow'))).toBeGreaterThan(0);
    expect(Number(await progress.getAttribute('aria-valuenow'))).toBeLessThan(Number(await progress.getAttribute('aria-valuemax')));
    await expect(page.locator(stage)).toHaveCount(0);
  } finally {
    release();
  }
  await expect(page.locator(stage)).toBeVisible();
  expect(scoreRequests).toBe(1);
});

test('only late music gives way to a silent film and Sound on still works', async ({ page }) => {
  const release = await hold(page, score);
  const audio = page.locator('[data-doom-audio]');
  const sound = page.getByRole('button', { name: 'Sound on', exact: true });
  try {
    await enter(page, true);
    await expect(page.getByRole('progressbar')).toBeVisible();
    await expect(page.locator(stage)).toBeVisible({ timeout: 8000 });
    await expect(audio).toHaveJSProperty('muted', true);
    await expect(sound).toBeEnabled();
    expect(await page.evaluate(() => localStorage.getItem('doom-sound'))).toBe('on');
  } finally {
    release();
  }
  await expect.poll(() => audio.evaluate((node: HTMLAudioElement) => node.currentTime)).toBeGreaterThan(3.6);
  await expect(audio).toHaveJSProperty('muted', true);
  await activate(page, sound);
  await expect(audio).toHaveJSProperty('muted', false);
});

test('missing visuals show a still and Retry prepares the film again', async ({ page }) => {
  await page.route(opener, route => route.abort(), { times: 1 });
  await enter(page);
  await expect(page.getByRole('heading', { name: 'The cinematic couldn’t load' })).toBeVisible({ timeout: 8000 });
  await expect(page.locator(stage)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Back to portfolio' })).toBeVisible();
  const retry = page.getByRole('button', { name: 'Retry', exact: true });
  await activate(page, retry);
  await expect(page.locator(stage)).toBeVisible();
});

test('a failed score retries in the background without blocking the visuals', async ({ page }) => {
  let requests = 0;
  await page.route(score, route => {
    requests++;
    return requests === 1 ? route.fulfill({ status: 503 }) : route.continue();
  });
  await enter(page, true);
  await expect(page.getByRole('progressbar')).toBeVisible();
  await expect(page.locator(stage)).toBeVisible({ timeout: 8000 });
  await expect(page.getByRole('button', { name: 'Sound on', exact: true })).toBeEnabled();
  await expect.poll(() => requests).toBe(2);
  const audio = page.locator('[data-doom-audio]');
  await expect.poll(() => audio.evaluate((node: HTMLAudioElement) => node.currentTime)).toBeGreaterThan(3.6);
  await expect(audio).toHaveJSProperty('muted', true);
});

test('visual timeout offers the still and Back without starting the film', async ({ page }) => {
  const release = await hold(page, opener);
  try {
    await enter(page);
    await expect(page.getByRole('progressbar')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'The cinematic couldn’t load' })).toBeVisible({ timeout: 8000 });
    await expect(page.locator(stage)).toHaveCount(0);
    await activate(page, page.getByRole('button', { name: 'Back to portfolio' }));
  } finally {
    release();
  }
  await expect(page.getByRole('button', { name: 'Start Doomsday' })).toBeFocused();
});

test('Escape cancels assembly and a late asset cannot launch the film', async ({ page }) => {
  const release = await hold(page, opener);
  try {
    await enter(page);
    await expect(page.getByRole('progressbar')).toBeVisible();
    await page.keyboard.press('Escape');
  } finally {
    release();
  }
  await expect(page.getByRole('dialog', { name: 'Doomsday cinematic' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Start Doomsday' })).toBeFocused();
  await expect(page.locator(stage)).toHaveCount(0);
});

test('base-theme selection cancels loading and returns focus to the live pill', async ({ page }) => {
  const release = await hold(page, opener);
  try {
    await enter(page, true);
    await expect(page.getByRole('progressbar')).toBeVisible();
    const dialog = page.getByRole('dialog', { name: 'Doomsday cinematic' });
    await activate(page, dialog.getByRole('button', { name: 'Light theme' }));
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Light theme' })).toBeFocused();
    await expect(page.locator('html')).toHaveClass(/\blight\b/);
    await expect(page.locator('[data-doom-audio]')).toHaveJSProperty('paused', true);
    expect(await page.evaluate(() => localStorage.getItem('doom-sound'))).toBe('on');
  } finally {
    release();
  }
});

test('warm replay reuses the prepared score without another network request', async ({ page }) => {
  let requests = 0;
  page.on('request', request => { if (/\/score\.(opus|m4a)$/.test(request.url())) requests++; });
  await enter(page);
  await expect(page.locator(stage)).toBeVisible();
  await activate(page, page.getByRole('button', { name: 'Exit (Esc)' }));
  await activate(page, page.getByRole('button', { name: 'Replay Doomsday' }));
  await expect(page.locator(stage)).toBeVisible();
  expect(requests).toBe(1);
});
