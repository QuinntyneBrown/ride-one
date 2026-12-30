import {
  Color,
  DynamicDrawUsage,
  InstancedMesh,
  MeshLambertMaterial,
  Object3D,
  SphereGeometry,
  Vector3,
} from 'three/webgpu';
import type { Course } from './course';

const red = 0xeb3920,
  rubber = 0x2c2326,
  blade = 0xffdc22,
  strap = 0x562e2d;
const up = new Vector3(0, 1, 0);

/** One draw for both paddlers, their blades, the inflatable tubes and the wake. */
export class ColoradoKayak extends InstancedMesh<SphereGeometry, MeshLambertMaterial> {
  private readonly part = new Object3D();
  private readonly delta = new Vector3();
  private readonly tint = new Color();
  private readonly p = { x: 0, y: 0, z: 0, heading: 0, pitch: 0 };
  private readonly hullCount: number;
  private readonly shaft = new Vector3();
  private readonly grip = new Vector3();
  private readonly shoulder = new Vector3();
  private readonly elbow = new Vector3();
  private readonly ends = new Vector3();
  private readonly start = new Vector3();
  station: number | null = null;
  paddleAngle: number | null = null;

  constructor() {
    super(new SphereGeometry(1, 10, 7), new MeshLambertMaterial(), 64);
    this.instanceMatrix.setUsage(DynamicDrawUsage);
    this.count = 0;
    this.ball(0, 0.067, 0, 0.55, 0.142, 2.11, rubber);
    for (const side of [-1, 1]) {
      this.ball(0.435 * side, 0.18, 0, 0.196, 0.204, 2.13, red);
      this.ball(0.445 * side, 0.24, 0, 0.195, 0.084, 1.36, 0xf45122);
      this.ball(0, 0.22, side * 1.76, 0.448, 0.214, 0.574, red);
      this.ball(0, 0.293, side * 2.12, 0.266, 0.162, 0.246, rubber);
      this.ball(0, 0.26, side * 0.67, 0.342, 0.123, 0.289, rubber);
      this.ball(side * 0.58, 0.015, 0.56, 0.095, 0.012, 1.49, 0xe5d9bd);
      this.segment(
        this.start.set(side * 0.28, 0.013, 2.05),
        this.ends.set(side * 1.13, 0.013, 4.42),
        0.056,
        0xe2d8cd,
      );
    }
    this.hullCount = this.count;
    this.pair(0);
    // The wake and the full stroke fit this sphere even at maximum extension.
    this.computeBoundingSphere();
    this.boundingSphere!.radius += 0.35;
  }
  private submit(colour: number) {
    this.part.updateMatrix();
    if (!this.initialized) this.setColorAt(this.count, this.tint.setHex(colour));
    this.setMatrixAt(this.count++, this.part.matrix);
  }
  private initialized = false;

  private ball(
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    rz: number,
    colour: number,
  ) {
    this.part.position.set(x, y, z);
    this.part.quaternion.identity();
    this.part.scale.set(rx, ry, rz);
    this.submit(colour);
  }
  private segment(a: Vector3, b: Vector3, r: number, colour: number) {
    this.part.position.lerpVectors(a, b, 0.5);
    const length = this.delta.subVectors(b, a).length();
    this.part.quaternion.setFromUnitVectors(up, this.delta.normalize());
    this.part.scale.set(r, length * 0.5 + r * 0.26, r);
    this.submit(colour);
  }
  private pair(time: number) {
    this.count = this.hullCount;
    for (let i = 0; i < 2; i++) {
      const z = i ? 0.68 : -0.68;
      const phase = time * 3.17 + i * 0.28;
      const tilt = 0.74 * Math.sin(phase);
      const reach = 0.41 * Math.cos(phase);
      const lean = 0.05 * Math.sin(phase);
      const skin = i ? 0x995b3f : 0xc8845e;
      const shirt = i ? 0x199baf : 0x2763aa;
      if (!i) this.paddleAngle = tilt;
      this.ball(lean, 0.608, z, 0.226, 0.318, 0.18, shirt);
      this.ball(lean, 0.67, z, 0.241, 0.246, 0.2, 0xff7923);
      this.ball(lean, 0.605, z, 0.244, 0.042, 0.207, strap);
      this.ball(lean, 0.998, z - 0.043, 0.136, 0.161, 0.137, skin);
      this.ball(lean, 1.092, z - 0.06, 0.158, 0.089, 0.178, i ? 0xfff3ce : 0x69c6dc);
      this.ball(lean, 1.069, z - 0.192, 0.129, 0.022, 0.121, rubber);
      this.shaft.set(
        Math.cos(tilt) * Math.cos(reach),
        Math.sin(tilt),
        Math.sin(reach) * Math.cos(tilt),
      );
      const pivot = this.grip.set(lean, 0.745, z - 0.372);
      this.segment(
        this.start.copy(pivot).addScaledVector(this.shaft, -1.18),
        this.ends.copy(pivot).addScaledVector(this.shaft, 1.18),
        0.029,
        0x145caa,
      );
      for (let side = -1; side <= 1; side += 2) {
        this.segment(
          this.start.copy(pivot).addScaledVector(this.shaft, 0.85 * side),
          this.ends.copy(pivot).addScaledVector(this.shaft, 1.27 * side),
          0.098,
          blade,
        );
        const hand = this.ends.copy(pivot).addScaledVector(this.shaft, 0.352 * side);
        this.shoulder.set(lean + side * 0.21, 0.797, z);
        this.elbow.lerpVectors(hand, this.shoulder, 0.53);
        this.elbow.x += side * 0.139;
        this.elbow.y -= 0.085;
        this.segment(this.shoulder, this.elbow, 0.075, shirt);
        this.segment(this.elbow, hand, 0.055, skin);
        this.ball(hand.x, hand.y, hand.z, 0.061, 0.058, 0.052, skin);
      }
    }
    this.initialized = true;
    this.instanceMatrix.needsUpdate = true;
  }
  update(course: Course, metres: number, time: number) {
    const d = 90 + time * 1.04;
    this.visible = d < 1660 && Math.abs(d - metres) < 224;
    this.station = this.paddleAngle = null;
    if (!this.visible) return;
    // The river moves away from the road at Goose Island. Swing the bow
    // with the current as the banks drift left and back to parallel.
    const u = Math.max(0, Math.min(1, (d - 635) / 210));
    const lane = 26.1 + Math.sin(time * 0.087) * 1.35 + 16 * u * u * (3 - 2 * u);
    const heading = Math.atan(
      ((0.087 * 1.35) / 1.04) * Math.cos(time * 0.087) + (96 * u * (1 - u)) / 210,
    );
    const at = course.place(d, -lane, this.p);
    this.station = d;
    this.position.set(at.x, at.y - 2.42 + 0.015 * Math.cos(time * 3.6), at.z);
    this.rotation.set(at.pitch, at.heading + heading, 0.04 * Math.sin(time * 3.17), 'YXZ');
    this.pair(time);
  }
  release() {
    this.geometry.dispose();
    this.material.dispose();
    this.dispose();
  }
}
