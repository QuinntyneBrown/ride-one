import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { aimAtLandmark } from './road-view';
import {
  BoxGeometry,
  BufferGeometry,
  BufferAttribute,
  Float32BufferAttribute,
  DynamicDrawUsage,
  InstancedMesh,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  MeshBasicNodeMaterial,
  SphereGeometry,
  TorusGeometry,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  Vector3,
} from 'three/webgpu';
import {
  cameraPosition,
  mix,
  texture,
  uv,
  vec3,
  positionWorld,
  sin,
  uniform,
  vertexColor,
} from 'three/tsl';
import type { Course, CoursePlace } from './course';
type XYZ = [number, number, number];
const point = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
const views = [
  [80, 112, 1.9, 2.4],
  [2760, 2799, -13.4, 3.67],
  [5480, 5509, 15.2, 2.23],
  [8250, 8300, -10.5, 7.76],
  [12320, 12620, -456, 54],
  [17620, 17760, -194, -32],
] as const;
export class PalouseHarvest {
  readonly root = new Group();
  readonly materials = {
    ButteView: new MeshBasicMaterial({ side: DoubleSide, fog: false, alphaTest: 0.42 }),
    PalouseOverlook: new MeshBasicNodeMaterial({
      side: DoubleSide,
      fog: false,
      transparent: true,
      depthWrite: false,
    }),
    LoessFields: new MeshBasicNodeMaterial({ side: DoubleSide }),
    PalouseLanes: new MeshBasicNodeMaterial({ side: DoubleSide }),
    PalouseCrops: new MeshBasicNodeMaterial({ side: DoubleSide, alphaTest: 0.46 }),
    WhitmanBarn: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.41 }),
    PalouseMachines: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.39 }),
    WheatClouds: new MeshBasicNodeMaterial({
      side: DoubleSide,
      transparent: true,
      depthWrite: false,
      fog: false,
    }),
  };
  private readonly cube = new BoxGeometry();
  private readonly round = new CylinderGeometry(1, 1, 1, 12);
  private readonly globe = new SphereGeometry(1, 10, 7);
  private readonly finish = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
  private readonly geo = new Set<BufferGeometry>([this.cube, this.round, this.globe]);
  private readonly paints = new Map<number, MeshBasicMaterial>();
  private readonly bird = new Group();
  private readonly head = new Group();
  private readonly bill = new Group();
  private readonly pump = new Group();
  private readonly fan = new Group();
  private readonly link = new Group();
  private readonly rod = new Group();
  private readonly stalks = new InstancedMesh<BufferGeometry>(this.cube, this.finish, 186);
  private readonly stems: Group[] = [];
  private readonly grain = new Group();
  private readonly reel = new Group();
  private readonly threshing = new Group();
  private readonly unloading = new Group();
  private readonly spur = new Group();
  private readonly train = new Group();
  private readonly engine = new Group();
  private readonly dustPaint = new MeshBasicMaterial({
    color: 0xffcb6e,
    transparent: true,
    opacity: 0.19,
    depthWrite: false,
  });
  private readonly plume = new InstancedMesh(this.globe, this.dustPaint, 59);
  private readonly chaff = new InstancedMesh(this.cube, this.paint(0xffed97), 118);
  private readonly particle = new Object3D();
  private readonly stream = new Group();
  private readonly wheels: Group[] = [];
  private readonly thermal = new Group();
  private readonly glider = new Group();
  private readonly updraft = new Group();
  private readonly hawk = new Group();
  private readonly wings = [new Group(), new Group()];
  private readonly hoppers = [new Group(), new Group(), new Group()];
  private readonly clock = uniform(0);
  private readonly p = point();
  private readonly q = point();
  private readonly readings = {
    billLift: null as number | null,
    pumpRotation: null as number | null,
    pumpStroke: null as number | null,
    grainSway: null as number | null,
    reelAngle: null as number | null,
    dustRise: null as number | null,
    engineTravel: null as number | null,
    gliderBank: null as number | null,
    hawkBank: null as number | null,
    hopperTravel: null as number | null,
  };
  static async load(course: Course) {
    const results = await Promise.allSettled(
      ['crops', 'barn', 'machinery', 'clouds', 'butte', 'ridges'].map((k) =>
        new TextureLoader().loadAsync('courses/palouse-' + k + '.webp'),
      ),
    );
    const images = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : [])),
      failed = results.find((r) => r.status === 'rejected');
    if (failed) {
      for (const t of images) t.dispose();
      throw failed.reason;
    }
    return new PalouseHarvest(course, images);
  }
  private paint(c: number) {
    let m = this.paints.get(c);
    if (!m) {
      m = new MeshBasicMaterial({ color: c });
      this.paints.set(c, m);
    }
    return m;
  }
  private box(
    parent: Group,
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const m = new Mesh(this.cube, this.paint(color));
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    parent.add(m);
    return m;
  }
  private axle(
    parent: Group,
    color: number,
    x: number,
    y: number,
    z: number,
    r: number,
    width: number,
  ) {
    const m = new Mesh(this.round, this.paint(color));
    m.position.set(x, y, z);
    m.scale.set(r, width, r);
    m.rotation.z = Math.PI / 2;
    parent.add(m);
    return m;
  }
  // Bake the rigid pieces of each moving assembly once. Even the louvres and
  // spokes turn as one draw call. Child groups keep their own pivots.
  private combineParts(group: Group, shade = false) {
    const parts: BufferGeometry[] = [];
    for (const m of [...group.children]) {
      if (!(m instanceof Mesh) || !(m.material instanceof MeshBasicMaterial)) continue;
      m.updateMatrix();
      const source: BufferGeometry = m.geometry;
      const shape = source.index ? source.toNonIndexed() : source.clone();
      shape.applyMatrix4(m.matrix);
      shape.deleteAttribute('normal');
      shape.deleteAttribute('uv');
      const rgb = new Float32Array(shape.getAttribute('position').count * 3);
      for (let i = 0; i < rgb.length; i += 3) m.material.color.toArray(rgb, i);
      shape.setAttribute('color', new BufferAttribute(rgb, 3));
      parts.push(shape);
      group.remove(m);
    }
    const result = mergeGeometries(parts);
    for (const part of parts) part.dispose();
    if (shade) {
      // Preserve a strong sill shadow and distinct planes on the machinery, even
      // on Low where the metal is painted directly into the vertex colours.
      result.computeVertexNormals();
      const normal = result.getAttribute('normal');
      const color = result.getAttribute('color');
      for (let i = 0; i < color.count; i++) {
        const light =
          0.73 + 0.24 * normal.getY(i) + 0.245 * normal.getZ(i) + 0.104 * normal.getX(i);
        color.setXYZ(i, color.getX(i) * light, color.getY(i) * light, color.getZ(i) * light);
      }
      result.deleteAttribute('normal');
    }
    this.geo.add(result);
    group.add(new Mesh(result, this.finish));
    return result;
  }
  private place(group: Group, d: number, lane: number, height: number, turn = 0) {
    const p = this.course.place(d, lane, this.p);
    group.position.set(p.x, p.y + height, p.z);
    group.rotation.y = p.heading + turn;
    this.root.add(group);
  }
  private oval(
    group: Group,
    c: number,
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    rz: number,
  ) {
    const m = new Mesh(this.globe, this.paint(c));
    m.position.set(x, y, z);
    m.scale.set(rx, ry, rz);
    group.add(m);
    return m;
  }
  private panel(group: Group, c: number, a: XYZ, b: XYZ, d: XYZ, e: XYZ) {
    const shape = new BufferGeometry();
    shape.setAttribute(
      'position',
      new Float32BufferAttribute([...a, ...b, ...d, ...a, ...d, ...e], 3),
    );
    this.geo.add(shape);
    const m = new Mesh(shape, this.paint(c));
    group.add(m);
    return m;
  }
  private meadowlark() {
    // The silhouette is a little larger than life so the bill reads from the bike.
    this.place(this.bird, 84, 4.9, 1.6, -0.89);
    this.bird.scale.setScalar(1.59);
    const yellow = 0xffc40a,
      black = 0x26202a,
      brown = 0x7e5030;
    for (const side of [-1, 1]) {
      this.box(this.bird, 0x935636, side * 0.041, 0.046, 0, 0.012, 0.11, 0.012).rotation.x = -0.24;
      this.box(this.bird, 0x64351d, side * 0.041, 0.009, 0.018, 0.015, 0.018, 0.078);
      this.oval(this.bird, brown, side * 0.025, 0.124, -0.151, 0.049, 0.021, 0.125).rotation.x =
        -0.23;
    }
    this.oval(this.bird, 0x8c5d36, 0, 0.161, -0.006, 0.096, 0.098, 0.17).rotation.x = -0.43;
    this.oval(this.bird, yellow, 0, 0.169, 0.058, 0.084, 0.102, 0.114).rotation.x = -0.46;
    for (const side of [-1, 1]) {
      this.oval(this.bird, 0x4b3226, side * 0.08, 0.162, -0.038, 0.034, 0.059, 0.133).rotation.x =
        -0.43;
      for (let i = 0; i < 4; i++) {
        this.oval(
          this.bird,
          0xb4874e,
          side * 0.108,
          0.167 + i * 0.01,
          -0.09 + i * 0.032,
          0.009,
          0.016,
          0.038,
        ).rotation.x = 0.17;
      }
      this.box(this.bird, black, side * 0.035, 0.191, 0.146, 0.096, 0.035, 0.033).rotation.z =
        side * 0.66;
    }
    this.head.position.set(0, 0.23, 0.088);
    this.bird.add(this.head);
    this.oval(this.head, brown, 0, 0.06, 0.03, 0.076, 0.074, 0.084);
    this.oval(this.head, yellow, 0, 0.019, 0.067, 0.069, 0.052, 0.072);
    this.oval(this.head, 0xe7c588, 0, 0.127, 0.028, 0.013, 0.012, 0.036);
    for (const side of [-1, 1]) {
      this.oval(this.head, 0xffe9a4, side * 0.057, 0.093, 0.047, 0.017, 0.015, 0.065);
      this.oval(this.head, black, side * 0.068, 0.075, 0.061, 0.014, 0.014, 0.033);
      this.oval(this.head, 0xffffff, side * 0.081, 0.08, 0.064, 0.003, 0.003, 0.004);
    }
    this.bill.position.set(0, 0.054, 0.094);
    this.head.add(this.bill);
    const beak = new CylinderGeometry(0.002, 0.016, 0.115, 7);
    this.geo.add(beak);
    for (const upper of [true, false]) {
      const m = new Mesh(beak, this.paint(upper ? black : 0xd3923e));
      m.rotation.x = Math.PI * 0.5;
      m.position.set(0, upper ? 0.063 : -0.009, upper ? 0.144 : 0.049);
      (upper ? this.head : this.bill).add(m);
    }
    for (const part of [this.bird, this.head, this.bill]) this.combineParts(part);
  }
  private windPump() {
    // The head bearing and valve sleeve are part of the baked water tower.
    this.place(this.pump, 2788, -8.1, 8.34);
    this.pump.add(this.fan, this.rod, this.link);
    this.fan.position.z = 0.69;
    const steel = 0x434b61;
    for (let i = 0; i < 18; i++) {
      const a = (i * 2 * Math.PI) / 18;
      const blade = this.panel(
        this.fan,
        i % 2 === 0 ? 0xafc0cf : 0x7688a3,
        [-0.046, 0.48, -0.06],
        [0.069, 0.48, 0.054],
        [0.254, 1.62, 0.14],
        [-0.254, 1.62, -0.12],
      );
      blade.rotation.z = a;
      this.panel(
        this.fan,
        0xbd3425,
        [-0.236, 1.527, -0.1],
        [0.236, 1.527, 0.149],
        [0.254, 1.62, 0.151],
        [-0.254, 1.62, -0.11],
      ).rotation.z = a;
      const seam = this.panel(
        this.fan,
        0x5d6981,
        [-0.047, 0.48, -0.053],
        [-0.022, 0.48, -0.033],
        [-0.208, 1.62, -0.09],
        [-0.245, 1.62, -0.112],
      );
      seam.rotation.z = a;
      if (i % 3 === 0) {
        const arm = this.box(
          this.fan,
          steel,
          -0.747 * Math.sin(a),
          0.747 * Math.cos(a),
          -0.088,
          0.056,
          1.494,
          0.065,
        );
        arm.rotation.z = a;
      }
    }
    for (const r of [0.49, 1.39]) {
      const ring = new TorusGeometry(r, 0.024, 5, 36);
      this.geo.add(ring);
      const band = new Mesh(ring, this.paint(steel));
      band.position.z = 0.12;
      this.fan.add(band);
    }
    this.oval(this.fan, 0x902f16, 0, 0, 0.076, 0.18, 0.18, 0.091);
    this.box(this.fan, steel, 0, 0.11, 0.165, 0.067, 0.23, 0.048);
    this.oval(this.fan, 0xd97939, 0, 0.22, 0.173, 0.06, 0.061, 0.048);
    this.combineParts(this.fan);
    this.box(this.link, 0x9a3e24, 0, -0.47, 0, 0.077, 0.94, 0.067);
    this.box(this.rod, 0xb5c3cb, 0, -3.33, 0, 0.082, 6.66, 0.076);
    this.box(this.rod, steel, 0, -0.07, 0, 0.19, 0.16, 0.15);
  }
  private harvestWind() {
    const bunch = new Group();
    for (let i = 0; i < 12; i++) {
      const x = 0.117 * Math.sin(i * 1.7),
        z = 0.116 * Math.cos(i * 2.73),
        h = 0.721 + 0.23 * (0.5 + 0.5 * Math.sin(4 * i));
      this.panel(
        bunch,
        0xb47a2a,
        [x - 0.004, 0, z],
        [x + 0.004, 0, z],
        [x + 0.006, h, z],
        [x - 0.005, h, z],
      );
      const gold = i % 2 === 1 ? 0xeaa832 : 0xffd968;
      this.panel(
        bunch,
        gold,
        [x - 0.021, h, z],
        [x + 0.018, h, z],
        [x + 0.066, h + 0.166, z],
        [x + 0.027, h + 0.166, z],
      );
      this.panel(
        bunch,
        gold,
        [x, h, z - 0.018],
        [x, h, z + 0.018],
        [x + 0.048, h + 0.162, z + 0.018],
        [x + 0.048, h + 0.162, z - 0.018],
      );
      for (const side of [-1, 1]) {
        const top = x + 0.084 + side * 0.038;
        this.panel(
          bunch,
          0xffdf83,
          [x + 0.047, h + 0.15, z],
          [x + 0.054, h + 0.15, z],
          [top + 0.004, h + 0.234, z],
          [top, h + 0.234, z],
        );
        this.panel(
          bunch,
          0xbd8a2f,
          [x, h * 0.46, z],
          [x + side * 0.019, h * 0.53, z],
          [x + side * 0.14, h * 0.81, z],
          [x + side * 0.082, h * 0.743, z],
        );
      }
    }
    const shape = this.combineParts(bunch);
    this.stalks.geometry = shape;
    this.stalks.frustumCulled = false;
    this.stalks.instanceMatrix.setUsage(DynamicDrawUsage);
    for (let i = 0; i < this.stalks.count; i++) {
      const edge = i % 2 === 0;
      const stalk = new Group();
      const s = 78 + (i % 62) * 0.369;
      const p = this.course.place(
        s,
        (edge ? 1 : -1) * (4.94 + Math.floor(i / 62) * 0.39 + 0.15 * Math.sin(i * 1.84)),
        this.p,
      );
      stalk.position.set(p.x, p.y - 0.165, p.z);
      stalk.scale.setScalar(0.966 + 0.21 * Math.sin(i * 4));
      stalk.rotation.y = p.heading;
      this.stems.push(stalk);
    }
    this.grain.add(this.stalks);
  }
  private sway(time: number) {
    let first = 0;
    for (let i = 0; i < this.stems.length; i++) {
      const m = this.stems[i]!;
      m.rotation.z = 0.1 + 0.103 * Math.sin(time * 1.8 - 0.13 * (i % 62));
      if (i === 0) first = m.rotation.z;
      m.updateMatrix();
      this.stalks.setMatrixAt(i, m.matrix);
    }
    this.stalks.instanceMatrix.needsUpdate = true;
    return first;
  }
  private combineHarvester(unloading: boolean) {
    const rig = unloading ? this.unloading : this.threshing;
    const reel = unloading ? new Group() : this.reel;
    this.place(
      rig,
      unloading ? 5500 : 5496,
      unloading ? 39 : 12.8,
      -0.14,
      unloading ? -0.28 : 0.247,
    );
    const body = new Group();
    const green = unloading ? 0x913225 : 0x23692b;
    const light = unloading ? 0xc33d1c : 0x64a323;
    const amber = unloading ? 0xded5bd : 0xffb414;
    const dark = 0x292332;
    const glass = 0x1e3f52;
    const steel = 0x6d777a;
    rig.add(body, reel);
    // The self-levelling body stays upright. The cutter and wheel centres follow
    // the fall of the stubble strip. The reel and its tines share one bearing.
    this.box(body, dark, 0, 1.17, -0.54, 2.33, 0.54, 5.89);
    this.box(body, green, 0, 2.19, -1.52, 3.69, 1.75, 4.87);
    this.box(body, light, 0, 3.11, -1.72, 3.95, 0.37, 4.76);
    this.box(body, amber, 0, 2.62, -1.63, 3.73, 0.16, 4.66);
    this.box(body, dark, 0, 3.43, -0.95, 3.21, 0.45, 2.75);
    this.box(body, light, 0, 3.82, -0.95, 4.07, 0.59, 3.11);
    this.box(body, 0x2e2823, 0, 4.12, -0.95, 3.86, 0.097, 2.98);
    this.box(body, 0x292831, 0, 1.84, 1.59, 2.56, 0.53, 1.96);
    this.box(body, glass, 0, 2.89, 1.64, 2.33, 1.68, 1.79);
    this.box(body, 0x427990, 0, 3.28, 2.549, 2.32, 0.59, 0.057);
    this.box(body, light, 0, 3.87, 1.73, 2.68, 0.32, 2.41);
    this.box(body, amber, 0, 4.13, 1.27, 0.24, 0.21, 0.24);
    this.box(body, 0x262830, -1.57, 3.86, -2.34, 0.27, 1.81, 0.31);
    this.box(body, steel, -1.57, 4.74, -2.23, 0.31, 0.23, 0.52);
    this.box(body, green, 0, 0.98, 2.79, 1.84, 0.72, 2.64).rotation.x = 0.37;
    this.box(body, dark, 0, 0.31, 4.07, 9.64, 0.2, 2.17);
    this.box(body, green, 0, 0.69, 3.14, 9.65, 0.91, 0.128);
    this.box(body, amber, 0, 0.257, 5.14, 9.53, 0.114, 0.16);
    this.axle(body, 0x897235, 0, 0.661, 3.66, 0.288, 9.22);
    for (let j = 0; j < 48; j++) {
      this.box(body, steel, (j - 23.5) * 0.196, 0.237, 5.29, 0.094, 0.086, 0.31);
    }
    for (const side of [-1, 1]) {
      this.box(body, dark, side * 1.14, 2.89, 2.54, 0.13, 1.67, 0.11);
      this.box(body, green, side * 1.47, 3.59, 2.43, 0.78, 0.094, 0.098);
      this.box(body, 0x303241, side * 1.86, 3.45, 2.41, 0.13, 0.42, 0.23);
      this.box(body, 0xfff2cc, side * 0.96, 3.84, 2.974, 0.54, 0.14, 0.105);
      this.box(body, 0x203128, side * 1.869, 2.06, -2.64, 0.11, 0.99, 1.94);
      for (let j = 0; j < 6; j++) {
        this.box(body, 0x647350, side * 1.935, 1.73 + 0.12 * j, -2.64, 0.045, 0.035, 1.77);
      }
      this.box(body, light, side * 4.63, 0.78, 4.11, 0.291, 1.38, 2.22).rotation.x = 0.174;
      this.box(body, amber, side * 4.63, 0.34, 5.61, 0.29, 0.33, 1.49).rotation.x = 0.22;
      this.axle(body, dark, side * 4.67, 1.02, 4.53, 0.194, 0.44);
      this.axle(body, amber, side * 4.91, 1.02, 4.53, 0.129, 0.077);
      for (const front of [true, false]) {
        const z = front ? 1.04 : -2.84,
          r = front ? 1.01 : 0.72,
          x = side * (front ? 1.68 : 1.47),
          y = r - z * 0.025 - x * (unloading ? 0.007 : -0.006);
        this.axle(body, 0x211e27, x, y, z, r, 0.84);
        this.axle(body, amber, x + side * 0.43, y, z, r * 0.56, 0.091);
        this.axle(body, 0x805423, x + side * 0.501, y, z, r * 0.26, 0.078);
        for (let n = 0; n < 18; n++) {
          const a = (n * Math.PI) / 9;
          this.box(
            body,
            dark,
            x,
            y + (r - 0.022) * Math.cos(a),
            z + (r - 0.022) * Math.sin(a),
            0.88,
            0.11,
            0.13,
          ).rotation.x = a;
        }
      }
    }
    for (const z of [-0.68, 0.08]) this.box(body, dark, -2.18, 1.51, z, 0.077, 2.17, 0.061);
    for (let j = 0; j < 7; j++)
      this.box(body, amber, -2.18, 0.551 + 0.29 * j, -0.3, 0.29, 0.062, 0.81);
    reel.position.set(0, 1.02, 4.53);
    this.axle(reel, dark, 0, 0, 0, 0.114, 9.33);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3,
        c = Math.cos(a),
        s = Math.sin(a);
      this.box(reel, dark, 0, c * 0.69, s * 0.69, 9.11, 0.086, 0.065).rotation.x = a;
      for (const x of [-4.44, -2.27, 0, 2.27, 4.44]) {
        this.box(reel, 0xb88931, x, c * 0.346, s * 0.346, 0.058, 0.69, 0.076).rotation.x = a;
      }
      for (let j = 0; j < 26; j++)
        this.box(
          reel,
          0x3b3026,
          (j - 12.5) * 0.344,
          c * 0.816,
          s * 0.816,
          0.022,
          0.26,
          0.029,
        ).rotation.x = a;
    }
    if (unloading) {
      this.axle(body, green, 4.31, 4.04, -1.51, 0.21, 5.89).rotation.z = -1.49;
      this.box(body, dark, 7.19, 3.99, -1.51, 0.47, 1.01, 0.51);
      this.stream.position.set(7.19, 3.53, -1.51);
      this.box(this.stream, 0xeeb346, 0, -1.16, 0, 0.21, 2.4, 0.18);
      for (let i = 0; i < 16; i++) {
        this.box(
          this.stream,
          0xffda67,
          0.141 * Math.cos(i),
          -0.24 - 0.14 * i,
          0.113 * Math.sin(i),
          0.076,
          0.153,
          0.062,
        );
      }
      rig.add(this.stream);
      this.combineParts(this.stream);
    } else {
      this.plume.frustumCulled = this.chaff.frustumCulled = false;
      this.plume.instanceMatrix.setUsage(DynamicDrawUsage);
      this.chaff.instanceMatrix.setUsage(DynamicDrawUsage);
      rig.add(this.plume, this.chaff);
    }
    this.combineParts(body, true);
    this.combineParts(reel);
  }
  private blowChaff(time: number) {
    let leading = 0;
    for (let i = 0; i < this.plume.count + this.chaff.count; i++) {
      const soft = i < this.plume.count;
      const u = (time * (soft ? 0.206 : 0.36) + i * 0.618034) % 1;
      const rise = 0.63 + u * (soft ? 5.31 : 3.75) + (0.9 + u) * Math.sin(4.13 * i + 4 * u) * 0.433;
      const a = 3.43 * i;
      const s = soft
        ? Math.sin(Math.PI * u) * (0.62 + u * 2.57)
        : 0.041 + 0.052 * Math.sin(Math.PI * u);
      const t = this.particle;
      t.position.set(
        -5.44 * u + (1.04 + u * 1.68) * Math.sin(a),
        rise,
        -4 - u * (7.38 + 2.1 * Math.cos(a)),
      );
      t.scale.set(s, soft ? s * 0.675 : s * 0.52, soft ? s * 1.44 : s * 0.352);
      t.rotation.set(0, a + u * 0.83, 0.18 * Math.cos(a));
      t.updateMatrix();
      if (soft) this.plume.setMatrixAt(i, t.matrix);
      else this.chaff.setMatrixAt(i - this.plume.count, t.matrix);
      if (i === 0) leading = t.position.y;
    }
    this.chaff.instanceMatrix.needsUpdate = this.plume.instanceMatrix.needsUpdate = true;
    return leading;
  }
  private rollingStock() {
    // Each coupler is 8.35m from the vehicle centre. A single graded frame
    // carries the consist along the straight turnout and keeps the wheels seated.
    this.place(this.spur, 8288, -13.5, 0.862);
    this.spur.rotation.order = 'YXZ';
    this.spur.rotation.x = Math.atan(0.025);
    this.spur.add(this.train);
    this.train.add(this.engine, ...this.hoppers);
    const steel = 0x394353;
    const stock = [this.engine, ...this.hoppers];
    for (const [i, g] of stock.entries()) {
      g.position.z = -16.7 * i;
      this.panel(
        g,
        0x534139,
        [-1.58, -0.343, -8.33],
        [1.58, -0.343, -8.33],
        [1.58, -0.343, 8.33],
        [-1.58, -0.343, 8.33],
      );
      this.box(g, 0x322f36, 0, 1.064, 0, 2.9, 0.33, 15.71);
      this.box(g, steel, 0, 0.855, 0, 0.48, 0.32, 16.7);
      for (const end of [-1, 1]) {
        this.box(g, 0x4f4744, 0, 0.877, end * 8.21, 0.77, 0.39, 0.28);
        this.box(g, 0x585254, 0, 0.861, end * 5.91, 2.29, 0.34, 3.13);
        for (const z of [end * 4.94, end * 6.88]) {
          const pair = new Group();
          pair.position.set(0, 0.461, z);
          this.axle(pair, 0x24252a, 0, 0, 0, 0.132, 2.03);
          for (const side of [-1, 1]) {
            this.axle(pair, 0x1c1d28, side * 0.73, 0, 0, 0.461, 0.271);
            this.axle(pair, 0x605354, side * 0.88, 0, 0, 0.327, 0.15);
            this.axle(pair, 0x423838, side * 0.987, 0, 0, 0.161, 0.08);
            this.box(pair, 0x7c6a54, side * 0.962, 0.228, 0, 0.054, 0.115, 0.068);
          }
          this.combineParts(pair);
          g.add(pair);
          this.wheels.push(pair);
        }
      }
      if (i === 0) this.switcher(g);
      else {
        const body = [0xd1bd9a, 0xd1bd9a, 0xa3472b, 0xb0bbc0][i]!;
        this.box(g, body, 0, 3.216, 0, 2.97, 2.53, 14.98);
        this.box(g, 0x7e7f7e, 0, 4.53, 0, 3.01, 0.11, 15.23);
        for (const z of [-4.61, 0, 4.61]) {
          this.box(g, 0xc3c6c0, 0, 4.683, z, 1.22, 0.197, 4.33);
          this.box(g, steel, 0, 0.796, z, 1.44, 0.267, 1.32);
          for (const side of [-1, 1]) {
            this.panel(
              g,
              body,
              [side * 1.49, 1.97, z - 2.24],
              [side * 1.49, 1.97, z + 2.24],
              [side * 0.68, 0.826, z + 0.71],
              [side * 0.68, 0.826, z - 0.71],
            );
            this.panel(
              g,
              0x847867,
              [-1.49, 1.97, z + side * 2.24],
              [1.49, 1.97, z + side * 2.24],
              [0.68, 0.826, z + side * 0.71],
              [-0.68, 0.826, z + side * 0.71],
            );
          }
        }
        for (const side of [-1, 1]) {
          for (let j = 0; j < 14; j++) {
            this.box(g, 0x7e7067, side * 1.49, 3.21, (j - 6.5) * 1.13, 0.119, 2.63, 0.106);
          }
          this.box(g, 0x776863, side * 1.542, 2.04, 0, 0.103, 0.143, 14.86);
          for (const x of [-1.22, -0.56]) {
            this.box(g, steel, x, 2.83, side * 7.64, 0.057, 3.58, 0.067);
          }
          for (let j = 0; j < 10; j++)
            this.box(g, steel, -0.89, 1.42 + j * 0.332, side * 7.66, 0.714, 0.061, 0.083);
        }
      }
      this.combineParts(g, true);
    }
  }
  private switcher(g: Group) {
    const amber = 0xffb624,
      cream = 0xffedd5,
      steel = 0x394353;
    this.box(g, 0x26273a, 0, 1.42, 0, 3.24, 0.33, 15.74);
    this.box(g, 0xd33724, 0, 1.652, 0, 3.25, 0.149, 15.77);
    this.box(g, amber, 0, 2.819, -1.92, 2.31, 2.34, 10.02);
    this.box(g, amber, 0, 2.18, 4.272, 3.09, 1.32, 2.91);
    this.box(g, 0x273248, 0, 3.424, 4.286, 3.06, 1.277, 2.84);
    this.box(g, 0x627983, 0, 3.629, 5.725, 2.84, 0.42, 0.124);
    this.box(g, amber, 0, 3.473, 5.81, 0.133, 1.13, 0.144);
    this.box(g, 0x17293c, 0, 4.149, 4.112, 3.39, 0.215, 3.38);
    this.box(g, amber, 0, 2.342, 6.49, 2.35, 1.64, 1.66);
    this.box(g, 0x23304c, 0, 2.323, 7.35, 2.34, 0.384, 0.12);
    this.box(g, 0x293040, 0, 0.942, 7.491, 2.923, 1.07, 0.423);
    this.box(g, 0x28303c, 0, 4.17, -1.733, 0.62, 0.739, 0.87);
    for (const side of [-1, 1]) {
      this.oval(g, 0xfff3b3, side * 0.312, 2.94, 7.341, 0.148, 0.144, 0.115);
      this.oval(g, cream, side * 0.941, 1.76, 7.77, 0.114, 0.113, 0.118);
      this.box(g, amber, side * 1.519, 3.33, 4.36, 0.116, 1.38, 0.173);
      this.box(g, steel, side * 1.174, 2.36, -1.88, 0.157, 0.389, 9.87);
      for (let j = 0; j < 12; j++) {
        this.box(g, 0x594327, side * 1.179, 3.31, -5.92 + j * 0.284, 0.089, 0.842, 0.152);
      }
      for (let i = 0; i < 11; i++) {
        this.box(g, cream, side * 1.59, 2.196, -7.3 + i * 1.47, 0.061, 1.017, 0.065);
      }
      this.box(g, cream, side * 1.59, 2.66, 0, 0.063, 0.078, 14.89);
      this.box(g, cream, side * 1.47, 2.217, 7.774, 0.074, 1.069, 0.087);
      for (let j = 0; j < 3; j++) {
        this.box(
          g,
          amber,
          side * (0.371 + j * 0.419),
          1.251,
          7.727,
          0.157,
          0.738,
          0.053,
        ).rotation.z = side * 0.49;
      }
    }
    this.box(g, cream, 0, 2.676, 7.769, 2.98, 0.085, 0.089);
  }
  private lines(group: Group, a: XYZ, b: XYZ, r: number, tint: number) {
    const start = new Vector3(...a),
      delta = new Vector3(...b).sub(start);
    const m = new Mesh(this.round, this.paint(tint));
    m.position.copy(start).addScaledVector(delta, 0.5);
    m.scale.set(r, delta.length(), r);
    m.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), delta.normalize());
    group.add(m);
  }
  private paraglider() {
    this.place(this.thermal, 12350, -22.7, 8.76);
    const g = this.glider;
    this.thermal.add(g);
    // Front lip, top skin, and undersurface meet at the thin trailing edge.
    const point = (j: number, section: number): XYZ => {
      const u = j / 18,
        x = 5.32 * Math.sin(1.21 * u),
        y = 7.3 - 2.715 * u * u,
        chord = 2.93 - 1.57 * u * u;
      const height = [-0.28, 0.113, 0.39, 0.2, 0, -0.213][section]!;
      const along = [0.481, 0.52, 0.256, -0.079, -0.5, 0.11][section]!;
      return [x, y + (height * chord) / 2.93, along * chord - 0.582 * u * u];
    };
    for (let j = -18; j < 18; j++) {
      const stripe = Math.abs(j + 0.5);
      for (let s = 0; s < 6; s++) {
        const next = (s + 1) % 6;
        const c =
          stripe > 15 || (stripe > 8 && stripe < 11)
            ? 0xff562a
            : stripe > 11 || stripe < 1
              ? 0xffc032
              : s === 0
                ? 0x194275
                : s === 4
                  ? 0x046e95
                  : 0x02bbcb;
        this.panel(g, c, point(j, s), point(j + 1, s), point(j + 1, next), point(j, next));
        this.lines(g, point(j, s), point(j, next), 0.012, s === 0 ? 0x214361 : 0x8ee5cf);
      }
      if (j % 3 === 0 && j !== 0) {
        const a: XYZ = [Math.sign(j) * 0.294, 0.478, 0.062];
        this.lines(g, a, point(j, 0), 0.012, 0x4c433b);
        this.lines(g, a, point(j, 4), 0.011, 0x615044);
      }
    }
    for (const s of [0, 4]) {
      this.lines(g, [0.294, 0.478, 0.062], point(18, s), 0.012, 0x4c433b);
      for (const side of [-1, 1])
        this.lines(g, [side * 0.294, 0.478, 0.062], point(0, s), 0.012, 0x4c433b);
    }
    const navy = 0x1b2538,
      orange = 0xff4317;
    this.oval(g, navy, 0, -0.028, -0.09, 0.352, 0.58, 0.286).rotation.x = -0.29;
    this.oval(g, orange, 0, 0.185, 0.063, 0.27, 0.372, 0.199).rotation.x = -0.26;
    this.oval(g, 0x8a472d, 0, 0.621, 0.018, 0.149, 0.178, 0.153);
    this.oval(g, 0xffebc0, 0, 0.71, 0.011, 0.206, 0.141, 0.192);
    this.oval(g, 0x1a3751, 0, 0.645, 0.131, 0.144, 0.066, 0.064);
    for (const side of [-1, 1]) {
      const shoulder: XYZ = [side * 0.199, 0.394, 0.047],
        elbow: XYZ = [side * 0.381, 0.179, 0.172],
        wrist: XYZ = [side * 0.294, 0.478, 0.062];
      this.lines(g, shoulder, elbow, 0.091, orange);
      this.lines(g, elbow, wrist, 0.066, navy);
      this.oval(g, navy, ...wrist, 0.068, 0.1, 0.062);
      this.lines(g, wrist, [side * 0.231, -0.13, 0.067], 0.024, navy);
      const knee: XYZ = [side * 0.16, -0.264, 0.476],
        heel: XYZ = [side * 0.182, -0.704, 0.615];
      this.lines(g, [side * 0.11, -0.192, 0.027], knee, 0.131, navy);
      this.lines(g, knee, heel, 0.091, 0x383f4c);
      this.oval(g, navy, ...heel, 0.099, 0.099, 0.17);
    }
    // All the lines stay attached as a single rig banks beneath the wing.
    this.combineParts(g, true);
  }
  private soaringHawk() {
    this.place(this.updraft, 17633, -17.4, 5.16);
    const g = this.hawk;
    this.updraft.add(g);
    const earth = 0x71402a,
      dark = 0x2c2121,
      pale = 0xffe0ad;
    this.oval(g, earth, 0, 0, 0, 0.123, 0.115, 0.306);
    this.oval(g, pale, 0, -0.065, -0.032, 0.109, 0.069, 0.196);
    this.oval(g, earth, 0, 0.045, 0.237, 0.095, 0.107, 0.117);
    this.oval(g, 0xe5a447, 0, 0.022, 0.358, 0.039, 0.042, 0.067);
    for (let j = -4; j <= 4; j++) {
      this.oval(g, j % 2 ? dark : earth, 0.026 * j, 0.015, -0.365, 0.051, 0.021, 0.195).rotation.y =
        -0.114 * j;
    }
    for (const [i, w] of this.wings.entries()) {
      const side = i === 0 ? 1 : -1;
      this.oval(g, dark, 0.08 * side, 0.063, 0.279, 0.019, 0.021, 0.018);
      this.panel(
        w,
        pale,
        [0, 0, 0.11],
        [side * 0.454, 0.042, 0.117],
        [side * 0.607, 0.065, -0.075],
        [0, 0, -0.116],
      );
      this.panel(
        w,
        earth,
        [0, 0, 0.111],
        [side * 0.467, 0.047, 0.114],
        [side * 0.461, 0.059, 0.065],
        [0, 0.009, 0.059],
      );
      for (let j = 0; j < 9; j++) {
        const feather = this.oval(
          w,
          dark,
          side * (0.071 + j * 0.059),
          0.006 * j,
          -0.116,
          0.059,
          0.017,
          0.132,
        );
        feather.rotation.y = -side * 0.28;
      }
      for (let j = 0; j < 6; j++) {
        const feather = this.oval(
          w,
          j === 0 ? earth : dark,
          side * (0.589 - 0.018 * j),
          0.079,
          0.103 - 0.042 * j,
          0.237,
          0.019,
          0.034,
        );
        feather.rotation.y = side * (j * 0.091 - 0.056);
        feather.rotation.z = side * 0.077;
      }
      this.combineParts(w);
      g.add(w);
    }
    this.combineParts(g);
    g.scale.setScalar(1.35);
  }
  private soar(metres: number, time: number) {
    this.thermal.visible = Math.abs(metres - 12350) < 331;
    const turn = time * 0.44 + 0.245;
    this.glider.position.set(
      8.6 * Math.sin(turn),
      0.933 * Math.sin(turn * 2),
      -7.81 * Math.cos(turn),
    );
    this.glider.rotation.set(
      0.043 * Math.sin(turn),
      Math.atan2(8.6 * Math.cos(turn), 7.81 * Math.sin(turn)),
      0.176 + 0.125 * Math.cos(turn),
      'YXZ',
    );
    this.readings.gliderBank = this.thermal.visible ? this.glider.rotation.z : null;

    this.updraft.visible = Math.abs(metres - 17633) < 243;
    const sweep = time * 0.66 + 0.08;
    this.hawk.position.set(
      7.86 * Math.sin(sweep),
      0.83 * Math.cos(2 * sweep),
      -5.76 * Math.cos(sweep),
    );
    this.hawk.rotation.set(
      0.09 * Math.sin(2 * sweep),
      Math.atan2(7.86 * Math.cos(sweep), 5.76 * Math.sin(sweep)),
      0.304 + 0.186 * Math.cos(sweep),
      'YXZ',
    );
    const flex = 0.107 + 0.038 * Math.sin(4.21 * time);
    this.wings[0]!.rotation.z = flex;
    this.wings[1]!.rotation.z = -flex;
    this.readings.hawkBank = this.updraft.visible ? this.hawk.rotation.z : null;
  }
  private constructor(
    private readonly course: Course,
    private readonly textures: Texture[],
  ) {
    for (const t of textures) {
      t.flipY = false;
      t.colorSpace = SRGBColorSpace;
    }
    const [crops, barn, machinery, cloud, butte, ridges] = textures;
    this.materials.ButteView.map = butte!;
    const valley = texture(ridges!, uv());
    // Blend both margins and the farthest crops into the continuation ridges.
    const horizon = uv().y.smoothstep(0.591, 0.732);
    const sides = uv().x.smoothstep(0.005, 0.143).mul(uv().x.smoothstep(0.863, 1).oneMinus());
    this.materials.PalouseOverlook.colorNode = mix(
      valley.rgb,
      vec3(0.57, 0.396, 0.282),
      horizon.mul(0.55),
    );
    this.materials.PalouseOverlook.opacityNode = valley.a
      .mul(sides)
      .mul(horizon.mul(0.49).oneMinus());
    // Warm grain, green straw and a darker windbreak occupy separate thirds.
    // Tint the pale fringe as well as the ears when the leaves shrink into a mip.
    const plant = texture(crops!, uv());
    const straw = uv().x.smoothstep(0.331, 0.335);
    const tree = uv().x.smoothstep(0.665, 0.668);
    const hue = mix(
      mix(vec3(0.97, 0.576, 0.19), vec3(0.536, 0.69, 0.236), straw),
      vec3(0.42, 0.56, 0.436),
      tree,
    );
    this.materials.PalouseCrops.colorNode = plant.rgb.mul(hue);
    this.materials.PalouseCrops.opacityNode = plant.a;
    this.materials.WhitmanBarn.map = barn!;
    this.materials.PalouseMachines.map = machinery!;
    const cumulus = texture(cloud!, uv());
    const haze = positionWorld.distance(cameraPosition).smoothstep(89, 198);
    this.materials.WheatClouds.colorNode = cumulus.rgb.mul(0.71).add(vec3(0.47, 0.378, 0.319));
    this.materials.WheatClouds.opacityNode = cumulus.a
      .smoothstep(0.44, 0.89)
      .mul(cumulus.r.smoothstep(0.011, 0.14))
      .mul(haze)
      .mul(0.72);
    // Vary the spacing as rows run over the crests. Fade the small furrows
    // with distance so they do not turn into horizontal lines on the horizon.
    const contour = positionWorld.y
      .mul(0.41)
      .add(positionWorld.x.mul(0.094))
      .add(positionWorld.z.mul(0.12))
      .add(sin(positionWorld.x.mul(0.027).add(positionWorld.z.mul(0.065))).mul(0.49));
    const swath = sin(contour).smoothstep(-0.1, 0.19).mul(0.159).add(0.838);
    const distance = positionWorld.distance(cameraPosition);
    const near = distance.smoothstep(19, 112).oneMinus();
    const rows = sin(contour.mul(15)).mul(near).mul(0.076).add(0.98);
    const shadow = sin(
      positionWorld.x.mul(0.024).add(positionWorld.z.mul(0.029)).add(this.clock.mul(0.038)),
    )
      .add(sin(positionWorld.y.mul(0.141)).mul(0.32))
      .smoothstep(0.21, 0.89);
    this.materials.LoessFields.colorNode = vertexColor()
      .rgb.mul(swath)
      .mul(rows)
      .mul(shadow.mul(-0.31).add(1.06));
    const tarmac = sin(positionWorld.x.mul(23).add(positionWorld.z.mul(39)))
      .mul(sin(positionWorld.z.mul(28).add(positionWorld.x.mul(6.3))))
      .add(sin(positionWorld.x.mul(53).sub(positionWorld.z.mul(41))).mul(0.45));
    this.materials.PalouseLanes.colorNode = vertexColor().rgb.mul(
      tarmac.mul(0.106).mul(distance.smoothstep(7, 26).oneMinus()).add(0.99),
    );
    this.harvestWind();
    this.meadowlark();
    this.windPump();
    this.root.add(this.grain);
    this.combineHarvester(false);
    this.combineHarvester(true);
    this.rollingStock();
    this.paraglider();
    this.soaringHawk();
  }
  update(metres: number, time: number) {
    this.clock.value = time;
    this.soar(metres, time);
    this.grain.visible = this.bird.visible = metres < 266;
    this.readings.grainSway = this.grain.visible ? this.sway(time) : null;
    const song = 0.5 + 0.5 * Math.sin(1.76 * time);
    this.head.rotation.x = -0.19 - 0.57 * song;
    this.bill.rotation.x = 0.045 + song * (0.24 + 0.195 * Math.sin(14 * time));
    this.readings.billLift = this.bird.visible ? this.bill.rotation.x : null;

    this.pump.visible = Math.abs(metres - 2788) < 288;
    this.fan.rotation.z = time * 0.87;
    // A fixed-length connecting link joins the moving pin to the vertical slider.
    const x = -0.22 * Math.sin(this.fan.rotation.z),
      y = 0.22 * Math.cos(this.fan.rotation.z);
    this.link.position.set(x, y, 0.863);
    this.link.rotation.z = -Math.asin(x / 0.94);
    this.rod.position.set(0, y - Math.sqrt(0.94 * 0.94 - x * x), 0.863);
    this.readings.pumpRotation = this.pump.visible ? this.fan.rotation.z : null;
    this.readings.pumpStroke = this.pump.visible ? this.rod.position.y : null;
    const cutting = Math.abs(metres - 5500) < 275;
    this.threshing.visible = this.unloading.visible = cutting;
    this.reel.rotation.x = -time * 1.69;
    this.stream.rotation.y = time * 1.81;
    this.readings.reelAngle = cutting ? this.reel.rotation.x : null;
    this.readings.dustRise = cutting ? this.blowChaff(time) : null;
    this.spur.visible = Math.abs(metres - 8288) < 341;
    const run = 10 + 5.92 * Math.sin(0.061 * time);
    this.train.position.z = run;
    for (const wheel of this.wheels) wheel.rotation.x = run / 0.461;
    this.readings.engineTravel = this.spur.visible
      ? this.train.position.z + this.engine.position.z
      : null;
    this.readings.hopperTravel = this.spur.visible
      ? this.train.position.z + this.hoppers[0]!.position.z
      : null;
  }
  sightline(metres: number, camera: Vector3, ahead: CoursePlace) {
    for (const [station, target, lane, height] of views) {
      // Release each turn before the rider can overtake the focus and flip its bearing.
      const distance = metres - station;
      const falloff = Math.min(84, target - station - 5);
      if (distance <= -79 || distance >= falloff) continue;
      const t = distance < 0 ? 1 + distance / 79 : 1 - distance / falloff;
      const rider = this.course.place(metres, 1.48, this.p);
      const detail = this.course.place(target, lane, this.q);
      const eye = station === 17620 ? 2.83 : 2.12;
      aimAtLandmark(camera, ahead, rider, detail, t * t * (3 - 2 * t), height, eye, 6, 19);
      return;
    }
  }
  report() {
    return this.readings;
  }
  dispose() {
    this.root.clear();
    this.finish.dispose();
    this.stalks.dispose();
    this.dustPaint.dispose();
    this.chaff.dispose();
    this.plume.dispose();
    for (const x of [
      ...this.geo,
      ...this.paints.values(),
      ...Object.values(this.materials),
      ...this.textures,
    ])
      x.dispose();
  }
}
