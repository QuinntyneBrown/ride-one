/** Wildlife, a visitor and the riverboat on the Black Canyon ride.
 * Rigid parts share a vertex-coloured draw. Only the flag deforms. */
import {
  BoxGeometry,
  BufferGeometry,
  PlaneGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshLambertMaterial,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Course } from './course';
import { canvasTexture } from './world-kit';

type Point = [number, number, number];
const UP = new Vector3(0, 1, 0);
class Model {
  private readonly parts: BufferGeometry[] = [];
  private add(geometry: BufferGeometry, tint: number) {
    const input = geometry.index ? geometry.toNonIndexed() : geometry;
    if (input !== geometry) geometry.dispose();
    input.deleteAttribute('uv');
    const count = input.getAttribute('position').count;
    const shade = new Color(tint),
      colours = new Float32Array(3 * count);
    for (let i = 0; i < count; i++) shade.toArray(colours, i * 3);
    input.setAttribute('color', new Float32BufferAttribute(colours, 3));
    this.parts.push(input);
  }
  oval(tint: number, centre: Point, radii: Point, turn = 0, bank = 0) {
    this.add(
      new SphereGeometry(1, 9, 6)
        .scale(...radii)
        .rotateZ(turn)
        .rotateX(bank)
        .translate(...centre),
      tint,
    );
  }
  rim(x: number, z: number, radius: number, girth: number, tint: number) {
    this.add(new TorusGeometry(radius, girth, 6, 24).translate(x, 0, z), tint);
  }
  quad(tint: number, a: Point, b: Point, c: Point, d: Point) {
    const surface = new BufferGeometry();
    surface.setAttribute(
      'position',
      new Float32BufferAttribute([...a, ...b, ...c, ...c, ...d, ...a], 3),
    );
    surface.computeVertexNormals();
    this.add(surface, tint);
  }
  block(tint: number, centre: Point, size: Point) {
    this.add(new BoxGeometry(...size).translate(...centre), tint);
  }
  beam(tint: number, a: Point, b: Point, r: number, end = r) {
    const start = new Vector3(...a),
      delta = new Vector3(...b).sub(start);
    const pole = new CylinderGeometry(end, r, delta.length(), 6);
    start.addScaledVector(delta, 0.5);
    pole.applyQuaternion(new Quaternion().setFromUnitVectors(UP, delta.normalize()));
    this.add(pole.translate(start.x, start.y, start.z), tint);
  }
  build(material: MeshLambertMaterial) {
    const geometry = mergeGeometries(this.parts);
    this.parts.forEach((p) => p.dispose());
    this.parts.length = 0;
    return new Mesh(geometry, material);
  }
}

const TAU = Math.PI * 2;

function branch(parent: Group, x = 0, y = 0, z = 0) {
  const joint = new Group();
  joint.position.set(x, y, z);
  parent.add(joint);
  return joint;
}

function creosote(paint: MeshLambertMaterial) {
  const m = new Model();
  for (let j = 0; j < 10; j++) {
    const a = j * 2.4,
      u = Math.cos(a),
      v = Math.sin(a),
      reach = 0.51 + 0.37 * Math.sin(a * 3);
    const knee: Point = [0.44 * reach * u, 0.54 + 0.09 * v, 0.44 * reach * v];
    m.beam(0x765036, [0, 0, 0], knee, 0.038, 0.019);
    for (const side of [-1, 1]) {
      const p: Point = [
        reach * u - 0.154 * v * side,
        1.86 - 0.84 * reach + 0.21 * side,
        reach * v + 0.154 * u * side,
      ];
      m.beam(0x947045, knee, p, 0.023, 0.012);
      for (let i = 1; i <= 5; i++) {
        const t = i / 5,
          sign = i % 2 ? -1 : 1,
          x = knee[0] * (1 - t) + p[0] * t,
          z = knee[2] * (1 - t) + p[2] * t,
          y = knee[1] * (1 - t) + p[1] * t;
        m.oval(
          sign > 0 ? 0x819329 : 0x4e751e,
          [x + 0.064 * sign, y, z],
          [0.137, 0.045, 0.067],
          0.57 * sign,
        );
      }
      // Five yellow petals around the amber centre of each flower.
      for (let k = 0; k < 5; k++) {
        const angle = (k * TAU) / 5,
          w = 0.061 * Math.sin(angle),
          h = 0.061 * Math.cos(angle);
        m.quad(
          0xffdb13,
          p,
          [p[0] + h, p[1] + w, p[2] - 0.024],
          [p[0] - 0.047 + w, p[1] + h, p[2] + w],
          [p[0], p[1] + w, p[2] + h],
        );
      }
      m.oval(0xffac00, p, [0.043, 0.039, 0.044]);
    }
  }
  return m.build(paint);
}

function sheep(root: Group, paint: MeshLambertMaterial) {
  const m = new Model(),
    coat = 0xb97d51,
    leg = 0xcb9969,
    cream = 0xffefd7;
  m.oval(0x64473a, [0, 0.006, 0], [0.93, 0.009, 0.324]);
  m.oval(coat, [0, 0.83, 0], [0.72, 0.407, 0.306]);
  m.oval(cream, [-0.582, 0.845, 0], [0.219, 0.266, 0.291]);
  m.oval(0x704131, [-0.726, 0.93, 0], [0.108, 0.192, 0.064], -0.38);
  for (const side of [-1, 1]) {
    for (const front of [true, false]) {
      const step = side * (front ? 0.082 : -0.11);
      const x = front ? 0.428 : -0.473,
        z = side * 0.169;
      const joint: Point = [x + step + (front ? 0.041 : -0.114), 0.347, z];
      m.oval(coat, [x, 0.758, z], [0.216, 0.32, 0.149], front ? 0.14 : -0.3);
      m.beam(leg, [x, 0.74, z], joint, 0.127, 0.052);
      m.beam(cream, joint, [x + step, 0.045, z], 0.056, 0.038);
      m.oval(0x392b26, [x + step + 0.025, 0.056, z], [0.087, 0.054, 0.055]);
    }
  }
  m.beam(coat, [0.4, 0.855, 0], [0.571, 1.195, 0], 0.28, 0.202);
  root.add(m.build(paint));
  const head = branch(root, 0.55, 1.112);
  m.oval(0x9e6040, [0.082, 0.16, 0], [0.29, 0.24, 0.229], 0.62);
  m.oval(0xbc8156, [0.319, 0.19, 0], [0.26, 0.164, 0.154], -0.32);
  m.oval(cream, [0.479, 0.118, 0], [0.148, 0.109, 0.147], -0.22);
  m.oval(0x211c19, [0.576, 0.139, 0], [0.071, 0.056, 0.12]);
  for (const side of [-1, 1]) {
    m.oval(0x211916, [0.303, 0.283, 0.138 * side], [0.036, 0.029, 0.029]);
    m.oval(leg, [-0.086, 0.286, 0.191 * side], [0.07, 0.056, 0.156], 0, -0.56 * side);
    // Each horn sweeps over the ear, curls toward the jaw and tapers outwards.
    const point = (t: number): Point => {
      const r = 0.27 - 0.124 * t,
        a = 0.58 + t * 5.38;
      return [-0.022 + r * Math.cos(a), 0.216 + r * Math.sin(a), side * (0.214 + 0.173 * t)];
    };
    for (let i = 0; i < 17; i++) {
      m.beam(
        i % 3 === 0 ? 0x785438 : 0x997243,
        point(i / 17),
        point((i + 1) / 17),
        0.119 - 0.0058 * i,
        0.118 - 0.0058 * i,
      );
    }
  }
  head.add(m.build(paint));
  return head;
}

function raven(root: Group, paint: MeshLambertMaterial) {
  const m = new Model(),
    ink = 0x191c29;
  m.oval(ink, [0, 0, 0], [0.32, 0.115, 0.124]);
  m.oval(0x222433, [0.239, 0.061, 0], [0.126, 0.109, 0.096]);
  m.beam(ink, [0.29, 0.053, 0], [0.468, 0.025, 0], 0.059, 0.01);
  for (const s of [-1, 1]) {
    m.oval(0x06080e, [0.282, 0.086, s * 0.081], [0.017, 0.017, 0.017]);
    m.quad(ink, [-0.12, 0, s * 0.041], [-0.48, 0.018, s * 0.18], [-0.637, 0, 0], [-0.151, 0, 0]);
  }
  root.add(m.build(paint));
  return [-1, 1].map((s) => {
    const wing = branch(root, 0, 0.044, s * 0.07);
    m.quad(
      ink,
      [0.187, 0, 0],
      [0.205, 0.095, s * 0.453],
      [-0.034, 0.053, s * 0.703],
      [-0.25, 0, 0],
    );
    for (let i = 0; i < 7; i++) {
      const u = 0.187 - i * 0.065;
      m.quad(
        i % 2 ? 0x171820 : 0x222739,
        [u, 0.086, s * 0.42],
        [u - 0.044, 0.012, s * (0.86 - i * 0.051)],
        [u - 0.114, -0.003, s * (0.84 - i * 0.051)],
        [u - 0.092, 0.082, s * 0.398],
      );
    }
    wing.add(m.build(paint));
    return wing;
  });
}

/** Walk along the flat crest. Integrate the stride by travelled metres. The
 * stance foot moves back relative to the pelvis as the visitor advances. */
class CrestWalk {
  readonly body = new Group();
  readonly pointing: Group;
  private readonly hips = branch(this.body);
  private readonly legs: { thigh: Group; shin: Group; shoe: Group }[] = [];
  private readonly freeArm: Group;
  private readonly place;
  station = 0;
  constructor(
    private readonly course: Course,
    paint: MeshLambertMaterial,
  ) {
    this.place = course.place(4920);
    const m = new Model(),
      skin = 0xca8b62,
      shade = 0x273141,
      shirt = 0xd4502a,
      bag = 0x206f75;
    m.oval(0x806f5e, [0, 0.005, 0.04], [0.42, 0.008, 0.284]);
    this.body.add(m.build(paint));
    for (const side of [-1, 1]) {
      const thigh = branch(this.hips, 0, 0, 0.107 * side);
      m.beam(shade, [0, 0, 0], [0, -0.38, 0], 0.108, 0.088);
      m.beam(skin, [0, -0.35, 0], [0, -0.447, 0], 0.074, 0.064);
      thigh.add(m.build(paint));
      const shin = branch(thigh, 0, -0.447);
      m.beam(skin, [0, 0.012, 0], [0, -0.447, 0], 0.072, 0.038);
      m.beam(0xf3ede1, [0, -0.45, 0], [0, -0.337, 0], 0.047, 0.053);
      shin.add(m.build(paint));
      const shoe = branch(shin, 0, -0.447);
      m.oval(0x303641, [0.05, -0.013, 0], [0.148, 0.061, 0.061]);
      m.block(0xeee6d3, [0.049, -0.068, 0], [0.252, 0.019, 0.109]);
      shoe.add(m.build(paint));
      this.legs.push({ thigh, shin, shoe });
    }
    m.oval(shade, [0, 0, 0], [0.164, 0.135, 0.195]);
    m.beam(shirt, [0, 0.035, 0], [0.024, 0.495, 0], 0.183, 0.222);
    m.beam(skin, [0.023, 0.445, 0], [0.049, 0.682, 0], 0.083);
    m.oval(skin, [0.068, 0.688, 0], [0.124, 0.156, 0.117]);
    m.oval(0x58362c, [0.008, 0.731, 0], [0.103, 0.134, 0.121]);
    m.oval(0x242938, [0.153, 0.712, 0], [0.049, 0.033, 0.113]);
    for (const side of [-1, 1]) {
      m.beam(shade, [0.063, 0.487, 0.18 * side], [-0.155, 0.445, 0.126 * side], 0.034);
      m.beam(shade, [0.063, 0.487, 0.18 * side], [0.055, 0.188, 0.168 * side], 0.027);
    }
    m.oval(bag, [-0.187, 0.303, 0], [0.131, 0.245, 0.176]);
    m.block(0x21494f, [-0.28, 0.241, 0], [0.097, 0.152, 0.202]);
    m.block(0xf1b952, [-0.335, 0.261, 0], [0.016, 0.027, 0.187]);
    m.beam(0xe2bd85, [0.05, 0.777, 0], [0.05, 0.804, 0], 0.251);
    m.beam(0x795637, [0.05, 0.8, 0], [0.05, 0.844, 0], 0.149);
    m.oval(0xf0d5ab, [0.05, 0.855, 0], [0.151, 0.086, 0.137]);
    this.hips.add(m.build(paint));
    this.pointing = branch(this.hips, 0.014, 0.442, 0.205);
    m.beam(shirt, [0, 0, 0], [0.19, 0, 0], 0.082, 0.071);
    m.beam(skin, [0.18, 0, 0], [0.368, 0, 0], 0.063, 0.041);
    m.beam(skin, [0.368, 0, 0], [0.667, 0.115, 0], 0.05, 0.033);
    m.oval(skin, [0.688, 0.129, 0], [0.071, 0.043, 0.049]);
    m.beam(skin, [0.692, 0.142, 0], [0.822, 0.186, 0], 0.021, 0.012);
    this.pointing.add(m.build(paint));
    this.freeArm = branch(this.hips, 0.014, 0.442, -0.205);
    m.beam(shirt, [0, 0, 0], [0, -0.2, 0], 0.088, 0.079);
    m.beam(skin, [0, -0.195, 0], [0, -0.354, 0], 0.059, 0.045);
    m.beam(skin, [0, -0.35, 0], [0.18, -0.569, 0], 0.051, 0.034);
    m.oval(skin, [0.193, -0.586, 0], [0.047, 0.077, 0.049]);
    this.freeArm.add(m.build(paint));
  }
  update(time: number) {
    // Ease the turn through the lake view instead of flipping by half a turn in one frame.
    const t = (time - 30) * 0.199;
    const forward = Math.tanh(5 * Math.cos(t));
    this.station = 4921 + 5.04 * Math.sin(t);
    const p = this.course.place(this.station, 5.72, this.place);
    this.body.position.set(p.x, p.y + 0.195, p.z);
    this.body.rotation.y = p.heading + Math.PI * 0.5 * forward;
    const step = (this.station - 4910) / 0.96;
    const bob = Math.sin(TAU * step);
    this.hips.position.y = 0.914 + 0.018 * bob * bob;
    for (const [index, leg] of this.legs.entries()) {
      const q = (step + index * 0.5) % 1;
      const lift = q > 0.5 ? 0.099 * Math.sin(TAU * (q - 0.5)) ** 2 : 0;
      const dx = forward * 0.24 * (q < 0.5 ? 1 - 4 * q : Math.cos(TAU * q));
      const drop = this.hips.position.y - 0.078 - lift;
      const bend = Math.acos(Math.min(1, Math.hypot(dx, drop) / 0.894));
      leg.thigh.rotation.z = Math.atan2(dx, drop) + bend;
      leg.shin.rotation.z = -2 * bend;
      leg.shoe.rotation.z = bend - Math.atan2(dx, drop);
    }
    this.freeArm.rotation.z = 0.26 * bob;
    this.pointing.rotation.y = -1.12;
    this.pointing.rotation.z = -0.72 + 0.84 * forward + 0.235 * Math.sin(1.91 * time);
  }
}

function starsAndStripes() {
  const pattern = canvasTexture(380, 200, (g) => {
    g.fillStyle = '#fff7df';
    g.fillRect(0, 0, 380, 200);
    g.fillStyle = '#bf222d';
    for (let i = 0; i < 13; i += 2) g.fillRect(0, (200 * i) / 13, 380, 200 / 13);
    g.fillStyle = '#173969';
    g.fillRect(0, 0, 152, 1400 / 13);
    g.fillStyle = '#fff7df';
    for (let row = 0; row < 9; row++)
      for (let col = 0; col < 6 - (row % 2); col++) {
        const x = ((col + 0.5 + (row % 2) * 0.5) * 152) / 6,
          y = ((row + 1) * 140) / 13;
        g.beginPath();
        for (let i = 0; i < 10; i++) {
          const r = i % 2 ? 1.94 : 4.67;
          g.lineTo(x + Math.sin((i * Math.PI) / 5) * r, y - Math.cos((i * Math.PI) / 5) * r);
        }
        g.fill();
      }
  });
  const cloth = new MeshLambertMaterial({ map: pattern, side: DoubleSide });
  return new Mesh(new PlaneGeometry(5.89, 3.1, 18, 6).translate(2.945, -1.55, 0), cloth);
}

function flutter(flag: ReturnType<typeof starsAndStripes>, t: number) {
  const position = flag.geometry.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    const u = (i % 19) / 18,
      v = Math.floor(i / 19) / 6;
    const wave = 4.12 * t - 8.2 * u + v;
    position.setXYZ(
      i,
      5.53 * u + 0.117 * u * Math.sin(wave),
      -3.1 * v + u * (0.227 * Math.sin(wave) - 0.436),
      u * (0.784 * Math.cos(wave) + 0.342 * Math.sin(1.47 * t)),
    );
  }
  position.needsUpdate = true;
  flag.geometry.computeVertexNormals();
}

function excursionBoat(vessel: Group, paint: MeshLambertMaterial) {
  const m = new Model();
  const ivory = 0xf8efdd,
    navy = 0x192b3b,
    ochre = 0xe29e3b,
    scarlet = 0xd52524;
  // Double-ended entries in the hull line set the bow rake. Leave a void aft for the wheel.
  for (const side of [-1, 1]) {
    const a: Point = [-15.6, -0.81, 3.5 * side],
      b: Point = [-15.9, 1.73, 4.81 * side];
    const c: Point = [12.1, 1.73, 4.81 * side],
      d: Point = [12.1, -0.81, 3.5 * side];
    m.quad(ivory, a, b, c, d);
    m.quad(ivory, c, d, [18.31, -0.81, 0], [20.88, 2.31, 0]);
    m.quad(ivory, c, [20.88, 2.31, 0], [16, 2.04, 0], [12.1, 1.73, 0]);
    m.quad(
      navy,
      [-15.8, 0.199, 4.11 * side],
      [12.11, 0.199, 4.11 * side],
      [12.11, 0.455, 4.29 * side],
      [-15.8, 0.455, 4.29 * side],
    );
    m.beam(ivory, [-14, 1.47, 3.8 * side], [-19.38, 2.47, 3.8 * side], 0.32);
    m.beam(scarlet, [20.9, 2.28, 0], [12, 1.84, 4.84 * side], 0.117);
    m.quad(
      0xdbe9df,
      [18.85, 0.069, 0.24 * side],
      [16, 0.099, 2.72 * side],
      [-26, 0.123, 7.83 * side],
      [-17.7, 0.081, 6.59 * side],
    );
  }
  m.block(ivory, [-15.76, 0.66, 0], [0.36, 2.24, 9.32]);
  for (const level of [0, 1]) {
    const y = 1.71 + 3.11 * level;
    m.block(ivory, [-1.61, y, 0], [28.16, 0.36, 9.69]);
    m.block(scarlet, [-1.61, y + 0.16, 0], [28.32, 0.145, 9.74]);
    m.block(ivory, [-1.2, y + 0.36, 0], [24.57, 2.78, 7.86]);
    m.block(navy, [-1.2, y + 1.35, 0], [24.67, 1.31, 7.93]);
    for (const s of [-1, 1]) {
      for (let j = 0; j < 14; j++) {
        m.block(ivory, [-13.41 + 1.875 * j, y + 1.98, 3.99 * s], [0.149, 1.41, 0.185]);
        m.beam(
          ivory,
          [-13.41 + 1.875 * j, y + 0.36, 4.69 * s],
          [-13.41 + 1.875 * j, y + 3.19, 4.69 * s],
          0.083,
        );
      }
      for (const h of [0.91, 1.38])
        m.beam(ochre, [-15.61, y + h, 4.72 * s], [12.37, y + h, 4.72 * s], 0.074);
    }
  }
  m.block(ivory, [-1.56, 8.01, 0], [28.31, 0.56, 9.82]);
  m.block(ochre, [-1.56, 8.31, 0], [28.36, 0.154, 9.91]);
  m.block(ivory, [5.46, 9.72, 0], [6.42, 2.51, 5.51]);
  m.block(navy, [5.46, 10.21, 0], [6.46, 1.28, 5.57]);
  m.block(ivory, [5.46, 11.19, 0], [7.25, 0.44, 6.16]);
  for (const s of [-1, 1]) {
    const z = s * 3.42;
    m.beam(navy, [1, 8.17, z], [1, 14.18, z], 0.657, 0.579);
    m.beam(ochre, [1, 12.7, z], [1, 12.99, z], 0.688);
    m.beam(navy, [1, 13.33, z], [1, 14.69, z], 0.712, 0.932);
    for (let j = 0; j < 7; j++) {
      const angle = (TAU * j) / 7;
      m.beam(
        0x202535,
        [1 + 0.86 * Math.cos(angle), 14.41, z + 0.86 * Math.sin(angle)],
        [1 + Math.cos(angle), 15.13, z + Math.sin(angle)],
        0.104,
      );
    }
    for (let j = 0; j < 18; j++)
      m.beam(
        ivory,
        [-15.45 + 1.62 * j, 8.17, s * 4.72],
        [-15.45 + 1.62 * j, 9.43, s * 4.72],
        0.071,
      );
    m.beam(ochre, [-15.5, 9.44, s * 4.72], [12.38, 9.44, s * 4.72], 0.088);
    m.oval(0xe1e8df, [-22.12, 0.112, s * 2.53], [6.55, 0.173, 1.91]);
    m.oval(0xb7d1d1, [-26.13, 0.073, s * 2.24], [6.98, 0.149, 0.922]);
  }
  vessel.add(m.build(paint));
  const wheel = branch(vessel, -19.42, 2.47);
  for (const z of [-3.21, 0, 3.21]) {
    m.rim(0, z, 2.94, 0.17, scarlet);
    m.rim(0, z, 1.138, 0.132, scarlet);
    for (let i = 0; i < 12; i++) {
      const a = (TAU * i) / 12;
      m.beam(scarlet, [0, 0, z], [3.19 * Math.cos(a), 3.19 * Math.sin(a), z], 0.126);
    }
  }
  for (let i = 0; i < 12; i++) {
    const a = (TAU * i) / 12,
      x = Math.cos(a),
      y = Math.sin(a);
    m.quad(
      0xf42d27,
      [2.79 * x, 2.79 * y, -3.51],
      [3.62 * x, 3.62 * y, -3.51],
      [3.62 * x, 3.62 * y, 3.51],
      [2.79 * x, 2.79 * y, 3.51],
    );
  }
  m.beam(navy, [0, 0, -4.12], [0, 0, 4.12], 0.286);
  wheel.add(m.build(paint));
  return wheel;
}

export class CanyonLife {
  readonly group = new Group();
  private readonly paint = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  readonly creosoteBend = creosote(this.paint);
  private readonly ram = new Group();
  readonly ramLook = sheep(this.ram, this.paint);
  private readonly flight = new Group();
  private readonly bird = branch(this.flight);
  private readonly wings = raven(this.bird, this.paint);
  readonly ravenWing = this.wings[0]!;
  private readonly walk: CrestWalk;
  readonly visitor: Group;
  readonly visitorPoint: Group;
  readonly plazaFold = starsAndStripes();
  private readonly vessel = new Group();
  readonly sternwheel = excursionBoat(this.vessel, this.paint);
  private readonly start;

  constructor(course: Course) {
    const place = (part: Group | Mesh, d: number, lane: number, base: number, yaw = 0) => {
      const p = course.place(d, lane);
      part.position.set(p.x, p.y + base, p.z);
      part.rotation.y = p.heading + Math.PI / 2 + yaw;
      this.group.add(part);
    };
    place(this.creosoteBend, 94, 6.7, -0.271);
    place(this.ram, 2328, 7.4, 3.48, 1.756);
    this.ram.scale.setScalar(1.12);
    place(this.flight, 4365, -8.18, 4.54);
    place(this.plazaFold, 5146, -15.5, 16.42, -Math.PI / 2);
    this.paint.color.setScalar(1.37);
    this.plazaFold.material.color.setScalar(1.36);
    this.walk = new CrestWalk(course, this.paint);
    this.visitor = this.walk.body;
    this.visitorPoint = this.walk.pointing;
    this.start = course.place(10850, 165);
    this.group.add(this.visitor, this.vessel);
  }
  update(time: number, metres: number) {
    this.creosoteBend.visible = metres < 176;
    this.ram.visible = Math.abs(metres - 2328) < 222;
    this.flight.visible = Math.abs(metres - 4365) < 198;
    this.visitor.visible = Math.abs(metres - 4921) < 259;
    this.plazaFold.visible = Math.abs(metres - 5146) < 466;
    this.vessel.visible = Math.abs(metres - 10850) < 1300;
    if (this.creosoteBend.visible) {
      this.creosoteBend.rotation.x = 0.102 * Math.sin(2.52 * time) + 0.038 * Math.sin(5.4 * time);
      this.creosoteBend.rotation.z = 0.071 * Math.cos(1.94 * time);
    }
    if (this.ram.visible) {
      this.ramLook.rotation.y = 0.52 * Math.sin(time * 1.32);
      this.ramLook.rotation.z = 0.156 + 0.224 * Math.cos(time * 1.6);
    }
    if (this.flight.visible) {
      // Glide in an oval over the canyon. The head follows the tangent.
      const arc = 0.59 + ((time - 30) * TAU) / 10;
      this.bird.position.set(
        -9 * Math.cos(arc),
        0.335 * Math.cos(arc * 1.73),
        3.69 * Math.sin(arc),
      );
      this.bird.rotation.set(
        0.34 + 0.15 * Math.cos(arc * 2),
        Math.atan2(-3.69 * Math.cos(arc), 9 * Math.sin(arc)),
        0.087 * Math.sin(arc),
        'YXZ',
      );
      const beat = 0.19 + 0.42 * Math.sin(time * 9.67) * (0.545 + 0.455 * Math.cos(time * 1.81));
      this.ravenWing.rotation.x = beat;
      this.wings[1]!.rotation.x = -beat;
    }
    if (this.visitor.visible) this.walk.update(time);
    if (this.plazaFold.visible) flutter(this.plazaFold, time);
    if (this.vessel.visible) {
      // Integrate constant forward speed along a circle within the open basin.
      const initial = -2.5,
        angle = initial + 0.026 * (time - 30);
      this.vessel.position.set(
        this.start.x + 52 * (Math.sin(angle) - Math.sin(initial)),
        341.96,
        this.start.z + 52 * (Math.cos(angle) - Math.cos(initial)),
      );
      this.vessel.rotation.y = angle;
      this.sternwheel.rotation.z = -0.61 * time;
    }
  }
  report() {
    return {
      creosoteBend: this.creosoteBend.visible ? this.creosoteBend.rotation.x : null,
      ramLook: this.ram.visible ? this.ramLook.rotation.y : null,
      ravenWing: this.flight.visible ? this.ravenWing.rotation.x : null,
      visitorPoint: this.visitor.visible ? this.visitorPoint.rotation.z : null,
      visitorMetres: this.visitor.visible ? this.walk.station : null,
      plazaFold: this.plazaFold.visible
        ? this.plazaFold.geometry.getAttribute('position').getZ(18)
        : null,
      sternwheel: this.vessel.visible ? this.sternwheel.rotation.z : null,
    };
  }
  dispose() {
    this.group.traverse((node) => {
      if (node instanceof Mesh) node.geometry.dispose();
    });
    this.plazaFold.material.map?.dispose();
    this.plazaFold.material.dispose();
    this.paint.dispose();
    this.group.removeFromParent();
  }
}
