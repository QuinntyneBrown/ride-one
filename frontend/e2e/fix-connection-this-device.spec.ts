// Acceptance test
// Traces to: L2-191 AC1 to AC5; L2-015 AC4; L2-188 AC2
// Description: step 4, this device's own Bluetooth, permissions and browser, with only what the app has checked, and
// the one list that leaves no device out (docs/mocks/pages/fix-connection/this-device, show-all, not-a-bike).
import { ECHELON_NOTIFY, ECHELON_SERVICE, echelonBike, workoutFrame } from './fixtures/echelon';
import type { FakeBike } from './fixtures/fake-bluetooth';
import { expect, test } from './fixtures/test';
import { ConnectBikePage } from './pages/connect-bike.page';
import { FixConnectionPage } from './pages/fix-connection.page';

const FTMS = 0x1826;
/** A device that is no bike: it offers a service this app never asked for. */
const HEADPHONES: FakeBike = { ...echelonBike, name: 'Kitchen speaker', services: {} };

test.describe('Check this device', () => {
  test('a blinking light goes straight to this device, with what the app knows of it (AC1, AC2)', async ({
    page,
    bluetooth,
  }) => {
    await page.clock.install({ time: new Date('2026-12-13T18:20:00Z') });
    await bluetooth.offer(echelonBike);
    const connect = new ConnectBikePage(page);
    const fix = new FixConnectionPage(page);
    await connect.open();
    await connect.pair();
    await expect.poll(() => bluetooth.writes().length).toBe(3);
    await bluetooth.notify(ECHELON_NOTIFY, workoutFrame(80));
    await expect(connect.pairButton).toHaveText('Paired');

    await bluetooth.switchOff();
    await fix.open();
    await fix.light('Blinking');

    await expect(fix.title).toHaveText('Check this device');
    await expect(fix.currentStep).toHaveText(/Check this device/);
    await expect(fix.step('Free the bike')).toContainText('Not tried');
    await expect(fix.step('Restart the bike')).toContainText('Not tried');
    await expect(fix.cardNames).toHaveText([
      'Turn Bluetooth off and on again',
      'Forget the bike here too',
      'Allow nearby devices',
      'Close the browser fully, then come back',
    ]);
    await expect(fix.known).toHaveText([
      'Bluetooth is on',
      'This browser can reach a bike',
      'No other tab here has the bike',
      'Last connected 13 December, 18:20',
    ]);
  });

  test('a new rider is told nothing of a last connection, which the app does not have (AC2)', async ({
    page,
  }) => {
    const fix = new FixConnectionPage(page);
    await fix.open();
    await fix.light('Blinking');

    await expect(fix.known).toHaveText(['Bluetooth is on', 'This browser can reach a bike']);
  });

  test('every device shows only in the last list; one that is no bike is let go of, and a bike in it connects (AC3 to AC5)', async ({
    page,
    bluetooth,
  }) => {
    await bluetooth.cancelChooser();
    const fix = new FixConnectionPage(page);
    await fix.open();
    await fix.light('Blinking');
    await fix.main.click();
    await expect(fix.status).toHaveText('No bike picked. Try the next step.');
    expect(bluetooth.requests()[0]).toHaveProperty('filters');
    await fix.main.click();

    await expect(fix.title).toHaveText('Show every Bluetooth device');
    await expect(fix.panel).toContainText('ECH');
    await expect(fix.main).toHaveText('Show every device');
    await expect(fix.quiet).toHaveText('Skip this step');
    await fix.main.click();
    await expect(fix.status).toHaveText('No bike picked.');
    await expect(fix.main).toHaveText('It was not there');
    expect(bluetooth.requests()[1]).toEqual({
      acceptAllDevices: true,
      optionalServices: [ECHELON_SERVICE, FTMS],
    });

    await bluetooth.allowChooser();
    await bluetooth.offer(HEADPHONES);
    await fix.quiet.click();
    await expect(fix.status).toHaveText(
      'That is not a bike we can ride with. Look for a name that starts with ECH.',
    );
    expect(await bluetooth.held()).toBe(false);

    await bluetooth.offer(echelonBike);
    await fix.quiet.click();
    await expect.poll(() => bluetooth.writes().length).toBe(3);
    await bluetooth.notify(ECHELON_NOTIFY, workoutFrame(80));
    await expect(fix.title).toHaveText('Your bike is connected');
  });
});
