import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
} from 'three/webgpu';
import type { Course } from './course';
import { LisbonModel } from './lisbon-model';

const cream = 0xffefc6;
const ochre = 0xefaa36;
const blue = 0x165798;
const scarlet = 0xc33a25;
const wood = 0x6b3d29;
const tar = 0x232129;

// A broad, flat Tagus lighter. Build each strake around the same rising stem.
function boat() {
  const m = new LisbonModel();
  function panel(xyz: number[], colour: number) {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(xyz, 3));
    g.setIndex(xyz.length === 9 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3]);
    g.setAttribute('uv', new Float32BufferAttribute(new Float32Array((xyz.length / 3) * 2), 2));
    g.computeVertexNormals();
    m.add(g, 0, 0, 0, colour);
  }
  const spans = [
    [-10.3, 0.03, 1.65],
    [-8.3, 1.55, 0.51],
    [-6, 2.24, 0.095],
    [-2, 2.37, 0],
    [4, 2.28, 0.05],
    [7.5, 1.71, 0.481],
    [9.6, 0.805, 1.25],
    [11.1, 0.03, 2.97],
  ] as const;
  const stripes = [
    [0.08, tar],
    [0.44, scarlet],
    [0.69, ochre],
    [1.13, blue],
    [1.26, cream],
    [1.53, tar],
  ] as const;
  for (let i = 1; i < spans.length; i++) {
    const [x, w, a] = spans[i - 1]!,
      [u, d, b] = spans[i]!;
    panel([x, a + 1.31, w, u, b + 1.31, d, u, b + 1.31, -d, x, a + 1.31, -w], wood);
    for (const side of [-1, 1]) {
      let h = -0.35;
      for (const [top, tone] of stripes) {
        panel(
          [x, a + h, side * w, u, b + h, side * d, u, b + top, side * d, x, a + top, side * w],
          tone,
        );
        h = top;
      }
      m.bar(x, a + 1.55, side * w, u, b + 1.55, side * d, 0.082, scarlet);
    }
  }
  m.box(-4.8, 1.79, 0, 3.71, 1.06, 3.144, cream);
  m.box(-4.8, 2.28, 0, 3.829, 0.25, 3.275, blue);
  for (const s of [-1, 1]) {
    for (const x of [-5.85, -4.76, -3.67]) m.box(x, 1.897, 1.577 * s, 0.607, 0.452, 0.028, tar);
    m.bar(1.021, 17.652, 0, 3.37, 1.37, s * 2.285, 0.037, wood);
    m.bar(-8.75, 0.082, s * 1.683, -20.63, 0.088, s * 4.613, 0.124, 0xd6edda);
    m.bar(-8.79, 0.078, s * 1.197, -28.5, 0.083, s * 3.219, 0.098, 0xabcdd8);
  }
  m.bar(1.832, 1, 0, 0.95, 18.55, 0, 0.193, wood);
  m.bar(-8.312, 19.687, 0, 1.196, 15.543, 0, 0.144, wood);
  m.bar(-9.716, 4.431, 0, 1.754, 3.23, 0, 0.116, wood);
  m.bar(0.968, 18.34, 0, 12.071, 2.581, 0, 0.056, tar);
  m.bar(7.214, 1.661, 0, 13.492, 2.972, 0, 0.157, wood);
  m.bar(0.966, 18.44, 0, -8.278, 19.71, 0, 0.048, tar);
  // Unequal sail panels bow between the spar and boom. Windward seams catch the sun.
  const steps = 9;
  function canvas(t: number): [number, number, number, number, number, number] {
    const z = 1.669 * Math.sin(t * Math.PI);
    return [
      -9.67 + 11.213 * t,
      4.493 - 1.21 * t,
      z * 0.39,
      -8.209 + 9.204 * t,
      19.545 - 4.05 * t,
      z,
    ];
  }
  for (let i = 0; i < steps; i++) {
    const [x, y, z, a, b, c] = canvas(i / steps),
      [u, v, w, r, s, t] = canvas((i + 1) / steps);
    panel([x, y, z, a, b, c, r, s, t, u, v, w], i < 2 ? 0xe8b877 : i < 6 ? cream : 0xfff7da);
    m.bar(x, y, z, a, b, c, 0.038, 0xe2ae71);
  }
  panel([1.99, 3.65, 0, 11.831, 2.81, 0, 1.609, 17.038, 0], 0xffdf9b);
  panel([0.878, 18.51, 0, 0.893, 17.64, 0, -3.07, 18.176, 0.17], scarlet);
  return m.finish();
}

export class LisbonVarino {
  readonly root = new Mesh(
    boat(),
    new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, fog: false }),
  );
  private readonly centre: number;
  private readonly river: number;
  constructor(course: Course) {
    const p = course.place(4700, 0);
    // The maritime horizon is compressed. Scale the silhouette with the distant shore.
    this.centre = p.x - 301;
    this.river = p.z - 1080;
    this.root.position.set(this.centre, 5.25, this.river);
    this.root.rotation.order = 'YXZ';
    this.root.scale.setScalar(4.6);
  }
  update(metres: number, time: number) {
    this.root.visible = metres > 4490 && metres < 4950;
    if (!this.root.visible) return;
    // A continuous reach around a pair of distant marks. Turn through the ends
    // of the loop so the wake always trails the hull, even on longer rides.
    const angle = time * 0.0162;
    this.root.position.x = this.centre + 156 * Math.sin(angle);
    this.root.position.z = this.river + 106 * Math.cos(angle);
    this.root.rotation.y = Math.atan2(106 * Math.sin(angle), 156 * Math.cos(angle));
    this.root.rotation.x = 0.024 * Math.sin(time * 0.812);
    this.root.rotation.z = 0.0073 * Math.cos(time * 1.16);
  }
  get crossing() {
    return this.root.visible ? this.root.position.x : null;
  }
  dispose() {
    this.root.geometry.dispose();
    this.root.material.dispose();
  }
}
