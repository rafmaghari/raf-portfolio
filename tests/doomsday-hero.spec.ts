import { expect, test } from '@playwright/test';

const hero = '.profile-hero';
const identity = '.profile-identity';
const entry = '.doom-entry';

test('the portrait and details move left together as the emblem enters', async ({ page }, info) => {
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'no-preference' });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => document.fonts.ready);
  const frames = await page.locator(hero).evaluate((section, { identity, entry }) => {
    const profile = section.querySelector<HTMLElement>(identity)!;
    const emblem = section.querySelector<HTMLElement>(entry)!;
    const photo = profile.querySelector('.portrait')!;
    const title = profile.querySelector('h1')!;
    // Restart and pin the authored CSS timeline, independent of load speed.
    profile.style.animationName = emblem.style.animationName = 'none';
    profile.getAnimations();
    emblem.getAnimations();
    profile.style.removeProperty('animation-name');
    emblem.style.removeProperty('animation-name');
    const push = profile.getAnimations().find(a => (a as CSSAnimation).animationName === 'profile-push')!;
    const reveal = emblem.getAnimations().find(a => (a as CSSAnimation).animationName === 'doom-entry-reveal')!;
    for (const animation of [push, reveal]) { animation.pause(); animation.currentTime = 0; }
    const first = { photo: photo.getBoundingClientRect().x, title: title.getBoundingClientRect().x, opacity: getComputedStyle(emblem).opacity };
    push.finish();
    reveal.finish();
    return {
      first,
      photo: photo.getBoundingClientRect().toJSON(),
      radius: getComputedStyle(photo).borderRadius,
      quickNavTop: document.querySelector('.profile-bottom-nav')!.getBoundingClientRect().top,
      title: title.getBoundingClientRect().toJSON(),
      profile: profile.getBoundingClientRect().toJSON(),
      emblem: emblem.getBoundingClientRect().toJSON(),
      opacity: getComputedStyle(emblem).opacity,
      overflow: document.documentElement.scrollWidth > innerWidth,
    };
  }, { identity, entry });
  const { width, height } = info.project.use.viewport!;
  const mobile = width <= 700;
  expect(frames.photo.width).toBeCloseTo(frames.photo.height);
  expect(frames.radius).toBe('50%');
  expect(frames.first.opacity).toBe('0');
  expect(frames.opacity).toBe('1');
  expect(frames.first.photo - frames.photo.x).toBeGreaterThan(10);
  expect(frames.first.title - frames.title.x).toBeCloseTo(frames.first.photo - frames.photo.x);
  expect(frames.photo.x).toBeCloseTo(frames.profile.x);
  if (mobile) {
    expect(frames.title.x).toBeCloseTo(frames.photo.x);
    expect(frames.title.y).toBeGreaterThan(frames.photo.bottom);
    expect(frames.emblem.y).toBeGreaterThan(frames.profile.bottom);
    if (width === 390 && height === 844) expect(frames.quickNavTop - frames.emblem.bottom).toBeGreaterThanOrEqual(12);
  } else {
    expect(frames.title.x).toBeGreaterThan(frames.photo.right);
    expect(frames.emblem.x).toBeGreaterThan(frames.profile.right);
  }
  expect(frames.overflow).toBe(false);
  await expect(page.getByRole('button', { name: 'Doomsday Play cinematic' })).toBeVisible();
});

test('with reduced motion, the split is already visible and the emblem opens the still without a film', async ({ page }, info) => {
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
  await page.goto('/');
  const button = page.getByRole('button', { name: 'Doomsday Show still frame' });
  await expect(button).toBeVisible();
  await expect(button).toHaveCSS('animation-name', 'none');
  await expect(page.locator(identity)).toHaveCSS('transform', 'none');
  expect(await button.evaluate(element => getComputedStyle(element, '::after').animationName)).toBe('none');
  await expect(page.locator('html')).toHaveClass('light');
  await button.click();
  await expect(page.locator('html')).toHaveClass('doom');
  await expect(page.getByText('Reduced motion is on. Showing the Doomsday still.')).toHaveCount(1);
  await expect(page.locator('.doom-hero-scene')).toBeVisible();
  await expect(page.getByRole('dialog', { name: 'Doomsday cinematic' })).toHaveCount(0);
  if (process.env.DOOM_SCREENSHOT_DIR) {
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await page.screenshot({ path: `${process.env.DOOM_SCREENSHOT_DIR}/split-still-${info.project.name}.png` });
  }
});
