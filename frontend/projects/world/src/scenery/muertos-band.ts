/** Members of the batucada. Mallets and boots move at their own joints. */
import { Group } from 'three/webgpu';
import {
  cream,
  gold,
  red,
  teal,
  ink,
  orange,
  plum,
  cos,
  sin,
  turn,
  PI,
  Paint,
  type Point,
  type Workshop,
} from './muertos-paper';

export const sides = [-1, 1] as const;

// A painted calavera on an oval volume. Keep the separate jaw and cheek planes
// readable beneath the hat and carry the paint around the profile.
export function mask(p: Paint, y: number, r: number, accent: number, large = false) {
  p.bead(0, y, 0, r, 1.04 * r, r * 0.9, cream, 0xc6a7ac);
  p.box(0, y - 0.61 * r, r * 0.5, 1.26 * r, 0.82 * r, 0.59 * r, cream, 0xc2989b);
  for (const s of sides) {
    p.bead(s * 0.43 * r, y + 0.037 * r, 0.708 * r, 0.347 * r, 0.383 * r, 0.146 * r, ink);
    p.panel(s * 0.43 * r, y + 0.052 * r, 0.866 * r, 0.22 * r, 0.21 * r, accent, plum);
    p.panel(s * 0.43 * r, y + 0.052 * r, 0.908 * r, 0.128 * r, 0.127 * r, ink);
    p.panel(s * 0.388 * r, y + 0.116 * r, 0.944 * r, 0.051 * r, 0.051 * r, cream);
    p.bead(s * 0.67 * r, y - 0.376 * r, 0.49 * r, 0.212 * r, 0.175 * r, 0.16 * r, accent);
    if (large) {
      for (let j = 0; j < 6; j++) {
        const t = (j * PI) / 5;
        p.panel(
          s * (0.43 + 0.323 * cos(t)) * r,
          y + (0.139 + 0.389 * sin(t)) * r,
          0.862 * r,
          0.052 * r,
          0.053 * r,
          j % 2 ? teal : accent,
        );
      }
    }
    p.rod(
      ink,
      [s * 0.68 * r, y - 0.56 * r, 0.816 * r],
      [s * 0.48 * r, y - 0.683 * r, 0.823 * r],
      0.036 * r,
    );
  }
  p.face(
    ink,
    [0, y - 0.145 * r, 0.916 * r],
    [0.162 * r, y - 0.447 * r, 0.904 * r],
    [-0.162 * r, y - 0.447 * r, 0.904 * r],
  );
  p.box(0, y - 0.71 * r, 0.819 * r, 1.07 * r, 0.11 * r, 0.047 * r, ink);
  for (let j = -3; j <= 3; j++)
    p.box(j * 0.142 * r, y - 0.71 * r, 0.869 * r, 0.043 * r, 0.287 * r, 0.033 * r, ink);
  if (large) p.flower(0, y + 0.63 * r, 0.826 * r, 0.205 * r, accent);
}

export function ribs(p: Paint, y: number, w: number, h: number, front: number) {
  p.box(0, y, front, 0.064 * w, 0.875 * h, 0.049 * w, cream);
  for (const s of sides)
    for (let j = 0; j < 4; j++) {
      const q = y + h * (0.27 - 0.164 * j),
        x = (0.436 - 0.043 * j) * w;
      p.rod(
        cream,
        [0, q, front],
        [s * x * 0.73, q + 0.054 * h, front - 0.005 * w],
        w * 0.033,
        w * 0.029,
        5,
      );
      p.rod(
        cream,
        [s * x * 0.73, q + 0.054 * h, front - 0.005 * w],
        [s * x, q - 0.048 * h, front - 0.107 * w],
        w * 0.029,
        w * 0.026,
        5,
      );
    }
}

function torso() {
  const p = new Paint();
  p.rings(0, 0, [
    [0.771, 0.205, 0.147, plum],
    [0.93, 0.21, 0.141, red],
    [0.98, 0.199, 0.141, ink],
    [1.33, 0.278, 0.167, ink],
    [1.432, 0.24, 0.13, 0x3d2845],
    [1.47, 0.1, 0.098, ink],
  ]);
  p.rod(ink, [0, 1.4, 0], [0, 1.62, 0], 0.104);
  ribs(p, 1.209, 0.545, 0.496, 0.165);
  for (const s of sides) {
    p.rod(ink, [s * 0.204, 1.37, 0], [s * 0.338, 1.14, 0.105], 0.096, 0.083);
    p.rod(cream, [s * 0.244, 1.361, 0.094], [s * 0.35, 1.155, 0.184], 0.027, 0.023);
    p.rod(gold, [s * 0.21, 1.39, 0.129], [s * 0.238, 1.008, 0.398], 0.023);
  }
  // A strapped surdo with raised hoops and lacing. Its skin receives both tips.
  p.rings(
    0,
    0.396,
    [
      [0.59, 0.245, 0.245, plum],
      [0.625, 0.249, 0.249, gold],
      [0.675, 0.233, 0.233, teal],
      [0.95, 0.25, 0.25, 0x087074],
      [0.972, 0.263, 0.263, gold],
      [1.017, 0.263, 0.263, gold],
      [1.026, 0.24, 0.24, cream],
    ],
    14,
  );
  p.disc(cream, 0, 1.026, 0.396, 0.245, 14);
  for (let i = 0; i < 12; i++) {
    const q = (turn * i) / 12,
      t = (turn * (i + 1)) / 12;
    p.rod(
      cream,
      [0.255 * cos(q), i % 2 ? 0.646 : 0.954, 0.396 + 0.255 * sin(q)],
      [0.255 * cos(t), i % 2 ? 0.954 : 0.646, 0.396 + 0.255 * sin(t)],
      0.013,
      0.013,
      4,
    );
  }
  mask(p, 1.613, 0.175, red);
  for (let j = -2; j <= 2; j++)
    p.flower(0.092 * j, 1.79 - 0.019 * j * j, 0.102, 0.077, j % 2 ? orange : red);
  return p;
}

function drumArm(side: number) {
  const p = new Paint();
  const wrist: Point = [-side * 0.133, -0.041, 0.256];
  p.rod(ink, [0, 0, 0], wrist, 0.078, 0.054);
  p.rod(cream, [0, 0.045, 0.04], [-side * 0.109, 0.016, 0.253], 0.026, 0.019);
  p.bead(...wrist, 0.069, 0.068, 0.067, cream, 0xc6876a);
  const tip: Point = [-side * 0.241, -0.049, 0.381];
  p.rod(gold, [-side * 0.112, -0.041, 0.172], tip, 0.024, 0.018);
  p.bead(...tip, 0.06, 0.061, 0.061, red, plum);
  return p;
}

function boot(side: number) {
  const p = new Paint();
  const knee: Point = [0, -0.377, 0.05],
    ankle: Point = [side * 0.035, -0.737, -0.025];
  p.rod(ink, [0, 0, 0], knee, 0.101, 0.084);
  p.rod(ink, knee, ankle, 0.091, 0.058);
  p.rod(cream, [0, 0, 0.091], [0, -0.378, 0.136], 0.032, 0.026);
  p.rod(cream, [0, -0.405, 0.137], [side * 0.038, -0.714, 0.048], 0.03, 0.02);
  p.bead(side * 0.035, -0.776, 0.047, 0.085, 0.08, 0.161, 0x594258, ink);
  p.box(side * 0.035, -0.84, 0.052, 0.151, 0.032, 0.251, gold);
  return p;
}

export class Drumline {
  readonly root = new Group();
  private readonly arms: Group[] = [];
  private readonly feet: Group[] = [];
  constructor(work: Workshop, atCircle: boolean) {
    const body = torso(),
      arms = sides.map(drumArm),
      boots = sides.map(boot);
    const formation: [number, number][] = atCircle
      ? [
          [-0.94, 0.33],
          [0.673, -0.026],
          [2.359, -0.292],
          [-0.769, -3.903],
          [1.455, -3.826],
        ]
      : [
          [0, 0],
          [1.652, -0.843],
          [-0.935, -2.766],
        ];
    work.shadows(this.root, formation, 0.77, 0.83);
    for (const [x, z] of formation) {
      const musician = new Group();
      musician.position.set(x, 0, z);
      musician.scale.setScalar(1.056 - 0.027 * x);
      musician.rotation.y = x * 0.049 + (atCircle ? 0.184 : -0.134);
      this.root.add(musician);
      work.add(musician, body);
      for (const [i, s] of sides.entries()) {
        const arm = new Group(),
          foot = new Group();
        arm.position.set(0.338 * s, 1.14, 0.105);
        foot.position.set(0.125 * s, 0.856, 0);
        musician.add(arm, foot);
        work.add(arm, arms[i]!);
        work.add(foot, boots[i]!);
        this.arms.push(arm);
        this.feet.push(foot);
      }
    }
  }
  update(time: number) {
    for (let i = 0; i < this.arms.length; i++) {
      // Opposite hands alternate. A gait lifts one foot at a time while
      // the gloved hand reaches the drum at the bottom of each downswing.
      const phase = PI * (i % 2) + 0.763 * Math.floor(i / 2);
      this.arms[i]!.rotation.x = -0.59 * (1 - cos(8.11 * time + phase + 0.417));
      this.feet[i]!.rotation.x = -0.41 * Math.max(0, sin(3.89 * time + phase));
    }
    return {
      malletLift: this.arms[0]!.rotation.x,
      marchStep: this.feet[0]!.rotation.x - this.feet[1]!.rotation.x,
    };
  }
}
