import type { CourseCard, Plan } from '@telo/api';
export interface Port extends CourseCard {
  readonly id: string;
  readonly plan: () => Plan;
}
export const PORTS: readonly Port[] = [
  {
    world: 'prairie',
    name: 'Prairie Paceline',
    routeName: 'Route 9 Wind Farm',
    place: 'Open farmland at golden hour',
    distanceKm: 18.4,
    climbingM: 90,
    rating: 'Easy',
    id: 'prairie-paceline',
    thumbnail: 'maps/prairie-paceline.jpg',
    still: {
      url: 'maps/prairie-paceline-photo.jpg',
      alt: 'Prairie Paceline · Open farmland at golden hour',
    },
    duration: 1800,
    plan: () => ({
      segments: [
        { kind: 'warm-up', duration: 300, level: 8, cadenceAim: 80 },
        { kind: 'work', duration: 30, level: 24, cadenceAim: 98 },
        { kind: 'recover', duration: 180, level: 6, cadenceAim: 72 },
        { kind: 'work', duration: 30, level: 24, cadenceAim: 98 },
        { kind: 'recover', duration: 150, level: 6, cadenceAim: 72 },
        { kind: 'work', duration: 30, level: 24, cadenceAim: 98 },
        { kind: 'recover', duration: 150, level: 6, cadenceAim: 72 },
        { kind: 'work', duration: 30, level: 24, cadenceAim: 98 },
        { kind: 'recover', duration: 120, level: 6, cadenceAim: 72 },
        { kind: 'work', duration: 30, level: 24, cadenceAim: 98 },
        { kind: 'recover', duration: 120, level: 6, cadenceAim: 72 },
        { kind: 'work', duration: 30, level: 24, cadenceAim: 98 },
        { kind: 'recover', duration: 90, level: 6, cadenceAim: 72 },
        { kind: 'work', duration: 30, level: 24, cadenceAim: 98 },
        { kind: 'recover', duration: 90, level: 6, cadenceAim: 72 },
        { kind: 'work', duration: 30, level: 24, cadenceAim: 98 },
        { kind: 'cool-down', duration: 360, level: 6, cadenceAim: 70 },
      ],
    }),
  },
];
