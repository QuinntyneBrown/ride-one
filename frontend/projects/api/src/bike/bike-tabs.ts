import { InjectionToken } from '@angular/core';

/** A tab of this browser that has the bike, or is trying a dropped one again. */
export interface BikeHolder {
  /** The bike's name, as that tab shows it: untrusted text. */
  readonly bike: string;
  /** Whether it is connected to the bike, rather than trying. */
  readonly connected: boolean;
}

/** The other tabs of this browser with Telo Ride 1 open, which find each other on this device (L2-189 AC4, AC5). */
export interface BikeTabs {
  /** The other tab that has the bike, or `null` when none has said so within a second. */
  holder(): Promise<BikeHolder | null>;
  /** Has the other tabs let go of the bike; resolves once one has, or after a second. */
  takeOver(): Promise<void>;
}

export const BIKE_TABS = new InjectionToken<BikeTabs>('BIKE_TABS');
