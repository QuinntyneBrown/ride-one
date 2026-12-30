import { Group, Mesh, MeshBasicMaterial } from 'three/webgpu';
import type { Course } from './course';
import { KyotoModel } from './kyoto-model';

const cream = 0xffedd6;
const ink = 0x302a30;
const ginger = 0xd37b37;
const nose = 0xc97973;
const jeans = 0x25364b;
const red = 0xbb3738;
const skin = 0xeeb38e;

function calico() {
  const m = new KyotoModel();
  m.oval(0, 0.007, 0, 0.277, 0.009, 0.298, 0x635a52);
  m.oval(0, 0.219, -0.039, 0.161, 0.213, 0.184, cream);
  m.oval(-0.074, 0.211, -0.093, 0.098, 0.18, 0.144, ginger);
  m.oval(0.066, 0.151, -0.092, 0.112, 0.114, 0.152, ink);
  for (const sign of [-1, 1]) {
    const x = sign * 0.068;
    m.tube(x, 0.163, 0.094, 0.042, 0.051, 0.29, cream);
    m.oval(x, 0.042, 0.129, 0.049, 0.041, 0.067, cream);
    m.oval(x * 1.61, 0.111, -0.068, 0.075, 0.106, 0.106, sign > 0 ? ginger : ink);
  }
  m.bar(0.076, 0.064, -0.151, 0.254, 0.037, -0.093, 0.039, ink);
  m.bar(0.254, 0.037, -0.093, 0.256, 0.041, 0.094, 0.041, ginger);
  m.bar(0.256, 0.041, 0.094, 0.172, 0.051, 0.231, 0.042, ink);
  m.oval(0.167, 0.048, 0.23, 0.044, 0.044, 0.042, cream);
  return m.finish();
}
function head() {
  const m = new KyotoModel();
  m.oval(0, 0.015, 0.01, 0.151, 0.131, 0.123, cream);
  for (const sign of [-1, 1]) {
    const shade = sign < 0 ? ginger : ink;
    m.oval(0.071 * sign, 0.076, 0.024, 0.078, 0.073, 0.075, shade);
    m.tube(0.099 * sign, 0.134, 0, 0.071, 0.005, 0.146, shade, 5);
    m.tube(0.099 * sign, 0.142, 0.033, 0.039, 0.003, 0.09, nose, 5);
    m.oval(0.068 * sign, 0.024, 0.119, 0.029, 0.024, 0.012, 0x83963d);
    m.oval(0.068 * sign, 0.025, 0.13, 0.012, 0.017, 0.006, 0x191a21);
    m.oval(0.06 * sign, 0.034, 0.136, 0.005, 0.005, 0.004, 0xffffff);
    for (let j = -1; j <= 1; j++)
      m.bar(0.04 * sign, -0.025, 0.129, 0.184 * sign, -0.031 + 0.033 * j, 0.154, 0.002, 0x654135);
  }
  m.oval(0, -0.011, 0.139, 0.022, 0.014, 0.014, nose);
  return m.finish();
}

function hiker(coat: number, hat: number) {
  const m = new KyotoModel();
  m.oval(0, 0.011, 0, 0.313, 0.005, 0.224, 0x796b5b);
  for (const sign of [-1, 1]) {
    const x = sign * 0.111;
    m.box(x, 0.061, 0.045 + sign * 0.118, 0.135, 0.083, 0.249, cream);
    m.bar(x, 0.103, 0.026 + sign * 0.118, x, 0.469, 0.048 + sign * 0.079, 0.073, jeans);
    m.bar(x, 0.46, 0.048 + sign * 0.079, x, 0.884, 0, 0.087, jeans);
  }
  m.tube(0, 1.064, 0, 0.202, 0.233, 0.557, coat);
  m.tube(0, 1.356, 0, 0.084, 0.081, 0.149, skin);
  m.oval(0, 1.52, 0.022, 0.126, 0.158, 0.13, skin);
  m.oval(0, 1.55, -0.043, 0.133, 0.154, 0.12, ink);
  m.oval(0, 1.63, 0.02, 0.225, 0.021, 0.221, hat);
  m.tube(0, 1.684, 0, 0.129, 0.101, 0.121, hat);
  m.tube(0, 1.663, 0, 0.134, 0.132, 0.025, 0x6b483d);
  m.box(0, 1.116, -0.221, 0.35, 0.467, 0.206, jeans);
  m.oval(0, 1.306, -0.221, 0.176, 0.1, 0.105, jeans);
  m.box(0, 1.003, -0.334, 0.269, 0.139, 0.037, 0x865839);
  for (const sign of [-1, 1]) {
    const x = sign * 0.128;
    m.bar(x, 1.127, -0.322, x, 1.348, -0.081, 0.029, 0x9d6a49);
    m.bar(x, 1.348, -0.081, x, 1.285, 0.193, 0.031, jeans);
    m.bar(x, 1.285, 0.193, x, 1.003, 0.166, 0.031, jeans);
    m.oval(sign * 0.051, 1.53, 0.145, 0.014, 0.013, 0.009, ink);
  }
  return m.finish();
}

/** The shoulder axis carries both elbows and the camera as one rigid unit.
 * The eyepiece meets the brim just below the photographer’s eye line. */
function arms() {
  const m = new KyotoModel();
  for (const side of [-1, 1]) {
    const x = 0.226 * side;
    m.oval(x, 0, 0, 0.089, 0.092, 0.094, red);
    m.bar(x, 0, 0, x, -0.148, 0.208, 0.082, red);
    m.bar(x, -0.141, 0.206, 0.113 * side, 0.15, 0.252, 0.054, skin);
    m.oval(0.112 * side, 0.152, 0.25, 0.049, 0.06, 0.045, skin);
  }
  m.box(0, 0.176, 0.241, 0.22, 0.14, 0.122, ink);
  m.box(0, 0.24, 0.216, 0.09, 0.044, 0.077, jeans);
  m.bar(0, 0.172, 0.289, 0, 0.172, 0.42, 0.075, ink);
  m.bar(0, 0.172, 0.381, 0, 0.172, 0.409, 0.08, 0xbcb3a5);
  m.bar(0, 0.172, 0.413, 0, 0.172, 0.429, 0.06, 0x264254);
  m.oval(-0.018, 0.19, 0.431, 0.014, 0.014, 0.005, 0x94c4c9);
  return m.finish();
}

export class KyotoCrossing {
  readonly root = new Group();
  readonly pose = { catTurn: null as number | null, cameraLift: null as number | null };
  private readonly paint = new MeshBasicMaterial({ vertexColors: true });
  private readonly cat = new Mesh(calico(), this.paint);
  private readonly face = new Mesh(head(), this.paint);
  private readonly crowd = new Group();
  private readonly photographer = new Mesh(hiker(red, 0xe3aa65), this.paint);
  private readonly rig = new Mesh(arms(), this.paint);
  private readonly walkers: Mesh[] = [];
  constructor(course: Course) {
    const place = (item: Mesh, station: number, lane: number, y: number, bearing: number) => {
      const p = course.place(station, lane);
      item.position.set(p.x, p.y + y, p.z);
      item.rotation.y = p.heading + bearing;
    };
    place(this.cat, 3284.19, -2.69, 1.41, 0.473);
    this.cat.scale.setScalar(1.204);
    this.face.position.set(0, 0.419, 0.056);
    this.cat.add(this.face);
    place(this.photographer, 5424.22, 2.821, 0.007, -1.016);
    this.rig.position.set(0, 1.306, 0);
    this.photographer.add(this.rig);
    this.crowd.add(this.photographer);
    for (const [d, lane, bearing, coat, hat] of [
      [5429.61, 2.21, -2.88, 0x269492, 0xb78251],
      [5430.56, 2.93, -3.16, 0xf2b645, cream],
      [5427.28, -2.092, 0.43, 0x9763a7, cream],
    ] as const) {
      const walker = new Mesh(hiker(coat, hat), this.paint);
      place(walker, d, lane, 0.016, bearing);
      walker.scale.y = coat === 0xf2b645 ? 0.91 : 1;
      for (const s of [-1, 1]) {
        const m = new KyotoModel();
        m.bar(s * 0.22, 1.277, 0, s * 0.278, 1.052, 0, 0.074, coat);
        m.bar(s * 0.278, 1.052, 0, s * 0.248, 0.868, 0.113 - s * 0.167, 0.047, skin);
        m.oval(s * 0.248, 0.841, 0.128 - s * 0.167, 0.052, 0.072, 0.055, skin);
        const arm = new Mesh(m.finish(), this.paint);
        walker.add(arm);
        this.walkers.push(arm);
      }
      this.walkers.push(walker);
      this.crowd.add(walker);
    }
    this.root.add(this.cat, this.crowd);
  }
  update(metres: number, time: number) {
    this.cat.visible = Math.abs(metres - 3284) < 81;
    if (this.cat.visible) {
      this.face.rotation.set(
        0.114 * Math.sin(0.815 * time),
        0.641 * Math.sin(time * 1.006),
        0.115 * Math.cos(0.61 * time),
      );
      this.pose.catTurn = this.face.rotation.y;
    } else this.pose.catTurn = null;
    this.crowd.visible = Math.abs(metres - 5425) < 92;
    if (this.crowd.visible) {
      this.rig.rotation.x = 0.549 + 0.58 * Math.cos(0.712 * time);
      this.pose.cameraLift = this.rig.rotation.x;
    } else this.pose.cameraLift = null;
  }
  dispose() {
    this.paint.dispose();
    for (const item of [this.cat, this.face, this.rig, this.photographer, ...this.walkers])
      item.geometry.dispose();
    this.root.clear();
  }
}
