import { expect, test, type Page } from './doomsday-season';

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
  await expect(raf).toHaveAttribute('src', '/doomsday/ccc/raf-arnis.webp');
  await expect.poll(() => [...brandAssets].sort()).toEqual([
    '/doomsday/ccc/lockup-A3-dark.svg', '/doomsday/ccc/raf-arnis.webp',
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
    const result = { raf: 0, darkest: 0, greenAfterDark: 0, trembled: false, revealFrames: 0, movedCast: 0 };
    const cast = stage.querySelector('[data-doom-role="cast"]')!;
    const landscape = stage.querySelector('[data-doom-role="landscape"]')!;
    const dim = stage.querySelector('.film-dim');
    const bounds = (hero: Element) => {
      const { x, y, width, height } = hero.getBoundingClientRect();
      return [x, y, width, height];
    };
    const formation = new Map<Element, number[]>();
    const sample = () => {
      if (!stage.isConnected) return;
      requestAnimationFrame(sample);
      if (!stage.classList.contains('doom-finale')) return;
      if (stage.querySelector('[data-doom-raf]')) result.raf++;
      const heroes = [...cast.querySelectorAll('.char')];
      if (!stage.querySelector('img[data-doom-figure]')) {
        if (dim) result.darkest = Math.max(result.darkest, Number(getComputedStyle(dim).opacity));
        if (result.darkest >= .75) result.greenAfterDark = Math.max(result.greenAfterDark, Number(getComputedStyle(landscape, '::after').opacity));
        if (heroes.length === 24 && !cast.getAnimations({ subtree: true }).some(a => a.playState === 'running')) {
          heroes.forEach(hero => formation.set(hero, bounds(hero)));
        }
        return;
      }
      result.revealFrames++;
      if (getComputedStyle(landscape).transform !== 'none') result.trembled = true;
      if (formation.size !== 24 || heroes.length !== 24 || heroes.some(hero => {
        const original = formation.get(hero);
        return !original || bounds(hero).some((value, i) => Math.abs(value - original[i]) > .01);
      })) result.movedCast++;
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
  const [left, middle, right] = await triptych.locator('.panel').evaluateAll(panels =>
    panels.map(panel => getComputedStyle(panel.querySelector('.panel-art') ?? panel).clipPath),
  );
  await screenshot(page, `cinematic-triptych-${testInfo.project.name}`);
  const cast = dialog.locator('[data-doom-role="cast"] .char');
  await expect(dialog.locator('.doom-finale')).toBeAttached({ timeout: 40000 });
  await expect(cast).toHaveCount(24);
  await expect.poll(() => cast.evaluateAll(heroes => heroes.every(hero => !hero.getAnimations().some(a => a.playState === 'running')))).toBe(true);
  await screenshot(page, `cinematic-formation-${testInfo.project.name}`);
  const mask = dialog.locator('img[data-doom-figure]');
  await expect(mask).toBeVisible();
  await expect(mask).toHaveAttribute('src', '/doomsday/mask.svg');
  await mask.evaluate((image: HTMLImageElement) => image.decode());
  await expect(cast).toHaveCount(24);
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
  const endCard = dialog.locator('.end');
  await expect(endCard).toHaveCSS('opacity', '1');
  await expect.soft(endCard).toHaveCSS('backdrop-filter', /^blur\([1-3](?:\.\d+)?px\)$/);
  await expect.soft(mask).toBeVisible();
  await expect.soft(mask).toHaveCSS('opacity', '1', { timeout: 1000 });
  await expect.soft(cast).toHaveCount(24, { timeout: 1000 });
  const observed = await frames.evaluate(result => result);
  expect.soft(observed.darkest, 'the scene dims before the reveal').toBeGreaterThanOrEqual(.75);
  expect.soft(observed.greenAfterDark, 'the green glow rises after the dark beat, before Doom enters').toBeGreaterThan(.15);
  expect.soft(observed.trembled, 'the background trembles while the formation holds').toBe(true);
  expect(observed.revealFrames).toBeGreaterThan(0);
  expect.soft(observed.raf, 'Raf stays out of the finale').toBe(0);
  expect.soft(observed.movedCast, 'all 24 heroes keep the same nodes and bounds throughout Doom’s reveal').toBe(0);
  for (const [path, top, bottom] of [[left, 1, 2], [middle, 0, 3], [middle, 1, 2], [right, 0, 3]] as const) {
    const vertices = path.startsWith('polygon(') ? path.slice(8, -1).split(',').map(point => point.trim().replace(/\s+\S+$/, '')) : [];
    expect.soft(vertices, 'showcase uses four-corner panel cuts').toHaveLength(4);
    expect.soft(vertices[top], 'a showcase seam changes horizontal position from top to bottom').not.toBe(vertices[bottom]);
  }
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

test('reducing motion during the dark beat keeps the reveal fade and disables the tremble', async ({ page }) => {
  await page.goto('/');
  await emblem(page).click();
  const dialog = cinematic(page);
  await expect(dialog.locator('.doom-dim')).toBeAttached({ timeout: 40000 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(dialog).toBeVisible();
  const landscape = dialog.locator('[data-doom-role="landscape"]');
  const mask = dialog.locator('img[data-doom-figure]');
  await expect(mask).toBeAttached();
  await expect(landscape).toHaveCSS('animation-name', 'none');
  await expect(mask).toHaveCSS('animation-name', 'doomsday-mask-in');
  await expect(mask).toHaveCSS('opacity', '1');
  await expect(dialog.getByRole('heading', { name: 'See you in cinemas', exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: 'Replay', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('status').filter({ hasText: 'Showing the Doomsday still.' })).toBeVisible();
  await expect(page.locator('[data-doom-audio]')).toHaveJSProperty('paused', true);
});

test('first manual play seeks to the film with an AAC response that has no byte-range support', async ({ page }) => {
  await page.route('**/doomsday/score.m4a', async route => {
    const response = await route.fetch({ headers: { range: '' } });
    await route.fulfill({ response, headers: { 'content-type': 'audio/mp4' } });
  });
  await page.addInitScript(() => {
    const canPlayType = HTMLMediaElement.prototype.canPlayType;
    HTMLMediaElement.prototype.canPlayType = function (type) {
      return type.includes('opus') ? '' : canPlayType.call(this, type);
    };
  });
  await page.goto('/');
  const score = page.waitForResponse('**/doomsday/score.m4a');
  await emblem(page).click();
  const dialog = cinematic(page);
  await expect(dialog.getByRole('button', { name: 'Sound on' })).toBeVisible();
  expect((await score).status()).toBe(200);
  const audio = page.locator('[data-doom-audio]');
  await expect(audio).toHaveJSProperty('muted', true);
  await dialog.getByRole('button', { name: 'Sound on' }).click();
  await expect(audio).toHaveJSProperty('muted', false);
  await expect.poll(() => audio.evaluate((element: HTMLAudioElement) =>
    element.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && !element.seeking && !element.paused ? element.currentTime : 0,
  ), { timeout: 2500 }).toBeGreaterThanOrEqual(3.6);
  await page.keyboard.press('Escape');
  await expect(audio).toHaveJSProperty('paused', true);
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
