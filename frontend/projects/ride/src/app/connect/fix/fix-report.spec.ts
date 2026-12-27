import { type FixFacts, known, report, reportText } from './fix-report';
import { START, answer, show } from './fix-walk';

// Traces to: L2-191 AC2; L2-192 AC5
// What the app says it knows, and the report: only what was checked, and nothing that identifies the bike.
const LAST = new Date(2026, 11, 13, 18, 20).getTime();
const NOW = new Date(2026, 11, 20).getTime();
const facts: FixFacts = {
  bluetoothOn: true,
  noOtherTab: true,
  bike: 'Echelon EX-5s',
  lastConnected: LAST,
};
const ANDROID =
  'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36';
const line = (name: string, of = facts, userAgent = ANDROID) =>
  report(show(answer(START, 'blinking'), 'still-missing'), of, userAgent).find(
    (each) => each.name === name,
  )?.value;

describe('fix-report', () => {
  it('knows only what was checked', () => {
    expect(known(facts, NOW)).toEqual([
      'Bluetooth is on',
      'This browser can reach a bike',
      'No other tab here has the bike',
      'Last connected 13 December, 18:20',
    ]);
    expect(
      known({ ...facts, bluetoothOn: false, noOtherTab: false, lastConnected: null }, NOW),
    ).toEqual([]);
    expect(known(facts, new Date(2027, 0, 2).getTime()).at(-1)).toBe(
      'Last connected 13 December 2026, 18:20',
    );
  });

  it('is six lines of text', () => {
    expect(
      reportText(report(show(answer(START, 'blinking'), 'still-missing'), facts, ANDROID)),
    ).toBe(
      [
        'App: Telo Ride 1, Chrome on Android',
        'Bluetooth: On, and no other tab has the bike',
        'Bike: Echelon EX-5s',
        'Last connected: 13 December 2026, 18:20',
        'Light: Blinking',
        'Not tried: Free the bike, Restart the bike, Check this device',
      ].join('\n'),
    );
  });

  it.each([
    ['ECHEX-3-141844', 'An Echelon bike'],
    ['Schwinn 810 #44812', 'Another smart bike'],
    [null, 'Not known'],
  ])('a bike called %s reads %s', (bike, value) => {
    expect(line('Bike', { ...facts, bike })).toBe(value);
  });

  it.each([
    [
      '(Windows NT 10.0; Win64; x64) Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0',
      'Edge on Windows',
    ],
    ['(X11; CrOS x86_64 14541.0.0) Chrome/143.0.0.0 Safari/537.36', 'Chrome on ChromeOS'],
    ['(Macintosh; Intel Mac OS X 10_15_7) Chrome/143.0.0.0 Safari/537.36', 'Chrome on macOS'],
    ['(Linux; Android 14) SamsungBrowser/27.0 Chrome/125.0.0.0', 'Samsung Internet on Android'],
  ])('%s is %s', (userAgent, name) => {
    expect(line('App', facts, userAgent)).toBe(`Telo Ride 1, ${name}`);
  });
});
