import { Injectable, Injector, type OnDestroy, inject } from '@angular/core';
import { BIKE_CONNECTION, type BikeHolder, type BikeTabs } from '@telo/api';
import { cutName } from './bike-identity';

/** The channel the tabs of this browser meet on; nothing sent on it leaves the device. */
export const BIKE_CHANNEL = 'telo-ride.bike';

/** How long another tab has to answer before it counts as absent (L2-189 AC4). */
export const TAB_ANSWER_MS = 1000;

type Message =
  | { readonly kind: 'who' }
  | { readonly kind: 'mine'; readonly bike: string; readonly connected: boolean }
  | { readonly kind: 'release' }
  | { readonly kind: 'released' };

/**
 * The other tabs of this browser, over a `BroadcastChannel` (docs/detailed-designs/bike/fix-a-connection). It is
 * created with the app's first screen, so every open tab answers for itself: "who" when it has the bike, and "release"
 * by letting go. The connection is asked for only then, so the channel creates nothing. The channel closes with its
 * owner.
 */
@Injectable()
export class BroadcastBikeTabs implements BikeTabs, OnDestroy {
  private readonly injector = inject(Injector);
  private readonly channel =
    typeof BroadcastChannel === 'function' ? new BroadcastChannel(BIKE_CHANNEL) : null;
  private readonly waits = new Set<() => void>();

  constructor() {
    this.channel?.addEventListener('message', (event) => this.answer(read(event.data)));
  }

  async holder(): Promise<BikeHolder | null> {
    const mine = await this.ask({ kind: 'who' }, 'mine');
    return mine?.kind === 'mine' ? { bike: mine.bike, connected: mine.connected } : null;
  }

  async takeOver(): Promise<void> {
    await this.ask({ kind: 'release' }, 'released');
  }

  ngOnDestroy(): void {
    this.channel?.close();
    for (const end of [...this.waits]) end();
  }

  /**
   * What another tab asked of this one, answered only when this one has the bike. One that only waits for its bike to
   * advertise says nothing, and stops waiting, so it does not take the bike as it is let go of.
   */
  private answer(message: Message | null): void {
    if (message?.kind !== 'who' && message?.kind !== 'release') return;
    const connection = this.injector.get(BIKE_CONNECTION);
    const holds = connection.holds();
    if (message.kind === 'who') {
      if (!holds) return;
      const connected = connection.ble() === 'connected';
      this.send({ kind: 'mine', bike: connection.bike()?.name ?? '', connected });
      return;
    }
    connection.release();
    if (holds) this.send({ kind: 'released' });
  }

  /** Asks the other tabs, and resolves with the first answer of the kind asked for, or `null` after a second. */
  private ask(question: Message, kind: Message['kind']): Promise<Message | null> {
    const channel = this.channel;
    if (!channel) return Promise.resolve(null);
    return new Promise((resolve) => {
      const end = (answer: Message | null = null): void => {
        clearTimeout(timer);
        channel.removeEventListener('message', hear);
        this.waits.delete(giveUp);
        resolve(answer);
      };
      const giveUp = (): void => end();
      const hear = (event: MessageEvent): void => {
        const message = read(event.data);
        if (message?.kind === kind) end(message);
      };
      const timer = setTimeout(giveUp, TAB_ANSWER_MS);
      this.waits.add(giveUp);
      channel.addEventListener('message', hear);
      this.send(question);
    });
  }

  private send(message: Message): void {
    this.channel?.postMessage(message);
  }
}

/** A message, which another version of the app may have sent: one it does not know is no message. */
function read(data: unknown): Message | null {
  if (typeof data !== 'object' || data === null) return null;
  const { kind, bike, connected } = data as Record<string, unknown>;
  if (kind === 'who' || kind === 'release' || kind === 'released') return { kind };
  if (kind !== 'mine' || typeof bike !== 'string') return null;
  return { kind, bike: cutName(bike), connected: connected === true };
}
