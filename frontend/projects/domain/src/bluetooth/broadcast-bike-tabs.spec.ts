// Unit test
// Traces to: L2-189 AC4, AC5; L2-129 AC2
// Description: the tabs of one browser find each other: one that has the bike names it and lets go when asked, one that
// has none stays silent and counts as absent after a second, and a message it does not know is no message. A channel
// that delivers at once stands in for the browser's.
import { Injector } from '@angular/core';
import { BIKE_CONNECTION, type BleState } from '@telo/api';
import { BroadcastBikeTabs, TAB_ANSWER_MS } from './broadcast-bike-tabs';

class FakeChannel extends EventTarget {
  static open: FakeChannel[] = [];
  constructor() {
    super();
    FakeChannel.open.push(this);
  }
  postMessage(data: unknown): void {
    for (const other of FakeChannel.open.filter((channel) => channel !== this))
      other.dispatchEvent(new MessageEvent('message', { data }));
  }
  close(): void {
    FakeChannel.open = FakeChannel.open.filter((channel) => channel !== this);
  }
}

describe('BroadcastBikeTabs', () => {
  const tab = (ble: BleState, name = 'Echelon EX-5s') => {
    const connection = {
      ble: () => ble,
      bike: () => ({ name }),
      holds: () => ble !== 'idle',
      release: vi.fn(),
    };
    const injector = Injector.create({
      providers: [{ provide: BIKE_CONNECTION, useValue: connection }, BroadcastBikeTabs],
    });
    return { connection, tabs: injector.get(BroadcastBikeTabs) };
  };

  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('BroadcastChannel', FakeChannel);
  });
  afterEach(() => {
    FakeChannel.open = [];
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it.each([
    ['connected', true],
    ['disconnected', false],
  ] as const)('a tab whose bike is %s names it', async (ble, connected) => {
    tab(ble);

    await expect(tab('idle').tabs.holder()).resolves.toEqual({ bike: 'Echelon EX-5s', connected });
    expect(vi.getTimerCount()).toBe(0);
  });

  it('a tab without the bike is silent, and counts as absent after a second', async () => {
    tab('idle');
    const asked = tab('idle').tabs.holder();

    await vi.advanceTimersByTimeAsync(TAB_ANSWER_MS);

    await expect(asked).resolves.toBeNull();
  });

  it('asked to, the tab that has the bike lets go, and says so at once', async () => {
    const other = tab('connected');

    await tab('idle').tabs.takeOver();

    expect(other.connection.release).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('a name is cut to 64 characters, and a message it does not know is no answer', async () => {
    const asking = tab('idle').tabs;
    const strange = new FakeChannel();
    const asked = asking.holder();
    for (const data of [null, 'mine', { kind: 'else' }, { kind: 'mine', bike: 5 }])
      strange.postMessage(data);
    strange.postMessage({ kind: 'mine', bike: 'x'.repeat(100), connected: 'yes' });

    await expect(asked).resolves.toEqual({ bike: 'x'.repeat(64), connected: false });
  });

  it('closes its channel and ends its wait with its owner', async () => {
    const { tabs } = tab('idle');
    const asked = tabs.holder();

    tabs.ngOnDestroy();

    await expect(asked).resolves.toBeNull();
    expect(FakeChannel.open).toEqual([]);
    expect(vi.getTimerCount()).toBe(0);
  });
});
