import { DoubleSide, Mesh, MeshBasicMaterial, PlaneGeometry, type Texture } from 'three/webgpu';
import { AvenidaModel } from './avenida-model';
import type { Course, CoursePlace } from './course';

const sides = [-1, 1] as const;
const dark = 0x191c23,
  rubber = 0x141317,
  black = 0x22282e,
  chrome = 0xc3c1b7,
  steel = 0x69737c;
const glass = 0x507788,
  amber = 0xffab24,
  gold = 0xffc628,
  white = 0xfff2cd,
  red = 0xf22921;
const sidelong = Math.PI / 2;

type TrafficKind = 'taxi' | 'courier' | '59' | '67';

interface Axle {
  x: number;
  offset: number;
  radius: number;
  rim: number;
}

export class AvenidaVehicle extends AvenidaModel {
  private readonly wheelsOnRoad: Axle[] = [];
  private readonly hubSpokes = new AvenidaModel(96, 0);
  private readonly graphics: Mesh<PlaneGeometry, MeshBasicMaterial>[] = [];
  private readonly ink: MeshBasicMaterial;
  private readonly shade: MeshBasicMaterial;
  private readonly positionOnRoad: CoursePlace = { x: 0, y: 0, z: 0, heading: 0, pitch: 0 };
  private readonly rear: CoursePlace = { x: 0, y: 0, z: 0, heading: 0, pitch: 0 };
  private readonly front: CoursePlace = { x: 0, y: 0, z: 0, heading: 0, pitch: 0 };

  constructor(kind: TrafficKind, sheet: Texture, shadow: Texture) {
    super(189, 36, 36, 0x0a0b10);
    this.ink = new MeshBasicMaterial({ map: sheet, alphaTest: 0.45, side: DoubleSide });
    this.shade = new MeshBasicMaterial({ map: shadow, transparent: true, depthWrite: false });
    if (kind === 'taxi') this.sedan();
    else if (kind === 'courier') this.courier();
    else this.colectivo(kind);
    this.add(this.hubSpokes);
    this.flush();
  }

  // Local +X is forward and +Z is the vehicle's right (door) side.
  private marking(
    tile: number,
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    turn = 0,
  ) {
    const geo = new PlaneGeometry(width, height);
    const uv = geo.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(
        i,
        ((tile % 4) + 0.016 + 0.968 * uv.getX(i)) / 4,
        (Math.floor(tile / 4) + 0.984 - 0.968 * uv.getY(i)) / 4,
      );
    }
    const board = new Mesh(geo, this.ink);
    board.position.set(x, y, z);
    board.rotation.y = turn;
    this.graphics.push(board);
    this.add(board);
  }
  private footprint(length: number, width: number) {
    const patch = new Mesh(new PlaneGeometry(length * 1.4, width * 1.68), this.shade);
    patch.position.set(-0.075, 0.017, 0.106);
    patch.rotation.x = -sidelong;
    this.graphics.push(patch);
    this.add(patch);
  }
  private axle(x: number, offset: number, radius: number, width: number, rim: number) {
    this.wheelsOnRoad.push({ x, offset: offset + width * 0.5 + 0.015, radius, rim });
    this.cylinder(dark, x, radius, 0, radius * 0.22, 2 * offset + 0.1);
    for (const s of sides) {
      if (offset || s === 1) this.cylinder(rubber, x, radius, offset * s, radius, width);
      this.cylinder(steel, x, radius, (offset + width * 0.5) * s, rim, 0.013);
      this.cylinder(dark, x, radius, (offset + width * 0.5 + 0.006) * s, rim * 0.85, 0.011);
      this.cylinder(chrome, x, radius, (offset + width * 0.5 + 0.019) * s, rim * 0.35, 0.032);
    }
  }

  private sedan() {
    this.footprint(4.36, 1.73);
    for (const x of [-1.269, 1.252]) this.axle(x, 0.764, 0.31, 0.19, 0.206);
    this.shape(black, 0, 0.599, 0, 4.29, 0.502, 1.622);
    this.shape(dark, 0, 0.787, 0, 4.334, 0.366, 1.726, 0, true);
    this.shape(black, 1.502, 0.846, 0, 1.08, 0.183, 1.568, -0.083);
    this.shape(black, -1.689, 0.866, 0, 0.831, 0.212, 1.614, 0.036);
    this.shape(glass, -0.23, 1.122, 0, 2.13, 0.501, 1.461);
    this.shape(glass, 0.823, 1.139, 0, 0.873, 0.111, 1.48, -0.68);
    this.shape(glass, -1.362, 1.142, 0, 0.83, 0.13, 1.462, 0.653);
    this.shape(gold, -0.244, 1.411, 0, 2.097, 0.221, 1.511, 0, true);
    this.shape(gold, -0.235, 1.387, 0, 1.756, 0.092, 1.424);
    this.shape(gold, -0.12, 1.594, 0, 0.181, 0.174, 0.734);
    this.marking(0, -0.026, 1.592, 0, 0.699, 0.169, sidelong);
    this.marking(0, -0.214, 1.592, 0, 0.699, 0.169, -sidelong);
    this.marking(2, 1.089, 1.062, 0.46, 0.302, 0.114, sidelong);
    for (const s of sides) {
      this.shape(gold, -0.189, 0.924, 0.763 * s, 2.88, 0.123, 0.115);
      for (const [x, a] of [
        [-0.221, 0.02],
        [0.918, 0.716],
        [-1.274, -0.655],
      ] as const)
        this.shape(gold, x, 1.172, 0.729 * s, 0.107, x < -0.5 ? 0.598 : 0.572, 0.115, a);
      this.shape(black, 0.893, 1.018, 0.862 * s, 0.235, 0.103, 0.22, 0, true);
      this.shape(chrome, 0.904, 1.021, 0.931 * s, 0.109, 0.069, 0.046);
      for (const x of [-0.718, 0.365]) {
        this.shape(black, x, 0.641, s * 0.813, 1.054, 0.505, 0.103);
        this.shape(chrome, x - 0.315, 0.811, s * 0.875, 0.188, 0.042, 0.023);
      }
      this.marking(1, 0.447, 0.621, s * 0.872, 0.374, 0.374, s > 0 ? 0 : Math.PI);
      this.shape(white, 2.135, 0.712, 0.589 * s, 0.091, 0.179, 0.392);
      this.shape(red, -2.13, 0.75, 0.601 * s, 0.103, 0.162, 0.368);
      this.shape(chrome, -2.16, 0.737, 0.263 * s, 0.02, 0.028, 0.353);
      this.shape(red, -2.002, 0.758, 0.81 * s, 0.299, 0.143, 0.044);
      this.shape(amber, -2.144, 0.791, 0.698 * s, 0.102, 0.062, 0.165);
      this.shape(dark, 0, 0.355, s * 0.832, 1.949, 0.098, 0.089);
    }
    this.shape(dark, 2.154, 0.558, 0, 0.053, 0.354, 0.76);
    for (const s of sides) {
      this.shape(black, s * 2.116, 0.387, 0, 0.165, 0.166, 1.64);
      this.marking(3, 2.202 * s, 0.483, 0, 0.433, 0.124, s * sidelong);
      this.shape(chrome, 2.181 * s, 0.692, 0, 0.035, 0.037, 0.801);
    }
  }

  private colectivo(line: '59' | '67') {
    const green = line === '59';
    const paint = green ? 0x0b7957 : 0xb82e27;
    const trim = green ? 0xf1dda3 : 0xffcd54;
    const front = 5.65;
    this.footprint(11.32, 2.486);
    this.axle(3.46, 1.076, 0.506, 0.278, 0.313);
    this.axle(3.46 - (green ? 5.95 : 6.2), 1.076, 0.506, 0.278, 0.313);
    this.shape(dark, 0.021, 0.711, 0, 11.152, 0.616, 2.122);
    this.shape(paint, 0, 1.12, 0, 11.26, 0.894, 2.36);
    this.shape(white, 0, 1.369, 0, 11.29, 0.368, 2.444);
    this.shape(dark, 0, 2.262, 0, 11.23, 1.472, 2.433);
    this.shape(paint, 0, 3.1, 0, 11.255, 0.25, 2.487);
    this.shape(paint, 0, 3.208, 0, 11.322, 0.186, 2.538, 0, true);
    this.shape(chrome, -0.782, 3.351, 0, 3.82, 0.25, 1.98);
    for (let x = 0; x < 9; x++) this.shape(steel, -2.36 + x * 0.37, 3.487, 0, 0.212, 0.024, 1.81);
    for (const s of sides) {
      this.shape(trim, 0, 1.499, 1.237 * s, 11.25, 0.063, 0.038);
      this.shape(trim, 0, 2.962, 1.237 * s, 11.25, 0.053, 0.038);
      this.shape(paint, 0, 1.074, 1.217 * s, 11.263, 0.173, 0.053);
      for (const [x, l] of [
        [-4.344, 2.52],
        [0.354, 4.774],
        [4.792, 1.582],
      ] as const)
        this.shape(paint, x, 0.763, 1.141 * s, l, 0.727, 0.151);
      for (let bay = 0; bay < 8; bay++) {
        const x = bay * 1.367 - 4.794;
        // Folding doors are always on the right, opening to the shared island.
        if (s > 0 && (bay === 0 || bay === 4 || bay === 7)) {
          this.shape(black, x, 1.671, 1.261, 1.354, 2.574, 0.058);
          for (const t of sides) {
            this.shape(glass, x + t * 0.303, 1.714, 1.295, 0.542, 2.162, 0.026);
            this.shape(trim, x + t * 0.597, 1.72, 1.317, 0.029, 2.141, 0.036);
            this.bone(steel, 0.033, x + t * 0.524, 1.203, 1.325, x + t * 0.087, 1.723, 1.325);
            this.bone(steel, 0.033, x + t * 0.087, 1.723, 1.325, x + t * 0.524, 2.212, 1.325);
          }
          this.shape(gold, x, 0.462, 1.31, 1.141, 0.069, 0.073);
        } else {
          this.shape(glass, x, 2.222, 1.221 * s, 1.26, 1.217, 0.063);
          this.shape(steel, x, 2.534, 1.262 * s, 1.273, 0.038, 0.019);
          this.shape(chrome, x - 0.282, 2.692, 1.265 * s, 0.026, 0.302, 0.019);
          if ((bay + s) % 3 !== 0) {
            this.shape(dark, x - 0.092, 1.744, s * 1.257, 0.515, 0.38, 0.045, 0, true);
            this.shape(
              bay % 2 ? 0x736454 : 0x302f35,
              x - 0.045,
              1.988,
              s * 1.262,
              0.269,
              0.341,
              0.041,
              0,
              true,
            );
          }
        }
      }
      this.marking(green ? 6 : 7, -1.79, 1.344, 1.269 * s, 3.035, 0.287, s > 0 ? 0 : Math.PI);
      for (const x of [-3.51, 2.3, 3.82]) this.shape(amber, x, 3.13, s * 1.25, 0.124, 0.066, 0.033);
      this.shape(glass, 5.629, 1.946, 0.55 * s, 0.073, 1.337, 1.066);
      this.bone(dark, 0.037, 5.683, 1.452, 0.43 * s, 5.683, 2.252, 0.741 * s);
      this.bone(black, 0.077, 5.29, 2.86, s * 1.125, 5.721, 2.757, s * 1.496);
      this.shape(black, 5.72, 2.435, 1.495 * s, 0.27, 0.692, 0.149, 0, true);
      this.shape(paint, s * 5.587, 0.787, 0, 0.155, 0.782, 2.426);
      this.shape(steel, s * 5.64, 0.461, 0, 0.164, 0.191, 2.411);
      this.shape(white, s * 5.661, 1.154, 0, 0.08, 0.177, 2.404);
      this.marking(3, 5.731 * s, 0.588, 0, 0.489, 0.157, s * sidelong);
      for (const z of [0.754, 1.01]) {
        this.shape(white, 5.715, 0.884, s * z, 0.134, 0.178, 0.203, 0, true);
        this.shape(red, -5.697, 0.885, s * z, 0.117, 0.442, 0.185);
      }
    }
    this.marking(green ? 4 : 5, front + 0.03, 2.839, 0, 2.321, 0.422, sidelong);
    this.marking(green ? 9 : 10, -front, 2.812, 0.004, 0.676, 0.334, -sidelong);
    this.marking(8, -front - 0.039, 1.417, 0.559, 0.664, 0.258, -sidelong);
    this.shape(glass, -5.626, 2.064, 0, 0.087, 0.973, 2.193);
    this.marking(11, -front - 0.039, 0.915, 0, 1.32, 0.274, -sidelong);
  }

  private courier() {
    this.footprint(2.16, 0.754);
    for (const x of [-0.692, 0.69]) this.axle(x, 0, 0.317, 0.141, 0.244);
    this.shape(dark, -0.212, 0.606, 0, 1.28, 0.32, 0.365);
    this.shape(steel, 0.021, 0.453, 0, 0.499, 0.419, 0.393, 0, true);
    for (let j = 0; j < 5; j++) this.shape(black, 0.127, 0.39 + j * 0.042, 0, 0.275, 0.027, 0.41);
    this.shape(0x9a2730, 0.187, 0.796, 0, 0.684, 0.401, 0.397, 0.28, true);
    this.shape(dark, -0.332, 0.803, 0, 0.771, 0.123, 0.363, 0.04, true);
    this.shape(dark, -0.701, 1.032, 0, 0.413, 0.35, 0.526);
    this.shape(steel, -0.704, 1.173, 0, 0.425, 0.095, 0.533);
    this.shape(red, -0.914, 1.041, 0, 0.03, 0.098, 0.449);
    this.marking(3, -0.909, 0.721, 0, 0.196, 0.112, -sidelong);
    this.shape(white, 0.601, 0.89, 0, 0.19, 0.262, 0.238, 0, true);
    for (const s of sides) {
      this.bone(chrome, 0.048, 0.694, 0.322, s * 0.123, 0.424, 1.104, s * 0.15);
      this.bone(chrome, 0.065, -0.694, 0.322, s * 0.119, -0.11, 0.619, s * 0.14);
      this.bone(black, 0.041, 0.427, 1.041, 0, 0.377, 1.077, s * 0.317);
      this.bone(dark, 0.022, 0.379, 1.067, s * 0.274, 0.485, 1.283, s * 0.36);
      this.shape(dark, 0.498, 1.285, s * 0.362, 0.113, 0.079, 0.052, 0, true);
      this.shape(amber, 0.532, 0.934, s * 0.198, 0.076, 0.091, 0.065, 0, true);
      // Knees forward of the pegs, both gloved hands on the grips.
      this.bone(0x355473, 0.152, -0.193, 0.91, s * 0.129, 0.187, 0.738, s * 0.225);
      this.bone(0x2c4160, 0.132, 0.187, 0.738, s * 0.225, -0.034, 0.39, s * 0.246);
      this.shape(dark, 0.023, 0.367, s * 0.246, 0.276, 0.146, 0.165, 0, true);
      this.bone(black, 0.133, -0.047, 1.319, s * 0.203, 0.118, 1.075, s * 0.262);
      this.bone(black, 0.116, 0.118, 1.075, s * 0.262, 0.364, 1.086, s * 0.317);
      this.shape(dark, 0.37, 1.077, s * 0.317, 0.127, 0.129, 0.101, 0, true);
    }
    this.bone(steel, 0.085, -0.843, 0.409, 0.21, -0.184, 0.31, 0.244);
    this.shape(black, -0.143, 1.145, 0, 0.366, 0.663, 0.475, -0.344, true);
    this.shape(0x7f442a, -0.358, 1.137, 0, 0.226, 0.472, 0.387, -0.311, true);
    this.shape(amber, -0.461, 1.167, 0, 0.08, 0.054, 0.35, -0.311);
    this.shape(dark, 0.061, 1.53, 0, 0.378, 0.41, 0.345, 0, true);
    this.shape(0x516778, 0.195, 1.551, 0, 0.179, 0.175, 0.328, 0.19, true);
    this.shape(white, 0.054, 1.65, 0, 0.342, 0.162, 0.309, 0, true);
  }

  drive(course: Course, d: number, lane: number, reverse: boolean) {
    // Use both axles to orient the body on the camber and on the west detour.
    const first = this.wheelsOnRoad[0]!;
    const last = this.wheelsOnRoad[1]!;
    const front = Math.max(first.x, last.x);
    const rear = Math.min(first.x, last.x);
    const sign = reverse ? -1 : 1;
    const point = (at: number, p: CoursePlace) => course.place(at, lane + diversion(at, lane), p);
    const a = point(d + front * sign, this.front);
    const b = point(d + rear * sign, this.rear);
    const c = point(d, this.positionOnRoad);
    this.position.set(c.x, c.y + 0.034, c.z);
    const yaw = Math.atan2(b.z - a.z, a.x - b.x);
    const pitch = Math.atan2(a.y - b.y, Math.hypot(a.x - b.x, a.z - b.z));
    this.rotation.set(0, yaw, pitch, 'YXZ');

    // Rotate only the exposed spokes. The circular tyres and recessed rims
    // are axisymmetric so they stay in the fixed body batch.
    const angle = (-sign * d) / first.radius;
    this.hubSpokes.clearParts();
    for (const { x, offset, radius, rim } of this.wheelsOnRoad) {
      const count = offset < 0.2 ? 12 : 6;
      for (let n = 0; n < count; n++) {
        const t = angle + (n * Math.PI * 2) / count;
        for (const s of sides)
          this.hubSpokes.shape(
            n ? chrome : amber,
            x + rim * 0.52 * Math.cos(t),
            radius + rim * 0.52 * Math.sin(t),
            s * offset,
            rim * 0.74,
            offset < 0.2 ? 0.011 : 0.04,
            0.014,
            t,
          );
      }
    }
    this.hubSpokes.flush();
    return angle;
  }

  override dispose() {
    super.dispose();
    this.hubSpokes.dispose();
    for (const m of this.graphics) m.geometry.dispose();
    this.ink.dispose();
    this.shade.dispose();
  }
}

function ramp(t: number) {
  t = Math.min(1, Math.max(0, t));
  return t * t * (3 - 2 * t);
}

// The west carriageway follows the easing in nuevedejulio.py. Both
// directions of Metrobús continue straight through the square.
function diversion(d: number, lane: number) {
  return lane < -35 ? -24 * (ramp((d - 17338) / 231) - ramp((d - 17789) / 211)) : 0;
}

// Lane in metres right, speed in m/s, vehicle separation, starting station.
// The 59 runs north on the west side, the 67 south on the east.
export const trafficStreams = [
  ['taxi', 10.5, 10.1, 146, 78],
  ['courier', 7, 10.8, 139, 51],
  ['59', -29.75, 8.7, 203, 119],
  ['67', -18.25, -9, 180, 100],
  ['taxi', -10.5, 9.7, 146, 110],
  ['taxi', -44.5, -11, 141, 61],
  ['taxi', 32, 8.5, 143, 11],
] as const;

export class TrafficLane {
  readonly vehicles: AvenidaVehicle[];
  private readonly velocity: number;
  private readonly lane: number;
  private readonly spacing: number;
  private readonly origin: number;
  station = 0;
  wheelAngle = 0;
  constructor(
    settings: readonly [TrafficKind, number, number, number, number],
    sheet: Texture,
    shadow: Texture,
  ) {
    const [kind, lane, velocity, spacing, origin] = settings;
    this.lane = lane;
    this.velocity = velocity;
    this.spacing = spacing;
    this.origin = origin;
    this.vehicles = Array.from({ length: 2 }, () => new AvenidaVehicle(kind, sheet, shadow));
  }
  place(course: Course, metres: number, time: number) {
    // Real road speed is independent of bike speed. Recycle each pair only
    // behind the camera or far up the road, including after a seek.
    const travel = this.origin + time * this.velocity;
    const lap = Math.floor((metres - 32 - travel) / this.spacing) + 1;
    this.station = travel + lap * this.spacing;
    for (let j = 0; j < 2; j++) {
      const car = this.vehicles[j]!;
      const at = this.station + j * this.spacing;
      car.visible = at >= -60 && at <= course.file.lengthMetres + 86;
      if (car.visible) {
        const rotation = car.drive(course, at, this.lane, this.velocity < 0);
        if (!j) this.wheelAngle = rotation;
      }
    }
  }
  dispose() {
    for (const car of this.vehicles) car.dispose();
  }
}
