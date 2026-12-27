import { SUPPORTED_BIKES } from '@telo/domain';
import { type FixLightAnswer, type FixWalk, notTried } from './fix-walk';
import { LIGHTS, STEP_NAMES } from './fix-words';

/** What the app has checked of this device, never what it supposes (L2-191 AC2). */
export interface FixFacts {
  readonly bluetoothOn: boolean;
  /** Whether every other tab here has been asked, and none has the bike (L2-189 AC4). */
  readonly noOtherTab: boolean;
  /** The bike's name as it was remembered or picked, or `null` when there has been none. */
  readonly bike: string | null;
  /** When this device last connected to the bike, in milliseconds, or `null` when that is not known. */
  readonly lastConnected: number | null;
}

export interface FixReportLine {
  readonly name: string;
  readonly value: string;
}

const NOT_KNOWN = 'Not known';

/** "What we know", a fact a line; one the app does not have is left out (L2-191 AC2). */
export function known(facts: FixFacts, now: number): string[] {
  const { bluetoothOn, noOtherTab, lastConnected } = facts;
  return [
    ...(bluetoothOn ? ['Bluetooth is on', 'This browser can reach a bike'] : []),
    ...(noOtherTab ? ['No other tab here has the bike'] : []),
    ...(lastConnected === null ? [] : [`Last connected ${dateAndTime(lastConnected, now)}`]),
  ];
}

/** "What we checked", in the order it is read out to someone helping (L2-192 AC5). */
export function report(walk: FixWalk, facts: FixFacts, userAgent: string): FixReportLine[] {
  const missed = notTried(walk).map((step) => STEP_NAMES[step - 1]);
  return [
    { name: 'App', value: `Telo Ride 1, ${browser(userAgent)}` },
    { name: 'Bluetooth', value: bluetooth(facts) },
    { name: 'Bike', value: model(facts.bike) },
    {
      name: 'Last connected',
      value: facts.lastConnected === null ? NOT_KNOWN : dateAndTime(facts.lastConnected),
    },
    { name: 'Light', value: light(walk.light) },
    { name: 'Not tried', value: missed.join(', ') || 'Nothing' },
  ];
}

/** The report as the text Copy report copies: its lines, and nothing else. */
export function reportText(lines: readonly FixReportLine[]): string {
  return lines.map(({ name, value }) => `${name}: ${value}`).join('\n');
}

function bluetooth({ bluetoothOn, noOtherTab }: FixFacts): string {
  return `${bluetoothOn ? 'On' : 'Off'}${noOtherTab ? ', and no other tab has the bike' : ''}`;
}

function light(answer: FixLightAnswer | null): string {
  return LIGHTS.find((card) => card.light === answer)?.name ?? NOT_KNOWN;
}

/** The bike's model. Any other name is the bike's own, which can hold its serial number, so only its make is told. */
function model(name: string | null): string {
  if (name === null) return NOT_KNOWN;
  if (SUPPORTED_BIKES.some((bike) => bike.label === name)) return name;
  return /^ech/i.test(name) ? 'An Echelon bike' : 'Another smart bike';
}

/** "13 December, 18:20" in the device's own time; with the year unless it is `now`'s. */
function dateAndTime(at: number, now?: number): string {
  const date = new Date(at);
  const thisYear = now !== undefined && new Date(now).getFullYear() === date.getFullYear();
  const day = date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    ...(thisYear ? {} : { year: 'numeric' }),
  });
  const time = date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  return `${day}, ${time}`;
}

const BROWSERS: readonly (readonly [RegExp, string])[] = [
  [/\bEdgA?\//, 'Edge'],
  [/\bOPR\//, 'Opera'],
  [/\bSamsungBrowser\//, 'Samsung Internet'],
  [/\bChrome\//, 'Chrome'],
];

const SYSTEMS: readonly (readonly [RegExp, string])[] = [
  [/\bAndroid\b/, 'Android'],
  [/\bCrOS\b/, 'ChromeOS'],
  [/\bWindows\b/, 'Windows'],
  [/\bMac OS X\b/, 'macOS'],
  [/\bLinux\b/, 'Linux'],
];

/** "Chrome on Android". */
function browser(userAgent: string): string {
  const name = (of: typeof BROWSERS, other: string) =>
    of.find(([pattern]) => pattern.test(userAgent))?.[1] ?? other;
  return `${name(BROWSERS, 'another browser')} on ${name(SYSTEMS, 'another system')}`;
}
