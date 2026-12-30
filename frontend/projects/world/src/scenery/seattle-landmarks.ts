/** Moving parts of the Pike Place market. Fixed masonry, signs, piers and
 * lift rails are painted into the streamed street by pikeplace_places.py. */
import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
} from 'three/webgpu';
import type { Course, CoursePlace } from './course';

const iron = 0x1e2a35,
  glass = 0x426676,
  steel = 0x8796a4,
  cream = 0xffefc8,
  white = 0xf2efe4;
const gold = 0xe79a32,
  green = 0x23604d;
const { cos, sin, PI } = Math;
const turn = 2 * PI;
type Point = [number, number, number];

/** Local coordinates are along, up and right. One geometry per rigid moving
 * part, with per-vertex colours instead of a separate draw for each finish. */
class Paint {
  private readonly vertices: number[] = [];
  private readonly colours: number[] = [];
  private readonly ink = new Color();

  face(paint: number, ...points: Point[]) {
    this.ink.setHex(paint);
    for (let i = 2; i < points.length; i++) {
      for (const p of [points[0]!, points[i - 1]!, points[i]!]) {
        this.vertices.push(...p);
        this.colours.push(this.ink.r, this.ink.g, this.ink.b);
      }
    }
  }

  block(paint: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    const x0 = x - w / 2,
      x1 = x + w / 2,
      y0 = y - h / 2,
      y1 = y + h / 2,
      z0 = z - d / 2,
      z1 = z + d / 2;
    for (const v of [z0, z1]) this.face(paint, [x0, y0, v], [x1, y0, v], [x1, y1, v], [x0, y1, v]);
    for (const v of [x0, x1]) this.face(paint, [v, y0, z0], [v, y0, z1], [v, y1, z1], [v, y1, z0]);
    for (const v of [y0, y1]) this.face(paint, [x0, v, z0], [x0, v, z1], [x1, v, z1], [x1, v, z0]);
  }

  // Bars in the wheel, cabling and folding fins are thin enough for a
  // double-sided ribbon. Depth separates the two planes of the Great Wheel.
  bar(paint: number, x: number, y: number, u: number, v: number, z: number, w: number) {
    const f = w / (2 * Math.hypot(u - x, v - y));
    const dx = (y - v) * f,
      dy = (u - x) * f;
    this.face(
      paint,
      [x + dx, y + dy, z],
      [x - dx, y - dy, z],
      [u - dx, v - dy, z],
      [u + dx, v + dy, z],
    );
  }

  disc(paint: number, x: number, y: number, z: number, r: number, segments = 12) {
    const ring = (i: number): Point => [
      x + cos((i * turn) / segments) * r,
      y + sin((i * turn) / segments) * r,
      z,
    ];
    for (let i = 0; i < segments; i++) this.face(paint, [x, y, z], ring(i), ring(i + 1));
  }

  cylinder(paint: number, x: number, y: number, z: number, h: number, r: number, top = r) {
    const ring = (i: number, radius: number, up: number): Point => [
      x + cos((i * turn) / 16) * radius,
      y + up,
      z + sin((i * turn) / 16) * radius,
    ];
    for (let j = 0; j < 16; j++) {
      const a = ring(j, top, h),
        b = ring(j + 1, top, h);
      this.face(paint, ring(j, r, 0), ring(j + 1, r, 0), b, a);
      this.face(paint, [x, y + h, z], a, b);
    }
  }

  geometry() {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.vertices, 3));
    g.setAttribute('color', new Float32BufferAttribute(this.colours, 3));
    return g;
  }
}

function salmon() {
  const fish = new Paint();
  const profiles = [
    [-0.74, 0.038],
    [-0.44, 0.123],
    [-0.12, 0.191],
    [0.27, 0.186],
    [0.53, 0.123],
    [0.73, 0.048],
    [0.78, 0.009],
  ] as const;
  for (let j = 1; j < profiles.length; j++) {
    const [a, r] = profiles[j - 1]!,
      [b, s] = profiles[j]!;
    const point = (x: number, r: number, i: number): Point => [
      x,
      r * cos((i * turn) / 12),
      r * 0.69 * sin((i * turn) / 12),
    ];
    for (let n = 0; n < 12; n++) {
      const c = cos(((n + 0.5) * turn) / 12);
      const paint = c > 0.65 ? 0x27434d : c > 0 ? 0x6e9296 : c > -0.5 ? 0xb7ccce : 0xefe9de;
      fish.face(paint, point(a, r, n), point(a, r, n + 1), point(b, s, n + 1), point(b, s, n));
    }
  }
  for (const s of [-1, 1]) {
    fish.face(iron, [-0.64, 0, 0], [-1.08, 0.238 * s, 0], [-0.956, 0, 0]);
    fish.face(
      0x50626b,
      [0.24, 0.01, 0.122 * s],
      [0.08, -0.166, 0.184 * s],
      [0.38, -0.046, 0.115 * s],
    );
    fish.disc(cream, 0.493, 0.037, 0.099 * s, 0.041);
    fish.disc(iron, 0.493, 0.037, 0.101 * s, 0.027);
    for (let j = 0; j < 9; j++) {
      const x = -0.34 + 0.086 * j;
      fish.disc(iron, x, 0.075 + 0.026 * (j % 2), s * (0.12 - 0.064 * x * x), 0.016, 5);
    }
  }
  fish.face(iron, [0.023, 0.175, 0], [-0.27, 0.327, 0], [-0.23, 0.154, 0]);
  return fish;
}

function scale() {
  const pan = new Paint();
  pan.block(iron, 0, -0.19, 0, 0.04, 0.39, 0.04);
  for (const s of [-1, 1]) {
    pan.disc(iron, 0, -0.612, s * 0.072, 0.344, 30);
    pan.disc(cream, 0, -0.612, s * 0.079, 0.302, 30);
    for (let i = 0; i < 18; i++) {
      const a = (i * turn) / 18;
      pan.bar(
        iron,
        0.214 * cos(a),
        -0.612 + 0.214 * sin(a),
        0.281 * cos(a),
        -0.612 + 0.281 * sin(a),
        s * 0.086,
        0.018,
      );
    }
    pan.bar(0xbb3033, 0, -0.612, -0.125, -0.437, s * 0.09, 0.034);
    pan.disc(iron, 0, -0.612, s * 0.096, 0.037);
    pan.bar(steel, 0, -0.9, 0.398 * s, -1.57, 0, 0.028);
  }
  pan.cylinder(0xb67432, 0, -1.782, 0, 0.2, 0.22, 0.434);
  pan.cylinder(cream, 0, -1.582, 0, 0.033, 0.452);
  pan.cylinder(gold, 0, -1.549, 0, 0.02, 0.42);
  return pan;
}

function struts() {
  const frame = new Paint();
  for (const s of [-1, 1]) {
    for (const z of [-2.56, 2.56]) {
      frame.bar(steel, 0, 0, s * 10.62, -27.68, z, 1.06);
      frame.bar(white, 0, 0, s * 11.14, -27.68, z, 0.16);
      frame.block(steel, s * 10.62, -27, z, 2.08, 1.29, 2.37);
      frame.bar(white, 0, -0.71, s * 3.72, -27.68, z, 0.36);
    }
    frame.block(white, s * 10.62, -25.87, 0, 0.47, 0.43, 5.46);
  }
  frame.block(steel, 0, 0, 0, 1.72, 1.69, 5.7);
  return frame;
}

const cabins = 42;
const rimRadius = 24;
function greatWheel() {
  const rim = new Paint();
  for (const s of [-1, 1]) {
    const z = s * 1.26;
    for (let j = 0; j < cabins; j++) {
      const a = (j * turn) / cabins,
        b = ((j + 1) * turn) / cabins;
      rim.bar(white, 0, 0, rimRadius * cos(a), rimRadius * sin(a), z, 0.14);
      for (const r of [22.7, rimRadius]) {
        rim.bar(white, r * cos(a), r * sin(a), r * cos(b), r * sin(b), z, 0.23);
      }
      rim.bar(
        steel,
        22.7 * cos(a),
        22.7 * sin(a),
        rimRadius * cos(b),
        rimRadius * sin(b),
        z,
        0.107,
      );
      for (let n = 1; n < 6; n++) {
        rim.disc(n % 2 ? cream : 0xffc861, 4 * n * cos(a), 4 * n * sin(a), z + s * 0.063, 0.126, 5);
      }
      rim.block(white, rimRadius * cos(a), rimRadius * sin(a), 0, 0.153, 0.153, 2.64);
    }
    rim.disc(white, 0, 0, s * 2.84, 1.68, 26);
    rim.disc(0x588692, 0, 0, s * 2.88, 0.97, 24);
  }
  return rim;
}

function cabin() {
  const box = new Paint();
  box.block(white, 0, -0.44, 0, 1.94, 0.52, 1.97);
  box.block(glass, 0, 0.37, 0, 1.99, 1.1, 1.98);
  box.block(white, 0, 0.98, 0, 1.87, 0.15, 2.02);
  box.block(cream, 0, 0.18, 0, 0.108, 1.46, 2.032);
  return box;
}

function ferry() {
  const f = new Paint();
  // A deep, almost black hull tapers at both ends under the vehicle bays.
  const slice = (x: number): number => Math.min(7.08, 13.4 - 0.29 * Math.abs(x));
  for (let x = -32; x < 32; x += 4) {
    for (const side of [-1, 1]) {
      const z = side * slice(x),
        v = side * slice(x + 4);
      f.face(iron, [x, -0.5, z * 0.78], [x + 4, -0.5, v * 0.78], [x + 4, 1.88, v], [x, 1.88, z]);
      f.face(green, [x, 1.88, z], [x + 4, 1.88, v], [x + 4, 2.45, v], [x, 2.45, z]);
      f.face(steel, [x, 2.45, 0], [x + 4, 2.45, 0], [x + 4, 2.45, v], [x, 2.45, z]);
    }
  }
  for (const s of [-1, 1]) {
    const x = 32 * s;
    f.block(iron, x, 0.826, 0, 0.12, 2.29, 2 * slice(x));
    f.block(white, x, 2.25, 0, 0.14, 0.46, 2 * slice(x));
    f.block(iron, s * 9, 3.96, 0, 15.7, 3.04, 10.72);
    // Enclosed stairwells and open car deck ports.
    for (let j = -23; j <= 23; j += 4.6) {
      const w = Math.abs(j) < 5 ? 2.06 : 0.54;
      f.block(white, j, 4.07, 6.58 * s, w, 3.46, 0.38);
    }
    f.block(white, 0, 6.83, s * 6.91, 53.5, 1.48, 0.41);
    f.block(green, 0, 6.22, s * 7.12, 53.5, 0.4, 0.11);
    for (let j = -13; j <= 13; j++) {
      f.face(
        iron,
        [1.82 * j - 0.75, 7.46, 6.86 * s],
        [1.82 * j + 0.75, 7.46, 6.86 * s],
        [1.82 * j + 0.75, 8.89, 6.86 * s],
        [1.82 * j - 0.75, 8.89, 6.86 * s],
      );
    }
    // The twin wheelhouses have green visors and narrow bridge windows.
    f.block(white, 19 * s, 10.07, 0, 7.57, 1.14, 9.02);
    f.block(glass, 19 * s, 11.16, 0, 7.82, 1.11, 9.26);
    for (let n = -2; n <= 2; n++) f.block(white, s * 19 + n * 1.56, 11.16, 0, 0.161, 1.16, 9.31);
    f.block(green, s * 19, 11.98, 0, 8.25, 0.477, 10.01);
    f.cylinder(white, s * 19, 12.19, 0, 4.71, 0.142, 0.082);
    f.block(white, s * 19, 14.41, 0, 0.144, 0.152, 3.03);
    f.block(cream, s * 19, 16.91, 0, 0.41, 0.39, 0.38);
    f.block(0xdc5025, 11 * s, 9.82, 0, 4.3, 0.84, 12.7);
    f.block(white, 6 * s, 9.42, 0, 0.121, 0.46, 13.82);
    for (let i = 0; i < 3; i++) {
      const dx = 2.84 * i;
      f.face(
        i === 0 ? 0xf8e9ce : 0x9bbcca,
        [-31 + dx, 0.047, s * 4.22],
        [-49 + dx, 0.049, s * 9.12],
        [-35 + dx, 0.051, s * 4.59],
      );
    }
  }
  f.block(white, 0, 5.87, 0, 53.27, 0.89, 14.15);
  f.block(white, 0, 8.09, 0, 49.74, 2.12, 13.6);
  f.block(white, 0, 9.12, 0, 52.56, 0.53, 14.34);
  f.block(green, 0, 9.46, 0, 52.61, 0.19, 14.41);
  f.block(white, 0, 10.53, 0, 13.55, 2.18, 10.83);
  f.block(green, 0, 13.06, 0, 5.04, 4.21, 4.24);
  f.block(white, 0, 13.46, 0, 5.16, 0.593, 4.36);
  f.block(iron, 0, 15.17, 0, 5.25, 0.86, 4.51);
  return f;
}

function elevator() {
  const cage = new Paint();
  cage.block(gold, 0, 0, 0, 1.94, 3.57, 1.69);
  for (const y of [-0.846, 0.846]) {
    cage.block(glass, 0, y, 0, 1.982, 1.08, 1.81);
    for (const x of [-0.712, 0, 0.712]) cage.block(cream, x, y, 0, 0.087, 1.28, 1.862);
  }
  for (const y of [-1.79, 1.79]) cage.block(cream, 0, y, 0, 2.05, 0.15, 1.81);
  return cage;
}

/** Time comes solely from the ride. Replaying a frame holds all six poses,
 * including the unloaded cage on the tower and the individual wheel cabins. */
export class SeattleLandmarks {
  readonly root = new Group();
  private readonly paint = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
  private readonly steamPaint = new MeshBasicMaterial({
    color: 0xffead8,
    opacity: 0.19,
    transparent: true,
    depthWrite: false,
  });
  private readonly geometries = new Set<BufferGeometry>();
  private readonly fish = this.part(salmon());
  private readonly scale = this.part(scale());
  private readonly ferry = this.part(ferry());
  private readonly rim = this.part(greatWheel());
  private readonly cage = this.part(elevator());
  private readonly steam = new Group();
  private readonly wheel = new Group();
  private readonly cabins = new InstancedMesh(cabin().geometry(), this.paint, cabins);
  private readonly matrix = new Matrix4();
  private readonly p: CoursePlace = { x: 0, y: 0, z: 0, heading: 0, pitch: 0 };
  private readonly readings = {
    salmonFlight: null as number | null,
    scaleSwing: null as number | null,
    steamRise: null as number | null,
    ferryTravel: null as number | null,
    wheelAngle: null as number | null,
    liftHeight: null as number | null,
  };

  private part(shape: Paint) {
    const geo = shape.geometry();
    this.geometries.add(geo);
    return new Mesh(geo, this.paint);
  }

  constructor(private readonly course: Course) {
    const stall = new Group();
    const a = course.place(1795.5, -7.57, this.p);
    stall.position.set(a.x, a.y, a.z);
    stall.rotation.y = a.heading + PI / 2 - 0.21;
    stall.add(this.fish);
    const b = course.place(3385.5, 7.57, this.p);
    const angle = b.heading + PI / 2 + 0.21;
    // Suspend the dial from the centre beam, ahead of the hanging peppers.
    this.scale.position.set(b.x - 1.13 * sin(angle), b.y + 3.8, b.z - 1.13 * cos(angle));
    this.scale.rotation.y = angle;
    const cup = course.place(5228, 9.12, this.p);
    this.steam.position.set(cup.x, cup.y, cup.z);
    this.steam.rotation.y = cup.heading + PI / 2 - 0.63;
    const puff = new SphereGeometry(1, 8, 5);
    this.geometries.add(puff);
    for (let j = 0; j < 11; j++) this.steam.add(new Mesh(puff, this.steamPaint));
    const hub = course.place(7771, -70, this.p);
    this.wheel.position.set(hub.x, 31, hub.z);
    this.wheel.rotation.y = hub.heading + PI / 2 - 0.75;
    this.cabins.setColorAt(cabins - 1, new Color(0x343f4b));
    this.wheel.add(this.part(struts()), this.rim, this.cabins);
    const tower = course.place(10158, -102.82, this.p);
    this.cage.position.set(tower.x, 0, tower.z);
    this.cage.rotation.y = tower.heading + PI / 2;
    this.root.add(stall, this.scale, this.steam, this.wheel, this.ferry, this.cage);
  }

  update(metres: number, time: number) {
    this.fish.visible = Math.abs(metres - 1795.5) < 155;
    this.readings.salmonFlight = null;
    if (this.fish.visible) {
      // A shoulder-height throw over the ice, then a turn in the vendor's
      // hands before the return pass. The tangent sets the head angle.
      const phase = (time * 0.44 + 0.37) % 2;
      const leg = phase % 1;
      const flight = Math.min(1, leg / 0.77);
      const hand = Math.max(0, (leg - 0.77) / 0.23);
      const mix = hand * hand * (3 - 2 * hand);
      const across = phase < 1 ? flight : 1 - flight;
      const h = 1.43 + 6.14 * flight * (1 - flight);
      this.fish.position.set(2.48 - 5.02 * across, h, 1.48 - 2.99 * across);
      const yaw = (phase < 1 ? PI : 0) - 0.54 - PI * mix;
      this.fish.rotation.set(0, yaw, Math.atan(1.05 * (1 - 2 * flight + 2 * mix)), 'YXZ');
      this.readings.salmonFlight = this.fish.position.y;
    }
    this.scale.visible = Math.abs(metres - 3385.5) < 183;
    this.scale.rotation.z = 0.114 * sin(2.32 * time + 0.55);
    this.readings.scaleSwing = this.scale.visible ? this.scale.rotation.z : null;
    this.steam.visible = Math.abs(metres - 5228) < 142;
    this.readings.steamRise = null;
    if (this.steam.visible) {
      for (let j = 0; j < this.steam.children.length; j++) {
        const m = this.steam.children[j]!;
        const age = (time * 0.443 + j / this.steam.children.length) % 1;
        const w = 0.027 + 0.246 * age;
        m.position.set(
          -0.798 - 0.28 * age,
          1.33 + 1.63 * age,
          3.72 + 0.24 * sin(6 * age + time * 0.42) * age,
        );
        m.scale.set(w, 1.3 * w, w);
      }
      this.readings.steamRise = this.steam.children[0]!.position.y;
    }
    this.ferry.visible = Math.abs(metres - 7715) < 544;
    this.readings.ferryTravel = null;
    if (this.ferry.visible) {
      // An elongated crossing offshore. Turn on the tangent at each end so
      // the wake remains behind the hull as the boat heads back.
      const phase = time * 0.035;
      const p = this.course.place(7715 + 129 * sin(phase), -138 + 24 * cos(phase), this.p);
      this.ferry.position.set(p.x, 0.25 + 0.065 * sin(time), p.z);
      this.ferry.rotation.y = p.heading + PI / 2 + Math.atan2(24 * sin(phase), 129 * cos(phase));
      this.readings.ferryTravel = this.ferry.position.x;
    }
    this.wheel.visible = Math.abs(metres - 7771) < 654;
    this.readings.wheelAngle = null;
    if (this.wheel.visible) {
      const a = time * 0.038;
      this.rim.rotation.z = a;
      // Move each cabin about its pivot without inheriting the rim rotation.
      for (let j = 0; j < cabins; j++) {
        const theta = a + (j * turn) / cabins;
        this.cabins.setMatrixAt(
          j,
          this.matrix.makeTranslation(rimRadius * cos(theta), rimRadius * sin(theta) - 1.02, 0),
        );
      }
      this.cabins.instanceMatrix.needsUpdate = true;
      this.readings.wheelAngle = this.rim.rotation.z;
    }
    this.cage.visible = Math.abs(metres - 10158) < 514;
    this.cage.position.y = 30.33 + 19.27 * sin(time * 0.155 + 0.37);
    this.readings.liftHeight = this.cage.visible ? this.cage.position.y : null;
  }

  report() {
    return this.readings;
  }

  dispose() {
    this.root.clear();
    this.cabins.dispose();
    this.cabins.geometry.dispose();
    for (const g of this.geometries) g.dispose();
    this.paint.dispose();
    this.steamPaint.dispose();
  }
}
