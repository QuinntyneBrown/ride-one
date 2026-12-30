import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  MeshLambertMaterial,
  Group,
  Object3D,
  InstancedMesh,
  Vector3,
} from 'three/webgpu';

import type { Course, CoursePlace } from './course';

type Point = [number, number, number];
const white = 0xfff8e8,
  ink = 0x1b2d43,
  blue = 0x00a4dd,
  silver = 0x92a8b2,
  red = 0xec4319;
const tint = new Color();

/** Join rigid parts into a single vertex-painted mesh. Local -Z is the bow. */
class Assembly {
  private readonly vertices: number[] = [];
  private readonly paint: number[] = [];
  face(colour: number, ...corners: Point[]) {
    tint.setHex(colour);
    for (let i = 2; i < corners.length; i++) {
      this.vertices.push(...corners[0]!, ...corners[i - 1]!, ...corners[i]!);
      for (let j = 0; j < 3; j++) this.paint.push(tint.r, tint.g, tint.b);
    }
  }
  box(colour: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    const p = (i: number, j: number, k: number): Point => [
      x + (i * w) / 2,
      y + (j * h) / 2,
      z + (k * d) / 2,
    ];
    for (const s of [-1, 1]) {
      this.face(colour, p(s, -1, -s), p(s, 1, -s), p(s, 1, s), p(s, -1, s));
      this.face(colour, p(-s, s, 1), p(s, s, 1), p(s, s, -1), p(-s, s, -1));
      this.face(colour, p(-s, -1, s), p(s, -1, s), p(s, 1, s), p(-s, 1, s));
    }
  }
  /** Cylindrical limbs, spars and lines. These run between actual attachment points. */
  rod(colour: number, from: Point, to: Point, r: number, tip = r) {
    const a = new Vector3(...from),
      b = new Vector3(...to);
    const axis = b.clone().sub(a).normalize();
    const u = new Vector3(Math.abs(axis.x) > 0.9 ? 0 : 1, Math.abs(axis.x) > 0.9 ? 1 : 0, 0)
      .cross(axis)
      .normalize();
    const v = new Vector3().crossVectors(axis, u);
    const ring = (p: Vector3, radius: number) => {
      const out: Point[] = [];
      for (let j = 0; j < 8; j++) {
        const angle = (j * Math.PI) / 4;
        out.push(
          p
            .clone()
            .addScaledVector(u, radius * Math.cos(angle))
            .addScaledVector(v, radius * Math.sin(angle))
            .toArray(),
        );
      }
      return out;
    };
    const start = ring(a, r),
      end = ring(b, tip);
    this.face(colour, ...end);
    for (let j = 0; j < 8; j++) {
      const n = (j + 1) % 8;
      this.face(colour, start[j]!, start[n]!, end[n]!, end[j]!);
    }
    this.face(colour, ...start.reverse());
  }
  mesh(material: MeshLambertMaterial) {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(this.vertices, 3));
    geometry.setAttribute('color', new Float32BufferAttribute(this.paint, 3));
    geometry.computeVertexNormals();
    return new Mesh(geometry, material);
  }
}

function divvy(material: MeshLambertMaterial) {
  const b = new Assembly();
  const tube: Point[] = [
    [0, 0.39, 0.04],
    [0, 0.42, -0.087],
    [0, 0.52, -0.204],
    [0, 0.72, -0.316],
    [0, 0.86, -0.36],
  ];
  for (let i = 1; i < tube.length; i++) b.rod(blue, tube[i - 1]!, tube[i]!, 0.054);
  b.rod(silver, [0, 0.36, 0.04], [0, 0.91, 0.17], 0.024);
  b.rod(blue, [0.088, 0.348, 0.5], [0.088, 0.332, 0.032], 0.046);
  for (const side of [-1, 1]) {
    const x = side * 0.044;
    for (let j = 0; j < 14; j++) {
      const edge = (n: number, r: number): Point => {
        const t = -0.49 + n * 0.166;
        return [x, 0.34 + r * Math.cos(t), 0.5 + r * Math.sin(t)];
      };
      b.face(blue, edge(j, 0.222), edge(j, 0.362), edge(j + 1, 0.362), edge(j + 1, 0.222));
      b.face(
        blue,
        edge(j, 0.362),
        edge(j + 1, 0.362),
        [-x, edge(j + 1, 0.362)[1], edge(j + 1, 0.362)[2]],
        [-x, edge(j, 0.362)[1], edge(j, 0.362)[2]],
      );
    }
    b.rod(silver, [side * 0.042, 0.34, -0.5], [side * 0.148, 0.79, -0.648], 0.013);
    b.rod(ink, [side * 0.14, 0.797, -0.742], [side * 0.17, 0.992, -0.75], 0.016);
    b.rod(ink, [side * 0.17, 0.992, -0.75], [side * 0.17, 0.992, -0.542], 0.016);
  }
  for (let i = 0; i < 10; i++)
    b.rod(ink, [(i - 4.5) * 0.031, 0.802, -0.74], [(i - 4.5) * 0.034, 0.98, -0.75], 0.008);
  for (let i = 0; i < 4; i++)
    b.rod(ink, [-0.17, 0.8 + 0.064 * i, -0.751], [0.17, 0.8 + 0.064 * i, -0.751], 0.011);
  b.box(ink, 0, 0.802, -0.645, 0.326, 0.025, 0.236);
  b.box(silver, 0, 0.782, -0.798, 0.103, 0.051, 0.147);
  b.box(white, 0, 0.929, -0.764, 0.128, 0.049, 0.018);
  b.box(red, 0, 0.693, 0.56, 0.077, 0.034, 0.034);
  return b.mesh(material);
}

function sailingBoat(material: MeshLambertMaterial) {
  const b = new Assembly();
  // Hull sections from the stem, in metres [station, half beam, sheer height].
  const sections: Point[] = [
    [-4, 0.021, 0.94],
    [-2.3, 1.01, 0.81],
    [0, 1.29, 0.716],
    [2.74, 1.064, 0.72],
    [3.8, 0.94, 0.81],
  ];
  for (let i = 1; i < sections.length; i++) {
    const [z, r, h] = sections[i - 1]!,
      [w, s, k] = sections[i]!;
    for (const side of [-1, 1]) {
      const a = side * r,
        d = side * s;
      b.face(white, [a * 0.7, -0.17, z], [a, h, z], [d, k, w], [d * 0.68, -0.17, w]);
      b.rod(blue, [a, h, z], [d, k, w], 0.085);
      b.rod(ink, [a * 0.92, h * 0.72, z], [d * 0.92, k * 0.72, w], 0.04);
    }
    b.face(white, [r, h, z], [-r, h, z], [-s, k, w], [s, k, w]);
  }
  b.box(white, 0, 0.35, 3.77, 1.81, 0.88, 0.096);
  b.box(ink, 0.41, 0.49, 3.96, 0.31, 0.56, 0.32);
  b.box(white, 0, 0.924, -0.63, 1.85, 0.479, 2.62);
  for (const side of [-1, 1]) {
    b.box(ink, side * 0.932, 1.03, -0.63, 0.036, 0.18, 1.88);
    b.rod(silver, [0, 10.51, -0.48], [side * 1.21, 0.73, 0.12], 0.016);
    // Seated crew shift their weight together with the hull.
    const z = 1.61 + 0.62 * side,
      x = -0.776;
    b.rod(ink, [x, 0.92, z], [x + 0.64, 0.79, z], 0.118);
    b.rod(side > 0 ? red : 0xffc72b, [x, 0.86, z], [x - 0.165, 1.46, z], 0.175, 0.224);
    b.rod(0x935134, [x - 0.162, 1.46, z], [x - 0.17, 1.72, z], 0.104, 0.128);
    b.rod(white, [x - 0.17, 1.68, z], [x - 0.17, 1.78, z], 0.158, 0.09);
  }
  b.rod(ink, [0, 0.7, -0.48], [0, 10.66, -0.48], 0.062, 0.036);
  b.rod(silver, [0, 9.3, -0.48], [0, 0.99, -3.91], 0.023);
  b.rod(silver, [0, 10.6, -0.48], [0, 0.79, 3.62], 0.019);
  b.rod(ink, [0, 1.91, -0.48], [0.77, 1.98, 2.87], 0.051);
  // Curved cross-sections under load. The jib has a sloping luff on the forestay.
  for (const main of [true, false]) {
    const cloth = (i: number, j: number): Point => {
      const u = i / 8,
        v = j / 12,
        chord = 1 - v * 0.983;
      return [
        chord * (u * (main ? 0.78 : 0.54) + 0.52 * Math.sin(u * Math.PI)),
        (main ? 2 : 1.22) + v * (main ? 8.49 : 7.92) + chord * u * 0.18,
        -0.46 + (main ? 3.34 * u : -3.29 + 2.85 * u) * chord,
      ];
    };
    for (let j = 0; j < 12; j++)
      for (let i = 0; i < 8; i++) {
        const c = main && j === 8 ? blue : main && j === 9 ? red : j === 1 ? 0xd1e5e6 : white;
        b.face(c, cloth(i, j), cloth(i + 1, j), cloth(i + 1, j + 1), cloth(i, j + 1));
        if (j % 3 === 1) b.rod(silver, cloth(i, j), cloth(i + 1, j), 0.017);
      }
  }
  return b.mesh(material);
}

function wake(material: MeshLambertMaterial) {
  const b = new Assembly();
  for (const s of [-1, 1])
    for (let j = 0; j < 5; j++) {
      const start = 1.02 + j * 0.41;
      b.face(
        j % 2 ? 0x86d0d2 : white,
        [s * start, 0.041 + j * 0.002, -2 + j],
        [s * (start + 0.28), 0.1, 0.47 + j],
        [s * (start + 1.32), 0.043, 7 + j],
      );
    }
  return b.mesh(material);
}

function wheel(material: MeshLambertMaterial) {
  const r = new Assembly();
  const cabin = new Assembly();
  for (const s of [-1, 1]) {
    const at = (i: number, d: number): Point => [
      d * Math.cos((i * Math.PI) / 21),
      d * Math.sin((i * Math.PI) / 21),
      1.83 * s,
    ];
    for (let i = 0; i < 42; i++) {
      r.rod(white, at(i, 26), at(i + 1, 26), 0.269);
      r.rod(white, at(i, 23.5), at(i + 1, 23.5), 0.13);
      r.rod(white, at(i, 26), at(i + 1, 23.5), 0.117);
      if (i % 2 === 0) r.rod(white, at(i, 1.42), at(i, 26), 0.171);
      if (s > 0) {
        const v = at(i, 26);
        r.rod(white, v, [v[0], v[1], -1.83], 0.143);
      }
    }
  }
  r.rod(white, [0, 0, -3.02], [0, 0, 3.02], 3.39);
  r.rod(0x0a3e81, [0, 0, -3.14], [0, 0, 3.14], 2.82);
  cabin.box(0x0f5094, 0, -1.42, 0, 2.26, 1.87, 2.72);
  cabin.box(ink, 0, -1.24, 0, 2.29, 1.02, 2.76);
  cabin.box(white, 0, -0.463, 0, 2.34, 0.158, 2.84);
  cabin.box(blue, 0, -0.23, 0, 0.27, 0.52, 0.34);
  return { rim: r.mesh(material), cabin: cabin.mesh(material) };
}

export class LakefrontFleet {
  readonly root = new Group();
  private readonly rigging = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  private readonly chalk = new MeshLambertMaterial({
    vertexColors: true,
    side: DoubleSide,
    fog: false,
  });
  private readonly models = {
    ...wheel(this.chalk),
    boat: sailingBoat(this.rigging),
    wake: wake(this.rigging),
    bike: divvy(this.rigging),
  };
  private readonly chairs = new InstancedMesh(this.models.cabin.geometry, this.chalk, 42);
  private readonly pivot = new Group();
  private readonly pin = new Object3D();
  private readonly boats = [0, 1, 2].map(() => {
    const group = new Group();
    const hull = this.models.boat.clone();
    group.add(hull, this.models.wake.clone());
    this.root.add(group);
    return { group, hull };
  });
  pierWheelTurn: number | null = null;
  sailingMetres: number | null = null;
  sailboatRoll: number | null = null;
  private readonly at: CoursePlace = { x: 0, y: 0, z: 0, heading: 0, pitch: 0 };
  constructor(
    private readonly course: Course,
    private readonly water: number,
  ) {
    this.chairs.name = 'Centennial Wheel cabins';
    this.pivot.add(this.models.rim, this.chairs);
    this.chairs.frustumCulled = false;
    this.pivot.position.set(10436, water + 34, -461);
    this.pivot.rotation.y = -1.36;
    this.root.add(this.pivot);
  }
  hireBike() {
    return this.models.bike.clone();
  }
  update(metres: number, time: number) {
    this.pivot.visible = metres > 6860;
    this.pierWheelTurn = null;
    if (this.pivot.visible) {
      const angle = (time * Math.PI) / 120;
      this.pierWheelTurn = angle;
      this.models.rim.rotation.z = angle;
      // Only the pin turns about the hub. Counter-rotation keeps each cabin upright.
      for (let j = 0; j < 42; j++) {
        const a = angle + (j * Math.PI) / 21;
        this.pin.position.set(26 * Math.cos(a), 26 * Math.sin(a), 0);
        this.pin.updateMatrix();
        this.chairs.setMatrixAt(j, this.pin.matrix);
      }
      this.chairs.instanceMatrix.needsUpdate = true;
    }
    this.sailingMetres = this.sailboatRoll = null;
    for (let i = 0; i < this.boats.length; i++) {
      const { group, hull } = this.boats[i]!;
      group.visible = metres > 1290 && metres < 2120;
      if (!group.visible) continue;
      // Stagger the boats on an oval course inside the two moles. No teleport on a tack.
      const a = time * 0.023 + (i * Math.PI * 2) / 3;
      const station = 1770 + 119 * Math.sin(a);
      const p = this.course.place(station, -67 - 7 * Math.cos(a), this.at);
      const heel = 0.151 * Math.cos(a) + 0.056 * Math.sin(time * 1.58 + i);
      group.position.set(p.x, this.water, p.z);
      group.rotation.y = p.heading + Math.atan2(-7 * Math.sin(a), 119 * Math.cos(a));
      hull.position.y = 0.063 * Math.sin(time * 2.51 + i);
      hull.rotation.set(0.016 * Math.sin(time * 1.42), 0, heel);
      if (i === 0) {
        this.sailingMetres = station;
        this.sailboatRoll = heel;
      }
    }
  }
  dispose() {
    this.root.clear();
    this.chairs.dispose();
    for (const m of Object.values(this.models)) m.geometry.dispose();
    this.rigging.dispose();
    this.chalk.dispose();
  }
}
