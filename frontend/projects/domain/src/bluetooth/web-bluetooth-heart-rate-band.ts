/// <reference types="web-bluetooth" />
import { Injectable, type OnDestroy, inject, signal } from '@angular/core';
import { type BandState, type HeartRateBand, TICKER } from '@telo/api';
import type { Subscription } from 'rxjs';
import { FitProAssembler } from '../protocol/fitpro-assembler';
import { FitProProtocol } from '../protocol/fitpro-protocol';
import { GattWriteQueue } from './gatt-write-queue';
import { bytesOf } from './ftms-link';

/** How long one attempt has, and how long the first connection keeps trying: the band is found only part of the time. */
const ATTEMPT_MS = 15_000;
const KEEP_TRYING_MS = 45_000;
const BETWEEN_ATTEMPTS_MS = 1000;
/** With no measurement for this long the heart rate is unknown, and the band is asked again. */
const SILENCE_MS = 30_000;
/** The waits before each attempt to get a lost band back. The last one repeats. */
const RETRY_MS = [1000, 2000, 4000, 8000, 15_000];
/** The most the band takes in one write. */
const WRITE_BYTES = 20;

/**
 * The owner's Brookstone band over Web Bluetooth (L2-196, ADR 0056), connected as Quinntyne Run connects it. It is a
 * second link beside the bike's and shares nothing with it. The band hangs up every few seconds, so a link that has
 * given data is taken up again at once and only a failure shows.
 */
@Injectable()
export class WebBluetoothHeartRateBand implements HeartRateBand, OnDestroy {
  private readonly ticker = inject(TICKER);
  private readonly link = signal<BandState>('off');
  private readonly pulse = signal<number | null>(null);
  readonly state = this.link.asReadonly();
  readonly bpm = this.pulse.asReadonly();

  private device: BluetoothDevice | null = null;
  private writing: BluetoothRemoteGATTCharacteristic | null = null;
  private queue = new GattWriteQueue();
  private assembler = new FitProAssembler();
  private ticking: Subscription | null = null;
  /** Ends the wait under way, if there is one. */
  private wake: (() => void) | null = null;
  /** Takes the link's listeners off. */
  private unsubscribe: (() => void) | null = null;
  /** Changes on each connect and disconnect, so a late answer from an old attempt is ignored. */
  private session = 0;
  /** An attempt is under way and reports its own failure, so a drop during it is not a second one. */
  private opening = false;
  /** This link has given data, so a drop is the band's habit. */
  private sending = false;
  private heardAt = 0;
  private askedAt = 0;
  private startUpSent = false;
  /** The last measurement had no pulse in it: ask again on the next second, not at once. */
  private askNext = false;

  async connect(): Promise<void> {
    this.disconnect();
    const session = this.session;
    this.link.set('connecting');
    let device: BluetoothDevice;
    try {
      device = await navigator.bluetooth.requestDevice({
        filters: [
          { services: [FitProProtocol.service] },
          { name: FitProProtocol.advertisedName },
          { manufacturerData: [{ companyIdentifier: FitProProtocol.makerId }] },
        ],
        optionalServices: [FitProProtocol.service],
      });
    } catch (error) {
      if (session !== this.session) return;
      const closed = error instanceof DOMException && error.name === 'NotFoundError';
      this.link.set(closed ? 'off' : 'failed');
      return;
    }
    if (session !== this.session) return;
    this.device = device;
    this.ticking = this.ticker.seconds.subscribe(() => this.second());
    const startedAt = performance.now();
    while (performance.now() - startedAt < KEEP_TRYING_MS) {
      if (await this.open(device, session)) return;
      if (session !== this.session) return;
      await this.wait(BETWEEN_ATTEMPTS_MS);
      if (session !== this.session) return;
    }
    this.stop();
    this.link.set('failed');
  }

  disconnect(): void {
    const device = this.device;
    const connected = this.link() === 'connected';
    if (device && connected) {
      // A failed "off" does not keep the band.
      const off = this.send(FitProProtocol.heartRateSwitch(false));
      void off.finally(() => this.letGo(device));
    }
    this.stop();
    if (device && !connected) this.letGo(device);
    this.link.set('off');
  }

  ngOnDestroy(): void {
    this.disconnect();
  }

  /** Ends the session and releases all it holds but the GATT connection. */
  private stop(): void {
    this.session++;
    this.ticking?.unsubscribe();
    this.ticking = null;
    this.unsubscribe?.();
    this.unsubscribe = null;
    this.device = null;
    this.writing = null;
    this.opening = false;
    this.pulse.set(null);
    this.wake?.();
  }

  /** Lets the browser's connection go, unless a newer session has taken the same band. */
  private letGo(device: BluetoothDevice): void {
    if (this.device !== device) device.gatt?.disconnect();
  }

  /** One attempt, given up after 15 seconds. Whether the band is connected. */
  private async open(device: BluetoothDevice, session: number): Promise<boolean> {
    let over = false;
    const stale = (): boolean => over || session !== this.session;
    this.opening = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const late = new Promise<false>((resolve) => {
      timer = setTimeout(() => resolve(false), ATTEMPT_MS);
    });
    const opened = await Promise.race([
      this.reach(device, session, stale).catch(() => false),
      late,
    ]);
    clearTimeout(timer);
    over = true;
    if (session !== this.session) {
      this.letGo(device);
      return false;
    }
    this.opening = false;
    if (!opened) {
      this.unsubscribe?.();
      this.unsubscribe = null;
      device.gatt?.disconnect();
    }
    return opened;
  }

  /** GATT, the service and the subscription. An attempt given up meanwhile stops at the band's next answer. */
  private async reach(
    device: BluetoothDevice,
    session: number,
    stale: () => boolean,
  ): Promise<boolean> {
    const server = await device.gatt!.connect();
    const service = await server.getPrimaryService(FitProProtocol.service);
    const writing = await service.getCharacteristic(FitProProtocol.write);
    const notify = await service.getCharacteristic(FitProProtocol.notify);
    if (stale()) {
      // It answered too late: no one is left to let the connection go.
      this.letGo(device);
      return false;
    }
    const onValue = (): void => {
      if (notify.value) this.receive(bytesOf(notify.value));
    };
    const onDrop = (): void => void this.drop(device, session);
    this.unsubscribe?.();
    notify.addEventListener('characteristicvaluechanged', onValue);
    device.addEventListener('gattserverdisconnected', onDrop);
    this.unsubscribe = () => {
      notify.removeEventListener('characteristicvaluechanged', onValue);
      device.removeEventListener('gattserverdisconnected', onDrop);
    };
    await notify.startNotifications();
    if (stale() || !server.connected) return false;
    this.ready(writing);
    return true;
  }

  private ready(writing: BluetoothRemoteGATTCharacteristic): void {
    this.writing = writing;
    this.queue = new GattWriteQueue();
    this.assembler = new FitProAssembler();
    this.sending = this.startUpSent = this.askNext = false;
    this.askedAt = performance.now();
    // A link taken up again keeps the time of the last heart rate, so an old one still goes out of date.
    if (this.pulse() === null) this.heardAt = this.askedAt;
    this.link.set('connected');
    this.ask();
  }

  private ask(): void {
    this.askNext = false;
    void this.send(FitProProtocol.heartRateSwitch(true));
  }

  private second(): void {
    const now = performance.now();
    const silent = now - this.heardAt >= SILENCE_MS;
    if (silent) this.pulse.set(null);
    if (this.link() !== 'connected') return;
    if (silent && now - this.askedAt >= SILENCE_MS) {
      this.askedAt = now;
      if (!this.startUpSent) for (const request of FitProProtocol.startUp) void this.send(request);
      this.startUpSent = true;
      this.ask();
    } else if (this.askNext) this.ask();
  }

  private receive(data: Uint8Array): void {
    this.sending = true;
    for (const frame of this.assembler.push(data)) {
      const bpm = FitProProtocol.heartRate(frame);
      if (bpm !== null) {
        this.heardAt = performance.now();
        this.pulse.set(bpm);
      }
      // One request gives one measurement, so the next is asked for now.
      if (FitProProtocol.isMeasurement(frame)) {
        if (bpm !== null) this.ask();
        else this.askNext = true;
      }
      const reply = FitProProtocol.acknowledge(frame);
      if (reply) void this.send(reply);
    }
  }

  /** The band hung up. Its habit is answered at once and unseen; a real loss shows and is tried until it is back. */
  private async drop(device: BluetoothDevice, session: number): Promise<void> {
    if (session !== this.session || this.opening || this.link() !== 'connected') return;
    if (this.sending && (await this.open(device, session))) return;
    if (session !== this.session) return;
    this.link.set('reconnecting');
    this.pulse.set(null);
    for (let attempt = 0; session === this.session; attempt++) {
      await this.wait(RETRY_MS[Math.min(attempt, RETRY_MS.length - 1)]);
      if (session !== this.session || (await this.open(device, session))) return;
    }
  }

  /** Waits `ms`, or until the session ends. */
  private wait(ms: number): Promise<void> {
    return new Promise((resolve) => {
      const done = (): void => {
        clearTimeout(timer);
        this.wake = null;
        resolve();
      };
      const timer = setTimeout(done, ms);
      this.wake = done;
    });
  }

  /** Writes an allowed frame in pieces, one at a time. A write that fails leaves the link as it is. */
  private async send(frame: Uint8Array): Promise<void> {
    const to = this.writing;
    if (!to || !FitProProtocol.allows(frame)) return;
    const pieces: Promise<number>[] = [];
    for (let start = 0; start < frame.length; start += WRITE_BYTES) {
      const piece = frame.slice(start, start + WRITE_BYTES);
      pieces.push(
        this.queue.enqueue(() =>
          // Some bands take a write only without a reply, and refuse the other kind.
          to.properties.write
            ? to.writeValueWithResponse(piece)
            : to.writeValueWithoutResponse(piece),
        ),
      );
    }
    await Promise.allSettled(pieces);
  }
}
