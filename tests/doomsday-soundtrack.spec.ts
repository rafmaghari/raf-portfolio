import { expect, test } from './doomsday-season';

const title = 'See you in cinemas';

test.use({ storageState: { cookies: [], origins: [] }, colorScheme: 'light', reducedMotion: 'no-preference' });

test('the full score keeps playing under the auto end card before a two-second fade', async ({ page }) => {
  test.setTimeout(56_000);
  await page.goto('/');
  const audio = page.locator('[data-doom-audio]');
  await expect(audio).not.toHaveAttribute('src');
  const dialog = page.getByRole('dialog', { name: 'Doomsday cinematic' });
  await expect(dialog).toBeVisible({ timeout: 8000 });
  await expect(audio).toHaveJSProperty('muted', true);
  await dialog.getByRole('button', { name: 'Sound on' }).click();
  await expect(audio).toHaveJSProperty('muted', false);
  await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.duration)).toBeGreaterThan(67);
  await expect(audio).toHaveJSProperty('loop', false);
  const fade = await audio.evaluateHandle((el: HTMLAudioElement) => {
    const samples = { nearStart: 0, middle: false, stoppedAt: 0 };
    el.addEventListener('volumechange', () => {
      if (el.paused) return;
      if (el.volume < .97) samples.nearStart ||= performance.now();
      if (el.volume > .2 && el.volume < .8) samples.middle = true;
    });
    el.addEventListener('pause', () => { samples.stoppedAt = performance.now(); }, { once: true });
    return samples;
  });
  await expect(dialog.getByRole('heading', { name: title })).toBeVisible({ timeout: 40_000 });
  await expect(audio).toHaveJSProperty('volume', 1);
  await expect(audio).toHaveJSProperty('paused', false);
  await expect(dialog).toHaveCount(0, { timeout: 8000 });
  await expect(audio).toHaveJSProperty('paused', true);
  const { nearStart, middle, stoppedAt } = await fade.evaluate(samples => samples);
  expect(middle).toBe(true);
  expect(stoppedAt - nearStart).toBeGreaterThan(1550);
  expect(stoppedAt - nearStart).toBeLessThan(2300);
  await expect(page.getByRole('button', { name: 'Replay Doomsday' })).toBeVisible();
});

test('a held manual end card does not truncate or restart the score', async ({ page }) => {
  test.setTimeout(55_000);
  await page.addInitScript(() => {
    localStorage.setItem('doom-takeover-optout', '1');
    localStorage.setItem('theme', 'doom');
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Replay Doomsday', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Doomsday cinematic' });
  const audio = page.locator('[data-doom-audio]');
  await dialog.getByRole('button', { name: 'Sound on' }).click();
  await expect(dialog.getByRole('heading', { name: title })).toBeVisible({ timeout: 40_000 });
  await expect(audio).toHaveJSProperty('volume', 1);
  await audio.evaluate((el: HTMLAudioElement) => { el.currentTime = el.duration - .6; });
  await expect(audio).toHaveJSProperty('ended', true);
  await dialog.getByRole('button', { name: 'Sound off' }).click();
  await dialog.getByRole('button', { name: 'Sound on' }).click();
  await expect(audio).toHaveJSProperty('ended', true);
  await expect(dialog.getByRole('heading', { name: title })).toBeVisible();
  await dialog.getByRole('button', { name: 'Replay', exact: true }).click();
  await expect(audio).toHaveJSProperty('paused', false);
  await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.currentTime)).toBeLessThan(6);
  await page.keyboard.press('Escape');
  await expect(audio).toHaveJSProperty('paused', true);
});
