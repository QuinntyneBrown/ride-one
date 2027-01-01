import { TestBed } from '@angular/core/testing';
import { TICKER } from '@telo/api';
import { SecondTicker } from '../engine/second-ticker';
import { FitProProtocol } from '../protocol/fitpro-protocol';
import { WebBluetoothHeartRateBand } from './web-bluetooth-heart-rate-band';

const ON = '205,0,6,18,1,24,0,1,1';
const OFF = '205,0,6,18,1,24,0,1,0';

function fakeBand() {
  const writes: string[] = [];
  const notify = Object.assign(new EventTarget(), {
    value: null as DataView | null,
    startNotifications: async () => notify,
  });
  const write = {
    properties: { write: false },
    writeValueWithoutResponse: async (bytes: Uint8Array) => void writes.push(bytes.join(',')),
  };
  const fake = { inReach: true, silent: false, attempts: 0 };
  const server = {
    connected: false,
    connect: async () => {
      fake.attempts++;
      if (fake.silent) await new Promise(() => undefined);
      if (!fake.inReach) throw new DOMException('Out of range', 'NetworkError');
      server.connected = true;
      return server;
    },
    disconnect: () => (server.connected = false),
    getPrimaryService: async () => ({
      getCharacteristic: async (uuid: string) => (uuid === FitProProtocol.notify ? notify : write),
    }),
  };
  const device = Object.assign(new EventTarget(), { id: 'band', gatt: server });
  return Object.assign(fake, {
    writes,
    server,
    bluetooth: { requestDevice: async () => device },
    measure(bpm: number) {
      const frame = [0xcd, 0, 15, 0x15, 1, 0x04, 0, 10, 0, 0, 0, 0, 0, 0, 0, 0, bpm, 0];
      notify.value = new DataView(Uint8Array.from(frame).buffer);
      notify.dispatchEvent(new Event('characteristicvaluechanged'));
    },
    drop() {
      server.connected = false;
      device.dispatchEvent(new Event('gattserverdisconnected'));
    },
  });
}

describe('WebBluetoothHeartRateBand', () => {
  let fake: ReturnType<typeof fakeBand>;
  let band: WebBluetoothHeartRateBand;
  const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);

  beforeEach(() => {
    vi.useFakeTimers();
    fake = fakeBand();
    Object.defineProperty(navigator, 'bluetooth', { value: fake.bluetooth, configurable: true });
    TestBed.configureTestingModule({
      providers: [WebBluetoothHeartRateBand, { provide: TICKER, useClass: SecondTicker }],
    });
    band = TestBed.inject(WebBluetoothHeartRateBand);
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
    delete (navigator as unknown as { bluetooth?: unknown }).bluetooth;
  });

  it('asks for the next measurement after each one, and a second later when it had no pulse', async () => {
    await band.connect();
    expect(fake.writes).toEqual([ON]);
    fake.measure(142);
    await pass(0);
    expect(band.bpm()).toBe(142);
    expect(fake.writes.filter((write) => write === ON)).toHaveLength(2);

    fake.measure(0);
    await pass(0);
    expect(band.bpm()).toBe(142);
    expect(fake.writes.filter((write) => write === ON)).toHaveLength(2);
    await pass(1000);
    expect(fake.writes.filter((write) => write === ON)).toHaveLength(3);
  });

  it('forgets a heart rate after 30 seconds, and sends the start-up requests once per link', async () => {
    await band.connect();
    fake.measure(142);
    await pass(30_000);
    expect(band.bpm()).toBeNull();
    const startUp = FitProProtocol.startUp.map((request) => request.join(','));
    expect(fake.writes.slice(-9)).toEqual([...startUp, ON]);
    fake.writes.length = 0;
    await pass(30_000);
    expect(fake.writes).toEqual([ON]);
  });

  it('gives each silent attempt 15 seconds and the band 45, then lets it go', async () => {
    fake.silent = true;
    void band.connect();
    await pass(14_999);
    expect(fake.attempts).toBe(1);
    await pass(1001);
    expect(fake.attempts).toBe(2);
    await pass(32_000);
    expect(band.state()).toBe('failed');
    const { attempts } = fake;
    await pass(60_000);
    expect(fake.attempts).toBe(attempts);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('keeps looking for a lost band, and stops when the rider disconnects it', async () => {
    await band.connect();
    fake.measure(142);
    await pass(0);
    fake.inReach = false;
    fake.drop();
    await pass(0);
    expect([band.state(), band.bpm()]).toEqual(['reconnecting', null]);
    fake.attempts = 0;
    await pass(15_000); // after 1, 3, 7 and 15 seconds
    expect(fake.attempts).toBe(4);
    await pass(180_000);
    expect(band.state()).toBe('reconnecting');

    band.disconnect();
    fake.attempts = 0;
    await pass(60_000);
    expect([band.state(), fake.attempts, vi.getTimerCount()]).toEqual(['off', 0, 0]);
  });

  it('turns live heart rate off before it lets the band go, and when the app is done with it', async () => {
    await band.connect();
    TestBed.resetTestingModule();
    await pass(0);
    expect(fake.writes.at(-1)).toBe(OFF);
    expect(fake.server.connected).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('lets go of a band that answers after it was given up', async () => {
    let answer: (() => void) | undefined;
    const connect = fake.server.connect;
    fake.server.connect = async () => {
      await new Promise<void>((resolve) => (answer = resolve));
      return connect();
    };
    void band.connect();
    await pass(50_000);
    expect(band.state()).toBe('failed');
    answer!();
    await pass(0);
    expect([band.state(), fake.server.connected]).toEqual(['failed', false]);
  });

  it('ignores a band that answers after the rider cancelled', async () => {
    let answer: (() => void) | undefined;
    const connect = fake.server.connect;
    fake.server.connect = async () => {
      await new Promise<void>((resolve) => (answer = resolve));
      return connect();
    };
    void band.connect();
    await pass(0);
    band.disconnect();
    answer!();
    await pass(0);
    expect([band.state(), fake.writes]).toEqual(['off', []]);
    expect(fake.server.connected).toBe(false);
  });
});
