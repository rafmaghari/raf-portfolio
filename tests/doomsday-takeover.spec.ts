import { expect, test } from './doomsday-season';

test.use({ storageState: { cookies: [], origins: [] }, colorScheme: 'light', reducedMotion: 'no-preference' });

test('the live portfolio cracks, shatters, and hands off to the muted film', async ({ page }) => {
  const scores = new Set<string>();
  page.on('request', request => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith('/doomsday/score.')) scores.add(path);
  });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('img', { name: 'Raf Maghari smiling' })).toBeVisible();
  expect(scores.size).toBe(0);
  const frames = await page.evaluateHandle(() => {
    const observations = { liveCrack: false, impact: false, shatter: false, inert: false, ids: 0 };
    const sample = () => {
      if (document.querySelector('[data-doomsday-stage]')) return;
      requestAnimationFrame(sample);
      const layer = document.querySelector('.doom-takeover[data-shards-ready]');
      const live = document.querySelector('.doom-page > :first-child');
      if (!layer || !live) return;
      const active = [...layer.querySelectorAll('.doom-takeover-cracks path')].some(path => {
        return Number.parseFloat(getComputedStyle(path).strokeDashoffset) < .9;
      });
      const liveStyle = getComputedStyle(live);
      const lines = layer.querySelector('.doom-takeover-cracks')!;
      const pieces = layer.querySelector('.doom-shards')!;
      const shards = [...pieces.querySelectorAll('.doom-shard')];
      observations.impact ||= liveStyle.transform !== 'none';
      observations.liveCrack ||= active && liveStyle.opacity === '1' && getComputedStyle(lines).visibility === 'visible';
      observations.shatter ||= liveStyle.opacity === '0' && getComputedStyle(pieces).visibility === 'visible' &&
        shards.length === 5 && shards.every(shard => getComputedStyle(shard).clipPath.startsWith('polygon') && !!shard.querySelector('.profile-hero') && getComputedStyle(shard).transform !== 'none');
      observations.inert ||= layer.hasAttribute('inert') && layer.getAttribute('aria-hidden') === 'true';
      observations.ids = Math.max(observations.ids, pieces.querySelectorAll('[id]').length);
    };
    requestAnimationFrame(sample);
    return observations;
  });
  const dialog = page.getByRole('dialog', { name: 'Doomsday cinematic' });
  await expect(dialog.getByText('To me, my X-Men!', { exact: true })).toBeVisible({ timeout: 9000 });
  expect(await frames.evaluate(result => result)).toEqual({ liveCrack: true, impact: true, shatter: true, inert: true, ids: 0 });
  await expect(page.locator('.doom-shard')).toHaveCount(0);
  const media = page.locator('[data-doom-audio]');
  await expect(media).toHaveJSProperty('muted', true);
  await expect.poll(() => media.evaluate((el: HTMLAudioElement) => el.duration)).toBeGreaterThan(67);
  expect(scores.size).toBe(1);
  await expect(dialog.getByRole('heading', { name: 'See you in cinemas' })).toBeVisible({ timeout: 42_000 });
  await expect(media).toHaveJSProperty('muted', true);
  await expect(media).toHaveJSProperty('paused', false);
  await expect(dialog.getByRole('button', { name: 'Sound on', exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Replay Doomsday' })).toBeVisible();
});
