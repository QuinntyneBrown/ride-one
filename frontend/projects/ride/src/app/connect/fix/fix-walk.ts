/** What the rider said the bike's Bluetooth light is doing. */
export type FixLightAnswer = 'blinking' | 'steady' | 'off' | 'cant-tell';

/** What Fix Connection shows: a step can have more than one view (docs/detailed-designs/bike/fix-a-connection). */
export type FixView = 'light' | 'no-power' | 'free' | 'restart' | 'waiting' | 'ready' | 'found';

/** What the last search from a view came to, when it did not connect a bike (L2-188 AC5, AC6). */
export type FixOutcome = 'not-picked' | 'no-answer' | 'bluetooth-off' | 'list-failed';

/** Where the rider is, and what they said and did on the way. */
export interface FixWalk {
  readonly view: FixView;
  /** The step showing or, once the walk has ended, the last one behind the rider; 1 to 4. */
  readonly step: number;
  readonly light: FixLightAnswer | null;
  /** The steps the rider has tried, by number; one behind them that is not here is "Not tried". */
  readonly tried: readonly number[];
  readonly outcome: FixOutcome | null;
}

export const START: FixWalk = { view: 'light', step: 1, light: null, tried: [], outcome: null };

/** The step each view belongs to; a view that ends the walk is no step's and keeps the last. */
const STEP: Readonly<Partial<Record<FixView, number>>> = {
  light: 1,
  'no-power': 1,
  free: 2,
  restart: 3,
  waiting: 3,
  ready: 3,
};

/** The view after each one the rider goes on from. */
const NEXT: Readonly<Partial<Record<FixView, FixView>>> = {
  'no-power': 'light',
  free: 'restart',
  restart: 'waiting',
  waiting: 'ready',
};

/** Whether the walk has ended, so that no step is the current one. */
export function ended(view: FixView): boolean {
  return STEP[view] === undefined;
}

export function show(walk: FixWalk, view: FixView): FixWalk {
  return { ...walk, view, step: STEP[view] ?? walk.step, outcome: null };
}

/** The rider answered step 1 (L2-188 AC2). */
export function answer(walk: FixWalk, light: FixLightAnswer): FixWalk {
  const view = light === 'off' ? 'no-power' : 'free';
  return { ...tried(show(walk, view), 1), light };
}

/** The view the rider goes on to from here, or `null` when there is none. */
export function next(walk: FixWalk): FixView | null {
  return NEXT[walk.view] ?? null;
}

/** The search from this view ended without a bike. Only one that opened the list counts as trying the step. */
export function searched(walk: FixWalk, outcome: FixOutcome): FixWalk {
  const looked = outcome !== 'bluetooth-off' && outcome !== 'list-failed';
  return { ...(looked ? tried(walk, walk.step) : walk), outcome };
}

export function tried(walk: FixWalk, step: number): FixWalk {
  return walk.tried.includes(step) ? walk : { ...walk, tried: [...walk.tried, step] };
}
