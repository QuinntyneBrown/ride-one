import { LapRecorder } from './lap-recorder';
describe('Caribana Parade output (L2-193)', () => {
  it('splits a missed tick at each line and excludes partial work from best lap', () => {
    const saved: number[] = [];
    const ride = new LapRecorder(900, (kj) => {
      saved.push(kj);
      return true;
    });
    ride.record(100, 800, true);
    ride.record(200, 1050);
    ride.record(500, 500);
    expect(saved).toEqual([100, 180]);
    expect(ride.result).toEqual({ completed: 2, bestKj: 180 });
    expect(ride.outputKj).toBe(540);
    expect(ride.elapsedSeconds).toBe(2350);
  });
  it('keeps recording beyond 16 laps even if storage fails', () => {
    const ride = new LapRecorder(900, () => false);
    ride.record(200, 15330);
    expect(ride.result).toEqual({ completed: 17, bestKj: 180 });
    expect(ride.outputKj).toBe(3066);
    expect(ride.saved).toBe(false);
  });
  it('shows no best for a partial first lap', () => {
    const ride = new LapRecorder(900, () => true);
    ride.record(150, 899);
    expect(ride.result).toEqual({ completed: 0, bestKj: null });
    expect(ride.outputKj).toBe(134.85);
  });
});
