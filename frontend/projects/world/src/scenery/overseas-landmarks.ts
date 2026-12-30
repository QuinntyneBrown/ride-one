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

/** Road tyres and a novelty locomotive cab on the restored walking trail. */
export function pigeonKeyExpress() {
  const body = new Parts();
  const chrome = 0xb8ced2;
  function axle(x: number, z: number) {
    body.stem([x - 0.16, 0.395, z], [x + 0.16, 0.395, z], 0.394, 0.394, tyre, 12);
    body.stem([x - 0.17, 0.395, z], [x + 0.17, 0.395, z], 0.224, 0.224, chrome, 10);
    body.stem([x - 0.185, 0.395, z], [x + 0.185, 0.395, z], 0.106, 0.106, tyre, 8);
  }
  function canopy(z: number, d: number) {
    body.ellipsoid(0, 2.84, z, 1.44, 0.25, d * 0.63, blue);
    body.box(0, 2.78, z, 2.73, 0.147, d, blue);
    for (const s of [-1, 1]) body.box(s * 1.34, 2.68, z, 0.085, 0.105, d, chrome);
  }
  body.box(0, 0.67, 0, 2.23, 0.36, 5.63, blue);
  body.box(0, 1.73, -1.26, 2.38, 1.99, 2.36, gold);
  body.box(0, 2.02, -1.26, 2.42, 1.03, 2.43, glass);
  body.stem([0, 1.51, -0.19], [0, 1.51, 2.41], 0.766, 0.766, blue, 20);
  for (const z of [0.21, 1.12, 2.33])
    body.stem([0, 1.51, z], [0, 1.51, z + 0.094], 0.81, 0.81, gold, 20);
  body.stem([0, 1.51, 2.39], [0, 1.51, 2.57], 0.68, 0.68, ivory, 20);
  for (let i = -5; i <= 5; i++)
    body.box(i * 0.107, 1.51, 2.583, 0.045, 2 * Math.sqrt(0.438 - i * i * 0.0115), 0.048, tyre);
  body.stem([0, 2.1, 1.78], [0, 2.87, 1.78], 0.16, 0.3, blue, 12);
  body.stem([0, 2.78, 1.78], [0, 2.97, 1.78], 0.32, 0.37, gold, 12);
  body.stem([0, 2.1, 0.58], [0, 2.43, 0.58], 0.2, 0.11, gold, 10);
  body.box(0, 2.05, 0, 0.086, 1.54, 0.12, gold);
  canopy(-1.25, 2.71);
  for (const s of [-1, 1]) {
    body.box(1.15 * s, 2.06, -0.11, 0.13, 1.62, 0.12, gold);
    body.box(1.15 * s, 2.06, -2.4, 0.13, 1.62, 0.12, gold);
    axle(s * 0.92, 1.62);
    axle(s * 0.92, -1.65);
    body.box(s * 0.92, 1.05, 1.63, 0.58, 0.19, 2.34, blue);
    body.ellipsoid(s * 0.88, 1.24, 2.63, 0.185, 0.185, 0.12, ivory);
  }
  body.box(0, 0.44, 2.83, 2.38, 0.24, 0.22, tyre);
  for (const centre of [-6.02, -12.48]) {
    body.box(0, 0.47, centre + 3.22, 0.28, 0.19, 1.2, tyre);
    body.box(0, 0.67, centre, 2.42, 0.29, 5.77, blue);
    canopy(centre, 5.94);
    for (const s of [-1, 1]) {
      const x = 1.16 * s;
      axle(s * 0.94, centre - 1.72);
      axle(s * 0.94, centre + 1.72);
      for (const y of [0.83, 1.58]) body.box(x, y, centre, 0.081, 0.088, 5.77, gold);
      for (let i = 0; i <= 24; i++) {
        const z = centre + (i - 12) * 0.237;
        body.box(x, 1.21, z, 0.07, 0.71, 0.053, gold);
        if (i % 4 === 0) body.box(x, 1.79, z, 0.078, 1.88, 0.099, blue);
      }
    }
    for (let j = 0; j < 6; j++) {
      const z = centre + (j - 2.5) * 0.953;
      body.box(0, 1.14, z, 2.16, 0.12, 0.67, ivory);
      body.box(0, 1.37, z - 0.3, 2.16, 0.58, 0.09, gold);
      for (let s = -1; s <= 1; s++) {
        if ((j + s) % 3 === 0) continue;
        const x = s * 0.63;
        body.ellipsoid(
          x,
          1.62,
          z,
          0.24,
          0.41,
          0.23,
          [0x18867d, 0xe56339, 0xf3e3c1][(j + s + 1) % 3]!,
        );
        body.ellipsoid(x, 2.08, z, 0.174, 0.202, 0.177, 0x995937);
        if (j % 2 === 0) body.ellipsoid(x, 2.22, z, 0.23, 0.082, 0.26, ivory);
      }
    }
  }
  return body.join();
}

/** A tapered trunk and tilted branch sprays. The two windward limbs are much shorter. */
export function fred() {
  const b = new Parts();
  const bark = 0x744332;
  const root: Spot = [0, 0, 0];
  const fork: Spot = [0.12, 2.6, -0.32];
  b.stem(root, fork, 0.41, 0.32, bark, 8);
  for (let j = 0; j < 4; j++) {
    const [x, y, z] = [
      [1.7, 11.8, 1.51],
      [-1.85, 10.04, -4.86],
      [0.9, 8.22, 5.41],
      [-2.08, 6.21, -5.6],
    ][j]!;
    const tip: Spot = [x!, y!, z!];
    b.stem(fork, tip, 0.24, 0.034, bark, 7);
    for (let i = 0; i < 16; i++) {
      const t = 0.22 + (0.78 * i) / 16;
      const angle = i * 2.4 + j * 0.731;
      const size = (2.54 - 1.14 * t) * (0.92 + 0.18 * Math.cos(i));
      const from: Spot = [
        fork[0] + (tip[0] - fork[0]) * t,
        fork[1] + (tip[1] - fork[1]) * t,
        fork[2] + (tip[2] - fork[2]) * t,
      ];
      const to: Spot = [
        from[0] + size * Math.cos(angle),
        from[1] + 1.34,
        from[2] + size * Math.sin(angle) - 0.7,
      ];
      b.stem(from, to, 0.084, 0.021, bark, 5);
      for (let k = 0; k < 6; k++) {
        const a = angle + k * 2.73;
        const base: Spot = [
          to[0] - 0.31 * Math.cos(angle),
          to[1] - 0.42,
          to[2] - 0.34 * Math.sin(angle),
        ];
        const end: Spot = [
          to[0] + Math.cos(a) * 0.91,
          to[1] + 0.92 + 1.2 * Math.sin(a * 0.55),
          to[2] + Math.sin(a) * 1.21 - 0.87,
        ];
        b.stem(
          base,
          end,
          0.61,
          0.075,
          [0x23573e, 0x426830, 0x678338, 0x30582f][(i + j + k) % 4]!,
          5,
        );
      }
    }
  }
  return b.join();
}

/** Centre console, paired outboards and a broken trail of foam trailing aft. Bow is at -Z. */
export function launch() {
  const boat = new Parts();
  const stations = [
    [4.9, 1.75, 0.98],
    [1.2, 1.89, 1.03],
    [-2.05, 1.64, 1.21],
    [-4.11, 1.08, 1.56],
    [-5.08, 0.08, 1.8],
  ] as const;
  for (const sign of [-1, 1]) {
    for (let i = 1; i < stations.length; i++) {
      const [z, r, h] = stations[i - 1]!,
        [v, w, u] = stations[i]!;
      const a = r * sign,
        d = w * sign;
      boat.sheet(
        0x176aa0,
        [a * 0.76, 0.05, z],
        [d * 0.76, 0.05, v],
        [d, u - 0.31, v],
        [a, h - 0.31, z],
      );
      boat.sheet(ivory, [a, h - 0.31, z], [d, u - 0.31, v], [d, u, v], [a, h, z]);
      boat.sheet(0xd3d3be, [a, h, z], [d, u, v], [0, u, v], [0, h, z]);
    }
    boat.box(sign * 0.57, 0.89, 5.25, 0.72, 1.39, 0.89, tyre);
    boat.ellipsoid(sign * 0.57, 1.48, 5.28, 0.35, 0.28, 0.49, glass);
    for (const z of [-1.54, 0.52]) {
      boat.stem([sign * 0.89, 1, z], [sign * 0.89, 3.08, z], 0.049, 0.049, ivory);
    }
    for (let i = 0; i < 3; i++) {
      boat.stem(
        [sign * (0.4 + 0.27 * i), 3.14, 0.81],
        [sign * (0.5 + 0.36 * i), 4.86, 1.76],
        0.036,
        0.02,
        tyre,
      );
    }
    for (let i = 0; i < 6; i++) {
      const z = 5.19 + i * 6.16;
      const x = sign * (0.98 + i * 0.91);
      const w = sign * (1.34 - 0.17 * i);
      boat.sheet(
        0xdafffc,
        [x, 0.055, z],
        [x + w, 0.07, z + 0.67],
        [x + w + sign * 0.48, 0.05, z + 3.67],
        [x + sign * 0.58, 0.08, z + 6],
      );
      boat.sheet(
        0x8be0df,
        [x - w, 0.04, z - 0.79],
        [x, 0.04, z],
        [x + sign * 0.52, 0.042, z + 6],
        [x - w * 0.62, 0.04, z + 5.5],
      );
    }
  }
  boat.box(0, 0.69, 4.88, 3.45, 0.76, 0.13, ivory);
  boat.box(0, 1.48, -0.54, 1.51, 0.91, 1.99, ivory);
  boat.box(0, 2.16, -1.28, 1.73, 0.78, 0.19, glass);
  boat.box(0, 3.02, -0.4, 2.57, 0.18, 2.88, ivory);
  boat.box(0, 3.18, -0.4, 2.48, 0.18, 2.79, 0x19588e);
  boat.ellipsoid(0.51, 2.52, 0.03, 0.19, 0.24, 0.22, 0xc48b6b);
  boat.box(0.51, 1.96, 0.03, 0.5, 0.75, 0.42, 0xd55037);
  return boat.join();
}

export function pelicanBody() {
  const b = new Parts();
  b.ellipsoid(0, 0, 0, 0.176, 0.194, 0.466, 0x7a644e);
  b.ellipsoid(0, 0.094, -0.23, 0.145, 0.189, 0.235, ivory);
  b.ellipsoid(0, 0.234, -0.3, 0.108, 0.121, 0.144, 0xe8bd76);
  b.stem([0, 0.186, -0.34], [0, 0.142, -0.92], 0.074, 0.023, 0xb8884b);
  b.sheet(
    0x695549,
    [-0.142, 0, 0.23],
    [0.142, 0, 0.23],
    [0.183, 0.015, 0.58],
    [-0.183, 0.015, 0.58],
  );
  return b.join();
}

export function pelicanWing() {
  const b = new Parts();
  b.sheet(0x897561, [0.02, 0, -0.1], [0.58, 0.136, -0.236], [0.7, 0.107, 0.176], [0, 0, 0.23]);
  for (let i = 0; i < 6; i++) {
    const z = i * 0.067 - 0.237;
    b.sheet(
      0x473f38,
      [0.56, 0.118, z],
      [1.21 - i * i * 0.008, 0.027, z + i * 0.046],
      [1.07 - i * i * 0.006, 0.028, z + i * 0.046 + 0.041],
      [0.56, 0.117, z + 0.119],
    );
  }
  return b.join();
}

export function rod() {
  const b = new Parts();
  b.stem([-0.18, -0.13, 0], [3.48, 1.72, 0], 0.055, 0.021, tyre);
  b.ellipsoid(-0.08, 0.08, 0, 0.109, 0.126, 0.122, gold);
  return b.join();
}

export function shade() {
  const b = new Parts();
  for (let j = 0; j < 12; j++) {
    const t = (j * Math.PI) / 6,
      next = ((j + 1) * Math.PI) / 6;
    const arc = (r: number, a: number, y: number): Spot => [r * Math.cos(a), y, r * Math.sin(a)];
    const c = [0xe04823, ivory, 0xdb8821, 0x10949a][j % 4]!;
    b.sheet(
      c,
      arc(0.035, t, 0.82),
      arc(0.035, next, 0.82),
      arc(2.07, next, 0.15),
      arc(2.07, t, 0.15),
    );
    b.sheet(
      c,
      arc(2.07, t, 0.15),
      arc(2.07, next, 0.15),
      arc(2.07, next, -0.12),
      arc(2.07, t, -0.12),
    );
  }
  return b.join();
}
