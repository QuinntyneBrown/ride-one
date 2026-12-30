/** A cartonería river creature on a flower cart and a two-tone lowrider. */
import { Group } from 'three/webgpu';
import { sides } from './muertos-band';
import { Guide } from './muertos-guide';
import {
  Paint,
  turn,
  cos,
  sin,
  ink,
  cream,
  plum,
  teal,
  orange,
  gold,
  red,
  type Point,
  type Workshop,
} from './muertos-paper';

const tyreRadius = 0.223;
function tyre(radius: number) {
  // The spokes and sidewall move about the axle, never about the body's origin.
  const p = new Paint();
  const wheel = (d: number, r: number, i: number): Point => [
    d * radius,
    radius * r * cos(i),
    radius * r * sin(i),
  ];
  for (let i = 0; i < 16; i++) {
    const q = (i * turn) / 16,
      r = ((i + 1) * turn) / 16;
    p.face(ink, wheel(-0.34, 1, q), wheel(0.34, 1, q), wheel(0.34, 1, r), wheel(-0.34, 1, r));
    for (const s of sides) {
      for (const [inner, outer, c] of [
        [0, 0.44, 0x715979],
        [0.44, 0.657, gold],
        [0.657, 0.746, cream],
        [0.746, 1, ink],
      ] as const) {
        p.face(
          c,
          wheel(s * 0.341, inner, q),
          wheel(s * 0.341, outer, q),
          wheel(s * 0.341, outer, r),
          wheel(s * 0.341, inner, r),
        );
      }
      if (i % 2 === 0)
        p.face(
          cream,
          [s * radius * 0.403, 0, 0],
          wheel(s * 0.36, 0.47, q),
          wheel(s * 0.36, 0.47, r),
        );
    }
  }
  return p;
}

function fins(s: number) {
  const p = new Paint();
  const root: Point = [0, 0, 0];
  for (let j = 0; j < 8; j++) {
    const u = (turn * (j - 2)) / 23;
    const edge: Point = [
      s * (0.439 + 0.31 * cos(u)),
      0.631 + 0.53 * sin(u),
      -0.719 + 0.44 * sin(u),
    ];
    const mid: Point = [edge[0] * 0.75, 0.265 + 0.5 * sin(u + 0.16), edge[2] * 0.77];
    p.face([teal, j % 2 ? red : gold, cream], [s * 0.03, 0.059, -0.033], mid, edge);
    p.rod(plum, root, edge, 0.051, 0.022, 5);
    p.bead(...edge, 0.046, 0.053, 0.044, gold);
  }
  return p;
}

function creature() {
  const p = new Paint();
  // Jaguar forelegs, axolotl gills, a bird's beak, and a tail that curls up
  // like a wave. Painted turquoise spots run the full length of the body.
  p.bead(0, 1.604, -0.09, 0.641, 0.53, 0.87, orange, 0xbc2349);
  const tail: Point[] = [
    [0, 1.62, -0.73],
    [0.13, 1.742, -1.18],
    [0.428, 2.023, -1.356],
    [0.68, 2.49, -1.434],
    [0.749, 2.826, -1.414],
    [0.592, 3.192, -1.42],
    [0.386, 3.22, -1.33],
    [0.224, 3.111, -1.19],
  ];
  for (let i = 1; i < tail.length; i++) {
    p.rod(i % 2 ? gold : teal, tail[i - 1]!, tail[i]!, 0.281 - i * 0.028, 0.251 - i * 0.028, 8);
    p.bead(...tail[i]!, 0.262 - i * 0.026, 0.249 - i * 0.026, 0.249 - i * 0.026, red, orange);
  }
  for (const s of sides) {
    for (let j = 0; j < 2; j++) {
      const z = 0.46 - 1.08 * j;
      p.rod(teal, [0.49 * s, 1.449, z], [0.591 * s, 0.809, z], 0.208, 0.139, 8, 0x095675);
      p.bead(0.591 * s, 0.743, z + 0.09, 0.235, 0.141, 0.245, 0xe92a6e, plum);
      for (let q = -1; q <= 1; q++)
        p.bead(0.591 * s + 0.115 * q, 0.692, z + 0.265, 0.072, 0.099, 0.158, gold);
      for (let k = 0; k < 3; k++)
        p.bead(0.712 * s, 1.21 - 0.114 * k, z + 0.117, 0.053, 0.052, 0.056, cream);
    }
    for (let i = 0; i < 7; i++) {
      const z = i * 0.191 - 0.638;
      p.bead(0.607 * s, 0.133 * sin(i * 1.6) + 1.638, z, 0.099, 0.098, 0.127, i % 2 ? teal : plum);
    }
  }
  p.rod(orange, [0, 1.653, 0.312], [0, 2.346, 0.793], 0.519, 0.421, 9, plum);
  for (let i = 0; i < 4; i++)
    p.bead(0, 1.447 + 0.173 * i, 0.862 + 0.079 * i, 0.286, 0.121, 0.18, teal);
  p.bead(0, 2.54, 0.85, 0.707, 0.566, 0.567, teal, 0x005a78);
  p.bead(0, 2.219, 1.218, 0.468, 0.261, 0.318, plum);
  p.panel(0, 2.228, 1.568, 0.41, 0.204, 0x6d103a, ink);
  p.bead(0, 2.122, 1.593, 0.229, 0.072, 0.193, red);
  for (const s of sides) {
    p.bead(0.339 * s, 2.646, 1.288, 0.258, 0.274, 0.223, plum);
    p.panel(0.339 * s, 2.646, 1.52, 0.204, 0.236, gold, orange);
    p.panel(0.327 * s, 2.662, 1.567, 0.103, 0.156, ink);
    p.panel(0.292 * s, 2.747, 1.598, 0.043, 0.051, cream);
    p.bead(0.468 * s, 2.971, 0.914, 0.218, 0.375, 0.127, red, plum);
    for (let i = 0; i < 5; i++) {
      const a = i * 0.44 - 0.772;
      const q: Point = [(0.58 + 0.476 * cos(a)) * s, 2.588 + 0.613 * sin(a), 0.747 + 0.093 * i];
      p.rod(i % 2 ? red : orange, [0.422 * s, 2.514, 0.883], q, 0.163, 0.047, 6);
      p.bead(...q, 0.068, 0.063, 0.071, teal);
    }
    p.rod(cream, [0.267 * s, 2.39, 1.61], [0.28 * s, 2.227, 1.656], 0.074, 0.004);
  }
  p.rings(0, 1.49, [
    [2.294, 0.063, 0.081, 0x9c3332],
    [2.443, 0.349, 0.281, orange],
    [2.534, 0.119, 0.155, gold],
  ]);
  p.flower(0, 2.987, 1.299, 0.168, 0x6f309e);
  return p;
}

export class Alebrije {
  readonly root = new Group();
  private readonly wheels: Group[] = [];
  private readonly frills: Group[] = [];
  private readonly guide: Guide;
  constructor(shop: Workshop) {
    const wheel = tyre(tyreRadius);
    const body = creature();
    this.guide = new Guide(shop, this.root);
    body.box(0, 0.422, 0, 1.783, 0.28, 3.19, 0x7b2c78, plum);
    body.box(0, 0.558, 0, 2.065, 0.084, 3.24, teal);
    for (const s of sides) {
      for (const q of sides) {
        const pin = new Group();
        pin.position.set(0.978 * s, tyreRadius, 1.071 * q);
        this.root.add(pin);
        this.wheels.push(pin);
        shop.add(pin, wheel);
      }
      const fin = new Group();
      fin.position.set(s * 0.357, 1.858, -0.132);
      this.root.add(fin);
      this.frills.push(fin);
      shop.add(fin, fins(s));
      for (let i = -6; i <= 6; i++)
        body.bead(0.946 * s, 0.457, i * 0.25, 0.109, 0.104, 0.101, i % 2 ? gold : orange);
    }
    for (let i = -5; i <= 5; i++) body.flower(0.181 * i, 0.468, 1.641, 0.127, i % 2 ? orange : red);
    shop.add(this.root, body);
    shop.shadows(
      this.root,
      [
        [0, 0.692],
        [0, -0.692],
      ],
      1.79,
      2.016,
    );
  }
  update(travel: number, time: number) {
    // Positive distance travels in -z and requires a negative x spin.
    this.guide.follow(travel);
    for (const wheel of this.wheels) wheel.rotation.x = -travel / tyreRadius;
    for (const [i, wing] of this.frills.entries())
      wing.rotation.z = (i ? 1 : -1) * 0.119 * sin(1.89 * time);
    return this.wheels[0]!.rotation.x;
  }
}

export function lowrider(shop: Workshop, coral = false) {
  const frame = new Group(),
    car = new Paint(),
    tire = tyre(0.329);
  car.box(0, 0.579, 0, 1.93, 0.491, 4.831, coral ? red : teal, coral ? 0x99124a : 0x0b675e);
  car.box(
    0,
    0.803,
    -0.181,
    1.92,
    0.118,
    4.54,
    coral ? 0xd72938 : 0x3bb0af,
    coral ? plum : 0x135658,
  );
  car.box(0, 0.611, 2.441, 1.86, 0.321, 0.068, ink);
  car.box(0, 0.369, 2.473, 2.02, 0.112, 0.129, cream, 0x8a948e);
  car.box(0, 1.378, -0.171, 1.724, 0.077, 1.417, cream, 0xb47854);
  car.face(
    [0x1c2546, 0x273559, 0x507284, 0x8497a2],
    [-0.849, 0.863, 1.12],
    [0.849, 0.863, 1.12],
    [0.807, 1.36, 0.549],
    [-0.807, 1.36, 0.549],
  );
  car.face(
    ink,
    [-0.857, 0.866, -1.593],
    [0.857, 0.866, -1.593],
    [0.831, 1.366, -0.854],
    [-0.831, 1.366, -0.854],
  );
  for (let i = -6; i <= 6; i++) car.box(0.075 * i, 0.617, 2.489, 0.031, 0.23, 0.04, gold);
  for (const s of sides) {
    car.rod(cream, [0.845 * s, 0.856, 1.126], [0.83 * s, 1.38, 0.523], 0.042);
    car.rod(cream, [0.849 * s, 0.856, -1.582], [0.83 * s, 1.38, -0.849], 0.065);
    car.face(
      [0x27485b, 0x162335, 0x4f7386, 0x395269],
      [0.86 * s, 0.86, 1.12],
      [0.86 * s, 0.86, -1.593],
      [0.83 * s, 1.38, -0.858],
      [0.83 * s, 1.38, 0.543],
    );
    car.box(0.968 * s, 0.699, 0, 0.041, 0.045, 4.81, gold);
    car.rod(cream, [s * 0.851, 0.859, -0.219], [s * 0.827, 1.369, -0.198], 0.046);
    car.box(s * 0.982, 0.631, -0.218, 0.046, 0.06, 0.213, cream);
    car.rod(cream, [s * 0.974, 0.728, -1.921], [s * 0.914, 0.976, -2.412], 0.061, 0.091);
    car.rod(cream, [s * 0.856, 0.89, 0.751], [s * 1.025, 0.983, 0.719], 0.033);
    car.bead(s * 1.113, 0.984, 0.718, 0.119, 0.064, 0.074, cream, ink);
    car.box(0.961 * s, 0.412, 0, 0.081, 0.055, 4.795, 0xfafdff);
    for (let i = -2; i <= 2; i++)
      car.flower(s * 0.735 + 0.066 * i, 0.801 + 0.031 * cos(i), 2.495, 0.077, i % 2 ? red : gold);
    for (const q of sides) {
      shop.add(frame, tire, 0.914 * s, 0.329, q * 1.556);
      car.panel(s * (0.711 + 0.102 * q), 0.621, 2.487, 0.091, 0.094, cream, gold);
      car.panel(s * (0.722 + 0.102 * q), 0.681, -2.462, 0.085, 0.085, red, plum);
    }
    car.box(0.741 * s, 0.843, 2.224, 0.074, 0.077, 0.451, cream);
  }
  shop.add(frame, car);
  shop.shadows(
    frame,
    [
      [0, -1],
      [0, 1],
    ],
    1.584,
    2.282,
  );
  return frame;
}
