/** A frame's first byte, in either direction, and an acknowledgement's. */
const HEADER = 0xcd;
const ACK_HEADER = 0xdc;
const SETTINGS = 0x12;
const ACTIVITY = 0x15;
const INFORMATION = 0x1a;
const BAND = 0x20;
const HEART_RATE_SWITCH = 0x18;

/** The two frames that carry a heart rate: the command, where its value is, and the shortest whole frame. */
const MEASUREMENT = { command: 0x04, offset: 16, length: 18 };
const HEART_RATE = { command: 0x0e, offset: 19, length: 20 };
const LOWEST_BPM = 30;
const HIGHEST_BPM = 230;

/** `CD`, the count of the bytes that follow, the group, `01`, the command, the payload's length and the payload. */
function command(group: number, name: number, payload: readonly number[] = []): Uint8Array {
  const count = payload.length + 5;
  return Uint8Array.from([
    HEADER,
    count >> 8,
    count & 0xff,
    group,
    0x01,
    name,
    payload.length >> 8,
    payload.length & 0xff,
    ...payload,
  ]);
}

/** The documented requests sent to a band that has gone silent. */
const START_UP: readonly Uint8Array[] = [
  command(SETTINGS, 0x0a, [0x02]),
  command(INFORMATION, 0x0a),
  command(INFORMATION, 0x0c),
  command(SETTINGS, 0xff, [0x01]),
  command(INFORMATION, 0x01),
  command(INFORMATION, 0x0f),
  command(INFORMATION, 0x10),
  command(BAND, 0x02),
];

const same = (a: Uint8Array, b: Uint8Array): boolean =>
  a.length === b.length && a.every((byte, index) => byte === b[index]);

/**
 * FitPro, the protocol of the owner's Brookstone band, as far as heart rate needs it (L2-196, ADR 0056). Ported from
 * Quinntyne Run, whose facts come from Gadgetbridge's protocol page and the band itself.
 */
export const FitProProtocol = {
  service: '7e400001-b5a4-f393-e0a9-e50e24dcca9d',
  write: '7e400002-b5a3-f393-e0a9-e50e24dcca9d',
  notify: '7e400003-b5a3-f393-e0a9-e50e24dcca9d',
  /** How the band shows itself to a scan: it advertises no service. */
  advertisedName: 'BROOKSTONE',
  makerId: 0xaa01,
  header: HEADER,
  startUp: START_UP,

  /** Turns live heart rate on or off. "On" also asks for the next measurement: the band sends one for each. */
  heartRateSwitch: (on: boolean): Uint8Array => command(SETTINGS, HEART_RATE_SWITCH, [on ? 1 : 0]),

  /** The reply the band expects to `frame`, or `null` for one that needs none. */
  acknowledge(frame: Uint8Array): Uint8Array | null {
    if (frame[0] !== HEADER || frame[3] !== ACTIVITY) return null;
    return Uint8Array.from([
      ACK_HEADER,
      0x00,
      0x05,
      ACTIVITY,
      0x01,
      (frame.length >> 8) & 0xff,
      frame.length & 0xff,
      0x01,
    ]);
  },

  /** Whether the app may write `frame` to the band: nothing else is ever sent (L2-196 AC12). */
  allows(frame: Uint8Array): boolean {
    const acknowledgement =
      frame.length === 8 &&
      frame[0] === ACK_HEADER &&
      frame[1] === 0 &&
      frame[2] === 5 &&
      frame[3] === ACTIVITY &&
      frame[4] === 1 &&
      frame[7] === 1;
    return (
      acknowledgement ||
      [
        FitProProtocol.heartRateSwitch(true),
        FitProProtocol.heartRateSwitch(false),
        ...START_UP,
      ].some((known) => same(known, frame))
    );
  },

  /** Whether `frame` answers a request with a measurement, a pulse in it or not. */
  isMeasurement: (frame: Uint8Array): boolean =>
    frame[0] === HEADER && frame[3] === ACTIVITY && frame[5] === MEASUREMENT.command,

  /** The heart rate in one whole frame, from 30 to 230 bpm; `null` for any other frame or value. */
  heartRate(frame: Uint8Array): number | null {
    if (frame[0] !== HEADER || frame[3] !== ACTIVITY) return null;
    if (((frame[1] << 8) | frame[2]) !== frame.length - 3) return null;
    const layout = [MEASUREMENT, HEART_RATE].find(({ command: name }) => name === frame[5]);
    if (!layout || frame.length < layout.length) return null;
    const bpm = frame[layout.offset];
    return bpm >= LOWEST_BPM && bpm <= HIGHEST_BPM ? bpm : null;
  },
} as const;
