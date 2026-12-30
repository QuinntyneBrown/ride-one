import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Object3D,
  SphereGeometry,
} from 'three/webgpu';
import type { Course } from './course';

const white = 0xfff7db,
  indigo = 0x23468b;
function panel(c: number, root: number[], colours: number[], ...xyz: number[]) {
  const dye = new Color(c);
  for (let i = 0; i < xyz.length; i += 3) colours.push(dye.r, dye.g, dye.b);
  root.push(...xyz);
}
function surface(points: number[], colours: number[]) {
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(points, 3));
  geo.setAttribute('color', new Float32BufferAttribute(colours, 3));
  return geo;
}

function yacht(spot: number) {
  const xyz: number[] = [],
    col: number[] = [];
  // Two triangular sails, the top panel trimmed to the club colour.
  panel(white, xyz, col, 0, 0.12, -0.57, 0, 1.49, -0.01, 0, 0.21, -0.02);
  panel(white, xyz, col, 0, 0.19, 0, 0, 1.23, 0, 0, 0.19, 0.69);
  panel(spot, xyz, col, 0, 1.23, 0, 0, 0.19, 0.69, 0, 1.92, 0);
  for (const s of [-1, 1]) {
    panel(indigo, xyz, col, 0, 0.04, -0.77, s * 0.17, 0.18, 0.61, 0, 0.02, 0.48);
    panel(spot, xyz, col, 0, 0.04, -0.77, s * 0.17, 0.18, 0.61, 0, 0.18, -0.77);
    panel(white, xyz, col, 0, 0.18, -0.77, s * 0.17, 0.18, 0.61, 0, 0.18, 0.61);
  }
  return surface(xyz, col);
}

function flagCloth() {
  const xyz: number[] = [],
    col: number[] = [];
  for (let j = 0; j < 4; j++) {
    const x = [-20.45, -14.9, 14.9, 20.45][j]!;
    for (let i = 0; i < 18; i++) {
      const u = x + i * 0.18,
        v = u + 0.18;
      for (let k = 0; k < 9; k++) {
        const top = 12.04 - k * 0.2,
          bot = top - 0.2;
        // Keep the maple and four small fleurs legible at road distance.
        const dh = Math.abs(i - 8.5);
        const maple = [0, 1, 1, 2, 3, 2, 1, 1, 0][k]!;
        const fleur =
          (dh === 4.5 && (k === 1 || k === 3 || k === 5 || k === 7)) ||
          (Math.abs(dh - 4.5) <= 1 && (k === 2 || k === 6));
        const c =
          j === 0 || j === 3
            ? i < 4 || i > 13 || dh < maple
              ? 0xd72e38
              : white
            : k === 4 || i === 8 || i === 9 || fleur
              ? white
              : indigo;
        panel(c, xyz, col, u, top, 0, u, bot, 0, v, top, 0, v, top, 0, u, bot, 0, v, bot, 0);
      }
    }
  }
  return surface(xyz, col);
}

function beacon() {
  const xyz: number[] = [],
    col: number[] = [];
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2;
    const x = Math.cos(angle),
      z = Math.sin(angle);
    panel(
      0xffdb80,
      xyz,
      col,
      0,
      0.1,
      0,
      3 * x + z * 0.3,
      0.3,
      3 * z - x * 0.3,
      3 * x - z * 0.3,
      0.3,
      3 * z + x * 0.3,
    );
    panel(
      0xfffff0,
      xyz,
      col,
      3 * x + z * 0.46,
      0.96,
      3 * z - x * 0.46,
      3 * x - z * 0.46,
      0.96,
      3 * z + x * 0.46,
      3 * x,
      0.08,
      3 * z,
    );
  }
  return surface(xyz, col);
}

// World axes in a frame aligned with the road at each landmark. In the
// Blender model, +X runs up the road and +Y points left.
function anchor(course: Course, metres: number, lane: number, height: number) {
  const p = course.place(metres, lane);
  const root = new Group();
  root.position.set(p.x, p.y + height, p.z);
  root.rotation.y = p.heading;
  return root;
}

export class MontrealOverlook extends Group {
  private readonly light = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
  private readonly yachts = [0xffc221, 0xe44b34, 0xfffefe].map(
    (t) => new Mesh(yacht(t), this.light),
  );
  private readonly pennants = new Mesh(flagCloth(), this.light);
  private readonly cloth = this.pennants.geometry.getAttribute('position');
  private readonly postX = [-20.45, -14.9, 14.9, 20.45];
  private readonly base = (this.cloth.array as Float32Array).slice();
  private readonly lamp = new Mesh(beacon(), this.light);
  private readonly shore: Group;
  private readonly city: Group;
  sailHeading: number | null = null;
  flagWave: number | null = null;
  beaconTurn: number | null = null;
  constructor(course: Course) {
    super();
    this.shore = anchor(course, 13076, -42, -2.74);
    this.shore.add(...this.yachts);
    this.city = anchor(course, 24580, 0, 0);
    this.lamp.position.set(-141, 17.46, -14);
    this.city.add(this.lamp);
    const landing = anchor(course, 24592, 35, 0);
    // Align the flags with the chalet steps, nine metres out from the entrance.
    landing.rotation.y += 0.43;
    this.pennants.position.x = -9;
    this.pennants.rotation.y = Math.PI / 2;
    landing.add(this.pennants);
    this.add(this.shore, this.city, landing);
  }
  update(metres: number, time: number) {
    this.shore.visible = Math.abs(metres - 13076) < 209;
    this.city.visible = this.pennants.visible = Math.abs(metres - 24580) < 237;
    this.visible = this.shore.visible || this.city.visible;
    this.sailHeading = this.flagWave = this.beaconTurn = null;
    if (this.shore.visible) {
      for (let i = 0; i < this.yachts.length; i++) {
        const t = time * (0.139 - i * 0.018) + i * 1.45;
        const boat = this.yachts[i]!;
        const r = 7 + 1.7 * i;
        boat.position.set(
          12 - i * 9.6 + 3.48 * Math.cos(t),
          0.014 + 0.019 * Math.sin(3.73 * t),
          21 - i * 16.8 + r * Math.sin(t),
        );
        boat.rotation.set(
          0,
          Math.atan2(3.48 * Math.sin(t), -r * Math.cos(t)),
          0.115 * Math.sin(t * 2.77),
          'YXZ',
        );
      }
      this.sailHeading = this.yachts[0]!.rotation.y;
    }
    if (this.city.visible) {
      this.beaconTurn = this.lamp.rotation.y = time * ((2 * Math.PI) / 32);
      for (let i = 0; i < this.cloth.count; i++) {
        const u = this.base[i * 3]!,
          v = this.base[i * 3 + 1]!;
        const x = u - this.postX[Math.floor((i * 4) / this.cloth.count)]!;
        this.cloth.setZ(i, x * 0.129 * Math.sin(4.18 * time - x * 3 + v * 0.83 + u * 0.7));
        this.cloth.setY(i, v - 0.038 * x * x + 0.047 * x * Math.sin(time * 3 - x * 2));
      }
      this.cloth.needsUpdate = true;
      this.flagWave = this.cloth.getZ(this.cloth.count - 1);
    }
  }
  override dispose() {
    super.dispose();
    this.clear();
    for (const m of [...this.yachts, this.pennants, this.lamp]) m.geometry.dispose();
    this.light.dispose();
  }
}

// All parts of a pedestrian share one draw. Knees flex on the recovery
// stroke and the opposite arm swings forward.
export class ParkVisitor extends InstancedMesh<SphereGeometry, MeshLambertMaterial> {
  private readonly jointTransform = new Object3D();
  private readonly tint = new Color();
  private painted = false;
  constructor(
    private readonly jacket: number,
    private readonly running: boolean,
  ) {
    super(new SphereGeometry(1, 9, 6), new MeshLambertMaterial(), 24);
    this.pose(0);
  }
  private part(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    angle = 0,
  ) {
    const p = this.jointTransform;
    p.position.set(x, y, z);
    p.scale.set(w, h, d);
    p.rotation.x = angle;
    p.updateMatrix();
    this.setMatrixAt(this.count, p.matrix);
    if (!this.painted) this.setColorAt(this.count, this.tint.setHex(c));
    this.count++;
  }
  pose(phase: number) {
    this.count = 0;
    const face = 0xb87e59,
      slate = 0x252e40;
    const lean = this.running ? 0.18 : 0.059;
    const hip =
      (this.running ? 0.931 : 0.908) + (this.running ? 0.026 : 0.042) * Math.cos(phase * 2);
    this.part(0x9a8268, 0, 0.022, 0.06, 0.219, 0.018, 0.41);
    this.part(this.jacket, 0, hip + 0.29, -lean * 0.52, 0.229, 0.39, 0.163, -lean);
    this.part(white, 0, hip + 0.28, 0.126 - lean * 0.52, 0.183, 0.025, 0.032);
    this.part(face, 0, hip + 0.73, -lean, 0.142, 0.176, 0.139);
    this.part(slate, 0, hip + 0.824, -lean + 0.01, 0.151, 0.104, 0.151);
    this.part(this.jacket, 0, hip + 0.863, -lean - 0.033, 0.153, 0.098, 0.171);
    this.part(slate, 0, hip + 0.72, -lean - 0.108, 0.151, 0.039, 0.059);
    for (const side of [-1, 1]) {
      const swing = side * Math.sin(phase);
      const thigh = (this.running ? 0.59 : 0.43) * swing + 0.14;
      const knee = thigh - (this.running ? 0.22 + 1.1 * Math.max(0, side * Math.cos(phase)) : 0.28);
      const ky = hip - 0.43 * Math.cos(thigh),
        kz = -0.43 * Math.sin(thigh);
      this.part(slate, side * 0.105, (hip + ky) / 2, kz / 2, 0.094, 0.26, 0.107, thigh);
      const z = kz - 0.42 * Math.sin(knee),
        y = ky - 0.42 * Math.cos(knee);
      this.part(
        this.running ? face : slate,
        side * 0.106,
        (ky + y) / 2,
        (kz + z) / 2,
        0.073,
        0.244,
        0.081,
        knee,
      );
      this.part(white, side * 0.106, Math.max(0.064, y - 0.038), z - 0.051, 0.087, 0.065, 0.162);
      const upper = -swing * (this.running ? 0.62 : 0.37) - 0.3;
      const elbow = upper + (this.running ? 1.48 : 0.61);
      const ey = hip + 0.45 - 0.299 * Math.cos(upper),
        ez = -lean - 0.299 * Math.sin(upper);
      this.part(
        this.jacket,
        side * 0.209,
        ey + 0.147 * Math.cos(upper),
        ez + 0.147 * Math.sin(upper),
        0.082,
        0.191,
        0.079,
        upper,
      );
      this.part(
        this.jacket,
        side * 0.211,
        ey - 0.145 * Math.cos(elbow),
        ez - 0.145 * Math.sin(elbow),
        0.068,
        0.167,
        0.066,
        elbow,
      );
      this.part(
        face,
        side * 0.211,
        ey - 0.31 * Math.cos(elbow),
        ez - 0.31 * Math.sin(elbow),
        0.061,
        0.084,
        0.074,
        elbow,
      );
    }
    this.painted = true;
    this.instanceMatrix.needsUpdate = true;
    return Math.sin(phase);
  }
  release() {
    this.geometry.dispose();
    this.material.dispose();
    this.dispose();
  }
}
