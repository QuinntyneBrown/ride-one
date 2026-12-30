import {
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  type Texture,
} from 'three/webgpu';
import type { Course } from './course';
import { OutbackModel } from './lasseter-model';

const steel = 0xb6bfc4,
  white = 0xfbf6df,
  tyre = 0x231f1d,
  dark = 0x373330;
const glass = 0x244250,
  amber = 0xff910e;
const sides = [-1, 1] as const;
const radius = 0.526;
const primeAxles = [-2.72, 1.69, 2.93];
const rear = [3.17, 4.4, 5.63];
const withDolly = [-5.56, -4.33, ...rear];

// Vehicle X points to the back of the train, increasing along the course.
// The axle runs parallel to Z. Only the exposed hub details turn, keeping the
// large frame, tyre and grille batches static throughout the encounter.
function axle(body: OutbackModel, x: number, steer: boolean) {
  body.cylinder(dark, x, radius, 0, 0.14, 2.31);
  for (const s of sides) {
    body.cylinder(tyre, x, radius, 1.087 * s, radius, 0.306);
    if (!steer) body.cylinder(tyre, x, radius, 0.759 * s, radius, 0.31);
    body.cylinder(steel, x, radius, 1.238 * s, 0.339, 0.034);
    body.cylinder(dark, x, radius, 1.263 * s, 0.27, 0.025);
    body.cylinder(steel, x, radius, 1.292 * s, 0.153, 0.064);
  }
}

function primeMover(m: OutbackModel) {
  const red = 0xb73316;
  m.shape(dark, 0, 0.885, 0, 7.56, 0.47, 2.08);
  m.shape(white, -2.65, 1.76, 0, 2.96, 1.25, 1.68);
  m.shape(white, -0.44, 2.2, 0, 1.75, 2.73, 2.31);
  m.shape(white, 0.88, 2.62, 0, 1.19, 2.84, 2.41);
  m.shape(white, 0.51, 3.62, 0, 1.93, 0.83, 2.38, 0, true);
  m.shape(glass, -1.34, 2.89, 0, 0.093, 0.94, 2.17, -0.138);
  m.shape(steel, -1.41, 2.88, 0, 0.095, 0.99, 0.048, -0.138);
  m.shape(white, -1.51, 3.43, 0, 0.65, 0.113, 2.47, -0.116);
  for (let j = -3; j <= 3; j++) m.shape(amber, -1.67, 3.54, 0.33 * j, 0.119, 0.088, 0.11, 0, true);
  m.shape(steel, -4.127, 1.684, 0, 0.128, 1.69, 1.54);
  m.shape(tyre, -4.205, 1.693, 0, 0.053, 1.49, 1.37);
  for (let j = -9; j <= 9; j++) m.shape(steel, -4.238, 1.686, 0.071 * j, 0.032, 1.42, 0.025);
  for (const s of sides) {
    m.shape(glass, -0.53, 2.886, 1.166 * s, 1.15, 0.91, 0.042);
    m.shape(dark, 0.837, 3.117, 1.214 * s, 0.711, 0.516, 0.031);
    m.shape(red, -0.31, 1.91, 1.17 * s, 1.99, 0.147, 0.047);
    m.shape(steel, -0.84, 2.26, 1.186 * s, 0.23, 0.053, 0.052);
    // Stack, heat shield, outward elbow, mirror arms and cab steps.
    m.bone(steel, 0.148, 0.218, 1.249, 1.305 * s, 0.218, 4.013, 1.305 * s);
    m.bone(steel, 0.136, 0.218, 4.013, 1.305 * s, 0.218, 4.179, 1.441 * s);
    m.shape(steel, 0.218, 1.993, 1.286 * s, 0.252, 1.531, 0.222, 0, true);
    m.shape(dark, -1.074, 2.916, 1.442 * s, 0.169, 0.48, 0.206, 0, true);
    for (const y of [2.72, 3.08]) m.bone(steel, 0.041, -1.14, y, 1.12 * s, -1.074, y, 1.442 * s);
    m.shape(red, 0.354, 0.78, 1.076 * s, 1.92, 0.62, 0.51, 0, true);
    for (const x of [-0.15, 0.88]) m.shape(steel, x, 0.78, s * 1.217, 0.073, 0.59, 0.148);
    for (let i = 0; i < 3; i++)
      m.shape(steel, -1.18, 0.5 + i * 0.28, (1.158 - 0.045 * i) * s, 1.014, 0.093, 0.304);
    m.shape(white, -2.78, 1.27, 0.994 * s, 2.57, 0.55, 0.497, 0, true);
    m.shape(steel, -3.927, 1.189, 0.993 * s, 0.35, 0.482, 0.5);
    m.shape(0xfff7bf, -4.12, 1.25, 1.027 * s, 0.11, 0.18, 0.324);
    m.shape(amber, -4.163, 1.04, 1.055 * s, 0.077, 0.071, 0.256);
    m.shape(tyre, 3.56, 0.545, 1.026 * s, 0.045, 0.774, 0.45);
  }
  // Chrome guard, three circular driving lamps and split amber plates.
  m.shape(steel, -4.38, 0.604, 0, 0.284, 0.414, 2.516);
  for (const z of [-1.124, -0.682, 0.682, 1.124])
    m.bone(steel, 0.087, -4.51, 0.75, z, -4.36, 1.918, z);
  for (const y of [0.881, 1.45, 1.894]) m.shape(steel, -4.477, y, 0, 0.096, 0.083, 2.516);
  for (let j = -1; j <= 1; j++) {
    m.shape(dark, -4.46, 1.162, 0.408 * j, 0.214, 0.416, 0.416, 0, true);
    m.shape(0xffedc6, -4.558, 1.168, 0.408 * j, 0.079, 0.35, 0.35, 0, true);
  }
  m.shape(0xce7c27, -4.532, 0.6, 0, 0.021, 0.179, 0.357);
  for (const x of primeAxles) axle(m, x, x < 0);
}

function stockCrate(m: OutbackModel, index: number) {
  const rust = [0x9e4526, 0xb66538, 0x85381f][index]!;
  m.shape(dark, 0, 0.948, 0, 12.81, 0.419, 1.268);
  m.shape(rust, 0, 1.22, 0, 12.907, 0.17, 2.492);
  m.shape(0x574137, 0, 2.523, 0, 12.644, 2.4, 1.964);
  m.shape(0x8b785e, 0, 3.994, 0, 12.95, 0.085, 2.509);
  for (const s of sides) {
    for (let j = 0; j < 12; j++) {
      const y = 1.405 + 0.226 * j;
      m.shape(
        j % 6 === 0 ? rust : 0xb8754f,
        0,
        y,
        s * 1.19,
        12.938,
        j % 6 === 0 ? 0.218 : 0.088,
        0.094,
      );
      m.shape(rust, s * 6.401, y, 0, 0.083, 0.099, 2.427);
    }
    for (let j = 0; j <= 16; j++) {
      const x = j * 0.8 - 6.4;
      m.shape(rust, x, 2.595, s * 1.244, j % 4 === 0 ? 0.128 : 0.066, 2.884, 0.073);
      if (j % 2 === 1)
        m.shape(j % 4 === 1 ? amber : white, x, 1.264, s * 1.256, 0.39, 0.063, 0.037);
    }
    for (let j = -2; j <= 2; j++) m.shape(0x633520, s * 6.455, 2.63, 0.55 * j, 0.075, 2.733, 0.061);
    for (const x of [-4.8, -1.6, 1.6, 4.8])
      m.bone(rust, 0.075, x - 0.775, 1.518, s * 1.286, x + 0.775, 3.993, s * 1.286);
    m.shape(tyre, 6.223, 0.577, s * 0.96, 0.083, 0.849, 0.687);
    m.shape(0xc62013, 6.405, 1.11, s * 1.023, 0.166, 0.179, 0.332);
    if (index > 0) m.bone(dark, 0.17, -5.884, 0.783, s * 0.74, -8.643, 0.756, 0);
  }
  if (index > 0) m.shape(dark, -4.98, 0.837, 0, 2.76, 0.312, 1.73);
  for (const x of index ? withDolly : rear) axle(m, x, false);
}

class Section extends OutbackModel {
  private readonly hubs = new OutbackModel(96, 0);
  private readonly axles: number[];
  constructor(
    readonly offset: number,
    index: number,
  ) {
    super(170, 30, 61);
    this.axles = index < 0 ? primeAxles : index === 0 ? rear : withDolly;
    if (index < 0) primeMover(this);
    else stockCrate(this, index);
    this.add(this.hubs);
    this.flush();
  }
  turn(angle: number) {
    this.hubs.clearParts();
    for (const x of this.axles)
      for (const side of sides) {
        for (let j = 0; j < 6; j++) {
          const a = angle + (j * Math.PI) / 3;
          this.hubs.shape(
            j ? steel : amber,
            x + 0.204 * Math.cos(a),
            radius + 0.204 * Math.sin(a),
            1.291 * side,
            0.183,
            0.049,
            0.029,
            a,
          );
        }
      }
    this.hubs.flush();
  }
  override dispose() {
    this.hubs.dispose();
    super.dispose();
  }
}

export class StockTrain extends Group {
  private readonly sections = [
    new Section(0, -1),
    new Section(9.42, 0),
    new Section(24.52, 1),
    new Section(39.62, 2),
  ];
  private readonly boards: Mesh<PlaneGeometry, MeshBasicMaterial>[] = [];
  private readonly ink: MeshBasicMaterial;
  private readonly shade: MeshBasicMaterial;
  private readonly ground = new PlaneGeometry(1, 1);

  constructor(signs: Texture, shade: Texture) {
    super();
    this.add(...this.sections);
    this.ink = new MeshBasicMaterial({ map: signs, side: DoubleSide });
    this.shade = new MeshBasicMaterial({
      map: shade,
      transparent: true,
      depthWrite: false,
      opacity: 0.88,
    });
    for (const section of this.sections) {
      const m = new Mesh(this.ground, this.shade);
      m.rotation.x = -Math.PI / 2;
      m.scale.set(section.offset ? 16.8 : 10.5, 3.85, 1);
      m.position.set(0, 0.038, 0);
      section.add(m);
    }
    for (const rear of [false, true])
      for (const s of sides) {
        const tile = s > 0 !== rear ? 23 : 9;
        const plane = new PlaneGeometry(0.943, 0.307);
        const uv = plane.attributes['uv']!;
        for (let j = 0; j < uv.count; j++)
          uv.setXY(
            j,
            ((tile % 4) + 0.014 + 0.972 * uv.getX(j)) / 4,
            (Math.floor(tile / 4) + 0.988 - 0.976 * uv.getY(j)) / 6,
          );
        const board = new Mesh(plane, this.ink);
        board.rotation.y = rear ? Math.PI / 2 : -Math.PI / 2;
        board.position.set(rear ? 6.529 : -4.538, rear ? 1.666 : 0.613, 0.689 * s);
        this.boards.push(board);
        this.sections[rear ? 3 : 0]!.add(board);
      }
  }
  drive(course: Course, distance: number) {
    const roll = -distance / radius;
    for (const section of this.sections) {
      section.place(course, distance + section.offset, 1.78, 0.04, true);
      section.turn(roll);
    }
    return roll;
  }
  override dispose() {
    for (const section of this.sections) section.dispose();
    for (const board of this.boards) board.geometry.dispose();
    this.ink.dispose();
    this.shade.dispose();
    this.ground.dispose();
  }
}
