import { RideRecorder } from './ride-recorder';

/** Split a delayed sample across every finish line without retaining a history of laps. */
export class LapRecorder extends RideRecorder {
  protected override get limit(): number {
    return Infinity;
  }
  private lap = new RideRecorder();
  private best: number | null = null;
  private kept = true;
  constructor(
    private readonly duration: number,
    private readonly save: (kj: number) => boolean,
  ) {
    super();
    if (!Number.isSafeInteger(duration) || duration <= 0 || duration > RideRecorder.maxSeconds)
      throw new RangeError('Invalid lap duration');
  }
  get result() {
    return { completed: Math.floor(this.elapsedSeconds / this.duration), bestKj: this.best };
  }
  get saved() {
    return this.kept;
  }
  override record(powerW: number | null, seconds = 1, onTarget = false): void {
    super.record(powerW, seconds, onTarget);
    while (seconds > 0) {
      const part = Math.min(seconds, this.duration - this.lap.elapsedSeconds);
      this.lap.record(powerW, part, onTarget);
      seconds -= part;
      if (this.lap.elapsedSeconds === this.duration) {
        const kj = Math.round(this.lap.outputKj);
        this.best = Math.max(this.best ?? 0, kj);
        if (!this.save(kj)) this.kept = false;
        this.lap = new RideRecorder();
      }
    }
  }
}
