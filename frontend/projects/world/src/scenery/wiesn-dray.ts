/** The brewery's Prachtgespann. Six walking horses in pairs, a seated
 * crew, an oak load and a dark blue cart with steel-rimmed wheels. */
import { Group, Object3D, type InstancedMesh, type Mesh } from 'three/webgpu';
import {
  Paint,
  type Point,
  type Workshop,
  black,
  blue,
  cos,
  cream,
  gold,
  green,
  PI,
  sin,
  skin,
  turn,
} from './wiesn-workshop';

const coat = 0x30272a,
  shine = 0x5b535a,
  mane = 0x17151b,
  steel = 0xbfc3c1,
  navy = 0x123563;
const cadence = 0.88,
  stride = 1.6,
  speed = stride * cadence;

function rosette(p: Paint, x: number, y: number, z: number) {
  for (let i = 0; i < 10; i++) {
    const a = (turn * i) / 10;
    p.bead(x + 0.071 * cos(a), y + 0.071 * sin(a), z, 0.039, 0.041, 0.025, i % 2 ? cream : blue);
  }
  p.bead(x, y, z, 0.056, 0.056, 0.038, gold);
  for (const side of [-1, 1])
    p.rod(side === 1 ? blue : cream, [x, y - 0.066, z], [x + side * 0.039, y - 0.219, z], 0.023);
}

function draughtHorse() {
  const p = new Paint();
  p.body(
    [
      [-1, 1.17, 0.07, 0.04],
      [-0.91, 1.19, 0.268, 0.247],
      [-0.716, 1.244, 0.42, 0.326],
      [-0.52, 1.194, 0.418, 0.343],
      [-0.33, 1.181, 0.399, 0.36],
      [-0.04, 1.149, 0.393, 0.395],
      [0.286, 1.245, 0.453, 0.369],
      [0.568, 1.279, 0.417, 0.328],
      [0.763, 1.286, 0.296, 0.248],
      [0.839, 1.345, 0.131, 0.115],
      [0.858, 1.37, 0, 0],
    ],
    shine,
    coat,
    mane,
    14,
  );
  p.rod(coat, [0.435, 1.36, 0], [0.81, 1.942, 0], 0.354, 0.224, 11, shine);
  p.rod(shine, [0.754, 1.812, 0], [1.099, 2.035, 0], 0.253, 0.149, 11, coat);
  // Mane and tail break the silhouette between hames and leather traces.
  p.rod(mane, [-0.971, 1.372, 0], [-1.095, 0.759, 0], 0.087, 0.091);
  p.rod(mane, [-1.1, 0.79, 0], [-1.263, 0.32, 0], 0.096, 0.027);
  for (let i = 0; i < 9; i++) {
    const x = 0.37 + 0.064 * i,
      y = 1.697 + 0.055 * i;
    p.rod(mane, [x, y, -0.077], [x - 0.062, y - 0.226, 0.176], 0.101, 0.052);
    p.bead(x, y + 0.031, 0, 0.055, 0.058, 0.093, i % 2 ? cream : blue);
  }
  for (const s of [-1, 1]) {
    const z = s * 0.383;
    p.rod(mane, [-0.966, 1.22, s * 0.164], [-0.68, 1.14, z], 0.033);
    p.rod(black, [-0.68, 1.14, z], [0.63, 1.089, z], 0.035);
    p.rod(black, [0.557, 1.092, z], [0.471, 1.65, z * 0.75], 0.074);
    p.rod(steel, [0.678, 1.082, z], [0.525, 1.681, z * 0.75], 0.025);
    p.rod(black, [-0.64, 1.13, z], [-0.56, 1.63, s * 0.174], 0.052);
    p.rod(black, [0.065, 0.87, z], [0.027, 1.543, z * 0.83], 0.054);
    for (let j = 0; j < 9; j++) {
      p.bead(-0.65 + 0.14 * j, 1.139 - j * 0.006, z * 1.072, 0.018, 0.018, 0.014, steel);
    }
    for (let j = 0; j < 7; j++)
      p.bead(
        0.566 - 0.013 * j,
        1.13 + 0.082 * j,
        z * (1.145 - 0.05 * j),
        0.028,
        0.029,
        0.026,
        cream,
      );
    rosette(p, 0.598, 1.32, z * 1.17);
  }
  return p;
}

function bridle() {
  const p = new Paint();
  p.rod(shine, [0.001, 0, 0], [0.251, -0.451, 0], 0.185, 0.106, 11, coat);
  p.bead(0.028, -0.066, 0, 0.207, 0.242, 0.199, coat, black);
  p.bead(0.279, -0.425, 0, 0.153, 0.139, 0.131, shine, coat);
  p.bead(0.212, -0.529, 0, 0.107, 0.068, 0.112, black);
  p.rod(cream, [0.202, 0.022, 0], [0.396, -0.376, 0], 0.041, 0.012);
  p.rod(steel, [0.105, 0.131, 0], [0.162, 0.092, 0], 0.051, 0.038);
  for (const s of [-1, 1]) {
    p.rod(coat, [-0.043, 0.088, 0.086 * s], [0.007, 0.355, 0.148 * s], 0.076, 0.019);
    p.rod(blue, [-0.031, 0.134, 0.095 * s], [0.012, 0.322, 0.143 * s], 0.059, 0.029);
    p.bead(0.145, 0.03, 0.154 * s, 0.037, 0.032, 0.024, black);
    p.bead(0.159, 0.042, 0.172 * s, 0.009, 0.009, 0.008, cream);
    p.bead(0.361, -0.421, 0.094 * s, 0.043, 0.029, 0.025, mane);
    p.rod(black, [0.043, 0.123, 0.178 * s], [0.244, -0.357, 0.134 * s], 0.033);
    p.rod(steel, [0.387, -0.352, 0], [0.248, -0.397, 0.144 * s], 0.021);
    p.rod(blue, [0.113, 0.101, 0.124 * s], [0.19, 0.016, 0], 0.033);
    rosette(p, 0.038, -0.055, 0.209 * s);
    p.hoop(steel, 0.21, -0.41, 0.154 * s, 0.049, 0.011, 9);
  }
  return p;
}

function wagon() {
  const p = new Paint();
  p.block(navy, -4.54, 1.113, 0, 4.58, 0.429, 2.21);
  p.block(0x4f3726, -4.54, 0.83, 0, 4.54, 0.227, 1.57);
  p.block(gold, -4.54, 1.021, 0, 4.72, 0.06, 2.275);
  p.block(navy, -2.63, 1.58, 0, 1.02, 0.54, 2.11);
  p.block(0x61412c, -2.72, 1.861, 0, 0.71, 0.153, 2.17);
  // Poles and paired lines of trace chain run up both sides of the team.
  p.rod(0x92633f, [-2.29, 0.738, 0], [5.47, 0.853, 0], 0.069);
  for (const s of [-1, 1]) {
    const v = s * 0.559;
    p.rod(0x3b3027, [-2.38, 0.812, s * 0.944], [5.372, 1.117, s * 0.966], 0.025);
    p.rod(0x38271c, [-2.33, 2.261, v], [6.221, 1.609, v * 1.391], 0.016);
    p.rod(black, [-2.461, 1.978, v], [-2.29, 1.745, v], 0.123);
    p.rod(black, [-2.29, 1.745, v], [-2.204, 1.34, v], 0.089);
    p.bead(-2.645, 2.163, v, 0.195, 0.362, 0.255, green, navy);
    p.rod(cream, [-2.641, 2.361, v], [-2.46, 2.047, v + s * 0.26], 0.081);
    p.rod(cream, [-2.463, 2.049, v + s * 0.26], [-2.201, 2.21, v + s * 0.215], 0.079);
    p.bead(-2.19, 2.211, v + s * 0.214, 0.075, 0.084, 0.078, skin);
    p.bead(-2.625, 2.611, v, 0.136, 0.167, 0.128, skin);
    p.bead(-2.495, 2.61, v, 0.035, 0.038, 0.032, skin);
    p.bead(-2.516, 2.64, v + s * 0.078, 0.011, 0.013, 0.012, black);
    p.bead(-2.713, 2.622, v, 0.083, 0.127, 0.14, 0x5a331a);
    p.rod(cream, [-2.84, 2.765, v + s * 0.1], [-2.98, 3.047, v + s * 0.16], 0.038, 0.007);
    p.block(gold, -2.45, 2.159, v, 0.04, 0.082, 0.104);
    p.disc(green, -2.637, 2.731, v, 0.251);
    p.rod(green, [-2.637, 2.738, v], [-2.64, 2.893, v], 0.173, 0.121);
    p.disc(black, -2.641, 2.893, v, 0.122);
    p.rod(green, [-6.74, 1.351, s * 1.118], [-2.297, 1.351, s * 1.118], 0.119);
    for (let j = 0; j < 22; j++) {
      p.bead(
        -6.68 + j * 0.201,
        1.38 + 0.054 * cos(j * 1.27),
        s * 1.217,
        0.099,
        0.126,
        0.074,
        j % 3 ? cream : gold,
      );
      p.bead(-6.58 + j * 0.201, 1.241, s * 1.181, 0.109, 0.082, 0.063, j % 2 ? blue : green);
    }
  }
  for (let row = 0; row < 2; row++) {
    for (let j = 0; j < 5 - row; j++) {
      const x = -6.388 + 0.717 * j + 0.357 * row,
        y = 1.684 + 0.649 * row;
      for (const s of [-1, 1]) {
        const z = 0.502 * s;
        // Each tier nests in the hollows of the one below. Alternating
        // staves follow the belly outwards towards the centre of the cask.
        const where = (i: number, u: number, r: number): Point => [
          x + r * cos((i * turn) / 16),
          y + r * sin((i * turn) / 16),
          z + u * s,
        ];
        for (let i = 0; i < 16; i++) {
          const c = [0x93562d, 0xc58235, 0xa66839][i % 3]!;
          for (const e of [-1, 1])
            p.face(
              c,
              where(i, 0, 0.362),
              where(i + 1, 0, 0.362),
              where(i + 1, e * 0.426, 0.302),
              where(i, e * 0.426, 0.302),
            );
          p.face(c, [x, y, z + s * 0.426], where(i, 0.426, 0.305), where(i + 1, 0.426, 0.305));
        }
        for (const e of [-1, 1]) p.hoop(steel, x, y, z + e * 0.246, 0.343, 0.022, 12);
        p.hoop(blue, x, y, z + s * 0.42, 0.306, 0.034);
        p.hoop(navy, x, y, z + s * 0.43, 0.193, 0.017, 12);
        p.bead(x, y, z + s * 0.447, 0.106, 0.116, 0.027, gold);
      }
    }
  }
  return p;
}

function cartWheel() {
  const p = new Paint();
  p.hoop(steel, 0, 0, 0, 0.586, 0.061, 21);
  p.hoop(0x89482b, 0, 0, 0, 0.511, 0.062, 21);
  for (let i = 0; i < 14; i++) {
    const a = (turn * i) / 14;
    p.rod(gold, [0, 0, 0], [0.539 * cos(a), 0.539 * sin(a), 0], 0.043, 0.023);
  }
  p.rod(navy, [0, 0, -0.121], [0, 0, 0.121], 0.139);
  p.bead(0, 0, 0, 0.111, 0.114, 0.171, steel);
  return p;
}

export class Dray {
  readonly root = new Group();
  private readonly bodies: Mesh[] = [];
  private readonly heads: Mesh[] = [];
  private readonly wheels: Mesh[] = [];
  private readonly limbs: InstancedMesh[] = [];
  private readonly joint = new Object3D();
  private readonly hooves: InstancedMesh;
  private entered: number | null = null;
  private stridePose = 0;
  constructor(shop: Workshop) {
    const axle = cartWheel();
    const shadow: [number, number, number, number, number][] = [[-4.51, 0.063, 0, 6.59, 3.91]];
    shop.add(this.root, wagon());
    for (const side of [-1, 1]) {
      for (const x of [-5.909, -3.27]) {
        this.wheels.push(shop.add(this.root, axle, x, 0.663, 1.238 * side));
      }
    }
    const body = draughtHorse(),
      head = bridle();
    for (let i = 0; i < 6; i++) {
      const x = -0.655 + 2.864 * Math.floor(i / 2);
      const z = i % 2 ? 0.59 : -0.59;
      shadow.push([x, 0.054, z, 3.6, 1.561]);
      const b = shop.add(this.root, body, x, 0, z);
      this.bodies.push(b);
      this.heads.push(shop.add(b, head, 1.044, 2.031, 0));
    }
    shop.spots(this.root, shadow, true);
    const hoof = new Paint();
    hoof.rod(0x442f27, [0, 0.009, 0], [-0.024, 0.118, 0], 0.097, 0.074);
    hoof.disc(black, -0.024, 0.118, 0, 0.076);
    hoof.bead(-0.042, 0.137, 0, 0.104, 0.076, 0.093, cream, 0xa39780);
    this.hooves = shop.copies(this.root, hoof, 24);
    for (const [r, s, c] of [
      [0.156, 0.071, coat],
      [0.078, 0.047, black],
      [0.064, 0.039, cream],
    ] as const) {
      const tube = new Paint();
      tube.rod(c, [0, 0, 0], [1, 0, 0], r, s, 8, c === coat ? shine : c);
      tube.bead(1, 0, 0, 0.09, s, s, c);
      this.limbs.push(shop.copies(this.root, tube, 24));
    }
  }
  get step() {
    return this.stridePose;
  }
  private leg(i: number, root: Point, phase: number, front: boolean) {
    const x = root[0],
      z = root[2];
    // Four-beat walk. A planted hoof cancels the wagon's forward motion.
    // During swing it clears the paving and travels back to the next contact.
    const stance = 0.62;
    const flight = Math.max(0, (phase - stance) / (1 - stance));
    const lift = sin(PI * flight);
    const shift = stride * (stance / 2 - phase + flight * flight * (3 - 2 * flight));
    const fx = x + shift,
      fy = 0.187 + 0.218 * lift;
    const kneeX =
      x + (front ? 0.347 : -0.093) * shift + (front ? 0.135 : 0.144) + (front ? 0.14 : 0) * lift;
    const ankleX = fx - (front ? 0.061 : 0.17) - 0.088 * lift;
    const joints: Point[] = [
      root,
      [kneeX, 0.795 + 0.106 * lift, z],
      [ankleX, 0.415 + 0.169 * lift, z],
      [fx, fy, z],
    ];
    for (let j = 0; j < 3; j++) {
      const [x1, y1] = joints[j]!,
        [x2, y2] = joints[j + 1]!;
      const a = Math.atan2(y2 - y1, x2 - x1);
      this.joint.position.set(x1, y1, z);
      this.joint.rotation.z = a;
      this.joint.scale.set(Math.hypot(x2 - x1, y2 - y1), 1, 1);
      this.joint.updateMatrix();
      this.limbs[j]!.setMatrixAt(i, this.joint.matrix);
    }
    this.joint.position.set(fx + 0.039, fy - 0.137, z);
    this.joint.rotation.z = -0.31 * lift;
    this.joint.scale.setScalar(1);
    this.joint.updateMatrix();
    this.hooves.setMatrixAt(i, this.joint.matrix);
    if (i === 18) this.stridePose = this.joint.position.x;
  }
  update(m: number, t: number) {
    this.root.visible = Math.abs(m - 3410) < 170;
    if (!this.root.visible) {
      this.entered = null;
      return null;
    }
    // Place the team at the encounter even when resuming part-way into a
    // race. This 197-second work stage moves at 1477.5 / 197 = 7.5 m/s.
    // On preview and reduced motion frames the clock is exactly zero.
    if (t && this.entered === null) this.entered = t + (3410 - m) / 7.5;
    const travelled = t ? speed * (t - this.entered!) : 0;
    for (const wheel of this.wheels) wheel.rotation.z = -travelled / 0.647;
    for (const [i, b] of this.bodies.entries()) {
      const clock = t * cadence + i * 0.171;
      b.position.y = 0.022 * sin(2 * turn * clock);
      this.heads[i]!.rotation.z = 0.073 * cos(2 * turn * clock - 0.73);
      for (let j = 0; j < 4; j++) {
        const front = j % 2 === 1;
        this.leg(
          4 * i + j,
          [
            b.position.x + (front ? 0.458 : -0.596),
            1.18 + b.position.y,
            b.position.z + (j < 2 ? -0.197 : 0.197),
          ],
          (clock + 0.25 * j) % 1,
          front,
        );
      }
    }
    for (const part of this.limbs) part.instanceMatrix.needsUpdate = true;
    this.hooves.instanceMatrix.needsUpdate = true;
    return 3410 + travelled;
  }
}
