// Steps the ride's frame on from the last and hands it to the renderer: the seconds the rider is placed by, and how
// far the pedals have turned.
import type { CourseRenderer } from '@telo/api';

export interface SceneInput {
  /** The ride clock's whole seconds. */
  readonly elapsed: number;
  /** The bike's cadence, which turns the pedals; it never places the rider (L2-174 AC2). */
  readonly cadenceRpm: number | null;
  readonly running: boolean;
  readonly reducedMotion: boolean;
  /** The share of the flyover's flight flown, or `null` when the chase camera draws the ride (L2-179 AC2). */
  readonly flyover?: number | null;
}

/** The longest step one frame takes, so the pedals do not leap after a hidden tab. */
const MAX_STEP = 0.25;

export class SceneDriver {
  private crank = 0;
  private last: number | null = null;
  private time: number | null = null;

  constructor(private readonly renderer: CourseRenderer) {}

  /** The next display tick starts a new interval after the screen changes or the tab returns. */
  hold(): void {
    this.last = null;
  }

  /** Draws the frame at `now` (ms); the rider and the pedals move only while the ride runs (L2-174 AC5). */
  frame(now: number | null, input: SceneInput): void {
    const tick = input.running ? now : null;
    const intervalMs = this.last === null || tick === null ? 0 : Math.max(0, tick - this.last);
    this.last = tick;
    const dt = Math.min(intervalMs / 1000, MAX_STEP);
    if (input.running) {
      const turns = (Math.max(0, input.cadenceRpm ?? 0) * dt) / 60;
      this.crank = (this.crank + turns * 2 * Math.PI) % (2 * Math.PI);
    }
    // The ride clock counts whole seconds; the scene's time runs on between them, never more than a second ahead of
    // the clock and never behind it. The first frame is at the clock's second, wherever the ride has got to
    // (L2-175 AC3).
    if (this.time === null || this.time > input.elapsed + 1) this.time = input.elapsed;
    else if (input.running) this.time += dt;
    this.time = Math.min(Math.max(this.time, input.elapsed), input.elapsed + 1);
    this.renderer.draw(
      {
        time: this.time,
        crank: this.crank,
        reducedMotion: input.reducedMotion,
        flyover: input.flyover ?? null,
      },
      intervalMs,
    );
  }
}
