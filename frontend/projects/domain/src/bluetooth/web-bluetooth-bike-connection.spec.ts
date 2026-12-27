// Unit test
// Traces to: L2-016 AC3; L2-017 AC1, AC3 to AC5; L2-027 AC4
// Description: after a drop the connection tries the same device again on its own, sends the last target resistance
// before anything else once it is back, lets Reconnect try at once, and writes every Web Bluetooth error to the
// console as name: message. A fake device stands in for navigator.bluetooth; Vitest's fake clock moves time.
import { TestBed } from '@angular/core/testing';
import { TICKER } from '@telo/api';
import { Subject } from 'rxjs';
import { EchelonProtocol, toHex } from '../protocol/echelon-protocol';
import { RETRY_MS } from './device-reconnector';
import { ANSWER_MS, WebBluetoothBikeConnection } from './web-bluetooth-bike-connection';

const FRAME = [0xf0, 0xd1, 0x09, 0x00, 0x05, 0x00, 0x00, 0x00, 0x00, 0x00, 0x50, 0x00, 0x1f];
const INIT = ['F0 A1 00 91', 'F0 A3 00 93', 'F0 B0 01 01 A2'];

/** An Echelon behind a fake `navigator.bluetooth`: it records writes and can drop, switch off and notify. */
function fakeEchelon(name = 'ECH-EX5S-141844') {
  const writes: string[] = [];
  let on = true;
  const notify = Object.assign(new EventTarget(), {
    value: null as DataView | null,
    startNotifications: async () => notify,
  });
  const write = {
    writeValueWithResponse: async (bytes: Uint8Array) => void writes.push(toHex(bytes)),
  };
  const server = {
    connected: false,
    connect: async () => {
      if (!on) throw new DOMException('Bluetooth Device is no longer in range.', 'NetworkError');
      server.connected = true;
      return server;
    },
    disconnect: () => (server.connected = false),
    getPrimaryServices: async () => [
      {
        uuid: EchelonProtocol.service,
        getCharacteristic: async (uuid: string) =>
          uuid === EchelonProtocol.notify ? notify : write,
      },
    ],
  };
  const device = Object.assign(new EventTarget(), {
    id: 'bike-1',
    name,
    gatt: server,
  });
  return {
    writes,
    server,
    bluetooth: { requestDevice: async () => device },
    frame() {
      notify.value = new DataView(Uint8Array.from(FRAME).buffer);
      notify.dispatchEvent(new Event('characteristicvaluechanged'));
    },
    drop() {
      server.connected = false;
      device.dispatchEvent(new Event('gattserverdisconnected'));
    },
    switch(state: boolean) {
      on = state;
    },
  };
}

describe('WebBluetoothBikeConnection', () => {
  let bike: ReturnType<typeof fakeEchelon>;
  let connection: WebBluetoothBikeConnection;
  let errors: unknown[];

  /** Lets the initialisation's 300 ms gaps pass, then sends the bike's first frame. */
  const initialiseAndStream = async () => {
    await vi.advanceTimersByTimeAsync(700);
    bike.frame();
    await vi.advanceTimersByTimeAsync(0);
  };

  beforeEach(async () => {
    vi.useFakeTimers();
    bike = fakeEchelon();
    Object.defineProperty(navigator, 'bluetooth', { value: bike.bluetooth, configurable: true });
    errors = [];
    vi.spyOn(console, 'error').mockImplementation((text: unknown) => void errors.push(text));
    TestBed.configureTestingModule({
      providers: [
        WebBluetoothBikeConnection,
        { provide: TICKER, useValue: { seconds: new Subject<number>() } },
      ],
    });
    connection = TestBed.inject(WebBluetoothBikeConnection);
    await connection.requestBike();
    const connected = connection.connect();
    await initialiseAndStream();
    await connected;
  });

  afterEach(() => {
    connection.ngOnDestroy();
    Reflect.deleteProperty(navigator, 'bluetooth');
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('reads disconnected on a drop, and connected again once a retry reaches the bike (AC1)', async () => {
    bike.drop();
    expect(connection.ble()).toBe('disconnected');

    await vi.advanceTimersByTimeAsync(RETRY_MS);
    await initialiseAndStream();

    expect(connection.ble()).toBe('connected');
  });

  it('sends the last target resistance again before anything else after a reconnect (AC4)', async () => {
    await connection.setResistance(12);
    bike.drop();
    bike.writes.length = 0;

    await vi.advanceTimersByTimeAsync(RETRY_MS);
    await initialiseAndStream();

    expect(bike.writes).toEqual([...INIT, toHex(EchelonProtocol.setResistance(12))]);
  });

  it('sends no resistance after a reconnect once the target is forgotten: the ride is over (L2-093 AC3)', async () => {
    await connection.setResistance(12);
    connection.forgetTarget();
    bike.drop();
    bike.writes.length = 0;

    await vi.advanceTimersByTimeAsync(RETRY_MS);
    await initialiseAndStream();

    expect(bike.writes).toEqual(INIT);
    expect(connection.ble()).toBe('connected');
  });

  it('sends a level asked for while the bike was away first once it is back (L2-027 AC4)', async () => {
    await connection.setResistance(12);
    bike.drop();
    await expect(connection.setResistance(18)).rejects.toMatchObject({ code: 'failed' });
    bike.writes.length = 0;

    await vi.advanceTimersByTimeAsync(RETRY_MS);
    await initialiseAndStream();

    expect(bike.writes).toEqual([...INIT, toHex(EchelonProtocol.setResistance(18))]);
  });

  it('tries at once on Reconnect instead of waiting for the next retry (AC3)', async () => {
    bike.drop();
    bike.writes.length = 0;

    connection.reconnectNow();
    await initialiseAndStream();

    expect(bike.writes).toEqual(INIT);
    expect(connection.ble()).toBe('connected');
  });

  it('writes a Web Bluetooth error to the console as name: message with its area, and keeps it as text (AC5, L2-115 AC3)', async () => {
    bike.switch(false);
    bike.drop();

    await vi.advanceTimersByTimeAsync(RETRY_MS);

    expect(errors).toEqual(['[bluetooth] NetworkError: Bluetooth Device is no longer in range.']);
    expect(connection.lastError()).toBe('NetworkError: Bluetooth Device is no longer in range.');
    expect(connection.ble()).toBe('disconnected');
  });

  it('lets go for another tab as if the bike were lost, and tries again only when asked (L2-189 AC5)', async () => {
    expect(connection.holds()).toBe(true);

    connection.release();

    expect(connection.ble()).toBe('disconnected');
    expect(bike.server.connected).toBe(false);
    expect(connection.holds()).toBe(false);
    await vi.advanceTimersByTimeAsync(10 * RETRY_MS);
    expect(bike.server.connected).toBe(false);

    connection.reconnectNow();
    await initialiseAndStream();
    expect(connection.ble()).toBe('connected');
  });

  it('holds a dropped bike while it retries, until it lets go in the middle of a retry', async () => {
    bike.drop();
    expect(connection.holds()).toBe(true);
    await vi.advanceTimersByTimeAsync(RETRY_MS + 100);

    connection.release();
    await vi.advanceTimersByTimeAsync(10 * RETRY_MS);

    expect(connection.holds()).toBe(false);
    expect(bike.server.connected).toBe(false);
  });

  it('stops trying once the rider ends the ride (disconnect)', async () => {
    bike.switch(false);
    bike.drop();
    connection.disconnect();

    await vi.advanceTimersByTimeAsync(RETRY_MS * 3);

    expect(errors).toEqual([]);
    expect(connection.ble()).toBe('idle');
  });
});

// Traces to: L2-013 AC1; L2-020 AC1
// Description: the bike's kind, which chooses the decoder its frames are read with, is the link its services
// selected, whatever its name: an Echelon that advertises "ECHEX-3-141844" is still read as an Echelon.
describe('WebBluetoothBikeConnection, the kind of a bike', () => {
  afterEach(() => {
    Reflect.deleteProperty(navigator, 'bluetooth');
    vi.useRealTimers();
  });

  it.each([['ECH-EX5S-141844'], ['ECHEX-3-141844'], ['My bike'], [undefined]])(
    'is echelon for a bike named %j that offers the Echelon service',
    async (name) => {
      vi.useFakeTimers();
      const bike = fakeEchelon(name);
      Object.defineProperty(navigator, 'bluetooth', { value: bike.bluetooth, configurable: true });
      TestBed.configureTestingModule({
        providers: [
          WebBluetoothBikeConnection,
          { provide: TICKER, useValue: { seconds: new Subject<number>() } },
        ],
      });
      const connection = TestBed.inject(WebBluetoothBikeConnection);
      await connection.requestBike();
      const connected = connection.connect();
      await vi.advanceTimersByTimeAsync(700);
      bike.frame();
      await vi.advanceTimersByTimeAsync(0);
      await connected;

      expect(connection.bike()?.kind).toBe('echelon');

      connection.ngOnDestroy();
    },
  );
});

// Traces to: L2-187 AC3, AC4
// Description: an attempt that ends without a connected bike, whatever ended it, lets go of the bike in the browser
// too, and a bike that stays silent ends it after 15 seconds, on a first pairing and on a retry alike.
describe('WebBluetoothBikeConnection, a bike that does not answer', () => {
  let bike: ReturnType<typeof fakeEchelon>;
  let connection: WebBluetoothBikeConnection;

  beforeEach(async () => {
    vi.useFakeTimers();
    bike = fakeEchelon();
    Object.defineProperty(navigator, 'bluetooth', { value: bike.bluetooth, configurable: true });
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    TestBed.configureTestingModule({
      providers: [
        WebBluetoothBikeConnection,
        { provide: TICKER, useValue: { seconds: new Subject<number>() } },
      ],
    });
    connection = TestBed.inject(WebBluetoothBikeConnection);
    await connection.requestBike();
  });

  afterEach(() => {
    connection.ngOnDestroy();
    Reflect.deleteProperty(navigator, 'bluetooth');
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  /** Connects and gives how it ended: `connected`, or the refusal's code. */
  const outcome = () =>
    connection.connect().then(
      () => 'connected',
      (error: { code?: string }) => error.code ?? String(error),
    );

  it('gives up on a silent bike after 15 seconds and disconnects it', async () => {
    const ended = outcome();
    await vi.advanceTimersByTimeAsync(ANSWER_MS - 1);
    expect(connection.ble()).toBe('connecting');
    expect(bike.server.connected).toBe(true);

    await vi.advanceTimersByTimeAsync(1);

    expect(await ended).toBe('no-answer');
    expect(connection.ble()).toBe('idle');
    expect(bike.server.connected).toBe(false);
  });

  it('gives up on a GATT connection that never settles', async () => {
    bike.server.connect = () => new Promise(() => undefined);
    const ended = outcome();

    await vi.advanceTimersByTimeAsync(ANSWER_MS);

    expect(await ended).toBe('no-answer');
  });

  it('writes nothing more and stays idle when a given-up connection settles late', async () => {
    let settle = (): void => undefined;
    const connect = bike.server.connect;
    bike.server.connect = () =>
      new Promise((resolve) => (settle = () => void connect().then(resolve)));
    const ended = outcome();
    await vi.advanceTimersByTimeAsync(ANSWER_MS);
    await ended;

    settle();
    await vi.advanceTimersByTimeAsync(1000);

    expect(bike.writes).toEqual([]);
    expect(connection.ble()).toBe('idle');
    expect(bike.server.connected).toBe(false);
  });

  it('disconnects a bike whose attempt failed part way', async () => {
    bike.server.getPrimaryServices = async () => [];

    expect(await outcome()).toBe('not-a-bike');
    expect(bike.server.connected).toBe(false);
  });

  it('lets go of a silent bike on a retry too, and goes on retrying', async () => {
    const ended = outcome();
    await vi.advanceTimersByTimeAsync(700);
    bike.frame();
    await ended;
    bike.drop();
    await vi.advanceTimersByTimeAsync(RETRY_MS + ANSWER_MS);
    expect(bike.server.connected).toBe(false);
    expect(connection.ble()).toBe('disconnected');

    await vi.advanceTimersByTimeAsync(RETRY_MS + 700);
    bike.frame();
    await vi.advanceTimersByTimeAsync(0);

    expect(connection.ble()).toBe('connected');
  });

  it('stops retrying the dropped bike once the rider connects one', async () => {
    const first = outcome();
    await vi.advanceTimersByTimeAsync(700);
    bike.frame();
    await first;
    bike.drop();
    const again = outcome();
    await vi.advanceTimersByTimeAsync(700);
    bike.frame();
    expect(await again).toBe('connected');
    bike.writes.length = 0;

    await vi.advanceTimersByTimeAsync(RETRY_MS * 2);

    expect(bike.writes).toEqual([]);
  });

  it('connects on a second try after a silent first', async () => {
    const first = outcome();
    await vi.advanceTimersByTimeAsync(ANSWER_MS);
    await first;

    const second = outcome();
    await vi.advanceTimersByTimeAsync(700);
    bike.frame();

    expect(await second).toBe('connected');
  });
});

describe('WebBluetoothBikeConnection, a device picked from every device nearby', () => {
  const connectionTo = (services: () => Promise<unknown[]>) => {
    const asked: unknown[] = [];
    const bike = fakeEchelon('Kitchen speaker');
    bike.server.getPrimaryServices = services as typeof bike.server.getPrimaryServices;
    Object.defineProperty(navigator, 'bluetooth', {
      configurable: true,
      value: {
        requestDevice: (options: unknown) => {
          asked.push(options);
          return bike.bluetooth.requestDevice();
        },
      },
    });
    TestBed.configureTestingModule({
      providers: [
        WebBluetoothBikeConnection,
        { provide: TICKER, useValue: { seconds: new Subject<number>() } },
      ],
    });
    return { asked, bike, connection: TestBed.inject(WebBluetoothBikeConnection) };
  };

  beforeEach(() => void vi.spyOn(console, 'error').mockImplementation(() => undefined));
  afterEach(() => {
    Reflect.deleteProperty(navigator, 'bluetooth');
    vi.restoreAllMocks();
  });

  it('asks for every device with the same two services, and no filter (L2-191 AC3)', async () => {
    const { asked, connection } = connectionTo(async () => []);

    await connection.requestBike({ everyDevice: true });

    expect(asked).toEqual([
      { acceptAllDevices: true, optionalServices: [EchelonProtocol.service, 0x1826] },
    ]);
  });

  it.each([
    ['lists none of the services asked for', async () => []],
    [
      'is refused by the browser for having none',
      async () => {
        throw new DOMException('No Services found in device.', 'NotFoundError');
      },
    ],
  ])('a device that %s is not a bike, and is let go of (L2-191 AC4)', async (_, services) => {
    const { bike, connection } = connectionTo(services);
    await connection.requestBike({ everyDevice: true });

    await expect(connection.connect()).rejects.toMatchObject({ code: 'not-a-bike' });

    expect(bike.server.connected).toBe(false);
    expect(connection.ble()).toBe('idle');
  });
});
