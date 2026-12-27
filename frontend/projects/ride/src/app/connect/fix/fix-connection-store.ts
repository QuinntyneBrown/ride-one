import { DestroyRef, Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { Router } from '@angular/router';
import {
  BIKE_CONNECTION,
  BIKE_TABS,
  BLUETOOTH_SUPPORT,
  BikeConnectionError,
  MONOTONIC_TIME,
  type BikeInfo,
  REMEMBERED_BIKE,
} from '@telo/api';
import { BikeRest } from './bike-rest';
import type { FixFacts } from './fix-report';
import type { FixWay } from './fix-words';
import {
  type FixLightAnswer,
  type FixOutcome,
  type FixWalk,
  START,
  answer,
  heldBy,
  next,
  past,
  reopen,
  searched,
  show,
  tried,
} from './fix-walk';

/** How long the bike has to come over from another tab, as any bike has to answer (L2-187 AC3). */
const COMES_OVER_MS = 15_000;

/** How long after a press the browser still opens its list for it. */
const PRESS_COUNTS_MS = 4000;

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
  private readonly tabs = inject(BIKE_TABS);
  private readonly time = inject(MONOTONIC_TIME);
  private readonly alone = signal(false);
  private gone = false;
  private waiting: ReturnType<typeof setTimeout> | undefined;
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

  /** What the app has checked of this device and its bike (L2-191 AC2). */
  readonly facts = computed<FixFacts>(() => {
    const kept = this.remembered.get();
    return {
      bluetoothOn: this.support.state() === 'ready',
      noOtherTab: this.alone(),
      bike: kept?.name ?? this.connection.bike()?.name ?? null,
      lastConnected: kept?.lastConnected ?? null,
    };
  });

  constructor() {
    effect(() => {
      if (this.connection.ble() === 'connected') untracked(() => this.connected());
    });
    inject(DestroyRef).onDestroy(() => {
      this.gone = true;
      clearTimeout(this.waiting);
    });
    void this.askTheTabs();
  }

  answer(light: FixLightAnswer): void {
    this.go(answer(this.state(), light));
  }

  /** What a button in the foot does. */
  take(way: FixWay): void {
    switch (way.does) {
      case 'look':
        return void this.look();
      case 'next':
        return this.next();
      case 'skip': {
        const view = past(this.state());
        return view === null ? undefined : this.go(show(this.state(), view));
      }
      case 'still-off':
        return this.go(show(this.state(), 'still-off'));
      case 'start-over':
        return this.startOver();
      case 'use-here':
        return void this.useItHere();
      case 'class':
        return void this.router.navigateByUrl('/');
    }
  }

  /** Opens a step again from the end of the walk (L2-192 AC3). */
  reopen(step: number): void {
    this.go(reopen(this.state(), step));
  }

  /** On to the next view. Unplugging the bike starts its minute, which goes on to the next by itself (L2-190). */
  private next(): void {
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
  private async look(): Promise<void> {
    if (this.searching) return;
    this.searching = true;
    const from = this.state();
    const outcome = await this.search(from.view === 'show-all');
    this.searching = false;
    // The rider went elsewhere meanwhile, or the bike is connected: the search's outcome is no longer the view's.
    if (outcome !== null && this.state() === from) this.state.set(searched(from, outcome));
  }

  /** Whether another tab has the bike: the walk opens on that, unless the rider is already on their way (L2-189 AC4). */
  private async askTheTabs(): Promise<void> {
    const holder = await this.tabs.holder();
    if (holder === null) this.alone.set(true);
    else if (this.state() === START) this.state.set(heldBy(holder));
  }

  /**
   * Has the other tab let go, and connects the bike here (L2-189 AC5): without the browser's list where it can reach
   * the remembered bike, from the list while the press still counts, and otherwise from step 2.
   */
  private async useItHere(): Promise<void> {
    if (this.searching) return;
    this.searching = true;
    this.connecting.set(true);
    const pressed = this.time.now();
    await this.tabs.takeOver();
    this.alone.set(true);
    const reached = await this.comesOver();
    this.connecting.set(false);
    this.searching = false;
    if (reached || this.gone || this.state().view !== 'tab') return;
    const free = { ...show(this.state(), 'free'), holder: null };
    // Step 2 stands in for the tab's view: there is nothing there to go back to.
    this.state.set(free);
    if (this.time.now() - pressed < PRESS_COUNTS_MS) await this.look();
    else this.state.set(searched(free, 'no-answer'));
  }

  /** Whether the remembered bike connects here within 15 seconds; one that comes later still ends the walk. */
  private async comesOver(): Promise<boolean> {
    const bike = this.remembered.get();
    if (bike === null) return false;
    const late = new Promise<false>((resolve) => {
      this.waiting = setTimeout(() => resolve(false), COMES_OVER_MS);
    });
    const reached = await Promise.race([this.connection.reconnectRemembered(bike), late]);
    clearTimeout(this.waiting);
    return reached;
  }

  /** Step 1 again, with every answer forgotten (L2-192 AC6). */
  private startOver(): void {
    this.before = [];
    this.state.set(START);
  }

  private async search(everyDevice: boolean): Promise<FixOutcome | null> {
    if ((await this.support.recheck()) === 'adapter-off') return 'bluetooth-off';
    let picked: BikeInfo | null;
    try {
      picked = await this.connection.requestBike({ everyDevice });
    } catch {
      return 'list-failed';
    }
    if (picked === null) return 'not-picked';
    this.connecting.set(true);
    try {
      await this.connection.connect();
      return null;
    } catch (error) {
      // Only the list that leaves nothing out can hold a device that is no bike (L2-191 AC4).
      const code = error instanceof BikeConnectionError ? error.code : null;
      return everyDevice && code === 'not-a-bike' ? code : 'no-answer';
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
