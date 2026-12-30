import { Group, Mesh, MeshBasicMaterial } from 'three/webgpu';
import type { Course } from './course';
import { KyotoModel } from './kyoto-model';

const indigo = 0x193e61;
const silk = 0x395880;
const vermilion = 0xdb3531;
const paper = 0xffe8cb;
const ochre = 0xf5c974;
const hair = 0x201a29;
const skin = 0xf0b68d;
const bamboo = 0x613a30;

function visitor() {
  const m = new KyotoModel();
  m.oval(0, 0.001, 0, 0.319, 0.004, 0.253, 0x967b66);
  m.tube(0, 0.49, 0, 0.238, 0.175, 0.82, indigo);
  m.tube(0, 0.135, 0, 0.243, 0.24, 0.025, vermilion);
  m.tube(0, 0.17, 0, 0.243, 0.24, 0.02, paper);
  m.tube(0, 1.077, 0, 0.158, 0.215, 0.424, silk);
  m.tube(0, 0.892, 0, 0.2, 0.202, 0.196, ochre);
  m.tube(0, 0.931, 0, 0.21, 0.21, 0.018, vermilion);
  m.box(0, 0.961, -0.208, 0.32, 0.24, 0.146, 0xd37c38);
  m.bar(0.129, 1.276, 0, -0.092, 1.01, 0.161, 0.03, paper);
  m.bar(-0.13, 1.276, 0, 0.084, 1.01, 0.161, 0.031, paper);
  m.tube(0, 1.314, 0, 0.081, 0.062, 0.15, skin);
  m.oval(0, 1.485, 0.019, 0.132, 0.162, 0.134, skin);
  m.oval(0, 1.562, -0.028, 0.145, 0.15, 0.157, hair);
  m.oval(0.019, 1.677, -0.08, 0.094, 0.083, 0.092, hair);
  for (const sign of [-1, 1]) {
    m.oval(sign * 0.099, 0.036, 0.053, 0.08, 0.03, 0.126, bamboo);
    m.oval(sign * 0.099, 0.071, 0.06, 0.069, 0.042, 0.103, paper);
    m.bar(sign * 0.179, 1.21, 0, sign * 0.252, 1.002, 0.074, 0.117, silk);
    const elbowX = sign * 0.252;
    const handX = sign === 1 ? 0.293 : 0.114;
    const handY = sign === 1 ? 1.192 : 1.034;
    m.bar(elbowX, 1, 0.073, handX, handY, 0.241, 0.069, silk);
    m.oval(handX, handY, 0.23, 0.051, 0.062, 0.042, skin);
    m.oval(0.051 * sign, 1.505, 0.144, 0.013, 0.013, 0.012, hair);
    m.box(elbowX, 0.875, 0.093, 0.17, 0.336, 0.235, indigo);
  }
  for (let n = 0; n < 15; n++) {
    const a = n * 2.4;
    const y = 0.24 + ((n * 0.183) % 0.546);
    const r = 0.239 - (y - 0.1) * 0.074;
    m.oval(r * Math.sin(a), y, r * Math.cos(a), 0.026, 0.024, 0.026, n % 2 ? paper : 0xe68a9b);
  }
  m.oval(0, 1.447, 0.156, 0.021, 0.006, 0.006, 0x923537);
  m.oval(0.131, 1.617, 0.034, 0.048, 0.047, 0.042, vermilion);
  return m.finish();
}

function parasol() {
  const m = new KyotoModel();
  m.tube(0, 0.391, 0, 0.016, 0.014, 1.088, bamboo);
  const spokes = 32;
  m.tube(0, 0.76, 0, 0.724, 0.718, 0.049, 0x822635, spokes);
  m.tube(0, 0.807, 0, 0.72, 0.569, 0.065, vermilion, spokes);
  m.tube(0, 0.876, 0, 0.576, 0.541, 0.017, paper, spokes);
  m.tube(0, 0.97, 0, 0.544, 0.056, 0.18, 0xe54938, spokes);
  m.tube(0, 1.078, 0, 0.067, 0.039, 0.093, bamboo);
  for (let i = 0; i < spokes; i++) {
    const a = (i * Math.PI * 2) / spokes;
    const x = Math.cos(a),
      z = Math.sin(a);
    m.bar(0, 1.083, 0, 0.728 * x, 0.78, 0.728 * z, 0.009, i % 8 ? 0xab3135 : ochre);
    m.bar(0, 0.57, 0, 0.356 * x, 0.891, 0.356 * z, 0.007, bamboo);
    if (i % 8 === 0) m.oval(0.38 * x, 0.957, 0.38 * z, 0.057, 0.027, 0.057, paper);
  }
  return m.finish();
}

function duck() {
  const m = new KyotoModel();
  m.oval(0, 0.073, 0, 0.139, 0.128, 0.29, 0x59433b);
  m.oval(0, 0.105, 0.166, 0.115, 0.121, 0.125, 0xad8a69);
  m.oval(0, 0.212, 0.207, 0.084, 0.117, 0.085, 0xb69a74);
  m.oval(0, 0.29, 0.222, 0.091, 0.081, 0.104, 0xede4c9);
  m.oval(0, 0.335, 0.212, 0.077, 0.052, 0.099, 0x473932);
  m.oval(0, 0.274, 0.34, 0.047, 0.023, 0.085, 0x1a2835);
  m.oval(0, 0.269, 0.41, 0.041, 0.021, 0.024, 0xffbd2a);
  m.oval(0, 0.14, -0.264, 0.084, 0.044, 0.115, 0x3d3031);
  for (const side of [-1, 1]) {
    m.oval(0.088 * side, 0.303, 0.223, 0.013, 0.015, 0.077, 0x493b33);
    m.oval(0.09 * side, 0.314, 0.247, 0.012, 0.012, 0.012, 0x191624);
    m.oval(0.095 * side, 0.125, -0.072, 0.062, 0.076, 0.192, 0x8d735a);
    m.oval(0.134 * side, 0.134, -0.148, 0.027, 0.045, 0.116, paper);
    m.oval(0.139 * side, 0.141, -0.128, 0.028, 0.041, 0.083, 0x2c615e);
    for (let i = 0; i < 3; i++) {
      const end = 0.29 + i * 0.053;
      m.bar(
        0.13 * side,
        0.014,
        0.13 - 0.13 * i,
        end * side,
        0.014,
        -0.43 - 0.14 * i,
        0.009,
        0xffebd8,
      );
    }
  }
  return m.finish();
}

export class KyotoApproach {
  readonly root = new Group();
  private readonly ink = new MeshBasicMaterial({ vertexColors: true });
  private readonly guest = new Mesh(visitor(), this.ink);
  private readonly canopy = new Mesh(parasol(), this.ink);
  private readonly bird = duck();
  private readonly pair = [new Mesh(this.bird, this.ink), new Mesh(this.bird, this.ink)];
  private readonly point = { x: 0, y: 0, z: 0, heading: 0, pitch: 0 };
  readonly pose = { parasolTurn: null as number | null, duckStation: null as number | null };
  constructor(private readonly course: Course) {
    const p = course.place(84.1, 3.45);
    this.guest.position.set(p.x, p.y + 0.014, p.z);
    this.guest.rotation.y = p.heading - 0.46;
    this.canopy.position.set(0.292, 1.192, 0.235);
    this.guest.add(this.canopy);
    this.root.add(this.guest, ...this.pair);
  }
  update(metres: number, time: number) {
    this.guest.visible = Math.abs(84.1 - metres) < 115;
    if (this.guest.visible) {
      this.canopy.rotation.set(
        0.26 + 0.078 * Math.cos(0.72 * time),
        0.67 * Math.sin(0.53 * time),
        -0.341,
        'ZXY',
      );
      this.pose.parasolTurn = this.canopy.rotation.y;
    } else this.pose.parasolTurn = null;
    this.pose.duckStation = null;
    for (let i = 0; i < this.pair.length; i++) {
      const bird = this.pair[i]!;
      bird.visible = Math.abs(metres - 1540) < 90;
      if (!bird.visible) continue;
      // A shallow ellipse lets both birds turn at the end without reversing their wakes.
      const t = time * 0.154 + i * 1.26;
      const at = 1544.1 + 2.73 * Math.sin(t);
      const p = this.course.place(at, -5.372 + 0.734 * Math.cos(t), this.point);
      bird.position.set(p.x, p.y - 1.417 + 0.006 * Math.sin(t * 12), p.z);
      bird.rotation.set(
        0.022 * Math.sin(t * 12),
        p.heading + Math.atan2(-0.734 * Math.sin(t), -2.73 * Math.cos(t)),
        0.024 * Math.cos(13 * t),
        'YXZ',
      );
      if (i === 0) this.pose.duckStation = at;
    }
  }
  dispose() {
    this.bird.dispose();
    this.guest.geometry.dispose();
    this.canopy.geometry.dispose();
    this.ink.dispose();
    this.root.clear();
  }
}
