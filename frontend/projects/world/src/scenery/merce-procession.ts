import { Box3, Group } from 'three/webgpu';
import {
  Paint,
  bright,
  ink,
  cream,
  red,
  blue,
  gold,
  teal,
  walnut,
  sides,
  turn,
  sin,
  cos,
  type Point,
  type Halo,
  type Workshop,
} from './merce-figures';

const skin = 0xf1b67d,
  peach = 0xcf8052,
  plum = 0x64192c,
  carmine = 0xd92134;

const hip = 0.835,
  ankle = 0.104,
  length = 0.403;

class Leg {
  private readonly thigh = new Group();
  private readonly shin = new Group();
  private readonly shoe = new Group();

  constructor(shop: Workshop, parent: Group, side: number) {
    const upper = new Paint(),
      lower = new Paint(),
      boot = new Paint();
    upper.rod(ink, [0, 0, 0], [0, -length, 0], 0.107, 0.083);
    lower.bead(0, 0, 0, 0.083, 0.084, 0.085, ink);
    lower.rod(ink, [0, 0, 0], [0, -length, 0], 0.081, 0.054);
    boot.bead(0, -0.027, 0.042, 0.086, 0.077, 0.154, walnut, ink);
    boot.box(0, -0.089, 0.05, 0.153, 0.031, 0.245, ink);
    shop.add(this.thigh, upper);
    shop.add(this.shin, lower);
    shop.add(this.shoe, boot);
    this.thigh.position.set(side * 0.109, hip, 0);
    this.shin.position.y = this.shoe.position.y = -length;
    this.thigh.add(this.shin);
    this.shin.add(this.shoe);
    parent.add(this.thigh);
  }
  step(cycle: number) {
    // Dance in place. Keep the sole planted during stance. Ease both ends of
    // the forward step to zero velocity and use the forward-knee solution.
    const u = Math.max(0, 2 * (cycle - Math.floor(cycle)) - 1);
    const stride = sin(turn * 0.5 * u) ** 2;
    const z = (0.203 + 0.068 * sin(turn * u)) * stride;
    const down = hip - ankle - 0.167 * stride;
    const middle = -Math.atan2(z, down);
    const bend = Math.acos(Math.min(1, Math.hypot(z, down) / (2 * length)));
    this.thigh.rotation.x = middle - bend;
    this.shin.rotation.x = 2 * bend;
    this.shoe.rotation.x = -middle - bend;
    return this.thigh.rotation.x;
  }
}

function mask(p: Paint, small: boolean, shawl: boolean) {
  const hair = shawl ? 0x582c22 : 0x29192a;
  p.rings(
    0,
    0,
    [
      [-0.346, 0.129, 0.16, peach],
      [-0.287, 0.247, 0.25, skin],
      [-0.144, 0.307, 0.312, skin],
      [0.078, 0.322, 0.324, skin],
      [0.243, 0.271, 0.284, skin],
      [0.31, 0.126, 0.15, hair],
    ],
    16,
  );
  p.bead(0, 0.251, -0.07, 0.347, 0.155, 0.335, hair);
  p.bead(0, 0.012, -0.207, 0.296, 0.289, 0.156, hair);
  p.bead(0.006, -0.074, 0.328, small ? 0.091 : 0.066, 0.08, small ? 0.11 : 0.073, peach);
  for (const s of sides) {
    p.bead(s * 0.326, -0.055, -0.013, 0.053, 0.087, 0.042, skin, peach);
    p.panel(0.129 * s, 0.016, 0.306, 0.079, 0.047, bright, cream);
    p.panel(0.126 * s, 0.016, 0.321, 0.031, 0.039, ink);
    p.panel(0.119 * s, 0.032, 0.332, 0.009, 0.011, bright);
    p.rod(hair, [s * 0.062, 0.101, 0.312], [s * 0.207, 0.119, 0.258], 0.026, 0.012);
    p.panel(s * 0.195, -0.123, 0.246, 0.05, 0.031, 0xee8467, peach);
    if (shawl) {
      p.bead(s * 0.319, -0.18, 0.014, 0.028, 0.051, 0.033, gold);
      p.bead(s * 0.236, 0.173, 0.191, 0.084, 0.142, 0.078, hair);
    }
  }
  if (small) {
    // The wearer looks out through the open mouth of the capgròs.
    p.panel(0, -0.207, 0.307, 0.144, 0.089, ink, plum);
    p.box(0, -0.144, 0.319, 0.16, 0.032, 0.031, cream);
  } else if (shawl) {
    p.panel(0, -0.191, 0.302, 0.079, 0.028, carmine);
    p.bead(0, 0.189, -0.364, 0.184, 0.178, 0.117, hair);
    for (let i = 0; i < 7; i++)
      p.bead(
        0.273 + 0.058 * cos((turn * i) / 7),
        0.211 + 0.059 * sin((turn * i) / 7),
        0.266,
        0.034,
        0.037,
        0.024,
        cream,
      );
    p.bead(0.273, 0.211, 0.274, 0.04, 0.039, 0.035, gold);
  } else {
    for (const s of sides)
      p.rod(hair, [0, -0.147, 0.321], [s * 0.172, -0.207, 0.237], 0.042, 0.021);
  }
  if (!shawl || small) {
    const cloth = shawl ? blue : red;
    p.rings(0, 0, [
      [0.14, 0.333, 0.337, ink],
      [0.206, 0.345, 0.354, ink],
      [0.207, 0.349, 0.359, cloth],
      [0.317, 0.343, 0.342, cloth],
      [0.408, 0.275, 0.307, cloth],
      [0.461, 0.147, 0.226, cloth],
      [0.474, 0.001, 0.001, cloth],
    ]);
    p.bead(0.19, 0.394, 0.141, 0.214, 0.099, 0.202, cloth, shawl ? teal : plum);
  }
}

function giant(shawl: boolean) {
  const p = new Paint(),
    cloth = shawl ? teal : ink,
    sash = shawl ? gold : carmine;
  // Bell-shaped hollow skirt, stiff waist, fitted torso and carved head.
  p.rings(
    0,
    0,
    [
      [0.161, 0.742, 0.643, cloth],
      [0.248, 0.77, 0.664, sash],
      [0.36, 0.762, 0.65, cloth],
      [1.53, 0.638, 0.569, cloth],
      [2.36, 0.401, 0.32, cloth],
      [2.38, 0.431, 0.355, sash],
      [2.56, 0.433, 0.352, sash],
      [2.58, 0.423, 0.337, cloth],
      [3.12, 0.497, 0.302, cloth],
      [3.263, 0.37, 0.246, cloth],
      [3.345, 0.156, 0.135, cream],
    ],
    22,
  );
  p.rod(skin, [0, 3.327, 0], [0, 3.585, 0], 0.142);
  const head = new Paint();
  mask(head, false, shawl);
  p.add(head, 0, 3.809, 0.02, 0, 1.16);
  // A narrow plaited border follows the hem in the round.
  for (let i = 0; i < 22; i++) {
    const a = (turn * i) / 22,
      b = (turn * (i + 1)) / 22,
      mid = (a + b) * 0.5;
    const low: Point = [0.754 * cos(mid), 0.405, 0.652 * sin(mid)];
    const high: Point = [0.738 * cos(mid), 0.735, 0.639 * sin(mid)];
    p.face([sash, gold, cloth, sash], low, [0.75 * cos(a), 0.556, 0.652 * sin(a)], high, [
      0.75 * cos(b),
      0.556,
      0.652 * sin(b),
    ]);
    p.rod(
      gold,
      [0.743 * cos(a), 0.816, 0.646 * sin(a)],
      [0.743 * cos(b), 0.816, 0.646 * sin(b)],
      0.016,
      0.016,
      4,
    );
  }
  if (shawl) {
    for (let i = 0; i < 19; i++) {
      const a = (turn * (i + 0.3)) / 19;
      const b = (turn * (i + 0.62)) / 19;
      p.face(
        0x598772,
        [0.755 * cos(a), 0.397, 0.654 * sin(a)],
        [0.755 * cos(b), 0.397, 0.654 * sin(b)],
        [0.612 * cos(a), 1.98, 0.5 * sin(a)],
      );
    }
    for (const s of sides) {
      p.face(
        [0xff3644, red, plum],
        [s * 0.547, 3.25, 0.052],
        [0, 3.023, 0.338],
        [s * 0.244, 2.74, 0.328],
      );
      for (let j = 0; j < 9; j++) {
        const x = s * (0.027 * j),
          y = 3.036 - 0.031 * j;
        p.rod(cream, [x, y, 0.352], [x + s * 0.055, y - 0.143, 0.366], 0.012, 0.004, 5);
      }
    }
    p.face(cream, [-0.304, 3.292, 0.235], [0.304, 3.292, 0.235], [0, 3.01, 0.351]);
    for (let j = 0; j < 8; j++) p.panel(0, 1.07 + j * 0.136, 0.647 - j * 0.032, 0.032, 0.037, gold);
  } else {
    p.face(cream, [-0.31, 3.281, 0.239], [0.31, 3.281, 0.239], [0, 2.645, 0.38]);
    p.box(0, 3.222, 0.293, 0.275, 0.099, 0.114, red);
    for (const s of sides) {
      p.rod(gold, [s * 0.361, 3.213, 0.189], [0, 2.73, 0.394], 0.019, 0.022, 5);
      p.face(
        [0x36294d, 0x483252, 0x312049],
        [s * 0.301, 1.037, 0.513],
        [s * 0.54, 0.845, 0.432],
        [s * 0.28, 2.37, 0.242],
      );
    }
    p.bead(0, 2.73, 0.393, 0.073, 0.092, 0.037, gold);
    p.panel(0, 2.73, 0.424, 0.038, 0.047, blue);
    for (let j = 0; j < 4; j++) p.bead(0.104, 2.662 + j * 0.101, 0.342, 0.032, 0.032, 0.031, gold);
    p.face(
      carmine,
      [0.125, 2.517, 0.387],
      [0.271, 2.474, 0.397],
      [0.31, 1.389, 0.536],
      [0.172, 1.334, 0.586],
    );
  }
  for (const s of sides) {
    const elbow: Point = [s * 0.621, 2.664, 0.082],
      hand: Point = [s * 0.729, 2.46 + (shawl && s > 0 ? 0.48 : 0), 0.6];
    p.rod(cloth, [s * 0.421, 3.116, 0.015], elbow, 0.211, 0.139, 10);
    p.bead(...elbow, 0.149, 0.147, 0.154, cloth);
    p.rod(shawl ? cream : ink, elbow, hand, 0.148, 0.099);
    p.bead(...hand, 0.116, 0.147, 0.109, skin, peach);
    if (shawl && s > 0) {
      for (let i = 0; i < 11; i++) {
        const a = (turn * i) / 11;
        const bud: Point = [
          hand[0] + 0.173 * cos(a),
          hand[1] + 0.39 + 0.115 * sin(a),
          0.704 + 0.144 * sin(a),
        ];
        p.rod(teal, hand, bud, 0.013, 0.014, 5);
        p.bead(...bud, 0.081, 0.091, 0.077, i % 2 ? cream : red);
      }
    }
  }
  return p;
}
function dancer(shawl: boolean) {
  const p = new Paint(),
    shirt = shawl ? cream : gold;
  p.rings(0, 0, [
    [0.768, 0.211, 0.154, carmine],
    [0.948, 0.213, 0.163, carmine],
    [0.951, 0.212, 0.161, shirt],
    [1.279, 0.243, 0.17, shirt],
    [1.319, 0.165, 0.154, carmine],
  ]);
  const head = new Paint();
  mask(head, true, shawl);
  p.add(head, 0, 1.75, 0, 0, 1.39);
  for (const s of sides) {
    p.rod(shirt, [s * 0.17, 1.21, 0], [s * 0.409, 1.02, 0], 0.091, 0.071);
    p.rod(skin, [s * 0.409, 1.02, 0], [s * 0.51, 1.24, 0.144], 0.067, 0.049);
    p.bead(s * 0.51, 1.24, 0.144, 0.063, 0.082, 0.069, skin);
  }
  return p;
}

export class Dancer {
  readonly root = new Group();
  private readonly body = new Group();
  private readonly legs: Leg[];
  // The enclosing circle includes outstretched hands at every turn.
  readonly radius: number;
  constructor(shop: Workshop, small: boolean, shawl: boolean) {
    this.root.add(this.body);
    shop.add(this.body, small ? dancer(shawl) : giant(shawl));
    this.legs = sides.map((s) => new Leg(shop, this.root, s));
    const { min, max } = new Box3().setFromObject(this.body, true);
    this.radius = Math.hypot(Math.max(-min.x, max.x), Math.max(-min.z, max.z)) + 0.101;
    shop.shadows(this.root, [[0, 0]], small ? 0.54 : 1.12, small ? 0.47 : 0.972);
  }
  at(cycle: number, angle: number) {
    this.body.rotation.y = angle;
    this.body.position.y = 0.037 * sin(turn * cycle) ** 2;
    return this.legs[0]!.step(cycle) - this.legs[1]!.step(cycle + 0.5);
  }
  get angle() {
    return this.body.rotation.y;
  }
}

const drac = 0x307ed3,
  scale = 0x4dd5e4,
  throat = 0xeb3727,
  shadow = 0x102e59;
function runner(hood: number, drummer = false) {
  const p = new Paint();
  for (const s of sides) {
    const x = s * 0.139;
    p.rod(ink, [x, 0.92, -s * 0.04], [x, 0.1, -s * 0.179], 0.099, 0.083);
    p.box(x, 0.067, -s * 0.179 + 0.082, 0.168, 0.126, 0.293, ink);
    const elbow: Point = drummer ? [s * 0.306, 1.118, 0.114] : [s * 0.29, 1.64, -0.05];
    const palm: Point = drummer ? [s * 0.228, 1.09 + s * 0.071, 0.39] : [s * 0.23, 1.888, 0];
    p.rod(hood, [s * 0.17, 1.391, 0], elbow, 0.09, 0.08);
    p.rod(ink, elbow, palm, 0.077, 0.061);
    if (drummer) {
      p.bead(...palm, 0.061, 0.071, 0.072, skin);
      p.rod(cream, palm, [s * 0.102, 1.111 - s * 0.184, 0.638], 0.019, 0.016, 5);
    }
  }
  p.rings(0, 0, [
    [0.618, 0.321, 0.218, ink],
    [0.81, 0.287, 0.188, hood],
    [1.32, 0.279, 0.199, hood],
    [1.42, 0.169, 0.15, hood],
  ]);
  if (drummer) {
    p.rod(gold, [-0.201, 1.438, 0.113], [0.181, 0.912, 0.258], 0.044, 0.044, 6);
    p.rings(0, 0.414, [
      [0.476, 0.219, 0.224, gold],
      [0.521, 0.228, 0.228, red],
      [0.851, 0.254, 0.254, red],
      [0.891, 0.249, 0.249, gold],
    ]);
    p.disc(cream, 0, 0.889, 0.414, 0.25);
    for (let j = 0; j < 9; j++) {
      const a = (j * turn) / 9;
      p.rod(
        gold,
        [0.229 * cos(a), 0.481, 0.414 + 0.228 * sin(a)],
        [0.258 * cos(a), 0.888, 0.414 + 0.258 * sin(a)],
        0.011,
        0.016,
        4,
      );
    }
  }
  p.bead(0, 1.577, 0.04, 0.173, 0.217, 0.183, ink);
  p.rings(0, 0, [
    [1.41, 0.201, 0.224, hood],
    [1.73, 0.184, 0.149, hood],
    [1.909, 0.026, 0.021, hood],
  ]);
  p.panel(0, 1.567, 0.204, 0.128, 0.14, ink);
  p.panel(0, 1.583, 0.218, 0.098, 0.025, gold);
  for (const s of sides)
    p.rod(carmine, [s * 0.102, 1.716, 0], [s * 0.248, 1.935, 0.024], 0.069, 0.005, 6);
  for (let j = -2; j <= 2; j++) {
    const x = j * 0.085;
    p.face(red, [x - 0.065, 0.629, 0.208], [x + 0.065, 0.629, 0.208], [x + 0.078, 1.01, 0.19]);
    p.face(gold, [x - 0.031, 0.629, 0.211], [x + 0.041, 0.629, 0.211], [x + 0.018, 0.888, 0.203]);
  }
  return p;
}

export class Dragon {
  readonly root = new Group();
  readonly jaw;
  readonly snout = new Group();
  readonly radius: number;
  constructor(shop: Workshop) {
    const p = new Paint(),
      jaw = new Paint(),
      bearers = new Paint();
    bearers.add(runner(0xbb3133), 0, 0, -0.787);
    bearers.add(runner(0xbd3121), 0, 0, 0.432);
    shop.add(this.root, bearers);
    const animal = new Group();
    animal.scale.set(1.112, 1.264, 1.162);
    animal.position.y = -0.381;
    this.root.add(animal);
    p.bead(0, 1.941, -0.16, 0.75, 0.542, 1.067, drac, shadow);
    p.rod(drac, [0, 1.931, 0.371], [0, 2.337, 0.728], 0.591, 0.453, 12, shadow);
    p.bead(0, 2.396, 0.841, 0.622, 0.44, 0.639, drac, shadow);
    p.bead(0, 2.333, 1.37, 0.454, 0.234, 0.481, drac, shadow);
    p.bead(0, 2.169, 1.41, 0.4, 0.077, 0.413, plum);
    p.rod(drac, [0, 1.96, -0.725], [0, 2.23, -1.78], 0.501, 0.141, 10);
    p.rod(drac, [0, 2.23, -1.78], [0, 2.62, -2.26], 0.149, 0.003);
    for (let i = 0; i < 10; i++) {
      const z = 0.67 - 0.253 * i,
        y = 2.801 - 0.402 * Math.min(1, i / 4);
      p.rod(gold, [0, y - 0.09, z], [0, y + 0.191, z - 0.21], 0.117, 0.004, 6);
    }
    for (const s of sides) {
      // Veined, scalloped wings spread behind the neck.
      const stem: Point = [s * 0.39, 2.197, 0.102];
      const wing: Point[] = [
        [s * 1.23, 3.143, -0.686],
        [s * 1.19, 2.561, -0.877],
        [s * 1.505, 2.366, -1.05],
        [s * 1.168, 2.07, -1.123],
        [s * 1.245, 1.741, -1.104],
      ];
      wing.forEach((q, j) => {
        if (j) p.face([shadow, drac, scale], stem, wing[j - 1]!, q);
        if (j % 2 === 0) p.rod(blue, stem, q, 0.057, 0.013);
      });
      for (let j = 0; j < 6; j++)
        for (let i = 0; i < 3; i++) {
          const z = 0.467 - j * 0.229 + i * 0.051;
          p.bead(
            s * (0.736 - z * z * 0.264 - i * 0.046),
            1.917 + i * 0.168,
            z,
            0.062,
            0.124,
            0.131,
            i % 2 ? blue : scale,
            drac,
          );
        }
      p.rod(cream, [s * 0.39, 2.626, 0.711], [s * 0.714, 3.334, 0.245], 0.135, 0.009, 10, gold);
      p.bead(s * 0.409, 2.544, 1.189, 0.129, 0.111, 0.119, gold);
      p.bead(s * 0.429, 2.556, 1.264, 0.037, 0.081, 0.052, ink);
      p.rod(scale, [s * 0.183, 2.656, 1.322], [s * 0.647, 2.728, 0.881], 0.036, 0.078, 8, drac);
      p.bead(s * 0.154, 2.486, 1.637, 0.052, 0.066, 0.074, ink);
      for (let j = 0; j < 6; j++) {
        const z = 1.16 + j * 0.114;
        p.rod(
          cream,
          [s * 0.327, 2.21, z],
          [s * 0.369, 2.06 - (j % 3 ? 0.015 : 0.098), z + 0.032],
          0.064,
          0.002,
        );
      }
    }
    shop.add(animal, p);
    jaw.bead(0, 0, 0.374, 0.432, 0.121, 0.458, drac, shadow);
    jaw.bead(0, 0.095, 0.408, 0.386, 0.064, 0.417, throat, plum);
    for (const s of sides)
      for (let j = 0; j < 4; j++)
        jaw.rod(
          cream,
          [s * 0.338, 0.09, 0.291 + j * 0.112],
          [s * 0.344, 0.228, 0.321 + j * 0.112],
          0.052,
          0.002,
        );
    this.jaw = shop.add(animal, jaw, 0, 2.08, 0.932);
    this.snout.position.set(0, 2.058, 1.834);
    animal.add(this.snout);
    const { min, max } = new Box3().setFromObject(this.root, true);
    this.radius = Math.hypot(Math.max(-min.x, max.x), Math.max(-min.z, max.z)) + 0.08;
    shop.shadows(
      this.root,
      [
        [0, -0.742],
        [0, 0.471],
      ],
      0.951,
      0.951,
    );
    const smoke: Halo[] = [
      [0, 0, 0, 1.065, 0.912, 0xff8d22, 0.868],
      [0, 0, 0.004, 0.401, 0.395, 0xffdb64, 0.924],
    ];
    for (let i = 0; i < 6; i++) {
      const a = (turn * i) / 6;
      smoke.push([
        2.3 * cos(a),
        1.5 + 1.32 * sin(a),
        -3.1 + i * 0.31,
        3.71,
        3.32,
        i % 2 ? 0xff884a : 0xe69271,
        0.068,
      ]);
    }
    shop.halos(this.snout, smoke);
  }
}

export function troupe(shop: Workshop) {
  const group = new Group(),
    paint = new Paint(),
    feet: [number, number][] = [];
  for (let i = 0; i < 5; i++) {
    const a = i * 0.43 - 0.82;
    const x = sin(a) * 3.264,
      z = cos(a) * 3.51 - 3.66;
    paint.add(runner(i % 2 === 1 ? 0x462449 : 0xdf2632, true), x, 0, z, a + 0.28);
    feet.push([x, z]);
  }
  shop.add(group, paint);
  shop.shadows(group, feet, 0.559, 0.486);
  return group;
}
