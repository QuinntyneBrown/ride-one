// Acceptance test
// Traces to: L2-187 AC3 to AC5
// Description: a bike that is picked and then stays silent, or cannot be connected to, never leaves Connect Bike on
// "Pairing…" and is never held by the page (docs/mocks/pages/connect-bike/no-answer).
//
// Given a picked bike that sends nothing, when 15 seconds have passed, then a status says the bike did not answer, the
// page has let go of it, and Try again connects to the same bike without the chooser.
// Given a picked bike that refuses the connection, when it fails, then the same status shows at once, without the
// 15 seconds, and never says that the bike list did not open.
import { ECHELON_NOTIFY, echelonBike, workoutFrame } from './fixtures/echelon';
import { expect, test } from './fixtures/test';
import { ConnectBikePage } from './pages/connect-bike.page';

test.describe('A bike that does not answer', () => {
  test(
    'a silent bike is given up after 15 seconds and let go of, and Try again reaches it without the chooser',
    { tag: '@critical' },
    async ({ page, bluetooth }) => {
      await page.clock.install();
      await bluetooth.offer(echelonBike);
      const connect = new ConnectBikePage(page);
      await connect.open();
      await connect.pair();
      await expect.poll(() => bluetooth.writes().length).toBe(3);
      await expect(connect.pairButton).toHaveText('Pairing…');
      expect(await bluetooth.held()).toBe(true);

      await page.clock.runFor(15_000);

      await expect(connect.stuck).toHaveRole('status');
      await expect(connect.stuckTitle).toHaveText("The bike didn't answer");
      await expect(connect.stuckBody).toHaveText(
        'We reached your Echelon EX-5s, but heard nothing from it for 15 seconds. We have let go of it, so you can try again.',
      );
      await expect(connect.pairArea).toHaveCount(0);
      await expect(connect.blocker).toHaveCount(0);
      expect(await bluetooth.held()).toBe(false);

      await connect.tryAgain.click();
      await expect(connect.pairButton).toHaveText('Pairing…');
      await expect.poll(() => bluetooth.writes().length).toBe(6);
      await bluetooth.notify(ECHELON_NOTIFY, workoutFrame(80));

      await expect(connect.pairButton).toHaveText('Paired');
      expect(bluetooth.requests()).toHaveLength(1);
    },
  );

  test('a bike that refuses the connection says so at once, and never blames the bike list', async ({
    page,
    bluetooth,
  }) => {
    await bluetooth.offer(echelonBike);
    await bluetooth.switchOff();
    const connect = new ConnectBikePage(page);
    await connect.open();

    await connect.pair();

    await expect(connect.stuckTitle).toHaveText("The bike didn't answer");
    await expect(connect.stuckBody).toHaveText(
      'We could not connect to your Echelon EX-5s. We have let go of it, so you can try again.',
    );
    await expect(connect.blocker).toHaveCount(0);
    expect(await bluetooth.held()).toBe(false);
  });
});
