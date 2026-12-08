import { expect, test } from '@playwright/test';

const reveals = [
  'Cyclops', 'Professor X', 'Magneto', 'Beast', 'Nightcrawler', 'Mystique',
  'Thor', 'Steve Rogers', 'Captain America', 'Ant-Man', 'Shang-Chi', 'Black Panther',
  'Mister Fantastic', 'Invisible Woman', 'Human Torch', 'The Thing', 'M\'Baku', 'Red Guardian',
  'Yelena Belova', 'Winter Soldier', 'U.S. Agent', 'Gambit', 'Ghost', 'Bob',
];

test('every hero becomes visible on their score hit without accumulated drift', async ({ page }, testInfo) => {
  test.setTimeout(55_000);
  await page.goto('/');
  await page.getByRole('button', { name: 'Doomsday Play cinematic', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Doomsday cinematic' });
  await dialog.getByRole('button', { name: 'Sound on' }).click();
  const frames = await dialog.locator('[data-doom-role="trip"]').evaluateHandle(trip => {
    const score = document.querySelector<HTMLAudioElement>('[data-doom-audio]')!;
    const hits = new Map<string, number>();
    function sample() {
      if (!trip.isConnected || hits.size === 24) return;
      const visible = trip.getBoundingClientRect();
      for (const panel of trip.querySelectorAll('.panel')) {
        const name = panel.querySelector('.cap b')?.textContent;
        if (!name || hits.has(name) || Number(getComputedStyle(panel).opacity) < .1) continue;
        const hero = panel.querySelector('.hero .toon')?.getBoundingClientRect();
        if (hero && hero.top < visible.bottom && hero.bottom > visible.top) hits.set(name, score.currentTime);
      }
      requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
    return hits;
  });
  await expect(dialog.getByRole('heading', { name: 'See you in cinemas' })).toBeVisible({ timeout: 42_000 });
  const samples = await frames.evaluate(hits => [...hits]);
  expect(samples.map(([name]) => name)).toEqual(reveals);
  const offsets = samples.map(([name, score], i) => ({ name, ms: Math.round(1000 * score - (7900 + Math.floor(i / 3) * 3100 + (i % 3) * 387.5)) }));
  await testInfo.attach('reveal-offsets', { body: JSON.stringify(offsets, null, 2), contentType: 'application/json' });
  for (const { name, ms } of offsets) expect.soft(Math.abs(ms), `${name}: ${ms} ms from the hit`).toBeLessThanOrEqual(66);
  const firstRound = offsets.slice(0, 3).reduce((sum, sample) => sum + sample.ms, 0) / 3;
  const lastRound = offsets.slice(-3).reduce((sum, sample) => sum + sample.ms, 0) / 3;
  expect(Math.abs(lastRound - firstRound), 'last round has not drifted from the first').toBeLessThanOrEqual(33);
});
