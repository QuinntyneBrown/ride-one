// L2-174. Inspect light reaching the course box, including at the lowest step
// without bloom. A small region can move with the frame. No screenshot baseline.
import { courseDrawnOnPausedClock, startRideInIbizaOnPausedClock } from './fixtures/class-ride';
import { test, expect } from './fixtures/test';
import type { Page } from '@playwright/test';
import type { ClassRidePage } from './pages/class-ride.page';

async function colours(
  page: Page,
  ride: ClassRidePage,
  left: number,
  top: number,
  width: number,
  height: number,
) {
  const box = (await ride.courseCanvas.boundingBox())!;
  const clip = {
    x: box.x + box.width * left,
    y: box.y + box.height * top,
    width: box.width * width,
    height: box.height * height,
  };
  const shot = await page.screenshot({ clip });
  return page.evaluate(async (data) => {
    const bytes = Uint8Array.from(atob(data), (x) => x.charCodeAt(0));
    const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
    const ctx = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d')!;
    ctx.drawImage(bitmap, 0, 0);
    const pixels = ctx.getImageData(0, 0, bitmap.width, bitmap.height).data;
    const stride = bitmap.width * 4;
    bitmap.close();
    let turquoise = 0;
    let pine = 0;
    let petals = 0;
    let mosaic = 0;
    let cyan = 0;
    let coral = 0;
    let gaps = 0;
    let red = 0,
      gold = 0,
      blue = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      const r = pixels[i]!,
        g = pixels[i + 1]!,
        b = pixels[i + 2]!;
      // Count both directions because fronds radiate away from the crown.
      if (r < 90 && g < 110 && b < 110) {
        if (i % stride >= 4 && pixels[i - 4]! > 164) gaps++;
        if (i >= stride && pixels[i - stride]! > 164) gaps++;
      }
      if (g > r + 35 && b > r + 37 && g > 95 && g > b - 35) turquoise++;
      if (g > r + 13 && g > b + 7 && g > 32 && r < 90) pine++;
      if (r > 169 && r > g + 86 && b > g + 21 && b < r - 12) petals++;
      if (b > r + 26 && b > g + 10 && r < 105 && b > 75) mosaic++;
      if (b > 188 && g > 175 && r < 128) cyan++;
      if (r > 213 && g < 123 && b < 139 && b > 39) coral++;
      if (r > 235 && g < 95 && b < 85) red++;
      if (r > 248 && g > 223 && b > 164) gold++;
      if (b > r + 30 && b > g + 10 && g > 75) blue++;
    }
    return { red, coral, cyan, mosaic, petals, pine, turquoise, gold, blue, gaps };
  }, shot.toString('base64'));
}

// Given the lowest detail, when the rider passes the first terraces,
// the rear light is a distinct red point on the seat post.
test('the rear lamp shines at dusk without bloom', async ({ page, bluetooth, course }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 1194, height: 834 });
  await course.pin('low');
  const ride = await startRideInIbizaOnPausedClock(page, bluetooth);
  await courseDrawnOnPausedClock(page, ride, 30);
  await page.clock.fastForward(12000);
  await page.clock.runFor(64);
  expect((await colours(page, ride, 0.29, 0.52, 0.075, 0.1)).red).toBeGreaterThan(10);
});

// Given a turn towards the headland, when the road faces the setting sun,
// the sky has a bright core and a bank of cooler cloud above the horizon.
test('sky light changes with the direction of the road', async ({ page, bluetooth, course }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 1194, height: 834 });
  await course.pin('low');
  const ride = await startRideInIbizaOnPausedClock(page, bluetooth);
  await courseDrawnOnPausedClock(page, ride, 30);
  await page.clock.fastForward(500000);
  await page.clock.runFor(208);
  expect((await colours(page, ride, 0.13, 0, 0.76, 0.23)).gold).toBeGreaterThan(200);
  // On the approach to the headland, sky shows between the palm leaflets.
  expect((await colours(page, ride, 0.24, 0.04, 0.18, 0.21)).gaps).toBeGreaterThan(800);
  await page.clock.fastForward(375000);
  await page.clock.runFor(208);
  expect((await colours(page, ride, 0.2, 0, 0.72, 0.14)).blue).toBeGreaterThan(1000);
});
// Given a gloss on the road, when the sun is ahead, the foreground shows a
// warm streak and a cool sky reflection away from it even without bloom.
test('the sun and sky reflect separately in the asphalt', async ({ page, bluetooth, course }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 1194, height: 834 });
  await course.pin('low');
  const ride = await startRideInIbizaOnPausedClock(page, bluetooth);
  await courseDrawnOnPausedClock(page, ride, 30);
  await page.clock.fastForward(1196000);
  await page.clock.runFor(208);
  expect((await colours(page, ride, 0.49, 0.43, 0.11, 0.4)).gold).toBeGreaterThan(35);
  expect((await colours(page, ride, 0.61, 0.54, 0.19, 0.32)).blue).toBeGreaterThan(1000);
});

// Given the first effort, when the anchorage is beside the rider, then the sea is distinct from the cliffs and the road.
test('the bay opens onto turquoise water', async ({ page, bluetooth, course }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 1194, height: 834 });
  await course.pin('low');
  const ride = await startRideInIbizaOnPausedClock(page, bluetooth);
  await courseDrawnOnPausedClock(page, ride, 30);
  await page.clock.fastForward(150000);
  await page.clock.runFor(208);
  expect((await colours(page, ride, 0.01, 0.21, 0.31, 0.2)).turquoise).toBeGreaterThan(850);
});

// Given the open bay, when the first climb begins, then evergreen crowns rise beside the road.
test('pines on the inland skyline', async ({ page, bluetooth, course }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 1194, height: 834 });
  await course.pin('low');
  const ride = await startRideInIbizaOnPausedClock(page, bluetooth);
  await courseDrawnOnPausedClock(page, ride, 30);
  await page.clock.fastForward(150000);
  await page.clock.runFor(208);
  expect((await colours(page, ride, 0.76, 0.04, 0.23, 0.3)).pine).toBeGreaterThan(950);
});

// Given the first terraces, when the rider draws alongside them, then the flowering vines stand out against the plaster.
test('bougainvillea over the terrace', async ({ page, bluetooth, course }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 1194, height: 834 });
  await course.pin('low');
  const ride = await startRideInIbizaOnPausedClock(page, bluetooth);
  await courseDrawnOnPausedClock(page, ride, 30);
  await page.clock.fastForward(20000);
  await page.clock.runFor(208);
  expect((await colours(page, ride, 0.71, 0.01, 0.285, 0.37)).petals).toBeGreaterThan(1250);
});

// Given the bay, when the bend reveals the promenade, then a band of blue tile follows the kerb.
test('blue mosaic on the promenade', async ({ page, bluetooth, course }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 1194, height: 834 });
  await course.pin('low');
  const ride = await startRideInIbizaOnPausedClock(page, bluetooth);
  await courseDrawnOnPausedClock(page, ride, 30);
  await page.clock.fastForward(70000);
  await page.clock.runFor(208);
  expect((await colours(page, ride, 0.79, 0.416, 0.19, 0.078)).mosaic).toBeGreaterThan(340);
});

// Given the first climb, when the gate comes into view, then cool light bars stand out against the warm arch.
test('light bars on the first effort', async ({ page, bluetooth, course }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 1194, height: 834 });
  await course.pin('low');
  const ride = await startRideInIbizaOnPausedClock(page, bluetooth);
  await courseDrawnOnPausedClock(page, ride, 30);
  await page.clock.fastForward(148000);
  await page.clock.runFor(208);
  expect((await colours(page, ride, 0.22, 0.01, 0.56, 0.37)).cyan).toBeGreaterThan(630);
});

// Given the final straight, when the rider approaches the golden arch, then coral rays reach over the road.
test('the final sunburst frames the sunset', async ({ page, bluetooth, course }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 1194, height: 834 });
  await course.pin('low');
  const ride = await startRideInIbizaOnPausedClock(page, bluetooth);
  await courseDrawnOnPausedClock(page, ride, 30);
  await page.clock.fastForward(1196000);
  await page.clock.runFor(208);
  expect((await colours(page, ride, 0.23, 0.015, 0.54, 0.268)).coral).toBeGreaterThan(4000);
});
