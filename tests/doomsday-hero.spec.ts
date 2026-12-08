import { expect, test } from './doomsday-season';

const hero = '.profile-hero';
const identity = '.profile-identity';
const entry = '.doom-entry';

test('Doom leads the hero without a portrait and the fixed nav stays clear', async ({ page }, info) => {
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'no-preference' });
  const portraitRequests: string[] = [];
  const art = new Set<string>();
  page.on('response', response => {
    const match = new URL(response.url()).pathname.match(/\/doomsday\/battlefield-(sky|ridges|ground)\.svg$/);
    if (match && response.ok()) art.add(match[1]);
  });
  page.on('request', request => {
    if (decodeURIComponent(request.url()).includes('/profile/raf.webp')) portraitRequests.push(request.url());
  });
  await page.goto('/', { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  const section = page.locator(hero);
  await expect(section.getByRole('heading', { name: 'Raf Maghari.' })).toBeVisible();
  await expect(section.getByRole('button', { name: 'Open inventory' })).toBeVisible();
  await expect(section.getByRole('button', { name: 'Doomsday Play cinematic' })).toBeVisible();
  await expect(page.getByTestId('portrait')).toHaveCount(0);
  expect(portraitRequests).toEqual([]);
  expect([...art].sort()).toEqual(['ground', 'ridges', 'sky']);
  await expect(section.locator('.battlefield')).toHaveAttribute('aria-hidden', 'true');
  const layout = await section.evaluate((section, { identity, entry }) => ({
    profile: section.querySelector(identity)!.getBoundingClientRect().toJSON(),
    emblem: section.querySelector(entry)!.getBoundingClientRect().toJSON(),
    action: section.querySelector('.doom-entry-action')!.getBoundingClientRect().toJSON(),
    bag: section.querySelector('.inventory-open-button')!.getBoundingClientRect().toJSON(),
    quickNavTop: document.querySelector('.profile-bottom-nav')!.getBoundingClientRect().top,
    overflow: document.documentElement.scrollWidth > innerWidth,
  }), { identity, entry });
  const { width, height } = info.project.use.viewport!;
  expect(layout.emblem.x + layout.emblem.width / 2).toBeCloseTo(width / 2, 0);
  if (width <= 800) {
    expect(layout.profile.y).toBeGreaterThan(layout.emblem.bottom);
    if (width === 390 && height === 844) expect(layout.quickNavTop - layout.bag.bottom).toBeGreaterThanOrEqual(12);
  } else {
    expect(layout.profile.right).toBeLessThan(layout.emblem.x);
  }
  expect(layout.quickNavTop).toBeGreaterThan(layout.action.bottom);
  expect(layout.overflow).toBe(false);
});

test('battlefield motion pauses off-screen and during playback', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const haze = page.locator('.battlefield-haze');
  const mask = page.locator('.doom-entry-mask');
  await expect(haze).toHaveCSS('animation-play-state', 'running');
  await expect(mask).toHaveCSS('animation-name', 'doom-mask-reveal, doom-mask-breathe');
  await expect(mask).toHaveCSS('animation-play-state', 'running');
  await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
  await expect(haze).toHaveCSS('animation-play-state', 'paused');
  await expect(mask).toHaveCSS('animation-play-state', 'paused');
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await expect(haze).toHaveCSS('animation-play-state', 'running');
  await page.getByRole('button', { name: 'Doomsday Play cinematic' }).click();
  await expect(page.getByRole('dialog', { name: 'Doomsday cinematic' })).toBeVisible();
  await expect(haze).toHaveCSS('animation-play-state', 'paused');
  await page.keyboard.press('Escape');
  await expect(haze).toHaveCSS('animation-play-state', 'running');
});

test('with reduced motion, the emblem opens the still without a film', async ({ page }, info) => {
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
  await page.goto('/');
  const button = page.getByRole('button', { name: 'Doomsday Show still frame' });
  await expect(button).toBeVisible();
  for (const layer of ['.doom-entry-mask', '.battlefield-haze', '.battlefield-ridges', '.battlefield-storm-light', '.battlefield-embers g']) {
    await expect(page.locator(layer).first()).toHaveCSS('animation-name', 'none');
  }
  await expect(page.locator(identity)).toHaveCSS('transform', 'none');
  await expect(page.locator('html')).toHaveClass('light');
  await button.click();
  await expect(page.locator('html')).toHaveClass('doom');
  await expect(page.getByText('Reduced motion is on. Showing the Doomsday still.')).toHaveCount(1);
  await expect(page.locator('.doom-entry-mask')).toBeVisible();
  await expect(page.getByRole('dialog', { name: 'Doomsday cinematic' })).toHaveCount(0);
  if (process.env.DOOM_SCREENSHOT_DIR) {
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await page.screenshot({ path: `${process.env.DOOM_SCREENSHOT_DIR}/battlefield-still-${info.project.name}.png` });
  }
});
