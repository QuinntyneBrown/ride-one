import type { PlaylistVideo } from '@telo/api';
import { INTERVALS_TO_THE_BEAT } from '../engine/intervals-to-the-beat';

export const DEFAULT_ID = 'xfgZRgPkoME';

export function playlistEntry(videoId: string, title: string): PlaylistVideo | null {
  if (
    typeof videoId !== 'string' ||
    !/^[\w-]{11}$/.test(videoId) ||
    videoId === INTERVALS_TO_THE_BEAT.video.videoId ||
    typeof title !== 'string'
  )
    return null;
  return {
    key: videoId === DEFAULT_ID ? 'default' : `youtube:${videoId}`,
    videoId,
    title: title.trim().slice(0, 80) || videoId,
  };
}

/** Accept individual video links only. Mix, tracking and start parameters are discarded. */
export function playlistLink(raw: string, title: string): PlaylistVideo | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;
  const path = url.pathname;
  if (url.hostname === 'youtu.be') return playlistEntry(path.slice(1), title);
  if (
    !['youtube.com', 'www.youtube.com', 'music.youtube.com', 'm.youtube.com'].includes(url.hostname)
  )
    return null;
  const id =
    path === '/watch'
      ? url.searchParams.get('v')
      : path.match(/^\/(?:shorts|embed|live)\/([^/]+)$/)?.[1];
  return playlistEntry(id ?? '', title);
}
