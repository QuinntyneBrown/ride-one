import { Injectable, type OnDestroy, inject, signal } from '@angular/core';
import { type BandState, type HeartRateBand, TICKER } from '@telo/api';
import type { Subscription } from 'rxjs';

const RESTING_BPM = 84;
const RIDING_BPM = 148;

/** A band for development builds opened with `?simulate` (L2-024, L2-196): always in reach, its wearer warming up. */
@Injectable()
export class SimulatedHeartRateBand implements HeartRateBand, OnDestroy {
  private readonly ticker = inject(TICKER);
  private readonly link = signal<BandState>('off');
  private readonly pulse = signal<number | null>(null);
  private ticking: Subscription | null = null;
  private heart = RESTING_BPM;
  readonly state = this.link.asReadonly();
  readonly bpm = this.pulse.asReadonly();

  async connect(): Promise<void> {
    this.disconnect();
    this.heart = RESTING_BPM;
    this.link.set('connected');
    this.ticking = this.ticker.seconds.subscribe(() => {
      this.heart += (RIDING_BPM - this.heart) / 60;
      this.pulse.set(Math.round(this.heart));
    });
  }

  disconnect(): void {
    this.ticking?.unsubscribe();
    this.ticking = null;
    this.pulse.set(null);
    this.link.set('off');
  }

  ngOnDestroy(): void {
    this.disconnect();
  }
}
