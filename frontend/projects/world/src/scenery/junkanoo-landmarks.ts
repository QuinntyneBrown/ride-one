import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  DoubleSide,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three/webgpu';

import type { Course, CoursePlace } from './course';

// Local coordinates for the moving groups. At heading zero +X is to the rider’s
// right, Y is up and -Z runs along the road. Bake soft shading into each batch.
type Spot = [number, number, number];
const ivory = 0xffefc9;
const coal = 0x191e24;
const gold = 0xffba22;
const yellow = 0xffd328;
const skin = 0x94472f;
const brass = 0xffdc5e;
const blue = 0x1d7dff;
const teal = 0x14ced2;

interface Papers {
  face: number;
  edge: number;
  shadow: number;
}
const coral = { face: 0xff476a, edge: gold, shadow: 0x73104a };
const sea = { face: 0x00bbde, edge: 0xbaf442, shadow: 0x1b397a };
const orchid = { face: 0xdb1bdf, edge: 0x24f794, shadow: 0x6e22ae };

export const GROUPS = [
  { at: 2310, name: 'VALLEY BOYS', ink: '#f1a424', field: '#4e242d', paper: coral },
  { at: 4760, name: 'SAXONS', ink: '#91edda', field: '#3e315c', paper: sea },
  { at: 9480, name: 'ROOTS', ink: '#ffbee9', field: '#512954', paper: orchid },
] as const;

class Parts {
  private readonly parts: BufferGeometry[] = [];

  add(shape: BufferGeometry, tint: number, x: number, y: number, z: number) {
    const normal = shape.getAttribute('normal');
    const paint = new Float32Array(normal.count * 3);
    const c = new Color(tint);
    for (let i = 0; i < normal.count; i++) {
      const light = 0.58 + normal.getY(i) * 0.29 + normal.getZ(i) * 0.12 - normal.getX(i) * 0.19;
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
    this.add(new SphereGeometry(1, 8, 5).scale(w, h, d), tint, x, y, z);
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

  ring(x: number, y: number, z: number, r: number, wire: number, c: number) {
    this.add(new TorusGeometry(r, wire, 5, 24), c, x, y, z);
  }

  join() {
    const shape = mergeGeometries(this.parts);
    for (const item of this.parts) item.dispose();
    return shape;
  }
}

/** One folded panel. The ridge projects forward and narrow rectangles
 * of fringe break up the silhouette beyond its contrasting outline. */
function plume(
  p: Parts,
  colours: Papers,
  base: Spot,
  angle: number,
  length: number,
  width: number,
) {
  const point = (x: number, y: number, z: number): Spot => [
    base[0] + x * width * Math.cos(angle) + y * length * Math.sin(angle),
    base[1] - x * width * Math.sin(angle) + y * length * Math.cos(angle),
    base[2] + z,
  ];
  p.sheet(
    colours.shadow,
    point(0, 0, -0.01),
    point(1, 0.55, -0.01),
    point(0, 1, -0.01),
    point(-1, 0.55, -0.01),
  );
  for (const sign of [-1, 1]) {
    p.sheet(
      sign === 1 ? colours.face : colours.edge,
      point(0, 0.04, 0.02),
      point(sign * 0.87, 0.54, 0.02),
      point(0, 0.98, 0.02),
      point(0, 0.51, 0.09),
    );
    for (let i = 0; i < 6; i++) {
      const a = i / 6,
        b = a + 0.118;
      const crest = (t: number, out: number) =>
        point(sign * (1 - t + out), 0.55 + 0.45 * t + out * 0.35, 0.021);
      const span = 0.093 + 0.073 * (i % 2);
      p.sheet(
        i % 2 ? ivory : colours.edge,
        crest(a, -0.054),
        crest(b, -0.054),
        crest(b, span),
        crest(a, span),
      );
    }
  }
  const center = point(0, 0.58, 0.105);
  p.ellipsoid(...center, width * 0.21, width * 0.21, 0.039, ivory);
  p.ellipsoid(
    center[0],
    center[1],
    center[2] + 0.021,
    width * 0.125,
    width * 0.125,
    0.039,
    colours.shadow,
  );
}

function mask(body: Parts, colors: Papers) {
  body.stem([0, 1.38, 0], [0, 1.58, 0], 0.097, 0.089, skin);
  body.ellipsoid(0, 1.63, 0, 0.147, 0.195, 0.144, skin);
  body.ellipsoid(0, 1.728, -0.022, 0.161, 0.168, 0.155, coal);
  body.ellipsoid(0, 1.588, 0.15, 0.037, 0.04, 0.029, skin);
  body.ellipsoid(0, 1.525, 0.12, 0.05, 0.017, 0.025, ivory);
  for (const side of [-1, 1]) {
    body.ellipsoid(side * 0.074, 1.65, 0.124, 0.104, 0.084, 0.034, colors.shadow);
    body.ring(side * 0.074, 1.65, 0.164, 0.069, 0.018, colors.edge);
    body.ellipsoid(side * 0.074, 1.65, 0.173, 0.046, 0.027, 0.012, coal);
    body.ellipsoid(side * 0.063, 1.66, 0.184, 0.009, 0.009, 0.006, ivory);
    body.ellipsoid(side * 0.17, 1.585, 0.03, 0.036, 0.081, 0.036, gold);
  }
  body.stem([0, 1.724, 0], [0, 1.838, 0], 0.215, 0.153, colors.face, 14);
  for (let i = -2; i <= 2; i++)
    plume(body, colors, [0.046 * i, 1.754, 0.043], i * 0.44, 0.4 - Math.abs(i) * 0.065, 0.09);
}

function dancerBody(colors: Papers) {
  const b = new Parts();
  // Layer the ruff over fitted shoulders and the band of the skirt.
  b.stem([0, 0.89, 0], [0, 1.41, 0], 0.165, 0.238, colors.shadow, 12);
  b.stem([0, 0.914, 0], [0, 1.04, 0], 0.22, 0.206, gold, 12);
  b.stem([0, 1.308, 0], [0, 1.438, 0], 0.33, 0.14, colors.face, 16);
  b.stem([0, 1.287, 0], [0, 1.313, 0], 0.338, 0.33, colors.edge, 16);
  for (let j = 0; j < 3; j++) {
    const r = 0.26 + j * 0.097,
      y = 0.98 - j * 0.126;
    for (let i = 0; i < 16; i++) {
      const hem = (n: number, level: number): Spot => {
        const a = ((n + j * 0.5) * Math.PI) / 8;
        const w = r + level * 0.137;
        return [w * Math.cos(a), y - level * (0.163 + 0.018 * (n % 2)), w * Math.sin(a)];
      };
      b.sheet(
        (i + j) % 2 ? colors.face : colors.edge,
        hem(i, 0),
        hem(i + 1, 0),
        hem(i + 1, 1),
        hem(i, 1),
      );
      b.sheet(ivory, hem(i, 0.96), hem(i + 1, 0.96), hem(i + 1, 1.12), hem(i, 1.12));
    }
  }
  mask(b, colors);
  for (const sign of [-1, 1]) {
    b.stem([sign * 0.19, 1.37, 0], [sign * 0.46, 1.22, 0.09], 0.095, 0.068, colors.face);
    b.stem([sign * 0.46, 1.22, 0.09], [sign * 0.68, 1.47, 0.18], 0.074, 0.053, skin);
    b.stem([sign * 0.575, 1.35, 0.14], [sign * 0.66, 1.44, 0.18], 0.107, 0.11, ivory);
    b.ellipsoid(sign * 0.68, 1.49, 0.18, 0.073, 0.103, 0.06, skin);
  }
  return b;
}

function lead(colors: Papers, troupe: (typeof GROUPS)[number]['name']) {
  const b = dancerBody(colors);
  // Shoulder rails carry the layered paper framework.
  for (const s of [-1, 1]) {
    b.stem([s * 0.16, 1.31, -0.14], [s * 0.74, 2.37, -0.32], 0.063, 0.049, colors.edge);
    b.ellipsoid(s * 0.19, 0.072, 0.093, 0.111, 0.078, 0.212, ivory);
    b.stem([s * 0.19, 0.102, 0], [s * 0.158, 0.89, 0], 0.085, 0.12, colors.shadow);
    b.stem([s * 0.19, 0.149, 0], [s * 0.177, 0.365, 0], 0.154, 0.113, colors.edge);
  }
  if (troupe === 'SAXONS') {
    // Saxons. Stacked chevrons climb the middle. Curved side pieces
    // echo the flare of the trombone and stay open above the shoulders.
    for (const sign of [-1, 1]) {
      for (let j = 0; j < 5; j++) {
        const x = 0.42 + j * 0.22,
          y = 1.78 + j * 0.22;
        b.stem([sign * x, y, -0.27], [sign * (x + 0.231), y + 0.231, -0.27], 0.041, 0.053, gold);
        plume(b, colors, [sign * x, y, -0.29], sign * (1.77 - 0.53 * j), 0.52 + j * 0.164, 0.18);
      }
    }
    for (let j = 0; j < 6; j++) {
      const y = 2.3 + j * 0.38;
      const width = 0.788 - 0.09 * j;
      for (const s of [-1, 1]) {
        const col = j % 2 ? colors.shadow : colors.edge;
        b.sheet(
          col,
          [0, y, -0.25],
          [s * width, y + 0.31, -0.21],
          [s * width, y + 0.54, -0.24],
          [0, y + 0.305, -0.04],
        );
        b.stem([0, y, -0.198], [s * width, y + 0.31, -0.164], 0.019, 0.017, ivory);
      }
      b.ellipsoid(0, y + 0.165, -0.056, 0.102, 0.117, 0.055, j % 2 ? gold : colors.face);
    }
    plume(b, colors, [0, 4.33, -0.2], 0, 0.855, 0.221);
    return b;
  }
  if (troupe === 'ROOTS') {
    // Roots. Two cutout wings behind the dancer and two smaller
    // diagonals on the hips. Keep daylight inside the hoops.
    for (const sign of [-1, 1]) {
      const x = sign * 0.701;
      b.ring(x, 2.719, -0.338, 0.723, 0.081, colors.shadow);
      b.ring(x, 2.719, -0.339, 0.609, 0.041, colors.edge);
      for (let j = 0; j < 10; j++) {
        const angle = sign * (j * 0.367 - 1.033);
        const w = Math.sin(angle) * 0.654,
          h = Math.cos(angle) * 0.654;
        plume(b, colors, [x + w, 2.719 + h, -0.318], angle, 1.28 - 0.1 * j, 0.14);
        b.ellipsoid(x + w, 2.719 + h, -0.208, 0.071, 0.071, 0.049, ivory);
      }
      for (let j = 0; j < 4; j++)
        plume(
          b,
          colors,
          [sign * 0.43, 1.18, -0.29],
          sign * (1.53 + j * 0.37),
          1.12 - j * 0.14,
          0.19,
        );
      plume(b, colors, [x, 2.145, -0.41], sign * 0.16, 1.21, 0.228);
    }
    return b;
  }
  // Valley Boys. A single scalloped wheel supports the moving petals.
  b.ring(0, 2.69, -0.31, 0.91, 0.058, gold);
  b.ring(0, 2.69, -0.31, 1.08, 0.046, colors.shadow);
  b.ring(0, 2.69, -0.31, 0.825, 0.031, ivory);
  for (let i = -10; i <= 10; i++) {
    const a = i * 0.222;
    const outside = Math.cos(a);
    const height = 0.78 + 0.26 * Math.cos(i * 1.55);
    const x = Math.sin(a),
      y = outside;
    plume(b, colors, [x * 0.85, 2.69 + y * 0.85, -0.29], a, height, 0.164);
    if (i % 2 === 0)
      b.stem([0.53 * x, 2.69 + 0.53 * y, -0.34], [x, 2.69 + y, -0.34], 0.025, 0.051, colors.edge);
    b.ellipsoid(
      x * 0.816,
      2.69 + y * 0.816,
      -0.224,
      0.085,
      0.085,
      0.059,
      i % 2 ? ivory : colors.face,
    );
  }
  b.ring(0, 2.69, -0.32, 0.53, 0.045, colors.edge);
  for (let i = 0; i < 8; i++) plume(b, colors, [0, 2.69, -0.288], (i * Math.PI) / 4, 0.58, 0.151);
  return b;
}

function petal() {
  const p = new Parts();
  for (let i = -2; i <= 2; i++)
    plume(p, i % 2 ? coral : sea, [0, 0, 0], i * 0.258, 1.29 - 0.088 * Math.abs(i), 0.187);
  p.ring(0, 0, 0.017, 0.15, 0.047, gold);
  return p;
}

function foldingFan() {
  const p = new Parts();
  for (let i = 0; i < 16; i++) {
    const spoke = (j: number, r: number): Spot => {
      const a = (j - 8) * 0.148;
      return [Math.sin(a) * r, Math.cos(a) * r, 0.041 * (j % 2)];
    };
    p.sheet(
      i % 2 ? blue : 0x184ac8,
      spoke(i, 0.077),
      spoke(i, 0.621),
      spoke(i + 1, 0.621),
      spoke(i + 1, 0.077),
    );
    p.sheet(
      i % 2 ? teal : ivory,
      spoke(i, 0.621),
      spoke(i, 0.695),
      spoke(i + 1, 0.695),
      spoke(i + 1, 0.621),
    );
    p.stem(spoke(i, 0), spoke(i, 0.652), 0.011, 0.007, i % 2 ? gold : ivory);
  }
  return p;
}

function spectator() {
  const p = new Parts();
  // Stand on the lowest bleacher tread, just behind the front rail.
  const shirt = 0xd34b41;
  p.stem([0, 0.953, 0], [0, 1.463, 0], 0.207, 0.256, shirt, 10);
  p.stem([0, 1.147, 0], [0, 1.208, 0], 0.234, 0.24, ivory, 10);
  p.stem([0, 1.232, 0], [0, 1.254, 0], 0.244, 0.246, gold, 10);
  p.ellipsoid(0, 1.43, 0, 0.271, 0.151, 0.229, shirt);
  p.stem([0, 1.507, 0], [0, 1.554, 0], 0.145, 0.104, ivory, 9);
  p.stem([0, 1.546, 0], [0, 1.69, 0], 0.096, 0.083, skin);
  p.ellipsoid(0, 1.746, 0, 0.149, 0.185, 0.138, skin);
  p.ellipsoid(0, 1.865, -0.015, 0.159, 0.108, 0.153, coal);
  p.ellipsoid(0, 1.894, 0, 0.167, 0.039, 0.159, teal);
  p.ellipsoid(0, 0.941, 0, 0.228, 0.186, 0.158, coal);
  for (const s of [-1, 1]) {
    const hip = 0.121 * s,
      foot = 0.206 * s;
    p.ellipsoid(s * 0.061, 1.776, 0.13, 0.054, 0.034, 0.021, coal);
    p.ellipsoid(s * 0.061 - 0.014, 1.786, 0.149, 0.018, 0.009, 0.004, ivory);
    p.ellipsoid(s * 0.147, 1.722, 0, 0.022, 0.041, 0.029, skin);
    p.stem([hip, 0.894, 0], [foot, 0.465, 0.067], 0.111, 0.078, skin);
    p.stem([hip, 0.918, 0], [s * 0.183, 0.626, 0.051], 0.131, 0.119, coal);
    p.stem([foot, 0.483, 0.067], [foot, 0.063, 0], 0.081, 0.052, skin);
    p.ellipsoid(foot, 0.077, 0.053, 0.084, 0.08, 0.169, ivory);
  }
  p.ellipsoid(0, 1.729, 0.133, 0.027, 0.032, 0.026, skin);
  p.ellipsoid(0, 1.678, 0.119, 0.046, 0.014, 0.015, ivory);
  p.stem([-0.198, 1.46, 0], [-0.33, 1.236, 0.02], 0.097, 0.071, skin);
  p.stem([-0.198, 1.466, 0], [-0.291, 1.335, 0.014], 0.112, 0.105, shirt);
  p.stem([-0.33, 1.236, 0.02], [-0.27, 1.14, 0.319], 0.074, 0.054, skin);
  p.ellipsoid(-0.263, 1.123, 0.352, 0.078, 0.063, 0.091, skin);
  p.stem([0.187, 1.48, 0], [0.363, 1.733, 0.11], 0.093, 0.069, skin);
  p.stem([0.18, 1.46, 0], [0.288, 1.612, 0.067], 0.118, 0.099, shirt);
  p.stem([0.363, 1.733, 0.11], [0.31, 2.025, 0.21], 0.069, 0.055, skin);
  p.stem([0.327, 1.919, 0.174], [0.319, 1.956, 0.186], 0.074, 0.073, gold);
  p.ellipsoid(0.31, 2.025, 0.21, 0.081, 0.084, 0.079, skin);
  return p;
}

function musician(colors: Papers) {
  const p = new Parts();
  mask(p, colors);
  p.stem([0, 0.801, 0], [0, 1.39, 0], 0.183, 0.246, colors.face, 10);
  p.stem([0, 0.936, 0], [0, 1.05, 0], 0.205, 0.222, colors.shadow, 10);
  for (const s of [-1, 1]) {
    p.stem([s * 0.127, 0.885, 0], [s * 0.195, 0.142, s * 0.082], 0.115, 0.083, colors.shadow);
    p.stem([s * 0.151, 0.621, 0], [s * 0.183, 0.47, s * 0.052], 0.122, 0.114, colors.edge);
    p.stem([s * 0.195, 0.34, s * 0.066], [s * 0.195, 0.123, s * 0.082], 0.112, 0.146, ivory);
    p.ellipsoid(s * 0.195, 0.074, s * 0.082 + 0.082, 0.108, 0.07, 0.19, ivory);
    p.ellipsoid(s * 0.237, 1.357, 0, 0.102, 0.116, 0.107, colors.edge);
  }
  return p;
}

function drummer() {
  const p = musician(sea);
  p.stem([-0.218, 1.42, 0.02], [0.183, 1.025, 0.308], 0.059, 0.058, gold);
  p.stem([-0.162, 1.38, 0.079], [0.203, 1.012, 0.356], 0.037, 0.032, coral.face);
  // Hide at the top, binding cords and an open lower drum head.
  for (let i = 0; i < 16; i++) {
    const ring = (n: number, y: number): Spot => [
      0.279 * Math.sin((n * Math.PI) / 8),
      y,
      0.427 + 0.279 * Math.cos((n * Math.PI) / 8),
    ];
    p.sheet(
      i % 2 ? 0xd3562e : 0xf37b29,
      ring(i, 0.529),
      ring(i + 1, 0.529),
      ring(i + 1, 1.067),
      ring(i, 1.067),
    );
    p.stem(ring(i, i % 2 ? 0.543 : 1.056), ring(i + 1, i % 2 ? 1.056 : 0.543), 0.011, 0.012, coal);
  }
  p.stem([0, 1.048, 0.427], [0, 1.083, 0.427], 0.289, 0.294, 0xf2cb93, 20);
  p.add(new TorusGeometry(0.293, 0.021, 5, 20).rotateX(Math.PI / 2), gold, 0, 1.054, 0.427);
  p.add(new TorusGeometry(0.28, 0.025, 5, 20).rotateX(Math.PI / 2), sea.edge, 0, 0.539, 0.427);
  for (const s of [-1, 1])
    p.stem([s * 0.234, 1.369, 0], [s * 0.347, 1.155, 0.154], 0.109, 0.073, sea.shadow);
  return p;
}

function drumArm(side: number) {
  const p = new Parts();
  p.stem([0, 0, 0], [-side * 0.16, 0, 0.237], 0.077, 0.051, skin);
  p.stem([-side * 0.091, 0, 0.132], [-side * 0.151, 0, 0.212], 0.086, 0.075, ivory);
  p.ellipsoid(-side * 0.172, 0, 0.245, 0.073, 0.04, 0.085, skin);
  for (let j = 0; j < 4; j++) {
    const w = side * (-0.16 + 0.032 * (j - 1.5));
    p.stem(
      [w, 0, 0.269],
      [w - side * 0.043, -0.016, 0.367 - 0.012 * Math.abs(j - 1)],
      0.019,
      0.014,
      skin,
    );
  }
  return p;
}

function bellPlayer() {
  const p = musician(orchid);
  for (const s of [-1, 1])
    p.stem([s * 0.217, 1.37, 0], [s * 0.34, 1.088, 0.102], 0.115, 0.081, orchid.shadow);
  return p;
}

function bells(side: number) {
  const p = new Parts();
  p.stem([0, 0, 0], [side * 0.046, 0.139, 0.223], 0.077, 0.068, orchid.face);
  p.ellipsoid(side * 0.046, 0.152, 0.259, 0.09, 0.109, 0.081, ivory);
  p.stem([-0.12, 0.162, 0.301], [0.12, 0.162, 0.301], 0.019, 0.019, 0xb9b19c);
  for (const s of [-1, 1]) {
    // Two hollow iron cups share a handle. Flare the two mouths inward.
    const lip = (x: number, y: number, top: boolean): Spot => [
      side * 0.05 +
        s * (top ? 0.107 : 0.083) -
        side * (top ? 0.083 : 0) +
        (top ? 0.093 : 0.051) * x,
      top ? 0.434 : 0.174,
      0.301 + (top ? 0.074 : 0.046) * y + (top ? 0.102 : 0),
    ];
    for (const v of [-1, 1]) {
      p.sheet(0xc6b8a8, lip(v, -1, false), lip(v, -1, true), lip(v, 1, true), lip(v, 1, false));
      p.sheet(0xeaebe4, lip(-1, v, false), lip(-1, v, true), lip(1, v, true), lip(1, v, false));
    }
    p.sheet(coal, lip(1, 1, true), lip(1, -1, true), lip(-1, -1, true), lip(-1, 1, true));
  }
  return p;
}

function trombone() {
  const p = musician(coral);
  // Bend back over one shoulder. The slide travels on the two shorter tubes.
  p.stem([-0.21, 1.388, 0], [-0.26, 1.224, 0.156], 0.084, 0.064, coral.edge);
  p.stem([-0.26, 1.224, 0.156], [0.001, 1.505, 0.289], 0.077, 0.061, skin);
  p.ellipsoid(0.001, 1.505, 0.289, 0.086, 0.12, 0.059, ivory);
  p.stem([-0.054, 1.557, 0.144], [-0.054, 1.557, 0.763], 0.026, 0.019, brass);
  p.stem([-0.054, 1.438, 0.273], [-0.054, 1.438, 0.763], 0.018, 0.018, brass);
  p.stem([-0.054, 1.431, 0.32], [-0.054, 1.562, 0.32], 0.02, 0.019, brass);
  p.stem([-0.054, 1.438, 0.278], [0.256, 1.624, 0.278], 0.017, 0.023, gold);
  p.stem([0.248, 1.625, 0.278], [0.248, 1.625, -0.36], 0.022, 0.024, gold);
  p.add(
    new TorusGeometry(0.079, 0.023, 5, 13, Math.PI).rotateY(Math.PI / 2),
    gold,
    0.248,
    1.704,
    -0.36,
  );
  p.stem([0.248, 1.783, -0.36], [0.248, 1.783, 0.546], 0.028, 0.036, brass);
  p.stem([0.248, 1.783, 0.54], [0.248, 1.783, 0.844], 0.035, 0.098, gold);
  p.stem([0.248, 1.783, 0.844], [0.248, 1.783, 0.993], 0.096, 0.211, brass);
  p.ring(0.248, 1.783, 0.993, 0.21, 0.018, gold);
  p.stem([0.248, 1.783, 0.994], [0.248, 1.783, 1.001], 0.183, 0.161, 0xad5319);
  p.stem([0.248, 1.783, 1.001], [0.248, 1.783, 1.009], 0.107, 0.091, 0x582631);
  return p;
}

function slide() {
  const p = new Parts();
  for (const y of [1.438, 1.557]) {
    p.stem([-0.054, y, 0], [-0.054, y, 0.881], 0.028, 0.024, 0xfff0b6);
    p.stem([-0.054, y, 0.789], [-0.054, y, 0.882], 0.034, 0.031, gold);
  }
  p.add(
    new TorusGeometry(0.0595, 0.025, 6, 12, Math.PI).rotateY(-Math.PI / 2),
    brass,
    -0.054,
    1.4975,
    0.881,
  );
  p.stem([-0.054, 1.438, 0.063], [-0.054, 1.557, 0.063], 0.017, 0.017, gold);
  p.ellipsoid(-0.024, 1.493, 0.071, 0.075, 0.088, 0.07, ivory);
  return p;
}

function launch() {
  const p = new Parts();
  // Short launch with raised bow, open cockpit, windscreen and sun canopy.
  const hull: [number, number][] = [
    [-3.9, 1.14],
    [-1.06, 1.43],
    [1.8, 1.42],
    [3.31, 0.98],
    [4.09, 0.04],
  ];
  for (let i = 1; i < hull.length; i++) {
    const [x, w] = hull[i - 1]!,
      [u, v] = hull[i]!;
    for (const sign of [-1, 1]) {
      const strake = (x: number, w: number, h: number): Spot => [
        x,
        h + Math.max(0, x - 1) * 0.119,
        sign * w * (0.65 + 0.29 * h),
      ];
      for (const [a, b, c] of [
        [-0.6, 0.32, 0x153667],
        [0.32, 0.76, teal],
        [0.76, 0.89, coal],
        [0.89, 1.2, ivory],
      ] as const)
        p.sheet(c, strake(x, w, a), strake(u, v, a), strake(u, v, b), strake(x, w, b));
      p.stem(strake(x, w, 1.2), strake(u, v, 1.2), 0.058, 0.056, gold);
    }
    p.sheet(0xf3d3aa, [x, 1.105, -w], [x, 1.105, w], [u, 1.11, v], [u, 1.11, -v]);
  }
  p.box(-3.88, 0.554, 0, 0.159, 1.96, 2.299, teal);
  p.box(-4.2, 0.76, 0, 0.66, 1.32, 0.65, coal);
  p.box(-0.29, 1.46, 0, 3.77, 0.79, 2.04, ivory);
  p.box(0.18, 2.12, 0, 2.73, 0.63, 1.86, 0x285578);
  for (const side of [-1, 1]) {
    for (const x of [-2.66, -1.13, 0.13, 1.48])
      p.stem([x, 1.6, side * 0.952], [x - 0.13, 2.63, side * 0.952], 0.074, 0.069, ivory);
    p.stem([1.83, 1.24, side * 1.11], [1.83, 1.82, side * 1.11], 0.021, 0.02, ivory);
    p.stem([1.83, 1.82, side * 1.11], [3.77, 1.91, side * 0.36], 0.037, 0.033, ivory);
    p.ring(-1.67, 1.49, side * 1.061, 0.32, 0.096, 0xff6812);
  }
  p.box(-0.61, 2.6, 0, 4.63, 0.18, 2.38, 0x137b91);
  p.box(-0.61, 2.73, 0, 4.63, 0.08, 2.38, ivory);
  p.stem([-0.6, 2.8, 0], [-0.6, 3.96, 0], 0.072, 0.057, ivory);
  p.box(-0.6, 3.44, 0, 1.02, 0.11, 0.24, ivory);
  return p;
}

const drawnPose = () => ({
  crowdFan: null as number | null,
  petalLean: null as number | null,
  slideReach: null as number | null,
  flagFold: null as number | null,
  danceStep: null as number | null,
  tenderSwell: null as number | null,
  rushCrown: null as number | null,
  drumHand: null as number | null,
  cowbellHand: null as number | null,
});

interface Rank {
  left: Mesh;
  right: Mesh;
  phasing: number;
}

export class JunkanooLandmarks {
  readonly root = new Group();
  readonly drawn = drawnPose();
  readonly feet: { group: Group; place: CoursePlace; width: number }[] = [];
  private readonly paint = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
  private readonly geometry = new Set<BufferGeometry>();
  private readonly groups = [new Group(), new Group(), new Group()];
  private readonly crowns: Mesh[] = [];
  private readonly ranks: Rank[][] = [[], [], []];
  private readonly crowd = new Group();
  readonly fan = this.model(this.crowd, foldingFan(), 0.31, 2.025, 0.223);
  readonly petals: Mesh[] = [];
  private readonly brassPlayer = new Group();
  readonly slide = this.model(this.brassPlayer, slide());
  private readonly upper = this.bone(this.brassPlayer, coral.edge, 0.083);
  private readonly lower = this.bone(this.brassPlayer, skin, 0.069);
  private readonly flagstaff = new Group();
  readonly flag = this.makeFlag();
  readonly dancer = new Group();
  private readonly costume = this.model(this.dancer, dancerBody(orchid));
  private readonly thighs = [
    this.bone(this.dancer, orchid.shadow, 0.114),
    this.bone(this.dancer, orchid.shadow, 0.114),
  ];
  private readonly calves = [
    this.bone(this.dancer, orchid.face, 0.102),
    this.bone(this.dancer, orchid.face, 0.102),
  ];
  private readonly launch = new Group();
  readonly tender = this.model(this.launch, launch());
  private readonly axis = new Vector3();
  private readonly vertical = new Vector3(0, 1, 0);

  private model(parent: Group, parts: Parts, x = 0, y = 0, z = 0) {
    const geometry = parts.join();
    this.geometry.add(geometry);
    const mesh = new Mesh(geometry, this.paint);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  private bone(group: Group, c: number, r: number) {
    const p = new Parts();
    p.stem([0, -0.5, 0], [0, 0.5, 0], r, r * 0.83, c);
    p.ellipsoid(0, 0.41, 0, r * 0.84, 0.17, r * 0.84, c);
    return this.model(group, p);
  }

  private limb(mesh: Mesh, x1: number, y1: number, z1: number, x2: number, y2: number, z2: number) {
    this.axis.set(x2 - x1, y2 - y1, z2 - z1);
    mesh.position.set((x1 + x2) * 0.5, (y1 + y2) * 0.5, (z1 + z2) * 0.5);
    mesh.scale.y = this.axis.length();
    mesh.quaternion.setFromUnitVectors(this.vertical, this.axis.normalize());
  }

  private makeFlag() {
    // Keep the hoist fixed and bow only the free edge. Build the three
    // colours into a single mesh, including the black triangle at the pole.
    const p = new Parts();
    for (let i = 0; i < 24; i++) {
      const point = (n: number, v: number): Spot => [n * 0.251, v, 0];
      const taper = (n: number) => Math.max(0, 1.5 - n * 0.125);
      for (const sign of [-1, 1]) {
        const band = (n: number, h: number) => point(n, sign * Math.max(h, taper(n)));
        p.sheet(
          teal,
          band(i, 0.5),
          band(i + 1, 0.5),
          point(i + 1, sign * 1.5),
          point(i, sign * 1.5),
        );
        if (i >= 8) p.sheet(yellow, band(i, 0), band(i + 1, 0), band(i + 1, 0.5), band(i, 0.5));
      }
      if (i < 12)
        p.sheet(
          coal,
          point(i, -taper(i)),
          point(i + 1, -taper(i + 1)),
          point(i + 1, taper(i + 1)),
          point(i, taper(i)),
        );
    }
    return this.model(this.flagstaff, p, 0, 15.18, 0.07);
  }

  constructor(course: Course) {
    const position = (group: Group, d: number, lane: number, angle = 0, y = 0, width = 0) => {
      const p = course.place(d, lane);
      group.position.set(p.x, p.y + y, p.z);
      group.rotation.y = p.heading + angle;
      this.root.add(group);
      if (width) this.feet.push({ group, place: p, width });
    };
    position(this.crowd, 95.12, -5.85, 0.34, 0.436);
    this.model(this.crowd, spectator());
    position(this.brassPlayer, 4764.72, 3.83, -1.025, 0, 1.72);
    this.model(this.brassPlayer, trombone());
    position(this.dancer, 9484.67, 3.572, -0.29, 0, 2.46);
    const shoes = new Parts();
    for (const s of [-1, 1]) {
      shoes.ellipsoid(s * 0.61, 0.074, 0.037, 0.15, 0.074, 0.172, ivory);
      shoes.stem([s * 0.61, 0.13, 0], [s * 0.61, 0.26, 0], 0.139, 0.106, ivory);
    }
    this.model(this.dancer, shoes);
    this.dancer.scale.setScalar(0.94);
    position(this.flagstaff, 7269, -34.7, 0.62, -1.12);
    const pole = new Parts();
    pole.stem([0, 8.42, 0], [0, 17.31, 0], 0.115, 0.085, ivory);
    pole.ellipsoid(0, 17.38, 0, 0.154, 0.154, 0.154, gold);
    this.model(this.flagstaff, pole);
    position(this.launch, 12130.8, -19.35, 0.17, -0.16);

    // Reuse each musician’s body and hands throughout that section.
    // Leave room for the outer plumes on a tablet with the power panel open.
    const leadDistance = 11.86;
    const drum = this.rank(false),
      bell = this.rank(true);
    GROUPS.forEach(({ at, name, paper }, index) => {
      const group = this.groups[index]!;
      position(group, at, 0);
      const hanger = course.place(at + leadDistance, -4.14);
      const crestHeight = hanger.y - group.position.y;
      this.feet.push({ group, place: hanger, width: 2.72 });
      const crest = this.model(group, lead(paper, name), -4.14, crestHeight, -leadDistance);
      crest.rotation.y = 0.29;
      this.crowns.push(crest);
      for (let row = 0; row < 5; row++) {
        const template = index === 2 ? bell : drum;
        const root = template.clone();
        const d = at + (index === 0 ? 5.38 : 8.31) + row * 2.94;
        const pose = course.place(d, 3.59);
        this.feet.push({ group, place: pose, width: 1.47 });
        // Express each marcher's pose in the group's local coordinates.
        this.axis
          .set(pose.x - group.position.x, pose.y - group.position.y, pose.z - group.position.z)
          .applyAxisAngle(this.vertical, -group.rotation.y);
        root.position.copy(this.axis);
        root.rotation.y = -0.44 + (row % 2) * 0.24;
        group.add(root);
        this.ranks[index]!.push({
          left: root.children[1] as Mesh,
          right: root.children[2] as Mesh,
          phasing: row * 0.94,
        });
      }
    });
    for (const sign of [-1, 1]) {
      const arm = this.model(
        this.groups[0]!,
        petal(),
        -4.08 + sign * 0.57,
        1.62 + this.crowns[0]!.position.y,
        0.34 - leadDistance,
      );
      arm.rotation.y = 0.29;
      this.petals.push(arm);
    }
  }

  private rank(bell: boolean) {
    const parent = new Group();
    this.model(parent, bell ? bellPlayer() : drummer());
    for (const sign of [-1, 1]) {
      if (bell) this.model(parent, bells(sign), sign * 0.34, 1.088, 0.102);
      else this.model(parent, drumArm(sign), sign * 0.347, 1.155, 0.154);
    }
    return parent;
  }

  private lunge(time: number) {
    const bend = 0.5 + 0.5 * Math.sin(4.29 * time);
    const height = 0.817 - 0.183 * bend;
    const shift = 0.293 * bend;
    const tilt = 0.223 * bend;
    this.costume.position.set(
      shift,
      height - 0.89 * Math.cos(tilt),
      0.137 * bend - 0.89 * Math.sin(tilt),
    );
    this.costume.rotation.x = tilt;
    for (let i = 0; i < 2; i++) {
      const sign = i ? 1 : -1;
      const x = shift + sign * 0.118;
      const foot = sign * 0.61;
      const reach = foot - x,
        drop = height - 0.159;
      const span = Math.hypot(reach, drop);
      const out = Math.sqrt(Math.max(0, 0.427 ** 2 - (span * 0.5) ** 2));
      const knee = (x + foot) * 0.5 + sign * 0.44 * out,
        level = (0.159 + height) * 0.5 + 0.31 * out;
      this.limb(this.thighs[i]!, x, height, 0.137 * bend, knee, level, out);
      this.limb(this.calves[i]!, knee, level, out, foot, 0.159, 0);
    }
  }

  update(metres: number, time: number) {
    this.crowd.visible = Math.abs(metres - 95) < 126;
    this.brassPlayer.visible = Math.abs(metres - 4765) < 126;
    this.dancer.visible = Math.abs(metres - 9485) < 126;
    this.flagstaff.visible = Math.abs(metres - 7269) < 183;
    this.launch.visible = Math.abs(metres - 12131) < 189;
    for (let i = 0; i < GROUPS.length; i++)
      this.groups[i]!.visible = Math.abs(metres - GROUPS[i]!.at) < 134;
    if (this.crowd.visible) this.fan.rotation.z = 0.34 * Math.sin(time * 5.83);
    if (this.groups[0]!.visible) {
      const angle = 0.73 + 0.219 * Math.sin(time * 3.58);
      this.petals[0]!.rotation.z = angle;
      this.petals[1]!.rotation.z = -angle;
    }
    for (let index = 0; index < GROUPS.length; index++) {
      if (!this.groups[index]!.visible) continue;
      this.crowns[index]!.rotation.y = 0.29 + 0.13 * Math.sin(time * 3.74);
      for (const row of this.ranks[index]!) {
        const beat = 7.43 * time + row.phasing;
        const tilt = index === 2 ? 0.59 : 0.48;
        row.left.rotation.x = tilt * Math.sin(beat) - 0.219;
        row.right.rotation.x = tilt * Math.sin(beat + Math.PI) - 0.219;
      }
    }
    if (this.brassPlayer.visible) {
      const z = 0.449 + 0.151 * Math.sin(time * 4.24);
      const elbow = 0.278 + 0.36 * (z - 0.45);
      this.slide.position.z = z;
      this.limb(this.upper, 0.228, 1.36, 0, 0.273, 1.271, elbow);
      this.limb(this.lower, 0.273, 1.271, elbow, -0.024, 1.493, 0.071 + z);
    }
    if (this.dancer.visible) this.lunge(time);
    if (this.flagstaff.visible) {
      const pos = this.flag.geometry.attributes['position']!;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        pos.setZ(i, x * 0.112 * Math.sin(2.65 * time - 1.58 * x + 0.34 * pos.getY(i)));
      }
      pos.needsUpdate = true;
    }
    if (this.launch.visible) {
      this.tender.position.y = 0.119 * Math.sin(time * 1.87);
      this.tender.rotation.z = 0.057 * Math.cos(time * 1.87 - 0.35);
      this.tender.rotation.x = 0.06 * Math.cos(time * 1.55);
    }
    const drawn = this.drawn;
    drawn.crowdFan = this.crowd.visible ? this.fan.rotation.z : null;
    drawn.rushCrown = this.groups[0]!.visible ? this.crowns[0]!.rotation.y : null;
    drawn.petalLean = this.groups[0]!.visible ? this.petals[0]!.rotation.z : null;
    drawn.drumHand = this.groups[1]!.visible ? this.ranks[1]![0]!.right.rotation.x : null;
    drawn.slideReach = this.brassPlayer.visible ? this.slide.position.z : null;
    drawn.flagFold = this.flagstaff.visible
      ? this.flag.geometry.attributes['position']!.getZ(
          this.flag.geometry.attributes['position']!.count - 2,
        )
      : null;
    drawn.danceStep = this.dancer.visible ? this.costume.position.x : null;
    drawn.cowbellHand = this.groups[2]!.visible ? this.ranks[2]![0]!.left.rotation.x : null;
    drawn.tenderSwell = this.launch.visible ? this.tender.position.y : null;
  }

  dispose() {
    this.root.clear();
    this.paint.dispose();
    for (const geo of this.geometry) geo.dispose();
  }
}
