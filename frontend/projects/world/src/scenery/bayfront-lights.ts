import { AdditiveBlending, Group, MeshBasicMaterial } from 'three/webgpu';
import type { Course, CoursePlace } from './course';
import { BayParts } from './bayfront-parts';

const fan = [0x7491ff, 0x63f6f3, 0xa78efc, 0xf6a4ff, 0x97dbff];

/** Two distant shows plus the theatre and the lights built into the bridge rails. */
export class BayLights {
  readonly root = new Group();
  private readonly beams = new BayParts(
    28,
    false,
    new MeshBasicMaterial({
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
      blending: AdditiveBlending,
      fog: false,
    }),
  );
  private readonly led = new BayParts(24);
  private readonly target: CoursePlace = { x: 0, y: 0, z: 0, heading: 0, pitch: 0 };
  private readonly show;
  private readonly lasers;
  private readonly stage;
  private readonly forward;
  stageBeam: number | null = null;
  helixLight: number | null = null;

  constructor(private readonly course: Course) {
    this.show = course.place(609, -348);
    this.lasers = course.place(10260, 174);
    this.stage = course.place(3678, 17);
    const eye = course.place(3620);
    this.forward = Math.atan2(eye.x - this.stage.x, eye.z - this.stage.z);
    this.root.add(this.beams.mesh, this.led.mesh);
  }

  private lightFan(p: CoursePlace, z: number, time: number, span: number) {
    for (let i = 0; i < 9; i++) {
      const theta = (i - 4) * 0.264 + 0.22 * Math.sin(time * 0.38 + i * 0.51);
      const dx = Math.sin(theta) * span;
      const dy = Math.cos(theta) * span;
      this.beams.beam(
        p.x,
        p.y + z,
        p.z,
        p.x + dx,
        p.y + z + dy,
        p.z + 0.2 * dx,
        span * 0.007,
        fan[i % 5]!,
      );
    }
  }

  private concert(time: number) {
    const p = this.stage;
    const dx = Math.cos(this.forward),
      dz = -Math.sin(this.forward);
    for (let i = -1; i <= 1; i += 2) {
      const u = 4.8 * i,
        v = Math.sin(time * 1.17 + i) * 4.12;
      const tint = i < 0 ? 0xfdbc6b : 0x88cbff;
      for (let j = -1; j <= 1; j++) {
        const aim = v + j * 0.475;
        this.beams.beam(
          p.x + u * dx,
          p.y + 1.15,
          p.z + u * dz,
          p.x + aim * dx,
          p.y + 10.84,
          p.z + aim * dz,
          0.4,
          tint,
        );
      }
      this.led.box(p.x + u * dx, p.y + 1.21, p.z + u * dz, 0.7, 0.57, 0.8, tint, this.forward);
      this.stageBeam = v;
    }
  }

  private chase(time: number) {
    const start = 5327;
    for (let i = 0; i < 12; i++) {
      const d = start + ((i * 9.5 + time * 5.15) % 114);
      for (let side = -1; side <= 1; side += 2) {
        const p = this.course.place(d, 4.57 * side, this.target);
        this.led.box(
          p.x,
          p.y + 1.193,
          p.z,
          0.18,
          0.164,
          1.34,
          i % 2 ? 0x4ac3ff : 0x9effff,
          p.heading,
        );
      }
      if (i === 0) this.helixLight = d;
    }
  }

  update(metres: number, time: number) {
    this.led.begin();
    this.beams.begin();
    this.stageBeam = this.helixLight = null;
    if (metres < 1950 || metres > 9160) this.lightFan(this.show, 190, time, 157);
    if (metres > 9390) this.lightFan(this.lasers, 9, time, 90);
    if (Math.abs(metres - 3620) < 276) this.concert(time);
    if (Math.abs(metres - 5360) < 204) this.chase(time);
    this.beams.end();
    this.led.end();
  }

  dispose() {
    this.root.clear();
    this.led.dispose();
    this.beams.dispose();
  }
}
