/** Black veins divide two scalloped lobes. A pleated skirt lifts separately. */
import { Group } from 'three/webgpu';
import { mask, ribs, sides } from './muertos-band';
import {
  Paint,
  PI,
  turn,
  cos,
  sin,
  plum,
  ink,
  cream,
  gold,
  red,
  orange,
  type Point,
  type Workshop,
} from './muertos-paper';

function costume(accent: number) {
  const p = new Paint();
  for (const s of sides) {
    p.bead(0.157 * s, 0.064, 0.04 + 0.144 * s, 0.086, 0.071, 0.169, ink);
    p.rod(ink, [0.157 * s, 0.074, 0.144 * s], [0.147 * s, 0.871, 0], 0.071, 0.088);
    p.rod(gold, [0.157 * s, 0.127, 0.144 * s], [0.156 * s, 0.172, 0.137 * s], 0.079, 0.079);
  }
  p.rings(0, 0, [
    [0.232, 0.531, 0.42, ink],
    [0.282, 0.532, 0.433, gold],
    [0.336, 0.53, 0.433, ink],
    [0.598, 0.412, 0.349, orange],
    [0.709, 0.352, 0.321, accent],
    [0.812, 0.246, 0.177, ink],
    [0.958, 0.175, 0.133, plum],
    [1.321, 0.24, 0.162, ink],
    [1.432, 0.182, 0.109, ink],
    [1.47, 0.089, 0.08, cream],
  ]);
  ribs(p, 1.21, 0.42, 0.419, 0.156);
  mask(p, 1.572, 0.174, accent);
  for (let i = -2; i <= 2; i++)
    p.flower(i * 0.094, 1.747 - 0.016 * i * i, 0.116, 0.076, i % 2 ? red : gold);
  for (const s of sides) {
    p.rod(ink, [0.092 * s, 1.736, 0.016], [0.169 * s, 1.989, 0.019], 0.014, 0.019);
    p.bead(0.169 * s, 1.989, 0.019, 0.044, 0.045, 0.046, accent);
  }
  return p;
}

function fan(s: number) {
  const p = new Paint();
  const lobe = (x: number, y: number, rx: number, ry: number, theta: number, shade: number) => {
    const u = cos(theta),
      v = sin(theta);
    function edge(a: number, q: number, fold: number): Point {
      const i = rx * cos(a) * q,
        j = ry * sin(a) * q;
      return [s * (x + i * u - j * v), y + i * v + j * u, -0.272 - 0.314 * i + fold];
    }
    const base: Point = [s * x, y, -0.294];
    for (let j = 0; j < 18; j++) {
      const l = (turn * j) / 18,
        r = l + turn / 18;
      const fold = j % 2 ? 0.013 : -0.013;
      const a = edge(l, 1, fold),
        b = edge(r, 1, -fold);
      p.face(ink, base, a, b);
      const c = edge(l + 0.042, 0.811, fold + 0.033),
        d = edge(r - 0.042, 0.811, -fold + 0.033);
      p.face(
        [gold, shade, j % 2 ? orange : shade, gold],
        edge(l + 0.084, 0.102, 0.04),
        c,
        d,
        edge(r - 0.084, 0.102, 0.04),
      );
      for (const [q, h] of [
        [0.891, 0.028],
        [0.959, 0.019],
      ] as const) {
        const spot = edge((l + r) / 2, q, 0.042);
        p.panel(...spot, h, h, cream, cream, 6);
      }
    }
  };
  lobe(0.439, 0.399, 0.772, 0.393, 0.701, 0xff6519);
  lobe(0.444, -0.286, 0.542, 0.392, -0.539, 0xf94c16);
  // The cloth straps to raised wrists. The shadow of the lower lobe
  // conceals the attachment while the performer turns in profile.
  p.rod(ink, [0, 0, 0], [0.305 * s, 0.212, -0.09], 0.068, 0.055);
  p.rod(cream, [0.305 * s, 0.212, -0.09], [0.548 * s, 0.434, -0.254], 0.049, 0.034);
  p.bead(0.548 * s, 0.434, -0.254, 0.051, 0.064, 0.054, cream);
  p.rod(ink, [0, 0, -0.034], [s * 0.695, 0.436, -0.336], 0.039, 0.015);
  return p;
}

function faldeo(s: number) {
  const p = new Paint();
  const pt = (j: number, r: number): Point => {
    const a = PI * ((0.556 * j) / 14 - 0.345);
    r *= 0.61 + (0.38 * j) / 14;
    return [s * (r * cos(a)), r * sin(a), 0.203 + 0.055 * cos(0.5 * a) + 0.092 * r * cos(j * PI)];
  };
  for (let j = 0; j < 14; j++) {
    for (const [r0, r1, paint] of [
      [0.022, 0.594, 0xef5617],
      [0.594, 0.613, orange],
      [0.613, 0.68, ink],
      [0.68, 0.809, gold],
      [0.809, 0.917, ink],
      [0.917, 0.95, cream],
    ] as const) {
      p.face(
        [paint, j % 2 ? paint : plum, paint, paint],
        pt(j, r0),
        pt(j + 1, r0),
        pt(j + 1, r1),
        pt(j, r1),
      );
    }
    const [x, y, z] = pt(j, 0.861);
    p.panel(x, y, z + 0.054, 0.027, 0.024, cream, cream, 5);
  }
  return p;
}

export class Monarchs {
  readonly root = new Group();
  private readonly shoulders: Group[] = [];
  private readonly skirts: Group[] = [];
  constructor(shop: Workshop) {
    const dresses = [costume(red), costume(0xd161c2)];
    const lobes = sides.map(fan);
    const cloth = sides.map(faldeo);
    // Leave a clear corridor down the centre. The front two face inward,
    // with their partners staggered behind so the wings can open freely.
    const formation: [number, number][] = [
      [-5.394, 0],
      [5.5, -0.652],
      [-2.937, -4.295],
      [2.82, -5.039],
    ];
    shop.shadows(this.root, formation, 1.22, 1.11);
    for (const [i, [x, z]] of formation.entries()) {
      const dancer = new Group();
      dancer.rotation.y = -x * 0.069;
      dancer.position.set(x, 0, z);
      this.root.add(dancer);
      shop.add(dancer, dresses[i % 2]!);
      for (const [j, s] of sides.entries()) {
        const shoulder = new Group(),
          hip = new Group();
        shoulder.position.set(s * 0.19, 1.359, 0);
        hip.position.set(s * 0.061, 0.876, 0);
        shop.add(shoulder, lobes[j]!);
        shop.add(hip, cloth[j]!);
        dancer.add(shoulder, hip);
        this.shoulders.push(shoulder);
        this.skirts.push(hip);
      }
    }
  }

  update(time: number) {
    for (const [index, shoulder] of this.shoulders.entries()) {
      const s = index % 2 ? 1 : -1,
        t = 1.922 * time + 0.83 * Math.floor(index / 2);
      shoulder.rotation.y = s * (0.232 + 0.355 * cos(t));
      shoulder.rotation.z = s * (0.074 + 0.172 * sin(t));
      const skirt = this.skirts[index]!;
      skirt.rotation.z = s * (-0.29 - 0.185 * cos(t - 0.51));
      skirt.rotation.y = s * (-0.19 + 0.122 * sin(t));
    }
    return { wingTurn: this.shoulders[0]!.rotation.y, skirtLift: this.skirts[0]!.rotation.z };
  }
}
