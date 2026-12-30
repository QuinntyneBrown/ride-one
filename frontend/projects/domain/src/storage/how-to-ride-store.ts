import { DOCUMENT, Injectable, inject } from '@angular/core';
import type { HowToRide, RideWith } from '@telo/api';

/** Where the choice lives in localStorage. */
export const HOW_TO_RIDE_KEY = 'telo-ride.ride-with';

/**
 * The rider's choice of how to ride as one value in localStorage (L2-173 AC2), read synchronously so The Class and
 * the class ride open on it. A value it does not know, or storage the browser refuses, counts as never chosen.
 */
@Injectable()
export class HowToRideStore implements HowToRide {
  private readonly window = inject(DOCUMENT).defaultView;

  private selected: string | null | undefined;
  selection(): string | null {
    if (this.selected !== undefined) return this.selected;
    try {
      return this.window?.sessionStorage.getItem('telo-ride.detail') ?? null;
    } catch {
      return null;
    }
  }
  selectCourse(world: string | null): void {
    this.selected = world;
    try {
      if (world) this.window?.sessionStorage.setItem('telo-ride.detail', world);
      else this.window?.sessionStorage.removeItem('telo-ride.detail');
    } catch {
      /* The open tab keeps the choice. */
    }
  }
  recent(): readonly string[] {
    try {
      const list: unknown = JSON.parse(
        this.window?.localStorage.getItem('telo-ride.recent') ?? '[]',
      );
      return Array.isArray(list)
        ? list.filter((id): id is string => typeof id === 'string').slice(0, 8)
        : [];
    } catch {
      return [];
    }
  }
  started(world: string): void {
    try {
      this.window?.localStorage.setItem(
        'telo-ride.recent',
        JSON.stringify([world, ...this.recent().filter((id) => id !== world)].slice(0, 8)),
      );
    } catch {
      /* Riding works without history. */
    }
  }
  private mode: boolean | undefined;
  laps(): boolean {
    if (this.mode !== undefined) return this.mode;
    try {
      return this.window?.localStorage.getItem('telo-ride.mode') === 'laps';
    } catch {
      return false;
    }
  }
  chooseLaps(value: boolean): void {
    this.mode = value;
    try {
      this.window?.localStorage.setItem('telo-ride.mode', value ? 'laps' : 'class');
    } catch {
      /* Keep the in-memory choice. */
    }
  }
  kept(): RideWith | null {
    try {
      const raw = this.window?.localStorage.getItem(HOW_TO_RIDE_KEY);
      return raw === 'video' || raw === 'ibiza' ? raw : null;
    } catch {
      return null;
    }
  }

  keep(way: RideWith): void {
    try {
      this.window?.localStorage.setItem(HOW_TO_RIDE_KEY, way);
    } catch {
      // Storage refused (private mode, quota): the choice lasts for this visit.
    }
  }
}
