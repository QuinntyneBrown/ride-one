/** Iten’s roadside figures. Each rigid assembly shares one vertex-coloured draw.
 * All pivots are local. The wing and pilot bank about the same suspension point. */
import {
  BoxGeometry,
  type BufferGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshLambertMaterial,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Course } from './course';

type Point = [number, number, number];
const UP = new Vector3(0, 1, 0);
class Model {
  private readonly parts: BufferGeometry[] = [];
  private add(geometry: BufferGeometry, tint: number) {
    const input = geometry.index ? geometry.toNonIndexed() : geometry;
    if (input !== geometry) geometry.dispose();
    input.deleteAttribute('uv');
    const count = input.getAttribute('position').count;
    const shade = new Color(tint),
      colours = new Float32Array(3 * count);
    for (let i = 0; i < count; i++) shade.toArray(colours, i * 3);
    input.setAttribute('color', new Float32BufferAttribute(colours, 3));
    this.parts.push(input);
  }
  oval(tint: number, centre: Point, radii: Point, turn = 0, bank = 0) {
    this.add(
      new SphereGeometry(1, 10, 7)
        .scale(...radii)
        .rotateZ(turn)
        .rotateX(bank)
        .translate(...centre),
      tint,
    );
  }
  wheel(x: number, tyre: number) {
    this.add(new TorusGeometry(0.269, 0.049, 7, 21).translate(x, 0.318, 0), tyre);
  }
  block(tint: number, centre: Point, size: Point) {
    this.add(new BoxGeometry(...size).translate(...centre), tint);
  }
  beam(tint: number, a: Point, b: Point, r: number, end = r) {
    const start = new Vector3(...a),
      delta = new Vector3(...b).sub(start);
    const pole = new CylinderGeometry(end, r, delta.length(), 6);
    start.addScaledVector(delta, 0.5);
    pole.applyQuaternion(new Quaternion().setFromUnitVectors(UP, delta.normalize()));
    this.add(pole.translate(start.x, start.y, start.z), tint);
  }
  build(material: MeshLambertMaterial) {
    const geometry = mergeGeometries(this.parts);
    this.parts.forEach((p) => p.dispose());
    this.parts.length = 0;
    return new Mesh(geometry, material);
  }
}

export class ItenVerges {
  readonly root = new Group();
  private readonly paint = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  private readonly bird = new Group();
  private readonly beak = new Group();
  private readonly maize = new Group();
  private readonly coach = new Group();
  private readonly vendor = new Group();
  private readonly watch = new Group();
  private readonly arm = new Group();
  private readonly canopy = new Group();

  constructor(course: Course) {
    const place = (part: Group, d: number, side: number, base: number, angle: number) => {
      const p = course.place(d, side);
      part.position.set(p.x, p.y + base, p.z);
      part.rotation.y = p.heading + Math.PI / 2 + angle;
      this.root.add(part);
    };
    place(this.bird, 87.4, -5.74, -0.948, 1.89);
    place(this.maize, 5623.3, 8.01, -0.31, -0.18);
    place(this.coach, 8733.7, -8.35, -0.31, 2.34);
    place(this.vendor, 12818.7, 5.83, -0.31, 2.45);
    this.crake();
    this.corn();
    this.person(true);
    this.person(false);
    // The pilot is above a steep drop. Anchor to the launch lawn's elevation.
    const p = course.place(16965, 39);
    const thermals = new Group();
    thermals.position.set(p.x, p.y + 0.31, p.z);
    thermals.rotation.y = p.heading + Math.PI / 2 - 0.89;
    this.root.add(thermals);
    thermals.add(this.canopy);
    this.glider();
  }

  /** Use the same vertex-colour batch for the whole passing boda-boda. */
  motorbike() {
    const m = new Model();
    const metal = 0xc4c7c4,
      tyre = 0x242428,
      coat = 0xe2d927,
      trousers = 0x253b5a;
    // Contact patch, under-frame and two spoke patterns.
    m.oval(0x714231, [-0.218, 0.012, -0.081], [1.004, 0.009, 0.324]);
    for (const x of [-0.676, 0.676]) {
      m.wheel(x, tyre);
      for (let j = 0; j < 8; j++) {
        const angle = (j * Math.PI) / 8;
        const u = 0.263 * Math.cos(angle),
          v = 0.263 * Math.sin(angle);
        m.beam(metal, [x - u, 0.318 - v, 0], [x + u, 0.318 + v, 0], 0.008);
      }
      m.beam(metal, [x, 0.318, -0.073], [x, 0.318, 0.073], 0.064);
      m.beam(tyre, [x, 0.318, 0], [x * 0.713, 0.775, 0], 0.042);
    }
    m.block(0x186790, [0, 0.592, 0], [0.795, 0.373, 0.31]);
    m.oval(0x253032, [-0.282, 0.832, 0], [0.54, 0.113, 0.212]);
    m.block(tyre, [-0.819, 0.483, 0], [0.078, 0.36, 0.18]);
    m.block(0xf3c72f, [-0.87, 0.51, 0], [0.029, 0.122, 0.266]);
    m.block(0xe42922, [-0.833, 0.663, 0], [0.081, 0.11, 0.211]);
    m.beam(metal, [-0.88, 0.41, 0.211], [0.082, 0.376, 0.211], 0.061);
    m.beam(tyre, [-0.891, 0.413, 0.21], [-0.882, 0.41, 0.21], 0.047);
    m.beam(metal, [0.443, 0.976, -0.339], [0.443, 0.976, 0.339], 0.032);
    m.oval(0xf8efcb, [0.571, 0.903, 0], [0.125, 0.116, 0.142]);
    m.oval(trousers, [-0.191, 0.942, 0], [0.214, 0.136, 0.178]);
    m.oval(coat, [-0.139, 1.221, 0], [0.201, 0.354, 0.209], -0.16);
    for (const y of [1.125, 1.245]) {
      m.oval(0xfff3c6, [-0.141 + (y - 1.221) * 0.175, y, 0], [0.21, 0.044, 0.211], -0.107);
    }
    m.oval(0x205987, [-0.041, 1.643, 0], [0.19, 0.181, 0.175]);
    m.oval(0xeede37, [-0.052, 1.638, 0], [0.198, 0.041, 0.178]);
    m.oval(0x193343, [0.074, 1.633, 0], [0.151, 0.088, 0.171]);
    for (const side of [-1, 1]) {
      m.oval(0xf49b37, [-0.797, 0.614, 0.164 * side], [0.054, 0.054, 0.062]);
      m.beam(tyre, [0.443, 0.975, 0.258 * side], [0.496, 1.214, 0.386 * side], 0.021);
      m.oval(0x17283d, [0.495, 1.226, 0.391 * side], [0.041, 0.064, 0.083]);
      m.oval(0x434548, [0.181, 0.417, 0.203 * side], [0.144, 0.064, 0.076]);
      m.beam(trousers, [-0.181, 0.918, 0.156 * side], [0.214, 0.81, 0.211 * side], 0.091);
      m.beam(trousers, [0.214, 0.816, 0.211 * side], [0.126, 0.42, 0.207 * side], 0.08, 0.071);
      m.beam(0x9f321e, [-0.097, 1.394, 0.136 * side], [0.086, 1.159, 0.26 * side], 0.083, 0.067);
      m.beam(0x9f321e, [0.086, 1.159, 0.26 * side], [0.392, 0.998, 0.279 * side], 0.067, 0.049);
      m.oval(tyre, [0.408, 0.984, 0.276 * side], [0.089, 0.058, 0.064]);
    }
    return m.build(this.paint);
  }

  private crake() {
    const m = new Model();
    const leg = 0xe4523b,
      feathers = 0x222635;
    for (const s of [-1, 1]) {
      const x = s * 0.074,
        z = s * 0.086;
      m.beam(leg, [0, 0.37, z], [x - 0.066, 0.18, z], 0.032, 0.021);
      m.beam(leg, [x - 0.066, 0.18, z], [x, 0.018, z], 0.02, 0.016);
      for (const j of [-1, 0, 1])
        m.beam(leg, [x, 0.018, z], [x + 0.18, 0.008, z + 0.071 * j], 0.017, 0.006);
    }
    m.oval(0x161d25, [0, 0.42, 0], [0.342, 0.179, 0.169], -0.13);
    m.oval(0x3e4251, [-0.41, 0.517, 0], [0.226, 0.061, 0.078], -0.52);
    for (const s of [-1, 1])
      m.oval(feathers, [-0.076, 0.462, 0.105 * s], [0.274, 0.119, 0.083], -0.22);
    this.bird.add(m.build(this.paint), this.beak);
    this.beak.position.set(0.178, 0.397, 0);
    m.oval(feathers, [0.085, 0.115, 0], [0.133, 0.213, 0.125], -0.47);
    m.oval(0x101827, [0.192, 0.26, 0], [0.16, 0.142, 0.13]);
    m.beam(0xe4ef23, [0.282, 0.26, 0], [0.528, 0.185, 0], 0.077, 0.008);
    for (const s of [-1, 1]) m.oval(0xeb5031, [0.23, 0.279, s * 0.119], [0.027, 0.028, 0.016]);
    this.beak.add(m.build(this.paint));
  }

  private corn() {
    const m = new Model();
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.76,
        h = 2.41 + 0.284 * Math.sin(i * 1.75);
      m.beam(0x61923c, [x, 0, 0], [x, h, 0], 0.041, 0.022);
      for (let k = 0; k < 7; k++) {
        const y = h * (0.16 + 0.105 * k),
          dx = 0.28 * Math.sin(k * 2 + i),
          dz = 0.45 * Math.cos(k * 2 + i);
        const elbow: Point = [x + dx, y + 0.34, dz];
        const colour = k % 3 ? 0x4b9433 : 0x83b540;
        m.beam(colour, [x, y, 0], elbow, 0.027, 0.093);
        m.beam(colour, elbow, [x + 1.92 * dx, y + 0.133, dz * 1.93], 0.093, 0.004);
      }
      m.oval(0xbfc451, [x, h * 0.43, -0.095], [0.093, 0.22, 0.091]);
      for (const sign of [-1, 0, 1])
        m.beam(
          0xe6bd76,
          [x, h - 0.115, 0],
          [x + sign * 0.185, h + 0.26 - Math.abs(sign) * 0.118, sign * 0.045],
          0.026,
          0.008,
        );
    }
    this.maize.add(m.build(this.paint));
  }

  private person(timer: boolean) {
    const m = new Model(),
      torso = timer ? this.coach : this.vendor,
      pivot = timer ? this.watch : this.arm;
    const shirt = timer ? 0xf8aa27 : 0x0eb3ae,
      skin = timer ? 0x673b27 : 0x8b5133;
    m.oval(0x353042, [0, 0.905, 0], [0.158, 0.163, 0.196]);
    for (const side of [-1, 1]) {
      m.beam(0x243649, [0.06 * side, 0.07, 0.142 * side], [0, 0.93, 0.096 * side], 0.081, 0.123);
      m.oval(0xebdfc5, [0.04 + 0.06 * side, 0.064, 0.142 * side], [0.166, 0.074, 0.082]);
    }
    if (!timer) {
      m.beam(0xa03650, [0, 0.19, 0], [0, 1, 0], 0.336, 0.197);
      m.beam(0xf8b338, [0, 0.33, 0], [0, 0.41, 0], 0.321, 0.306);
    }
    m.beam(shirt, [0, 0.932, 0], [0.027, 1.465, 0], 0.19, 0.224);
    m.beam(0xf6e9c7, [0.013, 1.246, 0], [0.018, 1.34, 0], 0.216, 0.223);
    m.beam(skin, [0.04, 1.43, 0], [0.06, 1.623, 0], 0.091);
    m.oval(skin, [0.06, 1.668, 0], [0.132, 0.171, 0.127]);
    m.oval(timer ? 0x1b496c : 0xe45048, [0.046, 1.766, 0], [0.149, 0.103, 0.142]);
    if (timer) m.block(0x295579, [0.189, 1.739, 0], [0.18, 0.029, 0.24]);
    else m.oval(0xffbc29, [-0.013, 1.863, 0], [0.093, 0.1, 0.09]);
    m.beam(shirt, [0, 1.4, -0.197], [0.073, 1.189, -0.316], 0.098, 0.075);
    m.beam(skin, [0.073, 1.189, -0.316], [0.237, 1.021, -0.147], 0.072, 0.063);
    m.oval(skin, [0.238, 1.014, -0.142], [0.07, 0.085, 0.067]);
    m.beam(shirt, [0, 1.4, 0.198], [0.174, 1.171, 0.288], 0.099, 0.079);
    torso.add(m.build(this.paint), pivot);
    pivot.position.set(0.174, 1.171, 0.288);
    m.beam(skin, [0, 0, 0], [0.339, 0, 0], 0.076, 0.055);
    m.oval(skin, [0.346, 0.01, 0], [0.099, 0.075, 0.072]);
    if (timer) {
      m.beam(0x151c29, [0.22, 0, 0], [0.291, 0, 0], 0.079);
      m.oval(0xefe7c9, [0.252, 0.076, 0], [0.049, 0.021, 0.053]);
    } else m.oval(0xfcb838, [0.432, 0.042, 0], [0.097, 0.097, 0.088]);
    pivot.add(m.build(this.paint));
  }

  private glider() {
    const m = new Model();
    for (let i = -9; i <= 9; i++) {
      const t = i / 9,
        z = t * 7.51,
        y = 8.57 - 2.07 * t * t,
        x = -1.85 * t * t;
      const bank = Math.atan(0.55 * t);
      m.oval(0xff3911, [x, y, z], [1.85 - 0.42 * t * t, 0.382, 0.565], 0, bank);
      m.oval(0xfff9ea, [x - 0.513, y - 0.051, z], [0.379, 0.376, 0.588], 0, bank);
      m.oval(
        i % 2 ? 0xffcc28 : 0xffce46,
        [x - 1.124, y - 0.022, z],
        [0.599 - 0.22 * t * t, 0.273, 0.469],
        0,
        bank,
      );
      if (i % 2) {
        const sign = Math.sign(i);
        const joint: Point = [0, 2.21, sign * 0.46];
        m.beam(0xefe1cf, joint, [x - 0.55, y, z], 0.024, 0.014);
        m.beam(0xf3e9d6, joint, [x + 0.58, y, z], 0.019, 0.013);
      }
    }
    for (const s of [-1, 1]) {
      m.beam(0x2c4353, [0, -0.215, s * 0.215], [0, 2.21, s * 0.46], 0.051, 0.043);
      m.beam(0x1d495f, [0, 0.024, s * 0.173], [0.015, 0.628, s * 0.295], 0.091, 0.072);
    }
    m.oval(0x163b56, [0.26, -0.45, 0], [0.946, 0.323, 0.338], -0.23);
    m.oval(0x25293a, [-0.16, -0.066, 0], [0.323, 0.612, 0.251], 0.31);
    m.oval(0xf8edcc, [-0.254, 0.463, 0], [0.199, 0.237, 0.208]);
    this.canopy.add(m.build(this.paint));
  }

  update(s: number, time: number) {
    this.bird.visible = Math.abs(s - 80) < 164;
    this.maize.visible = Math.abs(s - 5610) < 154;
    this.coach.visible = Math.abs(s - 8720) < 228;
    this.vendor.visible = Math.abs(s - 12810) < 200;
    this.canopy.visible = Math.abs(s - 16940) < 433;
    if (this.bird.visible) this.beak.rotation.z = -0.415 + 0.707 * Math.sin(time * 2.28);
    if (this.maize.visible)
      this.maize.rotation.x = 0.046 + 0.113 * Math.sin(time * 2.65) + 0.041 * Math.sin(time * 4.15);
    if (this.coach.visible) this.watch.rotation.z = 0.558 + 0.808 * Math.sin(time * 2.18);
    if (this.vendor.visible) this.arm.rotation.z = -0.094 + 0.641 * Math.cos(time * 1.95);
    if (this.canopy.visible) {
      this.canopy.rotation.y = 0.626 * Math.sin(time * 0.594);
      this.canopy.rotation.x = 0.162 * Math.cos(time * 0.594);
      this.canopy.position.set(
        1.6 * Math.sin(time * 0.219),
        0.715 * Math.cos(time * 0.91),
        1.85 * Math.cos(time * 0.486),
      );
    }
  }
  report() {
    return {
      forageAngle: this.bird.visible ? this.beak.rotation.z : null,
      maizeBend: this.maize.visible ? this.maize.rotation.x : null,
      watchArm: this.coach.visible ? this.watch.rotation.z : null,
      vendorReach: this.vendor.visible ? this.arm.rotation.z : null,
      canopyYaw: this.canopy.visible ? this.canopy.rotation.y : null,
    };
  }
  dispose() {
    this.root.traverse((mesh) => {
      if (mesh instanceof Mesh) mesh.geometry.dispose();
    });
    this.paint.dispose();
    this.root.removeFromParent();
  }
}
