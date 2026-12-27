import { type FixView, type FixWalk, START, answer, next, searched, show } from './fix-walk';
import { foot, stepNames } from './fix-words';

// Traces to: L2-188 AC2, AC4 to AC7
// The walk through Fix Connection's views, the marks on its steps and what the foot offers, one case a rule.
const at = (view: FixView, light: 'steady' | 'cant-tell' = 'steady'): FixWalk =>
  show(answer(START, light), view);
const marks = (walk: FixWalk) => stepNames(walk).map((step) => step.mark);

describe('fix-walk', () => {
  it.each([
    ['steady', 'free'],
    ['cant-tell', 'free'],
    ['off', 'no-power'],
  ] as const)('a light that is %s opens %s', (light, view) => {
    expect(answer(START, light)).toMatchObject({ view, light, outcome: null });
  });

  it('marks the step showing, the ones to come, and the ones behind by whether they were tried', () => {
    expect(marks(START)).toEqual(['current', 'to-come', 'to-come', 'to-come']);
    expect(marks(at('free'))).toEqual(['done', 'current', 'to-come', 'to-come']);
    expect(marks(show(at('free'), 'restart'))).toEqual(['done', 'not-tried', 'current', 'to-come']);
    const looked = searched(at('free'), 'not-picked');
    expect(marks(show(looked, 'restart'))).toEqual(['done', 'done', 'current', 'to-come']);
  });

  it('once found, no step is current, and the later ones were not needed', () => {
    expect(marks(show(searched(at('free'), 'not-picked'), 'found'))).toEqual([
      'done',
      'done',
      'to-come',
      'to-come',
    ]);
  });

  it('a search that could not open the list does not count as trying the step', () => {
    for (const outcome of ['bluetooth-off', 'list-failed'] as const)
      expect(searched(at('free'), outcome).tried).toEqual([1]);
    for (const outcome of ['not-picked', 'no-answer'] as const)
      expect(searched(at('free'), outcome).tried).toEqual([1, 2]);
  });

  it('what a search came to goes with the view', () => {
    expect(show(searched(at('free'), 'not-picked'), 'restart').outcome).toBeNull();
  });

  it('goes from freeing the bike to the restart, its minute and plugging it back in', () => {
    expect(next(at('free'))).toBe('restart');
    expect(next(at('restart'))).toBe('waiting');
    expect(next(at('waiting'))).toBe('ready');
  });

  it('the main button searches, goes on after a search without a bike, and searches again when there was none', () => {
    expect(foot(at('free'))?.main).toEqual({ label: 'Look for my bike', does: 'look' });
    expect(foot(searched(at('free'), 'no-answer'))?.main).toEqual({
      label: 'Next step',
      does: 'next',
    });
    expect(foot(searched(at('free'), 'bluetooth-off'))?.main).toEqual({
      label: 'Look again',
      does: 'look',
    });
  });
});
