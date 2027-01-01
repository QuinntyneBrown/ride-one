import type { FakeBike, FakeBluetooth } from './fake-bluetooth';

// The band's GATT identifiers (L2-196), as read from the owner's Brookstone band by Quinntyne Run.
export const BAND_SERVICE = '7e400001-b5a4-f393-e0a9-e50e24dcca9d';
export const BAND_WRITE = '7e400002-b5a3-f393-e0a9-e50e24dcca9d';
export const BAND_NOTIFY = '7e400003-b5a3-f393-e0a9-e50e24dcca9d';

/** The owner's band as the fake Bluetooth stack offers it. */
export const brookstoneBand: FakeBike = {
  id: 'fake-band',
  name: 'BROOKSTONE',
  services: { [BAND_SERVICE]: [BAND_WRITE, BAND_NOTIFY] },
  properties: { [BAND_WRITE]: ['write'], [BAND_NOTIFY]: ['notify'] },
};

/** The writes that turn live heart rate on and off; "on" is also how the next measurement is asked for. */
export const HEART_RATE_ON = 'CD 00 06 12 01 18 00 01 01';
export const HEART_RATE_OFF = 'CD 00 06 12 01 18 00 01 00';

/** A measurement of `bpm`, as the band sends it: one for each request. */
export const measurement = (bpm: number): number[] => {
  const payload = [0, 0, 0, 0, 0, 0, 0, 0, bpm, 0];
  return [0xcd, 0x00, payload.length + 5, 0x15, 0x01, 0x04, 0x00, payload.length, ...payload];
};

/** What the app wrote to the band, oldest first. */
export const bandWrites = (bluetooth: FakeBluetooth): string[] =>
  bluetooth
    .writes()
    .filter((write) => write.characteristic === BAND_WRITE)
    .map((write) => write.hex);
