// Acceptance test
// Traces to: L2-188 AC9 to AC12; L2-140 AC1
// Description: Fix Connection is built for a tablet on the bike and a laptop beside it: from lg in landscape no step
// scrolls, from md its cards share the height that is left and read from a distance, and a phone gets one column.
import { expect, test } from './fixtures/test';
import { FixConnectionPage } from './pages/fix-connection.page';

const LANDSCAPE = [
  { width: 1024, height: 768 },
  { width: 1194, height: 834 },
  { width: 1280, height: 600 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
];

test.describe('Fix Connection fits the screen it is read on', () => {
  for (const viewport of LANDSCAPE) {
    test(`at ${viewport.width} × ${viewport.height} no step scrolls, and the steps stand on the left (AC9, AC10)`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      const fix = new FixConnectionPage(page);
      await fix.open();

      for (const view of fix.walkThrough()) {
        await view();
        expect(await fix.overflow(), await fix.title.innerText()).toEqual({ down: 0, sideways: 0 });
        const title = await fix.box(fix.title);
        expect((await fix.box(fix.step('Free the bike'))).x).toBeLessThan(title.x);
        if ((await fix.main.count()) > 0) {
          const main = await fix.box(fix.main);
          expect(main.height).toBeGreaterThanOrEqual(56);
          expect(main.y + main.height).toBeLessThanOrEqual(viewport.height);
        }
        await expect(fix.title).toBeInViewport({ ratio: 1 });
        for (const name of await fix.cardNames.all())
          expect(await fix.fontSize(name)).toBeGreaterThanOrEqual(20);
      }
    });
  }

  test('on a portrait tablet the cards are two by two and the steps stand in a row above (AC10)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 834, height: 1194 });
    const fix = new FixConnectionPage(page);
    await fix.open();
    await fix.light('Steady');
    await expect(fix.ticks).toHaveCount(4);

    const [first, second, third] = [0, 1, 2].map((n) => fix.box(fix.cards.nth(n)));
    expect((await second).y).toBe((await first).y);
    expect((await third).x).toBe((await first).x);
    expect((await third).height).toBe((await first).height);
    const steps = [await fix.box(fix.steps.first()), await fix.box(fix.steps.last())];
    expect(steps[0].y).toBe(steps[1].y);
    expect(steps[0].y).toBeLessThan((await fix.box(fix.title)).y);
    expect(await fix.overflow()).toEqual({ down: 0, sideways: 0 });
  });

  test('on a phone a step is one column with its count above and its buttons pinned to the foot (AC11, AC12)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    const fix = new FixConnectionPage(page);
    await fix.open();
    await fix.light('Steady');

    await expect(fix.count).toHaveText('Step 2 of 4');
    await expect(fix.ticks).toHaveCount(4);
    await expect(fix.steps.first()).toBeHidden();
    const [first, second] = [await fix.box(fix.cards.first()), await fix.box(fix.cards.nth(1))];
    expect(second.x).toBe(first.x);
    expect(second.y).toBeGreaterThan(first.y);
    expect((await fix.overflow()).sideways).toBe(0);
    await expect(fix.main).toBeInViewport({ ratio: 1 });
    await expect(fix.quiet).toBeInViewport({ ratio: 1 });
  });
});
