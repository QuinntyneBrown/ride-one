import { DOCUMENT, DestroyRef, Injectable, inject, signal } from '@angular/core';
import { ANNOUNCER, MONOTONIC_TIME } from '@telo/api';

/** How long the bike goes without power, in seconds (L2-190 AC1). */
export const REST_SECONDS = 60;

/** The seconds left at which a screen reader is told; the end is the next view, whose title takes the focus (AC2). */
const TOLD = [30, 10];

/**
 * The minute the bike spends without power (L2-190). It reads the time from the monotonic source as each second is due
 * and again when a hidden tab shows, so a throttled tab does not stretch it. Stopped, or with its page gone, it holds
 * no timer and no listener (AC4).
 */
@Injectable()
export class BikeRest {
  private readonly time = inject(MONOTONIC_TIME);
  private readonly announcer = inject(ANNOUNCER);
  private readonly document = inject(DOCUMENT);
  private readonly seconds = signal<number | null>(null);
  private endsAt = 0;
  private over: () => void = () => undefined;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private readonly onVisibilityChange = (): void => {
    if (this.document.visibilityState === 'visible') this.read();
  };

  /** The whole seconds left, or `null` when the bike is not resting. */
  readonly left = this.seconds.asReadonly();

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stop());
  }

  /** Starts the minute; `over` runs once, when it has passed. */
  start(over: () => void): void {
    this.stop();
    this.over = over;
    this.endsAt = this.time.now() + REST_SECONDS * 1000;
    this.document.addEventListener('visibilitychange', this.onVisibilityChange);
    this.read();
  }

  stop(): void {
    clearTimeout(this.timer);
    this.document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.seconds.set(null);
  }

  private read(): void {
    clearTimeout(this.timer);
    const ms = this.endsAt - this.time.now();
    if (ms <= 0) {
      this.stop();
      this.over();
      return;
    }
    const left = Math.ceil(ms / 1000);
    const before = this.seconds() ?? left + 1;
    this.seconds.set(left);
    // The last mark passed since the time was read: one, however long the tab was hidden.
    const told = TOLD.filter((mark) => mark < before && mark >= left).at(-1);
    if (told !== undefined) this.announcer.announce(`${left} seconds left`);
    this.timer = setTimeout(() => this.read(), ms - (left - 1) * 1000);
  }
}
