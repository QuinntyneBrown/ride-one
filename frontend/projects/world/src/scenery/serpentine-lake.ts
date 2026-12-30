import { aimAtLandmark } from './road-view';
import {
  BoxGeometry,
  CatmullRomCurve3,
  DoubleSide,
  Group,
  Color,
  DynamicDrawUsage,
  InstancedMesh,
  type Object3D,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshLambertNodeMaterial,
  RepeatWrapping,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  TubeGeometry,
  Vector3,
  type BufferGeometry,
  type Texture,
} from 'three/webgpu';
import { attribute, color, mix, positionWorld, sin, texture, uniform, vec2 } from 'three/tsl';
import type { Course, CoursePlace } from './course';

const LAP = 3318.75,
  WATER = 17.65;
// The two tapers match the water edge in the Blender model.
const taper = (d: number, a: number, b: number) => {
  const u = Math.min(1, Math.max(0, (d - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
const shore = (d: number) => {
  const bank = 18 + 4 * Math.sin(d / 106) + 2.5 * Math.sin(d / 51);
  const inlet =
    taper(d, 40, 68) * (1 - taper(d, 108, 142)) + taper(d, 2083, 2105) * (1 - taper(d, 2145, 2158));
  return (
    Math.max(8.87, bank - 12 * Math.exp(-(((d - 3042) / 47) ** 2))) * (1 - inlet) + 10.62 * inlet
  );
};
const position = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
const VIEWS = [
  [80, 98, 16, 1.6],
  [620, 632, -10.6, 0.88],
  [1290, 1330, 47, 5.3],
  [2130, 2144, 14, 1.37],
  [3040, 3048, 10, -1.2],
  [4510, 4650, 90, 4],
] as const;
interface Runner {
  body: Group;
  ground: Group;
  limbs: { sign: number; thigh: Group; hem: Group; calf: Group; foot: Group; arm: Group }[];
}

export class SerpentineLake {
  readonly root = new Group();
  readonly materials = {
    PlaneShade: new MeshBasicMaterial({ side: DoubleSide, transparent: true, depthWrite: false }),
    BridgeAshlar: new MeshBasicMaterial({ side: DoubleSide }),
    HydeParkLawns: new MeshLambertNodeMaterial({ side: DoubleSide }),
    LidoCafe: new MeshBasicMaterial({ side: DoubleSide }),
    ParkSigns: new MeshBasicMaterial({ side: DoubleSide }),
    ParkTarmac: new MeshLambertNodeMaterial({ side: DoubleSide }),
    LongWater: new MeshLambertNodeMaterial({ side: DoubleSide }),
    LondonPlanes: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.43 }),
    ParkVisitors: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.44 }),
    ParkPavilion: new MeshBasicMaterial({ side: DoubleSide }),
  };
  private readonly time = uniform(0);
  private readonly paint = new MeshLambertMaterial();
  private readonly actors = new Group();
  private readonly parts: { shape: BufferGeometry; node: Group; tint: Color }[] = [];
  private readonly batches: {
    mesh: InstancedMesh;
    parts: { actor: Object3D; node: Group; tint: Color }[];
  }[] = [];
  private readonly cormorant = new Group();
  private readonly wings: Group[] = [];
  private readonly pedalo = new Group();
  private readonly axle = new Group();
  private readonly seated: { sign: number; thigh: Group; calf: Group; shoe: Group }[] = [];
  private readonly oval = new SphereGeometry(1, 9, 7);
  private readonly box = new BoxGeometry();
  private readonly neck = new TubeGeometry(
    new CatmullRomCurve3([
      new Vector3(0, 0.02, -0.18),
      new Vector3(0, 0.16, -0.25),
      new Vector3(0, 0.37, -0.25),
      new Vector3(0, 0.56, -0.32),
      new Vector3(0, 0.58, -0.43),
      new Vector3(0, 0.5, -0.48),
    ]),
    12,
    0.048,
    6,
    false,
  );
  private readonly birds: Group[] = [];
  private readonly necks: { neck: Group; bill: Group }[] = [];
  private readonly swimmers: { group: Group; roll: Group; arms: Group[] }[] = [];
  private readonly rowboats: {
    group: Group;
    oars: Group[];
    blades: Group[];
    arms: [Group, Group, Group][];
    rower: Group;
  }[] = [];
  private readonly runners: Runner[] = [];
  private readonly p = position();
  private readonly focus = position();
  private readonly data = {
    pedalPhase: null as number | null,
    heelLift: null as number | null,
    swimmerArm: null as number | null,
    billHeight: null as number | null,
    wingSpread: null as number | null,
    featherAngle: null as number | null,
    swanHeading: null as number | null,
    oarSweep: null as number | null,
    joggerKnee: null as number | null,
  };
  static async load(course: Course) {
    const loader = new TextureLoader();
    const results = await Promise.allSettled(
      [
        'asphalt',
        'planes',
        'pavilion',
        'visitors',
        'ashlar',
        'grass',
        'water',
        'cafe',
        'shade',
        'signs',
      ].map((n) => loader.loadAsync('courses/serpentine-' + n + '.webp')),
    );
    const maps = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const failure = results.find((r) => r.status === 'rejected');
    if (failure) {
      for (const m of maps) m.dispose();
      throw failure.reason;
    }
    return new SerpentineLake(course, maps);
  }
  private constructor(
    private readonly course: Course,
    private readonly maps: Texture[],
  ) {
    for (const t of maps) {
      t.colorSpace = SRGBColorSpace;
      t.flipY = false;
    }
    const asphalt = maps[0]!;
    asphalt.wrapS = asphalt.wrapT = RepeatWrapping;
    asphalt.anisotropy = 4;
    this.materials.ParkTarmac.colorNode = texture(asphalt, positionWorld.xz.div(4)).rgb;
    this.materials.LondonPlanes.map = maps[1]!;
    this.materials.ParkPavilion.map = maps[2]!;
    this.materials.ParkVisitors.map = maps[3]!;
    this.materials.BridgeAshlar.map = maps[4]!;
    this.materials.LidoCafe.map = maps[7]!;
    this.materials.PlaneShade.map = maps[8]!;
    this.materials.ParkSigns.map = maps[9]!;
    this.materials.LondonPlanes.color.setHex(0xd7f4cc);
    for (const map of maps.slice(4, 7)) {
      map.wrapS = map.wrapT = RepeatWrapping;
      map.anisotropy = 4;
    }
    maps[8]!.wrapS = maps[8]!.wrapT = RepeatWrapping;
    const shade = texture(maps[8]!, positionWorld.xz.div(16)).a;
    this.materials.HydeParkLawns.colorNode = attribute('color', 'vec3')
      .mul(
        texture(maps[5]!, positionWorld.xz.div(3.8))
          .rgb.mul(2.95)
          .add(0.53)
          .mul(
            sin(positionWorld.x.mul(0.061).add(sin(positionWorld.z.mul(0.078))))
              .mul(0.09)
              .add(0.99),
          ),
      )
      .mul(shade.mul(-0.36).add(1));
    const ripple = sin(
      positionWorld.z
        .mul(2.8)
        .add(positionWorld.x.mul(0.5))
        .add(sin(positionWorld.x.mul(0.43).add(this.time.mul(0.69))).mul(2))
        .add(this.time.mul(1.1)),
    );
    const breeze = sin(positionWorld.x.mul(0.078).add(positionWorld.z.mul(0.11)))
      .mul(0.5)
      .add(0.5);
    // Two angled, drifting ripples keep the tree reflections from forming regular bars.
    const rippled = positionWorld.xz.add(
      vec2(ripple.mul(0.041), sin(positionWorld.x.mul(0.34)).mul(0.58).add(this.time.mul(0.025))),
    );
    const surface = texture(maps[6]!, rippled.div(vec2(6.33, 8.7))).rgb;
    const cross = texture(
      maps[6]!,
      vec2(rippled.x.add(rippled.y.mul(0.31)), rippled.y.sub(rippled.x.mul(0.27))).div(
        vec2(22, 17),
      ),
    ).rgb;
    const water = mix(surface, cross, breeze.mul(0.28).add(0.42));
    this.materials.LongWater.colorNode = mix(water, color(0x5b92a0), breeze.mul(0.15).add(0.415));
    for (let i = 0; i < 17; i++) this.makeBird(i);
    for (let i = 0; i < 5; i++) this.makeBoat(i);
    for (let i = 0; i < 4; i++) this.runners.push(this.makeRunner(i));
    this.makeSwimmer(0);
    this.makeSwimmer(1);
    this.makePedalo();
    this.makeCormorant();
    this.batchParts();
    this.update(0, 0);
  }
  // A part in the pose tree has only a transform. Each shape is drawn once
  // across the visible visitors, with a colour and matrix per instance.
  private part(
    parent: Group,
    tint: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    shape: BufferGeometry = this.oval,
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
      const mesh = new InstancedMesh(shape, this.paint, parts.length);
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      // Actors move between different sections of the lake. Cull each at its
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
        if (!actor.visible) continue;
        mesh.setMatrixAt(n, node.matrixWorld);
        mesh.setColorAt(n++, tint);
      }
      mesh.count = n;
      mesh.visible = n > 0;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }

  // Fit a segment between its joints in the actor's vertical plane.
  private segment(node: Group, ay: number, az: number, by: number, bz: number) {
    node.position.y = (ay + by) * 0.5;
    node.position.z = (az + bz) * 0.5;
    node.scale.y = Math.hypot(by - ay, bz - az) * 0.5 + 0.015;
    node.rotation.x = Math.atan2(bz - az, by - ay);
  }

  private makePedalo() {
    const hull = this.pedalo;
    this.actors.add(hull);
    const blue = 0x1574d9,
      navy = 0x104882,
      sky = 0x4ba6ef,
      cream = 0xfff6d8;
    for (const side of [-1, 1]) {
      const x = side * 0.702;
      this.part(hull, blue, x, 0.088, 0, 0.52, 0.375, 3.08, this.box);
      this.part(hull, sky, x, 0.302, 0, 0.527, 0.108, 3.11, this.box);
      this.part(hull, navy, x + side * 0.261, 0.102, 0, 0.014, 0.089, 3.012, this.box);
      for (const end of [-1, 1]) {
        this.part(hull, blue, x, 0.131, end * 1.496, 0.262, 0.209, 0.344);
        this.part(hull, sky, x, 0.301, end * 1.496, 0.268, 0.074, 0.357);
      }
      // A narrow seat and backrest across from the pedalling passengers.
      this.part(hull, blue, side * 0.348, 0.311, -1.245, 0.675, 0.17, 0.449, this.box);
      this.part(hull, blue, side * 0.348, 0.565, -1.453, 0.644, 0.466, 0.135, this.box).rotation.x =
        -0.13;
      this.part(hull, sky, side * 0.348, 0.799, -1.481, 0.645, 0.067, 0.153, this.box);
      this.part(hull, blue, side * 0.385, 0.39, 0.446, 0.696, 0.147, 0.62, this.box);
      this.part(hull, blue, side * 0.385, 0.645, 0.76, 0.655, 0.473, 0.157, this.box).rotation.x =
        0.17;
      this.part(hull, sky, side * 0.385, 0.864, 0.808, 0.642, 0.071, 0.18, this.box);
      for (const end of [-1, 1]) {
        const wake = this.part(
          hull,
          0xc3d7d2,
          x + side * (0.37 + end * 0.08),
          0.018,
          1.89,
          0.018,
          0.011,
          1.36,
        );
        wake.rotation.y = side * 0.245;
      }
    }
    this.part(hull, navy, 0, 0.166, 0, 1.53, 0.1, 2.8, this.box);
    this.part(hull, blue, 0, 0.348, -0.219, 0.182, 0.35, 1.462, this.box);
    const axle = this.axle;
    axle.position.set(0, 0.346, -0.28);
    hull.add(axle);
    this.part(axle, navy, 0, 0, 0, 1.31, 0.048, 0.048, this.box);
    for (let i = 0; i < 2; i++) {
      const x = i ? 0.37 : -0.37,
        shirt = i ? 0xffb845 : 0xdb5142,
        skin = i ? 0x8a523b : 0xe1a074;
      const jacket = i ? 0xf4c152 : 0x24adb1;
      this.part(hull, shirt, x, 0.845, 0.437, 0.206, 0.309, 0.146).rotation.x = -0.11;
      this.part(hull, jacket, x, 0.838, 0.419, 0.214, 0.205, 0.162);
      this.part(hull, navy, x, 0.768, 0.419, 0.222, 0.033, 0.168);
      this.part(hull, skin, x, 1.189, 0.36, 0.132, 0.161, 0.138);
      this.part(hull, 0x413231, x, 1.266, 0.382, 0.139, 0.098, 0.142);
      if (!i) {
        this.part(hull, cream, x, 1.31, 0.37, 0.149, 0.064, 0.159);
        this.part(hull, cream, x, 1.274, 0.229, 0.121, 0.018, 0.103);
      }
      for (const sign of [-1, 1]) {
        const lx = x + sign * 0.101;
        this.part(hull, skin, x + 0.211 * sign, 0.907, 0.338, 0.061, 0.163, 0.066).rotation.x =
          0.49;
        this.part(hull, skin, x + 0.211 * sign, 0.775, 0.158, 0.052, 0.057, 0.16);
        this.part(hull, shirt, x + 0.195 * sign, 0.983, 0.394, 0.078, 0.092, 0.095);
        this.part(axle, navy, lx, 0.061 * sign, 0, 0.034, 0.137, 0.033, this.box);
        this.seated.push({
          sign,
          thigh: this.part(hull, 0x263b56, lx, 0, 0, 0.098, 1, 0.092),
          calf: this.part(hull, skin, lx, 0, 0, 0.062, 1, 0.068),
          shoe: this.part(hull, cream, lx, 0, 0, 0.073, 0.063, 0.139),
        });
      }
    }
  }

  private pedal(lap: number, time: number) {
    const hull = this.pedalo;
    hull.visible = Math.min(Math.abs(lap - 91), LAP - Math.abs(lap - 91)) < 202;
    if (!hull.visible) return;
    const t = time * 0.176 + 1.65;
    const p = this.course.place(91 + 3.92 * Math.sin(t), 17.38 + 2.8 * Math.cos(t), this.p);
    hull.position.set(p.x, WATER, p.z);
    hull.rotation.y = p.heading - Math.atan2(-2.8 * Math.sin(t), 3.92 * Math.cos(t));
    const phase = time * ((Math.PI * 2 * 51) / 60);
    this.axle.rotation.x = phase;
    this.data.pedalPhase = this.axle.rotation.x;
    for (const { sign, thigh, calf, shoe } of this.seated) {
      const y = 0.413 + sign * 0.127 * Math.cos(phase);
      const z = -0.23 + sign * 0.127 * Math.sin(phase);
      const dy = y - 0.575,
        dz = z - 0.398;
      // Equal-length thigh and shin. Choose the knee above the pedal.
      const bend = Math.sqrt(Math.max(0, 0.434 ** 2 / (dy * dy + dz * dz) - 0.25));
      const ky = 0.575 + 0.5 * dy - dz * bend,
        kz = 0.398 + 0.5 * dz + dy * bend;
      this.segment(thigh, 0.575, 0.398, ky, kz);
      this.segment(calf, ky, kz, y, z);
      shoe.position.set(shoe.position.x, y, z - 0.057);
    }
  }

  private makeBird(i: number) {
    const g = new Group(),
      neck = new Group();
    this.actors.add(g);
    const black = i === 3;
    const swan = i % 5 < 3 || black;
    const goose = i % 5 === 3 && !swan;
    const feathers = black ? 0x242935 : swan ? 0xfff8eb : goose ? 0x8c765b : 0x765840;
    const throat = swan ? feathers : goose ? 0x3d3834 : 0x225440;
    this.part(g, feathers, 0, 0.071, 0, 0.192, 0.154, 0.38);
    this.part(g, feathers, 0, 0.139, 0.246, 0.108, 0.051, 0.193).rotation.x = -0.31;
    for (const side of [-1, 1]) {
      const wing = black ? 0x363943 : swan ? 0xe8e5dd : 0x47382e;
      this.part(g, wing, side * 0.101, 0.175, 0.065, 0.096, 0.108, 0.258).rotation.x = -0.196;
      for (let j = 0; j < 3; j++) {
        const tip = this.part(
          g,
          feathers,
          side * (0.065 + j * 0.038),
          0.216 - j * 0.009,
          0.192,
          0.045,
          0.037,
          0.183 - j * 0.019,
        );
        tip.rotation.x = black ? -0.48 : -0.26;
      }
      const wake = this.part(g, 0xc2d4cf, side * 0.322, -0.024, 0.55, 0.015, 0.011, 0.641);
      wake.rotation.y = side * 0.314;
    }
    neck.position.set(0, 0.101, -0.153);
    g.add(neck);
    const height = swan ? 1 : goose ? 0.682 : 0.42;
    neck.scale.set(1, height, height);
    this.part(neck, throat, 0, 0.01, 0.18, 1, 1, 1, this.neck);
    this.part(neck, throat, 0, 0.553, -0.307, 0.073, 0.068, 0.097);
    const bill = this.part(
      neck,
      black ? 0xe13533 : swan ? 0xee8634 : 0xdba240,
      0,
      0.525,
      -0.412,
      0.047,
      0.026,
      0.079,
    );
    if (swan) {
      this.part(neck, black ? 0xffeddb : 0x23252a, 0, 0.51, -0.468, 0.04, 0.018, 0.022);
      if (!black) this.part(neck, 0x282a2b, 0, 0.559, -0.379, 0.047, 0.047, 0.032);
    }
    for (const side of [-1, 1])
      this.part(
        neck,
        black ? 0xbb6954 : 0x232527,
        side * 0.062,
        0.568,
        -0.343,
        0.012,
        0.013,
        0.013,
      );
    g.scale.setScalar(swan ? 1.66 : goose ? 1.19 : 0.864);
    this.part(g, 0x445f63, 0, -0.025, 0.052, 0.247, 0.013, 0.422);
    this.birds.push(g);
    this.necks.push({ neck, bill });
  }

  private makeSwimmer(i: number) {
    const group = new Group(),
      roll = new Group(),
      arms: Group[] = [];
    const black = 0x233a45,
      skin = i ? 0x925a3e : 0xe0a26d,
      cap = i ? 0xfe4c19 : 0xffd531;
    group.add(roll);
    this.actors.add(group);
    this.part(roll, black, 0, -0.072, 0, 0.207, 0.147, 0.462);
    this.part(roll, skin, 0, 0.035, -0.497, 0.119, 0.112, 0.146);
    this.part(roll, cap, 0, 0.101, -0.503, 0.122, 0.094, 0.149);
    this.part(roll, 0x142b3a, 0, 0.061, -0.564, 0.127, 0.035, 0.116);
    for (const side of [-1, 1]) {
      const arm = new Group();
      arm.position.set(side * 0.19, 0, -0.28);
      arms.push(arm);
      roll.add(arm);
      this.part(arm, black, 0, 0, 0, 0.057, 1, 0.063);
      this.part(arm, black, 0, 0, 0, 0.046, 1, 0.052);
      this.part(arm, skin, 0, 0, 0, 0.045, 0.037, 0.089);
      this.part(group, black, side * 0.08, -0.089, 0.67, 0.079, 0.099, 0.459);
      this.part(group, 0xc0dbe4, side * 0.279, 0.008, 0.576, 0.029, 0.013, 0.927).rotation.y =
        side * 0.206;
      this.part(group, 0xd9efe7, side * 0.106, 0.013, 1.25, 0.074, 0.024, 0.344);
    }
    // The bright tow float follows the feet on a short line.
    this.part(group, 0xff6b12, 0, 0.074, 1.92, 0.178, 0.147, 0.251);
    this.part(group, 0xbcbd9a, 0, 0.014, 1.36, 0.011, 0.011, 0.433);
    this.swimmers.push({ group, roll, arms });
  }

  private swim(lap: number, time: number) {
    this.data.swimmerArm = null;
    this.swimmers.forEach(({ group, roll, arms }, i) => {
      group.visible = Math.abs(lap - 2130) < 180;
      if (!group.visible) return;
      const phase = 0.066 * time - 0.49 + i * 0.465;
      const p = this.course.place(
        2127 + 12.9 * Math.sin(phase),
        13.23 + i * 3.21 + 1.017 * Math.cos(phase),
        this.p,
      );
      group.position.set(p.x, WATER + 0.02, p.z);
      group.rotation.y = p.heading - Math.atan2(-1.017 * Math.sin(phase), 12.9 * Math.cos(phase));
      const cycle = time * (3.019 + i * 0.261) + i;
      roll.rotation.z = 0.318 * Math.sin(cycle);
      arms.forEach((arm, j) => {
        // The elbow leads the low trailing fingers in recovery. The hand
        // reaches forward and sweeps back underwater beside the swimmer.
        const angle = cycle + j * Math.PI;
        const [upper, lower, hand] = arm.children as [Group, Group, Group];
        const h = Math.sin(angle),
          reach = 0.631 * Math.cos(angle);
        const y = 0.057 * Math.max(0, h) + 0.626 * Math.min(0, h);
        const elbow = 0.311 * h;
        const push = reach * 0.49;
        this.segment(upper, 0, 0, elbow, push);
        this.segment(lower, elbow, push, y, reach);
        hand.position.set(0, y, reach);
        hand.rotation.x = lower.rotation.x - Math.PI / 2;
      });
      if (!i) this.data.swimmerArm = arms[0]!.children[0]!.rotation.x;
    });
  }

  private makeCormorant() {
    const g = this.cormorant;
    this.actors.add(g);
    g.position.set(1295, WATER + 2.17, 32);
    g.rotation.y = 0.428;
    const black = 0x141924,
      green = 0x243737;
    this.part(g, black, 0, 0.16, 0.39, 0.13, 0.06, 0.38).rotation.x = 0.24;
    this.part(g, green, 0, 0.32, 0, 0.19, 0.247, 0.402).rotation.x = 0.47;
    this.part(g, green, 0, 0.588, -0.218, 0.098, 0.28, 0.1).rotation.x = -0.19;
    this.part(g, black, 0, 0.854, -0.297, 0.092, 0.107, 0.155);
    this.part(g, 0xffc457, 0, 0.82, -0.48, 0.04, 0.034, 0.145);
    this.part(g, 0xd98e39, 0, 0.792, -0.607, 0.024, 0.044, 0.021);
    for (const sign of [-1, 1]) {
      this.part(g, black, 0.088 * sign, 0.05, 0.03, 0.054, 0.05, 0.125);
      this.part(g, 0xeee1c7, 0.061 * sign, 0.797, -0.356, 0.036, 0.061, 0.074);
      this.part(g, 0x3bb3a1, 0.084 * sign, 0.876, -0.349, 0.018, 0.021, 0.021);
      const wing = new Group();
      this.wings.push(wing);
      wing.position.set(sign * 0.12, 0.403, -0.064);
      g.add(wing);
      this.part(wing, green, 0.317 * sign, 0, 0.091, 0.415, 0.084, 0.223);
      for (let i = 0; i < 7; i++) {
        this.part(
          wing,
          i % 2 ? black : 0x202731,
          sign * (0.82 - i * 0.092),
          -0.028,
          -0.047 + i * 0.058,
          0.331,
          0.043,
          0.067,
        ).rotation.y = -sign * (0.22 + i * 0.13);
      }
    }
  }

  private makeBoat(i: number) {
    const group = new Group(),
      rower = new Group(),
      oars: Group[] = [],
      blades: Group[] = [],
      arms: [Group, Group, Group][] = [];
    this.actors.add(group);
    group.add(rower);
    const wood = 0xbd8352,
      skin = i % 2 ? 0x985d43 : 0xe8a573,
      cloth = i % 2 ? 0x238590 : 0xdc4831;
    this.part(group, 0x265f83, 0, 0.123, 0, 0.726, 0.294, 2.222);
    this.part(group, 0xe8d5ac, 0, 0.3, 0, 0.725, 0.122, 2.21);
    this.part(group, 0x6a4936, 0, 0.375, 0, 0.647, 0.05, 1.921);
    for (const z of [-0.94, -0.17, 0.924])
      this.part(group, wood, 0, 0.433, z, 1.14, 0.067, 0.247, this.box);
    rower.position.set(0, 0.489, -0.17);
    this.part(rower, cloth, 0, 0.26, 0, 0.225, 0.326, 0.15);
    this.part(rower, skin, 0, 0.67, 0, 0.134, 0.17, 0.144);
    this.part(rower, 0x452929, 0, 0.751, -0.023, 0.143, 0.129, 0.154);
    this.part(rower, 0xe8b646, 0, 0.819, -0.01, 0.163, 0.106, 0.173);
    this.part(rower, 0xf5c551, 0, 0.787, 0.14, 0.153, 0.03, 0.129);
    for (const sign of [-1, 1]) {
      this.part(group, 0x28303e, sign * 0.105, 0.516, 0.064, 0.087, 0.085, 0.281);
      this.part(group, 0x38484e, sign * 0.667, 0.455, 0.27, 0.063, 0.114, 0.074);
      const pivot = new Group(),
        blade = new Group();
      oars.push(pivot);
      blades.push(blade);
      group.add(pivot);
      pivot.add(blade);
      pivot.position.set(sign * 0.667, 0.472, 0.27);
      this.part(pivot, wood, sign * 0.493, 0, 0, 2.017, 0.053, 0.053, this.box);
      this.part(blade, 0xf7de96, sign * 1.721, 0, 0, 0.558, 0.213, 0.044, this.box);
      this.part(blade, cloth, sign * 1.902, 0, 0, 0.083, 0.22, 0.055, this.box);
      arms.push([
        this.part(group, cloth, sign * 0.225, 0, 0, 0.073, 1, 0.068),
        this.part(group, skin, sign * 0.225, 0, 0, 0.054, 1, 0.053),
        this.part(group, skin, 0, 0, 0, 0.068, 0.065, 0.071),
      ]);
    }
    this.rowboats.push({ group, rower, oars, blades, arms });
  }
  private makeRunner(i: number): Runner {
    const body = new Group(),
      ground = new Group();
    this.actors.add(ground);
    ground.add(body);
    const skin = [0x925841, 0xe3af87, 0xae714d, 0x744835][i]!;
    const vest = [0xda3236, 0xf2962c, 0xffc15c, 0xc05766][i]!;
    const bib = [0xffcd31, 0x8ed6d6, 0x3d5254, 0x572835][i]!;
    const shorts = 0x1c3348;
    const shoe = i % 2 ? 0xf37c49 : 0xd5f362;
    this.part(ground, 0x88765b, 0.15, 0.004, 0.093, 0.361, 0.008, 0.527);
    this.part(body, vest, 0, 1.171, -0.027, 0.201, 0.31, 0.133).rotation.x = -0.121;
    this.part(body, bib, 0, 1.232, -0.041, 0.209, 0.066, 0.15);
    this.part(body, shorts, 0, 0.955, 0.002, 0.193, 0.124, 0.124);
    this.part(body, skin, 0, 1.472, -0.08, 0.07, 0.081, 0.071);
    this.part(body, skin, 0, 1.595, -0.09, 0.115, 0.149, 0.124);
    this.part(body, 0x413130, 0, 1.672, -0.069, 0.119, 0.091, 0.124);
    this.part(body, 0x413130, 0, 1.591, 0.002, 0.113, 0.111, 0.049);
    this.part(body, skin, 0, 1.579, -0.212, 0.024, 0.032, 0.031);
    if (i % 2) {
      this.part(body, bib, 0, 1.668, -0.085, 0.125, 0.026, 0.136);
      this.part(body, 0x4e3021, 0, 1.601, 0.084, 0.07, 0.134, 0.075).rotation.x = -0.546;
    } else {
      this.part(body, bib, 0, 1.693, -0.09, 0.124, 0.075, 0.141);
      this.part(body, bib, 0, 1.66, -0.194, 0.115, 0.012, 0.112);
    }
    const limbs: Runner['limbs'] = [];
    for (const sign of [-1, 1]) {
      const x = 0.102 * sign;
      const arm = new Group();
      arm.position.set(0.211 * sign, 1.345, -0.039);
      body.add(arm);
      this.part(arm, skin, 0, -0.148, 0, 0.058, 0.174, 0.064);
      this.part(arm, skin, 0, -0.292, -0.155, 0.053, 0.055, 0.184);
      this.part(arm, skin, 0, -0.277, -0.341, 0.05, 0.058, 0.068);
      const thigh = this.part(body, skin, x, 0, 0, 0.087, 1, 0.084);
      const hem = this.part(body, shorts, x, 0, 0, 0.102, 1, 0.098);
      const calf = this.part(body, skin, x, 0, 0, 0.059, 1, 0.067);
      const foot = new Group();
      body.add(foot);
      this.part(foot, 0xf7f1d2, 0, 0.013, -0.047, 0.072, 0.061, 0.139);
      this.part(foot, shoe, 0, -0.036, -0.06, 0.073, 0.022, 0.154);
      this.part(foot, shorts, 0, 0.021, -0.071, 0.073, 0.029, 0.073);
      limbs.push({ sign, thigh, hem, calf, foot, arm });
    }
    return { ground, body, limbs };
  }

  private jog(lap: number, seconds: number) {
    for (let i = 0; i < this.runners.length; i++) {
      const { ground, body, limbs } = this.runners[i]!;
      const home = i < 2 ? 630 : 2144;
      ground.visible = Math.abs(lap - home) < 180;
      if (!ground.visible) continue;
      // Small out-and-back loops with a rounded turn at each end. Each pair
      // jogs continuously, without resetting to the start in front of the bike.
      const half = 17.5,
        radius = 0.961,
        arc = Math.PI * radius;
      const turn = 2 * half + arc,
        loop = 2 * turn;
      const speed = loop / 30;
      const distance = (seconds * speed + turn + half + 6.7 - (i % 2) * 3.06) % loop;
      const dir = distance >= turn ? -1 : 1;
      const along = distance % turn;
      const bend = Math.max(0, along - 2 * half) / radius;
      const station = home + dir * (Math.min(half, along - half) + radius * Math.sin(bend));
      const p = this.course.place(station, -6.605 + dir * radius * Math.cos(bend), this.p);
      ground.position.set(p.x, p.y - 0.015, p.z);
      ground.rotation.y = p.heading + bend + (dir === 1 ? 0 : Math.PI);
      const stride = seconds * (1.412 + i * 0.023) + i * 0.281;
      body.position.y = 0.027 * (1 - Math.cos(4 * Math.PI * (stride - 0.191)));
      for (const { sign, thigh, hem, calf, foot, arm } of limbs) {
        // During stance the planted foot goes back at the body's forward speed.
        // During flight it lifts behind the hip, then sweeps beneath the knee.
        const u = (stride + (sign > 0 ? 0.5 : 0)) % 1;
        const contact = 0.38;
        const span = (contact * speed) / (1.412 + i * 0.023);
        const lift = Math.max(0, (u - contact) / (1 - contact));
        const z =
          u < contact
            ? span * (u / contact - 0.5)
            : 0.5 * span * Math.cos(Math.PI * lift) + 0.18 * Math.sin(2 * Math.PI * lift);
        const y =
          0.062 -
          body.position.y +
          Math.sin(Math.PI * lift) * (0.243 + 0.126 * Math.sin(2 * Math.PI * lift));
        const dy = y - 0.922;
        const bendKnee = Math.sqrt(Math.max(0, 0.478 ** 2 / (dy * dy + z * z) - 0.25));
        const ky = 0.922 + 0.5 * dy - z * bendKnee,
          kz = 0.5 * z + dy * bendKnee;
        this.segment(thigh, 0.922, 0, ky, kz);
        this.segment(hem, 0.922, 0, 0.922 + (ky - 0.922) * 0.61, kz * 0.61);
        this.segment(calf, ky, kz, y, z);
        foot.position.set(sign * 0.102, y, z);
        foot.rotation.x = -0.78 * Math.sin(Math.PI * lift);
        arm.rotation.x = -0.632 * Math.cos(2 * Math.PI * (u + 0.038));
      }
      if (i % 2 === 0) {
        this.data.joggerKnee = limbs[0]!.thigh.rotation.x;
        this.data.heelLift = limbs[0]!.foot.position.y;
      }
    }
  }

  update(metres: number, seconds: number) {
    this.time.value = seconds;
    const lap = metres % LAP;
    this.data.swanHeading = this.data.oarSweep = this.data.joggerKnee = null;
    this.data.billHeight = null;
    this.swim(lap, seconds);
    this.birds.forEach((g, i) => {
      const home = [3049, 158, 1253][i % 3]!;
      g.visible = Math.abs(lap - home) < 235;
      if (!g.visible) return;
      const pair = i === 0 || i === 3;
      const phase = seconds * (0.095 + i * 0.00094) + i * 0.2 - 3.13;
      const station = home + 3.7 * Math.sin(phase) + Math.floor(i / 3) * 3.37;
      const off = pair ? (i === 0 ? 10.68 : 13.65) : shore(station) + 4.25 + (i % 5) * 1.42;
      const p = this.course.place(station, off + 1.34 * Math.cos(phase), this.p);
      g.position.set(p.x, WATER + 0.061 + 0.009 * Math.sin(phase * 3), p.z);
      g.rotation.y = p.heading - Math.atan2(-1.34 * Math.sin(phase), 3.7 * Math.cos(phase));
      const dip = 0.5 + 0.5 * Math.cos(seconds * 0.914 + i * 2.1);
      this.necks[i]!.neck.rotation.x = -0.052 - (pair ? 1.073 : 0.26) * dip * dip;
      if (i === 0) this.data.swanHeading = g.rotation.y;
    });
    this.cormorant.visible = Math.abs(lap - 1295) < 175;
    this.wings.forEach(
      (wing, i) => (wing.rotation.z = (i ? 1 : -1) * (0.43 + 0.32 * Math.sin(seconds * 2.84))),
    );
    this.data.wingSpread = this.cormorant.visible ? this.wings[0]!.rotation.z : null;
    this.data.featherAngle = null;
    this.rowboats.forEach(({ group, rower, oars, blades, arms }, i) => {
      const home = [1208, 1234, 176, 227, 2200][i]!;
      group.visible = Math.abs(lap - home) < 295;
      if (!group.visible) return;
      const phase = seconds * 0.066 + i * 2.4 - 1.83;
      const station = home + 10 * Math.sin(phase);
      const p = this.course.place(
        station,
        shore(home) + 10 + (i % 3) * 5 + 4 * Math.cos(phase),
        this.p,
      );
      group.position.set(p.x, WATER + 0.04, p.z);
      group.rotation.y = p.heading - Math.atan2(-4 * Math.sin(phase), 10 * Math.cos(phase));
      // Pull in as the blades drive. Lift clear, then roll each blade onto its side.
      const stroke = seconds * 2.2 + i * 0.91;
      const sweep = 0.59 * Math.sin(stroke),
        recovery = 0.5 + 0.5 * Math.cos(stroke);
      const lift = -0.365 + 0.313 * recovery;
      const lean = 0.24 * Math.sin(stroke);
      rower.rotation.x = lean;
      oars.forEach((o, j) => {
        const sign = j ? 1 : -1;
        o.rotation.set(0, sign * sweep, sign * lift, 'YXZ');
        blades[j]!.rotation.x = sign * 1.52 * recovery ** 3;
        const [upper, fore, hand] = arms[j]!;
        const y = 0.472 - 0.46 * Math.sin(lift),
          z = 0.27 + 0.46 * Math.cos(lift) * Math.sin(sweep);
        // Two equal arm links bend the elbow down and aft.
        const sy = 0.489 + 0.45 * Math.cos(lean),
          sz = -0.17 + 0.45 * Math.sin(lean);
        const dy = y - sy,
          dz = z - sz;
        const reach = Math.hypot(dy, dz);
        const bend = Math.sqrt(Math.max(0, 0.326 ** 2 - (0.5 * reach) ** 2)) / reach;
        const ey = 0.5 * (sy + y) - dz * bend,
          ez = 0.5 * (sz + z) + dy * bend;
        hand.position.set(sign * (0.667 - 0.46 * Math.cos(lift) * Math.cos(sweep)), y, z);
        this.segment(upper, sy, sz, ey, ez);
        this.segment(fore, ey, ez, y, z);
        const dx = hand.position.x - upper.position.x;
        fore.position.x = (upper.position.x + hand.position.x) * 0.5;
        fore.rotation.z = -Math.atan2(dx, Math.hypot(y - ey, z - ez));
        fore.scale.y = 0.5 * Math.hypot(dx, y - ey, z - ez) + 0.015;
      });
      if (this.data.oarSweep === null) {
        this.data.oarSweep = oars[0]!.rotation.y;
        this.data.featherAngle = blades[0]!.rotation.x;
      }
    });
    this.data.pedalPhase = this.data.heelLift = null;
    this.pedal(lap, seconds);
    this.jog(lap, seconds);
    this.drawVisitors();
    if (this.birds[0]!.visible)
      this.data.billHeight = this.necks[0]!.bill.matrixWorld.elements[13]!;
  }
  frameView(metres: number, camera: Vector3, ahead: CoursePlace) {
    const v = VIEWS.find((row) => Math.abs(metres - row[0]) < 63);
    if (!v) return;
    const r = this.course.place(metres, 0, this.p);
    const t = this.course.place(v[1], v[2], this.focus);
    if (v[0] === 3040) {
      // At the reed bed, follow the foremost swimming bird rather than the static bank.
      const bird = this.birds[0]!.position;
      t.x = bird.x;
      t.z = bird.z;
      t.y = bird.y + 1.3;
    } else if (v[0] === 4510) {
      const boat = this.rowboats[0]!.group.position;
      t.x = boat.x;
      t.z = boat.z;
      t.y = boat.y - 2.4;
    }
    // Once abreast, carry the sightline along the straight bank. Holding
    // a fixed point as it passes the rider makes the camera whip around.
    // Let the second lap follow the rowboat a little longer.
    const past = Math.max(0, metres - v[0] - (v[0] === 4510 ? 12 : 0));
    const carry = (past * past) / (past + 3);
    t.x -= Math.sin(r.heading) * carry;
    t.z -= Math.cos(r.heading) * carry;
    const u = Math.min(1, (63 - Math.abs(metres - v[0])) / 28, Math.max(0, 1 - past / 48)),
      w = u * u * (3 - 2 * u);
    aimAtLandmark(
      camera,
      ahead,
      r,
      t,
      w,
      v[3],
      v[0] === 3040 || v[0] === 2130 ? 3.82 : v[0] === 80 ? 3.25 : 2.25,
      4.8,
      18.8,
      v[0] === 4510 || v[0] === 3040 ? 'right' : 'forward',
    );
  }
  get sideLandmark() {
    return this.rowboats[0]!.group.position;
  }
  report() {
    return this.data;
  }
  dispose() {
    this.root.clear();
    this.actors.clear();
    for (const m of [
      this.box,
      this.oval,
      this.neck,
      this.paint,
      ...this.batches.map((b) => b.mesh),
      ...Object.values(this.materials),
      ...this.maps,
    ])
      m.dispose();
  }
}
