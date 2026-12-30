/** The moving parts of the entrance tower, bandstand, Platzkonzert and
 * sweet shop. All four receive the same elapsed ride time. */
import { Group, type Mesh } from 'three/webgpu';
import {
  Paint,
  type Point,
  type Workshop,
  black,
  cos,
  cream,
  gold,
  green,
  red,
  sin,
  skin,
  turn,
} from './wiesn-workshop';

export function stein(shop: Workshop) {
  const p = new Paint();
  // The upper half catches a travelling highlight as the tower turns.
  for (let i = 0; i < 24; i++) {
    const point = (n: number, y: number, r: number): Point => [
      cos((turn * n) / 24) * r,
      y,
      sin((turn * n) / 24) * r,
    ];
    const c = [gold, 0xffda68, 0xe5831c, 0xb05013, 0xe58921, 0xf8ab20][i % 6]!;
    p.face(
      [0xad5f14, 0xd78719, c, c],
      point(i, 0, 1.47),
      point(i + 1, 0, 1.47),
      point(i + 1, 5.47, 1.6),
      point(i, 5.47, 1.6),
    );
    if (i % 2) {
      const [x, , z] = point(i, 0, 1.51);
      for (let j = 0; j < 4; j++) p.bead(x, 1.07 + 1.09 * j, z, 0.27, 0.43, 0.27, c, 0xa75218);
      p.bead(x, 5.58, z, 0.42, 0.61, 0.41, cream, 0xfdd882);
    }
  }
  for (const y of [0.22, 5.03]) p.rod(0xfed174, [0, y, 0], [0, y + 0.25, 0], 1.62, 1.62, 24);
  p.bead(0, 5.83, 0, 1.81, 0.94, 1.79, cream);
  p.hoop(0xf9c361, 1.56, 2.78, 0, 1.71, 0.318);
  p.disc(gold, 0, 0.031, 0, 1.51);
  // A dark fire-enamel crest on the two faces of the gilded stein.
  for (const side of [-1, 1]) {
    const z = side * 1.61;
    p.bead(0, 2.71, z, 1.16, 1.23, 0.22, 0x143d82);
    p.hoop(cream, 0, 2.71, z * 1.088, 1.032, 0.074, 20);
    p.bead(0, 2.71, z * 1.11, 0.763, 0.767, 0.095, red);
    p.bead(0, 2.71, z * 1.158, 0.496, 0.525, 0.064, gold);
  }
  const mount = new Group();
  const mug = shop.add(mount, p, 0.33, 0.32, 0);
  mug.rotation.z = 0.274;
  return mount;
}

function uniform(p: Paint) {
  const wool = 0x8c877c;
  for (const side of [-1, 1]) {
    const z = side * 0.12;
    p.bead(0.08 * side, 0.071, z, 0.175, 0.081, 0.098, black);
    p.rod(wool, [0.08 * side, 0.1, z], [0.058 * side, 0.52, z], 0.064, 0.087, 9, 0x767f71);
    p.rod(green, [0.062 * side, 0.42, z], [0.058 * side, 0.46, z], 0.091);
    p.rod(skin, [0.058 * side, 0.52, z], [0, 0.67, z], 0.079, 0.092);
    p.rod(0x593519, [0.033 * side, 0.57, z], [0, 0.96, z], 0.113, 0.135, 9, 0x321f18);
    p.rod(gold, [0.033 * side, 0.604, z], [0, 0.62, z], 0.119);
    p.rod(wool, [0, 0.93, z], [0, 1.422, z], 0.124, 0.142);
  }
  p.bead(0, 1.18, 0, 0.17, 0.35, 0.237, green, black);
  p.rod(0x573927, [0, 0.89, 0], [0, 0.99, 0], 0.196);
  p.block(gold, 0.197, 0.949, 0, 0.03, 0.065, 0.097);
  for (let j = 0; j < 4; j++) p.bead(0.171, 1.053 + 0.068 * j, 0, 0.015, 0.018, 0.016, cream);
  p.rod(skin, [0, 1.37, 0], [0, 1.53, 0], 0.076);
  p.bead(0, 1.592, 0, 0.122, 0.16, 0.125, skin, 0xc8794b);
  p.bead(0.127, 1.59, 0, 0.036, 0.041, 0.027, skin);
  for (const side of [-1, 1]) {
    p.bead(-0.029, 1.58, 0.121 * side, 0.027, 0.047, 0.025, skin);
    p.bead(0.11, 1.629, 0.061 * side, 0.01, 0.012, 0.012, black);
  }
  p.bead(-0.081, 1.628, 0, 0.086, 0.122, 0.13, 0x43261a);
  p.disc(black, 0, 1.706, 0, 0.25, 22);
  p.rod(0x1c291c, [0, 1.702, 0], [0, 1.86, 0], 0.155, 0.124, 15);
  p.disc(green, 0, 1.861, 0, 0.126, 15);
  p.rod(green, [0, 1.712, 0], [0, 1.76, 0], 0.16, 0.155);
  p.rod(cream, [-0.051, 1.731, 0.13], [-0.222, 1.99, 0.132], 0.034, 0.004);
}

export class Trombonist {
  readonly root = new Group();
  private readonly brass: Mesh;
  private readonly slide: Mesh;
  private readonly upper: Mesh;
  private readonly fore: Mesh;
  constructor(shop: Workshop) {
    const jacket = new Paint();
    uniform(jacket);
    shop.spots(this.root, [[0, 0.047, 0, 1.13, 0.89]], true);
    shop.add(this.root, jacket);
    // The bell and left hand stay together. The slide is a child of the
    // bell, so the pivot remains at the player's mouth on every beat.
    const horn = new Paint();
    horn.rod(gold, [0, 0, 0], [0.57, 0, 0], 0.014);
    horn.rod(gold, [-0.32, 0.098, -0.147], [0.481, 0.098, -0.147], 0.018, 0.03);
    horn.rod(gold, [0.47, 0.098, -0.147], [0.587, 0.098, -0.147], 0.029, 0.105, 16);
    horn.rod(0xb86519, [0.58, 0.098, -0.147], [0.601, 0.098, -0.147], 0.001, 0.096, 16);
    horn.rod(gold, [-0.32, 0.098, -0.147], [-0.32, -0.031, -0.147], 0.02);
    horn.rod(gold, [-0.32, -0.031, -0.147], [0.139, -0.083, 0], 0.016);
    horn.rod(gold, [0.103, -0.081, 0], [0.131, 0.098, -0.146], 0.014);
    horn.rod(gold, [0.122, -0.082, 0], [0.57, -0.082, 0], 0.015);
    horn.rod(0xa9a893, [-0.125, -0.178, -0.23], [0.101, -0.472, -0.244], 0.083, 0.065);
    horn.rod(0xb1b39d, [0.101, -0.472, -0.244], [0.136, -0.068, -0.049], 0.068, 0.053);
    horn.bead(0.136, -0.051, -0.033, 0.062, 0.068, 0.062, skin);
    horn.rod(black, [0.117, 0.1, -0.149], [0.121, 0.23, -0.143], 0.008);
    horn.block(cream, 0.14, 0.26, -0.133, 0.014, 0.14, 0.178);
    this.brass = shop.add(this.root, horn, 0.124, 1.531);
    const slide = new Paint();
    for (const y of [0, -0.082]) slide.rod(0xeac775, [0, y, 0], [0.553, y, 0], 0.021);
    for (const x of [0.027, 0.552]) slide.rod(gold, [x, -0.089, 0], [x, 0.012, 0], 0.019);
    slide.bead(0.033, -0.034, 0.039, 0.057, 0.062, 0.05, skin);
    this.slide = shop.add(this.brass, slide);
    const upper = new Paint(),
      fore = new Paint();
    upper.rod(0xbcbda1, [0, 0, 0], [0.35, 0, 0], 0.091, 0.069);
    fore.rod(0xacac94, [0, 0, 0.225], [0.366, 0, 0.044], 0.072, 0.05);
    this.upper = shop.add(this.root, upper, 0, 1.385, 0.225);
    this.fore = shop.add(this.root, fore);
  }
  update(t: number) {
    const beat = (this.brass.rotation.z = 0.046 * sin(t * 3.4));
    const reach = (this.slide.position.x = 0.29 + 0.108 * sin(t * 2.7) + 0.032 * cos(t * 5.4));
    const x = 0.124 + (reach + 0.033) * cos(beat) + 0.034 * sin(beat);
    const y = 1.531 + (reach + 0.033) * sin(beat) - 0.034 * cos(beat) - 1.385;
    const d = Math.hypot(x, y);
    // Intersect shoulder and wrist circles. The lower solution keeps the
    // elbow beneath the instrument as the right hand extends.
    const arc = Math.acos(Math.min(1, (d * d + 0.35 ** 2 - 0.366 ** 2) / (0.7 * d)));
    const a = (this.upper.rotation.z = Math.atan2(y, x) - arc);
    const u = 0.35 * cos(a),
      v = 0.35 * sin(a);
    this.fore.position.set(u, 1.385 + v, 0);
    this.fore.rotation.z = Math.atan2(y - v, x - u);
    return reach;
  }
  get beat() {
    return this.brass.rotation.z;
  }
}

export class Balloons {
  readonly root = new Group();
  private readonly clusters: Mesh[] = [];
  constructor(shop: Workshop) {
    for (let i = 0; i < 5; i++) {
      const p = new Paint();
      for (let j = 0; j < 10; j++) {
        const x = 1.56 * cos(j * 2.4),
          z = 1.56 * sin(j * 2.4),
          y = 0.64 * j;
        const c = [red, gold, 0x339ff2, 0x22965b, cream, 0xef558a][(j + i) % 6]!;
        p.bead(x, y, z, 0.496, 0.655, 0.5, c, c);
        p.bead(x - 0.135, y + 0.234, z + 0.427, 0.094, 0.15, 0.056, cream);
        p.rod(0xdcc089, [x, y - 0.48, z], [0, -2.1, 0], 0.01, 0.01, 3);
      }
      this.clusters.push(shop.add(this.root, p, (i < 3 ? -1 : 1) * (11 + (i % 3) * 4), 0, 4));
    }
  }
  update(t: number) {
    for (const [i, b] of this.clusters.entries()) {
      const phase = (t * 0.046 + 0.229 * i + 0.108) % 1;
      // Recycle out of sight above the portico, with a short fade-in by
      // size at the start of the next release on the concert platform.
      b.position.y = 9 + phase * 26;
      b.position.z = 10 + phase * 3 + sin(i + t * 0.71);
      b.position.x = (i < 3 ? -1 : 1) * (11 + (i % 3) * 4) + 1.24 * cos(1.7 * i + t * 0.72);
      b.scale.setScalar(Math.min(1, phase * 18, (1 - phase) * 15));
    }
    return this.clusters[0]!.position.y;
  }
}

export class AlmondKettles {
  readonly root = new Group();
  private readonly beaters: Mesh[] = [];
  constructor(shop: Workshop) {
    const p = new Paint(),
      fork = new Paint();
    // Twin copper bowls at the front edge of the red gingham stall.
    for (const s of [-1, 1]) {
      const x = s * 0.474;
      p.rod(black, [x, 1, 0], [x, 1.216, 0], 0.24);
      p.rod(0xbb5626, [x, 1.166, 0], [x, 1.39, 0], 0.238, 0.394, 24, 0x7a301e);
      p.rod(0xf5a85b, [x, 1.389, 0], [x, 1.426, 0], 0.401, 0.404, 24);
      p.disc(0x773515, x, 1.396, 0, 0.384, 24);
    }
    for (let i = 0; i < 3; i++) {
      const a = (i * turn) / 3;
      fork.rod(0xdbcdb9, [0, 0.13, 0], [0.34 * cos(a), 0.018, 0.34 * sin(a)], 0.024);
      fork.bead(0.28 * cos(a), 0.041, 0.28 * sin(a), 0.065, 0.053, 0.053, gold);
      for (let j = 0; j < 19; j++) {
        const b = a + j * 0.113,
          r = 0.12 + 0.215 * ((j * 0.637) % 1);
        fork.bead(
          r * cos(b),
          0.021,
          r * sin(b),
          0.042,
          0.03,
          0.023,
          [0xc07032, 0xedb844, 0xac4a17][j % 3]!,
        );
      }
    }
    fork.rod(black, [0, 0, 0], [0, 0.234, 0], 0.037);
    shop.add(this.root, p);
    for (const side of [-1, 1]) this.beaters.push(shop.add(this.root, fork, 0.474 * side, 1.409));
    this.root.position.z = 1.18;
    const lights: [number, number, number, number, number][] = [];
    for (let j = 0; j < 33; j++)
      lights.push([-0.027 + (-4.33 + 0.27 * j), 3.8, 0.981, 0.864, 0.841]);
    for (const side of [-1, 1]) lights.push([4.68 * side, 5.32, 0.86, 2.21, 2.53]);
    shop.spots(this.root, lights);
  }
  update(t: number) {
    this.beaters[0]!.rotation.y = t * 1.9;
    this.beaters[1]!.rotation.y = -t * 1.77;
    return this.beaters[0]!.rotation.y;
  }
}
