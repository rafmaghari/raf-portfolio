import { expect, test } from './doomsday-season';

const reveals = [
  'Cyclops', 'Professor X', 'Magneto', 'Beast', 'Nightcrawler', 'Mystique',
  'Thor', 'Steve Rogers', 'Captain America', 'Ant-Man', 'Shang-Chi', 'Shuri',
  'Mister Fantastic', 'Invisible Woman', 'Human Torch', 'The Thing', 'Namor', 'Loki',
  'Yelena Belova', 'Winter Soldier', 'U.S. Agent', 'Gambit', 'Ghost', 'Bob',
];

const updatedCaptions = {
  Shuri: ['Avengers', 'Black Panther'],
  Namor: ['Worlds Collide', 'King of Talokan'],
  Loki: ['Worlds Collide', 'God of Mischief'],
  'Yelena Belova': ['New Avengers', 'Trained to never lose'],
  'Winter Soldier': ['New Avengers', 'Vibranium arm, never misses'],
  'U.S. Agent': ['New Avengers', 'A shield and a grudge'],
};

test('all 24 heroes keep the established reveal cue grid', async ({ page }, testInfo) => {
  test.setTimeout(55_000);
  await page.addInitScript(() => {
    const observer = new MutationObserver(() => {
      if (!document.querySelector('[data-doom-raf="front"]')) return;
      performance.mark('raf-film-start');
      observer.disconnect();
    });
    observer.observe(document, { childList: true, subtree: true });
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Doomsday Play cinematic', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Doomsday cinematic' });
  const frames = await dialog.locator('[data-doom-role="trip"]').evaluateHandle(trip => {
    const hits = new Map<string, { elapsed: number; chapter: string; subtitle: string }>();
    function sample() {
      if (!trip.isConnected || hits.size === 24) return;
      const visible = trip.getBoundingClientRect();
      for (const panel of trip.querySelectorAll('.panel')) {
        const name = panel.querySelector('.cap b')?.textContent;
        if (!name || hits.has(name) || Number(getComputedStyle(panel).opacity) < .1) continue;
        const hero = panel.querySelector('.hero .toon')?.getBoundingClientRect();
        if (hero && hero.top < visible.bottom && hero.bottom > visible.top) {
          hits.set(name, {
            elapsed: performance.now() - performance.getEntriesByName('raf-film-start')[0].startTime,
            chapter: panel.querySelector('.cap small')?.textContent ?? '',
            subtitle: panel.querySelector('.cap em')?.textContent ?? '',
          });
        }
      }
      requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
    return hits;
  });
  await expect(dialog.getByRole('heading', { name: 'See you in cinemas' })).toBeVisible({ timeout: 42_000 });
  const samples = await frames.evaluate(hits => [...hits]);
  expect(samples.map(([name]) => name)).toEqual(reveals);
  const captions = new Map(samples);
  for (const [name, [chapter, subtitle]] of Object.entries(updatedCaptions)) {
    expect(captions.get(name), name).toMatchObject({ chapter, subtitle });
  }
  const offsets = samples.map(([name, { elapsed }], i) => ({ name, ms: Math.round(elapsed - (4300 + Math.floor(i / 3) * 3100 + (i % 3) * 387.5)) }));
  await testInfo.attach('reveal-offsets', { body: JSON.stringify(offsets, null, 2), contentType: 'application/json' });
  for (const { name, ms } of offsets) expect.soft(Math.abs(ms), `${name}: ${ms} ms from the existing cue`).toBeLessThanOrEqual(66);
  const firstRound = offsets.slice(0, 3).reduce((sum, sample) => sum + sample.ms, 0) / 3;
  const lastRound = offsets.slice(-3).reduce((sum, sample) => sum + sample.ms, 0) / 3;
  expect(Math.abs(lastRound - firstRound), 'last round has not drifted from the first').toBeLessThanOrEqual(33);
});
