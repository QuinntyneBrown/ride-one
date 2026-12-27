import type { BikeHolder } from '@telo/api';

/** What the rider said the bike's Bluetooth light is doing. */
export type FixLightAnswer = 'blinking' | 'steady' | 'off' | 'cant-tell';

/** What Fix Connection shows: a step can have more than one view (docs/detailed-designs/bike/fix-a-connection). */
export type FixView =
  | 'light'
  | 'no-power'
  | 'tab'
  | 'free'
  | 'restart'
  | 'waiting'
  | 'ready'
  | 'device'
  | 'show-all'
  | 'found'
  | 'still-missing'
  | 'still-off';

/** What the last search from a view came to, when it did not connect a bike (L2-188 AC5, AC6). */
export type FixOutcome =
  'not-picked' | 'no-answer' | 'not-a-bike' | 'bluetooth-off' | 'list-failed';

/** Where the rider is, and what they said and did on the way. */
export interface FixWalk {
  readonly view: FixView;
  /** The step showing or, once the walk has ended, the last one behind the rider; 1 to 4. */
  readonly step: number;
  readonly light: FixLightAnswer | null;
  /** The steps the rider has tried, by number; one behind them that is not here is "Not tried". */
  readonly tried: readonly number[];
  /** The rider opened this step from the end of the walk, and goes back there after it (L2-192 AC3). */
  readonly returning: boolean;
  /** The other tab that has the bike, while the walk is about it (L2-189 AC4). */
  readonly holder: BikeHolder | null;
  readonly outcome: FixOutcome | null;
}

export const START: FixWalk = {
  view: 'light',
  step: 1,
  light: null,
  tried: [],
  returning: false,
  holder: null,
  outcome: null,
};

/** The step each view belongs to; the walk that found no bike has all four behind it, and one that did, the last. */
const STEP: Readonly<Partial<Record<FixView, number>>> = {
  light: 1,
  'no-power': 1,
  tab: 2,
  free: 2,
  restart: 3,
  waiting: 3,
  ready: 3,
  device: 4,
  'show-all': 4,
  'still-missing': 4,
  'still-off': 4,
};

/** The views that end the walk, so that no step is the current one. */
const ENDS: readonly FixView[] = ['found', 'still-missing', 'still-off'];

/** The view that opens each step, by the step's number. */
const OPENS: Readonly<Record<number, FixView>> = {
  1: 'light',
  2: 'free',
  3: 'restart',
  4: 'device',
};

/** The view after each one the rider goes on from. */
const NEXT: Readonly<Partial<Record<FixView, FixView>>> = {
  'no-power': 'light',
  free: 'restart',
  restart: 'waiting',
  waiting: 'ready',
  ready: 'device',
  device: 'show-all',
  'show-all': 'still-missing',
};

export function ended(view: FixView): boolean {
  return ENDS.includes(view);
}

export function show(walk: FixWalk, view: FixView): FixWalk {
  const returning = walk.returning && !ended(view);
  return { ...walk, view, step: STEP[view] ?? walk.step, returning, outcome: null };
}

/** Another tab has the bike (L2-189 AC4): the walk opens on that, with nothing to learn from the light. */
export function heldBy(holder: BikeHolder): FixWalk {
  return { ...tried(show(START, 'tab'), 1), holder };
}

/** Opens a step again from the end of the walk, to come back there after it (L2-192 AC3). */
export function reopen(walk: FixWalk, step: number): FixWalk {
  return { ...show(walk, OPENS[step]), returning: true };
}

/** The steps behind the rider that they have not tried, by number. */
export function notTried(walk: FixWalk): number[] {
  return [1, 2, 3, 4].filter((step) => step <= walk.step && !walk.tried.includes(step));
}

/** Where each answer leads (L2-188 AC2): a blinking light passes over freeing and restarting a bike that is free. */
const OF_LIGHT: Readonly<Record<FixLightAnswer, FixView>> = {
  blinking: 'device',
  steady: 'free',
  off: 'no-power',
  'cant-tell': 'free',
};

/** The rider answered step 1. */
export function answer(walk: FixWalk, light: FixLightAnswer): FixWalk {
  const view = OF_LIGHT[light];
  return { ...tried(show(walk, view), 1), light };
}

/**
 * The view the rider goes on to from here, or `null` when there is none. In a step opened from the end, the last of
 * its views goes back there.
 */
export function next(walk: FixWalk): FixView | null {
  const view = NEXT[walk.view] ?? null;
  return view === null ? null : from(walk, view);
}

/** The view after this one for a rider who does not do what it asks: past the restart, not into its minute. */
export function past(walk: FixWalk): FixView | null {
  return walk.view === 'restart' ? from(walk, 'device') : next(walk);
}

function from(walk: FixWalk, view: FixView): FixView {
  return walk.returning && STEP[view] !== walk.step ? 'still-missing' : view;
}

/** The search from this view ended without a bike. Only one that opened the list counts as trying the step. */
export function searched(walk: FixWalk, outcome: FixOutcome): FixWalk {
  const looked = outcome !== 'bluetooth-off' && outcome !== 'list-failed';
  return { ...(looked ? tried(walk, walk.step) : walk), outcome };
}

export function tried(walk: FixWalk, step: number): FixWalk {
  return walk.tried.includes(step) ? walk : { ...walk, tried: [...walk.tried, step] };
}
