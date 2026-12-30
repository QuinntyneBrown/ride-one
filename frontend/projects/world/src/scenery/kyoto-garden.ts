import { Group, Mesh, MeshBasicMaterial, SphereGeometry } from 'three/webgpu';
import type { Course } from './course';
import { KyotoModel } from './kyoto-model';

const charcoal = 0x292c3d;
const neck = 0xe0e5e3;
const mantle = 0x889ca8;
const gold = 0xe5b953;

function halfCurtain(i: number) {
  const m = new KyotoModel();
  const colour = i % 2 === 0 ? 0x274768 : 0x2b526e;
  for (let j = -3; j <= 3; j++) {
    const z = 0.024 * Math.cos(j * 2);
    m.box(j * 0.097, -0.413, z, 0.102, 0.826, 0.034, j % 3 === 0 ? 0x213f5f : colour);
    m.box(j * 0.097, -0.762, z + 0.019, 0.102, 0.025, 0.007, 0xefd8b5);
  }
  if (i === 1 || i === 3) {
    for (let j = 0; j < 5; j++) {
      const a = j * Math.PI * 0.4;
      const petal = new SphereGeometry(1, 10, 6).scale(0.043, 0.08, 0.009).rotateZ(-a);
      m.add(petal, Math.sin(a) * 0.103, -0.412 + 0.103 * Math.cos(a), 0.052, 0xffecd1);
    }
    m.oval(0, -0.412, 0.055, 0.042, 0.041, 0.013, gold);
  }
  return m.finish();
}

function body() {
  const m = new KyotoModel();
  for (const sign of [-1, 1]) {
    const x = 0.074 * sign;
    const f = 0.104 * sign;
    m.bar(x, 0.506, 0, x, 0.261, f - 0.061, 0.022, 0x797243);
    m.bar(x, 0.262, f - 0.061, x, 0.011, f, 0.017, 0xb09045);
    for (let i = -1; i <= 1; i++)
      m.bar(x, 0.009, f, x + i * 0.067, 0.009, 0.106 + f, 0.012, 0xb99653);
    m.oval(0.097 * sign, 0.574, -0.061, 0.094, 0.162, 0.297, mantle);
    for (let i = 0; i < 5; i++) {
      const feather = new SphereGeometry(1, 8, 5).scale(0.064, 0.048, 0.181).rotateX(-0.17);
      m.add(
        feather,
        0.098 * sign,
        0.53 - 0.019 * i,
        -0.217 - 0.015 * i,
        i % 2 ? charcoal : 0x515e74,
      );
    }
  }
  m.oval(0, 0.532, 0, 0.14, 0.161, 0.26, neck);
  m.oval(0, 0.584, 0.147, 0.106, 0.156, 0.132, 0xfdfbf1);
  m.bar(0, 0.597, 0.182, 0, 0.861, 0.052, 0.081, neck);
  m.oval(0, 0.856, 0.053, 0.079, 0.079, 0.075, neck);
  m.bar(0, 0.856, 0.064, 0, 1.04, 0.183, 0.062, neck);
  for (let j = 0; j < 5; j++)
    m.oval(0.068, 0.634 + 0.039 * j, 0.176 - 0.018 * j, 0.016, 0.035, 0.015, charcoal);
  return m.finish();
}

function head() {
  const m = new KyotoModel();
  m.oval(0, 0.081, 0.061, 0.071, 0.079, 0.124, neck);
  m.oval(0, 0.126, 0.058, 0.064, 0.048, 0.114, 0xfffefc);
  for (const sign of [-1, 1]) {
    const x = sign * 0.054;
    m.bar(x, 0.107, 0.083, x, 0.096, -0.122, 0.021, charcoal);
    m.bar(x, 0.097, -0.122, x * 0.6, 0.045, -0.181, 0.009, charcoal);
    m.oval(x, 0.103, 0.119, 0.019, 0.018, 0.021, gold);
    m.oval(sign * 0.072, 0.104, 0.123, 0.009, 0.008, 0.01, charcoal);
  }
  for (const sign of [-1, 1]) {
    const x = sign * 0.036;
    m.bar(x, 0.063, 0.141, 0, 0.045, 0.37, 0.007, 0xd4862f);
  }
  m.oval(0, 0.062, 0.206, 0.027, 0.021, 0.097, gold);
  m.bar(0, 0.054, 0.243, 0, 0.045, 0.369, 0.012, gold);
  return m.finish();
}

export class KyotoGarden {
  readonly root = new Group();
  readonly pose = { norenLift: null as number | null, heronTurn: null as number | null };
  private readonly paint = new MeshBasicMaterial({ vertexColors: true });
  private readonly cloth = new Group();
  private readonly panels: Mesh[] = [];
  private readonly heron = new Mesh(body(), this.paint);
  private readonly crown = new Mesh(head(), this.paint);
  constructor(course: Course) {
    const p = course.place(7471, 7.05);
    this.cloth.position.set(p.x, p.y, p.z);
    // Shop frontage faces across the road with a small turn toward the rider.
    this.cloth.rotation.y = p.heading + 0.634 - Math.PI / 2;
    for (let i = 0; i < 5; i++) {
      const panel = new Mesh(halfCurtain(i), this.paint);
      panel.position.set(0.72 * (i - 2), 2.535, 2.134);
      this.panels.push(panel);
      this.cloth.add(panel);
    }
    const bird = course.place(10046.61, 6.6);
    this.heron.position.set(bird.x, bird.y + 0.361, bird.z);
    this.heron.rotation.y = bird.heading - 1.054;
    this.crown.position.set(0, 1.038, 0.181);
    this.heron.add(this.crown);
    this.root.add(this.heron, this.cloth);
  }
  update(metres: number, time: number) {
    this.cloth.visible = Math.abs(metres - 7471) < 100;
    this.pose.norenLift = null;
    if (this.cloth.visible) {
      for (let i = 0; i < this.panels.length; i++) {
        const panel = this.panels[i]!;
        panel.rotation.x =
          -0.179 - 0.146 * Math.sin(time * 1.72 + i * 0.6) - 0.026 * Math.cos(time * 4 + i);
        if (i === 1) this.pose.norenLift = panel.rotation.x;
      }
    }
    this.heron.visible = Math.abs(metres - 10046) < 85;
    if (this.heron.visible) {
      this.crown.rotation.set(
        0.231 + 0.203 * Math.cos(time * 1.14),
        0.552 * Math.sin(time * 0.623),
        0.032 * Math.cos(time * 1.51),
        'YXZ',
      );
      this.pose.heronTurn = this.crown.rotation.y;
    } else this.pose.heronTurn = null;
  }
  dispose() {
    for (const it of [...this.panels, this.heron, this.crown]) it.geometry.dispose();
    this.paint.dispose();
    this.root.clear();
  }
}
