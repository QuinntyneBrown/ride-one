import { BufferAttribute, BufferGeometry, Group, Mesh, type Material } from 'three/webgpu';
import type { Course, CoursePlace } from './course';
import { PlateauModel } from './valensole-model';

const rubber = 0x211f2a,
  tread = 0x36333a,
  steel = 0x55584f,
  red = 0xc63221,
  lime = 0xa2bc32,
  cream = 0xfff4d9,
  cab = 0x28526a,
  green = 0x458445,
  gold = 0xf2bc36;

// The moving edge shares the spacing, station UV and crown cross-section of provence.py.
// From the road the header leads. The tractor runs along the three rows already cut.
const crown = [
  [-0.68, 0.09],
  [-0.31, 0.48],
  [0.05, 0.63],
  [0.44, 0.47],
  [0.68, 0.09],
] as const;
const steps = 12;
const lanes = [11.8, 13.6, 15.4];

export class LavenderHarvest extends Group {
  private readonly machine = new PlateauModel(448, 32, 45);
  private readonly crop = new BufferGeometry();
  private readonly sections = new BufferAttribute(
    new Float32Array(lanes.length * (steps + 1) * crown.length * 3),
    3,
  );
  private readonly mapping = new BufferAttribute(
    new Float32Array(lanes.length * (steps + 1) * crown.length * 2),
    2,
  );
  private readonly p: CoursePlace = { x: 0, y: 0, z: 0, pitch: 0, heading: 0 };
  private start: number | null = null;
  cutEdge = 0;
  reelAngle = 0;
  tractorAngle = 0;
  constructor(violet: Material) {
    super();
    const indices: number[] = [];
    for (let j = 0; j < lanes.length; j++)
      for (let i = 0; i < steps; i++)
        for (let c = 0; c < crown.length - 1; c++) {
          const k = (j * (steps + 1) + i) * crown.length + c;
          const b = k + crown.length;
          indices.push(k, b, b + 1, b + 1, k + 1, k);
        }
    this.crop.setIndex(indices);
    this.crop.setAttribute('position', this.sections);
    this.crop.setAttribute('uv', this.mapping);
    const rows = new Mesh(this.crop, violet);
    rows.frustumCulled = false;
    this.add(this.machine, rows);
  }

  private cut(course: Course) {
    let k = 0;
    for (const lane of lanes) {
      for (let i = 0; i <= steps; i++) {
        const d = 9628 + ((this.cutEdge - 9628) * i) / steps;
        for (const [offset, rise] of crown) {
          const v = lane + offset;
          const p = course.place(d, -v, this.p);
          this.sections.setXYZ(k, p.x, p.y + rise - 0.068, p.z);
          this.mapping.setXY(k++, (v - 7.3) / 7.2, 1 - d / 7.2);
        }
      }
    }
    this.sections.needsUpdate = this.mapping.needsUpdate = true;
  }

  private axle(x: number, z: number, r: number, width: number, track: number, travel: number) {
    const m = this.machine;
    const angle = travel / r;
    for (const side of [-1, 1]) {
      const hub = z + side * track;
      m.cylinder(rubber, x, r, hub, r * 0.96, width);
      m.cylinder(red, x, r, hub + side * width * 0.48, r * 0.61, width * 0.139);
      m.cylinder(steel, x, r, hub + side * width * 0.59, r * 0.27, width * 0.137);
      for (let j = 0; j < 12; j++) {
        const a = angle + (j * Math.PI) / 6;
        m.shape(
          tread,
          x + r * 0.969 * Math.cos(a),
          r + r * 0.969 * Math.sin(a),
          hub,
          0.085,
          0.151,
          width * 1.012,
          a,
        );
        if (!(j % 3))
          m.shape(
            cream,
            x + 0.39 * r * Math.cos(a),
            r + 0.39 * r * Math.sin(a),
            hub + side * width * 0.579,
            0.086,
            0.086,
            0.048,
            a,
          );
      }
    }
    return angle;
  }

  private cabin(x: number, z: number, h: number, w: number) {
    const m = this.machine;
    m.shape(cab, x + 0.47, h, z, 1, 1.69, w);
    m.shape(cab, x - 0.49, h - 0.675, z, 0.93, 0.34, w);
    m.shape(cab, x - 0.49, h, z - w * 0.483, 0.93, 1.53, 0.085);
    m.shape(cream, x, h + 0.943, z, 2.25, 0.198, w + 0.248);
    m.shape(0xdca972, x - 0.44, h + 0.093, z + 0.32, 0.37, 0.43, 0.34, 0, true);
    m.shape(0x466881, x - 0.37, h - 0.44, z + 0.32, 0.477, 0.69, 0.49, 0, true);
    for (const side of [-1, 1]) {
      const u = z + (side * w) / 2;
      for (const a of [-0.91, 0.89]) m.shape(cream, x + a, h, u, 0.116, 1.78, 0.118);
      m.shape(rubber, x + 0.36, h, u, 0.074, 1.78, 0.091);
      m.bone(steel, 0.067, x - 0.95, h + 0.76, u, x - 1.42, h + 0.54, u + side * 0.35);
      m.shape(rubber, x - 1.45, h + 0.52, u + side * 0.35, 0.146, 0.325, 0.147);
      m.shape(0xffefaf, x - 1.09, h + 0.965, z + side * 0.45, 0.123, 0.103, 0.225);
    }
    m.shape(0xff840f, x + 0.44, h + 1.14, z, 0.182, 0.24, 0.186);
    m.bone(steel, 0.049, x - 1.057, h - 0.791, z - w * 0.23, x - 1.06, h + 0.56, z + w * 0.317);
  }

  private header() {
    const m = this.machine;
    m.shape(steel, -3.06, 0.57, 0, 1.82, 0.398, 2.03);
    m.shape(lime, -3.25, 0.54, 0, 0.58, 0.48, 5.46);
    for (const z of [-1.8, 0, 1.8]) {
      m.cylinder(rubber, -3.81, 0.74, z, 0.211, 1.49);
      for (const side of [-1, 1]) {
        m.cylinder(red, -3.81, 0.74, z + 0.712 * side, 0.43, 0.081);
        m.bone(lime, 0.174, -3.28, 0.63, z + 0.79 * side, -4.69, 0.321, z + 0.804 * side);
        m.shape(cream, -4.43, 0.368, z + 0.81 * side, 0.731, 0.159, 0.14, 0.179);
      }
      for (let j = 0; j < 6; j++) {
        const a = (j * Math.PI) / 3 + this.reelAngle;
        const x = Math.cos(a),
          y = Math.sin(a);
        m.shape(gold, -3.81 + 0.439 * x, 0.74 + 0.439 * y, z, 0.096, 0.1, 1.39, a);
        for (const t of [-0.57, -0.28, 0, 0.28, 0.57]) {
          m.shape(steel, -3.81 + 0.517 * x, 0.74 + 0.517 * y, z + t, 0.197, 0.052, 0.042, a);
        }
      }
    }
  }

  private blower(time: number) {
    const m = this.machine;
    m.shape(steel, 0.13, 1.266, 0, 6.41, 0.59, 2.32);
    m.shape(lime, 1.17, 2.188, 0, 4.34, 1.78, 2.61);
    m.shape(cream, 1.46, 3.135, 0, 3.76, 0.464, 2.61);
    for (let i = 0; i < 10; i++)
      m.shape(steel, 0.54 + i * 0.26, 2.41, 1.327, 0.126, 0.888, 0.117, -0.19);
    m.shape(cream, -1.86, 1.873, 0, 2.26, 0.651, 2.591);
    this.cabin(-1.89, 0, 2.961, 2.23);
    for (const x of [-0.75, -0.16]) m.shape(steel, x, 1.06, 1.48, 0.089, 1.933, 0.101);
    for (let i = 0; i < 6; i++) m.shape(cream, -0.46, 0.352 + i * 0.32, 1.53, 0.68, 0.059, 0.125);
    m.shape(steel, 0.35, 3.66, 1, 0.191, 1.68, 0.197);
    m.bone(cream, 0.48, 0.13, 3.18, 0, 0.16, 4.97, -0.31);
    m.bone(cream, 0.46, 0.16, 4.97, -0.31, 0.87, 5.568, -2.17);
    m.bone(cream, 0.438, 0.87, 5.568, -2.17, 1.79, 5.32, -4.32);
    m.bone(lime, 0.515, 1.79, 5.32, -4.32, 2, 4.79, -4.98);
    for (let i = 0; i < 20; i++) {
      const t = (time * 1.71 + i / 20) % 1;
      m.shape(
        i % 2 ? 0x70427e : 0x796939,
        2 + 0.3 * t + 0.19 * Math.cos(i * 7),
        4.74 - 1.462 * t * t,
        -4.98 - 0.55 * t + 0.17 * Math.sin(i),
        0.25,
        0.209,
        0.23,
        7 * t,
        true,
      );
    }
  }

  private trailer(distance: number) {
    const m = this.machine,
      z = -5.4;
    m.shape(green, -4.76, 1.07, z, 4.87, 0.674, 1.85);
    m.shape(green, -5.97, 1.67, z, 2.11, 0.826, 1.74);
    m.shape(rubber, -7.071, 1.573, z, 0.154, 0.79, 1.42);
    m.shape(steel, -5.96, 2.44, z + 0.764, 0.144, 1.72, 0.146);
    this.cabin(-3.77, z, 2.327, 1.84);
    m.bone(steel, 0.24, -3.53, 0.822, z, -0.43, 0.883, z);
    m.shape(steel, 1.99, 1.119, z, 6.049, 0.417, 2.51);
    m.shape(0x835c95, 2.16, 2.96, z, 5.664, 1.13, 2.274, 0, true);
    for (const side of [-1, 1]) {
      m.shape(gold, 2.02, 2.43, z + side * 1.239, 5.88, 2.19, 0.118);
      m.shape(cream, 2.02, 3.61, z + side * 1.244, 5.983, 0.244, 0.156);
      for (let i = 0; i < 8; i++)
        m.shape(cream, -0.85 + i * 0.822, 2.43, z + side * 1.307, 0.092, 2.24, 0.113);
      m.shape(gold, 2.02 + side * 2.94, 2.47, z, 0.13, 2.27, 2.57);
    }
    this.tractorAngle = this.axle(-3.76, z, 0.99, 0.57, 1.099, distance);
    this.axle(-6.29, z, 0.676, 0.381, 1.076, distance);
    for (const x of [1.93, 3.51]) this.axle(x, z, 0.71, 0.43, 1.1, distance);
  }

  update(course: Course, metres: number, time: number) {
    this.visible = Math.abs(metres - 9650) < 237;
    if (!this.visible) {
      this.start = null;
      return;
    }
    // Start a fresh pass on entry. Slow as the machine nears the headland so
    // the crop can never jump backwards or regrow during a long climb.
    if (this.start === null || time < this.start) this.start = time;
    const elapsed = time - this.start;
    const distance = (23 * elapsed) / (elapsed + 33);
    this.cutEdge = 9651.82 - distance;
    this.reelAngle = elapsed * 2.31;
    this.cut(course);
    const m = this.machine;
    m.place(course, this.cutEdge + 3.81, -13.6, -0.06, true);
    this.axle(-1.71, 0, 1.029, 0.634, 1.376, distance);
    this.axle(2.29, 0, 0.797, 0.524, 1.312, distance);
    this.header();
    this.blower(elapsed);
    this.trailer(distance);
    m.flush();
  }

  override dispose() {
    this.machine.dispose();
    this.crop.dispose();
  }
}
