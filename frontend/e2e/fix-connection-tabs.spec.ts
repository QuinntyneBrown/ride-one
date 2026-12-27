// Acceptance test
// Traces to: L2-189 AC4, AC5; L2-191 AC2; L2-092 AC1
// Description: another tab of this browser that has the bike is the one holder the app can know of, and can ask to let
// go (docs/mocks/pages/fix-connection/held-by-tab). Two pages of one browser context stand for the two tabs.
import { startClassRide } from './fixtures/class-ride';
import { ECHELON_NOTIFY, echelonBike, workoutFrame } from './fixtures/echelon';
import { FakeBluetooth } from './fixtures/fake-bluetooth';
import { expect, test } from './fixtures/test';
import { FixConnectionPage } from './pages/fix-connection.page';

test.describe('Another tab has the bike', () => {
  test('a tab on a ride is named, lets go and pauses its ride, and this tab connects (AC4, AC5)', async ({
    page,
    bluetooth,
    api,
    context,
  }) => {
    const ride = await startClassRide(page, bluetooth, api);
    expect(await bluetooth.held()).toBe(true);
    // Both tabs' clock, which the ride's start left paused.
    await page.clock.resume();
    const tab = await context.newPage();
    const here = await FakeBluetooth.install(tab);
    await here.offer(echelonBike);
    const fix = new FixConnectionPage(tab);

    await fix.open();
    await expect(fix.title).toHaveText('Another Telo Ride 1 tab has your bike');
    await expect(fix.lead).toHaveText(
      'It is open in this browser and connected to your Echelon EX-5s. The bike talks to one tab at a time.',
    );
    await expect(fix.currentStep).toHaveText(/Free the bike/);
    await expect(fix.panel).toContainText('If a ride is on there, it pauses.');
    await fix.main.click();

    await expect(ride.lost).toBeVisible();
    expect(await bluetooth.held()).toBe(false);
    await expect.poll(() => here.writes().length).toBe(3);
    await here.notify(ECHELON_NOTIFY, workoutFrame(80));
    await expect(fix.title).toHaveText('Your bike is connected');
    // The other tab does not take the bike back.
    await page.clock.runFor(20_000);
    expect(await bluetooth.held()).toBe(false);
    expect(here.requests()).toEqual([]);
    expect(here.unexpected()).toEqual([]);
  });

  test('with no other tab, step 1 opens, and step 4 says that no other tab has the bike (L2-191 AC2)', async ({
    page,
    context,
  }) => {
    const other = await context.newPage();
    await FakeBluetooth.install(other);
    await other.goto('/connect');
    const fix = new FixConnectionPage(page);
    await fix.open();

    await expect(fix.title).toHaveText('Check the light');
    await fix.light('Blinking');
    await expect(fix.known).toHaveText([
      'Bluetooth is on',
      'This browser can reach a bike',
      'No other tab here has the bike',
    ]);
  });
});
