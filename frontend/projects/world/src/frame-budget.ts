/** Only distinct animation ticks during a running ride count toward the window (L2-177 AC3). */
const JUDGED_FRAMES = 90;
const TARGET_PERIOD = 1000 / 60;
/** Allow half a refresh of clock jitter over the whole window. */
const JITTER = 0.5;

/** Raise detail at display pace. Two missed target refreshes cost one step and rule out further increases. */
export class FrameBudget {
  tier: number;
  private settled = false;
  private judged = 0;
  private spent = 0;

  constructor(
    private readonly steps: number,
    start: number,
  ) {
    this.tier = start;
  }

  /** Counts a frame that cost `ms`; returns the step taken after it: 1, -1, or 0. */
  frame(ms: number, period: number): number {
    this.spent += ms;
    if (++this.judged < JUDGED_FRAMES) return 0;
    const spent = this.spent;
    const target = Math.max(TARGET_PERIOD, period);
    this.restart();
    if (spent >= (JUDGED_FRAMES + 2 - JITTER) * target) {
      this.settled = true;
      if (this.tier > 0) {
        this.tier--;
        return -1;
      }
    } else if (
      !this.settled &&
      spent <= (JUDGED_FRAMES + JITTER) * period &&
      this.tier < this.steps - 1
    ) {
      this.tier++;
      return 1;
    }
    return 0;
  }

  /** Begins judging 90 frames afresh, as when the display's period is measured again. */
  restart(): void {
    this.judged = 0;
    this.spent = 0;
  }
}
