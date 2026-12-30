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
const ivory = 0xfff3d8,
  tyre = 0x151f30,
  glass = 0x274464,
  blue = 0x0845af,
  gold = 0xffb508;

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

/** White and blue Route 67. The driver faces +Z, toward the rider. */
export function hentona() {
  const b = new Parts();
  const chrome = 0xb6c6cb,
    enamel = 0xfffcf6,
    black = 0x142638;
  b.ellipsoid(0.276, 0.012, -0.165, 1.58, 0.021, 5.33, 0x393937);
  b.ellipsoid(0, 0.019, 0, 1.13, 0.025, 4.66, 0x1e232a);
  b.box(0, 1.65, 0, 2.44, 2.38, 9.28, enamel);
  b.box(0, 1.96, 0, 2.47, 1.21, 9.3, black);
  b.box(0, 2.88, -0.73, 1.95, 0.21, 5.67, chrome);
  b.box(0, 0.53, 0, 2.49, 0.31, 9.4, tyre);
  b.box(0, 1.05, 0, 2.48, 0.21, 9.33, 0x018add);
  b.box(0, 0.82, 0, 2.49, 0.14, 9.34, blue);
  for (const sign of [-1, 1]) {
    const x = 1.24 * sign;
    for (let j = 0; j < 7; j++) {
      b.box(x, 1.97, 3.96 - 1.328 * j, 0.02, 1.04, 1.21, glass);
      b.box(x, 2.32, 3.96 - 1.328 * j, 0.03, 0.21, 1.2, 0x62859c);
    }
    for (const z of [-2.68, 2.87]) {
      b.stem([x * 0.72, 0.45, z], [x, 0.45, z], 0.45, 0.45, tyre, 14);
      b.stem([x, 0.45, z], [x * 1.02, 0.45, z], 0.24, 0.24, chrome, 12);
      b.stem([x * 1.02, 0.45, z], [x * 1.03, 0.45, z], 0.09, 0.09, tyre);
    }
    b.box(sign * 0.603, 1.99, 4.66, 1.124, 1.07, 0.027, glass);
    b.box(sign * 0.603, 2.32, 4.68, 1.12, 0.32, 0.018, 0x638ba8);
    b.stem([sign * 0.37, 1.49, 4.71], [sign * 0.85, 1.82, 4.71], 0.02, 0.019, black);
    b.stem([sign * 1.04, 2.56, 4.55], [sign * 1.52, 2.56, 4.87], 0.028, 0.028, black);
    b.box(sign * 1.52, 2.34, 4.87, 0.18, 0.44, 0.16, tyre);
    b.box(sign * 0.92, 0.92, 4.704, 0.49, 0.29, 0.04, black);
    for (const dx of [-0.11, 0.11]) b.box(sign * 0.92 + dx, 0.932, 4.73, 0.18, 0.16, 0.04, ivory);
    b.box(sign * 0.89, 0.56, 4.72, 0.21, 0.09, 0.06, gold);
  }
  // A sloping stripe wraps the windscreen at the boarding door.
  for (let j = 0; j < 3; j++) {
    const z = 1.63 - 0.45 * j;
    b.sheet(
      j === 0 ? blue : 0x00a6e2,
      [-1.26, 0.72, z],
      [-1.26, 0.72, z + 0.23],
      [-1.26, 1.49, z + 1.46],
      [-1.26, 1.49, z + 1.23],
    );
  }
  b.box(0, 2.69, 4.65, 1.88, 0.25, 0.075, black);
  b.box(0, 0.54, 4.72, 0.39, 0.19, 0.04, 0x077259);
  for (let i = 0; i < 4; i++) b.box(0, 1.16 - 0.092 * i, 4.705, 0.82, 0.045, 0.05, black);
  return b.join();
}

/** One formed hull per boat. Rails follow the narrowing bow. */
function hull(b: Parts, halfBeam: number, halfLength: number, freeboard: number) {
  const ring = (angle: number, r: number, h: number): Spot => [
    halfBeam * r * Math.sin(angle),
    freeboard * h,
    halfLength * r * Math.cos(angle),
  ];
  for (let i = 0; i < 18; i++) {
    const a = (i * Math.PI) / 9,
      c = a + Math.PI / 9;
    for (const [lo, hi, base, top, tint] of [
      [0.82, 0.98, -0.22, 0.45, 0x00a3b1],
      [0.98, 1, 0.45, 0.72, ivory],
      [1, 1, 0.72, 0.85, blue],
      [1, 1, 0.85, 1, ivory],
    ] as const)
      b.sheet(tint, ring(a, lo, base), ring(c, lo, base), ring(c, hi, top), ring(a, hi, top));
    b.sheet(0xe2f0f3, ring(a, 1, 1), ring(c, 1, 1), [0, freeboard, 0], [0, freeboard, 0]);
    if (halfBeam > 2) {
      b.stem(ring(a, 0.94, 1), ring(a, 0.94, 1.53), 0.034, 0.034, ivory);
      b.stem(ring(a, 0.94, 1.53), ring(c, 0.94, 1.53), 0.047, 0.047, ivory);
    }
  }
}

export function bridgeLaunch() {
  const b = new Parts();
  hull(b, 1.52, 4.74, 0.87);
  b.box(0, 1.04, -0.51, 1.93, 0.35, 4.78, 0x427890);
  b.box(0, 1.03, -4.53, 0.86, 1.26, 0.61, tyre);
  for (const x of [-1, 1])
    for (const z of [-3, -0.58, 2.4]) b.stem([x, 0.85, z], [x, 2.6, z], 0.04, 0.04, ivory);
  b.box(0, 2.6, -0.25, 2.64, 0.26, 6.27, blue);
  b.box(0, 1.56, 2.36, 1.86, 0.85, 0.21, glass);
  b.box(0, 1.78, 2.49, 1.77, 0.29, 0.05, 0x648cb1);
  b.box(0.61, 1.35, -2.14, 0.14, 0.58, 2.71, ivory);
  for (const z of [-2.26, -0.71, 0.96]) b.box(0, 1.18, z, 1.93, 0.29, 0.41, ivory);
  b.box(0, 2.78, -0.25, 2.43, 0.11, 6.12, 0x0875db);
  b.stem([0.75, 2.69, -1.78], [0.75, 3.91, -1.78], 0.036, 0.029, tyre);
  b.sheet(tyre, [0.75, 3.91, -1.78], [0.75, 3.84, -2.49], [0.75, 3.75, -2.49], [0.75, 3.72, -1.78]);
  b.sheet(
    ivory,
    [0.75, 3.72, -1.78],
    [0.75, 3.75, -2.49],
    [0.75, 3.67, -2.49],
    [0.75, 3.54, -1.78],
  );
  return b.join();
}

export function glassBoat() {
  const b = new Parts();
  hull(b, 2.5, 6.725, 1.58);
  b.box(0, 1.82, -1.47, 2.54, 0.57, 5.31, ivory);
  for (const x of [-1, 1]) {
    b.stem([x, 1.92, -3.9], [x, 3.14, -4.72], 0.24, 0.12, ivory);
    b.stem([x * 0.8, 2.9, 1.13], [x * 0.8, 4.43, 1.1], 0.051, 0.049, ivory);
  }
  // Raked blue bands on the forward conning tower.
  b.stem([0, 1.38, 3.1], [0, 3.65, 2.35], 1.5, 1.14, ivory, 12);
  b.stem([0, 2.71, 2.67], [0, 2.98, 2.58], 1.32, 1.28, blue, 12);
  b.stem([0, 3.14, 2.51], [0, 3.39, 2.42], 1.25, 1.2, 0x0091bf, 12);
  b.box(0, 4.4, 1.07, 2.76, 0.17, 2.86, ivory);
  b.stem([0.52, 4.42, 0.5], [0.52, 5.81, 0.5], 0.048, 0.044, tyre);
  return b.join();
}

export function trike() {
  const b = new Parts();
  b.box(0, 0.86, 0, 1.28, 0.19, 0.93, 0xffd021);
  b.box(0, 1.23, -0.41, 1.28, 0.67, 0.14, 0xf5780f);
  for (const x of [-0.68, 0.68]) {
    b.stem([x, 0.42, 0], [x * 0.35, 0.42, 1.62], 0.064, 0.064, ivory);
    b.stem([x, 0.42, 0], [x, 0.84, 0], 0.065, 0.065, ivory);
  }
  b.stem([-0.26, 0.42, 1.62], [0.26, 0.42, 1.62], 0.55, 0.55, 0xffb01a, 14);
  b.stem([0, 0.42, 1.62], [0, 1.48, 1.17], 0.055, 0.055, ivory);
  b.box(0, 1.48, 1.17, 1, 0.075, 0.075, tyre);
  return b.join();
}

export function paddleWheel() {
  const b = new Parts();
  for (const side of [-1, 1]) {
    const x = side * 0.93;
    b.stem([x - 0.21, 0, 0], [x + 0.21, 0, 0], 0.57, 0.57, 0xff6905, 12);
    b.stem([x - 0.23, 0, 0], [x + 0.23, 0, 0], 0.28, 0.28, 0xffbd16, 12);
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6;
      b.box(x, 0.57 * Math.sin(a), 0.57 * Math.cos(a), 0.45, 0.169, 0.169, 0xff9b05);
    }
  }
  return b.join();
}

/** A hanging nobori with white motifs and a contrasting golden border. */
export function nobori() {
  const b = new Parts();
  for (const sign of [-1, 1]) {
    b.box(0, sign * 1.17, 0.412, 0.036, 0.091, 0.825, gold);
    for (const y of [-0.865, -0.28, 0.28, 0.865])
      b.box(sign * 0.021, y, 0, 0.03, 0.096, 0.194, ivory);
  }
  return b.join();
}
