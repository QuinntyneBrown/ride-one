import { AvenidaModel } from './avenida-model';
import type { Course, CoursePlace } from './course';

const point = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
const segments = [
  'abcdef',
  'bc',
  'abged',
  'abgcd',
  'fgbc',
  'afgcd',
  'afgcde',
  'abc',
  'abcdefg',
  'abfgcd',
];
const bars = [
  ['a', 0, 0.097],
  ['b', 0.052, 0.049],
  ['c', 0.052, -0.049],
  ['d', 0, -0.097],
  ['e', -0.052, -0.049],
  ['f', -0.052, 0.049],
  ['g', 0, 0],
] as const;

export class IslandCrossing {
  readonly walker = new AvenidaModel(22, 14, 0, 0x141113);
  readonly signal = new AvenidaModel(38, 0, 0, 0x361d01);
  private readonly site = point();
  private last = -1;
  stride: number | null = null;
  countdown: number | null = null;
  constructor(private readonly course: Course) {
    // The near side of the green island, clear of the two parallel streets.
    const p = course.place(13640.72, 12.4, this.site);
    this.signal.position.set(p.x, p.y + 2.586, p.z);
    this.signal.rotation.y = p.heading;
  }
  private display(n: number) {
    if (n === this.last) return;
    this.last = n;
    const m = this.signal;
    m.clearParts();
    m.shape(0x171920, 0, 0, 0, 0.428, 0.314, 0.133);
    for (let i = 0; i < 2; i++) {
      const glyph = segments[i ? n % 10 : Math.floor(n / 10)]!;
      for (const [key, x, y] of bars) {
        const vertical = x !== 0;
        m.shape(
          glyph.includes(key) ? 0xffc21a : 0x241815,
          x + i * 0.176 - 0.088,
          y,
          0.078,
          vertical ? 0.021 : 0.092,
          vertical ? 0.086 : 0.021,
          0.02,
        );
      }
    }
    m.flush();
  }
  update(metres: number, time: number) {
    const walker = this.walker;
    this.signal.visible = walker.visible = Math.abs(metres - 13638) < 114;
    this.stride = this.countdown = null;
    if (!walker.visible) return;
    const seconds = 12 - (time % 12);
    this.display(Math.ceil(seconds));
    this.countdown = Math.ceil(seconds);

    // Traverse a 4.98 m strip of paving and turn without stepping into traffic.
    const phase = (time * Math.PI) / 6;
    const velocity = Math.cos(phase);
    const width = 2.49 * Math.sin(phase);
    const p = this.course.place(13639.03, 16.28 + width, this.site);
    const travel = (width / 0.63) * Math.PI;
    const stride = Math.sin(travel) * Math.abs(velocity);
    this.stride = stride;
    walker.position.set(p.x, p.y + 0.19, p.z);
    walker.rotation.y = p.heading + Math.atan2(0.173 * Math.sin(phase), velocity);
    walker.clearParts();
    const dark = 0x20202b,
      jacket = 0xc94533,
      skin = 0xb67457,
      blue = 0x2c405c;
    const hips = 0.926 - 0.056 * stride * stride;
    walker.shape(jacket, 0.012, hips + 0.269, 0, 0.338, 0.641, 0.443, -0.089, true);
    walker.shape(0xe7af46, 0, hips + 0.513, 0, 0.336, 0.127, 0.398, 0, true);
    walker.shape(skin, 0.05, hips + 0.699, 0, 0.24, 0.299, 0.251, 0, true);
    walker.shape(dark, 0.013, hips + 0.819, 0, 0.283, 0.173, 0.276, 0, true);
    walker.shape(dark, -0.119, hips + 0.719, 0, 0.122, 0.188, 0.197, 0, true);
    for (const s of [-1, 1]) {
      const z = s * 0.107,
        foot = s * stride * 0.313;
      const raised = Math.max(0, s * Math.cos(travel)) * 0.117 * Math.abs(velocity);
      const knee = foot * 0.42 + 0.112 + raised;
      walker.bone(blue, 0.132, 0, hips, z, knee, 0.498, z);
      walker.bone(blue, 0.109, knee, 0.498, z, foot, 0.121 + raised, z);
      walker.shape(0xefe6d7, foot + 0.047, 0.068 + raised, z, 0.264, 0.132, 0.148, 0, true);
      walker.bone(
        jacket,
        0.096,
        0.061,
        hips + 0.46,
        s * 0.21,
        -0.066 - foot * 0.35,
        hips + 0.23,
        s * 0.247,
      );
      walker.bone(
        jacket,
        0.088,
        -0.066 - foot * 0.35,
        hips + 0.23,
        s * 0.247,
        0.071 - 0.78 * foot,
        hips + 0.028,
        s * 0.242,
      );
      walker.shape(skin, 0.088 - 0.78 * foot, hips - 0.014, s * 0.242, 0.112, 0.13, 0.1, 0, true);
    }
    walker.flush();
  }
  dispose() {
    this.signal.dispose();
    this.walker.dispose();
  }
}
