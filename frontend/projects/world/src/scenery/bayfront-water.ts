import { Group } from 'three/webgpu';
import type { Course } from './course';
import { BayParts } from './bayfront-parts';

function facing(course: Course, group: Group, viewer: number, metres: number, lane: number) {
  const origin = course.place(metres, lane);
  const eye = course.place(viewer);
  group.position.set(origin.x, origin.y, origin.z);
  group.rotation.y = Math.atan2(eye.x - origin.x, eye.z - origin.z);
}

/** Fixed-coordinate effects on the far side of the quay. All the water
 * lands at the same sea level as the mesh, even on the higher approach. */
export class BayWater {
  readonly root = new Group();
  private readonly spray = new Group();
  private readonly stream = new BayParts(26);
  private readonly droplets = new BayParts(94, true);
  private readonly harbour = new Group();
  private readonly boat = new BayParts(80);
  private readonly wake = new BayParts(24, true);
  private readonly pool: number;
  jetHeight: number | null = null;
  boatPosition: number | null = null;

  constructor(course: Course) {
    let low = Infinity;
    for (let m = -80; m < 10872; m += course.file.step) low = Math.min(low, course.place(m).y);
    const sea = low - 1.6;
    facing(course, this.spray, 1840, 1867, -13.8);
    this.pool = sea - this.spray.position.y;
    this.spray.add(this.stream.mesh, this.droplets.mesh);
    facing(course, this.harbour, 80, 166, -104);
    this.harbour.position.y = sea;
    this.harbour.add(this.boat.mesh, this.wake.mesh);
    this.root.add(this.spray, this.harbour);
    this.buildBoat();
  }

  private buildBoat() {
    const ship = this.boat;
    const varnish = 0xa9482e,
      cream = 0xffe3ab;
    // Splayed bow, low cabin and black tyre fenders.
    ship.box(0, 0.16, 0, 13.6, 1.06, 4.3, 0x1c1b31);
    ship.box(0, 0.82, 0, 14.2, 0.46, 4.5, varnish);
    ship.box(0, 1.14, 0, 14.5, 0.23, 4.61, cream);
    ship.box(-0.65, 1.62, 0, 10.87, 0.72, 4.02, 0x6c361d);
    ship.box(-0.65, 2.64, 0, 10.64, 1.14, 3.94, 0xda7f38);
    for (let side = -1; side <= 1; side += 2) {
      ship.beam(6.84, 0.61, side * 2.05, 9.13, 1.18, 0, 1.05, 0x403236);
      ship.beam(7, 1.22, side * 2.16, 9.48, 1.71, 0, 0.19, cream);
      ship.box(-0.55, 3.58, 1.08 * side, 11.45, 0.28, 2.52, 0xca5925, 0, side * 0.32);
      for (let j = -5; j <= 4; j++) {
        ship.box(j, 2.54, side * 2, 0.84, 0.86, 0.09, j % 3 ? 0xffd47b : 0x674758);
        ship.box(j - 0.51, 2.57, side * 2.09, 0.105, 1.32, 0.11, varnish);
        if (j % 2 === 0) ship.box(j, 0.77, side * 2.36, 0.68, 0.63, 0.25, 0x1f1826);
      }
      ship.box(-0.54, 3.23, 2.31 * side, 11.6, 0.1, 0.15, cream);
    }
    ship.box(4.77, 2.57, 0, 0.12, 0.83, 3.85, cream);
    ship.box(-0.53, 3.98, 0, 11.52, 0.13, 0.18, 0xffba45);
    ship.box(-5.82, 3.77, 0, 0.12, 2.9, 0.13, 0x53334f);
    ship.box(-6.58, 4.74, 0, 1.58, 0.94, 0.11, 0xec3726);
    ship.end();
  }

  private cruise(time: number) {
    const phase = time * 0.068 - 0.74;
    const x = 42 * Math.sin(phase);
    this.boat.mesh.position.set(x, 0.29 + 0.104 * Math.sin(time * 1.24), 12 * Math.cos(phase));
    this.boat.mesh.rotation.set(
      0.012 * Math.cos(time),
      Math.atan2(12 * Math.sin(phase), 42 * Math.cos(phase)),
      0.013 * Math.sin(time * 1.1),
      'YXZ',
    );
    this.wake.mesh.position.copy(this.boat.mesh.position);
    this.wake.mesh.rotation.copy(this.boat.mesh.rotation);
    this.wake.begin();
    for (let i = 0; i < 24; i++) {
      const progress = (i / 24 + time * 0.31) % 1;
      const side = i % 2 ? 1 : -1;
      this.wake.box(
        -5 - 12 * progress,
        -0.21,
        side * (2 + progress * 3.8),
        1.42,
        0.174,
        0.35,
        i % 3 ? 0x729ca7 : 0xc8d5df,
        side * 0.27,
      );
    }
    this.wake.end();
    this.boatPosition = x;
  }

  private spout(time: number) {
    // The face spans 5.30 by 8.48 m. Its mouth is at (330,142)
    // of the original 480 by 768 image, mirrored to face the water.
    const start = 7.32;
    const speed = 12.8 + 0.29 * Math.sin(time * 2.4);
    this.stream.begin();
    this.droplets.begin();
    let ax = -0.97,
      ay = start,
      az = 0.12;
    for (let j = 1; j <= 26; j++) {
      const u = j / 26;
      const x = -0.97 - speed * u,
        y = start + (this.pool - start) * u * u + 0.84 * u * (1 - u),
        z = 0.12 - 1.62 * u;
      this.stream.beam(ax, ay, az, x, y, z, 0.174 + 0.12 * u, j % 2 ? 0xcdf5fa : 0x98ddee);
      ax = x;
      ay = y;
      az = z;
    }
    for (let i = 0; i < 66; i++) {
      const t = (i / 66 + time * 0.93) % 1;
      const wobble = t * Math.sin(i * 2.83);
      const height = start + (this.pool - start) * t * t + (0.84 + 1.74 * wobble) * t * (1 - t);
      this.droplets.box(
        -0.97 - speed * t + t * t * 0.52 * Math.sin(5 * i),
        height,
        0.124 - 1.62 * t + 0.55 * wobble,
        0.091,
        0.142,
        0.1,
        0xfffdf4,
      );
      if (i === 0) this.jetHeight = height;
    }
    for (let i = 0; i < 28; i++) {
      const t = (i / 28 + time * 0.88) % 1;
      this.droplets.box(
        ax + Math.cos(2.4 * i) * t * 1.82,
        this.pool + 0.067 + Math.sin(t * Math.PI) * 0.55,
        az + Math.sin(2.4 * i) * t * 1.82,
        0.41 - 0.21 * t,
        0.26 - 0.18 * t,
        0.3,
        0xaff7f6,
      );
    }
    this.stream.end();
    this.droplets.end();
  }

  update(metres: number, time: number) {
    this.jetHeight = this.boatPosition = null;
    this.harbour.visible = metres < 472;
    this.spray.visible = Math.abs(metres - 1867) < 246;
    if (this.harbour.visible) this.cruise(time);
    if (this.spray.visible) this.spout(time);
  }

  dispose() {
    this.root.clear();
    this.harbour.clear();
    this.spray.clear();
    this.boat.dispose();
    this.wake.dispose();
    this.stream.dispose();
    this.droplets.dispose();
  }
}
