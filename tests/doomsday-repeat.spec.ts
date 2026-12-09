import { expect, test, type Page } from './doomsday-season';

const portrait = (page: Page) => page.getByRole('img', { name: 'Raf Maghari smiling' });
const cinematic = (page: Page) => page.getByRole('dialog', { name: 'Doomsday cinematic' });
const skip = (page: Page) => page.getByRole('button', { name: 'Skip Doomsday' });

test.use({ storageState: { cookies: [], origins: [] }, colorScheme: 'light', reducedMotion: 'no-preference' });

async function expectMutedAutoplay(page: Page, openingTheme: 'light' | 'dark') {
  await expect(portrait(page)).toBeVisible();
  await expect(page.locator('html')).toHaveClass(openingTheme);
  await expect(skip(page)).toBeVisible();
  await expect(cinematic(page)).toHaveCount(0);
  await expect(page.locator('.doom-takeover-cracks')).toBeVisible();
  const delay = await page.evaluate(() =>
    performance.getEntriesByName('doom-takeover-start')[0].startTime -
    performance.getEntriesByName('doom-intro-origin')[0].startTime);
  expect(delay).toBeGreaterThanOrEqual(1990);
  await expect(cinematic(page)).toHaveAttribute('data-doom-automatic', '');
  await expect(cinematic(page).getByText('To me, my X-Men!', { exact: true })).toBeVisible({ timeout: 9000 });
  await expect(page.locator('[data-doom-audio]')).toHaveJSProperty('muted', true);
  await expect(page.getByRole('button', { name: "Don't show me again" })).toHaveCount(0);
}

test('a fresh visit and two reloads show the original portfolio, crack, then autoplay', async ({ page }, { project }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expectMutedAutoplay(page, 'light');
  for (let reload = 0; reload < 2; reload++) {
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expectMutedAutoplay(page, 'light');
  }
  const sound = cinematic(page).getByRole('button', { name: 'Sound on' });
  await (project.use.hasTouch ? sound.tap() : sound.click());
  const audio = page.locator('[data-doom-audio]');
  await expect(audio).toHaveJSProperty('muted', false);
  await expect(audio).toHaveJSProperty('paused', false);
});

for (const [key, value, openingTheme] of [
  ['doom-takeover-optout', '1', 'light'],
  ['theme', 'dark', 'dark'],
] as const) {
  test(`saved ${key}=${value} does not bypass the intro`, async ({ page }) => {
    await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [key, value]);
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expectMutedAutoplay(page, openingTheme);
  });
}

test('a section deep link lands on the section without a takeover', async ({ page }) => {
  await page.goto('/#portfolio');
  await expect(page.locator('#portfolio')).toBeInViewport();
  await expect(skip(page)).toBeHidden();
  await expect(page.locator('html')).toHaveAttribute('data-doom-intro', 'cancelled');
  await expect(cinematic(page)).toHaveCount(0);
  expect(await page.evaluate(() => performance.getEntriesByName('doom-intro-origin'))).toHaveLength(0);
});
