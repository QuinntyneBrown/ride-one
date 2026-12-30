import { Group, Mesh, MeshBasicMaterial } from 'three/webgpu';
import type { Course } from './course';
import { LisbonModel } from './lisbon-model';

const skin = 0xba734e;
const linen = 0xeee2c6;
const navy = 0x203046;
const hair = 0x33251e;
const walnut = 0x793f1b;
const brass = 0xe6ae67;

function player() {
  const m = new LisbonModel();
  m.box(0, 0.466, 0, 0.574, 0.098, 0.386, walnut);
  for (const side of [-1, 1]) {
    for (const leg of [-1, 1])
      m.bar(0.221 * side, 0.475, 0.153 * leg, 0.211 * side, 0.01, 0.143 * leg, 0.033, walnut);
    const x = side * 0.138;
    m.bar(x, 0.51, 0, 1.35 * x, 0.542, 0.358, 0.099, navy);
    m.oval(1.35 * x, 0.537, 0.349, 0.106, 0.099, 0.095, navy);
    m.bar(1.35 * x, 0.541, 0.35, 1.36 * x, 0.09, 0.321, 0.076, navy);
    m.oval(1.36 * x, 0.062, 0.398, 0.083, 0.065, 0.15, hair);
  }
  m.tube(0, 0.808, 0, 0.211, 0.244, 0.511, navy, 10);
  m.oval(0, 1.016, 0, 0.236, 0.102, 0.19, navy);
  m.oval(0, 0.927, 0.13, 0.139, 0.131, 0.066, linen);
  m.bar(0, 0.835, 0.195, 0, 1.057, 0.179, 0.021, 0xb54d32);
  m.bar(0, 1.012, 0, 0, 1.139, 0.058, 0.076, skin);
  m.oval(0, 1.222, 0.069, 0.129, 0.16, 0.128, skin);
  m.oval(0, 1.316, 0.038, 0.144, 0.106, 0.139, hair);
  m.oval(0.024, 1.222, 0.18, 0.031, 0.031, 0.046, skin);
  for (const edge of [-1, 1]) {
    m.oval(0.052 * edge, 1.255, 0.188, 0.012, 0.015, 0.007, hair);
    m.oval(0.12 * edge, 1.207, 0.066, 0.021, 0.035, 0.029, skin);
  }
  m.oval(0, 1.144, 0.148, 0.081, 0.041, 0.045, hair);
  m.bar(-0.211, 1.005, 0, -0.347, 0.845, 0.118, 0.072, navy);
  m.bar(0.219, 0.995, 0.002, 0.331, 0.847, 0.086, 0.073, navy);
  m.bar(0.331, 0.847, 0.086, 0.325, 0.965, 0.279, 0.053, linen);
  m.oval(0.324, 0.951, 0.299, 0.057, 0.066, 0.048, skin);

  // Wide pear-shaped soundboard. The peg fan ends in a volute on the Lisbon model.
  for (const [z, colour, depth] of [
    [0.289, walnut, 0.089],
    [0.351, brass, 0.033],
  ] as const) {
    m.oval(-0.106, 0.789, z, 0.238, 0.213, depth, colour);
    m.oval(0.033, 0.837, z, 0.168, 0.14, depth * 0.87, colour);
  }
  m.oval(-0.016, 0.827, 0.382, 0.058, 0.058, 0.009, walnut);
  m.oval(-0.016, 0.827, 0.393, 0.046, 0.047, 0.007, hair);
  m.bar(0.094, 0.871, 0.35, 0.43, 1.031, 0.351, 0.034, hair);
  m.bar(-0.205, 0.688, 0.387, -0.271, 0.81, 0.385, 0.014, walnut);
  for (const side of [-1, 1]) {
    m.bar(0.439, 1.036, 0.353, 0.544 - side * 0.047, 1.099 + side * 0.074, 0.353, 0.018, brass);
    m.bar(-0.226, 0.742 + side * 0.01, 0.411, 0.43, 1.03 + side * 0.01, 0.396, 0.0025, linen);
  }
  for (let i = 0; i < 6; i++) {
    const a = i * 0.394 - 0.51;
    m.oval(
      0.449 + 0.139 * Math.cos(a),
      1.035 + 0.139 * Math.sin(a),
      0.351,
      0.018,
      0.018,
      0.019,
      walnut,
    );
  }
  m.oval(0.589, 1.143, 0.346, 0.044, 0.042, 0.022, walnut);
  m.oval(0.587, 1.143, 0.372, 0.021, 0.021, 0.008, brass);
  return m.finish();
}

function flowers() {
  const m = new LisbonModel();
  for (let i = 0; i < 13; i++) {
    const x = i * 0.527 - 3.11;
    const drop = 0.431 + 0.213 * Math.sin(i * 2.3);
    m.bar(x, 0, 0.152, x + 0.244, -drop, 0.11, 0.034, 0x433222);
    for (let j = 0; j < 5; j++) {
      const t = j * 0.224;
      m.oval(x + 0.236 * t + 0.072 * Math.sin(j), -t * drop, 0.122, 0.178, 0.137, 0.126, 0x386234);
      m.oval(
        x + 0.236 * t - 0.106,
        -t * drop - 0.133,
        0.211,
        0.151,
        0.118,
        0.11,
        j % 3 === 0 ? 0xfc75a6 : 0xcb2768,
      );
    }
  }
  return m.finish();
}

export class LisbonAlfama {
  readonly root = new Group();
  private readonly paint = new MeshBasicMaterial({ vertexColors: true });
  private readonly guitarist = new Mesh(player(), this.paint);
  private readonly picking: Mesh;
  private readonly petals = new Mesh(flowers(), this.paint);
  constructor(course: Course) {
    const m = new LisbonModel();
    m.bar(0, 0, 0, 0.147, -0.035, 0.225, 0.052, linen);
    m.oval(0.211, -0.046, 0.304, 0.087, 0.039, 0.032, skin);
    for (let i = 0; i < 4; i++)
      m.bar(0.237, -0.014 - i * 0.016, 0.314, 0.299, -0.017 - i * 0.016, 0.323, 0.008, skin);
    this.picking = new Mesh(m.finish(), this.paint);
    this.picking.position.set(-0.347, 0.845, 0.118);
    this.guitarist.add(this.picking);
    const p = course.place(2184.5, 6.201);
    this.guitarist.position.set(p.x, p.y + 0.372, p.z);
    this.guitarist.rotation.y = p.heading - 0.417;
    const q = course.place(3368, -7.376);
    this.petals.position.set(q.x, q.y + 3.752, q.z);
    this.petals.rotation.y = q.heading + Math.PI / 2;
    this.root.add(this.guitarist, this.petals);
  }
  update(metres: number, t: number) {
    this.guitarist.visible = metres > 2070 && metres < 2210;
    this.petals.visible = metres > 3240 && metres < 3395;
    if (this.guitarist.visible)
      this.picking.rotation.z = 0.164 * Math.sin(16.41 * t) + 0.039 * Math.sin(9.1 * t);
    if (this.petals.visible)
      this.petals.rotation.x = 0.179 * Math.sin(t * 1.714) + 0.126 * Math.sin(0.88 * t);
  }
  get pick() {
    return this.guitarist.visible ? this.picking.rotation.z : null;
  }
  get sway() {
    return this.petals.visible ? this.petals.rotation.x : null;
  }
  dispose() {
    this.root.clear();
    this.paint.dispose();
    this.picking.geometry.dispose();
    this.guitarist.geometry.dispose();
    this.petals.geometry.dispose();
  }
}
