import { expect, inventoryButton, test } from './doomsday-season';

test.use({ colorScheme: 'light', reducedMotion: 'reduce' });

test('the saved theme applies before client scripts hydrate', async ({ page }) => {
  const errors: Error[] = [];
  page.on('pageerror', error => errors.push(error));
  await page.addInitScript(() => localStorage.setItem('theme', 'doom'));
  await page.route('**/_next/static/**.js', route => route.abort());
  await page.goto('/#top');
  await expect(page.locator('html')).toHaveClass('doom');
  expect(errors).toEqual([]);
});

test('Doom mode is opt-in, persisted and can be switched back to light or dark', async ({ page }, testInfo) => {
  await page.goto('/#top');
  const root = page.locator('html');
  const themes = page.getByRole('group', { name: 'Site theme' });
  const light = themes.getByRole('button', { name: 'Light theme' });
  const dark = themes.getByRole('button', { name: 'Dark theme' });
  await expect(themes.getByRole('button')).toHaveCount(3);
  await expect(light).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('img', { name: 'Raf Maghari smiling' })).toBeVisible();
  await inventoryButton(page).click();
  const doom = page.getByRole('dialog', { name: 'Inventory.' }).getByRole('button', { name: 'Doom mode' });
  await expect(doom).toHaveAttribute('aria-pressed', 'false');
  await doom.click();
  await expect(doom).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await expect(root).toHaveClass('doom');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(7, 15, 11)');
  await expect(page.getByText('I build thoughtful digital things — even at the end of the world.')).toBeVisible();
  await expect(page.locator('.doom-hero-mask')).toBeVisible();
  await expect(page.getByTestId('portrait')).toHaveCount(0);
  const replay = page.getByRole('button', { name: 'Replay Doomsday', exact: true });
  await expect(replay).toBeVisible();
  await replay.click();
  await expect(page.getByRole('dialog', { name: 'Doomsday cinematic' })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.reload();
  await expect(root).toHaveClass('doom');
  await expect(light).toHaveAttribute('aria-pressed', 'false');
  await expect(dark).toHaveAttribute('aria-pressed', 'false');
  if (process.env.DOOM_SCREENSHOT_DIR) {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${process.env.DOOM_SCREENSHOT_DIR}/doom-${testInfo.project.name}.png` });
  }

  await light.click();
  await expect(root).toHaveClass('light');
  await expect(page.locator('.profile-hero')).toHaveCSS('background-color', 'rgb(238, 233, 223)');
  await expect(page.locator('.battlefield')).toBeHidden();
  await dark.click();
  await expect(root).toHaveClass('dark');
  await expect(page.locator('.profile-hero')).toHaveCSS('background-color', 'rgb(24, 24, 27)');
  await page.reload();
  await expect(dark).toHaveAttribute('aria-pressed', 'true');
});
