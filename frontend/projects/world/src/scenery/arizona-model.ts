import {
  BoxGeometry,
  Color,
  Group,
  InstancedMesh,
  MeshLambertMaterial,
  Object3D,
  SphereGeometry,
  Vector3,
} from 'three/webgpu';
import type { Course, CoursePlace } from './course';

// Each moving subject uses its own frame with X along the body and Y up.
// Share the two primitive meshes across the parts and update only visible subjects.
export class RoadsideModel extends Group {
  private readonly paint = new MeshLambertMaterial();
  private readonly transform = new Object3D();
  private readonly tint = new Color();
  private readonly vertical = new Vector3(0, 1, 0);
  private readonly limb = new Vector3();
  private readonly boxes: InstancedMesh;
  private readonly curves: InstancedMesh;
  private readonly site: CoursePlace = { x: 0, y: 0, z: 0, heading: 0, pitch: 0 };

  constructor(boxes: number, curves: number) {
    super();
    this.boxes = new InstancedMesh(new BoxGeometry(), this.paint, boxes);
    this.curves = new InstancedMesh(new SphereGeometry(0.5, 12, 8), this.paint, curves);
    this.add(this.boxes, this.curves);
    for (const m of [this.boxes, this.curves]) {
      m.frustumCulled = false;
      // Compile the first frame with per-instance colours, even off camera.
      m.setColorAt(0, this.tint);
      m.count = 0;
    }
  }

  private stamp(mesh: InstancedMesh, c: number) {
    this.transform.updateMatrix();
    mesh.setMatrixAt(mesh.count, this.transform.matrix);
    mesh.setColorAt(mesh.count++, this.tint.setHex(c));
  }

  private shape(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    roll = 0,
    round = false,
  ) {
    this.transform.position.set(x, y, z);
    this.transform.rotation.set(0, 0, roll);
    this.transform.scale.set(w, h, d);
    this.stamp(round ? this.curves : this.boxes, c);
  }

  private bone(
    c: number,
    width: number,
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    d: number,
  ) {
    this.limb.set(a - x, b - y, d - z);
    this.transform.position.set((x + a) / 2, (y + b) / 2, (z + d) / 2);
    this.transform.scale.set(width, this.limb.length() + width * 0.4, width);
    this.transform.quaternion.setFromUnitVectors(this.vertical, this.limb.normalize());
    this.stamp(this.boxes, c);
  }

  private flush() {
    for (const m of [this.boxes, this.curves]) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }

  // The track is tangent to Hopi Drive at the motel, independent of the road beyond the yard.
  // Wrap each vehicle beyond the two ends of the visible cut. Coupled lengths sum to 445.2 m.
  freight(course: Course, time: number) {
    const station = course.place(1160, -69, this.site);
    this.position.set(station.x, station.y + 0.23, station.z);
    this.rotation.y = station.heading + Math.PI / 2;
    const travel = (time % 30) * 14.84;
    if (!this.boxes.count) {
      const loads = [0xa24732, 0x425f73, 0xc4c3ae, 0x813928, 0x497268, 0xd3893f];
      for (let i = 0; i < 24; i++) {
        const engine = i < 3;
        const x = engine ? 22.4 * i : 65 + 18 * (i - 3);
        const start = this.boxes.count;
        this.shape(0x443b35, x, 0.73, 0, engine ? 21.8 : 17.9, 0.74, 3.1);
        for (const a of [-1, 1]) {
          this.shape(0x211f22, x + a * 6.86, 0.38, 0, 3, 0.74, 2.92);
        }
        if (engine) {
          this.shape(0xdb5e22, x, 2.24, 0, 21, 2.68, 2.75);
          this.shape(0x303236, x + 0.75, 3.85, 0, 19.4, 0.69, 2.82);
          this.shape(0xf1791f, x - 6.68, 3.52, 0, 4.3, 2.31, 3.02);
          this.shape(0x27333c, x - 6.78, 3.97, 0, 4.25, 1.02, 3.1);
          this.shape(0x332e2c, x - 6.9, 4.63, 0, 4.72, 0.3, 3.24);
          this.shape(0xffc637, x, 1.49, 0, 21.12, 0.27, 2.93);
          this.shape(0xffe4a6, x - 10.55, 2.46, 0, 0.15, 0.38, 0.65);
          for (let j = 0; j < 4; j++) this.shape(0x463531, x + 5 + j * 1.22, 3, 0, 0.83, 0.9, 2.82);
        } else {
          this.shape(0xb17c3d, x, 0.98, 0, 16.74, 1.1, 2.78);
          for (let j = 0; j < 2; j++) {
            const len = i % 4 === 0 ? 12.19 : 16.15;
            this.shape(loads[(i * 7 + j * 5) % loads.length]!, x, 2 + j * 2.76, 0, len, 2.72, 2.56);
            this.shape(0xe3d7bb, x - 3, 2.27 + j * 2.76, 0, 1.9, 0.62, 2.61);
            for (const a of [-1, 1])
              this.shape(0x614b43, x + a * (len / 2 - 0.12), 2 + j * 2.76, 0, 0.18, 2.73, 2.61);
          }
        }
        this.cars.push({ x, start, end: this.boxes.count });
      }
      this.flush();
      this.origin = new Float32Array(this.boxes.instanceMatrix.array);
    }
    const matrix = this.boxes.instanceMatrix;
    for (const { x, start, end } of this.cars) {
      const offset = 32 - travel - 445.2 * Math.floor((x + 254.6 - travel) / 445.2);
      for (let j = start * 16 + 12; j < end * 16; j += 16)
        matrix.array[j] = this.origin[j]! + offset;
    }
    matrix.needsUpdate = true;
    return matrix.array[12]!;
  }
  private readonly cars: { x: number; start: number; end: number }[] = [];
  private origin = new Float32Array(0);

  coupe(course: Course, time: number) {
    // One westbound rider, one eastbound vehicle. Keep the entire car in the passing lane.
    const d = 5151 - 16 * (((time + 15) % 30) - 15);
    const p = course.place(d, -2.45, this.site);
    this.position.set(p.x, p.y + 0.104, p.z);
    this.rotation.set(0, p.heading + Math.PI / 2, p.pitch, 'YXZ');
    this.boxes.count = this.curves.count = 0;
    const paint = 0x30b9bf,
      steel = 0xe5e1d2,
      glass = 0x284457,
      ivory = 0xfff3d9;
    this.shape(0x372e29, 0, 0.016, 0, 5.1, 0.019, 2.02, 0, true);
    this.shape(paint, 0, 0.69, 0, 4.83, 0.52, 1.83);
    this.shape(paint, -1.23, 0.87, 0, 2.47, 0.38, 1.82, 0, true);
    this.shape(glass, 0.12, 1.19, 0, 2.63, 0.61, 1.59, 0, true);
    this.shape(glass, 0.19, 1.12, 0, 1.93, 0.61, 1.46);
    this.shape(ivory, 0.23, 1.454, 0, 2.1, 0.15, 1.58, 0, true);
    this.shape(0x252829, -2.433, 0.565, 0, 0.093, 0.31, 1.66);
    for (const y of [0.43, 0.56, 0.715]) this.shape(steel, -2.49, y, 0, 0.086, 0.037, 1.69);
    for (const x of [-2.44, 2.44]) this.shape(steel, x, 0.375, 0, 0.19, 0.16, 1.89);
    const angle = (5151 - d) / 0.357;
    for (const side of [-1, 1]) {
      const z = side * 0.749;
      this.shape(paint, -1.56, 0.83, z, 1.88, 0.476, 0.39, 0, true);
      this.shape(steel, -2.43, 0.876, z, 0.19, 0.366, 0.36, 0, true);
      this.shape(0xffe989, -2.507, 0.873, z, 0.13, 0.257, 0.267, 0, true);
      this.shape(0xffca57, -2.434, 0.846, z * 0.26, 0.06, 0.036, 0.412, 0.03);
      this.shape(0x433b3c, -2.53, 0.49, z * 0.88, 0.19, 0.174, 0.154, 0, true);
      this.shape(steel, -1.83, 1.039, z * 0.57, 0.51, 0.106, 0.095, 0, true);
      this.shape(steel, 0, 0.846, side * 0.93, 4.77, 0.049, 0.042);
      this.shape(paint, 1.65, 0.991, side * 0.84, 1.56, 0.31, 0.17, 0.128);
      this.shape(ivory, 1.69, 0.925, side * 0.935, 1.39, 0.135, 0.04, 0.068);
      this.shape(0xdf352c, 2.41, 0.998, side * 0.84, 0.082, 0.21, 0.135);
      this.bone(steel, 0.058, -1.087, 0.955, z, -0.737, 1.424, z * 0.92);
      this.bone(ivory, 0.108, 0.98, 1.412, z * 0.87, 1.419, 0.93, z);
      for (const x of [-1.46, 1.46]) {
        this.shape(0x2a282a, x, 0.359, side * 0.838, 0.715, 0.715, 0.295, 0, true);
        this.shape(ivory, x, 0.359, side * 0.956, 0.556, 0.556, 0.119, 0, true);
        this.shape(0x76929e, x, 0.359, side * 1.003, 0.38, 0.38, 0.078, 0, true);
        for (let j = 0; j < 3; j++)
          this.shape(steel, x, 0.359, side * 1.047, 0.313, 0.04, 0.028, angle + (j * Math.PI) / 3);
        this.shape(0xc42d26, x, 0.359, side * 1.073, 0.082, 0.082, 0.045, 0, true);
      }
    }
    this.flush();
    this.wheel = angle;
    return d;
  }

  wheel = 0;

  burro(course: Course, time: number, young: boolean) {
    const size = young ? 0.71 : 1;
    // Two parallel circuits on the verge. Turn the head and body with the tangent.
    const t = time * 0.21 + 0.44 + (young ? -0.25 : 0);
    const d = 7273 + 5.95 * Math.sin(t),
      lane = (young ? 5.41 : 7.03) + 0.57 * Math.cos(t);
    const p = course.place(d, lane, this.site);
    const dx = 1.2495 * Math.cos(t),
      dz = -0.1197 * Math.sin(t);
    // The verge is 31 cm below the centreline, before the raised plank walk.
    this.position.set(p.x, p.y - 0.305, p.z);
    this.rotation.set(
      0,
      p.heading + Math.PI / 2 - Math.atan2(dz, dx),
      p.pitch * Math.cos(t),
      'YXZ',
    );
    this.scale.setScalar(size);
    this.boxes.count = this.curves.count = 0;
    const gait = time / (young ? 0.694 : 0.87);
    const stride = (Math.hypot(dx, dz) * (young ? 0.694 : 0.87)) / size;
    const lift = 0.022 * Math.cos(4 * Math.PI * gait);
    const coat = young ? 0xb89371 : 0x76625a,
      cream = 0xefe3cb,
      dark = 0x352d2c;
    this.shape(0x73563e, 0, 0.013, 0, 1.74, 0.016, 0.7, 0, true);
    this.shape(coat, -0.06, 0.889 + lift, 0, 1.22, 0.637, 0.516, 0, true);
    this.shape(cream, -0.01, 0.717 + lift, 0, 0.879, 0.322, 0.432, 0, true);
    this.shape(coat, -0.435, 0.943 + lift, 0, 0.58, 0.609, 0.562, 0, true);
    this.shape(coat, 0.493, 1.084 + lift, 0, 0.822, 0.418, 0.421, 0.74, true);
    this.shape(dark, 0.259, 0.969 + lift, 0, 0.063, 0.534, 0.532, -0.14, true);
    this.shape(dark, -0.13, 1.199 + lift, 0, 0.899, 0.054, 0.083, 0, true);
    this.bone(dark, 0.051, -0.65, 1.084 + lift, 0, -0.8, 0.531, 0.164 * Math.cos(t * 13));
    this.shape(dark, -0.8, 0.51, 0.164 * Math.cos(t * 13), 0.09, 0.234, 0.106, -0.17, true);
    // The foal carries its muzzle a little higher.
    const nod = (young ? 0.09 : 0) + lift + 0.032 * Math.sin(4 * Math.PI * gait + 0.5);
    for (let j = 0; j < 8; j++) {
      this.shape(dark, 0.233 + j * 0.064, 1.284 + nod + j * 0.033, 0, 0.097, 0.145, 0.104, -0.15);
    }
    this.shape(coat, 0.837, 1.262 + nod, 0, 0.563, 0.356, 0.332, -0.789, true);
    this.shape(cream, 1.019, 1.068 + nod, 0, 0.284, 0.232, 0.298, -0.51, true);
    for (const side of [-1, 1]) {
      const tilt = 0.28 * Math.sin(3.49 * t + side);
      this.shape(dark, 0.682, 1.551 + nod, 0.105 * side, 0.122, 0.405, 0.116, 0.22 + tilt, true);
      this.shape(
        young ? 0xe2b696 : 0xc59385,
        0.697,
        1.546 + nod,
        0.141 * side,
        0.088,
        0.316,
        0.069,
        0.22 + tilt,
        true,
      );
      this.shape(cream, 0.896, 1.31 + nod, 0.141 * side, 0.117, 0.083, 0.047, -0.12, true);
      this.shape(0x171923, 0.899, 1.317 + nod, 0.166 * side, 0.067, 0.057, 0.033, -0.12, true);
      this.shape(dark, 1.109, 1.084 + nod, 0.098 * side, 0.051, 0.057, 0.052, 0.07, true);
    }
    // Hooves move back by the distance the body travels in stance. The swing returns
    // the foot in a low arc. The forefoot follows the hind on the same side.
    let nearHoof = 0;
    for (const side of [-1, 1])
      for (const fore of [true, false]) {
        const phase = (gait + (side === 1 ? 0.5 : 0) + (fore ? 0.87 : 0)) % 1;
        const stance = fore ? 0.63 : 0.59;
        const swing = Math.max(0, (phase - stance) / (1 - stance));
        const raised = Math.sin(Math.PI * swing);
        const hip = fore ? 0.363 : -0.43,
          z = 0.153 * side;
        const hoof = hip + stride * (stance / 2 - phase + swing * swing * (3 - 2 * swing));
        const y = 0.066 + 0.111 * raised;
        const knee = hip + (hoof - hip) * 0.48 + (fore ? 1 : -1) * (0.061 + 0.111 * raised);
        const h = 0.403 + 0.084 * raised;
        this.shape(coat, hip, 0.755 + lift, z, 0.282, 0.488, 0.189, 0, true);
        this.bone(coat, 0.105, hip, 0.766 + lift, z, knee, h, z);
        this.bone(cream, 0.074, knee, h, z, hoof, y, z);
        this.shape(dark, hoof, y, z, 0.148, 0.118, 0.116, -0.21 * raised, true);
        if (fore && side === 1) nearHoof = hoof;
      }
    this.flush();
    return nearHoof;
  }

  override dispose() {
    for (const m of [this.boxes, this.curves]) {
      m.dispose();
      m.geometry.dispose();
    }
    this.paint.dispose();
  }
}
