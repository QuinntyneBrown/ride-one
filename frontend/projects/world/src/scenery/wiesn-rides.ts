/** Festwiese rides. One moving hub plus a batch of independently
 * translated, upright cabins. The adjacent double-decker turns as a unit. */
import { Group, Object3D, type InstancedMesh, type Mesh } from 'three/webgpu';
import {
  Paint,
  type Point,
  type Workshop,
  black,
  blue,
  cos,
  cream,
  gold,
  green,
  light,
  PI,
  red,
  sin,
  turn,
} from './wiesn-workshop';

const radius = 22.8;
const hub = 26.32;
const navy = 0x19417f;

function legs() {
  const p = new Paint();
  for (const side of [-1, 1]) {
    const z = side * 2.29;
    for (const s of [-1, 1]) {
      p.rod(navy, [s * 7, 0, 1.34 * z], [0, hub, z], 0.67, 0.573, 7, 0x0b2145);
      p.rod(cream, [s * 7, 0, 1.638 * z], [0, hub, 1.249 * z], 0.087);
      for (let j = 1; j < 19; j++)
        p.bead(
          s * 7 * (1 - j / 19),
          (j * hub) / 19,
          z * (1.631 - (0.391 * j) / 19),
          0.143,
          0.133,
          0.128,
          j % 3 ? light : blue,
        );
    }
    p.rod(navy, [-6, 7, 1.22 * z], [6, 7, 1.22 * z], 0.351);
  }
  p.block(navy, 0, 1, 0, 35, 2.08, 9.85);
  for (let i = -2; i <= 2; i++) {
    p.block(red, i * 6.7, 2, 5.42, 6.57, 4.11, 1.95);
    p.block(light, i * 6.7, 2.408, 6.398, 5.37, 2.187, 0.11);
    p.block(navy, i * 6.7, 3.897, 6.398, 6.189, 0.386, 0.34);
  }
  return p;
}

function rotor() {
  const p = new Paint();
  for (const z of [-1.69, 1.69]) {
    p.hoop(cream, 0, 0, z, radius, 0.125, 80);
    p.hoop(blue, 0, 0, z, radius - 2, 0.169, 80);
    p.hoop(gold, 0, 0, z, 12.37, 0.114, 64);
    for (let i = 0; i < 40; i++) {
      const a = (i * turn) / 40;
      const point = (r: number, b: number): Point => [r * cos(b), r * sin(b), z];
      p.rod(cream, [0, 0, z], point(radius, a), 0.069);
      p.rod(i % 2 ? blue : gold, point(radius, a), point(radius - 2, a + PI / 40), 0.111);
      p.rod(
        i % 2 ? blue : gold,
        point(radius - 2, a + PI / 40),
        point(radius, a + turn / 40),
        0.111,
      );
      if (i % 2 === 0) {
        p.face(
          i % 4 ? light : gold,
          point(2.36, a - 0.121),
          point(10.88, a),
          point(2.36, a + 0.121),
        );
      }
      for (let j = 0; j < 4; j++) {
        const [x, y] = point(radius, a + (j * turn) / 160);
        p.block(j % 2 ? light : gold, x, y, z, 0.239, 0.237, 0.451);
      }
    }
    p.hoop(red, 0, 0, z, 2.83, 0.26, 32);
  }
  p.rod(gold, [0, 0, -2.29], [0, 0, 2.29], 2.68, 2.68, 24);
  p.bead(0, 0, 0, 2.77, 2.73, 3.59, light, gold);
  return p;
}

function cabin(tint: number) {
  const p = new Paint();
  p.block(tint, 0, -1.97, 0, 2.35, 1, 2.71);
  p.block(gold, 0, -2.37, 0, 2.47, 0.13, 2.83);
  p.block(0x233955, 0, -1.049, 0, 2.29, 0.81, 2.49);
  p.block(tint, 0, -0.528, 0, 2.48, 0.32, 2.8);
  p.block(light, 0, -0.43, 0, 2.53, 0.097, 2.85);
  p.block(cream, 0, -0.285, 0, 1.99, 0.26, 2.66);
  p.block(black, 0, -0.097, 0, 0.29, 0.26, 3.48);
  for (const s of [-1, 1]) {
    p.block(cream, s * 1.09, -1, 0, 0.089, 0.894, 2.68);
    p.block(gold, 0, -1, 1.28 * s, 0.087, 0.886, 0.127);
    p.block(cream, 0, -1.877, 1.37 * s, 0.82, 0.392, 0.11);
    p.block(light, 0, -1.411, 1.38 * s, 2.39, 0.137, 0.117);
  }
  return p;
}

export class BigWheel {
  readonly root = new Group();
  private readonly wheel: Mesh;
  private readonly cabins: InstancedMesh[] = [];
  private readonly pivot = new Object3D();
  constructor(shop: Workshop) {
    shop.add(this.root, legs());
    this.wheel = shop.add(this.root, rotor(), 0, hub, 0);
    const lamps: [number, number, number, number, number][] = [];
    for (let i = 0; i < 40; i++) {
      const a = (i * turn) / 40;
      lamps.push([radius * cos(a), radius * sin(a), 1.915, 2.571, 2.571]);
      if (i % 2 === 0) lamps.push([10.77 * cos(a), 10.77 * sin(a), 1.803, 3.182, 3.182]);
    }
    lamps.push([0, 0, 3.598, 14.11, 14.11]);
    shop.spots(this.wheel, lamps);
    for (const tint of [red, blue, gold, green]) {
      const row = shop.copies(this.root, cabin(tint), 10);
      // All passengers sweep the whole wheel, so the initial per-instance
      // bounds are not a reliable clipping volume.
      row.frustumCulled = false;
      this.cabins.push(row);
    }
  }
  update(t: number) {
    const angle = (this.wheel.rotation.z = 0.048 * t);
    for (let i = 0; i < 40; i++) {
      const a = angle + (turn * i) / 40;
      this.pivot.position.set(radius * cos(a), hub + radius * sin(a), 0);
      this.pivot.updateMatrix();
      this.cabins[i % 4]!.setMatrixAt(Math.floor(i / 4), this.pivot.matrix);
    }
    for (const batch of this.cabins) batch.instanceMatrix.needsUpdate = true;
    return angle;
  }
}

export function carousel(shop: Workshop) {
  const root = new Group();
  const p = new Paint();
  const count = 16;
  for (const y of [0.43, 5.26, 10.09]) {
    p.rod(red, [0, y - 0.38, 0], [0, y, 0], 6.23, 6.29, 32, 0xb6192f);
    p.disc(gold, 0, y, 0, 6.29, 32);
    p.rod(cream, [0, y - 0.45, 0], [0, y - 0.346, 0], 6.36, 6.36, 32);
    for (let i = 0; i < 64; i++) {
      const a = (turn * i) / 64;
      p.bead(6.32 * cos(a), y - 0.19, 6.32 * sin(a), 0.094, 0.107, 0.112, light);
    }
  }
  for (let i = 0; i < count; i++) {
    const a = (turn * i) / count;
    const at = (j: number, r: number, y: number): Point => [
      r * cos((turn * j) / count),
      y,
      r * sin((turn * j) / count),
    ];
    p.rod(gold, at(i, 5.8, 0.42), at(i, 5.8, 10.17), 0.116);
    for (const y of [1.44, 6.19]) p.rod(gold, at(i, 5.8, y), at(i + 1, 5.8, y), 0.067);
    p.face(i % 2 ? red : 0xa52c29, at(i, 6.29, 10.09), at(i + 1, 6.29, 10.09), [0, 13.61, 0]);
    p.rod(gold, at(i, 6.29, 10.1), [0, 13.61, 0], 0.047);
    for (const h of [4.86, 9.69]) {
      p.face(gold, at(i, 6.29, h), at(i + 1, 6.29, h), at(i + 0.5, 6.29, h - 0.61));
      p.bead(6.21 * cos(a), h - 0.34, 6.21 * sin(a), 0.239, 0.231, 0.241, light);
    }
  }
  p.rod(0xb4531b, [0, 0, 0], [0, 10.08, 0], 2.69, 2.69, 24, 0x672c1a);
  p.bead(0, 13.72, 0, 0.392, 0.431, 0.409, light);
  shop.add(root, p);
  const horse = new Paint();
  horse.bead(0, 0, 0, 0.802, 0.39, 0.32, cream, 0xc7823f);
  horse.rod(cream, [0.46, 0.01, 0], [0.646, 0.741, 0], 0.337, 0.171);
  horse.bead(0.81, 0.713, 0, 0.332, 0.181, 0.173, cream);
  horse.rod(black, [-0.572, 0.17, 0], [-1.078, -0.432, 0], 0.154, 0.058);
  horse.rod(gold, [0, -1.7, 0], [0, 3.28, 0], 0.061);
  horse.block(red, 0, 0.313, 0, 0.48, 0.23, 0.57);
  for (const s of [-1, 1]) {
    horse.bead(0.807, 0.743, s * 0.164, 0.037, 0.037, 0.023, black);
    horse.rod(cream, [0.49, -0.056, s * 0.173], [0.972, -0.453, s * 0.217], 0.119, 0.081);
    horse.rod(cream, [0.972, -0.45, s * 0.217], [0.9, -0.747, s * 0.217], 0.081, 0.056);
    horse.rod(cream, [-0.48, -0.12, s * 0.171], [-0.72, -0.919, s * 0.217], 0.135, 0.069);
    horse.rod(gold, [0.48, 0.039, s * 0.28], [0.707, 0.561, s * 0.167], 0.067);
  }
  const horses = shop.copies(root, horse, 2 * count);
  const lamps: [number, number, number, number, number][] = [];
  for (const y of [0.4, 5.28, 10.11]) {
    for (let i = 0; i < 32; i++) {
      const a = (i * turn) / 32;
      lamps.push([6.424 * cos(a), y - 0.197, 6.424 * sin(a), 1.687, 1.682]);
    }
  }
  shop.spots(root, lamps);
  const pivot = new Object3D();
  for (let i = 0; i < 2 * count; i++) {
    const a = ((i + 0.5) * turn) / count;
    pivot.position.set(4.57 * cos(a), i < count ? 2.06 : 6.87, 4.57 * sin(a));
    pivot.rotation.y = PI / 2 - a;
    pivot.updateMatrix();
    horses.setMatrixAt(i, pivot.matrix);
  }
  horses.instanceMatrix.needsUpdate = true;
  return root;
}
