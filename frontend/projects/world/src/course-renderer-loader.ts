import type { CourseRenderer } from '@telo/api';

/** Load only the selected renderer. Both share Three.js and Ride One’s cyclist. */
export function loadCourseRenderer(world = 'ibiza'): Promise<CourseRenderer> {
  if (world === 'caribana')
    return import('./caribana-renderer').then((m) => new m.CaribanaRenderer());
  return import('./course-renderer').then((m) => new m.ThreeCourseRenderer('courses/' + world));
}
