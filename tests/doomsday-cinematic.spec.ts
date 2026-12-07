import { expect, test, type Page } from '@playwright/test';

const doomButton = (page: Page) => page.getByRole('button', { name: 'Doomsday mode', exact: true });
const emblem = (page: Page) => page.getByRole('button', { name: 'Doomsday Play cinematic', exact: true });
const replayButton = (page: Page) => page.getByRole('button', { name: 'Replay Doomsday', exact: true });
const cinematic = (page: Page) => page.getByRole('dialog', { name: 'Doomsday cinematic' });

async function screenshot(page: Page, name: string) {
  if (process.env.DOOM_SCREENSHOT_DIR) await page.screenshot({ path: `${process.env.DOOM_SCREENSHOT_DIR}/${name}.png` });
}

test.use({ colorScheme: 'light', reducedMotion: 'no-preference' });

test('plays all eight triptychs to the end card, then keeps Doom mode without autoplaying on reload', async ({ page }, testInfo) => {
  const errors: string[] = [];
  const brandAssets = new Set<string>();
  page.on('response', response => {
    const path = new URL(response.url()).pathname;
    if (response.ok() && path.startsWith('/doomsday/ccc/')) brandAssets.add(path);
  });
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(page.getByRole('button', { name: 'Open inventory' })).toBeVisible();
  await expect(cinematic(page)).toHaveCount(0);
  await expect(page.locator('html')).toHaveClass('light');
  await expect(emblem(page)).toBeVisible();
  expect(brandAssets.size).toBe(0);

  await emblem(page).click();
  const dialog = cinematic(page);
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Exit (Esc)' })).toBeFocused();
  const raf = dialog.locator('[data-doom-raf="front"] img');
  await expect(raf).toHaveCount(1);
  await expect(raf).toHaveAttribute('src', '/doomsday/ccc/raf-front.webp');
  await expect.poll(() => [...brandAssets].sort()).toEqual([
    '/doomsday/ccc/lockup-A3-dark.svg', '/doomsday/ccc/raf-front.webp',
  ]);
  expect(await raf.evaluate(async (image: HTMLImageElement) => {
    await image.decode();
    return image.naturalWidth;
  })).toBeGreaterThan(0);
  const landscape = dialog.locator('[data-doom-role="landscape"]');
  await expect(landscape).toBeVisible();
  const terrain = await landscape.evaluate(async element => {
    const layers = [...getComputedStyle(element).backgroundImage.matchAll(/url\("([^\"]+)"\)/g)];
    return Promise.all(layers.map(async ([, url]) => {
      const image = new Image();
      image.src = url;
      await image.decode();
      return new URL(url).pathname;
    }));
  });
  expect(terrain).toEqual([
    '/doomsday/battlefield-ground.svg', '/doomsday/battlefield-ridges.svg', '/doomsday/battlefield-sky.svg',
  ]);
  const frames = await dialog.locator('[data-doomsday-stage]').evaluateHandle(stage => {
    const result = { raf: 0, wrongCast: 0 };
    const sample = () => {
      if (!stage.isConnected) return;
      if (stage.classList.contains('doom-finale') && stage.querySelector('[data-doom-raf]')) result.raf++;
      const group = stage.querySelector('.doom-group-shot');
      if (group && (!group.querySelector('img[data-doom-figure]') || group.querySelectorAll('.doom-flank .char').length !== 24)) result.wrongCast++;
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
    return result;
  });
  const triptych = dialog.locator('[data-doom-role="trip"]');
  const rounds = await triptych.evaluateHandle(element => {
    const groups = new Set<string>();
    new MutationObserver(() => {
      if (element.childElementCount === 3) groups.add(element.textContent ?? '');
    }).observe(element, { childList: true });
    return groups;
  });
  await expect(dialog.getByText('To me, my X-Men!', { exact: true })).toBeVisible();
  await screenshot(page, `cinematic-opening-${testInfo.project.name}`);
  await expect(triptych.getByText('Cyclops', { exact: true })).toBeVisible({ timeout: 7000 });
  await expect.poll(() => triptych.locator('.panel').evaluateAll(panels =>
    panels.length === 3 && panels.every(panel => getComputedStyle(panel).transform === 'none'),
  )).toBe(true);
  await screenshot(page, `cinematic-triptych-${testInfo.project.name}`);
  const cast = dialog.locator('[data-doom-role="cast"] .char');
  await expect(dialog.locator('.doom-finale')).toBeAttached({ timeout: 40000 });
  await expect(cast).toHaveCount(24);
  await screenshot(page, `cinematic-formation-${testInfo.project.name}`);
  const group = dialog.locator('.doom-group-shot');
  const mask = group.locator('img[data-doom-figure]');
  await expect(mask).toBeVisible();
  await expect(mask).toHaveAttribute('src', '/doomsday/mask.svg');
  await mask.evaluate((image: HTMLImageElement) => image.decode());
  await expect(group.locator('.doom-flank .char')).toHaveCount(24);
  await expect(dialog.locator('[data-doom-raf]')).toHaveCount(0);
  const center = await mask.evaluate(element => {
    const figure = element.getBoundingClientRect();
    const stage = element.closest('[data-doomsday-stage]')!.getBoundingClientRect();
    return { x: (figure.x + figure.width / 2 - stage.x) / stage.width, y: (figure.y + figure.height / 2 - stage.y) / stage.height };
  });
  expect(center.x).toBeCloseTo(.5, 2);
  expect(center.y).toBeCloseTo(.5, 2);
  await expect(mask).toHaveCSS('opacity', '1');
  await screenshot(page, `cinematic-group-finale-${testInfo.project.name}`);
  await expect(dialog.getByRole('heading', { name: 'See you in cinemas', exact: true })).toBeVisible({ timeout: 8000 });
  await expect(dialog.locator('.end')).toHaveCSS('opacity', '1');
  await expect(group).toHaveCount(0);
  expect(await frames.evaluate(result => result)).toEqual({ raf: 0, wrongCast: 0 });
  expect(await rounds.evaluate(groups => groups.size)).toBe(8);
  await expect(dialog.getByText(/December 18, 2026/)).toBeVisible();
  await expect(dialog.getByText(/Not affiliated with Marvel Studios/)).toBeVisible();
  await screenshot(page, `cinematic-end-${testInfo.project.name}`);

  await dialog.getByRole('button', { name: 'Back to portfolio' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(emblem(page)).toBeFocused();
  await expect(replayButton(page)).toBeVisible();
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await screenshot(page, `doom-live-${testInfo.project.name}`);
  await page.reload();
  await expect(replayButton(page)).toBeVisible();
  await expect(dialog).toHaveCount(0);
  await expect(doomButton(page)).toHaveAttribute('aria-pressed', 'true');
  expect(errors).toEqual([]);
});

test('Esc and Exit return focus and keep Doom mode; the theme toggle does not replay while active', async ({ page }) => {
  await page.goto('/');
  await doomButton(page).click();
  const dialog = cinematic(page);
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Sound on' })).toBeVisible();
  await expect(page.locator('[data-doom-audio]')).toHaveJSProperty('muted', true);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(doomButton(page)).toBeFocused();
  await doomButton(page).click();
  await expect(dialog).toHaveCount(0);
  await emblem(page).click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(emblem(page)).toBeFocused();
  await replayButton(page).click();
  await dialog.getByRole('button', { name: 'Exit (Esc)' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(replayButton(page)).toBeFocused();
  await expect(page.locator('html')).toHaveClass('doom');
  await page.getByRole('button', { name: 'Dark theme' }).click();
  await expect(page.getByRole('button', { name: 'Open inventory' })).toBeVisible();
  await expect(page.locator('html')).toHaveClass('dark');
});
