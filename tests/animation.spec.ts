import { expect, test } from '@playwright/test';

const films = ['One Love Letter Crashed 45 Million Computers', "Where’s the Broom?", 'The Still Seam'];

test.use({ reducedMotion: 'reduce' });

test('Animation navigation reveals the three selected shorts in order', async ({ page }) => {
  const mediaRequests: string[] = [];
  page.on('request', request => {
    if (request.url().includes('/animation/play/')) mediaRequests.push(request.url());
  });
  await page.goto('/#top');
  await page.getByRole('navigation', { name: 'Quick navigation' }).getByRole('link', { name: 'Animation' }).click();
  await expect(page).toHaveURL(/#animation$/);

  const section = page.getByRole('region', { name: 'Animation', exact: true });
  const cards = section.getByRole('article');
  await expect(cards).toHaveCount(3);
  await expect(cards.getByRole('heading', { level: 3 })).toHaveText(films);
  for (const title of films) {
    const card = section.getByRole('article', { name: title, exact: true });
    await expect(card.getByRole('heading', { name: title })).toBeVisible();
    await expect(card.locator('time')).toHaveText(/^\d+:\d{2}$/);
    await expect(card.locator('video')).toHaveAttribute('preload', 'none');
    await expect(card.locator('video')).not.toHaveAttribute('src');
    await card.getByRole('button', { name: `Play ${title}` }).scrollIntoViewIfNeeded();
    await expect.poll(() => card.locator('img').evaluate((poster: HTMLImageElement) => poster.naturalWidth)).toBeGreaterThan(0);
  }

  const first = cards.first();
  const play = first.getByRole('button', { name: `Play ${films[0]}` });
  await play.hover();
  expect(mediaRequests).toEqual([]);
  await play.focus();
  await page.keyboard.press('Enter');
  const player = first.locator('video');
  await expect(player).toHaveAttribute('controls', '');
  await expect(player).toBeFocused();
  await expect.poll(() => player.evaluate((video: HTMLVideoElement) => ({ muted: video.muted, playing: !video.paused && video.currentTime > 0 }))).toEqual({ muted: false, playing: true });
  expect(mediaRequests.length).toBeGreaterThan(0);
  expect(mediaRequests.every(url => url.endsWith('/iloveyou'))).toBe(true);

  const second = section.getByRole('article', { name: films[1], exact: true });
  await second.getByRole('button', { name: `Play ${films[1]}` }).click();
  await expect.poll(() => second.locator('video').evaluate((video: HTMLVideoElement) => !video.muted && video.currentTime > 0)).toBe(true);
  await expect.poll(() => player.evaluate((video: HTMLVideoElement) => video.paused)).toBe(true);
});

test('Previews stay muted and stop when reduced motion is enabled', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/#animation');
  const card = page.getByRole('article', { name: films[0] });
  const button = card.getByRole('button', { name: `Play ${films[0]}` });
  await button.scrollIntoViewIfNeeded();
  if (await page.evaluate(() => matchMedia('(hover: hover) and (pointer: fine)').matches)) {
    await button.hover();
  }
  const player = card.locator('video');
  await expect.poll(() => player.evaluate((video: HTMLVideoElement) => !video.paused && video.muted)).toBe(true);
  await expect(player).not.toHaveAttribute('controls');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(() => player.evaluate((video: HTMLVideoElement) => video.paused)).toBe(true);
  await expect.poll(() => card.locator('img').evaluate(poster => getComputedStyle(poster).visibility)).toBe('visible');
});

test('Animation MP4s support byte ranges for Safari', async ({ request }) => {
  for (const slug of ['iloveyou', 'wheres-the-broom', 'the-still-seam']) {
    const response = await request.get(`/animation/play/${slug}`, { headers: { Range: 'bytes=0-7' } });
    expect(response.status()).toBe(206);
    expect(response.headers()['content-range']).toMatch(/^bytes 0-7\/\d+$/);
    expect(response.headers()['content-type']).toBe('video/mp4');
    const body = await response.body();
    expect(body).toHaveLength(8);
    expect(body.toString('ascii', 4)).toBe('ftyp');
  }
});

test('A failed animation load keeps the card available for retry', async ({ page }) => {
  await page.route('**/animation/play/wheres-the-broom', route => route.abort());
  await page.goto('/#animation');
  const card = page.getByRole('article', { name: films[1] });
  await card.getByRole('button', { name: `Play ${films[1]}` }).click();
  await expect(card.getByRole('status')).toHaveText('Video unavailable. Try playing again.');
  await expect(card.getByRole('button', { name: `Play ${films[1]}` })).toBeFocused();
});
