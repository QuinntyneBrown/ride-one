import type { ClassDefinition, CourseCard } from '@telo/api';
import { PORTS } from './ports';
import { CARIBANA, caribana } from './caribana';
import { IBIZA_SUNSET_STRIP } from './ibiza-sunset-strip';

export const COURSES: readonly CourseCard[] = [
  {
    ...IBIZA_SUNSET_STRIP,
    world: 'ibiza',
    thumbnail: 'maps/ibiza-sunset-strip.jpg',
    routeName: 'Intervals to the Beat',
    place: 'Sant Antoni, Ibiza',
    distanceKm: 8.4,
    climbingM: 159,
    duration: 1200,
    rating: 'Moderate',
  },
  {
    ...CARIBANA,
    world: 'caribana',
    thumbnail: 'maps/caribana-parade.jpg',
    routeName: 'Lake Shore Boulevard',
    place: 'Toronto, Canada',
    distanceKm: 6.555,
    climbingM: 151,
    rating: 'Moderate',
  },
  ...PORTS,
];
export function selectedCourse(world: string | null, laps: boolean): CourseCard {
  return COURSES.find((course) => course.world === world) ?? COURSES[laps ? 1 : 0];
}
export function workout(course: CourseCard, original: ClassDefinition): ClassDefinition {
  if (course.world === 'caribana') return caribana(original.video);
  const port = PORTS.find((p) => p.world === course.world);
  return {
    ...original,
    id: port?.id ?? original.id,
    lengthSeconds: course.duration,
    plan: port?.plan() ?? original.plan,
    title: course.name,
    channel: course.place,
    focus: course.rating,
    summary:
      course.routeName + ' · ' + course.distanceKm + ' km · ' + course.climbingM + ' m of climbing',
  };
}
