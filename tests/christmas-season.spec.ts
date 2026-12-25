import { expect, test, type Page } from '@playwright/test';
import { setBrowserDate } from './doomsday-season';

// Source: the approved Christmas plan. Bethlehem night shows from December 1 to January 6
// in Manila every year, puts the birth of Christ in place of the photo, and leaves Doom mode alone.
const christmasDay = new Date('2026-12-25T04:00:00Z');
const html = (page: Page) => page.locator('html');
const nativity = (page: Page) => page.getByRole('img', { name: /newborn Jesus in the manger/ });
const photo = (page: Page) => page.getByRole('img', { name: 'Raf Maghari smiling' });

test.use({ storageState: { cookies: [], origins: [] }, colorScheme: 'light', reducedMotion: 'reduce' });

for (const { date, on, edge } of [
  { date: '2026-12-23T15:59:59Z', on: false, edge: 'the last second of Doomsday in 2026' },
  { date: '2026-12-23T16:00:00Z', on: true, edge: 'the Doomsday cutoff in 2026' },
  { date: '2027-01-06T15:59:59Z', on: true, edge: 'the last second of January 6, 2027' },
  { date: '2027-01-06T16:00:00Z', on: false, edge: 'January 7, 2027' },
  { date: '2027-11-30T15:59:59Z', on: false, edge: 'the last second of November 2027' },
  { date: '2027-11-30T16:00:00Z', on: true, edge: 'December 1, 2027' },
  { date: '2028-01-06T15:59:59Z', on: true, edge: 'the last second of January 6, 2028' },
  { date: '2028-01-06T16:00:00Z', on: false, edge: 'January 7, 2028' },
]) {
  test(`before hydration the look is ${on ? 'on' : 'off'} at ${edge}`, async ({ page }) => {
    await setBrowserDate(page, new Date(date));
    // Without the app's scripts, only what the first paint already had can show.
    await page.route('**/_next/static/**/*.js', route => route.abort());
    const photos: string[] = [];
    page.on('request', request => { if (request.url().includes('/profile/raf.webp')) photos.push(request.url()); });
    await page.goto('/#top', { waitUntil: 'load' });
    await expect(nativity(page)).toBeVisible({ visible: on });
    await expect(photo(page)).toBeVisible({ visible: !on });
    await expect(page.getByText("Merry Christmas! I'm")).toBeVisible({ visible: on });
    await expect(page.getByText('“For unto you is born this day in the city of David a Saviour, which is Christ the Lord.”')).toBeVisible({ visible: on });
    await expect(page.getByText('Luke 2:11')).toBeVisible({ visible: on });
    await expect(page.getByText('Christ is born.')).toBeVisible({ visible: on });
    expect(photos.length > 0).toBe(!on);
  });
}

test('the bottom menu clears the baby Jesus and nothing scrolls sideways', async ({ page }) => {
  await setBrowserDate(page, christmasDay);
  await page.goto('/');
  for (const [width, height] of [
    [360, 740], [360, 640], [375, 553], [390, 664], [390, 844], [430, 932], [768, 1024], [820, 1180],
    [1024, 768], [1280, 600], [1280, 720], [1366, 640], [1440, 900], [1920, 1080], [2560, 1080],
  ]) {
    await page.setViewportSize({ width, height });
    const { baby, menu, sideways } = await page.evaluate(() => {
      const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect().toJSON() as DOMRect;
      return { baby: box('.bethlehem-baby'), menu: box('.profile-bottom-nav'), sideways: document.documentElement.scrollWidth - innerWidth };
    });
    expect.soft(baby.width, `${width}x${height}`).toBeGreaterThan(25);
    expect.soft(baby.bottom <= menu.top || baby.left >= menu.right, `${width}x${height}: baby ends at ${baby.bottom}, menu starts at ${menu.top}`).toBe(true);
    expect.soft(sideways, `${width}x${height}`).toBeLessThanOrEqual(0);
  }
});

test('scenery never takes a tap and the inventory keeps the portrait', async ({ page }) => {
  await setBrowserDate(page, christmasDay);
  await page.goto('/');
  const hit = await page.locator('.bethlehem-baby').evaluate(baby => {
    const { x, y, width, height } = baby.getBoundingClientRect();
    return Boolean(document.elementFromPoint(x + width / 2, y + height / 2)?.closest('.bethlehem'));
  });
  expect(hit).toBe(false);
  await page.getByRole('button', { name: 'Open inventory' }).click();
  await expect(page.getByRole('dialog', { name: 'Inventory' }).getByRole('img', { name: 'Raf Maghari smiling' })).toBeVisible();
});

test('Doom mode looks the same on Christmas Day as outside the season', async ({ page, browser }) => {
  const look = async (target: Page, date: Date) => {
    await target.addInitScript(() => localStorage.setItem('theme', 'doom'));
    await setBrowserDate(target, date);
    await target.goto('/#top');
    await expect(html(target)).toHaveClass('doom');
    return target.evaluate(() => ['body', 'footer', '#skills', '#contact', '.site-header', '.section-label', '.button-primary', '.profile-hero', '.profile-hero-inner', '.profile-intro', '.inventory-anchor', '.profile-bottom-nav-highlight', '.selected-card button'].map(selector => {
      const element = document.querySelector<HTMLElement>(selector)!;
      const { color, backgroundColor, backgroundImage, display, padding } = getComputedStyle(element);
      return { selector, color, backgroundColor, backgroundImage, display, padding, height: element.offsetHeight, text: selector === '.profile-intro' && element.innerText };
    }));
  };
  const inSeason = await look(page, christmasDay);
  await expect(nativity(page)).toBeHidden();
  await expect(page.getByText('Christ is born.')).toBeHidden();
  const other = await browser.newContext({ viewport: page.viewportSize(), reducedMotion: 'reduce', baseURL: test.info().project.use.baseURL });
  expect(inSeason).toEqual(await look(await other.newPage(), new Date('2027-02-01T04:00:00Z')));
  await other.close();
});

test.describe('motion', () => {
  const states = (page: Page) => page.locator('.bethlehem').evaluate(scene => {
    const properties = ['offset', 'computedOffset', 'easing', 'composite'];
    const running = scene.getAnimations({ subtree: true });
    return {
      count: running.length,
      playing: running.filter(animation => animation.playState === 'running').length,
      animated: [...new Set(running.flatMap(animation => (animation.effect as KeyframeEffect).getKeyframes().flatMap(Object.keys)))].filter(key => !properties.includes(key)).sort(),
    };
  });

  test('moves only by transform and opacity, and pauses off screen, behind a dialog and in a hidden tab', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'no-preference' });
    await setBrowserDate(page, christmasDay);
    await page.goto('/');
    // Four groups of stars, the light around Jesus and the star of Bethlehem.
    await expect.poll(() => states(page)).toEqual({ count: 6, playing: 6, animated: ['opacity', 'transform'] });
    await page.getByRole('button', { name: 'Open inventory' }).click();
    await expect.poll(async () => (await states(page)).playing).toBe(0);
    await page.keyboard.press('Escape');
    await expect.poll(async () => (await states(page)).playing).toBe(6);
    await page.locator('#contact').scrollIntoViewIfNeeded();
    await expect.poll(async () => (await states(page)).playing).toBe(0);
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await expect.poll(async () => (await states(page)).playing).toBe(6);
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await expect.poll(async () => (await states(page)).playing).toBe(0);
  });

  test('is still under reduced motion', async ({ page }) => {
    await setBrowserDate(page, christmasDay);
    await page.goto('/');
    await expect(nativity(page)).toBeVisible();
    expect((await states(page)).count).toBe(0);
  });
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`every line of text meets 4.5:1 against what is painted behind it in ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await setBrowserDate(page, christmasDay);
    await page.goto('/');
    await expect(html(page)).toHaveClass(colorScheme);
    // Sections fade in once seen, so each has to settle while it is on screen.
    for (const section of await page.locator('main section, footer').all()) {
      await section.scrollIntoViewIfNeeded();
      await expect.poll(() => section.evaluate(root => [...root.querySelectorAll('[style*="opacity"]')]
        .every(element => element.closest('[inert]') || getComputedStyle(element).opacity === '1'))).toBe(true);
    }
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));

    // Keep each line's colour and place, then photograph the page with only the text taken away.
    const lines = await page.evaluate(() => {
      const found: { text: string; color: string; x: number; y: number; width: number; height: number; menu: boolean }[] = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const parent = walker.currentNode.parentElement!;
        if (!walker.currentNode.textContent!.trim() || parent.closest('[inert], .sr-only, script, style, audio') || !parent.checkVisibility()) continue;
        const range = document.createRange();
        range.selectNodeContents(walker.currentNode);
        // A truncated line is laid out past the edge that clips it.
        const clip = getComputedStyle(parent).textOverflow === 'ellipsis' ? parent.getBoundingClientRect().right : Infinity;
        for (const { x, y, width: full, height } of range.getClientRects()) {
          const width = Math.min(full, clip - x);
          if (width > 4) found.push({ text: walker.currentNode.textContent!.trim().slice(0, 40), color: getComputedStyle(parent).color, x, y, width, height, menu: Boolean(parent.closest('.profile-bottom-nav')) });
        }
      }
      return found;
    });
    expect(lines.length).toBeGreaterThan(40);
    await page.addStyleTag({ content: '*, *::before, *::after { -webkit-text-fill-color: transparent !important; text-decoration-color: transparent !important; transition: none !important; }' });
    const photograph = async (selector: string, visibility: string) => {
      await page.locator(selector).evaluate((element, value) => { (element as HTMLElement).style.visibility = value; }, visibility);
      return (await page.screenshot({ fullPage: true, scale: 'css' })).toString('base64');
    };
    const withMenu = await page.screenshot({ scale: 'css' }).then(image => image.toString('base64'));
    const withoutMenu = await photograph('.profile-bottom-nav', 'hidden');
    const failures = await page.evaluate(async ({ lines, withMenu, withoutMenu }) => {
      const pixels = async (source: string) => {
        const image = new Image();
        image.src = `data:image/png;base64,${source}`;
        await image.decode();
        const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height });
        const context = canvas.getContext('2d', { willReadFrequently: true })!;
        context.drawImage(image, 0, 0);
        return context;
      };
      const luminance = (channels: number[]) => channels.slice(0, 3)
        .map(value => value / 255).map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4)
        .reduce((sum, value, index) => sum + value * [.2126, .7152, .0722][index], 0);
      const [menu, rest] = [await pixels(withMenu), await pixels(withoutMenu)];
      return lines.flatMap(line => {
        const [red, green, blue, alpha = 1] = line.color.match(/[\d.]+/g)!.map(Number);
        const { data } = (line.menu ? menu : rest).getImageData(line.x, line.y, Math.ceil(line.width), Math.ceil(line.height));
        const ratios: number[] = [];
        for (let at = 0; at < data.length; at += 4 * 7) {
          const behind = [data[at], data[at + 1], data[at + 2]];
          const ink = [red, green, blue].map((value, index) => value * alpha + behind[index] * (1 - alpha));
          const [a, b] = [luminance(ink), luminance(behind)];
          ratios.push((Math.max(a, b) + .05) / (Math.min(a, b) + .05));
        }
        // The darkest or lightest 3% may be a neighbouring underline or rounded edge.
        const ratio = ratios.sort((a, b) => a - b)[Math.floor(ratios.length * .03)];
        return ratio < 4.5 ? [`${line.text}: ${ratio.toFixed(2)} (${line.color})`] : [];
      });
    }, { lines, withMenu, withoutMenu });
    expect(failures).toEqual([]);
  });
}
