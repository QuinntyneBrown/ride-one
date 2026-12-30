import { aimAtLandmark } from './road-view';
import {
  BoxGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  Object3D,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  BufferGeometry,
  type Texture,
  Vector3,
  Color,
  DynamicDrawUsage,
  TorusGeometry,
  Float32BufferAttribute,
  MeshLambertMaterial,
} from 'three/webgpu';
import { positionWorld, sin, vertexColor } from 'three/tsl';
import type { Course, CoursePlace } from './course';

interface Leg {
  hip: Group;
  knee: Group;
  shoe: Group;
}
type XYZ = [number, number, number];
const lapLength = 2645;
// Each ring has one launch point, landing height and arc per radial jet.
const sprayRings = [
  {
    count: 6,
    steps: 21,
    start: 4.83,
    end: 4.35,
    radius: 0.116,
    range: 1.09,
    speed: 7.17,
    width: 0.092,
  },
  {
    count: 12,
    steps: 9,
    start: 4.32,
    end: 2.7,
    radius: 1.53,
    range: 0.41,
    speed: 0.32,
    width: 0.072,
  },
  {
    count: 12,
    steps: 18,
    start: 2.7,
    end: 0.187,
    radius: 2.78,
    range: 3.27,
    speed: 4.86,
    width: 0.054,
  },
] as const;
const plumeParticles = sprayRings.reduce((sum, ring) => sum + ring.count * ring.steps, 0);
const views = [
  [80, 91, 0, 2.82],
  [430, 441, -11.7, 2.22],
  [890, 899, -12.6, 2.78],
  [1320, 1328, 10.68, 2.24],
  [1850, 1863, -20.1, 4.23],
  [2300, 2310, -13.81, 4.82],
] as const;
const point = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });

export class ParkActivity {
  readonly root = new Group();
  readonly materials = {
    PlaygroundTrees: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.46 }),
    ParkFamilies: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.43 }),
    ParkSign: new MeshBasicMaterial({ side: DoubleSide }),
    ParkLawn: new MeshBasicNodeMaterial({ side: DoubleSide }),
    ParkAsphalt: new MeshBasicNodeMaterial({ side: DoubleSide }),
  };
  private readonly box = new BoxGeometry();
  private readonly wheel = new CylinderGeometry(1, 1, 1, 14);
  private readonly drop = new SphereGeometry(1, 7, 5);
  private readonly shapes = new Set<BufferGeometry>([this.box, this.wheel, this.drop]);
  private readonly paints = new Map<number, MeshBasicMaterial>();
  private readonly swing = new Group();
  private readonly spray = new Group();
  private readonly fountain = new Group();
  private readonly stroller = new Group();
  private readonly scooter = new Group();
  private readonly transform = new Object3D();
  private readonly jets: InstancedMesh;
  private readonly plume: InstancedMesh;
  private readonly p = point();
  private readonly target = point();
  private readonly readings = {
    parkStation: 0,
    pinwheelAngle: null as number | null,
    roundaboutAngle: null as number | null,
    swingAngle: null as number | null,
    kiteSway: null as number | null,
    duckLane: null as number | null,
    wheelAngle: null as number | null,
    bucketAngle: null as number | null,
    splashStride: null as number | null,
    sprayHeight: null as number | null,
    rearWheelAngle: null as number | null,
    pushAngle: null as number | null,
    strollerTravel: null as number | null,
  };

  static async load(course: Course) {
    const loader = new TextureLoader();
    const results = await Promise.allSettled(
      ['canopy', 'families', 'sign'].map((n) =>
        loader.loadAsync('courses/playground-' + n + '.webp'),
      ),
    );
    const textures = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const fail = results.find((r) => r.status === 'rejected');
    if (fail) {
      for (const t of textures) t.dispose();
      throw fail.reason;
    }
    return new ParkActivity(course, textures);
  }
  private readonly cloth = new MeshLambertMaterial({ side: DoubleSide });
  private readonly actors = new Group();
  private readonly parts: { shape: BufferGeometry; node: Group; tint: Color }[] = [];
  private readonly batches: {
    mesh: InstancedMesh;
    parts: { actor: Object3D; node: Group; tint: Color }[];
  }[] = [];

  private pose(
    parent: Group,
    tint: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    shape: BufferGeometry = this.drop,
  ) {
    const node = new Group();
    node.position.set(x, y, z);
    node.scale.set(w, h, d);
    parent.add(node);
    this.parts.push({ node, tint: new Color(tint), shape });
    return node;
  }

  private batchParts() {
    for (const shape of new Set(this.parts.map((part) => part.shape))) {
      const parts = this.parts
        .filter((part) => part.shape === shape)
        .map(({ node, tint }) => {
          let actor: Object3D = node;
          while (actor.parent && actor.parent !== this.actors) actor = actor.parent;
          return { actor, node, tint };
        });
      const mesh = new InstancedMesh(shape, this.cloth, parts.length);
      mesh.setColorAt(0, parts[0]!.tint);
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      // Actors move between different sections of the route. Cull each at its
      // home station below, independently of the batch's initial bounds.
      mesh.frustumCulled = false;
      this.root.add(mesh);
      this.batches.push({ mesh, parts });
    }
    this.parts.length = 0;
  }

  private drawVisitors() {
    for (const actor of this.actors.children) if (actor.visible) actor.updateMatrixWorld();
    for (const { mesh, parts } of this.batches) {
      let n = 0;
      for (const { actor, node, tint } of parts) {
        // Spent drops rest at zero scale until their next release.
        if (!actor.visible || node.scale.y <= 0) continue;
        mesh.setMatrixAt(n, node.matrixWorld);
        mesh.setColorAt(n++, tint);
      }
      mesh.count = n;
      mesh.visible = n > 0;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }

  private readonly flowers = [new Group(), new Group()] as const;
  private readonly roundabout = new Group();
  private readonly ring = new TorusGeometry(1, 0.072, 5, 24);
  private readonly round = new CylinderGeometry(1, 1, 1, 32);
  private readonly petal = new BufferGeometry();

  private anchor(parent: Group, x: number, y: number, z: number) {
    const node = new Group();
    node.position.set(x, y, z);
    parent.add(node);
    return node;
  }

  private link(parent: Group, c: number, a: XYZ, b: XYZ, r: number) {
    const dir = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const stick = this.pose(
      parent,
      c,
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
      r,
      dir.length(),
      r,
      this.box,
    );
    stick.quaternion.setFromUnitVectors(this.up, dir.normalize());
    return stick;
  }
  private readonly up = new Vector3(0, 1, 0);

  private buildEquipment() {
    // The two creased halves catch the sun at different angles.
    this.petal.setAttribute(
      'position',
      new Float32BufferAttribute(
        [
          0, 0.08, 0.01, -0.18, 0.57, -0.06, 0.12, 1.19, 0.05, 0.36, 1.04, 0.09, 0.26, 0.56, 0.04,
          0.12, 0.64, 0.21,
        ],
        3,
      ),
    );
    this.petal.setIndex([0, 5, 1, 1, 5, 2, 2, 5, 3, 3, 5, 4, 4, 5, 0]);
    this.petal.computeVertexNormals();
    const blue = 0x0b689e,
      yellow = 0xffc01c,
      red = 0xe83837,
      green = 0x14b898,
      iron = 0x163540;
    for (const [i, flower] of this.flowers.entries()) {
      this.fixed(flower, 84.38, i === 0 ? -5.39 : 5.39, 2.94);
      for (let j = 0; j < 10; j++) {
        const hue = [red, 0xff7025, yellow, green, blue][j % 5]!;
        this.pose(flower, hue, 0, 0, 0.19, 1, 1, 1, this.petal).rotation.z = (j * Math.PI) / 5;
      }
      this.pose(flower, iron, 0, 0, 0.225, 0.278, 0.278, 0.125);
      this.pose(flower, yellow, 0, 0, 0.323, 0.223, 0.223, 0.128);
      this.actors.add(flower);
    }

    const seat = this.anchor(this.swing, 0, -2.54, 0);
    this.fixed(this.swing, 437, -7.25, 3.3);
    this.pose(seat, blue, 0, 0, 0, 0.849, 0.849, 1.5, this.ring).rotation.x = Math.PI / 2;
    for (const side of [-1, 1]) {
      for (const end of [-1, 1]) {
        this.link(seat, iron, [side * 0.56, 0, end * 0.636], [0, 2.54, end * 0.67], 0.039);
        this.pose(seat, yellow, side * 0.56, 0, end * 0.636, 0.105, 0.09, 0.106);
      }
    }
    for (let i = -5; i <= 5; i++) {
      const x = i * 0.14;
      const half = Math.sqrt(0.849 ** 2 - x * x);
      const sag = -0.11 * (1 - x * x);
      for (const end of [-half, half]) {
        this.link(seat, iron, [x, sag, 0], [x, 0, end], 0.037);
        this.link(seat, iron, [0, sag, x], [end, 0, x], 0.037);
      }
    }

    this.fixed(this.roundabout, 433, -11.56, 0.142);
    const deck = this.roundabout;
    this.pose(deck, green, 0, 0, 0, 1.56, 0.107, 1.56, this.round);
    this.pose(deck, yellow, 0, 0.054, 0, 0.54, 0.057, 0.54, this.round);
    this.pose(deck, blue, 0, 0.451, 0, 0.09, 0.87, 0.09, this.wheel);
    this.pose(deck, red, 0, 0.89, 0, 0.26, 0.095, 0.26, this.wheel);
    for (let j = 0; j < 3; j++) {
      const bay = this.anchor(deck, 0, 0, 0);
      const c = [red, blue, yellow][j]!;
      bay.rotation.y = (j * 2 * Math.PI) / 3;
      for (let i = 0; i < 15; i++) {
        const a = (i - 7) * 0.079;
        this.pose(
          bay,
          c,
          1.39 * Math.sin(a),
          0.065,
          1.39 * Math.cos(a),
          0.18,
          0.024,
          0.195,
          this.box,
        ).rotation.y = a;
      }
      for (const x of [-0.45, 0.45]) {
        this.link(bay, c, [x, 0.06, 1.11], [x, 0.75, 1.11], 0.085);
        this.link(bay, c, [x, 0.75, 1.11], [0.8 * x, 0.88, 1.11], 0.085);
      }
      this.link(bay, c, [-0.36, 0.88, 1.11], [0.36, 0.88, 1.11], 0.086);
      if (j === 0) this.pose(bay, blue, 0, 0.39, 1.1, 0.91, 0.115, 0.47, this.box);
    }
    this.actors.add(deck, this.swing);
  }

  private play(d: number, time: number) {
    for (const [i, flower] of this.flowers.entries()) {
      flower.visible = d < 201 || d > lapLength - 48;
      if (flower.visible)
        flower.rotation.z = (time * 0.92 + 0.27 * Math.sin(time * 1.24)) * (i === 0 ? 1 : -1);
    }
    this.readings.pinwheelAngle = this.flowers[0].visible ? this.flowers[0].rotation.z : null;
    this.roundabout.visible = this.swing.visible = Math.abs(d - 437) < 125;
    if (this.swing.visible) {
      // One rigid basket about the line through the two upper bearings.
      this.swing.rotation.z = 0.39 * Math.sin(time * Math.sqrt(9.81 / 2.54));
      this.roundabout.rotation.y = 0.51 * time + 0.1 * Math.sin(time * 0.81);
    }
    this.readings.swingAngle = this.swing.visible ? this.swing.rotation.z : null;
    this.readings.roundaboutAngle = this.roundabout.visible ? this.roundabout.rotation.y : null;
  }

  private jogger(parent: Group, shirt: number, skin: number, cap: number, adult = false) {
    const cloth = 0x18456c;
    const person = this.anchor(parent, 0, 0, adult ? 1.27 : 0);
    const h = adult ? 1 : 0.72;
    person.scale.setScalar(h);
    this.pose(person, adult ? 0x906240 : 0x168fb0, 0, 0.004, 0, 0.247, 0.004, 0.453);
    this.pose(person, cloth, 0, 0.856, 0, 0.188, 0.129, 0.145);
    this.pose(person, shirt, 0, 1.17, -0.056, 0.229, 0.36, 0.157).rotation.x = -0.17;
    this.pose(person, shirt, 0, 0.965, -0.02, 0.204, 0.16, 0.174);
    this.pose(person, skin, 0, 1.49, -0.105, 0.089, 0.121, 0.082);
    this.pose(person, skin, 0, 1.655, -0.122, 0.149, 0.198, 0.164);
    this.pose(person, 0x402621, 0, 1.693, -0.048, 0.178, 0.182, 0.147);
    this.pose(person, cap, 0, 1.796, -0.113, 0.192, 0.129, 0.193);
    this.pose(person, cap, 0, 1.779, -0.24, 0.205, 0.029, 0.201);
    const arms: Group[] = [];
    const legs: Leg[] = [];
    for (const s of [-1, 1]) {
      this.pose(person, skin, 0.146 * s, 1.625, -0.107, 0.041, 0.055, 0.048);
      this.pose(person, 0x2d221e, 0.062 * s, 1.661, -0.27, 0.017, 0.023, 0.018);
      const arm = this.anchor(person, 0.207 * s, 1.341, -0.097);
      const elbow: XYZ = [0.039 * s, -0.274, -0.116];
      const hand: XYZ = adult ? [0.053 * s, -0.215, -0.455] : [0.033 * s, -0.196, -0.423];
      this.link(arm, shirt, [0, 0.041, 0], elbow, 0.134);
      this.pose(arm, shirt, 0, -0.009, -0.004, 0.096, 0.097, 0.095);
      this.pose(arm, skin, ...elbow, 0.071, 0.073, 0.07);
      this.link(arm, skin, elbow, hand, 0.101);
      this.pose(arm, skin, ...hand, 0.07, 0.069, 0.079);
      arms.push(arm);
      const hip = this.anchor(person, s * 0.108, 0.841, 0);
      const knee = this.anchor(hip, 0, -0.428, 0);
      const shoe = this.anchor(knee, 0, -0.428, 0);
      legs.push({ hip, knee, shoe });
      this.pose(hip, cloth, 0, -0.19, 0, 0.085, 0.296, 0.105);
      this.pose(hip, skin, 0, -0.357, 0, 0.076, 0.131, 0.087);
      this.pose(knee, skin, 0, -0.183, 0, 0.063, 0.229, 0.073);
      this.pose(knee, 0xe6f7fa, 0, -0.368, 0, 0.079, 0.115, 0.084);
      this.pose(shoe, cap, 0, -0.015, -0.05, 0.087, 0.083, 0.139);
      this.pose(shoe, 0xffffff, 0, -0.066, -0.05, 0.088, 0.029, 0.149);
    }
    return { person, arms, legs };
  }

  private stride({ hip, knee, shoe }: Leg, distance: number) {
    // The foot stays planted as the body travels over it, then rolls forward
    // off the toe. Solve the two equal leg segments from the ankle target.
    const cycle = distance / 1.872;
    const f = cycle - Math.floor(cycle);
    const air = Math.max(0, (f - 0.36) / 0.64);
    const travel = f <= 0.36 ? (0.18 - f) * 1.872 : -0.337 * Math.cos(air * Math.PI);
    const lift = 0.234 * Math.sin(air * Math.PI) * (1 + 0.307 * Math.cos(air * Math.PI));
    const height = 0.737 - lift;
    const bend = Math.acos(Math.hypot(height, travel) / 0.856);
    hip.rotation.x = Math.atan2(travel, height) + bend;
    knee.rotation.x = -2 * bend;
    shoe.rotation.x = 0.91 * lift - hip.rotation.x - knee.rotation.x;
    return hip.rotation.x;
  }
  private readonly playWater = new Group();
  private readonly tip = this.anchor(this.playWater, -3.155, 2.85, 2);
  private readonly rotor = this.anchor(this.playWater, -1.98, 3.44, -2.55);
  private readonly falls: Group[] = [];
  private readonly playPath = this.anchor(this.playWater, 1.283, 0.176, 1.83);
  private readonly splashers = [
    this.jogger(this.playPath, 0xff3322, 0x924828, 0xffbc10),
    this.jogger(this.playPath, 0xfadd06, 0xd59066, 0xff6315),
  ] as const;
  private buildWater() {
    this.fixed(this.playWater, 901, -12);
    this.actors.add(this.playWater);
    const yellow = 0xffbc10,
      sky = 0x5ae1f9,
      red = 0xf03b13;
    for (let i = 0; i < 15; i++) {
      const t = (i * Math.PI * 2) / 15;
      const strip = this.pose(
        this.tip,
        yellow,
        0.503 * Math.sin(t),
        0,
        0.503 * Math.cos(t),
        0.237,
        0.995,
        0.069,
        this.box,
      );
      strip.rotation.order = 'YXZ';
      strip.rotation.y = t;
      strip.rotation.x = 0.122;
    }
    this.pose(this.tip, yellow, 0, -0.49, 0, 0.461, 0.062, 0.461, this.round);
    this.pose(this.tip, 0xff7812, 0, 0.481, 0, 0.569, 0.569, 0.962, this.ring).rotation.x =
      Math.PI / 2;
    for (let i = 0; i < 48; i++)
      this.falls.push(
        this.pose(this.playWater, i % 3 ? sky : 0xe6ffff, 0, 0, 0, 0.091, 0.13, 0.095),
      );
    this.rotor.rotation.y = 0.558;
    for (let i = 0; i < 8; i++) {
      const blade = this.anchor(this.rotor, 0, 0, 0);
      blade.rotation.z = (i * Math.PI) / 4;
      this.pose(blade, red, 0, 0.849, 0, 0.163, 1.378, 0.119, this.box);
      this.pose(blade, red, 0, 1.324, 0, 0.74, 0.47, 0.301, this.box).rotation.x = 0.529;
      this.pose(blade, yellow, 0, 1.344, 0.159, 0.578, 0.074, 0.065, this.box);
    }
    this.pose(this.rotor, red, 0, 0, 0, 1.081, 1.081, 1.27, this.ring);
    this.pose(this.rotor, yellow, 0, 0, 0.145, 0.375, 0.375, 0.191);
    this.pose(this.rotor, 0x184373, 0, 0, 0.32, 0.19, 0.19, 0.082);
    for (let i = 0; i < 21; i++) {
      const a = (i * Math.PI * 2) / 21;
      for (let j = 0; j < 3; j++) {
        this.falls.push(
          this.pose(
            this.playWater,
            j === 1 ? sky : 0xe6ffff,
            2.53 - 1.72 * Math.cos(a),
            0,
            -6.17 + 1.72 * Math.sin(a),
            0.039,
            0.234,
            0.039,
          ),
        );
      }
    }
  }
  private bucket(t: number) {
    return 0.253 * Math.sin(1.25 * t) + 2.12 * (0.5 + 0.5 * Math.cos(1.25 * t)) ** 5;
  }
  private splash(d: number, time: number) {
    this.playWater.visible = this.spray.visible = Math.abs(d - 901) < 125;
    this.readings.sprayHeight = null;
    if (this.playWater.visible) {
      this.droplets(time);
      this.tip.rotation.x = this.bucket(time);
      this.rotor.rotation.z = time * 1.07;
      // Leave the lip in its position at emission. The last drips remain
      // airborne as the counterweight rights the bucket.
      for (const [i, drop] of this.falls.entries()) {
        if (i >= 48) {
          const f = (time * 1.21 + ((0.06 * i) % 1) + (i % 3) / 3) % 1;
          drop.position.y = 0.24 + (1 - f * f) * 2.63;
          drop.scale.y = 0.091 + 0.184 * f;
        } else {
          const age = ((time + i * 0.319) % 1) * 0.92;
          const a = this.bucket(time - age);
          const s = Math.sin(a),
            c = Math.cos(a);
          const h = 2.85 + 0.49 * c - 0.543 * s - 4.905 * age * age;
          drop.position.set(
            -3.155 + 0.075 * ((i % 7) - 3),
            Math.max(h, 0.14),
            2 + 0.49 * s + 0.543 * c + age * (1.23 + (i % 4) * 0.17),
          );
          const w = Math.min(1, Math.max(0, (a - 0.78) * 4), Math.max(0, (h - 0.141) * 5));
          drop.scale.set(0.089 * w, (0.121 + age * 0.179) * w, 0.076 * w);
        }
      }
      for (const [i, { person, arms, legs }] of this.splashers.entries()) {
        const distance = time * 1.89 + 5.66 + i * 10.71;
        this.followPath(person, distance, 1.325, 6.47);
        for (const [j, arm] of arms.entries())
          arm.rotation.x = 0.182 - this.stride(legs[j]!, distance / 0.72 + j * 0.936);
      }
    }
    this.readings.wheelAngle = this.playWater.visible ? this.rotor.rotation.z : null;
    this.readings.bucketAngle = this.playWater.visible ? this.tip.rotation.x : null;
    this.readings.splashStride = this.playWater.visible
      ? this.splashers[0].legs[0]!.hip.rotation.x
      : null;
  }
  private paint(color: number) {
    let material = this.paints.get(color);
    if (!material) {
      material = new MeshBasicMaterial({ color, side: DoubleSide });
      this.paints.set(color, material);
    }
    return material;
  }

  private readonly path = new Group();
  private readonly push = this.anchor(this.scooter, 0.125, 0.575, 0.069);
  private readonly pushingKnee = this.anchor(this.push, 0, -0.259, 0);
  private readonly parent = this.jogger(this.stroller, 0xff6524, 0xb96943, 0x12b593, true);
  private readonly buggyWheels: Group[] = [];
  private readonly scooterWheels: Group[] = [];
  private buildFamily() {
    this.fixed(this.path, 1329, 10.56, 0.054);
    this.path.add(this.stroller, this.scooter);
    this.actors.add(this.path);
    const navy = 0x0b346c,
      orange = 0xff6524,
      mint = 0x0ad4b3,
      cream = 0xfffaee,
      silver = 0xaad2d2,
      frame = 0x172933;
    const cart = this.stroller;

    // A fixed fork at the nose, two wide-set rear wheels and a brake bar.
    for (const [x, z] of [
      [0, -0.677],
      [-0.344, 0.355],
      [0.344, 0.355],
    ] as const) {
      const rim = this.anchor(cart, x, 0.209, z);
      this.buggyWheels.push(rim);
      this.pose(rim, frame, 0, 0, 0, 0.191, 0.191, 1.81, this.ring).rotation.y = Math.PI / 2;
      this.pose(rim, silver, 0, 0, 0, 0.165, 0.165, 0.89, this.ring).rotation.y = Math.PI / 2;
      this.pose(rim, frame, 0, 0, 0, 0.056, 0.094, 0.056, this.wheel).rotation.z = Math.PI / 2;
      this.pose(rim, orange, 0, 0, 0, 0.035, 0.1, 0.035, this.wheel).rotation.z = Math.PI / 2;
      for (let i = 0; i < 6; i++)
        this.pose(rim, silver, 0, 0, 0, 0.019, 0.346, 0.013, this.box).rotation.x =
          (i * Math.PI) / 6;
      this.pose(rim, cream, 0, 0.187, 0, 0.043, 0.026, 0.08, this.box);
      this.pose(cart, 0x84583e, x, 0.003, z, 0.118, 0.003, 0.198);
    }
    for (const s of [-1, 1]) {
      this.link(cart, frame, [s * 0.292, 0.209, 0.355], [s * 0.212, 0.734, -0.279], 0.062);
      this.link(cart, silver, [s * 0.063, 0.209, -0.677], [s * 0.28, 0.828, 0.324], 0.057);
      this.link(cart, frame, [s * 0.28, 0.828, 0.324], [s * 0.262, 1.126, 0.718], 0.051);
      this.link(cart, silver, [s * 0.298, 0.209, 0.355], [s * 0.27, 0.39, -0.465], 0.049);
      this.pose(cart, navy, s * 0.226, 0.618, -0.118, 0.121, 0.16, 0.419);
      this.pose(cart, orange, s * 0.277, 0.727, 0.103, 0.076, 0.079, 0.075);
      this.pose(cart, navy, s * 0.262, 0.95, 0.171, 0.051, 0.253, 0.243);
    }
    this.link(cart, frame, [-0.336, 0.209, 0.355], [0.336, 0.209, 0.355], 0.064);
    this.link(cart, frame, [-0.307, 1.126, 0.718], [0.307, 1.126, 0.718], 0.054);
    this.pose(cart, navy, 0, 0.388, -0.031, 0.477, 0.134, 0.657, this.box);
    this.pose(cart, navy, 0, 0.625, -0.092, 0.296, 0.177, 0.463);
    this.pose(cart, 0x4c9dc1, 0, 0.658, -0.101, 0.213, 0.165, 0.347);
    this.pose(cart, navy, 0, 0.808, 0.213, 0.314, 0.32, 0.151).rotation.x = 0.321;
    // The canopy folds over the passenger in a series of shallow ribs.
    for (let i = 0; i < 11; i++) {
      const a = i * 0.203 - 0.111;
      const fold = this.anchor(cart, 0, 0.869, 0.107);
      fold.rotation.x = -a;
      this.pose(fold, i === 10 ? cream : navy, 0, 0, 0.347, 0.624, 0.096, 0.062, this.box);
      for (const s of [-1, 1])
        this.link(fold, navy, [0.267 * s, 0, -0.031], [0.301 * s, 0, 0.346], 0.07);
    }
    // The front axle has a pair of wheels. A smaller one tucks under the brake.
    const ride = this.scooter;
    for (const [x, z, r] of [
      [0, 0.339, 0.054],
      [-0.104, -0.327, 0.073],
      [0.104, -0.327, 0.073],
    ] as const) {
      const rim = this.anchor(ride, x, r, z);
      this.scooterWheels.push(rim);
      this.pose(rim, frame, 0, 0, 0, r, 0.041, r, this.wheel).rotation.z = Math.PI / 2;
      this.pose(rim, mint, 0, 0, 0, r * 0.69, 0.052, r * 0.69, this.wheel).rotation.z = Math.PI / 2;
      this.pose(rim, cream, 0, 0, 0, 0.06, 0.018, 0.056, this.box);
    }
    this.pose(ride, 0x906240, 0, 0.004, 0, 0.142, 0.003, 0.488);
    this.link(ride, frame, [-0.096, 0.073, -0.327], [0.096, 0.073, -0.327], 0.045);
    this.pose(ride, mint, 0, 0.09, 0, 0.192, 0.048, 0.661, this.box);
    this.pose(ride, frame, 0, 0.117, 0.041, 0.154, 0.014, 0.492, this.box);
    this.pose(ride, orange, 0, 0.135, 0.323, 0.096, 0.022, 0.133, this.box);
    this.link(ride, mint, [0, 0.09, -0.319], [0, 0.511, -0.302], 0.071);
    this.link(ride, silver, [0, 0.511, -0.302], [0, 0.866, -0.285], 0.046);
    this.link(ride, frame, [-0.239, 0.866, -0.285], [0.239, 0.866, -0.285], 0.043);
    // Planted shoe and bent supporting leg. The outside leg pushes.
    const skin = 0x9d5433,
      helm = 0xffbc10;
    this.pose(ride, navy, -0.027, 0.175, 0.053, 0.065, 0.06, 0.112);
    this.link(ride, navy, [-0.027, 0.194, 0.054], [-0.05, 0.362, -0.022], 0.098);
    this.link(ride, navy, [-0.05, 0.362, -0.022], [-0.047, 0.588, 0.063], 0.119);
    this.push.rotation.z = 0.121;
    this.pose(this.push, navy, 0, -0.136, 0, 0.066, 0.196, 0.078);
    this.pose(this.pushingKnee, navy, 0, -0.106, 0, 0.058, 0.165, 0.068);
    this.pose(this.pushingKnee, orange, 0, -0.252, -0.041, 0.065, 0.061, 0.117);
    this.pose(this.pushingKnee, cream, 0, -0.296, -0.041, 0.068, 0.021, 0.114);
    this.pose(ride, navy, 0.018, 0.591, 0.054, 0.139, 0.103, 0.106);
    this.pose(ride, 0xe52b46, 0.018, 0.771, 0.009, 0.169, 0.249, 0.114).rotation.x = -0.16;
    this.pose(ride, skin, 0.018, 0.955, -0.033, 0.07, 0.11, 0.06);
    this.pose(ride, skin, 0.018, 1.104, -0.064, 0.134, 0.152, 0.136);
    this.pose(ride, 0x241923, 0.018, 1.123, -0.013, 0.145, 0.131, 0.132);
    this.pose(ride, frame, 0.015, 1.196, -0.059, 0.166, 0.139, 0.179);
    this.pose(ride, helm, 0.015, 1.228, -0.06, 0.176, 0.136, 0.189);
    this.pose(ride, orange, 0.015, 1.247, -0.061, 0.047, 0.121, 0.191);
    for (const s of [-1, 1]) {
      const shoulder: XYZ = [s * 0.152, 0.889, -0.01],
        elbow: XYZ = [s * 0.192, 0.76, -0.142],
        hand: XYZ = [s * 0.176, 0.866, -0.285];
      this.link(ride, 0xe52b46, shoulder, elbow, 0.107);
      this.link(ride, skin, elbow, hand, 0.083);
      this.pose(ride, skin, ...hand, 0.061, 0.056, 0.063);
      this.pose(ride, frame, s * 0.056 + 0.016, 1.29, -0.185, 0.024, 0.028, 0.055);
      this.link(
        ride,
        frame,
        [s * 0.123 + 0.018, 1.165, -0.054],
        [s * 0.056 + 0.018, 0.976, -0.11],
        0.018,
      );
      this.pose(ride, frame, s * 0.05 + 0.018, 1.097, -0.191, 0.016, 0.02, 0.014);
    }
  }

  // Each family member travels their own lane of a stadium-shaped promenade.
  // Integrate distance rather than angular phase so wheels keep their speed
  // through each end, including at the lap seam.
  private followPath(actor: Group, metres: number, radius: number, straight = 12.6) {
    const arc = radius * Math.PI,
      half = straight + arc;
    const turns = Math.floor(metres / half);
    const along = metres - turns * half;
    const bend = Math.max(0, (along - straight) / radius);
    const side = turns % 2 === 0 ? 1 : -1;
    const x = -radius * Math.cos(bend);
    const z = straight * 0.5 - Math.min(along, straight) - radius * Math.sin(bend);
    actor.position.set(x * side, 0, z * side);
    actor.rotation.y = -turns * Math.PI - bend;
  }
  private promenade(d: number, time: number) {
    this.path.visible = Math.abs(d - 1329) < 130;
    if (this.path.visible) {
      const buggy = 1.99 * time + 28.28;
      const kick = time * 4.46;
      const child = 2.26 * time + 38.6 - 0.14 * Math.sin(kick);
      this.followPath(this.stroller, buggy, 2.54);
      this.followPath(this.scooter, child, 4.39);
      for (const wheel of this.buggyWheels)
        wheel.rotation.x = -(buggy + wheel.position.x * this.stroller.rotation.y) / 0.209;
      for (const wheel of this.scooterWheels)
        wheel.rotation.x = -(child + wheel.position.x * this.scooter.rotation.y) / wheel.position.y;
      for (const [i, leg] of this.parent.legs.entries()) this.stride(leg, buggy + i * 0.936);
      this.push.rotation.x = 0.103 - 0.438 * Math.sin(kick);
      this.pushingKnee.rotation.x = -0.091 - 0.971 * (0.5 - 0.5 * Math.cos(kick));
    }
    this.readings.pushAngle = this.path.visible ? this.push.rotation.x : null;
    this.readings.rearWheelAngle = this.path.visible ? this.buggyWheels[1]!.rotation.x : null;
    this.readings.strollerTravel = this.path.visible ? this.stroller.position.z : null;
  }
  private fixed(group: Group, distance: number, lane: number, up = 0) {
    const p = this.course.place(distance, lane, this.p);
    group.position.set(p.x, p.y + up, p.z);
    group.rotation.y = p.heading;
  }
  private constructor(
    private readonly course: Course,
    private readonly textures: Texture[],
  ) {
    for (const t of textures) {
      t.flipY = false;
      t.colorSpace = SRGBColorSpace;
    }
    this.materials.PlaygroundTrees.map = textures[0]!;
    this.materials.PlaygroundTrees.color.setHex(0xbbd3a5);
    this.materials.ParkFamilies.map = textures[1]!;
    this.materials.ParkSign.map = textures[2]!;
    const canopy = sin(positionWorld.x.mul(0.33).add(sin(positionWorld.z.mul(0.71)).mul(2.5))).add(
      sin(positionWorld.z.mul(0.27).add(positionWorld.x.mul(0.32))),
    );
    const light = canopy.smoothstep(-0.41, 0.48).mul(0.48).add(0.56);
    const grit = sin(positionWorld.x.mul(83).add(positionWorld.z.mul(131)))
      .mul(0.036)
      .add(0.96);
    const mow = sin(positionWorld.x.mul(0.72).add(positionWorld.z.mul(0.58)))
      .mul(0.034)
      .add(0.98);
    this.materials.ParkLawn.colorNode = vertexColor()
      .rgb.mul(mow)
      .mul(grit)
      .mul(light.mul(0.53).add(0.5));
    this.materials.ParkAsphalt.colorNode = vertexColor().rgb.mul(light).mul(grit);
    this.buildEquipment();
    this.buildWater();
    this.buildFamily();
    this.mallards();
    this.buildFlyer();
    this.batchParts();
    this.fixed(this.spray, 901, -12);
    this.fixed(this.fountain, 1863, -19.9);
    this.jets = new InstancedMesh(this.drop, this.paint(0xd1faff), 8 * 19);
    this.plume = new InstancedMesh(this.drop, this.paint(0xb7e8f4), plumeParticles);
    // Spray stays inside each basin across the full cycle.
    this.jets.frustumCulled = false;
    this.plume.frustumCulled = false;
    this.spray.add(this.jets);
    this.fountain.add(this.plume);
    this.root.add(this.spray, this.fountain);
  }
  private readonly brood = new Group();
  private readonly ducks: { path: Group; body: Group; head: Group; wake: Group }[] = [];

  private mallards() {
    this.fixed(this.brood, 1863, -19.9, 0.186);
    this.actors.add(this.brood);
    for (let i = 0; i <= 5; i++) {
      const path = this.anchor(this.brood, 0, 0, 0);
      const wake = this.anchor(path, 0, 0, 0);
      const body = this.anchor(path, 0, 0.016, 0);
      const head = this.anchor(body, 0, 0.248, -0.186);
      this.ducks.push({ path, body, head, wake });
      const cream = i === 0 ? 0xe2b787 : 0xffd341;
      const dark = 0x36261c,
        back = i === 0 ? 0x835133 : 0x422e19;
      path.scale.setScalar(i === 0 ? 1.23 : 0.687 + 0.051 * (i % 2));
      this.pose(body, cream, 0, 0.061, 0, 0.157, 0.137, 0.287);
      this.pose(body, back, 0, 0.137, 0.041, 0.154, 0.103, 0.255);
      this.pose(body, dark, 0, 0.137, 0.224, 0.126, 0.041, 0.147).rotation.x = -0.41;
      this.pose(body, cream, 0, 0.18, -0.124, 0.087, 0.138, 0.101);
      this.pose(head, cream, 0, 0.039, -0.042, 0.105, 0.112, 0.107);
      this.pose(head, back, 0, 0.11, -0.04, 0.097, 0.056, 0.095);
      this.pose(head, i === 0 ? 0xe4791b : dark, 0, 0.017, -0.181, 0.059, 0.032, 0.091);
      this.pose(head, dark, 0, 0.037, -0.241, 0.038, 0.013, 0.039);
      this.pose(wake, 0x235a65, 0, 0.014, 0, 0.202, 0.007, 0.353);
      for (const side of [-1, 1]) {
        this.pose(head, dark, 0.093 * side, 0.056, -0.027, 0.014, 0.017, 0.076).rotation.x = -0.091;
        this.pose(head, 0x140e0b, 0.094 * side, 0.057, -0.079, 0.018, 0.019, 0.018);
        this.pose(body, back, 0.104 * side, 0.117, 0.037, 0.071, 0.098, 0.216);
        this.pose(
          body,
          i === 0 ? 0xc9b48f : cream,
          0.173 * side,
          0.125,
          0.045,
          0.018,
          0.048,
          0.098,
        );
        this.pose(body, i === 0 ? 0x244592 : back, 0.179 * side, 0.125, 0.05, 0.019, 0.031, 0.071);
        for (let j = 0; j < 3; j++) {
          const length = 0.21 + 0.079 * j;
          this.link(
            wake,
            j === 1 ? 0x8dc9cb : 0xc4e8e0,
            [side * (0.143 + j * 0.012), 0.019, -0.09 + j * 0.232],
            [side * (0.23 + 0.071 * j), 0.019, length + j * 0.26],
            0.024,
          );
        }
      }
    }
  }
  private swim(d: number, time: number) {
    this.brood.visible = this.fountain.visible = Math.abs(d - 1863) < 149;
    if (this.brood.visible) {
      this.cascade(time);
      for (const [i, bird] of this.ducks.entries()) {
        // Follow the same ellipse in sequence and keep each wake tangent
        // to the path, even as the head turns independently.
        const t = time * 0.063 - 2.586 - i * 0.067;
        const phase = time * 3.5 - i * 0.791;
        bird.path.position.set(10.61 * Math.cos(t), 0, -12.95 * Math.sin(t));
        bird.path.rotation.y = Math.atan2(10.61 * Math.sin(t), 12.95 * Math.cos(t));
        bird.head.rotation.y = 0.39 * Math.sin(0.572 * phase);
        bird.body.position.y = 0.017 + 0.017 * Math.sin(phase);
        bird.body.rotation.x = 0.046 * Math.cos(phase);
        bird.wake.scale.z = 1 + 0.163 * Math.sin(phase);
      }
    }
    this.readings.duckLane = this.brood.visible ? this.ducks[0]!.path.position.x : null;
  }

  private readonly jetAxis = new Vector3();
  private particle(
    batch: InstancedMesh,
    index: number,
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    width: number,
    step: number,
  ) {
    this.transform.position.set(x, y, z);
    this.jetAxis.set(vx, vy, vz);
    this.transform.scale.set(width, width * 0.61 + this.jetAxis.length() * step, width);
    this.transform.quaternion.setFromUnitVectors(this.up, this.jetAxis.normalize());
    this.transform.updateMatrix();
    batch.setMatrixAt(index, this.transform.matrix);
  }
  private cascade(time: number) {
    let index = 0;
    // Three sets of jets start at their stone lips and return to the
    // corresponding pools under gravity. Align each drop with its tangent.
    for (const { count, steps, start, end, radius, range, speed, width } of sprayRings) {
      const duration = (speed + Math.sqrt(speed * speed + 19.62 * (start - end))) / 9.81;
      const v = range / duration;
      for (let i = 0; i < count; i++) {
        const angle = (i * 2 * Math.PI) / count,
          cs = Math.cos(angle),
          sn = Math.sin(angle);
        for (let j = 0; j < steps; j++) {
          const age = duration * ((time / duration + j / steps + i * 0.113) % 1);
          const r = radius + age * v;
          this.particle(
            this.plume,
            index++,
            r * cs,
            start + age * (speed - 4.905 * age),
            r * sn,
            v * cs,
            speed - 9.81 * age,
            v * sn,
            width,
            (duration * 0.405) / steps,
          );
        }
      }
    }
    this.plume.instanceMatrix.needsUpdate = true;
  }
  private droplets(time: number) {
    for (let i = 0; i < 8; i++) {
      const lift = 1.9 + 0.48 * Math.sin(time + i);
      for (let j = 0; j < 19; j++) {
        const age = (time * 0.87 + j / 19 + i * 0.113) % 1;
        const height = lift * 4 * age * (1 - age);
        this.particle(
          this.jets,
          i * 19 + j,
          1.18 - (Math.floor(i / 4) - 0.5) * 2.14 + age * 0.31,
          height + 0.14,
          0.95 - ((i % 4) - 1.5) * 1.65 + age * 0.395,
          0.31,
          lift * 4 * (1 - 2 * age),
          0.395,
          0.071,
          0.026,
        );
        if (!i && !j) this.readings.sprayHeight = height;
      }
    }
    this.jets.instanceMatrix.needsUpdate = true;
  }
  private readonly meadow = new Group();
  private readonly line = this.anchor(this.meadow, -0.456, 1.71, -0.282);
  private readonly bridle = this.anchor(this.meadow, 0, 0, 0);
  private readonly kiteHead = this.anchor(this.meadow, -0.072, 1.51, -0.056);
  private readonly ribbonStart = new Vector3();
  private readonly direction = new Vector3();
  private readonly tether = 13.64;
  private readonly ribbons: Group[][] = [];

  private buildFlyer() {
    // The flyer leans away from the pull. One hand holds a reel near the
    // waist while the line passes through the raised hand to the bridle.
    const body = this.meadow;
    const navy = 0x0e3566,
      coral = 0xff4126,
      shirt = 0xffbd19,
      skin = 0xbd744b,
      dark = 0x472620,
      cream = 0xffeed4;
    this.fixed(body, 2307, -12.35, -0.04);
    this.actors.add(body);
    this.pose(body, 0x48632d, 0.21, 0.002, 0.027, 0.56, 0.009, 0.338);
    for (const side of [-1, 1]) {
      const hip: XYZ = [-0.08 * side, 0.862, 0.081 * side];
      const knee: XYZ = [-0.179 * side - 0.084, 0.473, side * 0.12 - 0.076];
      const foot: XYZ = [-0.25 * side, 0.108, 0.16 * side + 0.025];
      this.link(body, navy, hip, knee, 0.166);
      this.pose(body, navy, ...knee, 0.099, 0.128, 0.103);
      this.link(body, navy, knee, foot, 0.138);
      this.pose(
        body,
        coral,
        foot[0] - 0.045,
        0.071,
        foot[2] - 0.035,
        0.097,
        0.084,
        0.156,
      ).rotation.y = 0.91;
      this.pose(
        body,
        cream,
        foot[0] - 0.045,
        0.027,
        foot[2] - 0.035,
        0.097,
        0.033,
        0.166,
      ).rotation.y = 0.91;
    }
    this.pose(body, navy, 0, 0.852, 0, 0.176, 0.15, 0.187);
    this.pose(body, shirt, 0.008, 1.12, 0.018, 0.213, 0.355, 0.222);
    this.pose(body, coral, 0.021, 1.11, 0.024, 0.223, 0.097, 0.223);
    this.pose(body, skin, -0.061, 1.439, -0.031, 0.087, 0.159, 0.088);
    const head = this.kiteHead;
    this.pose(head, skin, 0, 0.124, -0.027, 0.143, 0.181, 0.148);
    this.pose(head, dark, 0, 0.142, 0.041, 0.161, 0.172, 0.14);
    this.pose(head, navy, 0, 0.263, -0.011, 0.182, 0.122, 0.191);
    this.pose(head, navy, 0, 0.233, -0.154, 0.172, 0.035, 0.157);
    for (const s of [-1, 1]) {
      this.pose(head, skin, s * 0.139, 0.117, -0.047, 0.039, 0.046, 0.036);
      this.pose(head, dark, s * 0.064, 0.137, -0.161, 0.014, 0.022, 0.015);
    }
    const raised: XYZ = [this.line.position.x, this.line.position.y, this.line.position.z];
    const reel: XYZ = [-0.377, 1.256, -0.177];
    for (const [shoulder, elbow, hand] of [
      [[-0.146, 1.322, 0.106], [-0.31, 1.478, -0.045], raised],
      [[0.099, 1.324, -0.102], [-0.061, 1.114, -0.333], reel],
    ] as [XYZ, XYZ, XYZ][]) {
      this.link(body, shirt, shoulder, elbow, 0.138);
      this.pose(body, shirt, ...shoulder, 0.12, 0.12, 0.122);
      this.pose(body, skin, ...elbow, 0.072, 0.071, 0.074);
      this.link(body, skin, elbow, hand, 0.101);
      this.pose(body, skin, ...hand, 0.069, 0.081, 0.071);
    }
    this.pose(body, coral, ...reel, 0.117, 0.102, 0.117, this.wheel).rotation.z = Math.PI / 2;
    this.link(body, cream, reel, raised, 0.021);
    this.pose(this.line, 0x493e2f, 0, this.tether * 0.5, 0, 0.037, this.tether, 0.037, this.box);
    const sail = this.anchor(this.bridle, 0, 0, -0.557);
    // Opposed panels share their triangular geometry. The bowed spars put
    // the spine slightly ahead of the two lateral tips.
    for (const side of [-1, 1]) {
      const panel = new BufferGeometry();
      panel.setAttribute(
        'position',
        new Float32BufferAttribute([0, 0, 0.217, side * 1.51, 0, -0.127, 0, 1, 0.079], 3),
      );
      panel.setIndex(side === 1 ? [0, 1, 2] : [0, 2, 1]);
      panel.computeVertexNormals();
      this.shapes.add(panel);
      const color = side === 1 ? 0xffc114 : 0xff3321;
      this.pose(sail, color, 0, 0, 0, 1, 1.226, 1, panel);
      this.pose(sail, color, 0, 0, 0, 1, 2.18, 1, panel).rotation.z = Math.PI;
      const tip: XYZ = [side * 1.51, 0, -0.127];
      this.link(sail, navy, [0, 0, 0.23], tip, 0.029);
      this.link(sail, cream, [0, 1.226, 0.079], tip, 0.048);
      this.link(sail, cream, [0, -2.18, 0.079], tip, 0.048);
    }
    this.link(sail, navy, [0, 0, 0.223], [0, 1.226, 0.079], 0.035);
    this.link(sail, navy, [0, 0, 0.223], [0, -2.18, 0.079], 0.035);
    for (const h of [-1.229, 0.937]) this.link(sail, cream, [0, 0, 0.557], [0, h, 0.164], 0.028);
    this.pose(sail, navy, 0, 0, 0.228, 0.178, 0.178, 0.076);
    for (const [i, color] of [0xff3321, 0xffc114, 0x1c77b9].entries()) {
      const ribbon: Group[] = [];
      this.ribbons.push(ribbon);
      for (let j = 0; j < 16 - i * 2; j++) {
        const segment = this.anchor(body, 0, 0, 0);
        ribbon.push(segment);
        this.pose(segment, color, 0, 0.203, 0, 0.107, 0.423, 0.059, this.box);
        if (i === 1 && j % 4 === 1)
          for (const side of [-1, 1])
            this.pose(segment, coral, 0.138 * side, 0.201, 0, 0.177, 0.098, 0.045).rotation.z =
              side * 0.45;
      }
    }
  }

  private fly(d: number, time: number) {
    this.meadow.visible = Math.abs(d - 2307) < 145;
    if (this.meadow.visible) {
      const yaw = 0.804 + 0.314 * Math.sin(0.655 * time + 0.58) + 0.103 * Math.sin(1.31 * time);
      const elevation = 0.843 + 0.096 * Math.sin(time * 0.976);
      const climb = Math.sin(elevation),
        span = Math.cos(elevation);
      this.direction.set(-span * Math.sin(yaw), climb, -span * Math.cos(yaw));
      this.line.quaternion.setFromUnitVectors(this.up, this.direction);
      this.bridle.position.copy(this.line.position).addScaledVector(this.direction, this.tether);
      this.kiteHead.rotation.set(0.54 * elevation, 0.698 + 0.46 * (yaw - 0.65), 0, 'YXZ');
      this.bridle.rotation.set(
        0.456 + 0.116 * Math.sin(1.117 * time),
        yaw,
        0.26 * Math.cos(0.655 * time - 0.18),
        'YXZ',
      );
      for (const [i, ribbon] of this.ribbons.entries()) {
        this.ribbonStart
          .set(0, -2.18, -0.478)
          .applyQuaternion(this.bridle.quaternion)
          .add(this.bridle.position);
        for (const [j, segment] of ribbon.entries()) {
          // Each short strip follows a slightly older gust. The next
          // strip starts exactly at the free end of the last one.
          const t = time - j * 0.097;
          const wave = Math.sin(t * 3.69 + i * 0.48);
          const drift = 0.797 + 0.26 * Math.sin(0.655 * t) + 0.17 * wave;
          const across = 0.136 * (i - 1) + 0.683 * Math.sin(Math.min(1, 0.05 * j) * 1.58);
          this.direction
            .set(
              -across * Math.cos(drift) + 0.119 * wave,
              -0.834 + 0.259 * wave + 0.017 * j,
              across * Math.sin(drift) + 0.072 * Math.cos(t * 3.69),
            )
            .normalize();
          segment.position.copy(this.ribbonStart);
          segment.quaternion.setFromUnitVectors(this.up, this.direction);
          this.ribbonStart.addScaledVector(this.direction, 0.406);
        }
      }
    }
    this.readings.kiteSway = this.meadow.visible ? this.bridle.position.x : null;
  }

  update(metres: number, time: number) {
    const d = ((metres % lapLength) + lapLength) % lapLength;
    this.readings.parkStation = d;
    this.play(d, time);
    this.splash(d, time);
    this.swim(d, time);
    this.fly(d, time);
    this.promenade(d, time);
    this.drawVisitors();
  }
  sightline(metres: number, camera: Vector3, ahead: CoursePlace) {
    const d = ((metres % lapLength) + lapLength) % lapLength;
    for (const [station, destination, side, up] of views) {
      const offset = d - station;
      if (offset <= -70 || offset >= 61) continue;
      const t = Math.min(1, (70 + offset) / 51, 1 - offset / 61);
      const rider = this.course.place(metres, 0, this.p);
      const target = this.course.place(metres - d + destination, side, this.target);
      // Carry the gaze forward as the bike passes. Otherwise the stroller
      // can pull the camera around to face the rider on the next bend.
      const past = Math.max(0, offset);
      const advance = (past * past) / (past + 1.35);
      target.x -= advance * Math.sin(rider.heading);
      target.z -= advance * Math.cos(rider.heading);
      aimAtLandmark(camera, ahead, rider, target, t * t * (3 - 2 * t), up, 2.82, 5, 17);
      break;
    }
  }
  report() {
    return this.readings;
  }
  dispose() {
    this.root.clear();
    this.actors.clear();
    for (const { mesh } of this.batches) mesh.dispose();
    this.petal.dispose();
    this.ring.dispose();
    this.round.dispose();
    this.cloth.dispose();
    this.jets.dispose();
    this.plume.dispose();
    for (const x of [
      ...this.shapes,
      ...this.paints.values(),
      ...Object.values(this.materials),
      ...this.textures,
    ])
      x.dispose();
  }
}
