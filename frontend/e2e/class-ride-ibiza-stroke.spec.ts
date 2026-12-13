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
    for (let step = 1; step <= 16; step++) {
      await page.clock.runFor(64);
      const { stroke } = (await course.drawn())!;

      const angle = step * 0.064 * 2 * Math.PI;
      expect(Math.abs(stroke.rightZ - (0.09 - 0.1725 * Math.sin(angle)))).toBeLessThan(0.02);
      expect(Math.abs(stroke.rightY - (0.28 + 0.1725 * Math.cos(angle)))).toBeLessThan(0.02);
      expect(stroke.ankleGap).toBeLessThan(0.008);
      expect(stroke.riderX).toBeLessThan(0.46);
      expect(stroke.riderX).toBeGreaterThan(0.22);
    }
    await bluetooth.notify(ECHELON_NOTIFY, workoutFrame(0));
    await page.clock.runFor(32);
    const held = (await course.drawn())!.stroke.rightZ;
    await page.clock.runFor(64);
    expect((await course.drawn())!.stroke.rightZ).toEqual(held);
  });
