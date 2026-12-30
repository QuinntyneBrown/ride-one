import {
  BoxGeometry,
  Color,
  Group,
  InstancedMesh,
  MeshLambertMaterial,
  Object3D,
  Vector3,
} from 'three/webgpu';
import type { Course } from './course';

const metal = 0xb6c6c9,
  glass = 0x416373,
  rubber = 0x18202a,
  red = 0xe32d26,
  white = 0xfff9e3,
  yellow = 0xf1b420;
const start = -66,
  span = 168,
  slope = 0.31;
const across = (u: number) => start + span * u;
const wireHeight = (u: number) => 2.6 + 23 * u - 7.8 * 4 * u * (1 - u);
const wireZ = (u: number) => -38 - span * slope * u;

// One batch per moving body. Parts never move with respect to one another.
class RiverModel extends InstancedMesh<BoxGeometry, MeshLambertMaterial> {
  private readonly part = new Object3D();
  private readonly tint = new Color();
  constructor(limit: number) {
    super(new BoxGeometry(), new MeshLambertMaterial(), limit);
    this.count = 0;
  }
  private addPart(color: number) {
    if (this.count === this.instanceMatrix.count)
      throw new RangeError('Too many parts in the Huy river scene');
    this.part.updateMatrix();
    this.setMatrixAt(this.count, this.part.matrix);
    this.setColorAt(this.count++, this.tint.setHex(color));
  }
  box(c: number, x: number, y: number, z: number, w: number, h: number, d: number, turn = 0) {
    this.part.position.set(x, y, z);
    this.part.scale.set(w, h, d);
    this.part.rotation.set(0, turn, 0);
    this.addPart(c);
  }
  rail(c: number, x: number, y: number, z: number, a: number, b: number, d: number, r: number) {
    const length = new Vector3(a - x, b - y, d - z);
    this.part.position.set((a + x) * 0.5, (b + y) * 0.5, (d + z) * 0.5);
    this.part.scale.set(r, length.length() + 0.01, r);
    this.part.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), length.normalize());
    this.addPart(c);
  }
  release() {
    this.geometry.dispose();
    this.material.dispose();
    this.dispose();
  }
}

function haulingRopes() {
  const lift = new RiverModel(112);
  for (const side of [-1, 1]) {
    const z = 3.4 * side;
    for (let i = 0; i < 36; i++) {
      const a = i / 36,
        b = (i + 1) / 36;
      lift.rail(
        rubber,
        across(a),
        wireHeight(a),
        wireZ(a) + z,
        across(b),
        wireHeight(b),
        wireZ(b) + z,
        0.084,
      );
    }
  }
  for (const u of [0, 1]) {
    const x = across(u),
      y = wireHeight(u),
      z = wireZ(u);
    lift.box(metal, x, y - 21.15, z, 1.36, 42, 1.36);
    lift.box(rubber, x, y - 0.21, z, 0.86, 0.41, 9.76);
    lift.box(metal, x, y + 0.14, z, 0.95, 0.31, 8.52);
    for (const s of [-1, 1]) {
      lift.rail(metal, x, y - 4, z, x, y - 0.42, z + s * 3.92, 0.38);
      for (let n = -2; n <= 2; n++) {
        lift.box(rubber, x + n * 0.45, y - 0.24, z + s * 3.4, 0.33, 0.32, 0.65);
      }
    }
  }
  return lift;
}

function gondola() {
  const cab = new RiverModel(72);
  cab.box(rubber, 0, -3.43, 0, 4.52, 2.74, 3.31);
  cab.box(red, 0, -4.49, 0, 4.62, 0.86, 3.43);
  cab.box(rubber, 0, -5.01, 0, 4.1, 0.21, 3);
  cab.box(metal, 0, -1.99, 0, 4.61, 0.18, 3.43);
  cab.box(white, 0, -1.84, 0, 4.19, 0.19, 3.22);
  cab.box(rubber, 0, -1.66, 0, 2.91, 0.2, 2.1);
  for (const s of [-1, 1]) {
    cab.box(white, 0, -4.71, 1.725 * s, 4.39, 0.11, 0.038);
    cab.box(white, 2.328 * s, -4.71, 0, 0.038, 0.11, 3.25);
    cab.box(glass, 2.277 * s, -3.09, 0, 0.051, 1.59, 2.77);
    cab.box(rubber, 2.31 * s, -3.09, 0, 0.043, 1.66, 0.14);
    cab.box(white, 1.68 * s, -4.26, 1.729, 0.35, 0.26, 0.025);
    cab.rail(metal, 0.41 * s, -1.74, 0.53, -0.36 * s, -0.09, 0.09, 0.19);
    cab.box(rubber, 0.53 * s, 0, 0, 0.88, 0.32, 0.38);
    for (let j = -1; j <= 1; j++) {
      cab.box(j === -1 ? 0x304e5a : glass, j * 1.405, -3.08, s * 1.677, 1.27, 1.67, 0.053);
      cab.box(0x7b9da6, j * 1.405, -2.46, s * 1.713, 1.22, 0.19, 0.031);
    }
  }
  cab.rotation.y = Math.atan(slope);
  return cab;
}

function launch() {
  const boat = new RiverModel(104);
  boat.box(0x1c4054, 0, 0.16, 0, 17.8, 0.98, 4.78);
  boat.box(white, 0, 0.94, 0, 18.35, 0.89, 5.05);
  boat.box(red, 0, 0.55, 0, 18.38, 0.14, 5.1);
  boat.box(white, -1, 1.98, 0, 12.73, 1.81, 4.39);
  boat.box(yellow, -1, 2.96, 0, 13.54, 0.3, 4.74);
  boat.box(white, 3.5, 3.7, 0, 3, 1.29, 3.26);
  boat.box(glass, 3.5, 3.71, 0, 3.05, 0.86, 3.39);
  boat.box(yellow, 3.5, 4.35, 0, 3.54, 0.21, 3.69);
  boat.box(metal, 1.75, 4.36, 0, 0.1, 2.38, 0.1);
  boat.box(red, -5.55, 3.63, 0, 1.35, 1.22, 0.94);
  boat.box(rubber, -5.55, 4.31, 0, 1.41, 0.31, 1);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      boat.box(glass, -6.21 + i * 2.06, 2.11, side * 2.21, 1.8, 1.16, 0.083);
      boat.box(white, -6.21 + i * 2.06, 2.11, side * 2.26, 0.074, 1.19, 0.04);
    }
    boat.box(metal, 0, 2.43, side * 2.48, 18.21, 0.082, 0.082);
    for (let i = -9; i <= 9; i += 2) boat.box(metal, i, 1.91, side * 2.48, 0.083, 1.12, 0.085);
    boat.box(white, 9.59, 0.87, side * 1.07, 3.35, 1.09, 0.31, side * 0.77);
    boat.rail(metal, 9, 2.42, side * 2.48, 10.96, 2.42, 0, 0.12);
    boat.rail(0xd3e4d9, 8.4, 0.14, side * 2.7, -15.3, 0.125, side * 4.71, 0.22);
    boat.rail(0xb8dcd9, -5.2, 0.13, side * 2.7, -18.45, 0.12, side * 3.56, 0.38);
  }
  return boat;
}

export class HuyRiver extends Group {
  private readonly ropes = haulingRopes();
  private readonly outbound = gondola();
  private readonly inbound = gondola();
  private readonly boat = launch();
  constructor(course: Course) {
    super();
    const site = course.place(6530);
    this.position.set(site.x, site.y + 4.2, site.z);
    // The bake uses X along the road and positive lateral distance on the left.
    this.rotation.y = site.heading + Math.PI / 2;
    this.add(this.ropes, this.outbound, this.inbound, this.boat);
  }
  private travel(cab: RiverModel, u: number, offset: number) {
    cab.position.set(across(u), wireHeight(u), wireZ(u) + offset);
  }
  update(metres: number, time: number) {
    this.visible = Math.abs(metres - 6530) < 165;
    if (!this.visible) return;
    const u = 0.5 - 0.46 * Math.cos((time * Math.PI) / 49);
    this.travel(this.outbound, u, 3.4);
    this.travel(this.inbound, 1 - u, -3.4);
    // The launch passes under the deep middle opening, between the two piers.
    // Its reset is beyond both edges of the overlook.
    this.boat.position.set(((time * 3.8 + 39) % 352) - 165, -20 + 0.03 * Math.sin(time * 1.7), -72);
  }
  get cabinTravel() {
    return this.visible ? this.outbound.position.x : null;
  }
  get launchTravel() {
    return this.visible ? this.boat.position.x : null;
  }
  override dispose() {
    for (const item of [this.ropes, this.outbound, this.inbound, this.boat]) item.release();
    this.clear();
    super.dispose();
  }
}
