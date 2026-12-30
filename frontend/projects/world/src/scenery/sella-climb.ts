import { roadView } from './road-view';
import {
  BoxGeometry,
  BufferAttribute,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshLambertNodeMaterial,
  RepeatWrapping,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  TorusGeometry,
  type BufferGeometry,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { positionWorld, texture, vec2 } from 'three/tsl';
import type { Course, CoursePlace } from './course';
import { caribanaCyclists, type SceneRider } from './caribana-cyclists';

const names = [
  'gardena-tarmac',
  'gardena-turf',
  'gardena-limestone',
  'gardena-larches',
  'gardena-rifugi',
  'gardena-sassolungo',
  'gardena-sella',
  'sella-signs',
] as const;
const point = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
const mask = (cut = false) => new MeshBasicMaterial({ side: DoubleSide, alphaTest: cut ? 0.4 : 0 });
// Distance, span of the approach, lateral look at 34 m and rise.
const VIEWS = [
  [80, 76, -1.4, 0.17],
  [2460, 83, 1.8, 0.47],
  [4920, 89, 1.5, 0.27],
  [7290, 159, -4.8, 2.02],
  [9740, 140, 0.89, 1.65],
  [11580, 108, 2.1, 1.74],
] as const;
export class SellaClimb {
  readonly root = new Group();
  readonly materials = {
    Tarmac: new MeshLambertNodeMaterial({ side: DoubleSide, flatShading: true }),
    Pasture: new MeshLambertNodeMaterial({ side: DoubleSide, flatShading: true }),
    Scree: new MeshLambertNodeMaterial({ side: DoubleSide, flatShading: true }),
    SellaBlocks: mask(),
    SellaForest: mask(true),
    SellaRifugi: mask(),
    Langkofel: mask(true),
    SellaPlateau: mask(true),
    PassSigns: mask(true),
  };
  private readonly box = new BoxGeometry();
  private readonly oval = new SphereGeometry(1, 12, 8);
  private readonly wheelGeometry = new TorusGeometry(0.295, 0.082, 7, 20);
  private readonly axle = new CylinderGeometry(1, 1, 1, 10);
  private readonly paints = new Map<number, MeshLambertMaterial>();
  private readonly rigidParts: BufferGeometry[] = [];
  private readonly bells: Group[] = [];
  private readonly motorbike = new Group();
  private readonly wheels: Group[] = [];
  private readonly lift = new Group();
  private readonly cabins: Group[] = [];
  private readonly summit = new Group();
  private readonly flag: Group[] = [];
  private readonly cattle = new Group();
  private readonly necks: Group[] = [];
  private readonly riders: SceneRider[] = [];
  private readonly pose = point();
  private readonly focus = point();
  private readonly reads = {
    sellaStation: 0,
    frontWheelAngle: null as number | null,
    cowBellPitch: null as number | null,
    cabinHeight: null as number | null,
    summitFlagAngle: null as number | null,
    motoLean: null as number | null,
    grazingPitch: null as number | null,
    pelotonCrank: null as number | null,
  };
  static async load(course: Course) {
    const loader = new TextureLoader(),
      plain = new MeshLambertMaterial({ vertexColors: true });
    const results = await Promise.allSettled(
      names.map((n) => loader.loadAsync('courses/' + n + '.webp')),
    );
    const maps = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const failure = results.find((r) => r.status === 'rejected');
    if (failure) {
      plain.dispose();
      for (const map of maps) map.dispose();
      throw failure.reason;
    }
    try {
      return new SellaClimb(course, maps, plain, await caribanaCyclists(plain, true));
    } catch (error) {
      plain.dispose();
      for (const map of maps) map.dispose();
      throw error;
    }
  }
  private constructor(
    private readonly course: Course,
    private readonly maps: Texture[],
    private readonly plain: MeshLambertMaterial,
    private readonly kit: Awaited<ReturnType<typeof caribanaCyclists>>,
  ) {
    for (const map of maps) {
      map.colorSpace = SRGBColorSpace;
      map.flipY = false;
    }
    const surfaces = [this.materials.Tarmac, this.materials.Pasture, this.materials.Scree];
    for (const [i, m] of surfaces.entries()) {
      const t = maps[i]!;
      t.wrapS = t.wrapT = RepeatWrapping;
      t.anisotropy = 4;
      m.colorNode = texture(
        t,
        positionWorld.xz.add(positionWorld.y.mul(vec2(0.19, 0.31))).div([2, 4.5, 2.4][i]!),
      ).rgb;
    }
    const faces = [
      this.materials.SellaBlocks,
      this.materials.SellaForest,
      this.materials.SellaRifugi,
      this.materials.Langkofel,
      this.materials.SellaPlateau,
      this.materials.PassSigns,
    ];
    for (const [i, m] of faces.entries()) {
      m.map = maps[i + 2]!;
      m.fog = i !== 3 && i !== 4;
    }
    this.materials.SellaBlocks.vertexColors = true;
    this.materials.SellaForest.vertexColors = true;
    this.root.add(this.cattle, this.motorbike);
    this.tourer();
    this.herd();
    this.forcella();
    this.tricolore();
    for (const [i, c] of [0x805491, 0xc65340, 0x387f93, 0xd4ac52].entries()) {
      const rider = kit.make(new Color(c), 2204 + i);
      this.riders.push(rider);
      this.root.add(rider.group);
    }
    this.update(0, 0);
  }
  // Keep these parts separate only while assembling a rigid body. The joints
  // remain groups, each with one colour-batched mesh about its pivot.
  private rigid(group: Group) {
    const pieces: BufferGeometry[] = [];
    for (const child of [...group.children]) {
      if (!(child instanceof Mesh)) continue;
      child.updateMatrix();
      const part: BufferGeometry = child.geometry.clone().applyMatrix4(child.matrix);
      const rgb = new Float32Array(part.getAttribute('position').count * 3);
      for (let i = 0; i < rgb.length; i += 3) child.material.color.toArray(rgb, i);
      part.setAttribute('color', new BufferAttribute(rgb, 3));
      pieces.push(part);
      group.remove(child);
    }
    const joined = mergeGeometries(pieces)!;
    pieces.forEach((piece) => piece.dispose());
    this.rigidParts.push(joined);
    group.add(new Mesh(joined, this.plain));
  }

  private tourer() {
    const bike = this.motorbike;
    const red = 0xcc321d,
      black = 0x20232a,
      alloy = 0xb2bec5;
    for (const z of [-0.69, 0.69]) {
      const wheel = new Group();
      wheel.rotation.y = Math.PI / 2;
      wheel.position.set(0, 0.377, z);
      wheel.add(new Mesh(this.wheelGeometry, this.paint(0x282423)));
      for (let i = 0; i < 5; i++) {
        const spoke = this.part(wheel, alloy, 0, 0, 0, 0.024, 0.54, 0.03);
        spoke.rotation.z = (i * Math.PI) / 5;
      }
      this.part(wheel, 0x858990, 0, 0, 0, 0.095, 0.095, 0.1, this.oval);
      this.rigid(wheel);
      bike.add(wheel);
      this.wheels.push(wheel);
    }
    this.part(bike, 0x494e53, 0, 0.63, 0.1, 0.255, 0.24, 0.34, this.oval);
    this.part(bike, red, 0, 0.91, -0.26, 0.23, 0.18, 0.36, this.oval);
    this.part(bike, black, 0, 0.92, 0.26, 0.42, 0.13, 0.68);
    this.part(bike, red, 0, 0.94, 0.65, 0.39, 0.11, 0.28);
    this.part(bike, 0xff6932, 0, 0.945, 0.799, 0.24, 0.07, 0.025);
    this.part(bike, 0xebe7cc, 0, 0.83, 0.84, 0.21, 0.119, 0.018);
    this.part(bike, black, 0, 1.04, -0.65, 0.43, 0.35, 0.17).rotation.x = 0.28;
    this.part(bike, 0x657f86, 0, 1.26, -0.6, 0.34, 0.295, 0.05).rotation.x = 0.35;
    this.part(bike, alloy, 0, 1.11, -0.43, 0.76, 0.045, 0.054);
    this.part(bike, 0x32393a, 0, 0.39, 0.4, 0.3, 0.112, 0.64);
    this.part(bike, red, 0, 0.747, -0.72, 0.15, 0.049, 0.28, this.oval);
    this.part(bike, 0x444849, 0, 1.275, 0.018, 0.237, 0.355, 0.173, this.oval).rotation.x = -0.35;
    this.part(bike, 0xfcf5e0, 0, 1.711, -0.123, 0.172, 0.189, 0.19, this.oval);
    this.part(bike, black, 0, 1.733, -0.186, 0.178, 0.086, 0.152, this.oval);
    for (const side of [-1, 1]) {
      this.part(bike, 0xffedb2, side * 0.104, 1.035, -0.756, 0.089, 0.09, 0.046, this.oval);
      this.part(bike, alloy, side * 0.137, 0.65, -0.625, 0.055, 0.66, 0.065).rotation.x = 0.217;
      this.part(bike, black, side * 0.348, 1.215, -0.471, 0.026, 0.24, 0.03).rotation.z =
        -0.23 * side;
      this.part(bike, 0x596872, side * 0.375, 1.335, -0.478, 0.091, 0.047, 0.038, this.oval);
      this.part(bike, black, side * 0.209, 0.891, 0.027, 0.158, 0.424, 0.178).rotation.x = 0.56;
      this.part(bike, black, side * 0.22, 0.588, -0.009, 0.131, 0.399, 0.149).rotation.x = -0.35;
      this.part(bike, black, side * 0.24, 0.423, 0, 0.16, 0.125, 0.298);
      this.part(bike, black, side * 0.23, 1.313, -0.092, 0.111, 0.367, 0.128).rotation.x = 0.24;
      this.part(bike, 0xdce827, side * 0.23, 1.337, -0.09, 0.118, 0.067, 0.143).rotation.x = 0.24;
      this.part(bike, black, side * 0.24, 1.135, -0.295, 0.111, 0.108, 0.356);
      this.part(bike, 0x44574c, side * 0.296, 0.778, 0.524, 0.246, 0.377, 0.441);
      this.part(bike, 0x303231, side * 0.296, 0.9, 0.524, 0.262, 0.058, 0.451);
      this.part(bike, 0xf9b435, side * 0.303, 0.86, 0.756, 0.128, 0.037, 0.022);
      this.part(bike, alloy, side * 0.204, 0.5, 0.61, 0.106, 0.105, 0.42);
    }
    this.rigid(bike);
  }

  private herd() {
    // The pasture grading here matches the road. Groups face across the
    // slope, leaving a clear sightline to the nearer cow's bell.
    for (const [i, [metres, lane, angle]] of (
      [
        [4931, 6.4, 1.19],
        [4937, 10.3, 0.5],
        [4941, 7.2, 2.16],
        [4947, 10.8, -0.88],
        [4953, 6.1, 1.61],
        [4962, 8.5, 2.05],
        [4959, 13.4, -1.07],
      ] as const
    ).entries()) {
      const cow = new Group(),
        p = this.course.place(metres, lane);
      cow.position.set(p.x, p.y - 0.15, p.z);
      cow.rotation.y = p.heading + angle;
      this.cattle.add(cow);
      const hide = [0x944829, 0xc1b5a0, 0x794631][i % 3]!,
        cream = 0xefe6ce;
      this.part(cow, hide, 0, 1.078, 0, 0.435, 0.454, 1.02, this.oval);
      this.part(cow, cream, 0, 1.17, 0.28, 0.433, 0.413, 0.401, this.oval);
      this.part(cow, hide, 0, 1.085, 0.58, 0.387, 0.427, 0.405, this.oval);
      this.part(cow, hide, 0, 0.82, 1.015, 0.064, 0.648, 0.078).rotation.x = -0.16;
      this.part(cow, 0x533829, 0, 0.452, 1.075, 0.06, 0.14, 0.069, this.oval);
      for (const side of [-1, 1]) {
        for (const z of [-0.575, 0.62]) {
          const x = side * 0.243,
            hoof = z + side * 0.115;
          this.part(cow, hide, x, 0.785, z, 0.145, 0.356, 0.159, this.oval);
          this.part(cow, cream, x, 0.31, hoof, 0.072, 0.48, 0.077, this.axle);
          this.part(cow, 0x433b32, x, 0.073, hoof - 0.025, 0.163, 0.132, 0.213);
        }
      }
      const neck = new Group();
      neck.position.set(0, 1.22, -0.716);
      cow.add(neck);
      this.necks.push(neck);
      this.part(neck, hide, 0, -0.054, -0.325, 0.252, 0.277, 0.551, this.oval);
      this.part(neck, 0x563827, 0, -0.043, -0.512, 0.256, 0.292, 0.088, this.oval);
      this.part(neck, i % 3 === 1 ? hide : cream, 0, -0.096, -0.804, 0.219, 0.236, 0.31, this.oval);
      this.part(neck, 0xd69e86, 0, -0.204, -1.029, 0.177, 0.125, 0.145, this.oval);
      for (const side of [-1, 1]) {
        this.part(neck, hide, side * 0.222, 0.015, -0.718, 0.157, 0.058, 0.094, this.oval);
        this.part(neck, 0xf6bb31, side * 0.321, -0.048, -0.747, 0.044, 0.077, 0.06);
        this.part(neck, 0x241d18, side * 0.191, -0.065, -0.891, 0.03, 0.038, 0.041, this.oval);
        this.part(neck, 0x593526, side * 0.089, -0.212, -1.15, 0.025, 0.021, 0.021, this.oval);
      }
      const bell = new Group();
      bell.position.set(0, -0.278, -0.513);
      neck.add(bell);
      this.bells.push(bell);
      this.part(bell, 0x5a3c1c, 0, -0.053, 0, 0.062, 0.105, 0.06);
      this.part(bell, 0xd39d44, 0, -0.146, 0, 0.127, 0.166, 0.095);
      this.part(bell, 0xe9bb66, 0, -0.212, 0, 0.17, 0.05, 0.124);
      this.rigid(cow);
      this.rigid(neck);
      this.rigid(bell);
    }
  }
  private forcella() {
    // Same origin and 3:4 direction as the two ropes in sella.py. Keep
    // the chain vertical while only the grip follows the incline.
    const p = this.course.place(9768);
    this.lift.position.set(p.x, p.y, p.z);
    this.lift.rotation.y = p.heading;
    this.root.add(this.lift);
    const car = new Group();
    const ivory = 0xfff9e8,
      glass = 0x1d303e,
      steel = 0x33353c;
    this.part(car, steel, 0, 0, 0, 0.15, 0.2, 0.48).rotation.x = Math.atan2(32, 130);
    this.part(car, steel, -0.15, -0.23, 0, 0.07, 0.56, 0.087).rotation.z = -0.63;
    this.part(car, steel, -0.3, -0.682, 0, 0.081, 0.498, 0.073);
    this.part(car, steel, -0.15, -1.052, 0, 0.074, 0.443, 0.083).rotation.z = 0.861;
    this.part(car, ivory, 0, -1.343, 0, 0.565, 0.217, 0.598, this.oval);
    this.part(car, glass, 0, -1.96, 0, 0.555, 1.217, 0.573, this.axle);
    this.part(car, ivory, 0, -2.971, 0, 0.566, 0.847, 0.583, this.axle);
    this.part(car, ivory, 0, -3.335, 0, 0.566, 0.21, 0.581, this.oval);
    this.part(car, steel, 0, -3.562, 0, 0.313, 0.111, 0.341, this.axle);
    for (const side of [-1, 1]) {
      this.part(car, ivory, side * 0.55, -1.93, 0, 0.085, 1.235, 0.097);
      this.part(car, ivory, 0, -1.93, side * 0.55, 0.087, 1.25, 0.082);
      this.part(car, steel, side * 0.278, -3.651, 0, 0.074, 0.092, 0.823);
      this.part(car, glass, side * 0.55, -2.94, 0, 0.059, 0.281, 0.081);
      this.part(car, 0xbb2824, side * 0.55, -2.78, 0, 0.052, 0.092, 0.225);
    }
    this.rigid(car);
    car.rotation.y = Math.atan2(3, 4);
    for (let i = 0; i < 16; i++) {
      const cabin = car.clone();
      this.cabins.push(cabin);
      this.lift.add(cabin);
    }
  }
  private tricolore() {
    const p = this.course.place(11603, 8.47);
    this.summit.position.set(p.x, p.y, p.z);
    this.summit.rotation.y = p.heading;
    this.root.add(this.summit);
    this.part(this.summit, 0x999d9e, 0, 3.469, 0, 0.063, 7.79, 0.063, this.axle);
    this.part(this.summit, 0xd6aa68, 0, 7.412, 0, 0.133, 0.153, 0.133, this.oval);
    let pivot = this.summit;
    for (const colour of [0x158755, 0xfff9ec, 0xcd2636]) {
      for (let i = 0; i < 2; i++) {
        const panel = new Group();
        panel.position.set(this.flag.length ? -0.515 : 0, this.flag.length ? 0 : 6.118, 0);
        this.part(panel, colour, -0.2575, 0, 0, 0.529, 1.99, 0.025);
        this.flag.push(panel);
        pivot.add(panel);
        pivot = panel;
      }
    }
  }

  private paint(tint: number) {
    let p = this.paints.get(tint);
    if (!p) {
      p = new MeshLambertMaterial({ color: tint });
      this.paints.set(tint, p);
    }
    return p;
  }
  private part(
    group: Group,
    tint: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    geo: BufferGeometry = this.box,
  ) {
    const m = new Mesh(geo, this.paint(tint));
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    group.add(m);
    return m;
  }
  update(metres: number, time: number) {
    const state = this.reads;
    state.sellaStation = metres;
    state.motoLean = state.grazingPitch = state.pelotonCrank = null;
    state.frontWheelAngle = state.cowBellPitch = null;
    state.cabinHeight = state.summitFlagAngle = null;
    this.lift.visible = Math.abs(metres - 9790) < 332;
    if (this.lift.visible) {
      for (const [i, cabin] of this.cabins.entries()) {
        const phase = (time / 50 + Math.floor(i / 2) / 8) % 1;
        const ascent = i % 2 === 0;
        const t = ascent ? phase : 1 - phase;
        const side = ascent ? 2 : -2;
        cabin.position.set(16 - 78 * t - 0.8 * side, 5.15 + 32 * t, -104 * t + 0.6 * side);
      }
      state.cabinHeight = this.cabins[0]!.position.y;
    }
    this.summit.visible = metres > 11300;
    if (this.summit.visible) {
      // A wave travels out from the hoist. The cloth is jointed so the
      // free edge follows the wind without separating the three colours.
      for (const [i, panel] of this.flag.entries()) {
        const angle = time * 4.7 - i * 1.18;
        panel.rotation.y = (i === 0 ? 0.24 : 0) + 0.414 * Math.sin(angle);
        panel.rotation.z = 0.052 * Math.cos(angle - 0.43);
      }
      state.summitFlagAngle = this.flag[0]!.rotation.y;
    }
    this.motorbike.visible = Math.abs(metres - 2480) < 125;
    if (this.motorbike.visible) {
      const period = 170;
      const gap = ((((32 + time * 11.2 - metres + 2460) % period) + period) % period) - 14;
      const d = metres + gap,
        p = this.course.place(d, -1.57, this.pose);
      const next = this.course.place(d + 4, -1.57, this.focus),
        delta = next.heading - p.heading;
      this.motorbike.position.set(p.x, p.y + 0.08, p.z);
      this.motorbike.rotation.order = 'YXZ';
      this.motorbike.rotation.set(
        p.pitch,
        p.heading,
        // Banking follows v²/r. A smooth limit keeps the lean changing through the apex.
        0.68 *
          Math.tanh(
            (11.2 * 11.2 * Math.atan2(Math.sin(delta), Math.cos(delta))) / (4 * 9.81 * 0.68),
          ),
      );
      for (const g of this.wheels) g.rotation.z = -(time * 11.2) / 0.377;
      state.frontWheelAngle = this.wheels[0]!.rotation.z;
      state.motoLean = this.motorbike.rotation.z;
    }
    this.cattle.visible = Math.abs(metres - 4940) < 210;
    if (this.cattle.visible) {
      this.necks.forEach((g, i) => {
        const phase = time * 0.85 + i * 1.8;
        g.rotation.x = -0.78 + 0.412 * Math.sin(phase);
        // The bell hangs down as the collar rotates. A short swing lags the head.
        this.bells[i]!.rotation.x = -g.rotation.x + 0.29 * Math.sin(phase * 2 - 0.74);
      });
      state.cowBellPitch = this.bells[0]!.rotation.x;
      state.grazingPitch = this.necks[0]!.rotation.x;
    }
    for (const [i, rider] of this.riders.entries()) {
      rider.group.visible = Math.abs(metres - 7290) < 190;
      if (!rider.group.visible) continue;
      const gap = ((((time * 5.4 + i * 5 + 14 - (metres - 7290)) % 156) + 156) % 156) - 8;
      const p = this.course.place(metres + gap, i % 2 ? 1.42 : -1.46, this.pose);
      rider.group.position.set(p.x, p.y + 0.11, p.z);
      rider.group.rotation.order = 'YXZ';
      rider.group.rotation.set(p.pitch, p.heading, 0);
      const crank = time * (7.7 + i * 0.17) + i;
      rider.pose(crank, 0.01 * Math.sin(crank), 0.06);
      if (!i) state.pelotonCrank = crank;
    }
    this.kit.roll(time * 5.4);
  }
  sightline(metres: number, camera: Vector3, ahead: CoursePlace) {
    // Look past each landmark. A fixed target can sweep behind the
    // camera in a fraction of a metre when the rider overtakes it.
    for (const [at, span, lane, rise] of VIEWS) {
      const t = 1 - Math.abs(metres - at) / span;
      if (t <= 0) continue;
      const w = t * t * (3 - 2 * t),
        rider = this.course.place(metres, 0, this.pose);
      const grade = Math.tan(rider.pitch);
      const target = this.course.place(metres + 34, lane, this.focus);
      roadView(
        camera,
        ahead,
        rider,
        target.x,
        target.z,
        w,
        0.19 - 5.5 * grade,
        14 * grade + rise,
        5.5 + rise * 0.36,
      );
      break;
    }
  }
  report() {
    return this.reads;
  }
  dispose() {
    this.root.clear();
    for (const item of [
      this.box,
      this.oval,
      this.wheelGeometry,
      ...this.rigidParts,
      this.axle,
      this.kit,
      this.plain,
      ...this.paints.values(),
      ...Object.values(this.materials),
      ...this.maps,
    ])
      item.dispose();
  }
}
