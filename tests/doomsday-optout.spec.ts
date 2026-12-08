import { expect, test, seasonDate, type Page } from './doomsday-season';

const optOut = (page: Page) => page.getByRole('button', { name: "Don't show me again", exact: true });
const film = (page: Page) => page.getByRole('dialog', { name: 'Doomsday cinematic' });
const replay = (page: Page) => page.getByRole('button', { name: 'Replay Doomsday', exact: true });

test.use({ storageState: { cookies: [], origins: [] }, colorScheme: 'light', reducedMotion: 'no-preference' });

test('keyboard opt-out during the crack ends it and suppresses automatic entry across reloads, but leaves Replay', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const skip = page.getByRole('button', { name: 'Skip Doomsday' });
  await expect(skip).toBeVisible();
  const pending = await skip.boundingBox();
  await expect(optOut(page)).toBeVisible();
  await expect(skip).toBeFocused();
  expect((await skip.boundingBox())?.x).toBe(pending?.x);
  await page.keyboard.press('Tab');
  await expect(optOut(page)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(film(page)).toHaveCount(0);
  await expect(page.locator('.doom-takeover')).toHaveCount(0);
  await expect(replay(page)).toBeVisible();
  await expect(page.locator('[data-doom-audio]')).toHaveJSProperty('paused', true);
  expect(await page.evaluate(() => localStorage.getItem('doom-takeover-optout'))).toBe('1');
  await page.clock.install({ time: seasonDate });
  await page.reload();
  await expect(page.getByRole('button', { name: 'Skip Doomsday' })).toBeHidden();
  await expect(replay(page)).toBeVisible();
  await page.clock.fastForward(4000);
  await expect(page.locator('.doom-takeover')).toHaveCount(0);
  await expect(film(page)).toHaveCount(0);
  await replay(page).click();
  await expect(page.locator('.doom-takeover-cracks')).toBeVisible();
  await expect(film(page)).toBeVisible();
  await expect(film(page)).not.toHaveAttribute('data-doom-automatic');
  await expect(optOut(page)).toBeHidden();
});

test('a saved Doom battlefield cracks on each visit even with the legacy once-only key', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('theme', 'doom');
    localStorage.setItem('doom-intro-seen', '1');
  });
  await page.goto('/');
  await expect(replay(page)).toBeVisible();
  await expect(page.locator('.doom-shard .battlefield').first()).toBeAttached();
  await expect(film(page)).toHaveAttribute('data-doom-automatic', '');
  await page.keyboard.press('Escape');
  await expect(film(page)).toHaveCount(0);
  await page.reload();
  await expect(film(page)).toHaveAttribute('data-doom-automatic', '');
  await film(page).getByRole('button', { name: "Don't show me again" }).click();
  await expect(film(page)).toHaveCount(0);
  await expect(replay(page)).toBeFocused();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Skip Doomsday' })).toBeHidden();
  await expect(replay(page)).toBeVisible();
});
