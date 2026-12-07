import { expect, test, type Page } from '@playwright/test';

const portrait = (page: Page) => page.getByRole('img', { name: 'Raf Maghari smiling' });
const skip = (page: Page) => page.getByRole('button', { name: 'Skip Doomsday' });
const replay = (page: Page) => page.getByRole('button', { name: 'Replay Doomsday', exact: true });
const cinematic = (page: Page) => page.getByRole('dialog', { name: 'Doomsday cinematic' });

test.use({ storageState: { cookies: [], origins: [] }, colorScheme: 'light', reducedMotion: 'no-preference' });

test('the original portrait is visible before 2 seconds, and Skip goes directly to Doom once', async ({ page }) => {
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
  await expect(skip(page)).toBeHidden();
  await expect(portrait(page)).toBeHidden();
});

test('scroll, pointer and keyboard interaction leave the opening page in place', async ({ page, context }) => {
  for (const action of ['scroll', 'pointer', 'key']) {
    await context.clearCookies();
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(portrait(page)).toBeVisible();
    if (action === 'scroll') await page.evaluate(() => scrollTo(0, 300));
    if (action === 'pointer') await portrait(page).click();
    if (action === 'key') await page.keyboard.press('Tab');
    await expect(page.locator('html')).toHaveAttribute('data-doom-intro', 'cancelled');
    await expect(skip(page)).toBeHidden();
    await expect(portrait(page)).toBeVisible();
    await expect(cinematic(page)).toHaveCount(0);
    await page.evaluate(() => localStorage.clear());
  }
});

test('reduced motion bypasses both the original hero and the cinematic', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(replay(page)).toBeVisible();
  await expect(portrait(page)).toBeHidden();
  await expect(skip(page)).toBeHidden();
  await expect(cinematic(page)).toHaveCount(0);
});
