import { DefaultLoadingManager } from 'three/webgpu';

// Set once for the app lifetime. Keep scene identifiers relative and leave local rider,
// Ibiza, Caribana and object URLs alone. Only production declares a scenery origin.
const prefix = document.querySelector<HTMLMetaElement>('meta[name="course-assets"]')?.content;
export function courseAsset(path: string): string {
  if (!prefix || !path.startsWith('courses/') || path.startsWith('courses/ibiza.')) return path;
  return prefix + path.slice('courses/'.length);
}
if (prefix) DefaultLoadingManager.setURLModifier(courseAsset);
