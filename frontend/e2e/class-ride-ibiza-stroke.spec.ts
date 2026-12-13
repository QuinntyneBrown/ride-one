// L2-174 AC10, AC11. Given a ride at 60 rpm, when a quarter second passes,
// the upper pedal travels forward and the camera sees the drive side.
// Given a complete revolution, both shoes keep the baked ankles on their pedals.
import { courseDrawnOnPausedClock, startRideInIbizaOnPausedClock } from './fixtures/class-ride';
import { ECHELON_NOTIFY, workoutFrame } from './fixtures/echelon';
import { test, expect } from './fixtures/test';

for (const stance of ['seated', 'standing'])
  test(`the upper pedal moves forward at the reported cadence while ${stance}`, async ({
    page,
    bluetooth,
    course,
  }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width: 844, height: 390 });
    // The steep ramp of the effort at 6:00.
    await course.pin('low', 0, true, stance === 'standing' ? 2460 : 0);
    const ride = await startRideInIbizaOnPausedClock(page, bluetooth);
    await courseDrawnOnPausedClock(page, ride, 30);
    // Let the running frame loop take over from the countdown before the first pedal stroke.
    await page.clock.runFor(64);
    await bluetooth.notify(ECHELON_NOTIFY, workoutFrame(60));
    for (let step = 1; step <= 33; step++) {
      await page.clock.runFor(32);
      const { stroke } = (await course.drawn())!;

      const angle = step * 0.032 * 2 * Math.PI;
      expect(Math.abs(stroke.rightZ - (0.09 - 0.1725 * Math.sin(angle)))).toBeLessThan(0.02);
      expect(Math.abs(stroke.rightY - (0.28 + 0.1725 * Math.cos(angle)))).toBeLessThan(0.02);
      expect(stroke.ankleGap).toBeLessThan(0.004);
      expect(stroke.riderX).toBeLessThan(0.46);
      expect(stroke.riderX).toBeGreaterThan(0.22);
    }
    await bluetooth.notify(ECHELON_NOTIFY, workoutFrame(0));
    await page.clock.runFor(32);
    const held = (await course.drawn())!.stroke;
    await page.clock.runFor(64);
    const stopped = (await course.drawn())!.stroke;
    expect(stopped.rightZ).toEqual(held.rightZ);
    expect(stopped.rightY).toEqual(held.rightY);
  });

// Given 90 rpm on the ramp at 6:00, when the rider rises through the 5–7% gradient,
// the stroke keeps its speed and both ankles stay within 4 mm of their shoes.
test('the rider keeps a forward stroke while rising out of the saddle (L2-174 AC11)', async ({
  page,
  bluetooth,
  course,
  webgl,
}) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 844, height: 390 });
  await webgl.withoutWebGpu();
  await course.pin('high', 0, true, 2428);
  const ride = await startRideInIbizaOnPausedClock(page, bluetooth);
  await courseDrawnOnPausedClock(page, ride, 30);
  await page.clock.runFor(64);

  // The roll from 2,428 m to 2,455 m crosses the entire transition on the shipped course.
  const turn = 2 * Math.PI;
  const advance = turn * (90 / 60) * 0.032;
  let previous: number | undefined;
  let metres = 0;
  for (let step = 0; step < 128; step++) {
    if (step % 32 === 0) await bluetooth.notify(ECHELON_NOTIFY, workoutFrame(90));
    await page.clock.runFor(32);
    const drawn = (await course.drawn())!;
    metres = drawn.metres;
    if (step === 0) expect(metres).toBeLessThan(2433);
    const { rightY, rightZ, ankleGap } = drawn.stroke;
    const up = rightY - 0.28;
    const forward = 0.09 - rightZ;
    const angle = Math.atan2(forward, up);
    if (previous !== undefined) expect((angle - previous + turn) % turn).toBeCloseTo(advance, 5);
    expect(Math.hypot(up, forward)).toBeCloseTo(0.1725, 5);
    expect(ankleGap).toBeLessThan(0.004);
    previous = angle;
  }
  expect(metres).toBeGreaterThan(2452);
});
