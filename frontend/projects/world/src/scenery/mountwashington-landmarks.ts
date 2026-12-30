import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  SphereGeometry,
  Vector3,
} from 'three/webgpu';

// Local coordinates for the moving groups. At heading zero +X is to the rider’s
// right, Y is up and -Z runs along the road. Bake soft shading into each batch.
type Spot = [number, number, number];
const brass = 0xe7b95a;
const steel = 0xc0cccd;
const iron = 0x191b20;
const green = 0x1f6436;
const red = 0xc42115;
const glass = 0x7395a3;

class Parts {
  private readonly parts: BufferGeometry[] = [];

  add(shape: BufferGeometry, tint: number, x: number, y: number, z: number) {
    const normal = shape.getAttribute('normal');
    const paint = new Float32Array(normal.count * 3);
    const c = new Color(tint);
    for (let i = 0; i < normal.count; i++) {
      const light = 0.76 + normal.getY(i) * 0.23 + normal.getZ(i) * 0.08 - normal.getX(i) * 0.15;
      paint[3 * i] = c.r * light;
      paint[3 * i + 1] = c.g * light;
      paint[3 * i + 2] = c.b * light;
    }
    shape.deleteAttribute('uv');
    shape.deleteAttribute('normal');
    this.parts.push(shape.translate(x, y, z).setAttribute('color', new BufferAttribute(paint, 3)));
  }

  box(x: number, y: number, z: number, w: number, h: number, d: number, tint: number) {
    this.add(new BoxGeometry(w, h, d), tint, x, y, z);
  }

  ellipsoid(x: number, y: number, z: number, w: number, h: number, d: number, tint: number) {
    this.add(new SphereGeometry(1, 9, 6).scale(w, h, d), tint, x, y, z);
  }

  stem(a: Spot, b: Spot, base: number, tip: number, c: number, n = 6) {
    const axis = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const rod = new CylinderGeometry(tip, base, axis.length(), n);
    rod.rotateZ(-Math.acos(axis.y / axis.length())).rotateY(-Math.atan2(axis.z, axis.x));
    this.add(rod, c, (b[0] + a[0]) / 2, (b[1] + a[1]) / 2, (b[2] + a[2]) / 2);
  }

  sheet(c: number, a: Spot, b: Spot, d: Spot, e: Spot) {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute([...a, ...b, ...d, ...e], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.computeVertexNormals();
    this.add(g, c, 0, 0, 0);
  }

  join() {
    const shape = mergeGeometries(this.parts);
    for (const item of this.parts) item.dispose();
    return shape;
  }
}

/** The rack is the origin. The engine pushes the observation car uphill. */
export function cogEngine() {
  const b = new Parts();
  b.box(0, 0.86, 0.92, 2.32, 0.28, 10.28, iron);
  b.box(0, 1, 1.1, 2.5, 0.17, 10.3, green);
  b.box(0, 1.56, 5, 2.23, 1.04, 2.5, iron);
  for (let i = 0; i < 15; i++)
    b.ellipsoid(
      0.7 * Math.sin(i * 2.47),
      2.03 + 0.085 * Math.cos(i * 3),
      4.3 + 0.8 * Math.cos(i),
      0.34,
      0.29,
      0.35,
      0x323036,
    );

  // The inclined boiler levels out on a 17 percent grade.
  const core = (z: number): Spot => [0, 2.17 + z * 0.17, z];
  b.stem(core(1.45), core(-3.77), 0.83, 0.81, 0x25272d, 20);
  b.stem(core(-3.78), core(-3.92), 0.84, 0.77, iron, 20);
  for (const z of [-3.26, -2.43, -1.04, 0.4])
    b.stem(core(z), core(z - 0.07), 0.853, 0.853, steel, 20);
  for (const z of [-2.87, -0.6]) {
    const height = z < -2 ? 4.55 : 3.53;
    b.stem(core(z), [0, height, z], 0.31, 0.3, iron, 14);
    b.stem([0, height - 0.62, z], [0, height - 0.23, z], 0.28, 0.49, z < -2 ? steel : brass, 14);
    b.stem([0, height - 0.23, z], [0, height, z], 0.49, 0.46, iron, 14);
  }

  b.box(0, 1.76, 2.22, 2.69, 1.54, 2.95, green);
  b.box(0, 3.82, 2.18, 2.98, 0.17, 3.41, iron);
  b.box(0, 3.74, 2.18, 2.87, 0.1, 3.18, brass);
  b.box(0, 2.53, 2.22, 2.33, 1.23, 2.66, 0x18241e);
  b.box(0, 2.65, 3.6, 2.56, 1.04, 0.1, glass);
  for (const side of [-1, 1]) {
    for (const z of [-3.21, -0.93, 1.86, 3.04]) {
      b.stem([0, 0.47, z], [side * 0.89, 0.47, z], 0.46, 0.46, iron, 16);
      b.stem([side * 0.9, 0.47, z], [side * 0.97, 0.47, z], 0.31, 0.31, red, 14);
      b.stem([side * 0.98, 0.47, z], [side * 1.03, 0.47, z], 0.12, 0.12, brass, 10);
    }
    b.stem([side * 1.07, 0.45, -3.25], [side * 1.07, 0.45, 1.62], 0.069, 0.069, steel);
    b.stem([side * 0.91, 1.9, -3.34], [side * 0.91, 2.58, 0.66], 0.038, 0.038, brass);
    b.box(1.36 * side, 1.25, 2.2, 0.036, 0.08, 2.87, brass);
    b.box(1.36 * side, 2.28, 2.2, 0.036, 0.08, 2.87, brass);
    b.box(1.36 * side, 2.43, 2.2, 0.05, 0.14, 3.01, 0x173c26);
    b.ellipsoid(1.37 * side, 1.81, 2.2, 0.05, 0.38, 0.68, brass);
    b.ellipsoid(1.396 * side, 1.81, 2.2, 0.046, 0.31, 0.61, iron);
    // The brass numeral on the cab plate.
    for (const v of [1.96, 1.81, 1.66]) b.box(1.446 * side, v, 2.2, 0.02, 0.04, 0.19, brass);
    for (const s of [-1, 1])
      b.box(1.446 * side, 1.81 + s * 0.077, 2.2 + s * 0.085 * side, 0.02, 0.157, 0.04, brass);
    for (const z of [0.83, 1.66, 2.84, 3.58]) b.box(1.27 * side, 3.03, z, 0.17, 1.46, 0.145, green);
    for (const z of [1.26, 3.22]) b.box(1.27 * side, 3.1, z, 0.1, 1.16, 0.65, glass);
    b.box(side * 0.88, 0.33, -4.73, 0.145, 0.2, 1.47, iron);
  }
  return b.join();
}

/** Both faces of the wheelset turn about the same axle. */
export function wheelset() {
  const b = new Parts();
  b.stem([-1, 0, 0], [1, 0, 0], 0.1, 0.1, iron);
  const at = (s: number, a: number, r: number): Spot => [
    s * 0.91,
    r * Math.sin(a),
    r * Math.cos(a),
  ];
  for (const side of [-1, 1]) {
    b.stem([side * 0.78, 0, 0], [side * 0.87, 0, 0], 0.462, 0.462, iron, 20);
    b.stem([side * 0.87, 0, 0], [side * 0.96, 0, 0], 0.116, 0.116, brass, 10);
    for (let i = 0; i < 20; i++) {
      const a = (Math.PI * i) / 10;
      b.stem(at(side, a, 0.4), at(side, a + Math.PI / 10, 0.4), 0.052, 0.052, steel);
      if (i % 2 === 0) b.stem(at(side, a, 0.08), at(side, a, 0.39), 0.04, 0.033, red);
    }
  }
  return b.join();
}

export function uphillCoach() {
  const b = new Parts();
  b.box(0, 0.73, -12, 2.54, 0.42, 14.45, iron);
  b.box(0, 2.08, -12, 2.69, 2.51, 14, red);
  for (let i = 0; i < 10; i++) {
    const pt = (j: number, z: number): Spot => [
      1.53 * Math.cos(j * Math.PI * 0.1),
      3.3 + 0.43 * Math.sin(j * Math.PI * 0.1),
      z,
    ];
    b.sheet(0x343237, pt(i, -4.66), pt(i + 1, -4.66), pt(i + 1, -19.33), pt(i, -19.33));
    for (const z of [-4.66, -19.33])
      b.sheet(iron, pt(i, z), pt(i + 1, z), [0, 3.3, z], [0, 3.3, z]);
  }
  for (const side of [-1, 1]) {
    for (const z of [-6.7, -7.71, -16.34, -17.4]) {
      b.stem([0, 0.46, z], [side * 0.91, 0.46, z], 0.46, 0.46, iron, 14);
      b.stem([side * 0.91, 0.46, z], [side * 0.97, 0.46, z], 0.22, 0.22, steel, 14);
    }
    b.box(1.35 * side, 1.39, -12, 0.04, 0.08, 13.93, brass);
    b.box(1.35 * side, 3.15, -12, 0.045, 0.09, 13.93, brass);
    b.box(1.361 * side, 1.97, -5.63, 0.06, 2.12, 0.91, brass);
    b.box(1.401 * side, 2.38, -5.63, 0.041, 0.88, 0.61, glass);
    b.box(1.408 * side, 0.93, -5.63, 0.24, 0.094, 0.95, steel);
    for (let i = 0; i < 15; i++) {
      const z = -6.68 - i * 0.827;
      b.box(1.36 * side, 2.26, z, 0.05, 1.16, 0.72, brass);
      b.ellipsoid(1.36 * side, 2.795, z, 0.058, 0.21, 0.36, brass);
      b.ellipsoid(1.395 * side, 2.73, z, 0.047, 0.19, 0.29, 0x284150);
      b.box(1.394 * side, 2.26, z, 0.045, 0.99, 0.59, i % 3 === 1 ? 0x467081 : glass);
      b.box(1.422 * side, 2.48, z, 0.027, 0.059, 0.61, 0xe9d1a7);
      b.box(1.422 * side, 1.081, z, 0.031, 0.13, 0.57, red);
    }
    b.box(side * 0.663, 2.32, -4.98, 1.02, 1.13, 0.098, glass);
    b.box(side * 0.663, 2.32, -19.02, 1.02, 1.13, 0.098, glass);
  }
  return b.join();
}

export function commonRaven() {
  const b = new Parts();
  const black = 0x15161d,
    blue = 0x272d46;
  b.ellipsoid(0, 0, 0, 0.068, 0.074, 0.26, black);
  b.ellipsoid(0, 0.027, -0.205, 0.067, 0.071, 0.084, 0x222032);
  b.stem([0, 0.016, -0.25], [0, -0.009, -0.36], 0.041, 0.015, black);
  for (const s of [-1, 1]) {
    b.sheet(
      blue,
      [0, 0.036, -0.13],
      [s * 0.431, 0.11, -0.162],
      [s * 0.441, 0.11, 0.12],
      [0, 0.034, 0.149],
    );
    b.sheet(
      black,
      [0, 0.024, -0.124],
      [s * 0.4, 0.114, -0.152],
      [s * 0.4, 0.096, -0.06],
      [0, 0.026, -0.06],
    );
    for (let i = 0; i < 5; i++) {
      const z = -0.151 + i * 0.053,
        tip = s * (0.639 + 0.085 * Math.sin(0.87 * i));
      b.sheet(
        black,
        [0.361 * s, 0.094, z],
        [tip, 0.151, z + 0.017 * i],
        [tip, 0.144, z + 0.017 * i + 0.027],
        [0.37 * s, 0.094, z + 0.076],
      );
    }
    b.sheet(
      black,
      [0, 0, 0.105],
      [s * 0.06, 0, 0.11],
      [s * 0.119, 0.017, 0.286],
      [0, 0.038, 0.399],
    );
  }
  return b.join();
}

export function blades() {
  const b = new Parts();
  b.stem([0, 0, -0.12], [0, 0, 0.14], 0.103, 0.066, iron, 10);
  for (let i = 0; i < 4; i++) {
    const pt = (x: number, y: number, z: number): Spot => [
      x * Math.cos((i * Math.PI) / 2) - y * Math.sin((i * Math.PI) / 2),
      y * Math.cos((i * Math.PI) / 2) + x * Math.sin((i * Math.PI) / 2),
      z,
    ];
    b.sheet(
      iron,
      pt(0.05, -0.024, 0),
      pt(0.51, -0.047, -0.051),
      pt(0.479, 0.077, 0.054),
      pt(0.05, 0.032, 0.01),
    );
  }
  return b.join();
}

/** A taut cord across the poles and coloured pennants below it. */
export function bunting() {
  const b = new Parts();
  for (let i = -5; i <= 5; i++) {
    const z = i * 0.49;
    b.sheet(
      [red, 0xf9eec8, 0x2e6088][(i + 5) % 3]!,
      [0, 0, z - 0.208],
      [0, 0, z + 0.208],
      [0.04, -0.61, z + 0.025],
      [0.04, -0.61, z - 0.025],
    );
  }
  return b.join();
}

export function spout() {
  const b = new Parts();
  for (let i = 0; i < 5; i++)
    b.ellipsoid(
      0.036 * Math.cos(i),
      -0.079 * i,
      0.032 * Math.sin(i),
      0.042,
      0.088,
      0.042,
      i % 2 ? 0xccedff : 0x8bc5e0,
    );
  return b.join();
}

export function cowbell() {
  const b = new Parts();
  b.stem([0, 0, 0], [0, -0.15, 0], 0.037, 0.037, iron);
  b.stem([0, -0.12, 0], [0, -0.4, 0], 0.086, 0.151, brass);
  b.stem([0, -0.41, 0], [0, -0.45, 0], 0.158, 0.158, 0xe18e1c);
  b.ellipsoid(0, -0.46, 0, 0.038, 0.058, 0.038, iron);
  return b.join();
}
