// Acceptance test
// Traces to: L2-190 AC1 to AC4; L2-188 AC4, AC7
// Description: the bike restarted, with the minute without power counted from the clock
// (docs/mocks/pages/fix-connection/restart, restart-waiting, restart-ready).
import { expect, test } from './fixtures/test';
import { FixConnectionPage } from './pages/fix-connection.page';

test.describe('Restart the bike', () => {
  test('the minute counts down, is told at 30 and 10 seconds, and opens the search on its own', async ({
    page,
    bluetooth,
  }) => {
    await page.clock.install();
    await bluetooth.cancelChooser();
    const fix = new FixConnectionPage(page);
    await fix.open();
    await fix.light('Steady');
    await expect(fix.quiet).toHaveText('Skip this step');
    await fix.quiet.click();

    await expect(fix.title).toHaveText('Restart the bike');
    await expect(fix.step('Free the bike')).toContainText('Not tried');
    await expect(fix.cardNames).toHaveText([
      'Turn Bluetooth off on your other devices',
      'Unplug the bike at the wall',
      'Wait 60 seconds',
      'Plug it back in and pedal',
    ]);
    await fix.main.click();

    await expect(fix.title).toHaveText('Leave it unplugged');
    await expect(fix.timer).toHaveAccessibleName(/^(60|59|58) seconds left$/);
    await expect(fix.main).toHaveCount(0);
    await page.clock.runFor(20_000);
    // The clock runs on between the calls, so a second either way is right.
    await expect(fix.timer).toHaveAccessibleName(/^(40|39|38) seconds left$/);
    await expect(fix.announced).toHaveCount(0);
    await page.clock.runFor(10_500);
    await expect(fix.announced).toHaveText('30 seconds left');
    await page.clock.runFor(20_000);
    await expect(fix.announced).toHaveText('10 seconds left');
    await page.clock.runFor(10_000);

    await expect(fix.title).toHaveText('Plug it back in');
    await expect(fix.title).toBeFocused();
    await fix.main.click();
    await expect(fix.status).toContainText('No bike picked.');
  });

  test('Back ends the minute, and it starts again from 60 (L2-190 AC4)', async ({ page }) => {
    await page.clock.install();
    const fix = new FixConnectionPage(page);
    await fix.open();
    await fix.light('Steady');
    await fix.quiet.click();
    await fix.main.click();
    await page.clock.runFor(45_000);

    await fix.back.click();
    await expect(fix.title).toHaveText('Restart the bike');
    await page.clock.runFor(30_000);
    await expect(fix.title).toHaveText('Restart the bike');

    await fix.main.click();
    await expect(fix.timer).toHaveAccessibleName(/^(60|59|58) seconds left$/);
  });
});
