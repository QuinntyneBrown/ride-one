import { Group, type Mesh } from 'three/webgpu';
import {
  black,
  blue,
  cos,
  cream,
  Paint,
  PI,
  red,
  sin,
  turn,
  type Point,
  type Workshop,
} from './north-shore-kit';

const tan = 0xbe7746,
  hair = 0x402820;

function head(p: Paint, x: number, y: number, z: number, skin: number, cap: number) {
  p.bead(x, y, z, 0.121, 0.159, 0.121, skin, skin);
  p.bead(x - 0.018, y + 0.073, z, 0.135, 0.116, 0.125, hair, black);
  p.bead(x + 0.111, y - 0.014, z, 0.033, 0.032, 0.023, skin);
  if (cap) {
    p.bead(x, y + 0.118, z, 0.145, 0.086, 0.144, cap);
    p.bead(x + 0.128, y + 0.098, z, 0.133, 0.012, 0.139, cap);
  }
}

export function board(p: Paint, len: number, width: number, base: number, accent: number) {
  // A little nose and tail rocker. Keep some volume under the front foot.
  p.body(
    [
      [-len, 0.063, 0.001, 0.01],
      [-len * 0.87, 0.018, 0.031, width * 0.64],
      [-len * 0.38, 0, 0.051, width],
      [len * 0.32, 0, 0.048, width],
      [len * 0.72, 0.041, 0.034, width * 0.71],
      [len, 0.147, 0.004, 0.012],
    ],
    accent,
    base,
    base,
  );
  p.rod(cream, [-len * 0.68, 0.05, 0], [len * 0.66, 0.067, 0], 0.015);
}

export class BarrelRider {
  readonly root = new Group();
  private readonly upper: Mesh;

  constructor(shop: Workshop) {
    const lower = new Paint();
    board(lower, 1.14, 0.302, cream, 0xffef4d);
    for (const s of [-1, 1]) {
      const ankle: Point = [s * 0.412, 0.15, s * 0.043];
      const knee: Point = [s * 0.296 + 0.12, 0.43, 0.11];
      lower.bead(ankle[0], 0.088, 0.051, 0.075, 0.062, 0.158, tan);
      lower.rod(tan, ankle, knee, 0.047, 0.071);
      lower.rod(black, knee, [s * 0.079, 0.659, 0], 0.109, 0.139);
    }
    lower.bead(0, 0.658, 0.006, 0.207, 0.116, 0.17, black);
    shop.add(this.root, lower);
    const p = new Paint();
    p.rod(red, [0, 0, 0], [0.213, 0.366, 0.047], 0.151, 0.208);
    p.rod(tan, [0.2, 0.35, 0], [0.31, 0.49, 0], 0.081);
    head(p, 0.35, 0.544, 0.035, tan, 0);
    // Leading hand reaches down the line. The back hand trails against the face.
    for (const s of [-1, 1]) {
      const a: Point = [0.182 + s * 0.123, 0.328, 0.042 - s * 0.084];
      const elbow: Point = [0.181 + s * 0.417, 0.258, s * 0.133];
      p.rod(red, a, elbow, 0.099, 0.069);
      p.rod(tan, elbow, [0.207 + s * 0.668, 0.17 + s * 0.116, s * 0.314], 0.058, 0.041);
    }
    this.upper = shop.add(this.root, p, 0, 0.656);
  }

  carve(phase: number) {
    this.root.rotation.x = 0.24 + 0.168 * sin(phase * 1.37);
    this.root.rotation.z = 0.013 + 0.081 * cos(phase);
    this.upper.rotation.z = -0.088 + 0.13 * sin(phase);
    return this.root.rotation.x;
  }
}

export class Paddleboard {
  readonly root = new Group();
  private readonly shaft: Mesh;
  private readonly torso: Group;
  private readonly arms: Mesh[] = [];
  private readonly elbows: Mesh[] = [];
  private readonly hands: Mesh[] = [];
  constructor(shop: Workshop) {
    const lower = new Paint();
    board(lower, 1.77, 0.433, 0x068bb0, 0xffaa09);
    // Two broken V wakes extend back from the nose and the last paddle stroke.
    for (const s of [-1, 1]) {
      for (let i = 0; i < 16; i++) {
        const x = 1.48 - i * 0.274,
          z = s * (0.231 + 0.074 * i),
          y = 0.027 + 0.008 * sin(i * 1.86);
        const tint = i % 3 === 0 ? 0x96dccd : 0xc5f1e2;
        lower.face(tint, [x, y, z], [x - 0.265, y, z + s * 0.134], [x - 0.413, y, z + s * 0.121]);
        lower.face(
          0x6bb8a5,
          [x - 0.7, y, z + s * 0.494],
          [x - 0.9, y, z + s * 0.593],
          [x - 1.13, y, z + s * 0.543],
        );
      }
    }
    for (const s of [-1, 1]) {
      lower.bead(0.047, 0.093, 0.157 * s, 0.136, 0.048, 0.051, tan);
      lower.rod(tan, [0, 0.132, 0.157 * s], [0.05, 0.499, 0.151 * s], 0.057, 0.079);
      lower.rod(blue, [0.05, 0.496, 0.151 * s], [0, 0.905, 0.109 * s], 0.102, 0.136);
    }
    shop.add(this.root, lower);
    this.torso = new Group();
    this.torso.position.y = 0.881;
    this.root.add(this.torso);
    const p = new Paint();
    p.rod(cream, [0, 0, 0], [0.017, 0.548, 0], 0.162, 0.205);
    p.rod(tan, [0, 0.55, 0], [0.02, 0.683, 0], 0.087);
    head(p, 0.022, 0.782, 0, tan, red);
    shop.add(this.torso, p);
    const stick = new Paint();
    stick.rod(black, [0, 0, 0], [0, 1.955, 0], 0.025);
    stick.bead(0, 0.186, 0, 0.052, 0.221, 0.12, 0xe64422);
    stick.rod(0x273532, [0, 1.96, -0.076], [0, 1.96, 0.076], 0.029);
    this.shaft = shop.add(this.root, stick);
    for (const side of [-1, 1]) {
      const section = new Paint();
      section.rod(tan, [0, 0, 0], [0, 1, 0], 0.06, 0.045);
      this.arms.push(shop.add(this.root, section));
      this.elbows.push(shop.add(this.root, section));
      const hand = new Paint();
      hand.bead(0, 0, 0, 0.066, 0.057, 0.06, tan);
      this.hands.push(shop.add(this.root, hand, 0, 0, side));
    }
  }
  private reach(m: Mesh, x: number, y: number, z: number, dx: number, dy: number, dz: number) {
    m.position.set(x, y, z);
    m.rotation.set(0, Math.atan2(dx, dz), 0);
    m.rotateX(Math.atan2(Math.hypot(dx, dz), dy));
    m.scale.y = Math.hypot(dx, dy, dz);
  }
  update(time: number) {
    // Elliptical blade path. Enter ahead of the front foot. Clear the water on recovery.
    const phase = 2.01 * time;
    const drive = cos(phase),
      clearance = Math.max(0, -sin(phase));
    const x = 0.39 + 0.525 * drive;
    const y = -0.23 + 0.395 * clearance;
    const z = 0.557;
    const lean = 0.276 * drive - 0.055;
    const roll = 0.284;
    this.shaft.position.set(x, y, z);
    this.shaft.rotation.set(-roll, 0, lean, 'ZXY');
    const shY = 0.881 + 0.495 * cos(lean);
    const shX = 0.022 + 0.483 * sin(lean);
    this.torso.rotation.z = -lean;
    for (let i = 0; i < 2; i++) {
      const grip = i ? 1.29 : 1.955;
      const sx = shX,
        sy = shY,
        sz = i ? 0.19 : -0.19;
      const hx = x - grip * sin(lean) * cos(roll),
        hy = y + grip * cos(lean) * cos(roll),
        hz = z - grip * sin(roll);
      this.hands[i]!.position.set(hx, hy, hz);
      const ex = (hx + sx) * 0.5 - 0.079,
        ey = (hy + sy) * 0.5 + (i ? -0.165 : 0.127),
        ez = (hz + sz) * 0.5 + (i ? 0.114 : -0.164);
      this.reach(this.arms[i]!, sx, sy, sz, ex - sx, ey - sy, ez - sz);
      this.reach(this.elbows[i]!, ex, ey, ez, hx - ex, hy - ey, hz - ez);
    }
    this.root.rotation.x = 0.028 * sin(phase + 0.74);
    return x;
  }
}

export class BeachWalk {
  readonly root = new Group();
  private readonly legs: Mesh[] = [];
  private readonly arm: Mesh;
  constructor(shop: Workshop) {
    const p = new Paint();
    p.rod(0x177e84, [0, 0.84, 0], [0, 1.447, 0], 0.165, 0.207);
    p.rod(tan, [0, 1.44, 0], [0, 1.56, 0], 0.084);
    head(p, 0, 1.662, 0, tan, 0);
    p.rod(tan, [0, 1.403, 0.187], [0, 1.12, 0.376], 0.073, 0.056);
    p.rod(tan, [0, 1.12, 0.376], [0.092, 0.809, 0.363], 0.057, 0.048);
    shop.add(this.root, p);
    const arm = new Paint();
    arm.rod(tan, [0, 0, 0], [0.035, -0.614, 0], 0.071, 0.046);
    this.arm = shop.add(this.root, arm, 0, 1.398, -0.185);
    const surf = new Paint();
    board(surf, 1.371, 0.325, 0xfa8339, 0xfbd042);
    const boardMesh = shop.add(this.root, surf, 0, 0.962, 0.236);
    boardMesh.rotation.set(PI * 0.5, 0, 0.179, 'ZXY');
    for (const side of [-1, 1]) {
      const leg = new Paint();
      leg.rod(0x15294c, [0, 0, 0], [0.015, -0.373, 0], 0.121, 0.109);
      leg.rod(tan, [0.015, -0.35, 0], [0, -0.789, 0], 0.075, 0.051);
      leg.bead(0.062, -0.825, 0, 0.127, 0.041, 0.067, tan);
      this.legs.push(shop.add(this.root, leg, 0, 0.87, side * 0.099));
    }
  }
  update(time: number) {
    const pace = 0.31 * sin(time * 4.12);
    this.legs[0]!.rotation.z = pace;
    this.legs[1]!.rotation.z = -pace;
    this.arm.rotation.z = -0.95 * pace;
    this.root.position.y = -0.19 - 0.14 * sin(0.31 * time) - 0.35 * pace * pace;
    this.root.position.z = -0.41 - 1.64 * sin(0.31 * time);
    this.root.rotation.y = PI * 0.5 + 0.15 * cos(time * 0.99);
    return pace;
  }
}

export function queue(shop: Workshop) {
  const line = new Group();
  for (const [x, z, color, skin, hat] of [
    [0, 0, 0xffaa17, tan, 0xc13a27],
    [0.96, 0.92, 0xa22a2e, 0x87482c, cream],
    [-0.61, 1.97, 0x0daca6, 0xdc9654, 0],
    [0.628, 2.78, blue, tan, black],
  ] as const) {
    const p = new Paint();
    for (const s of [-1, 1]) {
      p.rod(0x243853, [0, 0.86, s * 0.099], [0, 0.123, s * 0.135], 0.099, 0.079);
      p.bead(0.039, 0.074, s * 0.135, 0.128, 0.066, 0.087, black);
      p.rod(skin, [0, 1.379, s * 0.169], [0.031, 0.98, s * 0.23], 0.07, 0.058);
      p.rod(skin, [0.031, 0.98, s * 0.23], [0.25, 1.086, s * 0.175], 0.058, 0.05);
    }
    p.rod(color, [0, 0.804, 0], [0.011, 1.45, 0], 0.17, 0.214);
    p.rod(skin, [0.02, 1.42, 0], [0.012, 1.551, 0], 0.091);
    head(p, 0.013, 1.622, 0, skin, hat);
    const person = shop.add(line, p, x, 0, -z);
    person.rotation.y = -1.57 + 0.31 * sin(x);
  }
  return line;
}

export function scale(shop: Workshop) {
  const group = new Group();
  const rig = new Paint();
  rig.rod(black, [0, 0, 0], [0, -0.31, 0], 0.02);
  rig.bead(0, -0.418, 0, 0.166, 0.166, 0.071, cream);
  rig.rod(black, [0, -0.43, -0.075], [-0.086, -0.37, -0.075], 0.015);
  for (let i = 0; i < 3; i++) {
    const t = (i * turn) / 3;
    rig.rod(black, [0, -0.51, 0], [0.242 * cos(t), -1.21, 0.242 * sin(t)], 0.011);
    rig.bead(
      0.126 * cos(t),
      -1.107,
      0.126 * sin(t),
      0.117,
      0.113,
      0.118,
      i === 0 ? 0xffb328 : 0xda591b,
    );
  }
  rig.rod(0x9bb8b1, [0, -1.29, 0], [0, -1.158, 0], 0.133, 0.266, 13, 0x6a8284);
  rig.disc(0x8fafa4, 0, -1.164, 0, 0.25);
  shop.add(group, rig);
  return group;
}
