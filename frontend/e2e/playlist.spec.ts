// Acceptance test
// Traces to L2-194 AC1–4. Use the fixture's local player and keep the course files on hold.
import { ManageMusicPage } from './pages/manage-music.page';
import { test, expect } from './fixtures/test';
import { CourseFiles } from './fixtures/course-files';
import { startRideInIbiza, startRideInIbizaOnPausedClock } from './fixtures/class-ride';

let files: CourseFiles;
test.beforeEach(async ({ page }) => {
  files = await CourseFiles.install(page);
  files.hold();
});
test.afterEach(async () => files.dispose());

test('the second playlist entry selects the supplied video and keeps the class choice separate', async ({
  page,
  bluetooth,
  youtube,
}) => {
  const ride = await startRideInIbiza(page, bluetooth);
  await ride.sound.click();
  await ride.soundChoice('YouTube video').check();
  await expect(ride.videoChoice('Video 2')).toBeVisible();
  await ride.videoChoice('Video 2').check();
  await expect.poll(async () => (await youtube.players()).at(-1)?.videoId).toBe('uxzgYztkaB4');
  await expect(ride.videoChoice('The class video')).toBeVisible();
  await ride.soundChoice('YouTube audio').check();
  await expect(ride.videoChoice('Video 2')).toBeChecked();
});
test('short videos repeat through delayed ticks and resume at the wrapped ride time', async ({
  page,
  bluetooth,
  youtube,
}) => {
  const ride = await startRideInIbizaOnPausedClock(page, bluetooth);
  await ride.sound.click();
  await page.clock.runFor(50);
  await ride.soundChoice('YouTube video').check();
  await page.clock.runFor(100);
  await expect.poll(async () => (await youtube.players()).length).toBe(1);
  await page.clock.runFor(100);
  await page.clock.fastForward(10000);
  await youtube.end(10);
  await page.clock.runFor(100);
  expect((await youtube.players())[0].playing).toBe(true);
  expect(await youtube.time()).toBeLessThan(1);
  await page.clock.fastForward(35000);
  await page.clock.runFor(1000);
  expect(Math.abs((await youtube.time()) - ((await ride.clockSeconds()) % 10))).toBeLessThan(1.6);
  await ride.pause.click();
  await page.clock.runFor(100);
  await youtube.end(10);
  expect((await youtube.players())[0].playing).toBe(false);
  await ride.resume.click();
  await page.clock.runFor(100);
  expect(Math.abs((await youtube.time()) - ((await ride.clockSeconds()) % 10))).toBeLessThan(1.6);
});

test('manage music validates links, saves edits and falls back when a selection is removed', async ({
  page,
  bluetooth,
  youtube,
}) => {
  const ride = await startRideInIbiza(page, bluetooth);
  const editor = new ManageMusicPage(page);
  await ride.sound.click();
  await expect(ride.manageMusic).toBeVisible();
  await ride.manageMusic.click();
  const link = editor.field('YouTube link');
  await link.fill('https://example.org/watch?v=abcdefghijk');
  await editor.button('Add video').click();
  await expect(editor.warning).toContainText('YouTube');
  await link.fill('https://youtu.be/uxzgYztkaB4');
  await editor.button('Add video').click();
  await expect(editor.warning).toContainText('already');
  await link.fill('https://youtu.be/abcdefghijk?list=mix');
  await editor.field('Video name').fill('Climb');
  await editor.button('Add video').click();
  await editor.button('Move video 3 up').click();
  await expect(editor.field('Video 2 name')).toHaveValue('Climb');
  await editor.field('Video 2 name').fill('Climbing');
  await editor.button('Save').click();
  await ride.sound.click();
  await ride.soundChoice('YouTube video').check();
  await ride.videoChoice('Climbing').check();
  await expect.poll(async () => (await youtube.players()).at(-1)?.videoId).toBe('abcdefghijk');
  await ride.manageMusic.click();
  await editor.button('Remove video 2').click();
  await editor.button('Cancel').click();
  await ride.sound.click();
  await expect(ride.videoChoice('Climbing')).toBeChecked();
  await ride.manageMusic.click();
  await editor.button('Remove video 2').click();
  await editor.button('Save').click();
  await ride.sound.click();
  await expect(ride.videoChoice('Default video')).toBeChecked();
  await expect(ride.videoChoice('Climbing')).toHaveCount(0);
});
