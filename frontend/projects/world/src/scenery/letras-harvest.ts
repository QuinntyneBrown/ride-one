import {
  Color,
  Group,
  InstancedMesh,
  MeshLambertMaterial,
  Object3D,
  Sphere,
  SphereGeometry,
  Vector3,
} from 'three/webgpu';
import type { Course } from './course';

const up = new Vector3(0, 1, 0);

/** One set of static details and a small moving set for each landmark. */
class Shapes {
  private readonly pose = new Object3D();
  private readonly direction = new Vector3();
  private readonly tint = new Color();
  private n = 0;
  readonly mesh: InstancedMesh;
  constructor(form: SphereGeometry, material: MeshLambertMaterial, capacity: number) {
    this.mesh = new InstancedMesh(form, material, capacity);
    // Full reach in local space, including the hat and tips of the wings.
    this.mesh.boundingSphere = new Sphere(new Vector3(0, 0.8, 0), 1.66);
  }
  reset() {
    this.n = 0;
  }
  private add(color: number) {
    this.pose.updateMatrix();
    this.mesh.setMatrixAt(this.n, this.pose.matrix);
    this.mesh.setColorAt(this.n++, this.tint.setHex(color));
  }
  oval(x: number, y: number, z: number, w: number, h: number, d: number, color: number, tilt = 0) {
    this.pose.position.set(x, y, z);
    this.pose.scale.set(w, h, d);
    this.pose.rotation.set(0, 0, tilt);
    this.add(color);
  }
  link(x: number, y: number, z: number, a: number, b: number, c: number, r: number, color: number) {
    this.pose.position.set((x + a) * 0.5, (y + b) * 0.5, (z + c) * 0.5);
    const axis = this.direction.set(a - x, b - y, c - z);
    this.pose.scale.set(r, axis.length() * 0.5 + 0.008, r);
    this.pose.quaternion.setFromUnitVectors(up, axis.normalize());
    this.add(color);
  }
  submit() {
    this.mesh.count = this.n;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/** At one end of the climb the hand travels from the branch into the basket.
 * At the other, a buffy helmetcrest hovers at the flowering frailejón. */
export class LetrasHarvest {
  readonly group = new Group();
  private readonly picker = new Group();
  private readonly bird = new Group();
  private readonly form = new SphereGeometry(1, 9, 6);
  private readonly material = new MeshLambertMaterial();
  private readonly fixed = new Shapes(this.form, this.material, 108);
  private readonly arm = new Shapes(this.form, this.material, 6);
  private readonly crest = new Shapes(this.form, this.material, 26);
  private readonly wings = new Shapes(this.form, this.material, 6);

  constructor(course: Course) {
    const p = course.place(85, 5.12);
    this.picker.position.set(p.x, p.y - 0.12, p.z);
    this.picker.rotation.y = p.heading;
    this.picker.add(this.fixed.mesh, this.arm.mesh);
    const q = course.place(21496, 4.86);
    this.bird.position.set(q.x, q.y + 1.85, q.z);
    this.bird.rotation.y = q.heading;
    this.bird.add(this.crest.mesh, this.wings.mesh);
    this.group.add(this.picker, this.bird);
    this.plantation();
    this.helmetcrest();
  }

  private plantation() {
    const f = this.fixed,
      boot = 0x3e3022,
      denim = 0x334b69,
      shirt = 0xb22835,
      skin = 0xac6941;
    for (const side of [-1, 1]) {
      const x = 0.16 * side;
      f.oval(x, 0.055, x + 0.036, 0.085, 0.066, 0.16, boot);
      f.link(x, 0.04, x, x, 0.39, x - 0.03, 0.081, boot);
      f.link(x, 0.25, x, x, 0.56, x + 0.066, 0.084, denim);
      f.link(x, 0.54, x + 0.066, x * 0.6, 0.92, 0, 0.11, denim);
    }
    f.oval(0, 0.87, 0, 0.19, 0.19, 0.145, denim);
    f.oval(0.036, 1.18, 0.029, 0.223, 0.329, 0.151, shirt, -0.12);
    f.link(0.043, 1.37, 0.04, 0.09, 1.52, 0.059, 0.075, skin);
    f.oval(0.06, 1.417, 0.064, 0.169, 0.051, 0.152, 0xf5e6c1);
    f.oval(0.098, 1.594, 0.083, 0.111, 0.147, 0.121, skin, -0.12);
    f.oval(0.088, 1.64, 0.045, 0.132, 0.125, 0.13, boot);
    f.oval(0.156, 1.575, 0.182, 0.031, 0.028, 0.04, skin);
    for (const x of [0.102, 0.184])
      f.oval(x, 1.605, x > 0.13 ? 0.153 : 0.199, 0.013, 0.01, 0.014, boot);
    f.oval(0.087, 1.688, 0.069, 0.286, 0.03, 0.277, 0xf2d28b, -0.072);
    f.oval(0.087, 1.752, 0.068, 0.145, 0.106, 0.145, 0xdaac59);
    f.oval(0.087, 1.726, 0.068, 0.157, 0.033, 0.155, 0x753f24);
    f.link(-0.124, 1.386, 0.04, -0.271, 1.135, 0.193, 0.076, shirt);
    f.link(-0.271, 1.139, 0.195, -0.153, 0.937, 0.31, 0.061, 0xf1e4bd);
    f.oval(-0.156, 0.936, 0.314, 0.052, 0.064, 0.046, skin);
    f.oval(0, 0.924, 0.017, 0.223, 0.057, 0.169, boot);
    f.oval(0.011, 0.802, 0.246, 0.183, 0.177, 0.145, 0xe99016);
    f.oval(0.011, 0.917, 0.246, 0.212, 0.047, 0.165, 0xffc930);
    f.oval(0.011, 0.94, 0.246, 0.172, 0.024, 0.137, 0x682c16);
    for (let i = 0; i < 11; i++)
      f.oval(
        -0.095 + (i % 4) * 0.065,
        0.949,
        0.202 + Math.floor(i / 4) * 0.052,
        0.033,
        0.03,
        0.033,
        i % 2 ? 0xe6311c : 0x94221e,
      );
    f.link(0.78, -0.08, 0.2, 0.51, 1.68, 0.33, 0.038, 0x72502f);
    for (let j = 0; j < 8; j++) {
      const y = 1.04 + j * 0.078;
      const x = 0.53 + 0.17 * (1.55 - y);
      f.oval(x + 0.069, y, 0.305, 0.133, 0.048, 0.076, 0x44752c, 0.32);
      f.oval(x - 0.041, y, 0.275, 0.113, 0.049, 0.072, j % 2 ? 0x2f652d : 0x5f932c, -0.42);
      f.oval(x - 0.032, y - 0.034, 0.373, 0.037, 0.043, 0.034, j % 2 ? 0xa51d24 : 0xe23511);
      f.oval(x + 0.028, y - 0.031, 0.381, 0.031, 0.034, 0.026, 0xd43918);
    }
    f.submit();
  }
  private reach(time: number) {
    const f = this.arm;
    f.reset();
    // Brief dwells at the fruit and at the belt. Solve both arm lengths in the
    // plane through the shoulder, wrist and outside of the elbow.
    const t = Math.min(1, Math.max(0, 0.5 + 0.67 * Math.sin(time * 3.04 + 0.29)));
    const x = 0.065 + 0.389 * t,
      y = 0.996 + 0.447 * t + 0.048 * Math.sin(Math.PI * t),
      z = 0.265 + 0.122 * t;
    const dx = x - 0.193,
      dy = y - 1.36,
      dz = z - 0.08;
    const span = Math.hypot(dx, dy, dz),
      across = Math.hypot(dx, dz);
    const bend = Math.sqrt(Math.max(0, 0.321 ** 2 - 0.25 * span ** 2));
    const side = (bend * dy) / (across * span);
    const ex = 0.193 + dx * (0.5 + side),
      ey = 1.36 + dy * 0.5 - (bend * across) / span,
      ez = 0.08 + dz * (0.5 + side);
    f.link(0.193, 1.36, 0.08, ex, ey, ez, 0.077, 0xb22835);
    f.link(ex, ey, ez, x, y, z, 0.055, 0xf1e4bd);
    f.oval(x, y, z, 0.065, 0.055, 0.052, 0xac6941);
    f.oval(x + 0.036, y - 0.025, z + 0.012, 0.024, 0.029, 0.023, 0xe52c17);
    f.submit();
    return y;
  }

  private helmetcrest() {
    const f = this.crest;
    f.oval(0, 0, 0, 0.118, 0.064, 0.054, 0x346f53, 0.55);
    f.oval(0.032, -0.019, 0.026, 0.093, 0.048, 0.047, 0xd8ab6d, 0.69);
    f.oval(0.074, 0.074, 0.01, 0.06, 0.061, 0.059, 0x2d382c);
    f.oval(0.071, 0.119, 0.009, 0.051, 0.033, 0.046, 0xb58e4b, 0.5);
    f.oval(0.077, 0.079, 0.066, 0.012, 0.012, 0.009, 0x101517);
    f.oval(0.067, 0.1, 0.063, 0.027, 0.007, 0.011, 0xe0c69a, 0.22);
    f.link(0.114, 0.073, 0.013, 0.204, 0.058, 0.018, 0.008, 0x212320);
    for (let i = -2; i <= 2; i++)
      f.link(-0.05, -0.031, 0, -0.185, -0.109 + i * 0.012, i * 0.016, 0.015, 0x2a4539);
    f.submit();
  }

  update(
    metres: number,
    time: number,
    drawn: { pickingHeight: number | null; wingAngle: number | null },
  ) {
    this.picker.visible = Math.abs(metres - 85) < 84;
    this.bird.visible = Math.abs(metres - 21496) < 57;
    if (this.picker.visible) drawn.pickingHeight = this.reach(time);
    if (this.bird.visible) {
      const a = 0.57 + Math.sin(time * 38) * 0.86;
      const f = this.wings;
      f.reset();
      for (const sign of [-1, 1]) {
        const w = Math.cos(a) * sign;
        const h = Math.sin(a);
        f.link(0.018, 0.032, 0, -0.05, 0.032 + h * 0.115, w * 0.115, 0.032, 0x50827a);
        f.link(
          -0.05,
          0.032 + h * 0.115,
          w * 0.115,
          -0.128,
          0.042 + h * 0.221,
          w * 0.213,
          0.027,
          0x344049,
        );
        f.link(
          -0.039,
          0.025 + h * 0.092,
          w * 0.094,
          -0.118,
          0.026 + h * 0.19,
          w * 0.189,
          0.021,
          0x767466,
        );
      }
      f.submit();
      drawn.wingAngle = a;
      const rise = 0.025 * Math.sin(time * 3.66);
      this.crest.mesh.position.y = this.wings.mesh.position.y = rise;
    }
  }
  dispose() {
    this.group.clear();
    for (const shape of [this.crest, this.fixed, this.arm, this.wings]) shape.mesh.dispose();
    this.material.dispose();
    this.form.dispose();
  }
}
