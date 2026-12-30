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
const ivory = 0xfff1d0;
const steel = 0xbcc6ca;
const iron = 0x404147;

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

/** The origin is the horizontal axle on the vineyard's lattice tower. */
export function windWheel() {
  const b = new Parts();
  const point = (a: number, r: number, z: number): Spot => [r * Math.cos(a), r * Math.sin(a), z];
  const step = Math.PI / 9;
  for (let i = 0; i < 18; i++) {
    const a = step * i;
    for (const r of [0.98, 2.24]) {
      b.stem(point(a, r, 0), point(a + step, r, 0), 0.035, 0.035, iron);
    }
    if (i % 3 === 0) b.stem(point(a, 0, 0), point(a, 2.24, 0), 0.045, 0.026, steel);
    b.sheet(
      i % 3 === 0 ? 0x51595a : 0xc1c6b9,
      point(a - 0.04, 0.81, -0.05),
      point(a + 0.2, 0.81, 0.06),
      point(a + 0.22, 2.42, 0.19),
      point(a - 0.05, 2.42, -0.09),
    );
    b.sheet(
      0x931c12,
      point(a - 0.05, 2.42, -0.09),
      point(a + 0.22, 2.42, 0.19),
      point(a + 0.22, 2.625, 0.195),
      point(a - 0.05, 2.625, -0.09),
    );
  }
  b.stem([0, 0, -0.85], [0, 0, 0.2], 0.24, 0.18, iron, 12);
  b.stem([0, 0, 0.2], [0, 0, 0.4], 0.16, 0.04, 0xc6431e, 12);
  return b.join();
}

/** The yoke sits at the origin. The flared skirt clears the balcony at full swing. */
export function wineryBell() {
  const b = new Parts();
  const bronze = 0xe7a83a;
  b.box(0, 0, 0, 0.28, 0.28, 1.7, 0x78412a);
  b.stem([0, -0.12, 0], [0, -0.54, 0], 0.12, 0.17, iron);
  b.stem([0, -0.4, 0], [0, -0.62, 0], 0.16, 0.51, bronze, 20);
  b.stem([0, -0.62, 0], [0, -1.22, 0], 0.51, 0.59, 0xae6924, 20);
  b.stem([0, -1.22, 0], [0, -1.56, 0], 0.59, 0.85, bronze, 20);
  b.stem([0, -1.56, 0], [0, -1.59, 0], 0.79, 0.79, 0x58311c, 20);
  b.stem([0, -1.52, 0], [0, -1.86, 0], 0.08, 0.09, iron);
  b.ellipsoid(0, -1.85, 0, 0.16, 0.17, 0.16, iron);
  return b.join();
}

/** A red-tail in a glide. Extend the individual wing tips past the pale underwing. */
export function redTail() {
  const b = new Parts();
  const brown = 0x713d1d,
    tip = 0x33252a;
  b.ellipsoid(0, 0, 0, 0.075, 0.08, 0.255, 0xdfc69d);
  b.ellipsoid(0, 0.021, -0.212, 0.068, 0.066, 0.089, brown);
  b.stem([0, 0.013, -0.267], [0, -0.02, -0.327], 0.039, 0.008, 0x392633);
  for (const sign of [-1, 1]) {
    b.sheet(
      ivory,
      [0, 0.03, -0.117],
      [sign * 0.39, 0.082, -0.145],
      [sign * 0.43, 0.078, 0.129],
      [0, 0.034, 0.157],
    );
    b.sheet(
      brown,
      [0, 0.031, -0.117],
      [sign * 0.389, 0.083, -0.145],
      [sign * 0.36, 0.085, -0.081],
      [0, 0.037, -0.062],
    );
    for (let i = 0; i < 6; i++) {
      const z = 0.044 * i - 0.146;
      const x = sign * (0.621 + 0.068 * Math.sin(i * 0.79));
      b.sheet(
        i > 3 ? brown : tip,
        [0.36 * sign, 0.083, z],
        [x, 0.121, z + 0.035],
        [x, 0.115, z + 0.057],
        [sign * 0.37, 0.083, z + 0.053],
      );
    }
    b.sheet(
      0xb94b1b,
      [0, 0.02, 0.106],
      [sign * 0.058, 0.02, 0.108],
      [sign * 0.13, 0.06, 0.325],
      [0, 0.066, 0.36],
    );
  }
  return b.join();
}

// Wicker floor at zero. The folds follow the length of each sewn panel.
const profile = [
  [2.1, 1.6],
  [4, 2.6],
  [7.2, 5.25],
  [10, 7.42],
  [11.7, 8.35],
  [13.5, 8.96],
  [15.2, 9],
  [16.9, 8.68],
  [18.6, 7.9],
  [20.3, 6.1],
  [21.6, 3.2],
  [22.1, 0.04],
] as const;
export function balloon() {
  const b = new Parts();
  const ink = 0x13395c,
    saffron = 0xffc133,
    persimmon = 0xf15222;
  for (let j = 0; j < 24; j++) {
    const a = (Math.PI * j) / 12;
    const on = (h: number, r: number, turn: number): Spot => [
      r * Math.sin(a + turn),
      h,
      r * Math.cos(a + turn),
    ];
    const main = j % 4 === 0 ? persimmon : j % 2 ? 0xffa11a : saffron;
    const colours = [
      ink,
      main,
      ink,
      j % 2 ? ivory : saffron,
      j % 4 ? ivory : ink,
      j % 4 === 0 ? persimmon : j % 2 ? ivory : ink,
      j % 4 ? ivory : ink,
      j % 2 ? ivory : saffron,
      ink,
      main,
      saffron,
    ];
    for (let i = 1; i < profile.length; i++) {
      const [y0, r0] = profile[i - 1]!;
      const [y1, r1] = profile[i]!;
      const edge = Math.PI / 12;
      const c = colours[i - 1]!;
      b.sheet(
        c,
        on(y0, r0, 0),
        on(y0, r0 * 1.018, edge / 2),
        on(y1, r1 * 1.018, edge / 2),
        on(y1, r1, 0),
      );
      b.sheet(
        c,
        on(y0, r0 * 1.018, edge / 2),
        on(y0, r0, edge),
        on(y1, r1, edge),
        on(y1, r1 * 1.018, edge / 2),
      );
    }
  }
  b.box(0, 0.55, 0, 2.4, 1.1, 1.65, 0xac672b);
  b.box(0, 0.15, 0, 2.43, 0.26, 1.68, 0x693d26);
  b.box(0, 1.04, 0, 2.47, 0.16, 1.71, 0x4b3025);
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      b.stem([x * 1.16, 1, z * 0.74], [x * 1.39, 2.4, z * 0.86], 0.056, 0.037, iron);
  return b.join();
}

function roadsterBody() {
  const vertices: number[] = [],
    indices: number[] = [];
  for (const [i, [z, w, y]] of [
    [-2.15, 0.72, 0.62],
    [-1.81, 0.92, 0.81],
    [-0.74, 0.96, 0.88],
    [0.4, 0.94, 0.83],
    [1.55, 0.92, 0.84],
    [2.06, 0.8, 0.71],
  ].entries()) {
    for (const [x, up] of [
      [-w! * 0.84, 0.33],
      [-w!, y! - 0.13],
      [-w! * 0.85, y!],
      [w! * 0.85, y!],
      [w!, y! - 0.13],
      [w! * 0.84, 0.33],
    ])
      vertices.push(x!, up!, z!);
    if (i)
      for (let j = 0; j < 6; j++) {
        const a = (i - 1) * 6 + j,
          b = (i - 1) * 6 + ((j + 1) % 6);
        indices.push(a, a + 6, b + 6, a, b + 6, b);
      }
  }
  for (let j = 1; j < 5; j++) indices.push(0, j, j + 1, 30, 31 + j, 30 + j);
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function roadster() {
  const b = new Parts();
  const green = 0x216858,
    chrome = 0xbbc6bd,
    tyre = 0x292425;
  b.add(roadsterBody(), green, 0, 0, 0);
  b.ellipsoid(0, 0.009, 0.12, 1.08, 0.018, 2.14, 0x332f2b);
  b.box(0, 0.88, 0.2, 1.56, 0.07, 1.19, tyre);
  for (const x of [-0.47, 0.47]) {
    b.ellipsoid(x, 1.02, 0.45, 0.28, 0.28, 0.18, 0x945c42);
    b.ellipsoid(x, 1.24, 0.53, 0.18, 0.14, 0.12, 0x643822);
  }
  b.ellipsoid(-0.45, 1.38, 0.31, 0.123, 0.152, 0.124, 0xad8066);
  b.ellipsoid(-0.45, 1.47, 0.31, 0.127, 0.096, 0.13, tyre);
  b.add(new BoxGeometry(1.59, 0.53, 0.06).rotateX(-0.39), 0x83afba, 0, 1.09, -0.53);
  b.box(0, 1.34, -0.43, 1.66, 0.043, 0.061, chrome);
  for (const x of [-1, 1]) {
    b.stem([x * 0.79, 0.85, -0.64], [x * 0.78, 1.33, -0.43], 0.031, 0.044, chrome);
    b.ellipsoid(x * 0.96, 0.96, -0.53, 0.13, 0.076, 0.082, green);
    for (const z of [-1.28, 1.29]) {
      b.stem([x * 0.72, 0.36, z], [x * 0.96, 0.36, z], 0.36, 0.36, tyre, 16);
      b.stem([x * 0.96, 0.36, z], [x * 0.97, 0.36, z], 0.21, 0.21, chrome, 14);
    }
    b.box(x * 0.61, 0.64, -2.14, 0.37, 0.13, 0.05, 0xe4be82);
    b.box(x * 0.59, 0.62, 2.07, 0.4, 0.16, 0.05, 0xfa2423);
    b.box(x * 0.72, 0.62, 2.1, 0.11, 0.16, 0.035, 0xff8b19);
    b.stem([x * 0.55, 0.35, 2.04], [x * 0.55, 0.35, 2.22], 0.049, 0.05, chrome, 12);
  }
  b.box(0, 0.415, 2.07, 1.47, 0.061, 0.1, chrome);
  b.box(0, 0.604, 2.076, 0.39, 0.181, 0.02, ivory);
  return b.join();
}
