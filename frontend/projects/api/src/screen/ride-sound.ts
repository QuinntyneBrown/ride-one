import type { Signal } from '@angular/core';
import { InjectionToken } from '@angular/core';

/** What plays in a course ride (L2-185, ADR 0050). */
export type Sound = 'music' | 'none' | 'youtube-video' | 'youtube-audio';

/** Which YouTube video a YouTube sound plays: a playlist entry or the class's own in time with the ride. */
export type SoundVideo = 'default' | 'class' | `youtube:${string}`;

export interface PlaylistVideo {
  readonly key: Exclude<SoundVideo, 'class'>;
  readonly videoId: string;
  readonly title: string;
}

/** The rider's choice of sound for a course ride, kept on this device and sent nowhere (L2-185 AC3). */
export interface RideSound {
  readonly sound: Signal<Sound>;
  readonly playlist: Signal<readonly PlaylistVideo[]>;
  readonly video: Signal<SoundVideo>;
  /** Apply edits for this ride and report whether they were saved on the device. */
  savePlaylist(entries: readonly PlaylistVideo[]): boolean;
  /** Chooses the sound, and keeps it for the next ride. */
  choose(sound: Sound): void;
  /** Chooses the video, and keeps it for the next ride. */
  chooseVideo(video: SoundVideo): void;
}

export const RIDE_SOUND = new InjectionToken<RideSound>('RIDE_SOUND');
