import { expect, test } from './doomsday-season';

for (const savedOff of [false, true]) {
  test(`explicit Start ${savedOff ? 'honors saved Sound off' : 'plays sound on a fresh visit'}`, async ({ page }, testInfo) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.addInitScript(off => {
      localStorage.setItem('doom-takeover-optout', '1');
      if (off) localStorage.setItem('doom-sound', 'off');
      else localStorage.removeItem('doom-sound');
    }, savedOff);
    await page.goto('/');
    const start = page.getByRole('button', { name: 'Start Doomsday', exact: true });
    if (testInfo.project.use.hasTouch) await start.tap();
    else await start.click();
    await expect(page.locator('[data-doomsday-stage]')).toBeVisible();
    const audio = page.locator('[data-doom-audio]');
    await expect.poll(() => audio.evaluate((element: HTMLAudioElement) => element.paused ? 0 : element.currentTime)).toBeGreaterThan(3.6);
    await expect(audio).toHaveJSProperty('muted', savedOff);
    await expect(page.getByRole('dialog').getByRole('button', { name: savedOff ? 'Sound on' : 'Sound off', exact: true })).toBeVisible();
  });
}

for (const saved of [true, false]) {
  test(`${saved ? 'manual entry with saved sound' : 'Sound on'} keeps the tap while the first score is still loading`, async ({ page }, testInfo) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.addInitScript(soundOn => {
      localStorage.setItem('doom-takeover-optout', '1');
      localStorage.setItem('doom-sound', soundOn ? 'on' : 'off');
      let action: string | null = null;
      document.addEventListener('click', event => {
        if (event.isTrusted && event.target instanceof Element) {
          const button = event.target.closest('button');
          action = button?.getAttribute('aria-label') ?? button?.textContent?.trim() ?? null;
        }
      }, true);
      window.addEventListener('click', () => { action = null; });
      const mediaPlay = HTMLMediaElement.prototype.play;
      const tapLabels: string[] = [];
      Object.assign(window, { doomAudioTapLabels: tapLabels });
      HTMLMediaElement.prototype.play = function () {
        if (action && this.matches('[data-doom-audio]') && !this.muted) tapLabels.push(action);
        return mediaPlay.call(this);
      };
    }, saved);

    const scoreRequests: string[] = [];
    let release!: () => void;
    const held = new Promise<void>(resolve => { release = resolve; });
    await page.route('**/doomsday/score.*', async route => {
      scoreRequests.push(route.request().url());
      await held;
      await route.continue();
    });
    try {
      await page.goto('/');
      expect(scoreRequests).toEqual([]);
      const useTouch = testInfo.project.use.hasTouch;
      const entry = page.getByRole('button', { name: 'Start Doomsday', exact: true });
      await (useTouch ? entry.tap() : entry.click());
      if (!saved) {
        const dialog = page.getByRole('dialog', { name: 'Doomsday cinematic' });
        const sound = dialog.getByRole('button', { name: 'Sound on', exact: true });
        await (useTouch ? sound.tap() : sound.click());
      }
      const taps = await page.evaluate(() => (window as Window & { doomAudioTapLabels?: string[] }).doomAudioTapLabels);
      expect(taps).toEqual([saved ? 'Start Doomsday' : 'Sound on']);
      await expect.poll(() => scoreRequests.length).toBe(1);
    } finally { release(); }

    const score = page.locator('[data-doom-audio]');
    await expect(score).toHaveJSProperty('muted', false);
    await expect.poll(() => score.evaluate((audio: HTMLAudioElement) => audio.paused ? 0 : audio.currentTime)).toBeGreaterThan(3.6);
    expect(scoreRequests).toHaveLength(1);
  });
}
