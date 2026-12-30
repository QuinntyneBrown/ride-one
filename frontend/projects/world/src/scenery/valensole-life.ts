import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshLambertMaterial,
} from 'three/webgpu';
import type { Course } from './course';
import { PlateauModel } from './valensole-model';

// Twenty-four gores with a slight inward scallop at each seam.
function envelope() {
  const profile = [
    [4.6, 2.21, 0x0b437b],
    [5.48, 2.42, 0x027ecb],
    [8.31, 4.86, 0x028bea],
    [11.77, 7.85, 0x0587ec],
    [14.73, 9.56, 0x087ddb],
    [17.58, 10.12, 0xfff9dc],
    [20.34, 9.87, 0xfaf7ed],
    [22.29, 8.89, 0x0e88e8],
    [23.97, 7.13, 0x126fcf],
    [25.06, 4.44, 0x0d4b93],
    [25.64, 0, 0x0d4b93],
  ] as const;
  const positions: number[] = [],
    colours: number[] = [],
    indices: number[] = [];
  const tint = new Color();
  for (let j = 0; j < 24; j++) {
    for (let n = 0; n < profile.length - 1; n++) {
      const rgb = profile[n]![2];
      const base = positions.length / 3;
      for (let i = 0; i < 2; i++) {
        const [y, r] = profile[n + i]!;
        for (let k = 0; k <= 4; k++) {
          const a = ((j + k * 0.25) * Math.PI) / 12;
          const bulge = Math.sin((k * Math.PI) / 4);
          const radius = r * (0.981 + 0.019 * bulge);
          positions.push(radius * Math.cos(a), y, radius * Math.sin(a));
          tint.setHex(rgb).multiplyScalar(0.72 + 0.28 * bulge);
          colours.push(tint.r, tint.g, tint.b);
        }
      }
      for (let i = base; i < base + 4; i++) indices.push(i, i + 5, i + 6, i + 6, i + 1, i);
    }
  }
  const g = new BufferGeometry();
  g.setIndex(indices);
  g.setAttribute('position', new Float32BufferAttribute(positions, 3));
  g.setAttribute('color', new Float32BufferAttribute(colours, 3));
  g.computeVertexNormals();
  return new Mesh(g, new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }));
}

export class FieldLife extends Group {
  readonly bees = new PlateauModel(0, 64);
  readonly harrier = new PlateauModel(26, 5);
  readonly keeper = new PlateauModel(36, 18);
  readonly springs = new PlateauModel(36, 56);
  readonly balloon = new PlateauModel(16, 5);
  private readonly canopy = envelope();
  constructor() {
    super();
    this.balloon.add(this.canopy);
    this.add(this.bees, this.harrier, this.keeper, this.springs, this.balloon);
  }

  gliding(course: Course, time: number) {
    // A quartering flight across the field. The tail is aft of the long pointed wings.
    const bird = this.harrier;
    const t = time * 0.271;
    const bank = 0.43 * Math.sin(t);
    bird.place(
      course,
      102 + 8 * Math.cos(t),
      -10 - 5.9 * Math.sin(t),
      8.73 + 0.85 * Math.sin(2 * t),
    );
    bird.rotation.y += Math.atan2(5.9 * Math.cos(t), -8 * Math.sin(t));
    bird.rotateX(bank);
    bird.shape(0xa7afb3, 0, 0, 0, 0.63, 0.128, 0.147, 0, true);
    bird.shape(0xc0cbce, 0.246, 0.04, 0, 0.181, 0.144, 0.15, 0, true);
    bird.shape(0x35313b, 0.34, 0.032, 0, 0.094, 0.052, 0.065, -0.21, true);
    bird.shape(0x838c98, -0.374, 0.037, 0, 0.314, 0.039, 0.165, -0.107);
    for (const side of [-1, 1]) {
      for (let j = 0; j < 10; j++) {
        const tip = j > 6;
        const rise = 0.023 * j + 0.068 * Math.sin(j * 0.32) * Math.sin(4 * time);
        bird.shape(
          tip ? 0x2e303b : j === 5 ? 0x505665 : 0xc2cace,
          0.038 + 0.013 * j - 0.077 * Math.max(0, j - 6),
          rise,
          side * (0.081 + j * 0.087),
          0.343 - 0.02 * j,
          0.041,
          0.133,
          0.081,
        );
      }
    }
    bird.flush();
    return bank;
  }

  colony(course: Course, time: number) {
    const m = this.bees;
    m.place(course, 6451, -8.31);
    let first = 0;
    for (let i = 0; i < 16; i++) {
      const a = time * 1.31 + i * 1.93;
      const x = (i % 5) * 3.03 + 1.1 * Math.cos(a);
      const y = 1.32 + 0.38 * Math.sin(a * 1.43);
      const z = (-i % 3) * 3.1 - 0.79 * Math.sin(a * 0.9);
      m.shape(0xe59517, x, y, z, 0.121, 0.067, 0.073, 0, true);
      m.shape(0x352323, x, y, z, 0.031, 0.076, 0.078, 0, true);
      for (const side of [-1, 1]) {
        const flap = 0.029 * Math.cos(time * 39 + i);
        m.shape(
          0xf7f4cc,
          x,
          y + 0.026 + flap,
          z + side * 0.053,
          0.062,
          0.015,
          0.097,
          flap * 12,
          true,
        );
      }
      if (!i) first = x;
    }
    m.flush();
    return first;
  }

  inspection(course: Course, time: number) {
    const m = this.keeper;
    const suit = 0xf9f4d9,
      shadow = 0xc6c5b8,
      wood = 0xa9561b,
      glove = 0xf7c777;
    m.place(course, 6451.53, -8.94, -0.019);
    m.rotation.y -= 0.71;
    // Bend at the hips as the two gloved hands lower the frame into the open super.
    const lift = 0.5 + 0.5 * Math.sin(time * 0.89);
    const lean = 0.19 * (1 - lift);
    const height = 1.41 + 0.718 * lift;
    const reach = 0.62 - 0.28 * lift;
    m.shape(suit, 0, 1.147, lean, 0.558, 0.792, 0.423, 0, true);
    m.shape(shadow, 0, 0.935, lean, 0.524, 0.107, 0.416);
    m.shape(0x484f4b, 0, 1.644, lean + 0.094, 0.396, 0.436, 0.355, 0, true);
    m.shape(0xb69969, 0, 1.661, lean + 0.23, 0.246, 0.213, 0.123, 0, true);
    m.shape(suit, 0, 1.853, lean + 0.074, 0.624, 0.069, 0.603, 0, true);
    m.shape(suit, 0, 1.936, lean + 0.054, 0.416, 0.226, 0.411, 0, true);
    m.shape(0xca6e22, 0, height - 0.234, reach, 0.664, 0.443, 0.054);
    for (const side of [-1, 1]) {
      const x = side * 0.178;
      m.shape(0x3a3c37, x, 0.116, 0.045, 0.218, 0.228, 0.362, 0, true);
      m.bone(shadow, 0.198, x, 0.185, 0, x, 0.56, 0.058);
      m.bone(suit, 0.23, x, 0.536, 0.058, x, 0.914, 0);
      const elbow = 1.268 + lift * 0.472;
      m.bone(suit, 0.177, 0.247 * side, 1.399, lean, 0.415 * side, elbow, 0.284 + lean);
      m.bone(shadow, 0.153, 0.415 * side, elbow, 0.284 + lean, 0.35 * side, height, reach);
      m.shape(glove, side * 0.362, height, reach, 0.162, 0.192, 0.152, 0, true);
      m.shape(wood, 0.314 * side, height - 0.238, reach, 0.053, 0.478, 0.077);
    }
    for (let i = 0; i < 2; i++)
      m.shape(wood, 0, height - 0.47 * i, reach, i ? 0.692 : 0.86, 0.059, 0.081);
    for (let i = 0; i < 5; i++)
      m.shape(0xffbf41, 0, height - 0.066 - 0.082 * i, reach + 0.031, 0.579, 0.039, 0.014);
    for (let i = 0; i < 6; i++)
      m.shape(
        0x613719,
        0.23 * Math.cos(i * 2.31),
        height - 0.189 + 0.165 * Math.sin(i * 3.65),
        reach + 0.059,
        0.053,
        0.027,
        0.021,
        i,
        true,
      );
    m.flush();
    return height;
  }

  water(course: Course, time: number) {
    const m = this.springs;
    m.place(course, 13734, -9.34, 0.017);
    let top = 0;
    for (let j = 0; j < 4; j++) {
      const x = Math.cos((j * Math.PI) / 2),
        z = -Math.sin((j * Math.PI) / 2);
      for (let i = 0; i < 8; i++) {
        const u = i / 8,
          v = (i + 1) / 8;
        m.bone(
          0x96d6e4,
          0.063,
          x * (1.37 + 0.52 * u),
          2.422 - 1.758 * u * u,
          z * (1.37 + 0.52 * u),
          x * (1.37 + 0.52 * v),
          2.422 - 1.758 * v * v,
          z * (1.37 + 0.52 * v),
        );
      }
      for (let i = 0; i < 13; i++) {
        const t = (time * 1.68 + i / 13) % 1;
        const r = 1.37 + 0.52 * t;
        const y = 2.422 - 1.758 * t * t;
        m.shape(i % 3 ? 0xe0fafa : 0xa8e6ec, x * r, y, z * r, 0.083, 0.138, 0.083, 0, true);
        if (!i && !j) top = y;
      }
    }
    m.flush();
    return top;
  }

  basket(course: Course, time: number) {
    const m = this.balloon;
    const up = 20.4 + 2.45 * Math.sin(time * 0.183);
    m.place(course, 18044 + 7.3 * Math.sin(time * 0.069), -22 - 21.6 * Math.cos(0.045 * time), up);
    m.shape(0xa26530, 0, 0.67, 0, 2.2, 1.36, 1.69);
    m.shape(0x5a3422, 0, 1.29, 0, 2.29, 0.23, 1.79);
    for (const side of [-1, 1]) {
      for (const x of [-1, 1])
        m.bone(0x423735, 0.069, x, 1.26, side * 0.767, x * 1.61, 4.71, side * 1.38);
      m.shape(0xd39561, side * 0.58, 1.748, 0.27, 0.47, 0.57, 0.43, 0, true);
    }
    m.shape(0xffb231, 0, 3.63, 0, 0.661, 1.31 + 0.39 * Math.sin(time * 8), 0.63, 0, true);
    m.flush();
    return up;
  }

  override dispose() {
    this.canopy.geometry.dispose();
    this.canopy.material.dispose();
    for (const model of [this.bees, this.harrier, this.keeper, this.springs, this.balloon])
      model.dispose();
  }
}
