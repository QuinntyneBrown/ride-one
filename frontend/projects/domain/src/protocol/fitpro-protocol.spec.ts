import { FitProAssembler } from './fitpro-assembler';
import { FitProProtocol } from './fitpro-protocol';

const measurement = (bpm: number): Uint8Array =>
  Uint8Array.from([0xcd, 0, 15, 0x15, 1, 0x04, 0, 10, 0, 0, 0, 0, 0, 0, 0, 0, bpm, 0]);

describe('FitProProtocol', () => {
  it('reads a measurement from 30 to 230 bpm and nothing outside it', () => {
    expect([29, 30, 142, 230, 231, 0].map((b) => FitProProtocol.heartRate(measurement(b)))).toEqual(
      [null, 30, 142, 230, null, null],
    );
  });

  it('reads nothing from a frame that is cut short, lies about its length or is another kind', () => {
    const frame = measurement(142);
    expect(FitProProtocol.heartRate(frame.slice(0, 17))).toBeNull();
    expect(FitProProtocol.heartRate(Uint8Array.from([0xcd, 0, 99, ...frame.slice(3)]))).toBeNull();
    expect(FitProProtocol.heartRate(Uint8Array.from([0xdc, ...frame.slice(1)]))).toBeNull();
    expect(FitProProtocol.heartRate(new Uint8Array())).toBeNull();
  });

  it('allows the switch, the start-up requests and its acknowledgements, and nothing else', () => {
    const reply = FitProProtocol.acknowledge(measurement(142))!;
    for (const frame of [
      FitProProtocol.heartRateSwitch(true),
      FitProProtocol.heartRateSwitch(false),
      reply,
      ...FitProProtocol.startUp,
    ])
      expect(FitProProtocol.allows(frame)).toBe(true);
    expect(FitProProtocol.allows(Uint8Array.from([0xcd, 0, 6, 0x12, 1, 0x18, 0, 1, 2]))).toBe(
      false,
    );
    expect(FitProProtocol.allows(measurement(142))).toBe(false);
    expect(FitProProtocol.allows(new Uint8Array())).toBe(false);
  });
});

describe('FitProAssembler', () => {
  it('joins a frame cut across notifications, and parts two that came together', () => {
    const assembler = new FitProAssembler();
    const [a, b] = [measurement(100), measurement(101)];
    expect(assembler.push(a.slice(0, 2))).toEqual([]);
    expect(assembler.push(Uint8Array.from([...a.slice(2), ...b]))).toEqual([a, b]);
  });

  it('drops noise, a length too long to believe and a frame whose end was lost', () => {
    const assembler = new FitProAssembler();
    expect(assembler.push(Uint8Array.from([1, 2, 3]))).toEqual([]);
    expect(assembler.push(Uint8Array.from([0xcd, 0xff, 0xff]))).toEqual([]);
    expect(assembler.push(measurement(99).slice(0, 10))).toEqual([]);
    expect(assembler.push(measurement(100))).toEqual([measurement(100)]);
  });
});
