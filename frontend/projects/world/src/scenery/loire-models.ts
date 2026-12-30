import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  MeshLambertMaterial,
  Vector3,
} from 'three/webgpu';

type Point = [number, number, number];
const tar = 0x241f22,
  oak = 0x995532,
  brass = 0xe9b456,
  linen = 0xffedc1,
  ink = 0x172731,
  cream = 0xfffbe4;
const tint = new Color();

/** Join rigid parts into a single vertex-painted mesh. Local -Z is the bow. */
class Assembly {
  private readonly vertices: number[] = [];
  private readonly paint: number[] = [];
  face(colour: number, ...corners: Point[]) {
    tint.setHex(colour);
    for (let i = 2; i < corners.length; i++) {
      this.vertices.push(...corners[0]!, ...corners[i - 1]!, ...corners[i]!);
      for (let j = 0; j < 3; j++) this.paint.push(tint.r, tint.g, tint.b);
    }
  }
  box(colour: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    const p = (i: number, j: number, k: number): Point => [
      x + (i * w) / 2,
      y + (j * h) / 2,
      z + (k * d) / 2,
    ];
    for (const s of [-1, 1]) {
      this.face(colour, p(s, -1, -s), p(s, 1, -s), p(s, 1, s), p(s, -1, s));
      this.face(colour, p(-s, s, 1), p(s, s, 1), p(s, s, -1), p(-s, s, -1));
      this.face(colour, p(-s, -1, s), p(s, -1, s), p(s, 1, s), p(-s, 1, s));
    }
  }
  /** Cylindrical limbs, spars and lines. These run between actual attachment points. */
  rod(colour: number, from: Point, to: Point, r: number, tip = r) {
    const a = new Vector3(...from),
      b = new Vector3(...to);
    const axis = b.clone().sub(a).normalize();
    const u = new Vector3(Math.abs(axis.x) > 0.9 ? 0 : 1, Math.abs(axis.x) > 0.9 ? 1 : 0, 0)
      .cross(axis)
      .normalize();
    const v = new Vector3().crossVectors(axis, u);
    const ring = (p: Vector3, radius: number) => {
      const out: Point[] = [];
      for (let j = 0; j < 8; j++) {
        const angle = (j * Math.PI) / 4;
        out.push(
          p
            .clone()
            .addScaledVector(u, radius * Math.cos(angle))
            .addScaledVector(v, radius * Math.sin(angle))
            .toArray(),
        );
      }
      return out;
    };
    const start = ring(a, r),
      end = ring(b, tip);
    this.face(colour, ...end);
    for (let j = 0; j < 8; j++) {
      const n = (j + 1) % 8;
      this.face(colour, start[j]!, start[n]!, end[n]!, end[j]!);
    }
    this.face(colour, ...start.reverse());
  }
  mesh(material: MeshLambertMaterial) {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(this.vertices, 3));
    geometry.setAttribute('color', new Float32BufferAttribute(this.paint, 3));
    geometry.computeVertexNormals();
    return new Mesh(geometry, material);
  }
}

function hull(b: Assembly, canoe: boolean) {
  // Stations along the keel, half breadth at the gunwale and lift at each end.
  const sections: Point[] = canoe
    ? [
        [-2.68, 0.015, 0.54],
        [-2.16, 0.23, 0.36],
        [-1.16, 0.44, 0.29],
        [0, 0.49, 0.28],
        [1.16, 0.44, 0.29],
        [2.16, 0.23, 0.36],
        [2.68, 0.015, 0.54],
      ]
    : [
        [-7.15, 0.85, 1.46],
        [-5.78, 1.32, 0.89],
        [-3.88, 1.63, 0.74],
        [3.91, 1.64, 0.75],
        [5.91, 1.27, 0.84],
        [6.74, 1.12, 1.28],
      ];
  const keel = ([z, w]: Point, s: number): Point => [
    w * s * (canoe ? 0.53 : 0.84),
    -0.14,
    z * 0.94,
  ];
  const rail = ([z, w, h]: Point, s: number): Point => [w * s, h, z];
  for (let i = 1; i < sections.length; i++) {
    const a = sections[i - 1]!,
      c = sections[i]!;
    for (const s of [-1, 1]) {
      const p = rail(a, s),
        q = rail(c, s);
      b.face(canoe ? 0xe34424 : 0x4a2e21, p, keel(a, s), keel(c, s), q);
      b.rod(canoe ? linen : tar, p, q, canoe ? 0.034 : 0.083);
      if (!canoe) b.rod(oak, [p[0], p[1] - 0.21, p[2]], [q[0], q[1] - 0.21, q[2]], 0.047);
    }
    b.face(
      canoe ? 0x6c2d1c : oak,
      [a[1] * 0.88, 0.12, a[0]],
      [-a[1] * 0.88, 0.12, a[0]],
      [-c[1] * 0.88, 0.12, c[0]],
      [c[1] * 0.88, 0.12, c[0]],
    );
  }
  for (const end of [sections[0]!, sections[sections.length - 1]!]) {
    b.face(tar, rail(end, -1), rail(end, 1), keel(end, 1), keel(end, -1));
  }
}

function jacket(b: Assembly, colour: number) {
  // Waist at the origin. High-visibility buoyancy vest, belt and a peaked cap.
  b.rod(ink, [0, -0.06, 0], [0, 0.5, 0], 0.14, 0.19);
  b.rod(colour, [0, 0.13, 0], [0, 0.48, 0], 0.18, 0.22);
  b.rod(ink, [0, 0.22, 0], [0, 0.26, 0], 0.203);
  for (const s of [-1, 1]) b.box(cream, 0.099 * s, 0.41, 0.18, 0.057, 0.12, 0.029);
  b.rod(0xbb794d, [0, 0.5, -0.023], [0, 0.73, -0.061], 0.096, 0.128);
  b.rod(ink, [0, 0.69, -0.05], [0, 0.81, -0.05], 0.139, 0.084);
  b.box(ink, 0, 0.72, -0.154, 0.26, 0.03, 0.2);
}

function workingBoat() {
  const b = new Assembly();
  hull(b, false);
  b.box(0xb57841, 0, 1.25, 1.96, 2.57, 1.87, 5.54);
  for (const s of [-1, 1]) {
    b.face(tar, [0, 2.67, -1], [0, 2.67, 4.91], [s * 1.51, 2.15, 4.91], [s * 1.51, 2.15, -1]);
    b.rod(oak, [s * 1.5, 2.15, -1], [s * 1.5, 2.15, 4.91], 0.084);
    b.face(
      oak,
      [-1.37, 2.14, 1.96 + s * 2.78],
      [1.37, 2.14, 1.96 + s * 2.78],
      [0, 2.67, 1.96 + s * 2.78],
    );
    for (let i = 0; i < 23; i++) b.box(oak, s * 1.29, 1.39, -0.67 + i * 0.24, 0.034, 1.58, 0.027);
    for (const z of [0.01, 1.38, 2.74, 4.11]) {
      b.box(linen, s * 1.31, 1.46, z, 0.068, 0.84, 1.04);
      b.box(ink, s * 1.35, 1.46, z, 0.068, 0.72, 0.93);
      b.box(0xaf7741, s * 1.4, 1.46, z, 0.059, 0.72, 0.061);
    }
    for (const z of [-0.78, 4.72]) {
      b.rod(tar, [s * 1.34, 0.55, z], [s * 1.34, 2.18, z], 0.079);
      b.rod(linen, [s * 1.34, 1.07, z], [s * 1.59, 0.47, z], 0.035);
      b.rod(ink, [s * 1.59, 0.6, z], [s * 1.59, 0.08, z], 0.14);
    }
    b.rod(tar, [0, 10.78, -2.61], [s * 1.47, 0.61, -0.47], 0.027);
    b.rod(oak, [s * 3.13, 9.79, -2.61], [0, 10.83, -2.61], 0.033);
    b.rod(tar, [s * 3.13, 9.79, -2.61], [s * 1.39, 0.72, 3.59], 0.024);
    b.rod(linen, [s * 3.6, 3.01, -2.61], [s * 1.36, 0.67, -3.83], 0.038);
  }
  b.rod(tar, [0, 0.42, -2.61], [0, 11.49, -2.61], 0.156, 0.08);
  b.rod(oak, [-3.51, 9.79, -2.61], [3.51, 9.79, -2.61], 0.095);
  b.rod(oak, [-3.85, 3.01, -2.61], [3.85, 3.01, -2.61], 0.068);
  b.rod(tar, [0, 10.85, -2.61], [0, 1.23, -6.98], 0.036);
  b.face(0xbd342b, [0, 11.41, -2.61], [0, 11.02, -2.61], [-0.18, 11.18, -0.24]);
  b.box(tar, 0, 1.08, 4.78, 0.88, 1.64, 0.11);
  b.rod(tar, [0, 0.97, 5.6], [0, -0.11, 8.4], 0.11);
  b.box(tar, 0, 0.11, 7.93, 0.16, 0.78, 1.48);
  b.rod(ink, [-0.19, 0.27, 5.31], [0, 1.14, 5.41], 0.115);
  b.rod(ink, [0.21, 0.27, 5.58], [0, 1.14, 5.41], 0.115);
  b.rod(oak, [-0.63, 1.34, 5.03], [0.41, 0.91, 6.48], 0.052);
  for (const s of [-1, 1])
    b.rod(0x37465c, [s * 0.17, 1.62, 5.41], [s * 0.19 - 0.31, 1.27, 5.19], 0.08);
  return b;
}

function squareSail() {
  const b = new Assembly();
  // A curved surface between fixed spars. Tension falls away in the centre of the sail.
  const p = (j: number, k: number): Point => {
    const t = k / 12;
    return [
      ((3.62 - 0.47 * t) * j) / 6,
      3.02 + 6.73 * t,
      -Math.sin(t * Math.PI) * (1.54 - 0.93 * (j / 6) ** 2),
    ];
  };
  for (let j = -6; j < 6; j++)
    for (let k = 0; k < 12; k++) {
      b.face(
        Math.abs(j) === 6 || j === 5 ? 0xe0a752 : j % 2 ? linen : cream,
        p(j, k),
        p(j + 1, k),
        p(j + 1, k + 1),
        p(j, k + 1),
      );
      if (j % 2 === 0) b.rod(0xdcb980, p(j, k), p(j, k + 1), 0.015);
    }
  return b;
}

function wake(large: boolean) {
  const b = new Assembly();
  const w = large ? 1.52 : 0.45,
    length = large ? 6.4 : 2.53;
  for (const s of [-1, 1]) {
    // A broken reflection immediately below the hull and two widening foam trails.
    for (let i = 0; i < 16; i++) {
      const z = length * (i / 8 - 1),
        width = w * (0.57 + 0.66 * Math.sin((i * Math.PI) / 16));
      b.face(
        i % 2 ? 0x405f5d : 0x486a66,
        [0, 0.018, z],
        [s * width, 0.018, z + 0.09],
        [s * width, 0.018, z + length * 0.111],
        [0, 0.018, z + length * 0.11],
      );
    }
    for (let i = 0; i < 18; i++) {
      const d = i / 18,
        z = length * (d * 2.77 - 0.6),
        x = w * (0.88 + d * 2.73) * s;
      b.face(
        i % 3 ? 0xd4ebda : 0xa3d6d1,
        [x, 0.047, z],
        [x + w * 0.13 * s, 0.047, z],
        [x + w * 0.25 * s, 0.047, z + length * 0.16],
      );
    }
  }
  return b;
}

function canoe() {
  const b = new Assembly();
  hull(b, true);
  for (const z of [-1.38, 0.3, 1.41]) b.box(oak, 0, 0.24, z, 0.78, 0.05, 0.17);
  for (const s of [-1, 1]) {
    b.rod(ink, [s * 0.09, 0.29, 0.27], [s * 0.17, 0.38, -0.23], 0.097, 0.086);
    b.rod(0xb4734c, [s * 0.17, 0.38, -0.23], [s * 0.13, 0.19, -0.58], 0.077, 0.055);
  }
  return b;
}

function paddle() {
  const b = new Assembly();
  b.rod(brass, [0, -0.91, 0], [0, 0.56, 0], 0.023);
  b.rod(oak, [-0.073, 0.56, 0], [0.073, 0.56, 0], 0.035);
  b.rod(oak, [0, -0.63, 0], [0, -1.09, 0], 0.04, 0.097);
  return b;
}

function tern() {
  const b = new Assembly();
  b.rod(cream, [0, 0, -0.13], [0, 0, 0.21], 0.073, 0.023);
  b.rod(cream, [0, -0.038, -0.122], [0, 0.05, -0.15], 0.051, 0.055);
  b.rod(ink, [0, 0.019, -0.146], [0, 0.073, -0.136], 0.057, 0.038);
  b.rod(0xe34a27, [0, 0.016, -0.17], [0, 0.013, -0.286], 0.022, 0.004);
  for (const s of [-1, 1])
    b.face(cream, [s * 0.051, 0, 0.073], [s * 0.116, 0.023, 0.327], [0, 0, 0.162]);
  return b;
}

function wing() {
  const b = new Assembly();
  b.face(
    0xb7c7cd,
    [0.019, 0.016, -0.082],
    [0.281, 0.074, -0.12],
    [0.297, 0.044, 0.023],
    [0.032, 0.019, 0.142],
  );
  b.face(cream, [0.281, 0.074, -0.12], [0.496, 0.005, 0.074], [0.297, 0.044, 0.023]);
  b.face(ink, [0.376, 0.045, -0.036], [0.547, -0.019, 0.122], [0.43, 0.013, 0.058]);
  return b;
}

function rack(colour: number) {
  const b = new Assembly();
  for (const s of [-1, 1]) {
    for (const z of [0.37, 0.72]) b.rod(ink, [s * 0.056, 0.34, 0.5], [s * 0.09, 0.737, z], 0.012);
    b.rod(ink, [s * 0.089, 0.737, 0.726], [s * 0.089, 0.737, 0.309], 0.014);
    b.rod(ink, [s * 0.089, 0.737, 0.309], [s * 0.047, 0.69, 0.207], 0.012);
    const x = s * 0.172;
    b.box(ink, x, 0.49, 0.543, 0.188, 0.34, 0.318);
    b.box(colour, x, 0.519, 0.543, 0.197, 0.298, 0.329);
    b.box(colour, x, 0.695, 0.543, 0.216, 0.092, 0.356);
    for (const z of [0.446, 0.618]) b.box(ink, x, 0.656, z, 0.223, 0.179, 0.029);
    b.box(cream, x, 0.415, 0.714, 0.141, 0.045, 0.015);
    b.box(0xe13225, x, 0.66, 0.72, 0.071, 0.053, 0.02);
  }
  b.box(ink, 0, 0.726, 0.522, 0.189, 0.022, 0.397);
  b.rod(0x496455, [-0.18, 0.831, 0.51], [0.18, 0.831, 0.51], 0.092);
  for (const x of [-0.093, 0.093])
    b.rod(tar, [x - 0.013, 0.831, 0.51], [x + 0.013, 0.831, 0.51], 0.097);
  return b;
}

/** The terns and the paddler’s arms reuse geometry. Dispose each resource once at ride exit. */
export class LoireModels {
  private readonly surface = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  private readonly canvas = new MeshLambertMaterial({
    vertexColors: true,
    side: DoubleSide,
    emissive: 0xffd591,
    emissiveIntensity: 0.36,
  });
  private readonly parts = new Set<BufferGeometry>();

  private make(batch: Assembly, material = this.surface) {
    const part = batch.mesh(material);
    this.parts.add(part.geometry);
    return part;
  }
  private person(colour: number) {
    const b = new Assembly();
    jacket(b, colour);
    return this.make(b);
  }
  private arm() {
    const b = new Assembly();
    b.rod(0xb97751, [0, 0, 0], [0, 1, 0], 0.052, 0.041);
    return this.make(b);
  }
  readonly toue = this.make(workingBoat());
  readonly sail = this.make(squareSail(), this.canvas);
  readonly skipper = this.person(0xbc4324);
  readonly sternWake = this.make(wake(true));
  readonly canoe = this.make(canoe());
  readonly canoeWake = this.make(wake(false));
  readonly rower = this.person(0x13d0c5);
  readonly paddle = this.make(paddle());
  readonly armSegment = this.arm();
  readonly bird = this.make(tern());
  readonly wing = this.make(wing());
  panniers(i: number) {
    return this.make(rack(i ? 0x137e86 : 0xd84b22));
  }
  dispose() {
    this.surface.dispose();
    this.canvas.dispose();
    for (const g of this.parts) g.dispose();
    this.parts.clear();
  }
}
