// Acceptance test
// Traces to L2-195 AC1–5. Supply a course and native duration to qualify each additional release.
import { test, expect } from './fixtures/test';
import { echelonBike } from './fixtures/echelon';
import { CoursesPage } from './pages/courses.page';
import { TheClassPage } from './pages/the-class.page';
import { ClassRidePage } from './pages/class-ride.page';
import { connectBike, RIDE_START } from './fixtures/class-ride';

const name = process.env['RIDE_COURSE'] ?? 'Prairie Paceline';
const seconds = Number(process.env['RIDE_SECONDS'] ?? 1800);
for (const laps of [false, true]) {
  test(
    name + ' completes its plan in ' + (laps ? 'Laps' : 'Class'),
    async ({ page, bluetooth }) => {
      test.setTimeout(60000);
      await page.clock.install({ time: RIDE_START });
      await bluetooth.remember(echelonBike);
      const gallery = new CoursesPage(page);
      await gallery.open();
      await gallery.search.fill(name);
      await expect(gallery.course(name)).toBeVisible();
      await gallery.course(name).click();
      const detail = new TheClassPage(page);
      await expect(detail.title).toHaveText(name);
      await connectBike(bluetooth);
      await (laps ? detail.laps : detail.classMode).click();
      await detail.start.click();
      const ride = new ClassRidePage(page);
      await expect(ride.scene(name)).toBeVisible({ timeout: 35000 });
      await expect(ride.pause).toBeVisible({ timeout: 9000 });
      await page.clock.fastForward((seconds - (await ride.clockSeconds())) * 1000);
      if (laps) {
        await expect(ride.lapStatus).toContainText('Lap 2');
        await expect(ride.finishLaps).toBeVisible();
        await expect(ride.scene(name)).toBeVisible();
      } else await expect(ride.finishBanner).toBeVisible();
    },
  );
}
