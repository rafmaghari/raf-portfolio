import { expect, test } from './doomsday-season';

test.use({ storageState: { cookies: [], origins: [] }, colorScheme: 'light', reducedMotion: 'no-preference' });

test('the green wash moves across the original portfolio before the muted film plays itself', async ({ page }) => {
  test.setTimeout(55_000);
  const scores = new Set<string>();
  page.on('request', request => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith('/doomsday/score.')) scores.add(path);
  });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('img', { name: 'Raf Maghari smiling' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-doom-intro', 'pending');
  expect(scores.size).toBe(0);
  const takeover = page.locator('.doom-takeover');
  await takeover.waitFor();
  const frames = await takeover.evaluateHandle(layer => {
    const snapshots = new Map<string, { y: number; land: number; mask: number; opening: boolean }>();
    let presence: Animation | undefined;
    const sample = () => {
      if (!layer.isConnected) return;
      requestAnimationFrame(sample);
      presence ??= layer.getAnimations().find(animation => animation instanceof CSSAnimation && animation.animationName === 'doom-takeover-presence');
      const elapsed = presence?.currentTime;
      if (typeof elapsed !== 'number') return;
      const name = elapsed < 700 ? 'early' : elapsed >= 1650 && elapsed < 1950 ? 'middle' : elapsed >= 3050 ? 'late' : null;
      if (name && !snapshots.has(name)) {
        const wash = getComputedStyle(layer, '::before');
        snapshots.set(name, {
          y: new DOMMatrixReadOnly(wash.transform === 'none' ? undefined : wash.transform).m42 / layer.clientHeight,
          land: Number(getComputedStyle(layer.querySelector('.doom-takeover-landscape')!).opacity),
          mask: Number(getComputedStyle(layer.querySelector('.doom-takeover-mask')!).opacity),
          opening: document.documentElement.hasAttribute('data-doom-opening'),
        });
      }
    };
    requestAnimationFrame(sample);
    return snapshots;
  });
  await expect(page.getByRole('button', { name: 'Sound on', exact: true })).toBeVisible();
  const dialog = page.getByRole('dialog', { name: 'Doomsday cinematic' });
  await expect(dialog.getByText('To me, my X-Men!', { exact: true })).toBeVisible({ timeout: 10_000 });
  const beats = await frames.evaluate(snapshots => Object.fromEntries(snapshots));
  expect(beats.early.y).toBeGreaterThan(.6);
  expect(beats.early.land).toBeLessThan(.1);
  expect(beats.early.mask).toBeLessThan(.04);
  expect(beats.middle.y).toBeLessThan(.2);
  expect(beats.middle.y).toBeGreaterThan(beats.late.y + .18);
  expect(beats.middle.land).toBeGreaterThan(beats.early.land);
  expect(beats.late.land).toBeGreaterThan(.9);
  expect(beats.late.mask).toBeGreaterThan(.8);
  expect([beats.early, beats.middle, beats.late].every(frame => frame.opening)).toBe(true);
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
