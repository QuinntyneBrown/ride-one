// Acceptance test for L2-195 AC4 and AC6. Simulate the production URL prefix on localhost.
import { test, expect } from './fixtures/test';
import { echelonBike } from './fixtures/echelon';
import { connectBike } from './fixtures/class-ride';
import { CoursesPage } from './pages/courses.page';
import { TheClassPage } from './pages/the-class.page';
import { ClassRidePage } from './pages/class-ride.page';

for (const missing of [false, true]) {
  test(
    'Published Prairie scenery ' + (missing ? 'falls back to the workout' : 'loads only on demand'),
    async ({ page, bluetooth }) => {
      const name = 'Prairie Paceline';
      const files: string[] = [];
      await page.route(
        (url) => url.pathname === '/',
        async (route) => {
          const response = await route.fetch();
          const body = (await response.text()).replace(
            '</head>',
            '<meta name="course-assets" content="/published/"></head>',
          );
          await route.fulfill({ response, body });
        },
      );
      await page.route('**/published/*', async (route) => {
        const url = new URL(route.request().url());
        files.push(url.pathname.slice('/published/'.length));
        if (missing) return route.fulfill({ status: 404, body: '' });
        url.pathname = url.pathname.replace('/published/', '/courses/');
        await route.continue({ url: url.href });
      });
      await bluetooth.remember(echelonBike);
      const gallery = new CoursesPage(page);
      await gallery.open();
      await gallery.search.fill(name);
      await gallery.course(name).click();
      const detail = new TheClassPage(page);
      await expect(detail.title).toHaveText(name);
      expect(files).toEqual([]);
      await connectBike(bluetooth);
      await detail.start.click();
      const ride = new ClassRidePage(page);
      await expect
        .poll(() => files)
        .toEqual(expect.arrayContaining(['prairie.course.json', 'prairie.glb']));
      if (missing) await expect(ride.courseNotice).toBeVisible();
      else {
        await expect(ride.scene(name)).toBeVisible({ timeout: 25000 });
        expect(files).toContain('prairie-wheat.webp');
      }
      await expect(ride.pause).toBeVisible({ timeout: 9000 });
    },
  );
}
