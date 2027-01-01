import { InjectionToken } from '@angular/core';
import type { Signal } from '@angular/core';

/** `reconnecting` is a lost band the app is looking for; `failed` is one that never answered (L2-196). */
export type BandState = 'off' | 'connecting' | 'connected' | 'reconnecting' | 'failed';

/**
 * The rider's smart band, which gives their heart rate (docs/detailed-designs/class-ride/show-heart-rate). A ride
 * never needs one. Heart rate is shown and never kept, sent or logged (L2-196 AC11).
 */
export interface HeartRateBand {
  readonly state: Signal<BandState>;
  /** Beats a minute, or `null` while none is known. */
  readonly bpm: Signal<number | null>;
  /** Opens the browser's chooser; call it only from the rider's press. Resolves once connected, cancelled or given up. */
  connect(): Promise<void>;
  /** Turns live heart rate off and lets the band go; also cancels an attempt. */
  disconnect(): void;
}

export const HEART_RATE_BAND = new InjectionToken<HeartRateBand>('HEART_RATE_BAND');
