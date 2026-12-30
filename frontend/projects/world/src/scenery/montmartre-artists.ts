import { Group, type Mesh } from 'three/webgpu';
import {
  Paint,
  bright,
  blue,
  red,
  gold,
  cream,
  sides,
  iron,
  ink,
  walnut,
  sin,
  cos,
  PI,
  face,
  coat,
  type Workshop,
} from './montmartre-figures';

const peach = 0xf4ad75;

function trousers(p: Paint, seated = false) {
  for (const s of sides) {
    const y = seated ? 0.57 : 0.872;
    p.rod(ink, [s * 0.102, y, 0], [s * 0.145, 0.476, seated ? 0.454 : 0.031], 0.111, 0.092);
    p.rod(
      ink,
      [s * 0.145, 0.48, seated ? 0.454 : 0.031],
      [s * 0.148, 0.096, seated ? 0.376 : 0],
      0.087,
      0.059,
    );
    p.bead(s * 0.148, 0.063, seated ? 0.426 : 0.065, 0.088, 0.063, 0.15, walnut);
  }
}

export class Accordion {
  readonly root = new Group();
  private readonly bellows: Mesh;
  private readonly bass: Mesh;
  private readonly sleeve: Mesh;

  constructor(shop: Workshop) {
    const p = new Paint();
    trousers(p, true);
    for (const s of sides) {
      p.rod(walnut, [s * 0.161, 0.56, -0.115], [s * 0.192, 0.008, 0.179], 0.021);
      p.rod(walnut, [s * 0.161, 0.56, 0.115], [s * 0.192, 0.008, -0.179], 0.021);
    }
    p.box(0, 0.457, 0, 0.44, 0.054, 0.41, walnut);
    p.box(-0.208, 0.913, 0.276, 0.214, 0.494, 0.202, red, ink);
    for (let i = 0; i < 12; i++) {
      p.box(-0.236, 0.706 + i * 0.037, 0.389, 0.119, 0.032, 0.032, bright);
      if (i % 7 !== 0 && i % 7 !== 3)
        p.box(-0.209, 0.724 + i * 0.037, 0.411, 0.067, 0.017, 0.034, ink);
    }
    p.rod(cream, [-0.204, 1.055, 0], [-0.418, 0.857, 0.196], 0.092, 0.075);
    p.rod(cream, [-0.418, 0.857, 0.196], [-0.337, 0.909, 0.429], 0.075, 0.051);
    p.bead(-0.291, 0.916, 0.451, 0.088, 0.057, 0.043, peach);
    shop.add(this.root, p);
    const head = new Paint();
    coat(head, iron, cream);
    face(head, peach, walnut, ink);
    head.box(0, 0.072, 0.131, 0.105, 0.021, 0.018, walnut);
    shop.add(this.root, head, 0, 1.207, 0).rotation.x = 0.096;
    const folds = new Paint();
    for (let j = 0; j < 15; j++) {
      const x = j / 15;
      folds.box(x, 0.0, 0.0, 0.071, 0.444, 0.165, ink);
      folds.box(x, 0.0, 0.0, 0.033, 0.463, 0.185, red, cream);
    }
    this.bellows = shop.add(this.root, folds, -0.097, 0.919, 0.276);
    const end = new Paint();
    end.box(0.04, 0, 0, 0.096, 0.472, 0.213, red, ink);
    for (let j = 0; j < 6; j++)
      end.bead(0.044, 0.041 * j - 0.14, 0.111, 0.011, 0.011, 0.012, cream);
    end.bead(0.104, -0.011, 0.009, 0.038, 0.091, 0.059, peach);
    this.bass = shop.add(this.root, end, 0, 0.917, 0.279);
    const arm = new Paint();
    arm.rod(cream, [0, 0, 0], [0, 0, 1], 0.088, 0.053);
    this.sleeve = shop.add(this.root, arm, 0.219, 1.048, 0.026);
    shop.shadows(this.root, [[0, 0.113]], 0.458, 0.594);
  }

  update(time: number) {
    const span = 0.305 + 0.122 * sin(time * 2.21) + 0.027 * sin(time * 4.42);
    this.bellows.scale.x = span;
    this.bass.position.x = span - 0.108;
    const dx = this.bass.position.x + 0.104 - this.sleeve.position.x;
    this.sleeve.scale.z = Math.hypot(dx, 0.137, 0.253);
    this.sleeve.rotation.set(
      Math.atan2(0.137, Math.hypot(dx, 0.253)),
      Math.atan2(dx, 0.253),
      0,
      'YXZ',
    );
    return this.bellows.scale.x;
  }
}

export class Picker {
  readonly root = new Group();
  private readonly arm = new Group();
  private readonly basket: Mesh;
  constructor(shop: Workshop) {
    const p = new Paint();
    trousers(p);
    p.rod(blue, [-0.189, 1.25, 0.059], [-0.411, 1.11, 0.048], 0.097, 0.073);
    p.rod(blue, [-0.411, 1.11, 0.048], [-0.519, 1.135, 0.284], 0.077, 0.051);
    p.bead(-0.52, 1.135, 0.295, 0.053, 0.069, 0.055, peach);
    shop.add(this.root, p);
    const torso = new Paint();
    face(torso, peach, ink, red);
    coat(torso, blue, ink);
    shop.add(this.root, torso, 0, 1.405, 0.257).rotation.x = 0.419;
    this.root.add(this.arm);
    this.arm.position.set(0.198, 1.281, 0.181);
    const sleeve = new Paint();
    sleeve.rod(blue, [0, 0, 0], [0.14, -0.36, 0.017], 0.096, 0.075);
    sleeve.rod(blue, [0.14, -0.36, 0.017], [0.147, -0.537, 0.237], 0.077, 0.047);
    sleeve.bead(0.149, -0.552, 0.24, 0.059, 0.072, 0.064, peach);
    shop.add(this.arm, sleeve);
    const pail = new Paint();
    for (const s of sides) pail.rod(ink, [0, 0, 0], [s * 0.217, -0.204, 0], 0.014);
    pail.rings(0, 0, [
      [-0.595, 0.147, 0.147, 0xdc6610],
      [-0.196, 0.216, 0.216, gold],
      [-0.183, 0.232, 0.232, cream],
    ]);
    for (let j = 0; j < 13; j++)
      pail.bead(
        0.143 * sin(2 * j),
        -0.205 + 0.035 * cos(j),
        0.139 * cos(2 * j),
        0.067,
        0.064,
        0.066,
        0x532643,
      );
    this.basket = shop.add(this.arm, pail, 0.149, -0.552, 0.24);
    shop.shadows(this.root, [[0.097, 0.158]], 0.538, 0.64);
  }
  update(time: number) {
    this.arm.rotation.x = -0.481 - 0.446 * sin(time * 1.715);
    this.basket.rotation.x = -this.arm.rotation.x;
    return this.basket.rotation.x;
  }
}

function canvas(p: Paint, n: number) {
  p.box(-0.128, 1.277, 0, 0.868, 0.771, 0.054, walnut);
  p.box(-0.128, 1.277, 0.031, 0.79, 0.706, 0.019, n === 0 ? 0x70bde7 : cream);
  if (n === 0) {
    p.box(-0.128, 1.073, 0.051, 0.788, 0.29, 0.013, 0x5e8e53);
    for (const [x, y] of [
      [-0.126, 1.477],
      [-0.313, 1.324],
      [0.064, 1.324],
    ] as const) {
      p.box(x, y - 0.162, 0.066, 0.2, 0.321, 0.022, bright);
      p.panel(x, y, 0.08, 0.104, 0.124, cream);
      p.panel(x, y - 0.16, 0.082, 0.04, 0.088, ink);
    }
  } else if (n === 1) {
    p.panel(-0.131, 1.383, 0.067, 0.177, 0.186, ink);
    p.panel(-0.055, 1.31, 0.068, 0.115, 0.144, ink);
    p.panel(0.014, 1.335, 0.07, 0.051, 0.033, ink);
    p.box(-0.154, 1.173, 0.069, 0.14, 0.246, 0.027, ink);
    p.panel(-0.122, 1.046, 0.067, 0.233, 0.105, ink);
    p.panel(-0.169, 1.539, 0.081, 0.197, 0.07, red);
  } else {
    for (let i = 0; i < 4; i++) {
      const x = -0.435 + i * 0.194,
        y = 1.26 + 0.063 * sin(2 * i);
      p.box(x, y - 0.107, 0.061, 0.186, 0.22, 0.01, [gold, red, iron, blue][i]!);
      p.face(ink, [x - 0.104, y, 0.081], [x, y + 0.177, 0.081], [x + 0.105, y, 0.081]);
    }
  }
}

export class Portraitist {
  readonly root = new Group();
  private readonly arm: Mesh;
  constructor(shop: Workshop, n: number) {
    const p = new Paint();
    canvas(p, n);
    for (const side of sides) {
      p.rod(walnut, [-0.128 + side * 0.317, 0, 0], [-0.128 + side * 0.09, 1.833, 0], 0.034);
    }
    p.rod(walnut, [-0.108, 0, -0.568], [-0.108, 1.786, 0], 0.038);
    p.box(-0.128, 0.879, 0.032, 0.982, 0.074, 0.19, 0xb87a36);
    p.box(0.031, 0.684, 0.186, 0.45, 0.058, 0.258, walnut);
    for (let i = 0; i < 6; i++)
      p.bead(
        -0.152 + i * 0.071,
        0.725,
        0.183,
        0.028,
        0.016,
        0.038,
        [red, gold, blue, iron, bright, ink][i]!,
      );
    shop.add(this.root, p);
    const body = new Paint(),
      jacket = new Paint();
    trousers(body);
    body.rod(cream, [0.203, 1.329, 0.073], [0.262, 1.036, 0.13], 0.081, 0.06);
    body.rod(peach, [0.262, 1.036, 0.13], [0.227, 1.027, 0.313], 0.06, 0.039);
    body.bead(0.232, 1.033, 0.316, 0.047, 0.059, 0.06, peach);
    body.disc(walnut, 0.243, 1.073, 0.348, 0.137, 9);
    body.bead(0.188, 1.089, 0.417, 0.032, 0.018, 0.024, red);
    body.bead(0.26, 1.089, 0.417, 0.033, 0.014, 0.022, gold);
    const sitter = n === 1 ? 0x965230 : peach;
    face(jacket, sitter, ink, [blue, red, ink][n]!);
    coat(jacket, [cream, 0xdd8039, 0x8eaba7][n]!, bright);
    const artist = new Group();
    artist.position.set(0.447, 0, 0.472);
    artist.rotation.y = -PI * 0.701;
    this.root.add(artist);
    shop.add(artist, body);
    shop.add(artist, jacket, 0, 1.52, 0.053).rotation.x = 0.131;
    const hand = new Paint();
    hand.rod(cream, [0, 0, 0], [-0.148, -0.114, -0.071], 0.083, 0.061);
    hand.rod(sitter, [-0.148, -0.114, -0.071], [-0.277, 0.003, -0.195], 0.058, 0.036);
    hand.bead(-0.278, 0.0, -0.194, 0.063, 0.051, 0.044, sitter);
    hand.rod(walnut, [-0.21, -0.064, -0.086], [-0.393, 0.137, -0.321], 0.019, 0.007);
    hand.rod(red, [-0.394, 0.137, -0.321], [-0.402, 0.143, -0.336], 0.026, 0.01);
    this.arm = shop.add(this.root, hand, 0.312, 1.302, 0.421);
    shop.shadows(
      this.root,
      [
        [0, 0.181],
        [0.461, 0.503],
      ],
      0.521,
      0.504,
    );
  }
  update(phase: number) {
    this.arm.rotation.z = 0.303 * sin(phase);
    return this.arm.rotation.z;
  }
}
