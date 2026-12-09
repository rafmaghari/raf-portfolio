import { expect, test, type Page } from './doomsday-season';

const shortcut = (page: Page) => page.getByRole('button', { name: 'Start Doomsday', exact: true });

test('the mask in the theme pill starts a manual takeover and returns focus on Skip', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/#top');
  const pill = page.getByRole('group', { name: 'Site theme' });
  await expect(pill.getByRole('button')).toHaveCount(3);
  const box = await shortcut(page).boundingBox();
  expect(box?.width).toBe(44);
  expect(box?.height).toBe(44);
  await shortcut(page).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.doom-takeover')).toBeVisible({ timeout: 1000 });
  await expect(shortcut(page)).toBeDisabled();
  await page.getByRole('button', { name: 'Skip Doomsday' }).click();
  await expect(shortcut(page)).toBeFocused();
  await expect(page.locator('.doom-takeover')).toHaveCount(0);
});

test('the cutoff hides the shortcut from first paint', async ({ page }) => {
  await page.addInitScript(() => { Date.now = () => Date.parse('2026-12-23T16:00:00Z'); });
  await page.route('**/_next/static/**.js', route => route.abort());
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-doom-retired', '');
  await expect(page.getByRole('group', { name: 'Site theme' }).getByRole('button')).toHaveCount(2);
  await expect(shortcut(page)).toBeHidden();
});

test('shortcut uses the reduced-motion still without requesting audio', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const requests: string[] = [];
  page.on('request', request => { if (request.url().includes('/doomsday/score.')) requests.push(request.url()); });
  await page.goto('/#top');
  await shortcut(page).click({ timeout: 3000 });
  await expect(page.getByRole('status').filter({ hasText: 'Showing the Doomsday still' })).toHaveCount(1);
  await expect(shortcut(page)).toBeFocused();
  expect(requests).toEqual([]);
});

const spots = [
  ['.site-header', 'loki'], ['#skills', 'shuri'], ['#portfolio', 'thor'],
  ['#experience', 'the-thing'], ['#experience', 'invisible-woman'], ['#contact', 'namor'],
] as const;

test('Light and Dark keep their original content without requesting cameo art', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', request => { if (request.url().includes('/doomsday/cameos/')) requests.push(request.url()); });
  await page.goto('/#top');
  for (const [mode, label] of [['light', 'Light theme'], ['dark', 'Dark theme']]) {
    await page.getByRole('button', { name: label, exact: true }).click();
    await expect(page.locator('html')).toHaveClass(mode);
    await page.locator('#contact h2').scrollIntoViewIfNeeded();
    await expect(page.locator('[data-doom-cameo]:visible')).toHaveCount(0);
    await page.locator('.site-header a').first().scrollIntoViewIfNeeded();
  }
  expect(requests).toEqual([]);
});

test('six non-interactive cameos are revealed in their local lanes, with static reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => localStorage.setItem('theme', 'doom'));
  await page.goto('/#top');
  for (const [section, character] of spots) {
    const cameo = page.locator(`${section} [data-doom-cameo="${character}"]`);
    await expect(cameo).toBeVisible();
    await cameo.scrollIntoViewIfNeeded();
    await expect(cameo).toHaveAttribute('data-seen', '');
    await expect(cameo).toHaveAttribute('aria-hidden', 'true');
    await expect(cameo).toHaveCSS('pointer-events', 'none');
    const fits = await cameo.evaluate(slot => {
      const bounds = slot.getBoundingClientRect();
      const collides = [...slot.closest('nav,section')!.querySelectorAll('h2,h3,p,button,a,input,textarea')].some(el => {
        const box = el.getBoundingClientRect();
        return box.width && box.height && bounds.left < box.right && bounds.right > box.left && bounds.top < box.bottom && bounds.bottom > box.top;
      });
      return bounds.left >= 0 && bounds.right <= innerWidth && !collides && slot.getAnimations({ subtree: true }).length === 0;
    });
    expect(fits, character).toBe(true);
  }
});
