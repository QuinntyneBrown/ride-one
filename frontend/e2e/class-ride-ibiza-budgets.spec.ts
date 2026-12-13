// Acceptance test
// Traces to: L2-177 AC1, AC2, AC3, AC7
// Description: the course on a low-power tablet stays within its budgets. At the heaviest of its five steps, wherever
// the clock has put the rider, a frame sends the GPU no more than 120,000 triangles in no more than 140 draw calls,
// and makes no shadow map; the map carries no texture; the model is no more than 3 MB gzipped and the music no more
// than 4 MB. The course is drawn in software, once, in the smallest landscape window.
//
// Given the course at its heaviest step, when frames are drawn at 25 places from the grid to the finish, then none
// exceeds 120,000 triangles or 140 draw calls, and no shadow map is made.
// Given the course's model, when it is served, then it carries no texture and is no more than 3 MB gzipped.
// Given the music, when it is served, then it is no more than 4 MB.
import { gzipSync } from 'node:zlib';
import {
  RIDE_START,
  courseDrawnOnPausedClock,
  openTheClassForIbiza,
  startRideInIbizaOnPausedClock,
} from './fixtures/class-ride';
import { IbizaFlyoverPage } from './pages/ibiza-flyover.page';
import { expect, test } from './fixtures/test';

const MEGABYTE = 1024 * 1024;

test.describe('Automatic course detail', () => {
  test.use({ deviceScaleFactor: 1.5 });
  // Given the first increase in resolution, when another smooth window introduces bloom,
  // the course has already prepared its programs during loading.
  test('the first glow in Ibiza needs no new graphics programs on WebGL 2 (L2-177 AC7)', async ({
    page,
    bluetooth,
    webgl,
  }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 844, height: 390 });
    await webgl.withoutWebGpu();
    await webgl.countPrograms();
    const ride = await startRideInIbizaOnPausedClock(page, bluetooth);
    await courseDrawnOnPausedClock(page, ride, 30);
    await page.clock.runFor(16 * 100);
    expect(await ride.courseResolution()).toBeCloseTo(1.5, 2);
    const prepared = await webgl.programs();
    expect(prepared).toBeGreaterThan(0);
    await page.clock.runFor(16 * 96);
    expect(await webgl.programs()).toBe(prepared);
  });

  // Given a 60 Hz display, when the ride gets only one frame per 22 ms, then resolution drops
  // one step every 90 running intervals. A pause before them must cost no frames.
  test('Ibiza lowers resolution when running below 60 fps (L2-177 AC3)', async ({
    page,
    bluetooth,
  }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 844, height: 390 });
    const ride = await startRideInIbizaOnPausedClock(page, bluetooth);
    await courseDrawnOnPausedClock(page, ride, 30);
    await page.clock.runFor(48);
    expect(await ride.courseResolution()).toBeCloseTo(1, 2);
    await ride.pause.click();
    await page.clock.runFor(3000);
    await ride.resume.click();
    await page.clock.runFor(16 * 96);
    expect(await ride.courseResolution(), 'the pause costs no running frames').toBeCloseTo(1.5, 2);
    for (let i = 0; i < 96; i++) await page.clock.fastForward(22);
    expect(await ride.courseResolution()).toBeCloseTo(1, 2);
  });
});

test('a frame anywhere on the course is within 120,000 triangles and 140 draw calls, with no shadow map (L2-177 AC1)', async ({
  page,
  bluetooth,
  course,
}) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 844, height: 390 });
  await course.pin('ultra');
  const ride = await startRideInIbizaOnPausedClock(page, bluetooth);
  await courseDrawnOnPausedClock(page, ride, 20);

  let at = 0;
  for (const second of [0, ...Array.from({ length: 23 }, (_, i) => (i + 1) * 50), 1190]) {
    await page.clock.fastForward((second - at) * 1000);
    at = second;
    await page.clock.runFor(64);
    const drawn = (await course.drawn())!;
    expect(drawn.tier, `at ${second} s`).toBe(4);
    expect(drawn.triangles, `triangles at ${second} s`).toBeGreaterThan(0);
    expect(drawn.triangles, `triangles at ${second} s`).toBeLessThanOrEqual(120_000);
    expect(drawn.drawCalls, `draw calls at ${second} s`).toBeGreaterThan(0);
    expect(drawn.drawCalls, `draw calls at ${second} s`).toBeLessThanOrEqual(140);
    expect(drawn.shadowMap, `shadow map at ${second} s`).toBe(false);
  }
});

test('a frame of the flyover is within 120,000 triangles and 140 draw calls (L2-177 AC1, L2-179)', async ({
  page,
  bluetooth,
  course,
}) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 844, height: 390 });
  await course.pin('ultra');
  await page.clock.install({ time: RIDE_START });
  const home = await openTheClassForIbiza(page, bluetooth);
  await page.clock.pauseAt(RIDE_START + 60_000);
  await home.start.click();
  const flyover = new IbizaFlyoverPage(page);
  await expect(async () => {
    await page.clock.runFor(16);
    await expect(flyover.caption).toContainText('The waterfront', { timeout: 50 });
  }).toPass({ intervals: [0], timeout: 60_000 });

  // The flight is nine seconds: frames from its start to its end.
  for (let step = 0; step < 9; step++) {
    await page.clock.runFor(1000);
    const drawn = (await course.drawn())!;
    expect(drawn.triangles, `triangles ${step + 1} s into the flight`).toBeGreaterThan(0);
    expect(drawn.triangles, `triangles ${step + 1} s into the flight`).toBeLessThanOrEqual(120_000);
    expect(drawn.drawCalls, `draw calls ${step + 1} s into the flight`).toBeLessThanOrEqual(140);
    expect(drawn.shadowMap).toBe(false);
  }
});

test('the course’s model carries no texture and is no more than 3 MB gzipped (L2-177 AC1, AC2)', async ({
  request,
}) => {
  const response = await request.get('/courses/ibiza.glb');
  expect(response.ok()).toBe(true);
  const model = await response.body();
  // A glTF binary: a 12-byte header, then the JSON chunk (length, type, data).
  const jsonLength = model.readUInt32LE(12);
  const json = JSON.parse(model.subarray(20, 20 + jsonLength).toString('utf8')) as {
    textures?: unknown[];
    images?: unknown[];
  };
  expect(json.textures ?? []).toEqual([]);
  expect(json.images ?? []).toEqual([]);
  expect(gzipSync(model).length).toBeLessThanOrEqual(3 * MEGABYTE);
});

test('the music is no more than 4 MB (L2-177 AC2)', async ({ request }) => {
  const response = await request.get('/music/beautiful-boom-bap.mp3');
  expect(response.ok()).toBe(true);
  expect((await response.body()).length).toBeLessThanOrEqual(4 * MEGABYTE);
});
