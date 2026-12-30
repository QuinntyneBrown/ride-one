import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  DoubleSide,
  SphereGeometry,
  Vector3,
} from 'three/webgpu';

import type { Course } from './course';

// Local coordinates for the moving groups. At heading zero +X is to the rider’s
// right, Y is up and -Z runs along the road. Bake soft shading into each batch.
type Spot = [number, number, number];
const brass = 0xe7b95a;
const steel = 0xc0cccd;
const iron = 0x191b20;
const ivory = 0xfff9ed;
const yellow = 0xf7b035;
const glass = 0x294757;

class Parts {
  private readonly parts: BufferGeometry[] = [];

  add(shape: BufferGeometry, tint: number, x: number, y: number, z: number) {
    const normal = shape.getAttribute('normal');
    const paint = new Float32Array(normal.count * 3);
    const c = new Color(tint);
    for (let i = 0; i < normal.count; i++) {
      const light = 0.76 + normal.getY(i) * 0.23 + normal.getZ(i) * 0.08 - normal.getX(i) * 0.15;
      paint[3 * i] = c.r * light;
      paint[3 * i + 1] = c.g * light;
      paint[3 * i + 2] = c.b * light;
    }
    shape.deleteAttribute('uv');
    shape.deleteAttribute('normal');
    this.parts.push(shape.translate(x, y, z).setAttribute('color', new BufferAttribute(paint, 3)));
  }

  box(x: number, y: number, z: number, w: number, h: number, d: number, tint: number) {
    this.add(new BoxGeometry(w, h, d), tint, x, y, z);
  }

  ellipsoid(x: number, y: number, z: number, w: number, h: number, d: number, tint: number) {
    this.add(new SphereGeometry(1, 9, 6).scale(w, h, d), tint, x, y, z);
  }

  stem(a: Spot, b: Spot, base: number, tip: number, c: number, n = 6) {
    const axis = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const rod = new CylinderGeometry(tip, base, axis.length(), n);
    rod.rotateZ(-Math.acos(axis.y / axis.length())).rotateY(-Math.atan2(axis.z, axis.x));
    this.add(rod, c, (b[0] + a[0]) / 2, (b[1] + a[1]) / 2, (b[2] + a[2]) / 2);
  }

  sheet(c: number, a: Spot, b: Spot, d: Spot, e: Spot) {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute([...a, ...b, ...d, ...e], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.computeVertexNormals();
    this.add(g, c, 0, 0, 0);
  }

  join() {
    const shape = mergeGeometries(this.parts);
    for (const item of this.parts) item.dispose();
    return shape;
  }
}

function blades() {
  const b = new Parts();
  for (let i = 0; i < 22; i++) {
    const angle = i * 2.4,
      x = Math.sin(angle),
      z = Math.cos(angle);
    const h = 0.72 + 0.32 * Math.sin(i * 1.53),
      len = 0.7 - 0.3 * h;
    const knee: Spot = [x * len * 0.75, h * 0.69, z * len * 0.75];
    b.sheet(
      i % 2 ? 0xe0bc73 : 0xa67437,
      [x * 0.1 - z * 0.045, 0, z * 0.1 + x * 0.045],
      [x * 0.1 + z * 0.045, 0, z * 0.1 - x * 0.045],
      knee,
      [x * len - z * 0.01, h, z * len + x * 0.01],
    );
    if (i % 3 === 0) {
      b.stem([x * 0.085, 0, z * 0.085], [x * len, h + 0.32, z * len], 0.012, 0.008, brass, 3);
      b.stem(
        [x * len, h + 0.32, z * len],
        [x * len * 1.08, h + 0.49, z * len * 1.08],
        0.04,
        0.005,
        0xf2dfa3,
        4,
      );
    }
  }
  return b;
}

function amakihi() {
  const b = new Parts();
  b.ellipsoid(0, 0, 0.02, 0.105, 0.112, 0.182, 0xffed27);
  b.ellipsoid(0, 0.069, -0.128, 0.084, 0.092, 0.099, 0xcdea36);
  b.stem([0, 0.06, -0.2], [0, 0.046, -0.287], 0.023, 0.012, iron);
  b.stem([0, 0.046, -0.287], [0, 0.009, -0.331], 0.012, 0.003, iron);
  for (const s of [-1, 1]) {
    b.ellipsoid(s * 0.073, 0.086, -0.158, 0.014, 0.017, 0.017, iron);
    b.stem([0, 0.023, 0.132], [s * 0.055, 0.08, 0.343], 0.052, 0.026, 0x6a6d31, 5);
  }
  return b;
}

function wing(side: number) {
  const b = new Parts();
  const elbow: Spot = [side * 0.172, 0.048, -0.106];
  b.sheet(0x868836, [0, 0, -0.08], elbow, [side * 0.295, 0.032, 0.036], [0, 0, 0.105]);
  for (let i = 0; i < 7; i++) {
    const z = 0.215 - i * 0.031;
    const x = side * (0.129 + i * 0.051);
    b.sheet(
      i % 2 ? 0x717531 : 0x5d602a,
      [side * 0.05, 0, 0.057],
      elbow,
      [x, 0.025, z],
      [x - side * 0.058, 0.012, z + 0.048],
    );
  }
  return b;
}

function ranger() {
  const b = new Parts(),
    khaki = 0x5c563e,
    skin = 0xb76e49;
  for (const s of [-1, 1]) {
    b.stem([s * 0.16, 0.08, 0], [s * 0.09, 0.96, 0], 0.084, 0.122, khaki);
    b.box(s * 0.16, 0.07, 0.044, 0.155, 0.142, 0.32, 0x422c22);
    b.box(s * 0.251, 1.38, 0, 0.13, 0.21, 0.22, khaki);
  }
  b.box(0, 1.19, 0, 0.467, 0.59, 0.3, 0xf88121);
  b.box(0, 1.06, 0, 0.476, 0.079, 0.31, 0xe7f845);
  b.box(0, 1.19, 0.151, 0.022, 0.59, 0.014, khaki);
  for (const s of [-1, 1]) b.box(s * 0.13, 1.318, 0.16, 0.079, 0.36, 0.013, 0xe7f845);
  b.stem([0.25, 1.32, 0], [0.36, 1.09, 0.12], 0.066, 0.06, skin);
  b.stem([0.36, 1.09, 0.12], [0.29, 0.898, 0.16], 0.06, 0.05, skin);
  b.ellipsoid(0.29, 0.887, 0.163, 0.053, 0.085, 0.044, skin);
  b.ellipsoid(0, 1.626, 0.016, 0.126, 0.175, 0.135, skin);
  b.box(0, 1.671, 0.122, 0.246, 0.05, 0.05, iron);
  b.stem([0, 1.76, 0], [0, 1.79, 0], 0.238, 0.226, 0xe4c18f, 12);
  b.stem([0, 1.79, 0], [0, 1.894, 0], 0.131, 0.104, khaki, 10);
  return b;
}

function signal() {
  const b = new Parts();
  b.stem([0, 0, 0], [-0.258, 0, 0.08], 0.073, 0.064, 0xb76e49);
  b.stem([-0.258, 0, 0.08], [-0.485, 0.16, 0.16], 0.064, 0.042, 0xc57b4f);
  b.ellipsoid(-0.52, 0.2, 0.168, 0.083, 0.102, 0.042, ivory);
  b.stem([-0.52, 0.2, 0.156], [-0.52, 0.58, 0.156], 0.024, 0.026, iron);
  b.stem([-0.52, 0.58, 0.13], [-0.52, 0.58, 0.2], 0.181, 0.181, ivory, 8);
  b.stem([-0.52, 0.58, 0.127], [-0.52, 0.58, 0.204], 0.148, 0.148, 0xdf3b22, 8);
  return b;
}

function loader() {
  const b = new Parts();
  for (const side of [-1, 1]) {
    const x = side * 1.131;
    for (const z of [-1.67, 1.53]) {
      b.stem([side * 0.81, 0.828, z], [side * 1.48, 0.828, z], 0.815, 0.815, iron, 18);
      b.stem([x, 0.828, z], [side * 1.5, 0.828, z], 0.47, 0.46, yellow, 16);
      b.stem([x, 0.828, z], [side * 1.54, 0.828, z], 0.217, 0.198, 0xa46216, 10);
      for (let i = 0; i < 16; i++) {
        const t = (i * Math.PI) / 8;
        b.add(
          new BoxGeometry(0.65, 0.075, 0.126).rotateX(t),
          0x393533,
          x,
          0.828 + 0.803 * Math.cos(t),
          z + 0.803 * Math.sin(t),
        );
      }
      b.box(x, 1.774, z, 0.87, 0.165, 1.9, yellow);
    }
    b.box(side * 1.247, 1, -0.016, 0.125, 1.017, 0.925, 0x343437);
    for (let i = 0; i < 4; i++)
      b.box(side * 1.3, 0.6 + i * 0.253, -0.016, 0.194, 0.05, 0.83, steel);
    for (const z of [-1.44, 0.596]) {
      b.stem([side * 0.989, 2, z], [side * 0.89, 3.716, z * 0.77], 0.08, 0.08, iron);
    }
    b.box(side * 1.116, 2.301, 0.89, 0.328, 0.226, 0.227, ivory);
    b.box(side * 1.035, 2.056, -2.157, 0.07, 0.38, 0.963, iron);
  }
  b.box(0, 1.114, 0, 2.24, 0.756, 5.15, iron);
  b.box(0, 1.75, -0.61, 2.082, 0.787, 4.884, yellow);
  b.box(0, 2.784, -0.384, 1.786, 1.418, 1.667, glass);
  b.box(0, 3.527, -0.384, 2.126, 0.185, 1.974, yellow);
  b.box(0, 3.664, -0.364, 2.23, 0.105, 2.063, iron);
  b.stem([0, 3.691, -0.442], [0, 3.96, -0.442], 0.147, 0.125, 0xff7723);
  b.stem([0.675, 2.01, -1.823], [0.675, 3.38, -1.823], 0.12, 0.11, iron);
  return b;
}

// Bucket and lift arms rotate together around the front of the frame.
function scoop() {
  const b = new Parts();
  for (const side of [-1, 1]) {
    const x = side * 0.792;
    b.stem([x, 0, 0], [x, 0.371, 1.344], 0.182, 0.237, yellow, 5);
    b.stem([x, 0.371, 1.344], [x, -0.69, 2.975], 0.238, 0.187, yellow, 5);
    b.stem([x, -0.256, 0.108], [x, 0.278, 1.268], 0.073, 0.069, steel);
    b.stem([x, -0.648, 2.856], [x, -0.243, 3.029], 0.078, 0.081, iron);
    const w = side * 1.76;
    b.sheet(0x413b35, [w, -1.431, 2.99], [w, -1.431, 4.408], [w, -1.026, 4.003], [w, 0.051, 2.976]);
  }
  b.stem([-0.957, 0.234, 1.406], [0.957, 0.234, 1.406], 0.208, 0.206, yellow);
  b.box(0, -0.663, 2.971, 3.56, 1.568, 0.154, 0x4f483b);
  b.box(0, -1.409, 3.673, 3.56, 0.137, 1.57, iron);
  b.box(0, 0.092, 3.004, 3.59, 0.158, 0.244, yellow);
  for (let i = -4; i <= 4; i++) b.box(i * 0.392, -1.4, 4.502, 0.237, 0.138, 0.36, 0x554b42);
  return b;
}

function shutter() {
  const b = new Parts();
  b.box(0, 0, 0, 3.19, 15.4, 0.53, 0xbbccde);
  for (const s of [-1, 1]) b.box(s * 1.43, 0, 0.28, 0.128, 15.58, 0.12, 0x748797);
  for (let j = 0; j < 9; j++) b.box(0, -7.16 + j * 1.79, 0.28, 2.8, 0.088, 0.104, 0x9faeb9);
  return b;
}

function cups() {
  const b = new Parts();
  b.stem([0, -0.17, 0], [0, 0.17, 0], 0.126, 0.103, steel, 10);
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3,
      x = 0.782 * Math.cos(a),
      z = 0.782 * Math.sin(a);
    b.stem([0, 0, 0], [x, 0, z], 0.062, 0.034, iron);
    b.add(new SphereGeometry(0.248, 12, 6, 0, Math.PI).rotateY(-a), iron, x, 0, z);
    b.add(
      new SphereGeometry(0.218, 12, 6, 0, Math.PI).rotateY(-a),
      steel,
      x + 0.018 * Math.sin(a),
      0,
      z - 0.018 * Math.cos(a),
    );
  }
  return b;
}

/** Six roadside rigs. Only the actuated parts need separate batches. */
export class MaunaKeaLandmarks {
  readonly root = new Group();
  readonly drawn = {
    tussockLean: null as number | null,
    wingAngle: null as number | null,
    rangerSignal: null as number | null,
    bucketPitch: null as number | null,
    shutterGap: null as number | null,
    weatherRotor: null as number | null,
  };
  private readonly colour = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
  private readonly geometries: BufferGeometry[] = [];
  private mesh(parts: Parts) {
    const shape = parts.join();
    this.geometries.push(shape);
    return new Mesh(shape, this.colour);
  }

  private readonly grass = this.mesh(blades());
  private readonly tussocks = new Group();
  private readonly canopy = new Group();
  private readonly bird = this.mesh(amakihi());
  private readonly left = this.mesh(wing(-1));
  private readonly right = this.mesh(wing(1));
  private readonly guide = this.mesh(ranger());
  private readonly wave = this.mesh(signal());
  private readonly tractor = this.mesh(loader());
  private readonly arm = this.mesh(scoop());
  private readonly aperture = new Group();
  private readonly east = this.mesh(shutter());
  private readonly west = this.east.clone();
  private readonly rotor = this.mesh(cups());

  constructor(course: Course) {
    const place = (group: Group | Mesh, d: number, lane: number, up: number, yaw = 0) => {
      const p = course.place(d, lane);
      group.position.set(p.x, p.y + up, p.z);
      group.rotation.y = p.heading + yaw;
      this.root.add(group);
    };
    this.root.add(this.tussocks);
    for (let i = 0; i < 14; i++) {
      const tuft = i === 0 ? this.grass : this.grass.clone();
      const d = 82 + i * 0.674;
      const p = course.place(d, (i % 2 ? 1 : -1) * (4.77 + (i % 4) * 0.37));
      tuft.position.set(p.x, p.y - 0.18, p.z);
      // Share a local sway axis, angled across the road.
      tuft.rotation.y = p.heading;
      tuft.scale.setScalar(1.06 - 0.21 * Math.cos(i * 1.684));
      this.tussocks.add(tuft);
    }
    place(this.canopy, 4425, 0, 3.58);
    this.canopy.add(this.bird);
    this.bird.scale.setScalar(1.28);
    this.bird.add(this.left, this.right);
    this.left.position.x = -0.054;
    this.right.position.x = 0.054;
    place(this.guide, 8992, 5.51, 0.012, -0.37);
    this.guide.add(this.wave);
    this.wave.position.set(-0.239, 1.416, 0.027);
    place(this.tractor, 14756, 8.82, -0.109, 0.358);
    this.tractor.add(this.arm);
    this.arm.position.set(0, 1.566, 1.282);
    place(this.aperture, 22004, 18, 12.27, -0.365);
    this.aperture.add(this.east, this.west);
    this.east.position.z = this.west.position.z = 9.628;
    place(this.rotor, 25260, 7.42, 6.58);
  }

  update(metres: number, time: number) {
    const view = this.drawn;
    this.tussocks.visible = metres < 192;
    if (this.tussocks.visible) {
      for (let i = 0; i < this.tussocks.children.length; i++) {
        const phase = time * 3.3 - i * 0.265;
        this.tussocks.children[i]!.rotation.z =
          0.21 + 0.166 * Math.sin(phase) + 0.087 * Math.sin(phase * 2.25);
      }
    }
    view.tussockLean = this.tussocks.visible ? this.grass.rotation.z : null;
    this.canopy.visible = Math.abs(metres - 4425) < 153;
    if (this.canopy.visible) {
      const t = time * 1.69;
      // A short circuit between flowering branches. Turn along the tangent.
      this.bird.position.set(
        -3.29 + 1.83 * Math.sin(t),
        0.381 * Math.sin(t * 2.53),
        1.86 * Math.cos(t),
      );
      this.bird.rotation.y = Math.atan2(-1.83 * Math.cos(t), 1.86 * Math.sin(t));
      this.bird.rotation.z = -0.18;
      this.left.rotation.z = 0.21 + 0.98 * Math.sin(time * 29 + 1.04);
      this.right.rotation.z = -this.left.rotation.z;
    }
    view.wingAngle = this.canopy.visible ? this.left.rotation.z : null;
    this.guide.visible = Math.abs(metres - 8992) < 207;
    this.wave.rotation.z = -0.22 + 0.453 * Math.sin(2.9 * time);
    view.rangerSignal = this.guide.visible ? this.wave.rotation.z : null;
    this.tractor.visible = Math.abs(metres - 14756) < 332;
    this.arm.rotation.x = -0.28 + 0.259 * Math.sin(1.218 * time);
    view.bucketPitch = this.tractor.visible ? this.arm.rotation.x : null;
    this.aperture.visible = Math.abs(metres - 22004) < 1120;
    this.east.position.x = 3.17 + 1.56 * Math.sin(time * 0.412);
    this.west.position.x = -this.east.position.x;
    view.shutterGap = this.aperture.visible
      ? this.east.position.x - this.west.position.x - 3.19
      : null;
    this.rotor.visible = Math.abs(metres - 25260) < 481;
    this.rotor.rotation.y = time * 4.83 + 0.391 * Math.sin(time * 1.24);
    view.weatherRotor = this.rotor.visible ? this.rotor.rotation.y : null;
  }

  dispose() {
    this.root.clear();
    for (const shape of this.geometries) shape.dispose();
    this.colour.dispose();
  }
}
