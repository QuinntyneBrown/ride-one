import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  Object3D,
  Mesh,
  MeshBasicMaterial,
  type Texture,
} from 'three/webgpu';
import { cos, cream, Paint, PI, sin, type Point, type Workshop } from './north-shore-kit';
import { BarrelRider } from './north-shore-people';

const slices = 72;
const spacing = 3;

// Cross section in fractions of the crest height. Each column travels at a
// different phase along the reef. Adjacent to the plunge, a concave face and
// a separate returning crest leave a hollow tube open above the board.
const reef = [
  [-3.8, -0.053, 0, 0.73],
  [-1.49, 0.25, 0.03, 0.57],
  [-0.78, 0.849, 0.17, 0.41],
  [-0.3, 0.967, 0.44, 0.365],
  [0, 1, 0.75, 0.35],
  [0.31, 0.912, 1, 0.34],
  [0.45, 0.805, 1, 0.35],
  [0.49, 0.76, 1, 0.36],
  [0.434, 0.76, 1, 0.39],
  [0.211, 0.848, 0.78, 0.43],
  [0.03, 0.871, 0.42, 0.49],
  [-0.052, 0.781, 0.1, 0.52],
  [-0.088, 0.556, 0, 0.566],
  [-0.011, 0.31, 0, 0.61],
  [0.182, 0.117, 0, 0.642],
  [0.51, 0.037, 0, 0.711],
  [1.11, 0.006, 0, 0.755],
  [1.78, -0.042, 0, 0.78],
] as const;

function sheet() {
  const count = (slices + 1) * reef.length;
  const surface = new BufferGeometry();
  const indices = [];
  const uv = new Float32Array(count * 2);
  for (let i = 0; i <= slices; i++) {
    for (let j = 0; j < reef.length; j++) {
      const q = i * reef.length + j;
      // Reverse the photographed foam streaks so they break with the left.
      uv[2 * q] = 0.92 - (0.857 * i) / slices;
      uv[2 * q + 1] = reef[j]![3];
      if (!i || !j) continue;
      const last = q - reef.length;
      indices.push(last - 1, q - 1, q, q, last, last - 1);
    }
  }
  surface.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3));
  surface.setAttribute('color', new BufferAttribute(new Float32Array(count * 3), 3));
  surface.setAttribute('uv', new BufferAttribute(uv, 2));
  surface.setIndex(indices);
  return surface;
}

function whiteWater() {
  // As the foam runs out, thin, unequal fingers leave strips of open water.
  const p = new Paint();
  for (let i = 0; i < 137; i++) {
    const x = i * 0.376 - 25.11;
    const z = 1.865 * sin(i * 0.057) + 0.637 * cos(i * 0.277) + 0.271 * sin(i * 0.65);
    const bright = i % 6 === 0 ? 0xbef1e5 : 0xfffef1;
    const r = 0.087 + 0.123 * (1 + sin(1.31 * i));
    p.bead(x, r * 0.33, z, 0.631, 0.72 * r, 0.658 + 0.261 * cos(i * 0.414), bright, 0x91e7e5);
    for (const d of [-0.411, 0.418, 0.973]) {
      const length = 0.63 + 0.477 * sin(i * 1.41 + d);
      p.face(
        [0xc4fcf2, 0xbef5f4, 0x8be3d9],
        [x - 0.468, 0.094, z + d],
        [x + 0.658, 0.088, z + d + 0.22],
        [x + sin(i) * 0.581, 0.081, z + d + length],
      );
    }
  }
  return p;
}

function crest() {
  const p = new Paint();
  for (let i = 0; i < 19; i++) {
    const t = i * 1.837,
      h = 0.118 + 0.059 * cos(i * 0.49);
    const x = 1.16 * cos(t),
      z = 0.381 * sin(t);
    p.bead(x, h * 0.313, z, 0.431, h, 0.369, cream, 0xb4f1dc);
    if (i % 3 === 1) {
      const lift = 0.136 + 0.104 * cos(i * 0.69);
      p.face(
        [0xf1fffe, 0xe6fefd, 0xa9ddd9],
        [x, 0.012, z],
        [x + 0.235, 0.034, z],
        [x + 0.415, lift, z - 0.498],
      );
    }
  }
  return p;
}

export class Breakers {
  readonly root = new Group();
  private readonly wave = sheet();
  private readonly paint: MeshBasicMaterial;
  private readonly foam: Mesh;
  private readonly top = new InstancedMesh(
    crest().geometry(),
    new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }),
    slices / spacing + 1,
  );
  private readonly flecks = new Object3D();
  private readonly rider: BarrelRider;
  private readonly wall: Mesh;
  private readonly spray: Mesh;
  private readonly positions = this.wave.getAttribute('position');
  private readonly colours = this.wave.getAttribute('color');
  private readonly reported = {
    waveCrest: null as number | null,
    foamFront: null as number | null,
    boardRoll: null as number | null,
  };

  constructor(shop: Workshop, water: Texture) {
    this.paint = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, map: water });
    this.wall = new Mesh(this.wave, this.paint);
    // The bounding sphere of the first frame cannot describe the next break.
    this.wall.frustumCulled = false;
    this.root.add(this.wall);
    this.foam = shop.add(this.root, whiteWater());
    this.rider = new BarrelRider(shop);
    this.rider.root.scale.setScalar(1.22);
    this.root.add(this.rider.root);
    this.top.frustumCulled = false;
    this.root.add(this.top);
    const wake = new Paint();
    for (let i = 0; i < 44; i++) {
      const x = -1.28 - 0.029 * i;
      const y = 0.041 * (1 + cos(i * 0.544));
      const z = 0.21 * sin(i * 2.16);
      const vertices: Point[] = [
        [x, y, z],
        [x + 0.105, y + 0.109, z],
        [x - 0.6, y + 0.22 + 0.19 * sin(i), z + 0.24],
      ];
      wake.face(0xebfff6, ...vertices);
    }
    this.spray = shop.add(this.rider.root, wake);
  }

  update(spot: number | undefined, time: number) {
    const enabled = spot !== undefined;
    this.root.visible = enabled;
    const report = this.reported;
    report.waveCrest = report.foamFront = report.boardRoll = null;
    if (!enabled) return report;

    const pipeline = spot === 4490;
    this.rider.root.visible = pipeline;
    const peak = pipeline ? 6.24 : spot === 2860 ? 4.98 : 4.28;
    const clock = time * 0.843;
    const lift = peak * (0.91 + 0.086 * cos(clock));
    const coast = 0.48 * sin(0.717 * time);
    for (let i = 0; i <= slices; i++) {
      const part = i / slices,
        x = (part - 0.5) * 74;
      const phase = x * 0.199 - clock;
      const plunge = 0.421 + 0.372 * cos(phase + 0.252);
      const taper = Math.pow(sin(part * PI), 1.23);
      const height = lift * taper * (0.91 + 0.083 * cos(phase - 0.73));
      const sink = 0.377 * (1 - taper) ** 2;
      const edge = coast + 0.97 * sin(x * 0.153 + 1.28) + height * 0.22;
      for (let j = 0; j < reef.length; j++) {
        const [across, up, fold] = reef[j]!;
        const lip = fold * plunge;
        const z = edge + (across + 0.337 * lip) * height;
        const y = height * (up - 0.33 * lip * lip) - sink;
        const n = i * reef.length + j;
        this.positions.setXYZ(n, x, y, z);
        const foam = Math.min(1, fold * (1.34 + plunge) + 0.085);
        const light =
          0.5 + 0.19 * sin(x * 1.36 + up * 4 + phase) + 0.11 * sin(x * 0.517 + up * 3.4);
        this.colours.setXYZ(
          n,
          0.158 + foam,
          0.772 + 0.389 * light + foam * 0.557,
          0.657 + 0.248 * light + foam * 0.638,
        );
      }
      if (i % spacing === 0) {
        const flecks = this.flecks;
        flecks.position.set(
          x,
          height * (0.949 - 0.201 * plunge ** 2) - sink,
          edge + 0.194 * height * plunge,
        );
        flecks.scale.set(1.48, height * (0.337 + 0.254 * plunge), height * 0.361);
        flecks.rotation.z = 0.056 * sin(phase);
        flecks.updateMatrix();
        this.top.setMatrixAt(i / spacing, flecks.matrix);
      }
      if (i === slices / 2) {
        this.foam.position.set(0, 0.118, edge + lift * 0.762 + 0.797 * sin(clock + 0.236));
        report.foamFront = this.foam.position.z;
        report.waveCrest = height;
      }
    }
    if (pipeline) {
      const model = this.rider.root;
      // Travel along the face, interpolating between its two lower rails.
      const x = 5.81 * sin(time * 0.405 + 0.997);
      const sample = slices * (x / 74 + 0.5),
        i = Math.floor(sample),
        f = sample - i;
      const low = i * reef.length + 13;
      const dy = this.positions.getY(low + reef.length) - this.positions.getY(low);
      const dz = this.positions.getZ(low + reef.length) - this.positions.getZ(low);
      model.position.set(
        x,
        this.positions.getY(low) + dy * f,
        this.positions.getZ(low) + dz * f + 0.201,
      );
      model.rotation.y = -Math.atan2(dz, 74 / slices);
      this.spray.scale.y = 0.81 + 0.521 * sin(4.7 * time);
      report.boardRoll = this.rider.carve(clock);
    }
    this.top.instanceMatrix.needsUpdate = true;
    this.positions.needsUpdate = true;
    this.colours.needsUpdate = true;
    return report;
  }

  dispose() {
    this.wave.dispose();
    this.top.geometry.dispose();
    this.top.material.dispose();
    this.top.dispose();
    this.paint.dispose();
    this.root.clear();
  }
}
