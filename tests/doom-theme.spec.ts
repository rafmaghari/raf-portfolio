import { expect, test } from '@playwright/test';

test.use({ colorScheme: 'light', reducedMotion: 'reduce' });

test('Doom mode is opt-in, persisted and can be switched back to light or dark', async ({ page }) => {
  await page.goto('/');
  const root = page.locator('html');
  const themes = page.getByRole('group', { name: 'Site theme' });
  const light = themes.getByRole('button', { name: 'Light theme' });
  const dark = themes.getByRole('button', { name: 'Dark theme' });
  const doom = themes.getByRole('button', { name: 'Doomsday mode' });

  await expect(light).toHaveAttribute('aria-pressed', 'true');
  await expect(doom).toHaveAttribute('aria-pressed', 'false');
  await doom.click();
  await expect(root).toHaveClass('doom');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(7, 15, 11)');
  await page.reload();
  await expect(doom).toHaveAttribute('aria-pressed', 'true');

  await light.click();
  await expect(root).toHaveClass('light');
  await dark.click();
  await expect(root).toHaveClass('dark');
  await page.reload();
  await expect(dark).toHaveAttribute('aria-pressed', 'true');
});
