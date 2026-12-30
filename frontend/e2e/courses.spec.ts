import { connectBike, RIDE_START } from './fixtures/class-ride';
import { ClassRidePage } from './pages/class-ride.page';
// Acceptance test
// Traces to L2-195 AC1 and AC2.
import { test, expect } from './fixtures/test';
import { echelonBike } from './fixtures/echelon';
import { CoursesPage } from './pages/courses.page';
import { TheClassPage } from './pages/the-class.page';

test('search and filter the gallery and return to the same selection', async ({
  page,
  bluetooth,
}) => {
  await bluetooth.remember(echelonBike);
  const gallery = new CoursesPage(page);
  await gallery.open();
  await expect(gallery.search).toBeVisible();
  await gallery.search.fill('Sant Antoni');
  await gallery.duration.selectOption('long');
  await expect(gallery.course('Ibiza Sunset Strip')).toHaveCount(0);
  await gallery.clear.click();
  await gallery.search.fill('Ibiza');
  await gallery.course('Ibiza Sunset Strip').click();
  const detail = new TheClassPage(page);
  await expect(detail.title).toHaveText('Ibiza Sunset Strip');
  await detail.laps.click();
  await expect(detail.duration).toHaveText('20:00');
  await gallery.back.click();
  await expect(gallery.search).toHaveValue('Ibiza');
});

test('Ibiza laps cross at twenty minutes and keep riding', async ({ page, bluetooth }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.install({ time: RIDE_START });
  await bluetooth.remember(echelonBike);
  const gallery = new CoursesPage(page);
  await gallery.open();
  await gallery.course('Ibiza Sunset Strip').click();
  await connectBike(bluetooth);
  const detail = new TheClassPage(page);
  await detail.laps.click();
  await detail.start.click();
  const ride = new ClassRidePage(page);
  await expect(ride.lapStatus).toContainText('Lap 1', { timeout: 9000 });
  await expect(ride.course).toBeVisible({ timeout: 15000 });
  await page.clock.fastForward(950000);
  await expect(ride.lapStatus).toContainText('Lap 1');
  await page.clock.fastForward(250000);
  await expect(ride.lapStatus).toContainText('Lap 2');
  await expect(ride.finishLaps).toBeVisible();
});
