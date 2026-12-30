import {
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Quaternion,
  SphereGeometry,
  Vector3,
} from 'three/webgpu';
import type { Course, CoursePlace } from './course';
import { OceanParts } from './ocean-drive-model';

function glassDoor() {
  const parts = new OceanParts();
  const brass = 0xf7c082;
  parts.box(0.56, 1.39, 0, 1.08, 2.76, 0.057, 0x486b83);
  for (const x of [0.05, 1.06]) parts.box(x, 1.4, 0.018, 0.093, 2.8, 0.103, brass);
  for (const y of [0.114, 2.64]) parts.box(0.55, y, 0.014, 1.1, 0.19, 0.109, brass);
  parts.box(0.56, 1.01, 0.013, 1.08, 0.074, 0.14, brass);
  parts.bar(0.85, 0.71, 0.14, 0.85, 1.54, 0.14, 0.043, 0xffeac6);
  for (const y of [0.74, 1.51]) parts.bar(0.85, y, 0.04, 0.85, y, 0.14, 0.032, 0xffeac6);
  for (const x of [0.24, 0.32]) parts.box(x, 1.44, 0.041, 0.029, 2.19, 0.013, 0x94c9df);
  return parts.finish();
}

function umbrella() {
  const parts = new OceanParts();
  const count = 10;
  const dt = (Math.PI * 2) / count;
  parts.bar(0, 1.06, 0.16, 0, 2.23, 0.16, 0.018, 0xe7ded1);
  for (let i = 0; i < count; i++) {
    const slope = new CylinderGeometry(0.05, 0.82, 0.31, 1, 1, true, i * dt, dt);
    parts.add(slope, 0, 2.022, 0.16, i % 2 ? 0xffaf3d : 0xf85e4a);
    parts.bar(
      0,
      2.167,
      0.16,
      0.82 * Math.sin(i * dt),
      1.868,
      0.16 + 0.82 * Math.cos(i * dt),
      0.011,
      0xffe6b2,
    );
  }
  return parts.finish();
}

/** Joint centres and limb segments for two pedestrians share two draw calls. */
export class OceanDriveNightlife {
  readonly root = new Group();
  private readonly lobby = new Group();
  private readonly door = glassDoor();
  private readonly gold = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
  private readonly leaves = [new Mesh(this.door, this.gold), new Mesh(this.door, this.gold)];
  private readonly pair = new Group();
  private readonly canopy = new Mesh(umbrella(), this.gold);
  private readonly skin = new MeshLambertMaterial({ emissive: 0x311c27 });
  private readonly rods = new InstancedMesh(new CylinderGeometry(1, 1, 1, 8), this.skin, 48);
  private readonly round = new InstancedMesh(new SphereGeometry(1, 9, 6), this.skin, 52);
  private readonly centre = new Vector3();
  private readonly scale = new Vector3();
  private readonly up = new Vector3(0, 1, 0);
  private readonly axis = new Vector3();
  private readonly rotation = new Quaternion();
  private readonly matrix = new Matrix4();
  private readonly tint = new Color();
  private readonly at: CoursePlace = { x: 0, y: 0, z: 0, heading: 0, pitch: 0 };
  constructor(private readonly course: Course) {
    this.root.add(this.lobby, this.pair);
    // Same origin and setback as colony() in the scenery bake. Both
    // hinges pivot into the light instead of intersecting the entrance.
    const p = course.place(100, 14.2, this.at);
    this.lobby.position.set(p.x, p.y + 0.18, p.z);
    this.lobby.rotation.y = p.heading - Math.PI / 2 + 0.17;
    this.lobby.add(...this.leaves);
    this.leaves[0].position.set(-1.12, 0, 0.06);
    this.leaves[1].position.set(1.12, 0, 0.06);
    this.leaves[1].scale.x = -1;
    this.pair.add(this.canopy, this.rods, this.round);
    // Distance-cull the pair as a whole. The first pose's bounding
    // sphere doesn't account for their arms and legs in motion.
    this.rods.frustumCulled = this.round.frustumCulled = false;
    // Allocate instance colours before the first material compilation.
    this.walkers(1440, 0);
  }
  private add(batch: InstancedMesh, colour: number) {
    batch.setMatrixAt(batch.count, this.matrix.compose(this.centre, this.rotation, this.scale));
    batch.setColorAt(batch.count, this.tint.setHex(colour));
    batch.count++;
  }
  private oval(
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    rz: number,
    colour: number,
  ) {
    this.centre.set(x, y, z);
    this.scale.set(rx, ry, rz);
    this.rotation.identity();
    this.add(this.round, colour);
  }
  private bar(
    x: number,
    y: number,
    z: number,
    u: number,
    v: number,
    w: number,
    r: number,
    colour: number,
  ) {
    this.axis.set(u - x, v - y, w - z);
    this.centre.set((x + u) / 2, (y + v) / 2, (z + w) / 2);
    this.scale.set(r, this.axis.length(), r);
    this.rotation.setFromUnitVectors(this.up, this.axis.normalize());
    this.add(this.rods, colour);
  }
  private walk(x: number, cycle: number, complexion: number, shirt: number, hair: number) {
    const hip = 0.866 + 0.019 * Math.cos(4 * Math.PI * cycle);
    const jeans = x < 0 ? 0x3b4166 : 0x4f2c55;
    this.oval(x, hip, 0, 0.19, 0.136, 0.13, jeans);
    this.oval(x, hip + 0.281, 0, 0.207, 0.375, 0.14, shirt);
    this.oval(x, hip + 0.423, 0, 0.242, 0.134, 0.15, shirt);
    this.bar(x, hip + 0.467, 0, x, hip + 0.67, 0.013, 0.071, complexion);
    this.oval(x, hip + 0.721, 0.024, 0.12, 0.159, 0.12, complexion);
    this.oval(x, hip + 0.798, -0.007, 0.132, 0.112, 0.14, hair);
    this.oval(x, hip + 0.724, 0.142, 0.028, 0.036, 0.033, complexion);
    if (x > 0) this.oval(x, hip + 0.645, -0.109, 0.12, 0.191, 0.091, hair);
    let front = 0;
    for (let side = -1; side <= 1; side += 2) {
      // In stance the sole recedes at walking speed. Lift it on the
      // return and solve the knee from two equal bone lengths.
      const step = cycle + (side > 0 ? 0.5 : 0);
      const t = step - Math.floor(step);
      const swing = Math.max(0, 2 * t - 1);
      const foot = t < 0.5 ? 0.32 - 1.28 * t : -0.32 + 0.64 * swing * swing * (3 - 2 * swing);
      const ankle = 0.09 + 0.13 * Math.sin(Math.PI * swing);
      const dy = hip - ankle;
      const bend = Math.sqrt(Math.max(0, (0.43 * 0.43) / (dy * dy + foot * foot) - 0.25));
      const kneeY = 0.5 * (ankle + hip) + foot * bend;
      const kneeZ = 0.5 * foot + dy * bend;
      const leg = x + side * 0.093;
      this.bar(leg, hip, 0, leg, kneeY, kneeZ, 0.085, jeans);
      this.oval(leg, kneeY, kneeZ, 0.079, 0.084, 0.084, jeans);
      this.bar(leg, kneeY, kneeZ, leg, ankle, foot, 0.067, jeans);
      this.oval(leg, ankle - 0.03, foot + 0.057, 0.075, 0.06, 0.148, 0xe3d9c8);
      if (side === 1) front = foot;
      const shoulder = x + side * 0.201;
      const grip = x < 0 && side === 1;
      const elbow = grip ? -0.094 : shoulder + side * 0.046;
      const hand = grip ? 0 : elbow - side * 0.029;
      const reach = grip ? 0.16 : 0.067 - foot * 0.72;
      const height = grip ? 1.174 : hip - 0.163 + 0.099 * foot * foot;
      this.oval(shoulder, hip + 0.41, 0, 0.093, 0.108, 0.098, shirt);
      this.bar(shoulder, hip + 0.407, 0, elbow, hip + 0.119, reach * 0.41, 0.063, shirt);
      this.bar(elbow, hip + 0.119, reach * 0.41, hand, height, reach, 0.047, complexion);
      this.oval(hand, height, reach, 0.053, 0.064, 0.046, complexion);
    }
    return front;
  }
  doors(metres: number, time: number) {
    this.lobby.visible = Math.abs(metres - 100) < 105;
    if (!this.lobby.visible) return null;
    const angle = 0.655 * (1 - Math.cos(time * 0.697));
    this.leaves[0].rotation.y = -angle;
    this.leaves[1].rotation.y = angle;
    return angle;
  }
  walkers(metres: number, time: number) {
    this.pair.visible = Math.abs(metres - 1460) < 105;
    if (!this.pair.visible) return null;
    const wave = (time - 30) * 0.062 + Math.PI + 0.28;
    const station = 1458 + 15 * Math.sin(wave);
    const p = this.course.place(station, 7.07, this.at);
    this.pair.position.set(p.x, p.y + 0.184, p.z);
    this.pair.rotation.y = p.heading + Math.PI * 0.5 * (1 + Math.tanh(Math.cos(wave) * 13));
    // Count distance monotonically even when the pair turns around.
    const leg = Math.floor((wave + Math.PI * 0.5) / Math.PI);
    const cycle = (30 * leg + 15 + (leg % 2 ? 1458 - station : station - 1458)) / 1.28;
    this.rods.count = this.round.count = 0;
    const stride = this.walk(-0.327, cycle, 0xb77046, 0xe3e6e5, 0x241a32);
    this.walk(0.327, cycle + 0.23, 0xe0a47c, 0xed3467, 0x4d3131);
    this.canopy.position.y = 0.019 * Math.cos(4 * Math.PI * cycle);
    for (const mesh of [this.rods, this.round]) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
    return stride;
  }
  dispose() {
    this.root.clear();
    this.rods.dispose();
    this.round.dispose();
    this.rods.geometry.dispose();
    this.round.geometry.dispose();
    this.skin.dispose();
    this.canopy.geometry.dispose();
    this.door.dispose();
    this.gold.dispose();
  }
}
