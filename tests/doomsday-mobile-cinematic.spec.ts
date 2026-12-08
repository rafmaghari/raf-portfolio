import { expect, test } from './doomsday-season';

const phoneSizes = [[360, 740], [390, 844], [430, 932], [740, 360], [568, 320]] as const;

// Authored desktop poster slots: horizontal center, rise from the foot, and relative scale.
const posterSlots = [
  [58, 12, 1.05], [71, 9, .92], [65, 16, .86], [57, 22, .84], [42, 8, .9], [44, 19, .8],
  [23, 38, .92], [35, 33, .9], [80, 60, .78], [30, 19, .86], [92, 22, .84], [77, 14, .82],
  [64, 32, .95], [73, 35, .84], [85, 33, .8], [79, 41, .76], [85, 15, .86], [16, 29, .78],
  [22, 14, .88], [11, 21, .8], [7, 10, .86], [33, 9, .9], [17, 9, .84], [5, 28, .7],
];

test.use({ colorScheme: 'light', reducedMotion: 'no-preference' });

for (const [width, height] of phoneSizes) {
  test(`all cinematic figures fit their lanes at ${width}×${height}`, async ({ page }, info) => {
    test.skip(!info.project.name.endsWith('-mobile'), 'Use one phone project per browser engine.');
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await page.getByRole('button', { name: 'Doomsday Play cinematic', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Doomsday cinematic' });
    const observations = await dialog.locator('[data-doomsday-stage]').evaluateHandle(stage => {
      type Bounds = Pick<DOMRect, 'left' | 'top' | 'right' | 'bottom' | 'width' | 'height'>;
      const rounds = new Set<string>(), problems = new Set<string>();
      let formation = 0, standoffCast = 0;
      let lastSample = -Infinity, settledChecks = 0;
      const stageBounds = () => stage.getBoundingClientRect();
      const inside = (a: Bounds, b: Bounds) => a.left >= b.left - 1 && a.top >= b.top - 1 && a.right <= b.right + 1 && a.bottom <= b.bottom + 1;
      const overlaps = (a: Bounds, b: Bounds) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
      const ink = (shape: SVGGraphicsElement) => {
        const { x, y, width, height } = shape.getBBox();
        const matrix = shape.getScreenCTM()!;
        const corners = [[x, y], [x + width, y], [x, y + height], [x + width, y + height]].map(([x, y]) => new DOMPoint(x, y).matrixTransform(matrix));
        const xs = corners.map(point => point.x), ys = corners.map(point => point.y);
        return DOMRect.fromRect({ x: Math.min(...xs), y: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys) });
      };
      const sample = (time: number) => {
        if (!stage.isConnected || stage.querySelector('.end')) return;
        requestAnimationFrame(sample);
        if (time - lastSample < 55) return;
        lastSample = time;
        const panels = [...stage.querySelectorAll('.panel')];
        const controls = [...stage.closest('dialog')!.querySelectorAll(':scope > button')].map(button => button.getBoundingClientRect());
        const scene: Bounds[] = [];
        const label = panels.map(panel => panel.querySelector('.cap b')?.textContent).join(', ');
        if (panels.length === 3) rounds.add(label);
        for (const panel of panels) {
          const cap = panel.querySelector('.cap')!.getBoundingClientRect();
          const svg = panel.querySelector('.hero svg')!;
          const shape = svg.querySelector<SVGGraphicsElement>('.toon')!;
          const art = ink(shape);
          if (!inside(art, svg.getBoundingClientRect()) || !inside(art, panel.getBoundingClientRect()) || !inside(art, stageBounds())) problems.add(`${label}: clipped figure`);
          if (!inside(cap, panel.getBoundingClientRect()) || overlaps(art, cap) || controls.some(control => overlaps(art, control) || overlaps(cap, control))) problems.add(`${label}: caption or controls overlap`);
          if (scene.some(other => overlaps(other, art))) problems.add(`${label}: figures overlap`);
          if (art.height < 55 || getComputedStyle(shape).filter !== 'none') problems.add(`${label}: figure too small or filtered`);
          scene.push(art);
        }
        if (panels.length) return;
        const mask = stage.querySelector('img[data-doom-figure]')?.getBoundingClientRect();
        const formationFrame = stage.querySelector('.film-roster')!;
        const frame = formationFrame.getBoundingClientRect();
        const roster = formationFrame.querySelectorAll<SVGGraphicsElement>('.toon');
        if (mask) {
          standoffCast = Math.max(standoffCast, roster.length);
          if (!inside(mask, stageBounds()) || controls.some(control => overlaps(mask, control))) problems.add('Mask exceeds the stage or overlaps controls');
        } else formation = Math.max(formation, roster.length);
        for (const [index, shape] of [...roster].entries()) {
          const art = ink(shape);
          if (!inside(art, frame) || !inside(art, stageBounds()) || getComputedStyle(shape.ownerSVGElement!).overflow !== 'visible') {
            problems.add(`Formation clipped figure ${index + 1}`);
          }
          if (art.height < 20) problems.add(`Formation tiny figure ${index + 1}`);
          if (controls.some(control => overlaps(art, control))) problems.add('Formation overlaps a player control');
          const character = shape.closest<HTMLElement>('.char')!;
          if (character.getAnimations().some(animation => animation.playState === 'running')) continue;
          const box = character.getBoundingClientRect(), style = getComputedStyle(character);
          const x = Number.parseFloat(style.getPropertyValue('--slot-x'));
          const b = Number.parseFloat(style.getPropertyValue('--slot-b'));
          const scale = Number(style.getPropertyValue('--slot-scale'));
          if (Math.abs(box.left + box.width / 2 - (frame.left + frame.width * x / 100)) > 1 ||
              Math.abs(box.bottom - (frame.bottom - frame.height * b / 100)) > 1 ||
              Math.abs(box.width - frame.width * scale / 12) > 1 || Number(style.zIndex) !== 100 - b) {
            problems.add(`Formation figure ${index + 1} does not follow the desktop projection`);
          }
          settledChecks++;
        }
      };
      requestAnimationFrame(sample);
      return () => {
        const copy = [...stage.querySelectorAll('.end :is(h2, p, button)')].map(part => part.getBoundingClientRect());
        const heroes = [...stage.querySelectorAll<HTMLElement>('.film-roster .char')];
        for (const hero of heroes) {
          const head = hero.querySelector<SVGGraphicsElement>('.toon > g:nth-child(2)')!;
          if (copy.some(part => overlaps(ink(head), part))) problems.add('End-card copy overlaps a face');
        }
        const slots = heroes.map(hero => ['--slot-x', '--slot-b', '--slot-scale'].map(prop => Number.parseFloat(hero.style.getPropertyValue(prop))));
        return { rounds: [...rounds], formation, standoffCast, slots, settledChecks, problems: [...problems] };
      };
    });
    const headline = dialog.getByRole('heading', { name: 'See you in cinemas', exact: true });
    await expect(headline).toBeVisible({ timeout: 45000 });
    const audit = await observations.evaluate(read => read());
    expect(audit.rounds).toHaveLength(8);
    expect(audit.formation).toBe(24);
    expect(audit.standoffCast).toBe(24);
    expect(audit.slots).toEqual(posterSlots);
    expect(audit.settledChecks).toBeGreaterThanOrEqual(24);
    expect(audit.problems).toEqual([]);
    const credit = dialog.getByText(/Not affiliated with Marvel Studios/);
    await expect(credit).toBeInViewport({ ratio: 1 });
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
  });
}
