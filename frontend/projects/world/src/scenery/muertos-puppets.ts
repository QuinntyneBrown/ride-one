/** Shoulder-carried paper figures. Their sleeves swing from pins in the bodice. */
import { Group } from 'three/webgpu';
import { mask, ribs, sides } from './muertos-band';
import {
  Paint,
  cos,
  sin,
  turn,
  plum,
  ink,
  cream,
  gold,
  red,
  orange,
  teal,
  type Point,
  type Workshop,
} from './muertos-paper';

function dress(main: number, trim: number) {
  const p = new Paint();
  p.rings(
    0,
    0,
    [
      [0.18, 1.16, 1.07, trim],
      [0.32, 1.24, 1.13, trim],
      [0.44, 1.17, 1.04, ink],
      [0.57, 1.21, 1.07, main],
      [0.77, 1.11, 1, main],
      [1.42, 0.98, 0.85, main],
      [1.55, 1.02, 0.881, gold],
      [1.66, 0.94, 0.782, trim],
      [2.57, 0.51, 0.439, main],
      [2.71, 0.45, 0.413, trim],
      [2.84, 0.404, 0.384, ink],
      [3.52, 0.668, 0.453, ink],
      [3.93, 0.697, 0.438, ink],
      [4.12, 0.24, 0.19, trim],
    ],
    22,
  );
  for (let j = 0; j < 16; j++) {
    const t = (turn * j) / 16;
    const at = (angle: number, y: number, w: number, d: number): Point => [
      w * cos(angle),
      y,
      d * sin(angle),
    ];
    p.face(
      [ink, plum, trim, ink],
      at(t - 0.05, 0.616, 1.21, 1.084),
      at(t + 0.075, 0.616, 1.21, 1.084),
      at(t + 0.095, 1.426, 1.012, 0.878),
      at(t - 0.09, 1.426, 1.012, 0.878),
    );
    p.face(
      [plum, main, trim, plum],
      at(t - 0.128, 1.654, 0.963, 0.817),
      at(t + 0.1, 1.654, 0.963, 0.817),
      at(t + 0.08, 2.56, 0.537, 0.457),
      at(t - 0.135, 2.56, 0.537, 0.457),
    );
    p.bead(1.22 * cos(t), 0.353, 1.13 * sin(t), 0.103, 0.11, 0.107, j % 2 ? gold : trim);
    if (sin(t) > 0.05) p.flower(1.107 * cos(t), 1.049, 1.0 * sin(t), 0.205, j % 2 ? trim : orange);
  }
  ribs(p, 3.412, 1.31, 1.19, 0.473);
  for (let j = -3; j < 4; j++)
    p.flower(j * 0.144, 2.679, 0.451 - j * j * 0.025, 0.126, j % 2 ? gold : red);
  p.rod(cream, [0, 3.923, 0], [0, 4.433, 0], 0.19, 0.191);
  mask(p, 4.782, 0.688, main, true);
  // Broad tilted brim, scalloped fringe, ostrich plumes and marigold crown.
  p.rings(
    0,
    0,
    [
      [5.274, 0.411, 0.383, ink],
      [5.378, 1.631, 1.39, plum],
      [5.432, 1.71, 1.436, trim],
      [5.551, 1.68, 1.387, gold],
      [5.462, 0.71, 0.63, ink],
      [5.632, 0.677, 0.636, ink],
      [5.957, 0.62, 0.596, main],
      [6.234, 0.533, 0.487, ink],
      [6.243, 0.001, 0.001, ink],
    ],
    22,
  );
  for (let j = 0; j < 21; j++) {
    const a = (j * turn) / 21;
    p.bead(1.648 * cos(a), 5.346, 1.388 * sin(a), 0.133, 0.094, 0.098, trim, gold);
  }
  for (const s of sides) {
    for (let i = 0; i < 3; i++) {
      const x = 0.47 + i * 0.236,
        y = 6.847 - 0.379 * i;
      p.face(
        [trim, cream, trim, plum],
        [s * 0.42, 5.671, 0.23],
        [s * (x + 0.31), y - 0.416, 0.186],
        [s * (x + 0.35), y, 0.106],
        [s * (x - 0.084), y - 0.266, 0.205],
      );
      p.rod(gold, [s * 0.41, 5.62, 0.27], [s * (x + 0.342), y, 0.123], 0.025, 0.006);
    }
  }
  for (let j = -3; j < 4; j++)
    p.flower(0.312 * j, 5.822 + 0.082 * cos(j), 0.854, 0.281, j % 2 ? red : orange);
  return p;
}

function sleeve(s: number, trim: number) {
  const p = new Paint();
  const elbow: Point = [0.31 * s, -0.64, 0.146],
    wrist: Point = [0.62 * s, -1.039, 0.55];
  p.bead(0, -0.065, 0, 0.312, 0.368, 0.294, trim, plum);
  p.rod(ink, [0, -0.115, 0], elbow, 0.189, 0.146);
  p.rod(cream, [s * 0.06, -0.244, 0.181], [s * 0.295, -0.63, 0.29], 0.072, 0.064);
  p.rod(trim, elbow, wrist, 0.113, 0.266, 10, plum);
  p.rod(gold, [s * 0.57, -0.99, 0.506], wrist, 0.259, 0.268, 10);
  p.bead(0.661 * s, -1.159, 0.629, 0.136, 0.228, 0.179, cream);
  for (let j = -1; j < 3; j++)
    p.rod(
      cream,
      [s * 0.682, -1.209, 0.646 + j * 0.067],
      [s * (0.74 - 0.03 * j), -1.5 + 0.051 * j * j, 0.731 + j * 0.078],
      0.042,
      0.031,
    );
  return p;
}

export class Catrinas {
  readonly root = new Group();
  private readonly figures: Group[] = [];
  private readonly sleeves: Group[] = [];
  constructor(shop: Workshop) {
    shop.shadows(
      this.root,
      [
        [0, 0],
        [-4.369, -8.15],
      ],
      1.86,
      1.58,
    );
    for (let i = 0; i < 2; i++) {
      const bearer = new Group(),
        puppet = new Group();
      bearer.position.set(-i * 4.369, 0, -i * 8.15);
      bearer.scale.setScalar(i ? 0.958 : 1);
      this.root.add(bearer);
      bearer.add(puppet);
      const trim = i ? red : teal;
      shop.add(puppet, dress(i ? teal : 0xd83089, trim));
      const base = new Paint();
      for (const s of sides) {
        base.bead(s * 0.22, 0.114, 0.27 * s, 0.142, 0.114, 0.282, ink);
        base.rod(ink, [s * 0.22, 0.113, 0.27 * s], [s * 0.22, 0.58, 0.25 * s], 0.091, 0.104);
        const pin = new Group();
        pin.position.set(s * 0.668, 3.812, 0);
        shop.add(pin, sleeve(s, trim));
        puppet.add(pin);
        this.sleeves.push(pin);
      }
      shop.add(bearer, base);
      this.figures.push(puppet);
    }
  }
  update(time: number) {
    for (const [i, body] of this.figures.entries()) {
      const t = time * 1.56 + i * 1.85;
      body.rotation.z = 0.059 * sin(t);
      body.rotation.y = 0.44 * sin(t * 0.572);
      for (const [j, s] of sides.entries()) {
        const arm = this.sleeves[i * 2 + j]!;
        arm.rotation.z = s * (0.21 + 0.348 * sin(t - 0.26 + s * 1.42));
        arm.rotation.x = 0.28 * cos(t - 1.37 * s);
      }
    }
    return { catrinaSway: this.figures[0]!.rotation.z, sleeveTurn: this.sleeves[0]!.rotation.z };
  }
}
