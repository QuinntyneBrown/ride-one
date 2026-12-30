import type { CourseRenderer } from '@telo/api';

/**
 * Where the app serves Ibiza’s files (L2-173 AC9): `courses/ibiza.glb` and `courses/ibiza.course.json`, built
 * in Blender from the class's plan (ADR 0034, ADR 0042).
 */
const IBIZA_SUNSET_STRIP = 'courses/ibiza';

/** Load only the selected renderer. Both share Three.js and Ride One’s cyclist. */
export function loadCourseRenderer(laps = false): Promise<CourseRenderer> {
  if (laps) return import('./caribana-renderer').then((m) => new m.CaribanaRenderer());
  return import('./course-renderer').then((m) => new m.ThreeCourseRenderer(IBIZA_SUNSET_STRIP));
}
