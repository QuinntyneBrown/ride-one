// Unit test
// Traces to: L2-177 AC3
// A window of 90 intervals can raise detail at display pace. Missing two target refreshes
// costs a step, and a lost step cannot be regained in the same ride.
import { FrameBudget } from './frame-budget';

const PERIOD = 1000 / 60;

/** Judges `frames` frames of `cost` ms each, and returns each step the budget took. */
function run(budget: FrameBudget, frames: number, cost: number, period = PERIOD): number[] {
  const steps: number[] = [];
  for (let frame = 0; frame < frames; frame++) {
    const step = budget.frame(cost, period);
    if (step !== 0) steps.push(step);
  }
  return steps;
}

describe('FrameBudget', () => {
  it('starts on the step it is given, and takes no step before 90 frames', () => {
    const budget = new FrameBudget(5, 1);
    expect(budget.tier).toBe(1);
    expect(run(budget, 89, PERIOD)).toEqual([]);
    expect(budget.tier).toBe(1);
  });

  it('steps up through the five while frames keep the display’s pace, and stops at the highest', () => {
    const budget = new FrameBudget(5, 1);
    expect(run(budget, 90 * 6, PERIOD)).toEqual([1, 1, 1]);
    expect(budget.tier).toBe(4);
  });

  it.each([1.1, 1.2, 1.5])('steps down when each frame takes %s refreshes at 60 Hz', (factor) => {
    const budget = new FrameBudget(5, 2);
    expect(run(budget, 90 * 3, PERIOD * factor)).toEqual([-1, -1]);
    expect(budget.tier).toBe(0);
  });

  it.each([
    [0, 1],
    [1, 0],
    [2, -1],
  ])('judges a 60 Hz window with %i missed refreshes', (missed, step) => {
    const budget = new FrameBudget(5, 1);
    expect(run(budget, 89, PERIOD)).toEqual([]);
    expect(budget.frame((1 + missed) * PERIOD, PERIOD)).toBe(step);
  });

  it('holds at 80 fps on a 120 Hz screen and steps down at 55 fps', () => {
    const budget = new FrameBudget(5, 2);
    expect(run(budget, 90, 1000 / 80, 1000 / 120)).toEqual([]);
    expect(run(budget, 90, 1000 / 55, 1000 / 120)).toEqual([-1]);
  });

  it('can raise detail at 30 fps on a 30 Hz screen', () => {
    expect(run(new FrameBudget(5, 1), 90, 1000 / 30, 1000 / 30)).toEqual([1]);
  });

  it('steps down over 1.6 of the period, to the lowest at the least, and steps up no more', () => {
    const budget = new FrameBudget(5, 1);
    expect(run(budget, 90 * 3, PERIOD * 1.7)).toEqual([-1]);
    expect(budget.tier).toBe(0);
    expect(run(budget, 90 * 3, PERIOD)).toEqual([]);
    expect(budget.tier).toBe(0);
  });

  it('judges the average of the 90, not any one frame', () => {
    const budget = new FrameBudget(5, 1);
    const steps: number[] = [];
    for (let frame = 0; frame < 90; frame++) {
      const step = budget.frame(frame === 0 ? 400 : 10, PERIOD);
      if (step !== 0) steps.push(step);
    }
    // One 400 ms frame among 89 of 10 ms averages 14.3 ms: faster than display pace.
    expect(steps).toEqual([1]);
  });

  it('starts again at 90 frames when told, as a new display period does', () => {
    const budget = new FrameBudget(5, 1);
    run(budget, 80, PERIOD * 2);
    budget.restart();
    expect(run(budget, 89, PERIOD * 2)).toEqual([]);
  });
});
