import { Group, Mesh, MeshBasicMaterial, SphereGeometry } from 'three/webgpu';
import type { Course } from './course';
import { LisbonModel } from './lisbon-model';

const blue = 0x154a98;
const lapis = 0x2176b6;
const black = 0x122430;
const gold = 0xcf9642;
const iris = 0x008787;
const cream = 0xffeac3;

function breast() {
  const m = new LisbonModel();
  m.oval(0, 0.39, 0, 0.191, 0.202, 0.293, blue);
  for (const side of [-1, 1]) {
    const x = 0.062 * side;
    m.bar(x, 0.336, 0, x, 0.158, 0.039, 0.022, 0x776450);
    m.bar(x, 0.162, 0.039, x, 0.017, 0.013, 0.014, 0xa17a55);
    for (let j = -1; j <= 1; j++)
      m.bar(x, 0.013, 0.015, x + 0.047 * j, 0.013, 0.113, 0.011, 0x926b4b);
    m.oval(0.135 * side, 0.413, -0.035, 0.108, 0.171, 0.265, 0x28342d);
    for (let i = 0; i < 7; i++) {
      const z = 0.109 - i * 0.043;
      m.oval(
        (0.186 - 0.0013 * i * i) * side,
        0.506,
        z,
        0.047,
        0.083,
        0.062,
        i % 2 ? 0xbc8d4a : 0x807940,
      );
    }
  }
  m.tube(0, 0.55, 0.121, 0.122, 0.069, 0.264, lapis);
  return m.finish();
}

function crest() {
  const m = new LisbonModel();
  m.oval(0, -0.013, 0, 0.082, 0.08, 0.076, lapis);
  m.bar(0, 0, 0, 0, 0.137, 0.022, 0.069, lapis);
  m.oval(0, 0.151, 0.047, 0.093, 0.094, 0.109, blue);
  m.bar(0, 0.135, 0.117, 0, 0.114, 0.207, 0.024, 0xaf9273);
  for (let j = -2; j <= 2; j++) {
    m.bar(0, 0.209, 0.043, 0.026 * j, 0.328, -0.042, 0.005, black);
    m.oval(0.026 * j, 0.337, -0.042, 0.017, 0.032, 0.018, iris);
  }
  for (const side of [-1, 1]) {
    m.oval(side * 0.077, 0.162, 0.081, 0.024, 0.044, 0.056, cream);
    m.oval(side * 0.082, 0.162, 0.096, 0.025, 0.022, 0.024, black);
    m.oval(side * 0.097, 0.168, 0.106, 0.007, 0.007, 0.007, 0xffffff);
  }
  return m.finish();
}

function train() {
  const m = new LisbonModel();
  for (let tier = 0; tier < 3; tier++) {
    const plumes = 23 - tier * 4;
    for (let j = 0; j < plumes; j++) {
      const a = (j / (plumes - 1) - 0.5) * (3.34 - 0.14 * tier);
      const radius = 1.263 - tier * 0.271 + 0.032 * Math.cos(2 * j);
      const x = Math.sin(a),
        y = Math.cos(a),
        z = tier * 0.039 - 0.08 * y;
      const feather = (at: number, w: number, h: number, shift: number, tone: number) => {
        const oval = new SphereGeometry(1, 7, 5).scale(w, h, 0.016).rotateZ(-a);
        m.add(oval, x * at, y * at, z + shift, tone);
      };
      feather(radius * 0.529, 0.121 - tier * 0.011, radius * 0.551, 0, j % 2 ? 0x327648 : 0x487933);
      m.bar(
        x * 0.093,
        y * 0.093,
        z + 0.016,
        x * radius * 0.924,
        y * radius * 0.924,
        z + 0.023,
        0.007,
        0x9bb457,
      );
      feather(radius * 0.949, 0.078, 0.106, 0.018, gold);
      feather(radius * 0.94, 0.066, 0.084, 0.025, 0x36b8a2);
      feather(radius * 0.936, 0.047, 0.062, 0.032, blue);
      feather(radius * 0.926, 0.028, 0.044, 0.039, black);
    }
  }
  return m.finish();
}

export class LisbonPeacock {
  readonly root = new Group();
  private readonly paint = new MeshBasicMaterial({ vertexColors: true });
  private readonly bird = new Mesh(breast(), this.paint);
  private readonly head = new Mesh(crest(), this.paint);
  private readonly tail = new Mesh(train(), this.paint);
  constructor(course: Course) {
    const p = course.place(6026.43, -6.34);
    this.root.position.set(p.x, p.y + 0.811, p.z);
    this.root.rotation.y = p.heading + 0.56;
    this.tail.position.set(0, 0.35, -0.217);
    this.head.position.set(0, 0.643, 0.119);
    this.root.add(this.tail, this.bird, this.head);
  }
  update(metres: number, time: number) {
    this.root.visible = metres > 5910 && metres < 6061;
    if (!this.root.visible) return;
    // The train tilts as it opens. Small shivers run much faster than the display cycle.
    this.tail.scale.x = 0.819 + 0.174 * Math.cos(0.626 * time);
    this.tail.rotation.x = -0.091 - (1 - this.tail.scale.x) * 0.69;
    this.tail.rotation.z = 0.012 * Math.sin(14.5 * time);
    this.head.rotation.x = -0.063 + 0.178 * Math.sin(1.534 * time);
    this.head.rotation.y = 0.712 * Math.sin(0.843 * time);
  }
  get spread() {
    return this.root.visible ? this.tail.scale.x : null;
  }
  get lift() {
    return this.root.visible ? this.head.rotation.x : null;
  }
  dispose() {
    this.root.clear();
    this.paint.dispose();
    this.tail.geometry.dispose();
    this.bird.geometry.dispose();
    this.head.geometry.dispose();
  }
}
