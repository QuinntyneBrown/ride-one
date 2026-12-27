// Acceptance test
// Traces to: L2-192 AC2 to AC7
// Description: a bike that cannot be found ends on the steps still open, two things to try and a report to copy; one
// without power ends on that alone (docs/mocks/pages/fix-connection/still-missing, still-missing-open, still-off).
import { expect, test } from './fixtures/test';
import { FixConnectionPage } from './pages/fix-connection.page';

test.describe('How fixing ends', () => {
  test('the steps a blinking light passed over come first; each opens and returns, until nothing is left (AC2, AC3)', async ({
    page,
  }) => {
    const fix = new FixConnectionPage(page);
    await fix.open();
    await fix.light('Blinking');
    await fix.quiet.click();
    await expect(fix.title).toHaveText('Show every Bluetooth device');
    await fix.quiet.click();

    await expect(fix.title).toHaveText('We still cannot find your bike');
    await expect(fix.lead).toHaveText('Some steps are still open. Try those first.');
    await expect(fix.currentStep).toHaveCount(0);
    await expect(fix.openSteps).toHaveText([
      'Free the bike',
      'Restart the bike',
      'Check this device',
    ]);
    await expect(fix.ends).toHaveText([
      'Not tried yet',
      'Try the Echelon app',
      'Think back to an update',
      'What we checked',
    ]);

    await fix.openSteps.first().click();
    await expect(fix.title).toHaveText('Another device may have your bike');
    await fix.quiet.click();
    await expect(fix.title).toHaveText('We still cannot find your bike');
    await expect(fix.openSteps).toHaveCount(3);
  });

  test('with every step tried, the report says what was checked and copies it, with no identifier (AC2, AC5)', async ({
    page,
    bluetooth,
    clipboard,
  }) => {
    await page.clock.install({ time: new Date('2026-12-20T09:00:00') });
    await bluetooth.cancelChooser();
    await page.addInitScript(() =>
      localStorage.setItem(
        'telo-ride.bike',
        JSON.stringify({
          id: 'secret-id',
          name: 'ECHEX-3-141844',
          lastConnected: new Date('2026-12-13T18:20:00').getTime(),
        }),
      ),
    );
    const fix = new FixConnectionPage(page);
    await fix.open();
    await fix.light('Steady');
    await fix.main.click();
    await fix.main.click();
    await fix.main.click();
    await page.clock.runFor(60_000);
    await expect(fix.title).toHaveText('Plug it back in');
    await fix.quiet.click();
    await fix.main.click();
    await fix.main.click();
    await fix.quiet.click();

    await expect(fix.lead).toHaveText(
      'We have run out of things to fix from here. This is where to look next.',
    );
    await expect(fix.openSteps).toHaveCount(0);
    const lines = [
      /^App: Telo Ride 1, Chrome on \w+$/,
      /^Bluetooth: On/,
      /^Bike: An Echelon bike$/,
      /^Last connected: 13 December 2026, 18:20$/,
      /^Light: Steady$/,
      /^Not tried: Nothing$/,
    ];
    await fix.copy.click();
    await expect(fix.copy).toHaveText('Copied');
    const [report] = await clipboard.copied();
    expect(report.split('\n')).toHaveLength(lines.length);
    lines.forEach((line, n) => expect(report.split('\n')[n]).toMatch(line));
    expect(report).not.toContain('141844');
    await expect(fix.report).toContainText('An Echelon bike');

    await page.clock.runFor(2_000);
    await clipboard.refuse();
    await fix.copy.click();
    await expect(fix.copy).toHaveText('Could not copy');
  });

  test('a light that never comes on ends on the power alone, and Start over forgets every answer (AC4, AC6)', async ({
    page,
  }) => {
    const fix = new FixConnectionPage(page);
    await fix.open();
    await fix.light('Off');
    await expect(fix.quiet).toHaveText('It is still off');
    await fix.quiet.click();

    await expect(fix.title).toHaveText('The bike has no power');
    await expect(fix.ends).toHaveText(['Try the Echelon app', 'What we checked']);
    await expect(fix.report).toContainText('Off');

    await fix.main.click();
    await expect(fix.title).toHaveText('Check the light');
    await expect(fix.steps.first()).toHaveAttribute('aria-current', 'step');
    await fix.back.click();
    await expect(page).toHaveURL('/connect');
  });
});
