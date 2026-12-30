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
const ivory = 0xfff9ed;
const red = 0xec2336;
const glass = 0x294757;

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

// Keel, chine and toe rail. Station, half beam and sheer at each section.
function hull(
  b: Parts,
  sections: [number, number, number][],
  height: number,
  side: number,
  deck: number,
) {
  let prev: Spot[] | undefined;
  for (const [z, r, rise] of sections) {
    const y = rise + height;
    const ring: Spot[] = [
      [-r * 0.68, -0.42, z],
      [-r, y - 0.26, z],
      [-r * 0.99, y, z],
      [r * 0.99, y, z],
      [r, y - 0.26, z],
      [r * 0.68, -0.42, z],
    ];
    if (prev) {
      for (let j = 0; j < 5; j++) {
        const colour = j === 2 ? deck : j === 1 || j === 3 ? ivory : side;
        b.sheet(colour, prev[j]!, prev[j + 1]!, ring[j + 1]!, ring[j]!);
      }
    } else {
      b.sheet(side, ring[0]!, ring[2]!, ring[3]!, ring[5]!);
    }
    prev = ring;
  }
  // Two narrow wakes taper astern.
  const [end, width] = sections[0]!;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const x = s * (width + 0.61 * i),
        z = end + 1.47 * i;
      b.sheet(
        i % 2 ? 0x90c9d0 : 0xcaebe9,
        [x, 0.108, z],
        [x + s * 0.46, 0.11, z + 1.38],
        [x + s * (1.45 - 0.108 * i), 0.11, z + 1.5],
        [x + s * (0.96 - 0.108 * i), 0.108, z],
      );
    }
  }
}

export function solarBus() {
  const b = new Parts();
  hull(
    b,
    [
      [7.1, 1.61, 0],
      [5.9, 2.12, 0],
      [0, 2.19, 0],
      [-5.8, 2.01, 0],
      [-7, 1.29, 0.06],
      [-7.7, 0.034, 0.13],
    ],
    1.01,
    red,
    0xb58b64,
  );
  // Wheelhouse and angled screen
  b.box(0, 1.48, -4.26, 3.34, 0.97, 2.32, red);
  b.box(0, 2.41, -4.26, 3.24, 1.05, 2.21, glass);
  b.box(0, 2.98, -4.26, 3.54, 0.17, 2.77, red);
  for (const x of [-1.59, -0.53, 0.53, 1.59]) b.box(x, 2.39, -5.41, 0.099, 1.16, 0.13, ivory);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const z = -3.34 + 1.76 * i;
      b.stem([s * 1.92, 1.03, z], [s * 1.86, 3.27, z], 0.055, 0.042, ivory);
      b.ellipsoid(s * 2.16, 0.8, z, 0.196, 0.51, 0.22, iron);
      b.box(s * 1.09, 1.51, z + 0.87, 1.39, 0.94, 0.2, 0x154e81);
      b.box(s * 1.09, 1.41, z + 0.49, 1.39, 0.15, 0.77, 0x386da9);
    }
    for (const y of [1.23, 1.59, 1.92]) b.box(s * 1.98, y, 1.12, 0.059, 0.066, 9.65, steel);
    b.box(s * 1.95, 3.24, 0.68, 0.113, 0.43, 11.75, red);
    for (const z of [-1.58, 4.48]) {
      for (let i = 0; i < 12; i++) {
        const pt = (j: number): Spot => [
          2.08 * s,
          2.27 + 0.378 * Math.sin((j * Math.PI) / 6),
          z + 0.378 * Math.cos((j * Math.PI) / 6),
        ];
        b.stem(pt(i), pt(i + 1), 0.087, 0.087, i % 3 === 0 ? ivory : 0xff4e1a);
      }
    }
  }
  b.box(0, 3.39, 0.68, 4.21, 0.16, 12.08, ivory);
  for (let i = 0; i < 10; i++)
    for (const x of [-0.99, 0.99]) b.box(x, 3.49, 6.046 - 1.19 * i, 1.91, 0.06, 1.123, 0x274463);
  b.stem([0, 3.43, -4.33], [0, 4.35, -4.33], 0.062, 0.046, steel);
  b.ellipsoid(0, 4.34, -4.33, 0.113, 0.148, 0.113, ivory);
  return b.join();
}

export function varnishedLaunch() {
  const b = new Parts();
  hull(
    b,
    [
      [5.85, 1.52, 0],
      [4.3, 1.83, 0],
      [0, 2, 0.23],
      [-2.91, 1.63, 0.35],
      [-4.64, 0.89, 0.48],
      [-5.97, 0.02, 0.59],
    ],
    1.11,
    0x115566,
    0xbc6031,
  );
  b.box(0, 1.32, 1.58, 3.24, 0.61, 4.59, ivory);
  b.box(0, 1.685, 1.59, 2.61, 0.12, 3.91, 0x295965);
  b.box(0, 1.64, -1.19, 3.06, 0.45, 0.74, ivory);
  b.sheet(
    0x488a9f,
    [-1.57, 1.82, -1.3],
    [1.57, 1.82, -1.3],
    [1.35, 2.73, -0.8],
    [-1.35, 2.73, -0.8],
  );
  for (const s of [-1, 1]) {
    b.stem([s * 1.57, 1.82, -1.3], [s * 1.35, 2.73, -0.8], 0.046, 0.046, steel);
    b.stem([s * 1.5, 1.52, 3.8], [s * 1.42, 3.12, 2.03], 0.095, 0.07, ivory);
    b.stem([s * 1.6, 1.61, 0.98], [s * 1.42, 3.12, 0.54], 0.065, 0.054, steel);
    b.box(0.61 * s, 1.92, 0.86, 1.12, 0.74, 0.42, ivory);
    b.ellipsoid(0.61 * s, 2.16, 0.31, 0.271, 0.454, 0.235, s < 0 ? red : 0x39a1ba);
    b.ellipsoid(0.61 * s, 2.64, 0.254, 0.187, 0.214, 0.169, 0xd98855);
    b.ellipsoid(0.61 * s, 2.764, 0.26, 0.216, 0.1, 0.206, ivory);
  }
  b.box(0, 3.12, 1.61, 3.17, 0.21, 4.16, 0x11375a);
  for (let i = -3; i <= 3; i++) b.box(i * 0.25, 1.559, -2.65, 0.035, 0.037, 1.29, 0xebb57c);
  return b.join();
}

export function marshalFlag() {
  const b = new Parts();
  b.stem([0, -0.11, 0], [0, 2.18, 0], 0.039, 0.028, steel);
  const pt = (i: number, y: number): Spot => [
    -i * 0.254,
    y - 0.042 * i,
    0.133 * Math.sin(i * 1.27),
  ];
  for (let i = 0; i < 6; i++)
    b.sheet(
      i % 2 ? 0x14c678 : 0x00ad55,
      pt(i, 1.18),
      pt(i + 1, 1.18),
      pt(i + 1, 2.18),
      pt(i, 2.18),
    );
  return b.join();
}

export function dial() {
  const b = new Parts();
  b.stem([0, 0, 0], [0, 0, 0.2], 1.65, 1.63, brass, 40);
  b.stem([0, 0, 0.2], [0, 0, 0.24], 1.43, 1.43, ivory, 40);
  for (let i = 0; i < 12; i++) {
    const pt = (r: number): Spot => [
      r * Math.cos((Math.PI * i) / 6),
      r * Math.sin((Math.PI * i) / 6),
      0.26,
    ];
    b.stem(pt(i % 3 === 0 ? 0.92 : 1.097), pt(1.338), 0.075, 0.075, glass);
  }
  b.stem([0, 0, 0.24], [0, 0, 0.29], 0.385, 0.39, 0x4c85ac, 16);
  b.stem([0, 0, 0.29], [0, 0, 0.447], 0.12, 0.09, brass, 12);
  return b.join();
}

export function hand(length: number, colour: number) {
  const b = new Parts();
  b.stem([0, -0.229, 0], [0, length, 0], 0.097, 0.044, colour);
  return b.join();
}

export function sternColours() {
  const b = new Parts();
  for (let i = 0; i < 14; i++) {
    const low = i * 0.22,
      high = low + 0.22;
    for (const j of [0, 1])
      b.sheet(
        j === 0 ? red : ivory,
        [low, -j, 0],
        [high, -j, 0],
        [high, -j - 1, 0],
        [low, -j - 1, 0],
      );
  }
  return b.join();
}
