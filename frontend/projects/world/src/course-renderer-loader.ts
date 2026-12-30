import type { CourseRenderer } from '@telo/api';

/** Load only the selected renderer. All share Three.js and Ride One’s cyclist. */
export function loadCourseRenderer(world = 'ibiza'): Promise<CourseRenderer> {
  if (world === 'caribana')
    return import('./caribana-renderer').then((m) => new m.CaribanaRenderer());
  if (world !== 'ibiza')
    return import('./scenery/course-renderer').then((m) => new m.CourseRenderer(world));
  return import('./course-renderer').then((m) => new m.ThreeCourseRenderer('courses/' + world));
}
