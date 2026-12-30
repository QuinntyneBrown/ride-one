/** The figures on Desert View Drive move with the ride clock. Merge the rigid
 * parts of each moving joint so the phone, map and feathers cost one draw each. */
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
  MeshBasicMaterial,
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
  tyre(x: number, y: number, radius: number, tint: number) {
    this.add(new TorusGeometry(radius, 0.023, 5, 22).translate(x, y, 0), tint);
  }
  wheel(tint: number, x: number, r: number, width: number) {
    this.add(new CylinderGeometry(r, r, width, 24).rotateZ(Math.PI / 2).translate(x, 0, 0), tint);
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

const dark = 0x202935,
  cream = 0xebeadd,
  spruce = 0x135643,
  chrome = 0xbbbcb2;

function bicycle(paint: MeshLambertMaterial, tint: number) {
  const m = new Model(),
    seat: Point = [0.23, 0.6, 0],
    crank: Point = [0.11, 0.26, 0],
    fork: Point = [-0.35, 0.59, 0];
  for (const x of [-0.51, 0.51]) {
    m.tyre(x, 0.32, 0.3, dark);
    m.beam(chrome, [x - 0.025, 0.32, 0], [x + 0.025, 0.32, 0], 0.04);
    for (let i = 0; i < 10; i++) {
      const a = (TAU * i) / 10;
      m.beam(chrome, [x, 0.32, 0], [x + 0.29 * Math.cos(a), 0.32 + 0.29 * Math.sin(a), 0], 0.006);
    }
  }
  m.beam(tint, crank, seat, 0.026);
  m.beam(tint, fork, seat, 0.024);
  m.beam(tint, crank, fork, 0.029);
  for (const a of [seat, crank]) m.beam(tint, a, [0.51, 0.32, 0], 0.019);
  m.beam(chrome, seat, [0.31, 0.84, 0], 0.018);
  m.oval(dark, [0.31, 0.845, 0], [0.122, 0.036, 0.081]);
  m.beam(dark, [-0.51, 0.32, 0], [-0.295, 0.771, 0], 0.023);
  m.beam(chrome, [-0.295, 0.771, 0], [-0.47, 0.79, 0], 0.018);
  m.beam(dark, [-0.47, 0.79, -0.18], [-0.47, 0.79, 0.18], 0.021);
  return m.build(paint);
}

function chassis(paint: MeshLambertMaterial) {
  const m = new Model();
  // Narrower floor behind the wheels. The forward steps sit in the open bay.
  m.block(cream, [0, 1.77, 0.635], [2.49, 1.915, 8.17]);
  m.block(cream, [-0.47, 0.827, -4.014], [1.55, 0.594, 1.12]);
  m.block(cream, [0, 2.729, -3.982], [2.49, 0.266, 1.2]);
  m.block(cream, [0, 2.829, 0], [2.556, 0.219, 9.47]);
  m.block(cream, [0, 3.071, 0.27], [2.08, 0.306, 6.58]);
  m.block(chrome, [0, 3.226, 0.27], [1.98, 0.037, 5.83]);
  m.block(spruce, [0, 0.678, 0.634], [2.47, 0.485, 8.172]);
  for (let i = 0; i < 4; i++) {
    const x = 1.1 - i * 0.29,
      y = 0.38 + i * 0.14;
    m.block(dark, [x, y, -4.015], [0.295, 0.13, 1.144]);
    m.block(0xeeb638, [x + 0.119, y + 0.057, -4.015], [0.057, 0.025, 1.1]);
  }
  m.block(0x35484e, [0.149, 1.698, -4.021], [0.088, 1.7, 1.12]);
  for (const side of [-1, 1]) {
    m.block(dark, [side * 0.969, 2.885, 0], [0.28, 0.101, 9.46]);
    m.block(chrome, [side * 1.047, 3.074, 0.09], [0.016, 0.1, 5.06]);
    m.block(spruce, [side * 1.249, 1.11, 0.624], [0.021, 0.316, 8.09]);
    m.block(0xd09a40, [side * 1.25, 1.32, 0.624], [0.022, 0.052, 8.09]);
    for (let i = 0; i < 8; i++) {
      const z = -2.948 + i * 1.009;
      m.block(dark, [side * 1.253, 2.067, z], [0.024, 1.054, 0.968]);
      m.block(i % 3 === 1 ? 0x59777d : 0x3a5862, [side * 1.266, 2.177, z], [0.014, 0.698, 0.912]);
      m.block(0x7d9999, [side * 1.266, 2.519, z], [0.017, 0.034, 0.91]);
    }
    m.block(0xfbc03a, [side * 1.26, 0.764, 0.42], [0.028, 0.085, 0.219]);
    m.beam(dark, [side * 1.18, 2.51, -4.6], [side * 1.52, 2.41, -4.75], 0.031);
    m.block(dark, [side * 1.484, 2.253, -4.765], [0.21, 0.32, 0.112]);
    for (const z of [-4.7, 4.724]) {
      const end = Math.sign(z);
      if (side === 1) m.block(cream, [0, 1.479, z], [2.515, 2.142, 0.17]);
      if (side === 1) m.block(spruce, [0, 0.888, z + end * 0.101], [2.516, 0.65, 0.09]);
      if (side === 1) m.block(dark, [0, 0.532, z + end * 0.133], [2.592, 0.206, 0.16]);
      if (side === 1) m.block(dark, [0, 1.994, z + end * 0.104], [2.373, 1.456, 0.084]);
      m.block(0x37545f, [side * 0.587, 1.924, z + end * 0.163], [1.116, 1.105, 0.021]);
      m.block(0x718c93, [side * 0.587, 2.394, z + end * 0.175], [1.114, 0.09, 0.012]);
      m.block(0xe89127, [side * 1.064, 2.882, z + end * 0.038], [0.157, 0.052, 0.052]);
      m.block(
        end < 0 ? 0xffebc4 : 0xd53828,
        [side * 1.013, 1.01, z + end * 0.153],
        [0.299, 0.165, 0.085],
      );
      m.block(0xec7c2c, [side * 1.053, 0.831, z + end * 0.148], [0.209, 0.115, 0.084]);
    }
    m.beam(dark, [side * 0.265, 1.397, -4.888], [side * 0.915, 1.64, -4.888], 0.019);
    m.beam(chrome, [side * 0.736, 0.506, -4.781], [side * 0.736, 0.562, -5.37], 0.034);
    m.beam(dark, [side * 0.736, 0.56, -5.15], [side * 0.736, 1.028, -5.204], 0.026);
    for (const z of [-5.024, -5.382]) {
      if (side === 1) m.block(chrome, [0, 0.566, z], [1.766, 0.051, 0.102]);
      for (const x of [-0.54, 0.54]) m.block(dark, [x, 0.61, z], [0.328, 0.038, 0.115]);
    }
  }
  m.block(cream, [-1.205, 1.678, -4.024], [0.095, 2.104, 1.202]);
  m.block(dark, [-1.268, 2.004, -4.024], [0.045, 1.114, 1.041]);
  return m.build(paint);
}

function wheels(paint: MeshLambertMaterial) {
  const m = new Model();
  m.wheel(dark, 0, 0.49, 0.23);
  m.wheel(0x777b7a, 0, 0.302, 0.242);
  m.wheel(chrome, 0, 0.258, 0.26);
  m.wheel(dark, 0, 0.115, 0.279);
  for (let i = 0; i < 7; i++) {
    const a = (i * TAU) / 7;
    m.beam(
      dark,
      [-0.137, 0.204 * Math.cos(a), 0.204 * Math.sin(a)],
      [0.137, 0.204 * Math.cos(a), 0.204 * Math.sin(a)],
      0.029,
    );
  }
  return m.build(paint);
}

function doors(parent: Group, paint: MeshLambertMaterial) {
  const hinges = branch(parent, 1.244, 0, -4.025);
  const panel = new Model();
  panel.block(dark, [0, 1.56, 0], [0.049, 2.244, 0.281]);
  panel.block(0x496875, [0, 2.071, 0], [0.064, 1.02, 0.213]);
  panel.block(0x365059, [0, 1.004, 0], [0.064, 0.78, 0.213]);
  panel.block(0xd1ac52, [0, 1.489, 0], [0.071, 0.071, 0.259]);
  const part = panel.build(paint);
  const panels = [-1, 1].map((side) => {
    const a = branch(hinges, 0, 0, 0.571 * side),
      b = branch(a, 0, 0, -0.289 * side);
    for (const group of [a, b]) {
      const leaf = part.clone();
      leaf.position.z = -side * 0.1445;
      group.add(leaf);
    }
    return { a, b, side };
  });
  return { hinges, panels };
}

/** The Orange Route stop and the turning shuttle use the same chassis. +X is
 * the driver's right, -Z the direction of travel, Y=0 the bottom of a tyre. */
function shuttles(root: Group, course: Course, paint: MeshLambertMaterial) {
  const shell = chassis(paint),
    tyre = wheels(paint);
  const bikes = [bicycle(paint, 0xc53029), bicycle(paint, 0x236583)];
  const boardGeometry = new PlaneGeometry(1.885, 0.312);
  const materials: MeshBasicMaterial[] = [];
  function coach(name: string, label: string) {
    const bus = branch(root);
    bus.name = name;
    bus.add(shell.clone());
    const wheels: Mesh[] = [];
    for (const side of [-1, 1])
      for (const z of [-2.83, 2.72]) {
        const wheel = tyre.clone();
        wheel.position.set(1.19 * side, 0.49, z);
        bus.add(wheel);
        wheels.push(wheel);
      }
    bikes.forEach((item, i) => {
      const bike = item.clone();
      bike.position.set(0, 0.611, -5.027 - i * 0.353);
      if (i) bike.rotation.y = Math.PI;
      bus.add(bike);
    });
    const placard = canvasTexture(512, 88, (g) => {
      g.fillStyle = '#142423';
      g.fillRect(0, 0, 512, 88);
      g.fillStyle = '#ffc244';
      g.font = 'bold 51px monospace';
      g.textAlign = 'center';
      g.fillText(label, 256, 64);
    });
    const material = new MeshBasicMaterial({ map: placard });
    materials.push(material);
    const sign = new Mesh(boardGeometry, material);
    sign.position.set(0, 2.608, -4.899);
    sign.rotation.y = Math.PI;
    bus.add(sign);
    return { bus, wheels, door: doors(bus, paint) };
  }
  const stopped = coach('KaibabShuttle', 'KAIBAB RIM'),
    turning = coach('NavajoShuttle', 'DESERT VIEW');
  const p = course.place(98.3, 7.68);
  stopped.bus.position.set(p.x, p.y + 0.018, p.z);
  stopped.bus.rotation.set(-Math.atan(34 / 1050), p.heading + Math.PI, 0, 'YXZ');
  const centre = course.place(10163, 23.65);
  const sin = Math.sin(centre.heading),
    cos = Math.cos(centre.heading);
  // Each wheel has its own track on the elliptical turnout. Integrate
  // distance once per lap so the wheels keep rolling through a seek.
  const n = 1024;
  const tracks = turning.wheels.map((wheel) => {
    const { x, z } = wheel.position;
    const length = [0];
    for (let i = 0; i < n; i++) {
      const a = (TAU * (i + 0.5)) / n;
      const path = Math.hypot(21 * Math.sin(a), 15 * Math.cos(a));
      // Change in the shuttle heading per radian around the ellipse.
      const yaw = -(21 * 15) / (path * path);
      const rate = Math.hypot(path - x * yaw, z * yaw);
      length.push(length[i]! + (TAU / n) * rate);
    }
    return { wheel, x, z, length };
  });
  return {
    stopped,
    turning,
    update(t: number, metres: number) {
      stopped.bus.visible = Math.abs(metres - 98) < 296;
      turning.bus.visible = Math.abs(metres - 10163) < 324;
      if (stopped.bus.visible) {
        const opening = 1.278 * Math.pow(0.5 + 0.5 * Math.cos(1.17 * (t - 30)), 1.4);
        for (const { a, b, side } of stopped.door.panels) {
          a.rotation.y = side * opening;
          b.rotation.y = -2 * side * opening;
        }
      }
      if (turning.bus.visible) {
        // Face the tangent throughout the turn. The return leg is farther
        // back on the same paved loop instead of reversing on the spot.
        const arc = -0.94 - (t - 30) * 0.121;
        const forward = 21 * Math.cos(arc),
          right = 15 * Math.sin(arc);
        turning.bus.position.set(
          centre.x - forward * sin + right * cos,
          2250.62,
          centre.z - forward * cos - right * sin,
        );
        turning.bus.rotation.y =
          centre.heading + Math.atan2(15 * Math.cos(arc), 21 * Math.sin(arc));
        const turns = arc / TAU,
          lap = Math.floor(turns),
          index = (turns - lap) * n,
          j = Math.min(n - 1, Math.floor(index));
        const path = Math.hypot(21 * Math.sin(arc), 15 * Math.cos(arc));
        const yaw = -(21 * 15) / (path * path);
        for (const { wheel, x, z, length } of tracks) {
          const distance =
            length[n]! * lap + length[j]! + (index - j) * (length[j + 1]! - length[j]!);
          // Orient the wheel along the instantaneous travel of its hub.
          wheel.rotation.set(distance / 0.49, Math.atan2(z * yaw, path - x * yaw), 0, 'YXZ');
        }
      }
    },
    dispose() {
      for (const m of materials) {
        m.map?.dispose();
        m.dispose();
      }
    },
  };
}

/** Each figure faces +Z, with the shoes either side of the pivot. The map,
 * phone and ranger's raised arm move about the elbows and the shoulder. */
function visitor(
  parent: Group,
  paint: MeshLambertMaterial,
  role: 'hiker' | 'photographer' | 'ranger',
) {
  const m = new Model(),
    ranger = role === 'ranger',
    hiker = role === 'hiker';
  const trouser = ranger ? 0x384839 : hiker ? 0x72583f : 0x355776;
  const shirt = ranger ? 0xacafa4 : hiker ? 0x508e98 : 0xdaa243;
  const skin = ranger ? 0xb07050 : hiker ? 0xd59b6b : 0x965438;
  const boot = 0x493a32;
  for (const side of [-1, 1]) {
    const x = side * 0.11;
    m.oval(boot, [x, 0.065, 0.051], [0.094, 0.065, 0.164]);
    m.block(dark, [x, 0.023, 0.044], [0.182, 0.046, 0.269]);
    m.beam(boot, [x, 0.07, 0], [x, 0.179, 0], 0.09, 0.082);
    m.beam(trouser, [x, 0.16, 0], [x, 0.53, 0.024], 0.084, 0.104);
    m.beam(trouser, [x, 0.48, 0.024], [x, 0.879, 0], 0.096, 0.12);
  }
  m.oval(trouser, [0, 0.918, 0], [0.225, 0.17, 0.149]);
  m.oval(shirt, [0, 1.209, 0], [0.229, 0.361, 0.169]);
  m.beam(shirt, [-0.197, 1.387, 0], [0.197, 1.387, 0], 0.113);
  m.oval(boot, [0, 0.998, 0], [0.212, 0.043, 0.154]);
  m.block(0xe2b04a, [0, 0.997, 0.145], [0.061, 0.059, 0.021]);
  m.beam(skin, [0, 1.431, 0], [0, 1.591, 0], 0.083);
  m.oval(skin, [0, 1.666, 0.026], [0.127, 0.153, 0.135]);
  m.oval(0x382622, [0, 1.731, -0.017], [0.136, 0.109, 0.137]);
  m.oval(skin, [0, 1.665, 0.152], [0.028, 0.031, 0.038]);
  m.beam(dark, [-0.117, 1.692, 0.113], [0.117, 1.692, 0.113], 0.019);
  for (const side of [-1, 1]) {
    m.oval(0x1f3039, [side * 0.059, 1.682, 0.142], [0.054, 0.04, 0.021]);
    m.oval(skin, [side * 0.122, 1.656, 0.019], [0.032, 0.041, 0.031]);
  }
  if (hiker) {
    m.oval(0xaf2e22, [0, 1.293, -0.189], [0.27, 0.367, 0.163]);
    m.oval(0xde3f28, [0, 1.431, -0.275], [0.239, 0.215, 0.122]);
    m.oval(0x873127, [0, 1.137, -0.313], [0.219, 0.152, 0.079]);
    m.beam(0x4b6475, [-0.301, 1.566, -0.248], [0.301, 1.566, -0.248], 0.09);
    for (const s of [-1, 1]) {
      m.beam(boot, [s * 0.152, 1.476, -0.165], [s * 0.166, 1.486, 0.108], 0.04);
      m.beam(boot, [s * 0.166, 1.486, 0.108], [s * 0.134, 1.033, 0.106], 0.031);
    }
  }
  if (hiker || ranger) {
    const felt = ranger ? 0x907444 : 0xe6bc78;
    m.oval(felt, [0, 1.777, 0.028], [0.278, 0.023, 0.278]);
    m.beam(felt, [0, 1.763, 0.028], [0, 1.914, 0.028], 0.156, 0.117);
    m.beam(boot, [0, 1.789, 0.028], [0, 1.824, 0.028], 0.157, 0.151);
  } else {
    m.oval(0xac3542, [0, 1.798, 0], [0.152, 0.096, 0.151]);
    m.block(0xb23842, [0, 1.768, 0.148], [0.227, 0.033, 0.182]);
  }
  if (ranger) {
    m.block(0x475236, [0, 1.307, 0.17], [0.04, 0.305, 0.022]);
    m.block(0xffcf64, [0.117, 1.357, 0.144], [0.071, 0.087, 0.023]);
  }
  for (const side of [-1, 1]) {
    if (ranger && side > 0) continue;
    const x = 0.228 * side;
    m.beam(shirt, [x, 1.408, 0], [x, 1.246, 0.087], 0.088, 0.078);
    m.beam(skin, [x, 1.268, 0.067], [x, 1.131, 0.126], 0.064, 0.058);
    if (ranger) {
      m.beam(skin, [x, 1.131, 0.126], [x, 0.887, 0.12], 0.059, 0.039);
      m.oval(skin, [x, 0.878, 0.118], [0.047, 0.087, 0.053]);
    }
  }
  parent.add(m.build(paint));
  if (ranger) {
    const arm = branch(parent, 0.205, 1.387, 0);
    m.oval(shirt, [0, 0, 0], [0.113, 0.115, 0.121]);
    m.beam(shirt, [0.015, 0, 0], [0.204, 0.034, 0.055], 0.097, 0.067);
    m.beam(skin, [0.142, 0.026, 0.039], [0.31, 0.052, 0.101], 0.066, 0.051);
    m.beam(skin, [0.31, 0.052, 0.101], [0.577, 0.076, 0.184], 0.055, 0.038);
    m.oval(skin, [0.623, 0.075, 0.182], [0.099, 0.042, 0.05]);
    m.beam(skin, [0.643, 0.071, 0.174], [0.757, 0.072, 0.197], 0.025, 0.018);
    arm.add(m.build(paint));
    return arm;
  }
  const arms = branch(parent, 0, 1.131, 0.126);
  for (const side of [-1, 1]) {
    const wrist: Point = [side * (hiker ? 0.286 : 0.158), 0.121, hiker ? 0.321 : 0.387];
    m.beam(skin, [side * 0.228, 0, 0], wrist, 0.061, 0.042);
    m.oval(skin, wrist, [0.064, 0.065, 0.047]);
    if (hiker) {
      // Parchment folds partly lit, a blue tributary and the switchback trail.
      const edge = 0.303 * side;
      const paper: [Point, Point, Point, Point] = [
        [0, 0.058, 0.228],
        [edge, 0.058, 0.342],
        [edge, 0.514, 0.344],
        [0, 0.514, 0.23],
      ];
      m.quad(side === 1 ? 0xf8ebbe : 0xd9c58e, ...paper);
      const route = (x: number, y: number): Point => [x * edge, y, 0.228 + 0.114 * x];
      m.beam(0x396e9d, route(0.14, 0.117), route(0.82, 0.426), 0.018);
      m.beam(0xa83923, route(0.22, 0.354), route(0.79, 0.226), 0.012);
      m.beam(0xa83923, route(0.79, 0.226), route(0.62, 0.309), 0.011);
    }
  }
  if (!hiker) {
    m.block(dark, [0, 0.149, 0.416], [0.303, 0.185, 0.034]);
    m.block(0x71b4cd, [0, 0.149, 0.394], [0.27, 0.155, 0.01]);
    m.oval(chrome, [0.094, 0.194, 0.437], [0.032, 0.032, 0.014]);
  }
  arms.add(m.build(paint));
  return arms;
}

/** A raven's narrow outer wing folds at the wrist. The hawk holds the inner
 * wing extended, moving the separated primaries slightly as it banks. */
function bird(roost: Group, paint: MeshLambertMaterial, hawk: boolean) {
  const body = branch(roost),
    m = new Model();
  const back = hawk ? 0x82411e : 0x242439,
    head = hawk ? 0xc49b65 : 0x1b2030;
  m.oval(back, [0, 0, 0], [0.318, 0.119, 0.129]);
  m.oval(hawk ? 0xe5ceb2 : 0x273045, [0.052, -0.05, 0], [0.246, 0.082, 0.1]);
  m.oval(head, [0.246, 0.054, 0], [0.123, 0.106, 0.097]);
  m.beam(hawk ? 0xf1bf65 : 0x171827, [0.305, 0.041, 0], [0.407, 0.042, 0], 0.047, 0.028);
  m.beam(dark, [0.402, 0.04, 0], [0.426, hawk ? -0.01 : 0.025, 0], 0.031, 0.006);
  for (const side of [-1, 1]) {
    m.oval(dark, [0.288, 0.078, side * 0.085], [0.021, 0.022, 0.017]);
    if (hawk) {
      for (let i = 0; i < 5; i++) {
        const p = (j: number, r: number): Point => [
          -0.194 - r * Math.cos(j * 0.139),
          -0.008,
          side * r * Math.sin(j * 0.139),
        ];
        m.quad(
          i % 2 ? 0xbc3b11 : 0xe25e20,
          p(i, 0.068),
          p(i, 0.46),
          p(i + 1, 0.46),
          p(i + 1, 0.068),
        );
        m.quad(0x552b27, p(i, 0.415), p(i, 0.437), p(i + 1, 0.437), p(i + 1, 0.415));
      }
    } else {
      m.quad(
        back,
        [-0.101, 0.009, side * 0.036],
        [-0.461, 0.032, side * 0.16],
        [-0.601, 0, 0],
        [-0.103, 0, 0],
      );
    }
  }
  body.add(m.build(paint));
  const wings = [-1, 1].map((side) => {
    const arm = branch(body, 0, 0.028, side * 0.072),
      reach = hawk ? 0.669 : 0.445;
    m.quad(
      back,
      [0.185, 0, 0],
      [0.226, 0.05, side * reach],
      [-0.155, 0.06, side * reach],
      [-0.246, 0, 0],
    );
    if (hawk)
      m.quad(
        0xdeb881,
        [0.18, -0.023, 0],
        [0.223, 0.024, side * reach],
        [-0.147, 0.027, side * reach],
        [-0.244, -0.026, 0],
      );
    arm.add(m.build(paint));
    const fingers = branch(arm, 0, 0.049, side * reach);
    for (let i = 0; i < 8; i++) {
      const u = 0.226 - i * 0.053,
        v = side * ((hawk ? 0.464 : 0.395) - 0.026 * i);
      const tone = i % 2 ? 0x241f2c : hawk ? 0x4b3025 : 0x273048;
      m.quad(
        tone,
        [u, 0, 0],
        [u - 0.059, -0.046, v],
        [u - 0.114, -0.047, v * 0.98],
        [u - 0.087, 0, 0],
      );
      if (hawk)
        m.quad(
          0xd5ae83,
          [u, -0.012, 0],
          [u - 0.017, -0.028, 0.37 * v],
          [u - 0.098, -0.031, 0.36 * v],
          [u - 0.089, -0.012, 0],
        );
    }
    fingers.add(m.build(paint));
    return { side, arm, fingers };
  });
  return {
    body,
    wings,
    update(t: number) {
      const arc = hawk ? 1.17 + (t - 30) * 0.57 : 1.13 + (t - 30) * 0.69,
        a = hawk ? 13 : 10.5,
        b = hawk ? 5.9 : 4.35;
      body.position.set(-a * Math.cos(arc), 0.51 * Math.sin(2 * arc), b * Math.sin(arc));
      body.rotation.set(
        -0.26 + 0.3 * Math.cos(2 * arc),
        Math.atan2(-b * Math.cos(arc), a * Math.sin(arc)),
        0.09 * Math.cos(arc * 2),
        'YXZ',
      );
      const beat = hawk
        ? 0.113 + 0.067 * Math.cos(3 * arc)
        : 0.18 + 0.521 * Math.sin(t * 9.78) * (0.626 + 0.374 * Math.cos(t * 1.87));
      for (const { arm, side, fingers } of wings) {
        arm.rotation.x = -side * beat;
        fingers.rotation.x = side * (hawk ? 0.081 : 0.26 + 0.281 * Math.sin(t * 9.78 - 1.13));
        fingers.rotation.y = -side * (hawk ? 0.123 : 0.22 + 0.29 * (0.7 - beat));
      }
    },
  };
}

export function rimVisitors(course: Course, root: Group) {
  const actors = branch(root);
  const paint = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  const buses = shuttles(actors, course, paint);
  function place(name: string, d: number, lane: number, above: number, yaw: number) {
    const p = course.place(d, lane),
      g = branch(actors, p.x, p.y + above, p.z);
    g.name = name;
    g.rotation.y = p.heading + yaw;
    return g;
  }
  // Keep lettering on the wooden boards legible at handlebar height. The
  // post, case and shelter are static parts of the exported terrain.
  function sign(
    station: number,
    lane: number,
    rise: number,
    turn: number,
    height: number,
    width: number,
    label: string,
    arrow: boolean,
  ) {
    const map = canvasTexture(1024, 232, (g) => {
      g.fillStyle = arrow ? '#553322' : '#193a2a';
      g.fillRect(0, 0, 1024, 232);
      g.strokeStyle = g.fillStyle = '#fff6db';
      g.lineWidth = 6;
      g.strokeRect(9, 9, 1006, 214);
      g.font = arrow ? 'bold 104px sans-serif' : 'bold 96px sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(label, arrow ? 442 : 512, 121, arrow ? 765 : 937);
      if (arrow) {
        g.lineWidth = 20;
        g.beginPath();
        g.moveTo(927, 177);
        g.lineTo(927, 53);
        g.moveTo(875, 111);
        g.lineTo(927, 53);
        g.lineTo(979, 111);
        g.stroke();
      }
    });
    map.anisotropy = 4;
    const panel = new Mesh(new PlaneGeometry(width, height), new MeshBasicMaterial({ map }));
    const at = place(label, station, lane, rise, turn);
    panel.position.z = 0.174;
    at.add(panel);
    return { at, panel, station };
  }
  const signs = [
    sign(2065.8, -8.43, 2.114, 0.42, 0.251, 2.186, 'GRANDVIEW TRAIL', false),
    sign(10180, -6.88, 2.392, 0.24, 0.84, 3.708, 'Desert View', true),
  ];
  const hiker = place('TrailHiker', 2063.25, -6.45, 0.13, 0.934);
  const photographer = place('NavajoPhotographer', 10172.4, -6.25, 0.13, -1.876);
  const ranger = place('DesertViewRanger', 13254.8, 7.19, 0.13, 0.47);
  // The buses and visitors can be far outside the rider's contact-shadow
  // pass. Their soft contact follows each pavement and each chassis.
  const footprint = canvasTexture(128, 128, (ctx) => {
    ctx.clearRect(0, 0, 128, 128);
    const shade = ctx.createRadialGradient(64, 64, 1, 64, 64, 64);
    shade.addColorStop(0, 'rgba(21,14,19,.76)');
    shade.addColorStop(0.47, 'rgba(31,20,25,.63)');
    shade.addColorStop(0.74, 'rgba(19,14,21,.38)');
    shade.addColorStop(1, 'rgba(14,10,16,0)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 128, 128);
  });
  const contact = new MeshBasicMaterial({ map: footprint, transparent: true, depthWrite: false });
  function shade(parent: Group, width: number, length: number, y: number) {
    const mesh = new Mesh(new PlaneGeometry(width, length), contact);
    mesh.rotation.x = -Math.PI * 0.5;
    mesh.position.y = y;
    parent.add(mesh);
  }
  for (const { bus } of [buses.turning, buses.stopped]) shade(bus, 4.04, 12.14, 0.021);
  for (const actor of [hiker, ranger, photographer]) shade(actor, 0.933, 1.16, 0.017);
  const mapAngle = visitor(hiker, paint, 'hiker'),
    phoneLift = visitor(photographer, paint, 'photographer'),
    talkGesture = visitor(ranger, paint, 'ranger');
  const moran = place('MoranRaven', 4505.7, -12, 3.94, Math.PI / 2);
  const lipan = place('LipanHawk', 7246.35, -14, 4.92, Math.PI / 2);
  const raven = bird(moran, paint, false),
    hawk = bird(lipan, paint, true);
  raven.body.scale.setScalar(1.185);
  hawk.body.scale.setScalar(1.201);
  const doorFold = buses.stopped.door.hinges;
  const ravenWing = raven.wings[0]!.arm,
    hawkBank = hawk.body;
  return {
    doorFold,
    mapAngle,
    ravenWing,
    hawkBank,
    phoneLift,
    talkGesture,
    update(t: number, metres: number) {
      buses.update(t, metres);
      for (const sign of signs) sign.at.visible = Math.abs(metres - sign.station) < 248;
      hiker.visible = Math.abs(metres - 2063.25) < 242;
      moran.visible = Math.abs(metres - 4505.7) < 282;
      lipan.visible = Math.abs(metres - 7246.35) < 291;
      photographer.visible = Math.abs(metres - 10172.4) < 266;
      ranger.visible = Math.abs(metres - 13254.8) < 259;
      if (hiker.visible) mapAngle.rotation.x = 0.182 + 0.239 * Math.sin(1.95 * t);
      if (moran.visible) raven.update(t);
      if (lipan.visible) hawk.update(t);
      if (photographer.visible) phoneLift.rotation.x = -0.413 - 0.685 * Math.cos(1.44 * (t - 30));
      if (ranger.visible) talkGesture.rotation.z = 0.385 + 0.596 * Math.sin(2 * t - 0.79);
      return buses.turning.bus.position.x;
    },
    report() {
      return {
        doorFold: buses.stopped.bus.visible ? buses.stopped.door.panels[0]!.a.rotation.y : null,
        mapAngle: hiker.visible ? mapAngle.rotation.x : null,
        ravenWing: moran.visible ? ravenWing.rotation.x : null,
        hawkBank: lipan.visible ? hawkBank.rotation.x : null,
        phoneLift: photographer.visible ? phoneLift.rotation.x : null,
        talkGesture: ranger.visible ? talkGesture.rotation.z : null,
      };
    },
    dispose() {
      const resources = new Set<BufferGeometry>();
      actors.traverse((node) => {
        if (node instanceof Mesh) resources.add(node.geometry);
      });
      for (const geo of resources) geo.dispose();
      for (const { panel } of signs) {
        panel.material.map?.dispose();
        panel.material.dispose();
      }
      contact.dispose();
      footprint.dispose();
      paint.dispose();
      buses.dispose();
    },
  };
}
