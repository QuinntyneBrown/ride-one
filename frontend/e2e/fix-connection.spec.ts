// Acceptance test
// Traces to: L2-187 AC1, AC2, AC3, AC6; L2-188 AC1 to AC8, AC13, AC14; L2-189 AC1 to AC3; L2-192 AC1
// Description: a rider whose bike is not in the list, was not picked or did not answer is walked through finding out
// why (docs/mocks/pages/fix-connection/): the bike's light, then freeing it from another device, searching from the
// step until the bike connects.
import { ECHELON_NOTIFY, echelonBike, workoutFrame } from './fixtures/echelon';
import { expect, test } from './fixtures/test';
import { ConnectBikePage } from './pages/connect-bike.page';
import { FixConnectionPage } from './pages/fix-connection.page';
import { TheClassPage } from './pages/the-class.page';

test.describe('Fix Connection', () => {
  test(
    'from a chooser closed without a pick to a held bike freed, found and ready to ride',
    { tag: '@critical' },
    async ({ page, bluetooth }) => {
      await bluetooth.cancelChooser();
      const connect = new ConnectBikePage(page);
      const fix = new FixConnectionPage(page);
      await connect.open();
      await connect.pair();

      await expect(connect.stuck).toHaveRole('status');
      await expect(connect.stuckTitle).toHaveText("Didn't see your bike?");
      await expect(connect.stuckBody).toHaveText(
        "It may be asleep, or connected to another device. A bike in use is in no other device's list.",
      );
      await expect(connect.blocker).toHaveCount(0);
      await expect(connect.pairArea).toHaveCount(0);
      await connect.helpMeFindIt.click();

      await expect(page).toHaveURL('/connect/fix');
      await expect(page).toHaveTitle('Fix the connection · Telo Ride 1');
      await expect(fix.title).toHaveText('Check the light');
      await expect(fix.title).toBeFocused();
      await expect(fix.currentStep).toHaveText(/Check the light/);
      await fix.light('Steady');

      await expect(fix.title).toHaveText('Most likely, another device has your bike');
      await expect(fix.title).toBeFocused();
      await expect(fix.currentStep).toHaveText(/Free the bike/);
      await expect(fix.step('Check the light')).toContainText('done');
      await expect(fix.cardNames).toHaveText([
        'Close the Echelon app',
        'Close Telo Ride 1 on other devices',
        'Close other riding apps',
        'Forget the bike in Bluetooth settings',
      ]);
      await expect(fix.tip).toHaveText(
        'Quickest: turn Bluetooth off on every other device nearby.',
      );

      await fix.main.click();
      await expect(fix.status).toHaveText('No bike picked. Try the next step.');
      await expect(fix.title).toHaveText('Most likely, another device has your bike');
      await expect(fix.quiet).toHaveText('Look again');

      await bluetooth.allowChooser();
      await bluetooth.offer(echelonBike);
      await fix.quiet.click();
      await expect(fix.main).toHaveText('Pairing…');
      await expect(fix.main).toBeDisabled();
      await expect(fix.main).toHaveAttribute('aria-busy', 'true');
      await expect.poll(() => bluetooth.writes().length).toBe(3);
      await bluetooth.notify(ECHELON_NOTIFY, workoutFrame(80));

      await expect(fix.title).toHaveText('Your bike is connected');
      await expect(fix.found).toHaveRole('status');
      await expect(fix.lead).toHaveText('Echelon EX-5s · EX5S-141844');
      await expect(fix.tip).toHaveText(
        'Next time, close the Echelon app, and any other Telo Ride 1 tab, before you ride.',
      );
      expect(await bluetooth.remembered()).toMatchObject({ name: 'Echelon EX-5s' });

      await fix.main.click();
      await expect(page).toHaveURL('/');
      await new TheClassPage(page).chooseVideoClass();
      await expect(new TheClassPage(page).start).toBeVisible();
    },
  );

  test('Connect Bike offers the way in at rest, and after a bike that did not answer (L2-187 AC1, AC3)', async ({
    page,
    bluetooth,
  }) => {
    await bluetooth.offer(echelonBike);
    await bluetooth.switchOff();
    const connect = new ConnectBikePage(page);
    const fix = new FixConnectionPage(page);
    await connect.open();

    await connect.notInTheList.click();
    await expect(fix.title).toHaveText('Check the light');
    await fix.back.click();
    await expect(page).toHaveURL('/connect');

    await connect.pair();
    await connect.fixTheConnection.click();
    await expect(fix.title).toHaveText('Check the light');
  });

  test('Look again on Connect Bike opens the chooser once more (L2-187 AC2)', async ({
    page,
    bluetooth,
  }) => {
    await bluetooth.cancelChooser();
    const connect = new ConnectBikePage(page);
    await connect.open();
    await connect.pair();

    await connect.lookAgain.click();

    await expect.poll(() => bluetooth.requests().length).toBe(2);
    await expect(connect.stuckTitle).toHaveText("Didn't see your bike?");
  });

  test('a light that is off is about power first, and one the rider cannot read promises less (L2-188 AC1 to AC3; L2-189 AC2)', async ({
    page,
  }) => {
    const fix = new FixConnectionPage(page);
    await fix.open();
    await expect(fix.lead).toHaveText(
      'Pedal for a few seconds to wake the bike. What is its Bluetooth light doing?',
    );
    await expect(fix.cardNames).toHaveText(['Blinking', 'Steady', 'Off', "Can't tell"]);

    await fix.light('Off');
    await expect(fix.title).toHaveText('Get the light on');
    await expect(fix.currentStep).toHaveText(/Check the light/);
    await expect(fix.cardNames).toHaveText([
      'Push the adapter in at both ends',
      'Try another socket',
      'Pedal for 10 seconds',
    ]);
    await fix.main.click();
    await expect(fix.title).toHaveText('Check the light');

    await fix.light("Can't tell");
    await expect(fix.title).toHaveText('Another device may have your bike');
    await fix.back.click();
    await expect(fix.title).toHaveText('Check the light');
  });

  test('a thing to do is a native checkbox whose whole card ticks it, and the ticks go with the step (L2-188 AC8)', async ({
    page,
  }) => {
    const fix = new FixConnectionPage(page);
    await fix.open();
    await fix.light('Steady');

    await fix.cards.first().click();
    await fix.ticks.nth(1).focus();
    await page.keyboard.press('Space');
    await expect(fix.ticks.first()).toBeChecked();
    await expect(fix.ticks.nth(1)).toBeChecked();

    await fix.back.click();
    await fix.light('Steady');
    await expect(fix.ticks.first()).not.toBeChecked();
  });

  test('a bike that stays silent, a list that will not open and Bluetooth off each say so and keep the step (L2-188 AC5, AC6, AC14)', async ({
    page,
    bluetooth,
  }) => {
    await page.clock.install();
    await bluetooth.offer(echelonBike);
    const fix = new FixConnectionPage(page);
    await fix.open();
    await fix.light('Steady');

    await fix.main.click();
    await expect.poll(() => bluetooth.writes().length).toBe(3);
    await expect(fix.main).toHaveText('Pairing…');
    await expect(fix.quiet).toHaveCount(0);
    await page.clock.runFor(15_000);
    await expect(fix.status).toHaveText("The bike didn't answer. Try the next step.");
    expect(await bluetooth.held()).toBe(false);

    await bluetooth.failChooser();
    await fix.quiet.click();
    await expect(fix.status).toHaveText('The bike list didn’t open. Look again.');
    await expect(fix.main).toHaveText('Look again');

    await bluetooth.allowChooser();
    await bluetooth.adapterOff();
    const asked = bluetooth.requests().length;
    await fix.main.click();
    await expect(fix.status).toHaveText('Bluetooth is off. Turn it on, then look again.');
    await expect(fix.title).toHaveText('Most likely, another device has your bike');
    expect(bluetooth.requests()).toHaveLength(asked);

    await bluetooth.adapterOn();
    await fix.main.click();
    await expect.poll(() => bluetooth.requests().length).toBe(asked + 1);
  });

  test('opened with Bluetooth off, Connect Bike opens with its alert instead (L2-187 AC6; L2-188 AC14)', async ({
    page,
    bluetooth,
  }) => {
    await bluetooth.adapterOff();
    const connect = new ConnectBikePage(page);

    await new FixConnectionPage(page).open();

    await expect(page).toHaveURL('/connect');
    await expect(connect.blockerTitle).toHaveText('Bluetooth is off');
    await expect(connect.notInTheList).toHaveCount(0);
  });
});
