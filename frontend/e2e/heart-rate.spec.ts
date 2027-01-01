// Acceptance test
// Traces to: L2-196 AC1 to AC10, AC12
// Description: Class Ride's Heart rate tile connects a smart band and shows its heart rate, and the ride is the same
// with or without one.
//
// Given no band, when Class Ride shows, then the tile offers "Connect band".
// Given the band was picked, when it sends a measurement, then the tile shows it and the next is asked for.
// Given the band hangs up, when it can be reached, then nothing shows; when it cannot, "Reconnecting…" does.
// Given the band never answers, when 45 seconds have passed, then the tile offers "Try again" and says why.
import type { Page } from '@playwright/test';
import {
  BAND_NOTIFY,
  BAND_SERVICE,
  HEART_RATE_OFF,
  HEART_RATE_ON,
  bandWrites,
  brookstoneBand,
  measurement,
} from './fixtures/band';
import { startClassRide } from './fixtures/class-ride';
import type { ApiFixture } from './fixtures/api';
import type { FakeBluetooth } from './fixtures/fake-bluetooth';
import { expect, test } from './fixtures/test';
import type { ClassRidePage } from './pages/class-ride.page';
import { TheClassPage } from './pages/the-class.page';

/** A ride with the band connected and its first measurement asked for. */
async function rideWithBand(
  page: Page,
  bluetooth: FakeBluetooth,
  api: ApiFixture,
): Promise<ClassRidePage> {
  const ride = await startClassRide(page, bluetooth, api);
  await bluetooth.offerBand(brookstoneBand);
  await ride.connectBand.click();
  await expect.poll(() => bandWrites(bluetooth)).toEqual([HEART_RATE_ON]);
  await page.clock.runFor(100);
  await expect(ride.disconnectBand).toBeVisible();
  return ride;
}

test(
  'the rider connects their band and sees their heart rate (L2-196 AC1, AC2, AC5, AC12)',
  { tag: '@critical' },
  async ({ page, bluetooth, api }) => {
    const ride = await startClassRide(page, bluetooth, api);
    expect((await ride.connectBand.boundingBox())!.height).toBeGreaterThanOrEqual(48);
    await bluetooth.offerBand(brookstoneBand);

    await ride.connectBand.click();
    await expect.poll(() => bandWrites(bluetooth)).toEqual([HEART_RATE_ON]);
    expect(bluetooth.requests().at(-1)!.filters).toEqual([
      { services: [BAND_SERVICE] },
      { name: 'BROOKSTONE' },
      { manufacturerData: [{ companyIdentifier: 0xaa01 }] },
    ]);
    await page.clock.runFor(100);
    await expect(ride.heartRateNumber).toHaveText('—');

    await bluetooth.notify(BAND_NOTIFY, measurement(142));
    await page.clock.runFor(250);
    await expect(ride.heartRateNumber).toHaveText('142');
    await expect(ride.heartRate).toContainText('bpm');
    // The next measurement is asked for, and the band's frame acknowledged.
    await expect
      .poll(() => bandWrites(bluetooth))
      .toEqual([HEART_RATE_ON, HEART_RATE_ON, 'DC 00 05 15 01 00 12 01']);

    await bluetooth.notify(BAND_NOTIFY, measurement(240));
    await page.clock.runFor(250);
    await expect(ride.heartRateNumber).toHaveText('142');
  },
);

test('a chooser closed without a pick returns to Connect band (L2-196 AC2)', async ({
  page,
  bluetooth,
  api,
}) => {
  const ride = await startClassRide(page, bluetooth, api);
  await bluetooth.cancelChooser();
  await ride.connectBand.click();
  await page.clock.runFor(100);

  await expect(ride.connectBand).toBeVisible();
  await expect(ride.bandNotice).toBeHidden();
});

test('a heart rate that stops coming is not shown for long, and is asked for again (L2-196 AC6)', async ({
  page,
  bluetooth,
  api,
}) => {
  const ride = await rideWithBand(page, bluetooth, api);
  await bluetooth.notify(BAND_NOTIFY, measurement(142));
  await page.clock.runFor(29_000);
  await expect(ride.heartRateNumber).toHaveText('142');
  const asked = bandWrites(bluetooth).length;

  await page.clock.runFor(3_000);
  await expect(ride.heartRateNumber).toHaveText('—');
  await expect.poll(() => bandWrites(bluetooth).slice(asked)).toContain(HEART_RATE_ON);
});

test('a band that hangs up is taken up again unseen, and one that is gone is looked for (L2-196 AC7, AC10)', async ({
  page,
  bluetooth,
  api,
}) => {
  const ride = await rideWithBand(page, bluetooth, api);
  await bluetooth.notify(BAND_NOTIFY, measurement(142));
  await page.clock.runFor(1_000);

  let before = bandWrites(bluetooth).length;
  await bluetooth.dropBand();
  await expect.poll(() => bandWrites(bluetooth).slice(before)).toEqual([HEART_RATE_ON]);
  await page.clock.runFor(100);
  await expect(ride.heartRateNumber).toHaveText('142');
  await expect(ride.heartRateHint).toBeHidden();

  await bluetooth.notify(BAND_NOTIFY, measurement(143));
  await bluetooth.bandInReach(false);
  await bluetooth.dropBand();
  await page.clock.runFor(100);
  await expect(ride.heartRateHint).toHaveText('Reconnecting…');
  await expect(ride.heartRateNumber).toHaveText('—');
  // The bike and the ride carry on.
  await expect(ride.lost).toBeHidden();
  await expect(ride.pause).toBeVisible();

  before = bandWrites(bluetooth).length;
  await bluetooth.bandInReach(true);
  await page.clock.runFor(1_000);
  await expect.poll(() => bandWrites(bluetooth).slice(before)).toEqual([HEART_RATE_ON]);
  await bluetooth.notify(BAND_NOTIFY, measurement(150));
  await page.clock.runFor(100);
  await expect(ride.heartRateNumber).toHaveText('150');
  await expect(ride.heartRateHint).toBeHidden();
});

test('a band that does not answer can be cancelled, and is given up after 45 seconds (L2-196 AC3, AC4)', async ({
  page,
  bluetooth,
  api,
}) => {
  const ride = await startClassRide(page, bluetooth, api);
  await bluetooth.offerBand(brookstoneBand);
  await bluetooth.bandInReach(false);

  await ride.connectBand.click();
  await page.clock.runFor(100);
  await ride.cancelBand.click();
  await page.clock.runFor(100);
  await expect(ride.connectBand).toBeVisible();

  await ride.connectBand.click();
  // Each attempt fails in the browser's own time, so the clock goes a second at a time.
  for (let second = 0; second < 40; second++) await page.clock.runFor(1_000);
  await expect(ride.cancelBand).toBeVisible();
  for (let second = 0; second < 15; second++) await page.clock.runFor(1_000);
  await expect(ride.retryBand).toBeVisible();
  await expect(ride.bandNotice).toHaveText(
    'Your band didn’t answer. Disconnect it from the FitPro2 phone app, then try again.',
  );

  await bluetooth.bandInReach(true);
  await ride.retryBand.click();
  await expect.poll(() => bandWrites(bluetooth)).toEqual([HEART_RATE_ON]);
  await page.clock.runFor(100);
  await expect(ride.bandNotice).toBeHidden();
});

test('the band stays connected from one ride to the next, until the rider disconnects it (L2-196 AC8, AC9)', async ({
  page,
  bluetooth,
  api,
}) => {
  const ride = await rideWithBand(page, bluetooth, api);
  await ride.leave.click();
  await page.clock.runFor(1_000);
  expect(await bluetooth.holdsBand()).toBe(true);
  await new TheClassPage(page).start.click();
  await expect(async () => {
    await page.clock.runFor(100);
    await expect(ride.disconnectBand).toBeVisible({ timeout: 50 });
  }).toPass();

  await ride.disconnectBand.click();
  await expect.poll(() => bandWrites(bluetooth).at(-1)).toBe(HEART_RATE_OFF);
  await page.clock.runFor(100);
  await expect(ride.connectBand).toBeVisible();
  await expect.poll(() => bluetooth.holdsBand()).toBe(false);
  expect(await bluetooth.held()).toBe(true);
});
