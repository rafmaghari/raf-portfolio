import { expect, test } from './doomsday-season';

for (const [mode, label, background] of [
  ['light', 'Light theme', 'rgb(238, 233, 223)'],
  ['dark', 'Dark theme', 'rgb(24, 24, 27)'],
]) {
  test(`${label} cancels a live shatter and returns to the original portfolio`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.addInitScript(() => {
      localStorage.removeItem('doom-takeover-optout');
      localStorage.setItem('theme', 'doom');
    });
    await page.goto('/');
    const root = page.locator('html');
    await expect(root).toHaveClass('doom');
    await page.locator('.doom-takeover[data-shards-ready]').waitFor();
    await expect(page.locator('.theme-switch:visible')).toHaveCount(1);
    const theme = page.getByRole('group', { name: 'Site theme' }).getByRole('button', { name: label });
    await theme.click({ timeout: 1200 });
    await expect(root).toHaveClass(mode);
    await expect(theme).toBeFocused();
    await expect(theme).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.doom-takeover, .doom-shard')).toHaveCount(0);
    await expect(page.locator('.profile-hero')).toHaveCSS('background-color', background);
    await expect(page.getByRole('img', { name: 'Raf Maghari smiling' })).toBeVisible();
    await expect(page.locator('.battlefield')).toBeHidden();
    await expect(page.locator('[data-doom-audio]')).toHaveJSProperty('paused', true);
    // The interrupted animation cannot hand off to the film; the preference survives.
    await page.waitForTimeout(1500);
    await expect(page.getByRole('dialog', { name: 'Doomsday cinematic' })).toHaveCount(0);
    expect(await root.evaluate(() => localStorage.getItem('theme'))).toBe(mode);
  });
}

test('the sun/moon pill works before hydration without arming the takeover again', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('doom-takeover-optout'));
  await page.route('**/_next/static/**.js', route => route.abort());
  await page.goto('/');
  const group = page.getByRole('group', { name: 'Site theme' });
  await expect(group.getByRole('button')).toHaveCount(3);
  await group.getByRole('button', { name: 'Dark theme' }).click();
  await expect(page.locator('html')).toHaveClass('dark');
  await expect(page.locator('html')).toHaveAttribute('data-doom-intro', 'cancelled');
  await expect(page.locator('.battlefield')).toBeHidden();
  await expect(page.locator('.doom-intro-skip')).toBeHidden();
  expect(await page.evaluate(() => localStorage.getItem('theme'))).toBe('dark');
});
