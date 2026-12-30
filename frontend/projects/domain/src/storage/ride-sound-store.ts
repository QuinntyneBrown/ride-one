import { DOCUMENT, Injectable, inject, signal } from '@angular/core';
import { DEFAULT_ID, playlistEntry } from './playlist';
import type { PlaylistVideo, RideSound, Sound, SoundVideo } from '@telo/api';

/** Where the sound lives in localStorage. */
export const RIDE_SOUND_KEY = 'telo-ride.sound';
/** Where the video a YouTube sound plays lives. */
export const RIDE_SOUND_VIDEO_KEY = 'telo-ride.sound-video';
/** Where slice 37.6's Music toggle kept "off" (L2-176 AC5 before ADR 0050). */
export const RIDE_MUSIC_OFF_KEY = 'telo-ride.music';

const SOUNDS: readonly Sound[] = ['music', 'none', 'youtube-video', 'youtube-audio'];
export const PLAYLIST_KEY = 'telo-ride.playlist';
const INITIAL: readonly PlaylistVideo[] = [
  { key: 'default', videoId: DEFAULT_ID, title: 'Default video' },
  { key: 'youtube:uxzgYztkaB4', videoId: 'uxzgYztkaB4', title: 'Video 2' },
];

/**
 * Course sound, selection and playlist in localStorage (L2-185 AC3, L2-194), read synchronously so the ride
 * opens on it. Nothing kept is Music with the default video; the music kept "off" by the Music toggle reads as No music
 * (AC4). A value it does not know, or storage the browser refuses, counts as never kept (L2-129).
 */
@Injectable()
export class RideSoundStore implements RideSound {
  private readonly window = inject(DOCUMENT).defaultView;
  private readonly chosen = signal<Sound>(this.readSound());
  private readonly entries = signal(this.readPlaylist());
  readonly playlist = this.entries.asReadonly();
  private readonly chosenVideo = signal<SoundVideo>(
    this.read(RIDE_SOUND_VIDEO_KEY, ['class', ...this.playlist().map((v) => v.key)] as const) ??
      this.playlist()[0]?.key ??
      'class',
  );

  readonly sound = this.chosen.asReadonly();
  readonly video = this.chosenVideo.asReadonly();

  choose(sound: Sound): void {
    this.chosen.set(sound);
    this.keep(RIDE_SOUND_KEY, sound);
  }

  chooseVideo(video: SoundVideo): void {
    this.chosenVideo.set(video);
    this.keep(RIDE_SOUND_VIDEO_KEY, video);
  }

  savePlaylist(entries: readonly PlaylistVideo[]): boolean {
    const list = entries
      .map(({ videoId, title }) => playlistEntry(videoId, title))
      .filter((entry) => entry !== null);
    this.entries.set(list);
    const saved = this.keep(
      PLAYLIST_KEY,
      JSON.stringify(list.map(({ title, videoId }) => ({ title, videoId }))),
    );
    if (this.video() !== 'class' && !list.some((entry) => entry.key === this.video())) {
      this.chosenVideo.set(list[0]?.key ?? 'class');
      return saved && this.keep(RIDE_SOUND_VIDEO_KEY, this.video());
    }
    return saved;
  }

  private readPlaylist(): readonly PlaylistVideo[] {
    try {
      const raw = this.window?.localStorage.getItem(PLAYLIST_KEY);
      if (!raw) return INITIAL;
      const data: unknown = JSON.parse(raw);
      if (!Array.isArray(data)) return INITIAL;
      const entries = new Map<string, PlaylistVideo>();
      for (const item of data) {
        const entry = playlistEntry(item?.videoId, item?.title);
        if (!entry || entries.has(entry.videoId)) return INITIAL;
        entries.set(entry.videoId, entry);
      }
      return [...entries.values()];
    } catch {
      return INITIAL;
    }
  }

  private readSound(): Sound {
    const kept = this.read(RIDE_SOUND_KEY, SOUNDS);
    if (kept) return kept;
    try {
      return this.window?.localStorage.getItem(RIDE_MUSIC_OFF_KEY) === 'off' ? 'none' : 'music';
    } catch {
      return 'music';
    }
  }

  private read<T extends string>(key: string, known: readonly T[]): T | null {
    try {
      const raw = this.window?.localStorage.getItem(key);
      return known.find((value) => value === raw) ?? null;
    } catch {
      return null;
    }
  }

  private keep(key: string, value: string): boolean {
    try {
      if (!this.window) return false;
      this.window.localStorage.setItem(key, value);
      return true;
    } catch {
      // Storage refused (private mode, quota): the choice lasts for this ride.
      return false;
    }
  }
}
