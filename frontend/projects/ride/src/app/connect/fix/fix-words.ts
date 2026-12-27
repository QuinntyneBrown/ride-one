import type { BikeHolder } from '@telo/api';
import type { FixAdvice, FixCard, FixLightCard, FixStepName, FixTip } from '@telo/components';
import { type FixOutcome, type FixView, type FixWalk, ended, notTried } from './fix-walk';

/** A step's title, the line under it and its tip (L2-188 to L2-191, docs/mocks/pages/fix-connection/). */
export interface FixWords {
  readonly title: string;
  readonly lead: string;
  readonly tip: FixTip | null;
}

/** What a button in the foot does: opens the browser's list, goes on, says the light is still off, or starts over. */
export interface FixWay {
  readonly label: string;
  readonly does: 'look' | 'next' | 'skip' | 'still-off' | 'start-over' | 'use-here' | 'class';
}

/** The foot: what the last search came to, the main button and the other one. */
export interface FixFoot {
  readonly status: string | null;
  readonly main: FixWay;
  readonly quiet: FixWay | null;
}

export const STEP_NAMES = [
  'Check the light',
  'Free the bike',
  'Restart the bike',
  'Check this device',
];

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

export const DEVICE: readonly FixCard[] = [
  {
    name: 'Turn Bluetooth off and on again',
    how: 'In this device’s settings, not only in the browser.',
  },
  { name: 'Forget the bike here too', how: 'If this device’s own Bluetooth settings list it.' },
  {
    name: 'Allow nearby devices',
    how: 'Android: Settings, Apps, Chrome, Permissions. Turn Location on too.',
  },
  {
    name: 'Close the browser fully, then come back',
    how: 'A closed tab can leave the bike connected.',
  },
];

const QUICKEST: FixTip = {
  strong: 'Quickest:',
  text: 'turn Bluetooth off on every other device nearby.',
};

/** What the last search came to (L2-188 AC5, AC6). */
const OUTCOMES: Readonly<Record<FixOutcome, string>> = {
  'not-picked': 'No bike picked. Try the next step.',
  'no-answer': "The bike didn't answer. Try the next step.",
  'not-a-bike': 'That is not a bike we can ride with. Look for a name that starts with ECH.',
  'bluetooth-off': 'Bluetooth is off. Turn it on, then look again.',
  'list-failed': 'The bike list didn’t open. Look again.',
};

const ECHELON_APP: FixAdvice = {
  title: 'Try the Echelon app',
  body: 'If it cannot find the bike either, the fault is in the bike. Echelon support can help.',
};
/** Worded as reported, because the app cannot tell which software the bike runs (L2-192 AC2). */
const UPDATE: FixAdvice = {
  title: 'Think back to an update',
  body: 'Echelon software since July 2025 is reported to shut out other apps. If only the Echelon app works, that may be why.',
};

/** Where to look next at each end; without power, an update has nothing to do with it (L2-192 AC2, AC4). */
export function advice(view: FixView): readonly FixAdvice[] {
  return view === 'still-off' ? [ECHELON_APP] : [ECHELON_APP, UPDATE];
}

/** The four steps, and where each stands (L2-188 AC7). */
export function stepNames(walk: FixWalk): FixStepName[] {
  return STEP_NAMES.map((name, index) => {
    const step = index + 1;
    if (step > walk.step) return { name, mark: 'to-come' };
    if (step === walk.step && !ended(walk.view)) return { name, mark: 'current' };
    return { name, mark: walk.tried.includes(step) ? 'done' : 'not-tried' };
  });
}

type FixEndView = 'found' | 'still-missing' | 'still-off';

const WORDS: Readonly<Record<Exclude<FixView, 'tab' | 'free' | FixEndView>, FixWords>> = {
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
  device: {
    title: 'Check this device',
    lead: 'The bike may be free by now. Make sure this device can see it.',
    tip: null,
  },
  'show-all': {
    title: 'Show every Bluetooth device',
    lead: 'This list leaves nothing out. Either the bike is in it, or the bike is not calling out at all.',
    tip: null,
  },
};

/** The words of the view showing; `null` once the bike is found, which has its own. */
export function stepWords(walk: FixWalk): FixWords | null {
  switch (walk.view) {
    case 'found':
      return null;
    case 'still-off':
      return {
        title: 'The bike has no power',
        lead: 'Until its light comes on, no app can connect. The adapter is the usual cause.',
        tip: null,
      };
    case 'still-missing':
      return {
        title: 'We still cannot find your bike',
        lead: notTried(walk).length
          ? 'Some steps are still open. Try those first.'
          : 'We have run out of things to fix from here. This is where to look next.',
        tip: null,
      };
    case 'tab':
      return heldByTab(walk.holder);
    case 'free':
      return holding(walk);
    default:
      return WORDS[walk.view];
  }
}

function heldByTab(holder: BikeHolder | null): FixWords {
  const bike = holder?.bike || 'bike';
  return {
    title: 'Another Telo Ride 1 tab has your bike',
    lead: holder?.connected
      ? `It is open in this browser and connected to your ${bike}. The bike talks to one tab at a time.`
      : `It is open in this browser and keeps trying to connect to your ${bike}. The bike talks to one tab at a time.`,
    tip: null,
  };
}

function holding(walk: FixWalk): FixWords {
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

const SKIP: FixWay = { label: 'Skip this step', does: 'skip' };

/** The foot of the view showing, or `null` when it has no buttons there. */
export function foot(walk: FixWalk): FixFoot | null {
  switch (walk.view) {
    case 'light':
    case 'waiting':
      return null;
    case 'no-power':
      return {
        status: null,
        main: { label: 'The light is on', does: 'next' },
        quiet: { label: 'It is still off', does: 'still-off' },
      };
    case 'tab':
      return { status: null, main: { label: 'Use it here', does: 'use-here' }, quiet: null };
    case 'restart':
      return { status: null, main: { label: 'It is unplugged', does: 'next' }, quiet: SKIP };
    case 'free':
    case 'ready':
    case 'device':
      return search(walk, 'Look for my bike', 'Next step');
    case 'show-all':
      return search(walk, 'Show every device', 'It was not there');
    case 'found':
      return { status: null, main: { label: 'Go to the class', does: 'class' }, quiet: null };
    case 'still-missing':
    case 'still-off':
      return { status: null, main: { label: 'Start over', does: 'start-over' }, quiet: null };
  }
}

/** A view that searches: the search first, and the way on first once one has ended without a bike (L2-188 AC5). */
function search(walk: FixWalk, look: string, onwards: string): FixFoot {
  const again: FixWay = { label: 'Look again', does: 'look' };
  switch (walk.outcome) {
    case null:
      return { status: null, main: { label: look, does: 'look' }, quiet: SKIP };
    case 'bluetooth-off':
    case 'list-failed':
      return { status: OUTCOMES[walk.outcome], main: again, quiet: SKIP };
    default:
      return {
        status:
          walk.view === 'show-all' && walk.outcome === 'not-picked'
            ? 'No bike picked.'
            : OUTCOMES[walk.outcome],
        main: { label: onwards, does: 'next' },
        quiet: again,
      };
  }
}
