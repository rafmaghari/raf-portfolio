import { expect, test } from './doomsday-season';

const phoneSizes = [[360, 740], [390, 844], [430, 932], [740, 360], [568, 320]] as const;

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
      let lastSample = -Infinity;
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
        const roster = stage.querySelectorAll<SVGGraphicsElement>('.film-roster .toon');
        if (mask) {
          standoffCast = Math.max(standoffCast, roster.length);
          if (!inside(mask, stageBounds()) || controls.some(control => overlaps(mask, control))) problems.add('Mask exceeds the stage or overlaps controls');
        } else formation = Math.max(formation, roster.length);
        for (const [index, shape] of [...roster].entries()) {
          const art = ink(shape);
          if (!inside(art, shape.ownerSVGElement!.getBoundingClientRect()) || !inside(art, stageBounds())) problems.add(`Formation clipped figure ${index + 1}`);
          if (art.height < 25) problems.add(`Formation tiny figure ${index + 1}`);
          if (controls.some(control => overlaps(art, control)) || scene.some(other => overlaps(other, art))) problems.add('Formation overlaps itself or a control');
          scene.push(art);
        }
      };
      requestAnimationFrame(sample);
      return () => {
        if (stage.clientWidth < stage.clientHeight) {
          const copy = [...stage.querySelectorAll('.end :is(.end-title, .end-footer)')].map(part => part.getBoundingClientRect());
          for (const hero of stage.querySelectorAll<SVGGraphicsElement>('.film-roster .toon')) {
            if (copy.some(part => overlaps(ink(hero), part))) problems.add('Portrait end card overlaps a hero');
          }
        }
        return { rounds: [...rounds], formation, standoffCast, problems: [...problems] };
      };
    });
    const headline = dialog.getByRole('heading', { name: 'See you in cinemas', exact: true });
    await expect(headline).toBeVisible({ timeout: 45000 });
    const audit = await observations.evaluate(read => read());
    expect(audit.rounds).toHaveLength(8);
    expect(audit.formation).toBe(24);
    expect(audit.standoffCast).toBe(24);
    expect(audit.problems).toEqual([]);
    const credit = dialog.getByText(/Not affiliated with Marvel Studios/);
    await expect(credit).toBeInViewport({ ratio: 1 });
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
  });
}
