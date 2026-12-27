import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  BIKE_CONNECTION,
  BikeConnectionError,
  REMEMBERED_BIKE,
  type BikeConnectionErrorCode,
  type BikeInfo,
} from '@telo/api';

/** Where Connect Bike stands (docs/detailed-designs/bike/connect-a-bike). */
export type ConnectView =
  | { readonly kind: 'default' }
  | { readonly kind: 'searching' }
  | { readonly kind: 'pairing'; readonly bike: BikeInfo }
  | { readonly kind: 'paired'; readonly bike: BikeInfo }
  /** The chooser closed with nothing picked (L2-187 AC2): not an error, but a rider who may need help. */
  | { readonly kind: 'not-picked' }
  /** The picked bike did not connect; `silent` when 15 seconds passed, rather than an attempt that failed sooner. */
  | { readonly kind: 'no-answer'; readonly bike: BikeInfo; readonly silent: boolean }
  | { readonly kind: 'failed'; readonly reason: BikeConnectionErrorCode };

/** How long the paired card shows before the class (the mock's half a second). */
export const PAIRED_PAUSE_MS = 500;

/**
 * Connect Bike's state, provided on the `/connect` route so it goes when the rider leaves. `pair()` runs from the
 * rider's click, because the browser opens its chooser only for a user gesture; Try again after a failure is a click
 * too.
 */
@Injectable()
export class ConnectBikeStore {
  private readonly connection = inject(BIKE_CONNECTION);
  private readonly router = inject(Router);
  private readonly remembered = inject(REMEMBERED_BIKE);
  private readonly state = signal<ConnectView>({ kind: 'default' });
  private leaving: ReturnType<typeof setTimeout> | undefined;

  readonly view = this.state.asReadonly();

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.leaving));
  }

  async pair(): Promise<void> {
    const kind = this.state().kind;
    if (kind !== 'default' && kind !== 'not-picked' && kind !== 'failed') return;
    this.state.set({ kind: 'searching' });
    try {
      const bike = await this.connection.requestBike();
      if (!bike) {
        this.state.set({ kind: 'not-picked' });
        return;
      }
      await this.reach(bike);
    } catch (error) {
      this.state.set({
        kind: 'failed',
        reason: error instanceof BikeConnectionError ? error.code : 'failed',
      });
    }
  }

  /** Try again: the same bike, without the chooser (L2-187 AC3). */
  async retry(): Promise<void> {
    const view = this.state();
    if (view.kind === 'no-answer') await this.reach(view.bike);
  }

  /** Connects to the picked bike. A failure here is the bike's, never the chooser's (L2-187 AC5). */
  private async reach(bike: BikeInfo): Promise<void> {
    this.state.set({ kind: 'pairing', bike });
    try {
      await this.connection.connect();
    } catch (error) {
      const silent = error instanceof BikeConnectionError && error.code === 'no-answer';
      this.state.set({ kind: 'no-answer', bike, silent });
      return;
    }
    this.remembered.save(bike);
    this.state.set({ kind: 'paired', bike });
    this.leaving = setTimeout(() => void this.router.navigateByUrl('/'), PAIRED_PAUSE_MS);
  }
}
