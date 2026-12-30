import { aimAtLandmark, landmarkView } from './road-view';
import {
  BoxGeometry,
  type Camera,
  BufferGeometry,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  RepeatWrapping,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  Vector3,
  Color,
  DynamicDrawUsage,
  InstancedMesh,
  MeshLambertMaterial,
  TorusGeometry,
  type Object3D,
} from 'three/webgpu';
import { positionWorld, sin, vertexColor } from 'three/tsl';
import type { Course, CoursePlace } from './course';

const views = [
  [80, 96, -4.411, 1.67],
  [3420, 3466, -72, 8.4],
  [6210, 6231, -32, -2.32],
  [10660, 10693, -43, 16.8],
  [15470, 15710, 0, -37],
  [20910, 20941, -15.82, 10.88],
] as const;
const point = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
const surface = () => new MeshBasicMaterial({ side: DoubleSide });
export class AndalusianRoad {
  readonly root = new Group();
  readonly materials = {
    IberianTrees: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.46 }),
    PuebloFacades: surface(),
    RondaMasonry: surface(),
    PuenteElevation: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.45 }),
    TajoCliff: surface(),
    SierraCrag: surface(),
    ZaharaRock: surface(),
    OliveEarth: surface(),
    VillageSetts: surface(),
    SierraRoad: new MeshBasicNodeMaterial({ side: DoubleSide }),
    ZaharaWater: new MeshBasicNodeMaterial({ side: DoubleSide }),
  };
  private readonly boat = new Group();
  private readonly griffon = new Group();
  private readonly bell = new Group();
  private readonly holder = new Group();
  private readonly box = new BoxGeometry();
  private readonly oval = new SphereGeometry(1, 10, 6);
  private readonly canopy = new CylinderGeometry(1, 1, 1, 12);
  private readonly bellRim = new CylinderGeometry(0.63, 1.05, 0.59, 18);
  private readonly bellCrown = new CylinderGeometry(0.24, 0.65, 0.85, 16);
  private readonly wingShape = new BufferGeometry();
  private readonly colors = new Map<number, MeshBasicMaterial>();
  private readonly wings: Mesh[] = [];
  private readonly p = point();
  private readonly q = point();
  private readonly readings = {
    pueblosStation: 0,
    choughWing: null as number | null,
    clapperAngle: null as number | null,
    bladeLevel: null as number | null,
    bellSwing: null as number | null,
    muzzleHeight: null as number | null,
    clothEdge: null as number | null,
    boatTravel: null as number | null,
    griffonFlight: null as number | null,
    bellAngle: null as number | null,
  };
  static async load(course: Course) {
    const loader = new TextureLoader(),
      results = await Promise.allSettled(
        ['trees', 'walls', 'masonry', 'gorge', 'sierra', 'soil', 'cobbles', 'puente'].map((key) =>
          loader.loadAsync('courses/pueblos-' + key + '.webp'),
        ),
      );
    const textures = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const failure = results.find((r) => r.status === 'rejected');
    if (failure) {
      for (const t of textures) t.dispose();
      throw failure.reason;
    }
    return new AndalusianRoad(course, textures);
  }
  private readonly cloth = new MeshLambertMaterial();
  private readonly actors = new Group();
  private readonly parts: { shape: BufferGeometry; node: Group; tint: Color }[] = [];
  private readonly batches: {
    mesh: InstancedMesh;
    parts: { actor: Object3D; node: Group; tint: Color }[];
  }[] = [];

  private readonly axis = new Vector3();
  private readonly rim = new TorusGeometry(0.973, 0.027, 7, 40);
  private pose(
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

  private readonly donkey = new Group();
  private readonly neck = new Group();
  private readonly tail = new Group();
  private readonly ears: Group[] = [];
  private readonly eyes: Group[] = [];
  private readonly rug: Group[] = [];
  private readonly rail = new Group();
  private readonly muzzle: Group;
  private readonly ripple: Group;

  private readonly paddlers: {
    torso: Group;
    paddle: Group;
    arms: { upper: Group; lower: Group; hand: Group }[];
    blade: Group;
  }[] = [];
  private readonly flock: { body: Group; neck: Group; bell: Group }[] = [];
  private readonly shoulder = new Vector3();
  private readonly elbow = new Vector3();
  private readonly grip = new Vector3();
  private readonly up = new Vector3(0, 1, 0);

  private link(piece: Group, a: Vector3, b: Vector3) {
    piece.position.addVectors(a, b).multiplyScalar(0.5);
    piece.scale.y = this.axis.subVectors(a, b).length() * 0.57;
    piece.quaternion.setFromUnitVectors(this.up, this.axis.normalize());
  }

  private readonly birds: { body: Group; wings: Group[] }[] = [];
  private readonly clapper = new Group();

  private circlingFlock() {
    // A red-billed chough is roughly a quarter of the griffon's span.
    // The primaries fan out from a broad elbow on a short black wing.
    const black = 0x1e1b27;
    for (let i = 0; i < 9; i++) {
      const body = new Group(),
        wings = [];
      this.actors.add(body);
      this.pose(body, black, 0, 0, 0, 0.057, 0.051, 0.147);
      this.pose(body, black, 0, 0.021, 0.125, 0.045, 0.046, 0.051);
      this.pose(body, 0xcf3827, 0, 0.016, 0.185, 0.011, 0.013, 0.039).rotation.x = 0.19;
      this.pose(body, 0xb32624, 0, 0.002, 0.216, 0.006, 0.008, 0.016).rotation.x = 0.55;
      this.pose(body, black, 0, 0.021, -0.152, 0.065, 0.009, 0.09, this.box).rotation.x = 0.088;
      for (const sign of [-1, 1]) {
        const wing = new Group();
        body.add(wing);
        wings.push(wing);
        this.pose(wing, 0x262433, sign * 0.139, 0.012, 0.014, 0.178, 0.016, 0.074);
        for (let j = 0; j < 5; j++) {
          this.pose(
            wing,
            black,
            sign * (0.289 - 0.009 * j),
            0.011,
            0.067 - 0.028 * j,
            0.099,
            0.008,
            0.016,
          ).rotation.y = sign * (j * 0.102 - 0.118);
        }
      }
      this.birds.push({ body, wings });
    }
    this.bell.add(this.clapper);
    this.clapper.position.y = -0.237;
    this.part(this.clapper, this.canopy, 0x39332b, 0, -0.618, 0, 0.038, 1.232, 0.038);
    this.part(this.clapper, this.oval, 0x403728, 0, -1.202, 0, 0.144, 0.207, 0.144);
  }

  private thermal(metres: number, time: number) {
    for (const [i, { body, wings }] of this.birds.entries()) {
      body.visible = Math.abs(metres - 15478) < 98;
      if (!body.visible) continue;
      const angle = 0.571 * time + i * 0.237;
      const p = this.course.place(
        15483 + 4.12 * Math.sin(angle) + i * 0.61,
        10.8 + 3.32 * Math.cos(angle) + i * 0.872,
        this.p,
      );
      body.position.set(p.x, p.y + 1.117 + 1.132 * Math.sin(angle * 1.83) + 0.153 * i, p.z);
      body.rotation.y = p.heading + Math.atan2(-3.32 * Math.sin(angle), -4.12 * Math.cos(angle));
      body.rotation.z = 0.38 * Math.sin(angle * 0.88);
      const lift = 0.072 + 0.41 * Math.sin(time * 17.59 + i) * Math.max(0, Math.sin(angle * 3));
      wings[0]!.rotation.z = -lift;
      wings[1]!.rotation.z = lift;
      if (i === 0) this.readings.choughWing = wings[0]!.rotation.z + body.rotation.z;
    }
  }

  private tandem() {
    const hull = this.boat;
    const red = 0xec4822,
      lemon = 0xfdd653,
      charcoal = 0x253034;
    this.pose(hull, red, 0, 0.03, 0, 0.516, 0.201, 2.084);
    this.pose(hull, lemon, 0, 0.135, 0, 0.513, 0.156, 2.127);
    for (const s of [-1, 1]) {
      this.pose(hull, 0xffac24, 0, 0.184, s * 1.731, 0.246, 0.168, 0.583).rotation.x = -s * 0.168;
      for (let i = 0; i < 3; i++)
        this.pose(
          hull,
          i ? 0x89d3ce : 0xf2fbea,
          s * (0.622 + i * 0.18),
          0,
          -1.772 - i * 0.69,
          0.025,
          0.019,
          1.727 - i * 0.21,
        ).rotation.y = -s * 0.217;
    }
    for (const i of [0, 1]) {
      const z = 0.812 - 1.721 * i,
        skin = i ? 0x9d603e : 0xcd9262,
        shirt = i ? 0x153759 : 0x137886;
      this.pose(hull, charcoal, 0, 0.283, z + 0.131, 0.342, 0.081, 0.643);
      this.pose(hull, charcoal, 0, 0.426, z - 0.225, 0.232, 0.237, 0.092).rotation.x = -0.25;
      for (const s of [-1, 1]) {
        this.pose(hull, charcoal, 0.114 * s, 0.361, z + 0.345, 0.089, 0.112, 0.339);
        this.pose(hull, shirt, 0.121 * s, 0.331, z + 0.656, 0.084, 0.094, 0.142);
      }
      const torso = new Group(),
        paddle = new Group();
      torso.position.set(0, 0.33, z);
      hull.add(torso, paddle);
      this.pose(torso, shirt, 0, 0.29, 0, 0.201, 0.32, 0.147);
      this.pose(torso, i ? 0xff6331 : lemon, 0, 0.337, 0, 0.233, 0.264, 0.181);
      for (const y of [0.201, 0.362])
        this.pose(torso, charcoal, 0, y, 0, 0.222, 0.048, 0.187, this.canopy);
      this.pose(torso, skin, 0, 0.732, 0.024, 0.118, 0.169, 0.128);
      this.pose(torso, i ? lemon : 0xff5724, 0, 0.849, 0.027, 0.135, 0.108, 0.139);
      this.pose(torso, i ? lemon : 0xff5724, 0, 0.83, 0.145, 0.114, 0.021, 0.123);
      this.pose(torso, 0x1b262a, 0, 0.767, 0.119, 0.128, 0.034, 0.041);
      const arms = [];
      this.pose(paddle, 0x33383b, 0, 0, 0, 0.021, 2.39, 0.021, this.canopy).rotation.z =
        Math.PI / 2;
      for (const side of [-1, 1]) {
        this.pose(torso, shirt, side * 0.21, 0.448, 0, 0.091, 0.128, 0.118);
        const upper = this.pose(hull, shirt, 0, 0, 0, 0.078, 1, 0.078);
        const lower = this.pose(hull, skin, 0, 0, 0, 0.058, 1, 0.058);
        const hand = this.pose(hull, skin, 0, 0, 0, 0.073, 0.073, 0.073);
        arms.push({ upper, lower, hand });
      }
      const blade = this.pose(paddle, 0xff9826, 1.102, 0, 0, 0.26, 0.126, 0.052);
      this.pose(paddle, 0xff9826, -1.102, 0, 0, 0.26, 0.126, 0.052);
      this.paddlers.push({ torso, paddle, arms, blade });
    }
  }

  private paddle(time: number) {
    // The long axis follows the tangent of an oval off the jetty. Both
    // paddlers draw from feet to hips, the stern following the bow stroke.
    const angle = time * 0.132;
    const p = this.course.place(6235 + 11 * Math.sin(angle), -37 - 5 * Math.cos(angle), this.p);
    this.boat.position.set(p.x, 486.007 + 0.016 * Math.sin(time * 2.8), p.z);
    this.boat.rotation.y = p.heading + Math.atan2(5 * Math.sin(angle), -11 * Math.cos(angle));
    this.readings.boatTravel = this.boat.position.x;
    for (const [i, { torso, paddle, arms, blade }] of this.paddlers.entries()) {
      const phase = time * 3.241 - i * 0.197;
      const reach = Math.cos(phase);
      torso.rotation.set(
        0.13 + 0.063 * Math.sin(phase * 2),
        -0.286 * reach,
        -0.072 * Math.sin(phase),
      );
      paddle.position.set(0, 0.823 + 0.034 * Math.sin(phase * 2), torso.position.z + 0.306);
      paddle.rotation.set(0, -0.406 * reach, -0.772 * Math.sin(phase), 'YXZ');
      for (const [j, { upper, lower, hand }] of arms.entries()) {
        const side = j ? 1 : -1;
        this.shoulder
          .set(0.218 * side, 0.44, 0)
          .applyQuaternion(torso.quaternion)
          .add(torso.position);
        this.grip
          .set(0.415 * side, 0, 0)
          .applyQuaternion(paddle.quaternion)
          .add(paddle.position);
        this.elbow.lerpVectors(this.grip, this.shoulder, 0.5);
        this.elbow.x += side * (0.178 - 0.057 * side * reach);
        this.elbow.y -= 0.116;
        this.elbow.z -= 0.109;
        this.link(upper, this.shoulder, this.elbow);
        this.link(lower, this.elbow, this.grip);
        hand.position.copy(this.grip);
      }
      if (i === 0) this.readings.bladeLevel = blade.getWorldPosition(this.axis).y - 486;
    }
  }

  private meadow() {
    const p = this.course.place(10668, -6.26, this.p);
    for (const [i, [x, z, yaw]] of [
      [0, 0, 1.22],
      [-2.56, 2.3, 0.37],
      [-1.39, -2.2, 1.71],
      [-3.21, -3.9, 0.66],
      [-2.87, 5.73, 2.76],
    ].entries()) {
      const body = new Group(),
        neck = new Group(),
        bell = new Group();
      this.actors.add(body);
      body.add(neck);
      neck.add(bell);
      body.position.set(p.x, p.y + 0.056, p.z);
      body.rotation.y = p.heading;
      body.translateX(x!);
      body.translateZ(z!);
      body.rotateY(yaw!);
      if (i === 2) body.scale.setScalar(0.701);
      neck.position.set(0, 0.656, 0.366);
      bell.position.set(0, -0.126, 0.11);
      const fleece = i % 3 === 0 ? 0x7e4b32 : 0xe9dfbf;
      const leg = i % 3 === 0 ? 0x442f22 : 0xb8a589;
      this.pose(body, 0x53592e, 0, 0.004, 0, 0.31, 0.003, 0.55);
      this.pose(body, fleece, 0, 0.552, 0, 0.279, 0.314, 0.572);
      for (let j = -2; j <= 2; j++) {
        for (const s of [-1, 1])
          this.pose(body, fleece, 0.119 * s, 0.612, 0.162 * j, 0.16, 0.263 - 0.01 * j * j, 0.179);
      }
      for (const s of [-1, 1]) {
        for (const w of [-1, 1]) {
          this.pose(body, leg, s * 0.142, 0.214, w * 0.332, 0.05, 0.367, 0.055, this.canopy);
          this.pose(body, 0x342927, s * 0.142, 0.037, w * 0.332 + 0.019, 0.062, 0.042, 0.088);
        }
        this.pose(neck, leg, s * 0.159, 0.034, 0.144, 0.119, 0.042, 0.053).rotation.z = -s * 0.271;
        this.pose(neck, 0x191611, s * 0.108, 0.033, 0.241, 0.018, 0.017, 0.016);
      }
      this.pose(neck, leg, 0, 0.023, 0.108, 0.153, 0.151, 0.2);
      this.pose(neck, leg, 0, -0.023, 0.262, 0.114, 0.117, 0.183).rotation.x = 0.512;
      this.pose(neck, 0xfdf5d8, 0, 0.026, 0.303, 0.037, 0.092, 0.136).rotation.x = 0.606;
      this.pose(neck, 0x463532, 0, -0.093, 0.391, 0.079, 0.048, 0.045);
      this.pose(neck, 0x943c22, 0, 0, 0.044, 0.161, 0.057, 0.162, this.canopy).rotation.x =
        Math.PI / 2;
      this.pose(bell, 0xc5863a, 0, -0.082, 0, 0.07, 0.154, 0.064, this.canopy);
      this.pose(bell, 0x453028, 0, -0.167, 0, 0.026, 0.032, 0.027);
      this.flock.push({ body, neck, bell });
    }
  }

  private graze(time: number, metres: number) {
    for (const [i, { body, neck, bell }] of this.flock.entries()) {
      body.visible = Math.abs(metres - 10668) < 96;
      if (!body.visible) continue;
      neck.rotation.x = 0.637 + 0.682 * Math.sin(time * 1.422 + i * 2.154);
      neck.position.y = 0.656 - 0.202 * Math.max(0, Math.sin(neck.rotation.x));
      neck.rotation.y = 0.159 * Math.sin(time * 0.721 + i);
      bell.rotation.x = -neck.rotation.x + 0.167 * Math.sin(time * 2.844 + i * 1.431);
      if (!i) this.readings.bellSwing = bell.rotation.x;
    }
  }

  private millYard() {
    // The pack stands square on the stone apron. Animate from a fixed shoulder
    // so the load, four hooves and the water line do not slide as the head dips.
    const pack = this.donkey;
    const p = this.course.place(88, -5.8, this.p);
    pack.position.set(p.x, p.y + 0.096, p.z);
    pack.rotation.y = p.heading - 0.5;
    const grey = 0x958879,
      dark = 0x382d27,
      pale = 0xefe2cb,
      leather = 0x0d6e62;
    this.pose(pack, 0x897251, 0, 0.003, 0, 0.426, 0.003, 0.837);
    this.pose(pack, grey, 0, 1.04, 0, 0.343, 0.425, 0.84);
    this.pose(pack, 0x706054, 0, 0.795, -0.01, 0.284, 0.16, 0.61);
    this.pose(pack, 0xa59789, 0, 1.095, -0.5, 0.339, 0.384, 0.372);
    this.pose(pack, 0xa99d91, 0, 1.096, 0.48, 0.283, 0.38, 0.338);
    for (const s of [-1, 1]) {
      for (const rear of [false, true]) {
        const z = rear ? -0.53 : 0.52,
          x = s * 0.177;
        this.pose(pack, grey, x, 0.79, z, 0.116, 0.34, 0.129).rotation.x = rear ? 0.2 : -0.08;
        this.pose(pack, 0x696159, x, 0.528, z - (rear ? 0.053 : 0), 0.08, 0.099, 0.085);
        this.pose(pack, 0xbfb5a7, x, 0.308, z - (rear ? 0.02 : 0), 0.063, 0.23, 0.058).rotation.x =
          rear ? -0.146 : 0;
        this.pose(pack, dark, x, 0.052, z + 0.028, 0.085, 0.104, 0.113, this.canopy);
      }
      for (let j = 0; j < 10; j++) {
        const z = -0.43 + 0.082 * j,
          stripe = [0x763621, 0xf6dfbe, 0x502c22, 0xeeae45, 0x783d26][j % 5]!;
        this.pose(pack, stripe, s * 0.331, 1.222, z, 0.057, 0.68, 0.083, this.box).rotation.z =
          s * 0.105;
        this.pose(pack, stripe, s * 0.156, 1.514, z, 0.325, 0.114, 0.083, this.box);
        this.pose(pack, pale, s * 0.367, 0.857, z, 0.011, 0.076, 0.012, this.canopy);
      }
      // Woven esparto panniers, round mouths, leather straps and a rope handle.
      for (let i = 0; i < 5; i++)
        this.pose(
          pack,
          i % 2 ? 0xac7036 : 0xe4b960,
          s * 0.427,
          1.019 + i * 0.06,
          -0.036,
          0.114 + 0.011 * i,
          0.062,
          0.248 + 0.017 * i,
          this.canopy,
        );
      this.pose(pack, 0x5e482d, s * 0.427, 1.293, -0.036, 0.136, 0.01, 0.281, this.canopy);
      for (const z of [-0.25, 0.194])
        this.pose(pack, dark, s * 0.534, 1.185, z, 0.046, 0.35, 0.031, this.box).rotation.z =
          s * 0.14;
    }
    this.tail.position.set(0, 1.287, -0.778);
    pack.add(this.tail, this.neck);
    this.pose(this.tail, 0x7e746b, 0, -0.3, -0.109, 0.056, 0.344, 0.056).rotation.x = 0.32;
    this.pose(this.tail, dark, 0, -0.673, -0.218, 0.069, 0.21, 0.061);
    this.neck.position.set(0, 1.32, 0.52);
    this.pose(this.neck, grey, 0, 0.155, 0.313, 0.208, 0.223, 0.511).rotation.x = -0.52;
    this.pose(this.neck, dark, 0, 0.391, 0.237, 0.044, 0.067, 0.344).rotation.x = -0.52;
    this.pose(this.neck, grey, 0, 0.38, 0.65, 0.198, 0.221, 0.221);
    this.pose(this.neck, 0xb5a692, 0, 0.243, 0.887, 0.129, 0.136, 0.297).rotation.x = 0.62;
    const nose = this.pose(this.neck, pale, 0, 0.08, 1.08, 0.141, 0.138, 0.156);
    this.pose(this.neck, leather, 0, 0.161, 0.972, 0.152, 0.153, 0.036, this.canopy).rotation.x =
      -0.94;
    for (const s of [-1, 1]) {
      this.pose(this.neck, 0x493932, s * 0.081, 0.132, 1.199, 0.024, 0.027, 0.021);
      this.pose(this.neck, pale, s * 0.154, 0.426, 0.76, 0.048, 0.067, 0.081);
      this.eyes.push(this.pose(this.neck, 0x201e1e, s * 0.181, 0.43, 0.771, 0.033, 0.038, 0.042));
      this.pose(
        this.neck,
        leather,
        s * 0.156,
        0.257,
        0.79,
        0.013,
        0.022,
        0.247,
        this.box,
      ).rotation.x = 0.51;
      this.pose(this.neck, leather, s * 0.174, 0.379, 0.623, 0.019, 0.326, 0.039, this.box);
      this.pose(this.neck, 0xdea754, s * 0.196, 0.257, 0.653, 0.018, 0.041, 0.043);
      const ear = new Group();
      ear.position.set(s * 0.08, 0.507, 0.56);
      this.neck.add(ear);
      this.ears.push(ear);
      this.pose(ear, grey, 0, 0.164, 0, 0.064, 0.221, 0.046);
      this.pose(ear, 0x5b4441, 0, 0.172, 0.031, 0.039, 0.158, 0.019);
      this.pose(ear, dark, 0, 0.363, 0, 0.026, 0.038, 0.02);
    }
    const ripple = this.pose(pack, 0xccebec, 0, 0.464, 1.33, 1, 1, 1, this.rim);
    ripple.rotation.x = Math.PI / 2;
    return { nose, ripple };
  }

  private drink(time: number) {
    const dip = (1 + Math.sin(time * 1.27)) * 0.5;
    this.neck.rotation.x = 0.801 - 0.99 * (1 - dip) ** 2;
    this.tail.rotation.z = 0.37 * Math.sin(time * 2.25);
    this.ears.forEach((e, i) => {
      e.rotation.z = (i ? 1 : -1) * (0.321 + 0.105 * Math.sin(time * 3 + i * 4));
      e.rotation.x = -0.31 - 0.42 * dip;
    });
    for (const eye of this.eyes)
      eye.scale.y = 0.038 * (1 - 0.91 * Math.max(0, Math.sin(time * 2.7)) ** 95);
    const y = this.muzzle.getWorldPosition(this.axis).y - this.donkey.position.y;
    this.readings.muzzleHeight = y;
    const radius = 0.001 + 0.206 * Math.max(0, 1 - (y - 0.59) * 11);
    this.ripple.scale.set(radius, radius, 0.027);
  }

  private balconyRug() {
    const p = this.course.place(3432, -10.21, this.p);
    this.rail.position.set(p.x, p.y + 4.32, p.z);
    this.rail.rotation.y = p.heading;
    // Segments hinge from the one above. The hem billows while both top
    // corners remain pinned to the horizontal balcony rail.
    let parent = this.rail;
    for (let i = 0; i < 11; i++) {
      const fold = new Group();
      fold.position.y = i ? -0.146 : 0;
      parent.add(fold);
      this.rug.push(fold);
      this.pose(
        fold,
        [1, 9].includes(i) ? 0xf3a622 : 0xb81432,
        0,
        -0.073,
        0,
        0.034,
        0.153,
        2.18,
        this.box,
      );
      for (const z of [-0.91, 0.91])
        this.pose(fold, 0xf0bd50, 0.02, -0.073, z, 0.008, 0.153, 0.07, this.box);
      if (i === 10)
        for (let j = -10; j <= 10; j++)
          this.pose(fold, 0xefbe60, 0, -0.201, j * 0.103, 0.017, 0.142, 0.017, this.canopy);
      parent = fold;
    }
  }
  private paint(color: number) {
    let material = this.colors.get(color);
    if (!material) {
      material = new MeshBasicMaterial({ color, side: DoubleSide });
      this.colors.set(color, material);
    }
    return material;
  }
  private part(
    group: Group,
    geometry: BufferGeometry,
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const mesh = new Mesh(geometry, this.paint(color));
    mesh.scale.set(w, h, d);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  }
  private constructor(
    private readonly course: Course,
    private readonly textures: Texture[],
  ) {
    for (const [i, t] of textures.entries()) {
      t.flipY = false;
      t.colorSpace = SRGBColorSpace;
      if (i >= 2 && i <= 6) {
        t.wrapS = t.wrapT = RepeatWrapping;
        t.anisotropy = 4;
      }
    }
    const m = this.materials;
    m.IberianTrees.map = textures[0]!;
    m.PuebloFacades.map = textures[1]!;
    m.RondaMasonry.map = textures[2]!;
    m.PuenteElevation.map = textures[7]!;
    m.TajoCliff.map = textures[3]!;
    m.SierraCrag.map = m.ZaharaRock.map = textures[4]!;
    m.OliveEarth.vertexColors = true;
    m.OliveEarth.map = textures[5]!;
    m.VillageSetts.map = textures[6]!;
    m.SierraRoad.colorNode = vertexColor().rgb.mul(
      sin(positionWorld.x.mul(72).add(positionWorld.z.mul(89)))
        .mul(0.035)
        .add(0.966),
    );
    const ripples = sin(positionWorld.z.mul(2.97).add(sin(positionWorld.x.mul(0.87)).mul(2.4)))
      .add(sin(positionWorld.x.mul(2.1).add(positionWorld.z.mul(5.3))))
      .smoothstep(0.4, 1.67);
    m.ZaharaRock.vertexColors = true;
    m.ZaharaWater.colorNode = vertexColor().rgb.mul(ripples.mul(0.24).add(0.87));
    this.tandem();
    this.meadow();
    const wingPoints = [
      0, 0, 0, 1.1, 0.18, 0.29, 1.58, 0.09, 0.36, 1.39, 0.12, -0.03, 1.57, 0.06, -0.12, 1.3, 0.13,
      -0.25, 0.55, 0.12, -0.37, 0, 0.01, -0.3,
    ];
    this.wingShape.setAttribute('position', new Float32BufferAttribute(wingPoints, 3));
    this.wingShape.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5, 0, 5, 6, 0, 6, 7]);
    this.part(this.griffon, this.oval, 0x654d39, 0, 0, 0, 0.17, 0.13, 0.49);
    this.part(this.griffon, this.oval, 0xe5d4ad, 0, 0.069, 0.36, 0.169, 0.145, 0.137);
    this.part(this.griffon, this.oval, 0xc6ac85, 0, 0.09, 0.451, 0.095, 0.11, 0.15);
    this.part(this.griffon, this.oval, 0x393332, 0, 0.096, 0.592, 0.047, 0.051, 0.085).rotation.x =
      0.34;
    this.part(this.griffon, this.box, 0x40312b, 0, 0.023, -0.478, 0.286, 0.033, 0.239);
    for (const side of [-1, 1])
      this.wings.push(
        this.part(this.griffon, this.wingShape, 0x564438, side * 0.08, 0, 0.08, side, 1, 1),
      );
    this.part(this.bell, this.bellCrown, 0x716443, 0, -0.44, 0, 1, 1, 1);
    this.part(this.bell, this.bellRim, 0x756746, 0, -1.1, 0, 1, 1, 1);
    this.circlingFlock();
    this.part(this.holder, this.box, 0x6e5541, 0, 0.12, 0, 3.6, 0.23, 0.22);
    this.holder.add(this.bell);
    const t = course.place(20944, -13.3, this.p);
    this.holder.position.set(t.x, t.y + 18.6, t.z);
    this.holder.rotation.y = t.heading;
    const { nose, ripple } = this.millYard();
    this.muzzle = nose;
    this.ripple = ripple;
    this.balconyRug();
    this.actors.add(this.donkey, this.rail, this.boat);
    this.batchParts();
    this.root.add(this.griffon, this.holder);
  }
  update(metres: number, time: number) {
    this.readings.pueblosStation = metres;
    this.readings.boatTravel = this.readings.griffonFlight = this.readings.bellAngle = null;
    this.readings.muzzleHeight = this.readings.clothEdge = null;
    this.donkey.visible = Math.abs(metres - 88) < 76;
    this.rail.visible = Math.abs(metres - 3432) < 86;
    if (this.donkey.visible) this.drink(time);
    if (this.rail.visible) {
      this.rug.forEach(
        (fold, j) =>
          (fold.rotation.z = (j ? 0.019 : 0.055) + 0.063 * Math.sin(2.95 * time - j * 0.17)),
      );
      this.readings.clothEdge = this.rug[this.rug.length - 1]!.getWorldPosition(this.axis).x;
    }
    this.readings.bladeLevel = this.readings.bellSwing = null;
    this.graze(time, metres);
    this.boat.visible = Math.abs(metres - 6232) < 187;
    if (this.boat.visible) this.paddle(time);
    this.readings.choughWing = this.readings.clapperAngle = null;
    this.thermal(metres, time);
    this.drawVisitors();
    this.griffon.visible = Math.abs(metres - 15540) < 180;
    if (this.griffon.visible) {
      const angle = time * 0.18;
      const p = this.course.place(15488 + 5 * Math.sin(angle), 9 + 2 * Math.cos(angle), this.p);
      this.griffon.position.set(p.x, p.y + 1.253 + 1.14 * Math.sin(angle * 0.85), p.z);
      this.griffon.rotation.y = p.heading + Math.atan2(-2 * Math.sin(angle), -5 * Math.cos(angle));
      this.griffon.rotation.z = 0.219 * Math.sin(angle);
      for (const [i, wing] of this.wings.entries())
        wing.rotation.z = (i ? 1 : -1) * (0.127 + 0.089 * Math.sin(time * 2.3));
      this.readings.griffonFlight = this.griffon.position.x;
    }
    this.holder.visible = Math.abs(metres - 20944) < 170;
    if (this.holder.visible) {
      this.bell.rotation.x = 0.47 * Math.sin(time * 2.07);
      this.clapper.rotation.x = 0.36 * Math.sin(time * 2.07 - 0.924) - this.bell.rotation.x;
      this.readings.clapperAngle = this.clapper.rotation.x;
      this.readings.bellAngle = this.bell.rotation.x;
    }
  }
  sightline(metres: number, camera: Vector3, ahead: CoursePlace) {
    const view = views.find((v) => Math.abs(metres - v[0]) < 71);
    if (!view) return;
    // Carry the focus point forward on exit so a nearby landmark does
    // not pull the camera around behind the rider as the bearing closes.
    const past = Math.max(0, metres - view[0]);
    const carry = (past * past) / (past + 1.5);
    const u = Math.min(1, (71 - Math.abs(metres - view[0])) / 52, Math.max(0, 1 - past / 55));
    const f = u * u * (3 - 2 * u);
    const r = this.course.place(metres, 0, this.p),
      t = this.course.place(view[1], view[2], this.q);
    t.x -= Math.sin(r.heading) * carry;
    t.z -= Math.cos(r.heading) * carry;
    if (view[0] === 6210) {
      landmarkView(camera, ahead, r, t, f, -0.57, 2.58, false);
    } else if (view[0] === 3420) {
      // Frame both the upper keep and lower fountain terrace.
      landmarkView(camera, ahead, r, t, f, 7.17, 0.04, false);
    } else {
      aimAtLandmark(camera, ahead, r, t, f, view[3], 2.3, 5, 18);
    }
  }
  // Project the uppermost of the keep's four parapet corners. In
  // pueblos.py, ground is 45.306 m above the route here, the outcrop
  // adds 13.01 m, and the parapet ends 15.74 m above the outcrop.
  zaharaRoofY(camera: Camera) {
    const p = this.course.place(3496, -111, this.p);
    const sinH = Math.sin(p.heading),
      cosH = Math.cos(p.heading);
    let top = Infinity;
    for (let i = 0; i < 4; ++i) {
      const along = (i & 1 ? 1 : -1) * 6.065;
      const across = (i & 2 ? 1 : -1) * 6.285;
      this.axis
        .set(p.x - sinH * along + cosH * across, p.y + 74.056, p.z - cosH * along - sinH * across)
        .project(camera);
      top = Math.min(top, (1 - this.axis.y) / 2);
    }
    return top;
  }

  report() {
    return this.readings;
  }
  dispose() {
    this.root.clear();
    for (const x of [
      this.rim,
      this.cloth,
      ...this.batches.map(({ mesh }) => mesh),
      this.oval,
      this.box,
      this.wingShape,
      this.canopy,
      this.bellRim,
      this.bellCrown,
      ...this.colors.values(),
      ...Object.values(this.materials),
      ...this.textures,
    ])
      x.dispose();
  }
}
