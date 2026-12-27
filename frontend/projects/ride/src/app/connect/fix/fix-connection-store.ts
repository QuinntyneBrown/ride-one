import { Injectable, effect, inject, signal, untracked } from '@angular/core';
import { Router } from '@angular/router';
import { BIKE_CONNECTION, BLUETOOTH_SUPPORT, type BikeInfo, REMEMBERED_BIKE } from '@telo/api';
import { BikeRest } from './bike-rest';
import {
  type FixLightAnswer,
  type FixOutcome,
  type FixWalk,
  START,
  answer,
  next,
  searched,
  show,
  tried,
} from './fix-walk';

/**
 * Fix Connection's state (docs/detailed-designs/bike/fix-a-connection), provided by its page, so the walk goes when the
 * rider leaves (L2-192 AC7). It moves the rider through the steps, takes them back, and searches for the bike from the
 * step they are on. A bike that connects ends the walk, whether it was picked or came back by itself.
 */
@Injectable()
export class FixConnectionStore {
  private readonly connection = inject(BIKE_CONNECTION);
  private readonly support = inject(BLUETOOTH_SUPPORT);
  private readonly remembered = inject(REMEMBERED_BIKE);
  private readonly router = inject(Router);
  private readonly rest = inject(BikeRest);
  private readonly state = signal<FixWalk>(START);
  private readonly connecting = signal(false);
  private searching = false;
  /** The walks before this one, newest last, which Back returns to. */
  private before: FixWalk[] = [];

  readonly walk = this.state.asReadonly();
  readonly bike = this.connection.bike;
  /** The seconds the bike has still to go without power, or `null` when it is not resting. */
  readonly left = this.rest.left;
  /** Whether a picked bike is connecting. */
  readonly pairing = this.connecting.asReadonly();

  constructor() {
    effect(() => {
      if (this.connection.ble() === 'connected') untracked(() => this.connected());
    });
  }

  answer(light: FixLightAnswer): void {
    this.go(answer(this.state(), light));
  }

  /** On to the next view. Unplugging the bike starts its minute, which goes on to the next by itself (L2-190). */
  next(): void {
    const walk = this.state();
    const view = next(walk);
    if (view === null) return;
    if (view !== 'waiting') {
      this.go(show(walk, view));
      return;
    }
    this.go(show(tried(walk, walk.step), view));
    this.rest.start(() => this.state.set(show(this.state(), 'ready')));
  }

  /** Back to the walk before; from the first, and from a bike that is connected, to Connect Bike (L2-188 AC7). */
  back(): void {
    const last = this.state().view === 'found' ? undefined : this.before.pop();
    this.rest.stop();
    if (last) this.state.set(last);
    else void this.router.navigateByUrl('/connect');
  }

  /**
   * Looks for the bike in the browser's list, from the rider's own press, and connects to what they pick (L2-188 AC4 to
   * AC6). The browser is asked whether Bluetooth is on first: that takes an instant, well inside the seconds for which
   * a press counts as the rider's.
   */
  async look(): Promise<void> {
    if (this.searching) return;
    this.searching = true;
    const from = this.state();
    const outcome = await this.search();
    this.searching = false;
    // The rider went elsewhere meanwhile, or the bike is connected: the search's outcome is no longer the view's.
    if (outcome !== null && this.state() === from) this.state.set(searched(from, outcome));
  }

  toTheClass(): void {
    void this.router.navigateByUrl('/');
  }

  private async search(): Promise<FixOutcome | null> {
    if ((await this.support.recheck()) === 'adapter-off') return 'bluetooth-off';
    let picked: BikeInfo | null;
    try {
      picked = await this.connection.requestBike();
    } catch {
      return 'list-failed';
    }
    if (picked === null) return 'not-picked';
    this.connecting.set(true);
    try {
      await this.connection.connect();
      return null;
    } catch {
      return 'no-answer';
    } finally {
      this.connecting.set(false);
    }
  }

  /** The bike is connected (L2-192 AC1): it is remembered, and nothing is left to go back to. */
  private connected(): void {
    const bike = this.connection.bike();
    if (bike === null || this.state().view === 'found') return;
    this.remembered.save(bike);
    this.go(show(this.state(), 'found'));
  }

  private go(walk: FixWalk): void {
    this.rest.stop();
    this.before = [...this.before, this.state()];
    this.state.set(walk);
  }
}
