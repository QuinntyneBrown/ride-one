import { uv } from 'three/tsl';
import { Group, InstancedMesh, MeshBasicNodeMaterial, Object3D, PlaneGeometry } from 'three/webgpu';
import type { Course, CoursePlace } from './course';
import { BayParts } from './bayfront-parts';

const colours = [0xec6e46, 0x4bcbd1, 0xd05d99, 0x9bdf55, 0x82adf7];

/** Five runners on the water-side path. Keep the feet below the hips on
 * the loaded side, then fold the knee and swing through on the return. */
export class PromenadeRunners {
  readonly root = new Group();
  private readonly support = new Object3D();
  private readonly shadows = new InstancedMesh(
    new PlaneGeometry(1, 1),
    new MeshBasicNodeMaterial({ color: 0x111222, transparent: true, depthWrite: false }),
    colours.length,
  );
  private readonly limbs = new BayParts(colours.length * 14);
  private readonly bodies = new BayParts(colours.length * 4, true);
  private readonly p: CoursePlace = { x: 0, y: 0, z: 0, pitch: 0, heading: 0 };
  station: number | null = null;
  lift: number | null = null;

  constructor(private readonly course: Course) {
    this.shadows.frustumCulled = false;
    this.shadows.material.opacityNode = uv()
      .sub(0.5)
      .length()
      .smoothstep(0.08, 0.5)
      .oneMinus()
      .mul(0.61);
    this.root.add(this.limbs.mesh, this.bodies.mesh, this.shadows);
  }

  update(metres: number, time: number) {
    this.shadows.count = 0;
    this.limbs.begin();
    this.bodies.begin();
    this.lift = this.station = null;
    for (let i = 0; i < colours.length; i++) {
      const forward = i % 2 === 0;
      const offset = 96 + i * 36 + (forward ? 2.69 : -2.54) * time;
      const d = offset + Math.ceil((metres - 19 - offset) / 189) * 189;
      if (d > 10740 || d < 0 || (d > 5308 && d < 5464)) continue;
      const p = this.course.place(d, forward ? -5.76 : -6.42, this.p);
      const yaw = p.heading + (forward ? 0 : Math.PI);
      const dx = -Math.sin(yaw),
        dz = -Math.cos(yaw);
      const stride = time * (9.2 - i * 0.08) + i;
      const hips = p.y + 0.89 + 0.048 * Math.cos(stride * 2);
      this.support.position.set(p.x, p.y + 0.036, p.z);
      this.support.rotation.set(-Math.PI / 2 + p.pitch, p.heading, 0, 'YXZ');
      this.support.scale.set(0.82, 1.57, 1);
      this.support.updateMatrix();
      this.shadows.setMatrixAt(this.shadows.count++, this.support.matrix);
      const skin = i % 2 ? 0xa35c40 : 0xce8e65;
      const navy = 0x24223c;
      const top = colours[i]!;
      this.bodies.box(
        p.x + dx * 0.08,
        hips + 0.33,
        p.z + dz * 0.08,
        0.44,
        0.63,
        0.26,
        top,
        yaw,
        -0.18,
      );
      this.bodies.box(p.x, hips, p.z, 0.39, 0.24, 0.31, navy, yaw);
      this.bodies.box(
        p.x + dx * 0.167,
        hips + 0.75,
        p.z + dz * 0.167,
        0.23,
        0.29,
        0.255,
        skin,
        yaw,
      );
      this.bodies.box(
        p.x + dx * 0.143,
        hips + 0.832,
        p.z + dz * 0.143,
        0.242,
        0.164,
        0.282,
        0x211a29,
        yaw,
      );
      for (let side = -1; side <= 1; side += 2) {
        // In stance the foot travels backwards relative to the hips.
        const swing = -side * Math.sin(stride);
        const fold = (1 - side * Math.cos(stride)) * 0.5;
        const x = p.x - dz * side * 0.104,
          z = p.z + dx * side * 0.104;
        const knee = 0.135 + swing * 0.235;
        const foot = swing * 0.31 - fold * 0.13;
        const ankle = p.y + 0.104 + 0.274 * fold * fold;
        const ky = hips - 0.4 + 0.091 * swing;
        this.limbs.beam(x, hips, z, x + dx * knee, ky, z + dz * knee, 0.153, navy);
        this.limbs.beam(
          x + dx * knee,
          ky,
          z + dz * knee,
          x + dx * foot,
          ankle,
          z + dz * foot,
          0.107,
          skin,
        );
        this.limbs.box(
          x + dx * (foot + 0.06),
          ankle - 0.047,
          z + dz * (foot + 0.06),
          0.116,
          0.1,
          0.223,
          0xffedc7,
          yaw,
        );
        const sx = p.x - dz * side * 0.215,
          sz = p.z + dx * side * 0.215;
        const elbow = 0.063 - swing * 0.213;
        this.limbs.beam(
          sx + dx * 0.12,
          hips + 0.53,
          sz + dz * 0.12,
          sx + dx * elbow,
          hips + 0.25,
          sz + dz * elbow,
          0.093,
          top,
        );
        this.limbs.beam(
          sx + dx * elbow,
          hips + 0.25,
          sz + dz * elbow,
          sx + dx * (elbow + 0.205),
          hips + 0.4 - 0.118 * swing,
          sz + dz * (elbow + 0.205),
          0.082,
          skin,
        );
        if (this.station === null) {
          this.station = d;
          this.lift = ankle - p.y;
        }
      }
    }
    this.shadows.instanceMatrix.needsUpdate = true;
    this.limbs.end();
    this.bodies.end();
  }

  dispose() {
    this.root.clear();
    this.shadows.dispose();
    this.shadows.material.dispose();
    this.shadows.geometry.dispose();
    this.limbs.dispose();
    this.bodies.dispose();
  }
}
