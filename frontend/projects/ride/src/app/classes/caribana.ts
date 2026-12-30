import type { ClassDefinition } from '@telo/api';

// Ride catalogue ca26fefd8, caribana-parade. The class video remains an optional sound source.
export const CARIBANA = {
  duration: 900,
  name: 'Caribana Parade',
  still: { url: 'courses/caribana.jpg', alt: 'Caribana Parade on Lake Shore Boulevard' },
};
export function caribana(video: ClassDefinition['video']): ClassDefinition {
  return {
    id: 'caribana-parade',
    title: CARIBANA.name,
    channel: 'Toronto',
    focus: 'Lake Shore Boulevard',
    lengthSeconds: CARIBANA.duration,
    summary: '6.555 km · 151 m of climbing. Ride as many laps as you like.',
    video,
    plan: {
      segments: [
        { kind: 'warm-up', duration: 120, level: 13, cadenceAim: 80 },
        { kind: 'work', duration: 60, level: 18, cadenceAim: 85 },
        { kind: 'recover', duration: 60, level: 11, cadenceAim: 80 },
        { kind: 'work', duration: 30, level: 16, cadenceAim: 113 },
        { kind: 'recover', duration: 30, level: 11, cadenceAim: 80 },
        { kind: 'work', duration: 30, level: 16, cadenceAim: 113 },
        { kind: 'recover', duration: 30, level: 11, cadenceAim: 80 },
        { kind: 'work', duration: 30, level: 16, cadenceAim: 113 },
        { kind: 'recover', duration: 30, level: 11, cadenceAim: 80 },
        { kind: 'work', duration: 30, level: 16, cadenceAim: 113 },
        { kind: 'recover', duration: 150, level: 11, cadenceAim: 80 },
        { kind: 'work', duration: 30, level: 22, cadenceAim: 100 },
        { kind: 'recover', duration: 30, level: 11, cadenceAim: 80 },
        { kind: 'work', duration: 30, level: 22, cadenceAim: 100 },
        { kind: 'recover', duration: 30, level: 11, cadenceAim: 80 },
        { kind: 'work', duration: 30, level: 22, cadenceAim: 100 },
        { kind: 'recover', duration: 30, level: 11, cadenceAim: 80 },
        { kind: 'work', duration: 30, level: 22, cadenceAim: 100 },
        { kind: 'cool-down', duration: 90, level: 11, cadenceAim: 80 },
      ],
    },
  };
}
