import type { FixCard, FixLightCard, FixStepName, FixTip } from '@telo/components';
import { type FixOutcome, type FixView, type FixWalk, ended, next } from './fix-walk';

/** A step's title, the line under it and its tip (L2-188 to L2-191, docs/mocks/pages/fix-connection/). */
export interface FixWords {
  readonly title: string;
  readonly lead: string;
  readonly tip: FixTip | null;
}

/** What a button in the foot does: opens the browser's list, or goes on to the next view. */
export interface FixWay {
  readonly label: string;
  readonly does: 'look' | 'next';
}

/** The foot: what the last search came to, the main button and the other one. */
export interface FixFoot {
  readonly status: string | null;
  readonly main: FixWay;
  readonly quiet: FixWay | null;
}

const STEP_NAMES = ['Check the light', 'Free the bike', 'Restart the bike', 'Check this device'];

export const LIGHTS: readonly FixLightCard[] = [
  { light: 'blinking', name: 'Blinking', how: 'Usually free to connect' },
  { light: 'steady', name: 'Steady', how: 'Usually connected to something' },
  { light: 'off', name: 'Off', how: 'Asleep, or no power' },
  { light: 'cant-tell', name: "Can't tell", how: 'No light, or it is out of sight' },
];

export const POWER: readonly FixCard[] = [
  { name: 'Push the adapter in at both ends', how: 'At the wall and where it meets the bike.' },
  { name: 'Try another socket', how: 'Plug in a lamp first, to be sure the socket works.' },
  { name: 'Pedal for 10 seconds', how: 'The bike sleeps when nobody is riding.' },
];

export const HOLDERS: readonly FixCard[] = [
  { name: 'Close the Echelon app', how: 'Fully, on every phone and tablet that has it.' },
  {
    name: 'Close Telo Ride 1 on other devices',
    how: 'An open tab takes the bike back by itself.',
  },
  {
    name: 'Close other riding apps',
    how: 'Zwift, QZ or anything else that has used the bike.',
  },
  {
    name: 'Forget the bike in Bluetooth settings',
    how: 'On any phone, tablet or laptop that lists it.',
  },
];

export const RESTART: readonly FixCard[] = [
  { name: 'Turn Bluetooth off on your other devices', how: 'Or they can take the bike again.' },
  { name: 'Unplug the bike at the wall', how: 'Switching off the screen is not enough.' },
  { name: 'Wait 60 seconds', how: 'We count it for you.' },
  { name: 'Plug it back in and pedal', how: 'Wait for the beep and the blinking light.' },
];

const QUICKEST: FixTip = {
  strong: 'Quickest:',
  text: 'turn Bluetooth off on every other device nearby.',
};

/** What the last search came to (L2-188 AC5, AC6). */
const OUTCOMES: Readonly<Record<FixOutcome, string>> = {
  'not-picked': 'No bike picked. Try the next step.',
  'no-answer': "The bike didn't answer. Try the next step.",
  'bluetooth-off': 'Bluetooth is off. Turn it on, then look again.',
  'list-failed': 'The bike list didn’t open. Look again.',
};

/** The four steps, and where each stands (L2-188 AC7). */
export function stepNames(walk: FixWalk): FixStepName[] {
  return STEP_NAMES.map((name, index) => {
    const step = index + 1;
    if (step > walk.step) return { name, mark: 'to-come' };
    if (step === walk.step && !ended(walk.view)) return { name, mark: 'current' };
    return { name, mark: walk.tried.includes(step) ? 'done' : 'not-tried' };
  });
}

const WORDS: Readonly<Record<Exclude<FixView, 'free' | 'found'>, FixWords>> = {
  light: {
    title: 'Check the light',
    lead: 'Pedal for a few seconds to wake the bike. What is its Bluetooth light doing?',
    tip: null,
  },
  'no-power': {
    title: 'Get the light on',
    lead: 'With the light off, the bike has no power or is still asleep. Nothing can connect to it yet.',
    tip: null,
  },
  restart: {
    title: 'Restart the bike',
    lead: 'Taking the power away ends any connection the bike is still holding on to.',
    tip: null,
  },
  waiting: {
    title: 'Leave it unplugged',
    lead: 'A minute without power ends any connection the bike was holding.',
    tip: {
      strong: 'While you wait,',
      text: 'check that Bluetooth is off on your other devices.',
    },
  },
  ready: {
    title: 'Plug it back in',
    lead: 'Then pedal for a few seconds, and search before anything else can take the bike.',
    tip: null,
  },
};

/** The words of the step showing; `null` for a view that ends the walk, which has its own. */
export function stepWords(walk: FixWalk): FixWords | null {
  if (walk.view === 'found') return null;
  if (walk.view !== 'free') return WORDS[walk.view];
  // Only a steady light makes it likely. The app cannot see a held bike and never says one is (L2-189 AC1, AC2).
  return walk.light === 'steady'
    ? {
        title: 'Most likely, another device has your bike',
        lead: 'A steady light usually means something is connected. While it is, the bike is in no other list.',
        tip: QUICKEST,
      }
    : {
        title: 'Another device may have your bike',
        lead: 'A bike talks to one device at a time. While something else has it, it is in no other list.',
        tip: QUICKEST,
      };
}

/** The foot of the view showing, or `null` when it has no buttons there. */
export function foot(walk: FixWalk): FixFoot | null {
  switch (walk.view) {
    case 'light':
    case 'waiting':
    case 'found':
      return null;
    case 'no-power':
      return { status: null, main: { label: 'The light is on', does: 'next' }, quiet: null };
    case 'restart':
      return { status: null, main: { label: 'It is unplugged', does: 'next' }, quiet: null };
    case 'free':
    case 'ready':
      return search(walk);
  }
}

/** A view that searches: the search first, and the way on first once one has ended without a bike (L2-188 AC5). */
function search(walk: FixWalk): FixFoot {
  const status = walk.outcome && OUTCOMES[walk.outcome];
  const again: FixWay = { label: 'Look again', does: 'look' };
  const onwards = next(walk) !== null;
  const skip: FixWay | null = onwards ? { label: 'Skip this step', does: 'next' } : null;
  switch (walk.outcome) {
    case null:
      return { status, main: { label: 'Look for my bike', does: 'look' }, quiet: skip };
    case 'bluetooth-off':
    case 'list-failed':
      return { status, main: again, quiet: skip };
    default:
      return onwards
        ? { status, main: { label: 'Next step', does: 'next' }, quiet: again }
        : { status, main: again, quiet: null };
  }
}
