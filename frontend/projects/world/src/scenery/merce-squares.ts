import { Group, type Mesh } from 'three/webgpu';
import {
  Paint,
  bright,
  ink,
  cream,
  red,
  blue,
  teal,
  walnut,
  sides,
  turn,
  sin,
  cos,
  PI,
  type Point,
  type Halo,
  type Workshop,
} from './merce-figures';

const shirt = 0xf01d38,
  skin = 0xe19a68,
  sash = 0x241428;

function body(p: Paint, fabric: number, helmet = false, dark = false) {
  const tone = dark ? 0xb67151 : skin;
  p.rings(
    0,
    0,
    [
      [0.79, 0.22, 0.126, sash],
      [0.956, 0.199, 0.141, ink],
      [0.963, 0.216, 0.152, fabric],
      [1.34, 0.251, 0.153, fabric],
      [1.402, 0.201, 0.123, fabric],
      [1.426, 0.101, 0.074, red],
    ],
    7,
  );
  p.rings(
    0,
    0,
    [
      [1.411, 0.057, 0.065, tone],
      [1.489, 0.087, 0.126, tone],
      [1.644, 0.127, 0.133, tone],
      [1.709, 0.083, 0.091, tone],
    ],
    7,
  );
  p.rings(
    0,
    -0.019,
    [
      [1.541, 0.126, 0.124, helmet ? ink : walnut],
      [1.667, 0.147, 0.161, helmet ? red : ink],
      [1.769, 0.068, 0.075, helmet ? shirt : ink],
      [1.786, 0.002, 0.003, ink],
    ],
    7,
  );
  p.panel(0, 1.566, 0.108, 0.089, 0.112, tone, tone, 7);
}
function member(base: boolean, helmet: boolean) {
  const p = new Paint();
  body(p, shirt, helmet, base);
  for (const s of sides) {
    const ankle: Point = [s * 0.157, 0.061, 0.032],
      knee: Point = [s * 0.149, 0.447, 0.086],
      elbow: Point = [s * 0.296, 1.599, 0.13],
      hand: Point = [s * 0.211, 1.846, 0.079];
    p.rod(bright, [s * 0.099, 0.842, 0.006], knee, 0.108, 0.085, 6, cream);
    p.rod(cream, knee, ankle, 0.088, 0.061, 6, bright);
    p.rod(skin, ankle, [s * 0.151, 0.043, 0.177], 0.063, 0.044, 5);
    if (base) p.box(s * 0.157, 0.048, 0.07, 0.138, 0.096, 0.222, ink);
    p.rod(red, [s * 0.207, 1.331, 0], elbow, 0.087, 0.071, 6, shirt);
    p.rod(base ? red : skin, elbow, hand, 0.073, 0.052, 6);
    p.rod(skin, hand, [s * 0.162, 1.959, 0.089], 0.057, 0.046, 5);
  }
  return p;
}

function crown(p: Paint, y: number) {
  // A crouched acotxador spans the dosos. The enxaneta reaches over the back.
  for (const s of sides) {
    const knee: Point = [0.041, y + 0.144, s * 0.159];
    p.rod(cream, [-0.211, y + 0.054, s * 0.15], knee, 0.059, 0.064, 7);
    p.rod(bright, knee, [-0.149, y + 0.346, s * 0.121], 0.059, 0.073, 7);
    p.rod(shirt, [0.18, y + 0.302, s * 0.13], [0.31, y + 0.069, s * 0.143], 0.061, 0.044, 6);
  }
  p.rod(sash, [-0.18, y + 0.342, 0], [-0.065, y + 0.343, 0], 0.168, 0.151);
  p.rod(shirt, [-0.068, y + 0.346, 0], [0.209, y + 0.338, 0], 0.139, 0.149);
  p.bead(0.303, y + 0.348, 0, 0.106, 0.096, 0.109, shirt, skin);
  for (const s of sides) {
    p.rod(bright, [s * 0.089, y + 0.647, 0], [s * 0.211, y + 0.402, 0.116], 0.071, 0.054);
    p.rod(cream, [s * 0.211, y + 0.402, 0.116], [s * 0.128, y + 0.135, 0.206], 0.061, 0.033);
  }
  p.rod(sash, [0, y + 0.597, 0], [0, y + 0.714, 0], 0.152, 0.147);
  p.rod(shirt, [0, y + 0.712, 0], [0, y + 1.064, 0], 0.149, 0.164);
  p.bead(0, y + 1.174, 0.047, 0.102, 0.139, 0.109, skin);
  p.bead(0, y + 1.241, 0.021, 0.117, 0.099, 0.129, shirt, ink);
  p.rod(shirt, [0.149, y + 1, 0], [0.265, y + 0.67, 0.106], 0.072, 0.048);
  p.rod(skin, [0.265, y + 0.67, 0.106], [0.216, y + 0.439, 0.109], 0.043, 0.032);
}

export class Castell {
  readonly root = new Group();
  readonly arm: Mesh;
  constructor(shop: Workshop) {
    const stack = new Paint(),
      foot = member(true, false),
      level = member(false, false),
      light = member(false, true);
    // A broad pinya braces the first group of four from all directions.
    for (let ring = 0; ring < 3; ring++) {
      const count = 10 + ring * 6,
        r = 0.938 + 0.47 * ring;
      for (let i = 0; i < count; i++) {
        const a = ((i + 0.31 * ring) * turn) / count;
        stack.add(foot, sin(a) * r, 0, cos(a) * r, a + PI, 0.958 + 0.051 * sin(2.37 * i));
      }
    }
    let z = 0;
    for (const scale of [1, 1, 0.968, 0.92, 0.853]) {
      for (let i = 0; i < 4; i++) {
        const a = ((i + 0.286) * turn) / 4;
        stack.add(z ? level : foot, 0.433 * sin(a), z, 0.433 * cos(a), a + PI, scale);
      }
      z += 1.389 * scale;
    }
    for (const s of sides) stack.add(light, s * 0.28, z, 0, (-s * PI) / 2, 0.749);
    z += 1.389 * 0.749;
    crown(stack, z);
    shop.add(this.root, stack);
    shop.shadows(this.root, [[0, 0]], 3.2, 2.87);
    const arm = new Paint();
    arm.rod(red, [0, 0, 0], [0, 0.201, 0], 0.066, 0.049);
    arm.rod(skin, [0, 0.194, 0], [0.062, 0.407, 0.031], 0.048, 0.029);
    arm.bead(0.066, 0.452, 0.046, 0.046, 0.055, 0.022, skin);
    for (let i = 0; i < 4; i++)
      arm.rod(
        skin,
        [0.039 + 0.018 * i, 0.486, 0.046],
        [0.021 + 0.028 * i, 0.549, 0.041],
        0.009,
        0.007,
        4,
      );
    this.arm = shop.add(this.root, arm, -0.118, z + 1.005, 0.019);
  }
}

/** Feet keep their radius while two alternating lines of hands rise and fall together. */
export class Sardana {
  readonly root = new Group();
  private readonly links: Mesh[] = [];
  private readonly dancers = new Group();
  constructor(shop: Workshop) {
    const count = 12,
      radius = 2.31;
    const bodies = new Paint(),
      legs = new Paint();
    for (const s of sides) {
      legs.rod(ink, [s * 0.11, 0.846, 0], [s * 0.158, 0.47, 0.071], 0.106, 0.078);
      legs.rod(ink, [s * 0.158, 0.47, 0.071], [s * 0.172, 0.091, 0.053], 0.078, 0.068);
      legs.box(s * 0.172, 0.056, 0.098, 0.161, 0.104, 0.296, walnut);
    }
    const toe: [number, number][] = [];
    for (let i = 0; i < count; i++) {
      const a = (turn * i) / count,
        x = radius * sin(a),
        z = radius * cos(a);
      const blouse = [bright, blue, cream, teal][i % 4]!;
      const person = new Paint();
      person.add(legs, 0, 0, 0);
      body(person, blouse, false, i % 3 === 1);
      if (i % 2 === 0)
        person.rings(
          0,
          0,
          [
            [0.279, 0.373, 0.291, red],
            [0.331, 0.383, 0.299, cream],
            [0.778, 0.201, 0.147, bright],
          ],
          10,
        );
      person.rings(
        0,
        0,
        [
          [0.796, 0.23, 0.161, red],
          [0.948, 0.229, 0.161, red],
        ],
        8,
      );
      bodies.add(person, x, 0, z, a + PI);
      toe.push([x, z]);
      // Each pair of neighbours rotates a linked set of arms about
      // the line between their shoulders. Both hands keep the same grip.
      const angle = a + PI / count;
      const centre = radius * cos(PI / count) + 0.213 * sin(PI / count);
      const half = radius * sin(PI / count) - 0.213 * cos(PI / count);
      const pair = new Paint();
      for (const s of sides) {
        const elbow: Point = [s * (half * 0.5 + 0.071), 0.036, 0.042];
        const sleeve = s < 0 ? blouse : [bright, blue, cream, teal][(i + 1) % 4]!;
        pair.rod(sleeve, [s * half, 0, 0], elbow, 0.084, 0.062, 6);
        pair.rod(skin, elbow, [0, 0.274, 0.063], 0.062, 0.046, 6);
      }
      pair.bead(0, 0.274, 0.063, 0.074, 0.064, 0.067, skin);
      const link = shop.add(this.dancers, pair, centre * sin(angle), 1.323, centre * cos(angle));
      link.rotation.order = 'YXZ';
      link.rotation.y = angle;
      this.links.push(link);
    }
    this.root.add(this.dancers);
    shop.add(this.dancers, bodies);
    shop.shadows(this.dancers, toe, 0.451, 0.513);
  }
  at(t: number) {
    const angle = -1.023 + 0.913 * sin(t * 2.11);
    for (const link of this.links) link.rotation.x = angle;
    return this.links[0]!.position.y + 0.274 * cos(angle) - 0.063 * sin(angle);
  }
}

export class Fountain {
  readonly root = new Group();
  private readonly circles: Mesh[] = [];
  constructor(shop: Workshop) {
    // One draw per concentric ring. Segments along a quadratic form tapering jets.
    for (let j = 0; j < 3; j++) {
      const stream = new Paint();
      const r = [7.68, 5.34, 2.045][j]!;
      const colours = [0x38ccff, 0xf95dc4, 0xffeb82];
      const count = 42 - j * 9;
      for (let i = 0; i < count; i++) {
        const a = (i * turn) / count;
        const height = [3.84, 5.1, 8.7][j]! * (0.91 + 0.098 * sin(a * 6));
        const span = [1.01, 2.1, -1.23][j]!;
        const tip = (u: number): Point => [
          (r + u * span) * sin(a),
          4 * u * (1 - u) * height,
          (r + u * span) * cos(a),
        ];
        for (let l = 0; l < 8; l++) {
          const c = l === 3 || l === 4 ? bright : colours[j]!;
          stream.rod(c, tip(l / 8), tip((l + 1) / 8), 0.094, 0.082, 4);
        }
      }
      this.circles.push(shop.add(this.root, stream, 0, [0.71, 1.14, 1.46][j]!, 0, true));
    }
    const beams: Halo[] = [];
    for (let i = 0; i < 9; i++) {
      const a = (i - 4) * 0.259;
      beams.push([-sin(a) * 40, 12 + cos(a) * 40, -84, 2.618, 81, 0xa2caff, 0.24, a]);
    }
    beams.push([0, 4, 1, 8, 7, 0xf664bf, 0.226]);
    shop.halos(this.root, beams);
  }
  at(t: number) {
    for (let i = 0; i < this.circles.length; i++) {
      this.circles[i]!.scale.y = 0.87 + 0.29 * sin(t * 1.43 + i * 2.18);
    }
    return this.circles[2]!.scale.y * 8.7;
  }
}
