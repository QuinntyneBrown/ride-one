// Acceptance test
// Traces to: L2-193 AC1–4. The active clock drives the plan and finish line even across delayed ticks.
import { CoursesPage } from './pages/courses.page';
import { RideMusicProbe } from './fixtures/ride-music';
import { test, expect } from './fixtures/test';
import { echelonBike, targetResistanceWrite } from './fixtures/echelon';
import { TheClassPage } from './pages/the-class.page';
import { connectBike, RIDE_START } from './fixtures/class-ride';
import { ClassRidePage } from './pages/class-ride.page';
import { ClassDonePage } from './pages/class-done.page';

test('L2-193 remembers Laps independently from Class', async ({ page, bluetooth }) => {
  await bluetooth.remember(echelonBike);
  const home = new TheClassPage(page);
  const courses = new CoursesPage(page);
  await courses.open();
  await courses.course('Caribana Parade').click();
  await expect(home.laps).toBeVisible();
  await home.laps.click();
  await expect(home.title).toHaveText('Caribana Parade');
  await expect(home.duration).toHaveText('15:00');
  await page.reload();
  await expect(home.laps).toHaveAttribute('aria-pressed', 'true');
  await home.classMode.click();
  await expect(home.title).toHaveText('Caribana Parade');
  await courses.back.click();
  await home.chooseVideoClass();
  await expect(home.title).toHaveText('Intervals to the Beat');
});

test('L2-193 draws Caribana and repeats its plan while sound and pause remain available', async ({
  page,
  bluetooth,
}) => {
  test.setTimeout(90000);
  const music = await RideMusicProbe.install(page);
  await page.setViewportSize({ width: 844, height: 390 });
  await page.clock.install({ time: RIDE_START });
  await bluetooth.remember(echelonBike);
  const home = new TheClassPage(page);
  const courses = new CoursesPage(page);
  await courses.open();
  await courses.course('Caribana Parade').click();
  await connectBike(bluetooth);
  await home.laps.click();
  await home.start.click();
  const ride = new ClassRidePage(page);
  await expect(ride.lapStatus).toContainText('Lap 1', { timeout: 9000 });
  await expect(ride.sound).toBeVisible();
  await expect(ride.parade).toBeVisible({ timeout: 45000 });
  await expect(ride.parade).toHaveJSProperty('tagName', 'CANVAS');
  await expect.poll(async () => (await music.tracks())[0]?.paused).toBe(false);
  await ride.sound.click();
  await expect(ride.manageMusic).toBeVisible();
  await ride.sound.click();
  await ride.pause.click();
  await page.clock.fastForward(900000);
  await expect(ride.lapStatus).toContainText('Lap 1');
  await expect.poll(async () => (await music.tracks())[0]?.paused).toBe(true);
  await ride.resume.click();
  await page.clock.fastForward(820000);
  await expect
    .poll(() => bluetooth.writes().map((w) => w.hex))
    .toContain(targetResistanceWrite(11));
  await page.clock.fastForward(80000);
  await expect(ride.lapStatus).toContainText('Lap 2');
  await expect
    .poll(() => bluetooth.writes().filter((w) => w.hex === targetResistanceWrite(13)).length)
    .toBeGreaterThan(1);
  for (const lap of [3, 4]) {
    await page.clock.fastForward(900000);
    await expect(ride.lapStatus).toContainText('Lap ' + lap);
    expect(await music.tracks()).toMatchObject([{ loop: true, paused: false }]);
  }
});
test('L2-193 Finish after four hours includes partial time and keeps only completed laps', async ({
  page,
  bluetooth,
}) => {
  await page.clock.install({ time: RIDE_START });
  await bluetooth.remember(echelonBike);
  const home = new TheClassPage(page);
  const courses = new CoursesPage(page);
  await courses.open();
  await courses.course('Caribana Parade').click();
  await connectBike(bluetooth);
  await home.laps.click();
  await page.clock.pauseAt(RIDE_START + 60000);
  await home.start.click();
  await expect
    .poll(async () => {
      await page.clock.runFor(1);
      return bluetooth.writes().map((w) => w.hex);
    })
    .toContain(targetResistanceWrite(13));
  await page.clock.runFor(3100);
  const ride = new ClassRidePage(page);
  await expect(ride.finishLaps).toBeVisible();
  await page.clock.fastForward(15330000);
  await page.clock.runFor(50);
  await expect(ride.lapStatus).toContainText('Lap 18');
  await ride.finishLaps.click();
  await page.clock.fastForward(9000);
  const done = new ClassDonePage(page);
  await expect
    .poll(async () => {
      await page.clock.runFor(50);
      return done.heading.isVisible();
    })
    .toBe(true);
  await expect(done.heading).toHaveText('17 laps completed');
  await expect(done.bestFact).toContainText('Best lap');
  await expect(done.time).toHaveText('4:15:30');
  await done.done.click();
  await expect
    .poll(async () => {
      await page.clock.runFor(50);
      return home.stats.isVisible();
    })
    .toBe(true);
  await expect(home.stats).toContainText('17');
  await home.classMode.click();
  await page.clock.runFor(50);
  await expect(home.stats).toHaveCount(0);
});

test('Caribana Class completes once at the fifteen-minute line', async ({ page, bluetooth }) => {
  await page.clock.install({ time: RIDE_START });
  await bluetooth.remember(echelonBike);
  const gallery = new CoursesPage(page);
  await gallery.open();
  await gallery.course('Caribana Parade').click();
  const home = new TheClassPage(page);
  await expect(home.classMode).toBeEnabled();
  await home.classMode.click();
  await expect(home.title).toHaveText('Caribana Parade');
  await expect(home.duration).toHaveText('15:00');
  await connectBike(bluetooth);
  await home.start.click();
  const ride = new ClassRidePage(page);
  await expect(ride.parade).toBeVisible({ timeout: 15000 });
  await expect(ride.pause).toBeVisible({ timeout: 9000 });
  await page.clock.fastForward(900000);
  await expect(ride.finishBanner).toBeVisible();
  await page.clock.runFor(10000);
  const done = new ClassDonePage(page);
  await expect(done.time).toHaveText('15:00');
  await expect(done.title).toContainText('Caribana Parade');
  await done.done.click();
  await expect(home.stats).toBeVisible();
  await home.laps.click();
  await expect(home.stats).toHaveCount(0);
});
