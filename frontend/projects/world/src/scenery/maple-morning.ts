import { aimAtLandmark } from './road-view';
import {
  BoxGeometry,
  Color,
  DoubleSide,
  CylinderGeometry,
  Group,
  InstancedMesh,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  MeshStandardMaterial,
  Object3D,
  RepeatWrapping,
  PlaneGeometry,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
  type Texture,
} from 'three/webgpu';
import {
  color,
  mix,
  positionWorld,
  sin,
  smoothstep,
  texture,
  uv,
  cameraPosition,
  vertexColor,
  vec3,
  normalWorld,
} from 'three/tsl';
import type { Course, CoursePlace } from './course';
import type { CourseCyclistKit, RiderModel } from '../course-cyclist';
import type { RiderBatch } from './rider-batch';

const views = [
  [120, 155, 0, 3],
  [1190, 1210, -11.6, 3.5],
  [2460, 2474, 7.44, 1.49],
  [3730, 3746, 2.1, 1.68],
  [4910, 4928, -10.25, 1.9],
  [6350, 6377, -10.5, 3.48],
] as const;
const sides = [-1, 1] as const;
const complexions = [0xe9b490, 0x88513f, 0xba7553] as const;
const shirts = [0x126399, 0xdc573f, 0x436460] as const;
const nozzles = 13;
const beads = 32;
const scratch = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
export class MapleMorning {
  readonly root = new Group();
  readonly materials = {
    Land: new MeshBasicNodeMaterial({ side: DoubleSide, toneMapped: false }),
    MapleRoad: new MeshBasicNodeMaterial({ side: DoubleSide }),
    MapleLawns: new MeshBasicNodeMaterial({ side: DoubleSide }),
    MapleCanopy: new MeshBasicNodeMaterial({ side: DoubleSide, alphaTest: 0.58 }),
    MapleShade: new MeshBasicMaterial({
      side: DoubleSide,
      transparent: true,
      opacity: 0.54,
      depthWrite: false,
      alphaTest: 0.07,
    }),
    AvenueCars: new MeshBasicMaterial({ side: DoubleSide }),
    MapleClapboard: new MeshBasicNodeMaterial({ side: DoubleSide }),
    AvenueSigns: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.44 }),
    MapleDawn: new MeshBasicNodeMaterial({ side: DoubleSide, fog: false }),
  };
  private readonly sphere = new SphereGeometry(1, 10, 6);
  private readonly box = new BoxGeometry();
  private readonly roll = new CylinderGeometry(0.5, 0.5, 1, 12).rotateZ(Math.PI / 2);
  private readonly boxes = new Map<number, MeshBasicMaterial>();
  private readonly peoplePaint = new MeshStandardMaterial({ roughness: 0.86 });
  private readonly people = new InstancedMesh(this.sphere, this.peoplePaint, 100);
  private readonly plane = new PlaneGeometry();
  private readonly contactPaint = new MeshBasicNodeMaterial({
    color: 0x251f29,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
  });
  private readonly contacts = new InstancedMesh(this.plane, this.contactPaint, 4);
  private readonly dropsPaint = new MeshBasicMaterial({ color: 0xfff9df, toneMapped: false });
  private readonly drop = new IcosahedronGeometry(1);
  private readonly drops = new InstancedMesh(this.drop, this.dropsPaint, nozzles * beads);
  private release = 0;
  private lastThrow = -1;
  private readonly actor = new Group();
  private readonly part = new Object3D();
  private readonly joint = new Vector3();
  private readonly up = new Vector3(0, 1, 0);
  private readonly tint = new Color();
  private readonly point = scratch();
  private readonly target = scratch();
  private readonly paper = new Group();
  private readonly bag = new Group();
  private cyclist: RiderModel | null = null;
  private count = 0;
  private readonly poses = {
    dropletHeight: null as number | null,
    paperSpin: null as number | null,
    pawStride: null as number | null,
    sprinklerAngle: null as number | null,
    paperHeight: null as number | null,
    neighbourWave: null as number | null,
  };
  static async load(course: Course) {
    const loader = new TextureLoader(),
      results = await Promise.allSettled(
        [
          'suburbia-houses',
          'suburbia-maples',
          'suburbia-signs',
          'suburbia-dawn',
          'galibier-tarmac',
          'gardena-turf',
          'suburbia-shades',
          'suburbia-cars',
        ].map((n) => loader.loadAsync('courses/' + n + '.webp')),
      );
    const maps = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : [])),
      error = results.find((r) => r.status === 'rejected');
    if (error) {
      for (const m of maps) m.dispose();
      throw error.reason;
    }
    return new MapleMorning(course, maps);
  }
  private constructor(
    private readonly course: Course,
    private readonly maps: Texture[],
  ) {
    for (const m of maps) {
      m.colorSpace = SRGBColorSpace;
      m.flipY = false;
    }
    const [houses, canopy, signs, dawn, road, grass] = maps as [
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
    ];
    this.materials.AvenueCars.map = maps[7]!;
    this.materials.MapleShade.map = maps[6]!;
    // One sun direction for the sky and for the warm atmospheric light.
    // Position the horizon by eye level so it stays put on the return.
    const view = positionWorld.sub(cameraPosition);
    const direction = view.normalize();
    const facing = direction.dot(vec3(0.98, 0.11, -0.168).normalize()).max(0);
    const scattering = facing.pow(10);
    const air = smoothstep(4, 124, view.length()).mul(0.86);
    const haze = mix(color(0xc89e88), color(0xffcc92), scattering);
    const sky = texture(
      dawn,
      vec3(uv().x, direction.y.mul(-1.52).add(0.818).clamp(0.01, 0.95), 0).xy,
    );
    this.materials.MapleDawn.colorNode = sky.rgb
      .add(color(0xffaa56).mul(facing.pow(30)).mul(1.8))
      .add(color(0xffd586).mul(facing.pow(1700)).mul(3.5));
    // Keep the dark olive leaves where the old matte blended into the
    // background. Trim the paper trunk below the branching silhouette.
    const foliage = texture(canopy);
    const edge = smoothstep(
      0.35,
      0.72,
      foliage.b.div(foliage.r.max(foliage.g).add(0.001)),
    ).oneMinus();
    const light = mix(color(0xffd3ad), color(0x775354), smoothstep(0.19, 0.68, uv().y));
    this.materials.MapleCanopy.colorNode = mix(
      foliage.rgb.mul(light).add(color(0xffbe64).mul(facing.pow(25)).mul(0.135)),
      haze,
      air,
    );
    const leaf = uv().x.mul(4).fract();
    // Break up the straight edges of the tree atlas as its branches
    // approach the outside of each crown.
    const margin = leaf
      .sub(0.5)
      .abs()
      .add(sin(uv().y.mul(62)).mul(0.017))
      .add(sin(uv().y.mul(141)).mul(0.012));
    this.materials.MapleCanopy.opacityNode = foliage.a
      .mul(edge)
      .mul(smoothstep(2, 4.9, view.length()))
      .mul(smoothstep(0.422, 0.488, margin).oneMinus())
      .mul(
        smoothstep(
          0.62,
          0.77,
          uv()
            .y.add(sin(leaf.mul(27)).mul(0.035))
            .add(sin(leaf.mul(57)).mul(0.015)),
        ).oneMinus(),
      );
    this.materials.AvenueSigns.map = signs;
    road.wrapS = road.wrapT = grass.wrapS = grass.wrapT = RepeatWrapping;
    // Branch gaps share a single projected pattern on the road, lawn,
    // paths and porch. The separate long shadows start at real trunks.
    const x = positionWorld.x.add(positionWorld.z.mul(0.57)),
      z = positionWorld.z;
    const knot = sin(x.mul(3.82).add(z.mul(0.95))).mul(sin(z.mul(4.4)));
    const ripple = sin(x.mul(1.3).add(knot)).mul(sin(z.mul(0.78).add(x.mul(0.6))));
    const lightPools = sin(x.mul(0.907).add(z.mul(0.265)).add(ripple))
      .mul(0.54)
      .add(ripple.mul(0.46))
      .add(knot.mul(0.29))
      .add(sin(x.mul(0.274)).mul(0.39));
    const sun = smoothstep(-0.17, 0.55, lightPools);
    const shade = mix(color(0x7b7991), color(0xffe0af).mul(1.78), sun);
    const pavement = texture(road, positionWorld.xz.mul(0.242)).rgb;
    this.materials.MapleRoad.colorNode = mix(
      pavement.mul(shade).add(scattering.mul(0.023)),
      haze,
      air.mul(0.45),
    );
    const mowing = sin(x.mul(1.82)).mul(0.12).add(0.934);
    this.materials.MapleLawns.colorNode = mix(
      mix(texture(grass, positionWorld.xz.mul(0.14)).rgb, color(0x628040), 0.66)
        .mul(mowing)
        .mul(shade),
      haze,
      air.mul(0.8),
    );
    const wood = texture(houses);
    this.materials.MapleClapboard.colorNode = mix(
      wood.rgb.mul(color(0xffeddc)).mul(sun.mul(0.48).add(0.6)),
      haze,
      air,
    );
    const paint = vertexColor().rgb;
    const face = normalWorld
      .dot(vec3(0.52, 0.62, 0.58))
      .mul(0.26)
      .add(0.79);
    // Let the amber bulbs and their panes glow even in the shade.
    const lit = paint.r.smoothstep(0.76, 0.94).mul(paint.g.smoothstep(0.41, 0.77));
    const amber = paint.r
      .smoothstep(0.6, 0.74)
      .mul(paint.g.smoothstep(0.27, 0.4))
      .mul(paint.b.smoothstep(0.15, 0.25).oneMinus());
    const painted = paint.mul(face).mul(sun.mul(0.48).add(0.56));
    this.materials.Land.colorNode = mix(
      mix(mix(painted, paint.mul(1.4), lit), color(0xff942a).mul(1.45), amber),
      haze,
      air,
    );
    this.drops.frustumCulled = this.people.frustumCulled = false;
    this.contacts.frustumCulled = false;
    this.contactPaint.opacityNode = smoothstep(0.095, 0.5, uv().sub(0.5).length())
      .oneMinus()
      .mul(0.54);
    this.actor.add(this.part);
    this.root.add(this.contacts, this.people, this.drops, this.paper, this.bag);
    this.block(this.paper, 0, 0, 0, 0.493, 0.148, 0.148, 0xfffee9);
    this.block(this.paper, 0, 0, 0, 0.499, 0.086, 0.086, 0x564840);
    this.block(this.paper, 0, 0, 0, 0.115, 0.16, 0.16, 0xec2514);
    this.block(this.bag, 0, 0, 0, 0.486, 0.284, 0.265, 0xe0c599);
    this.block(this.bag, 0, 0.12, 0, 0.495, 0.051, 0.291, 0x9e3b24);
    for (const sign of sides) {
      this.block(this.bag, sign * 0.155, 0, 0.14, 0.04, 0.281, 0.021, 0x7c4a38);
      this.block(this.bag, sign * 0.12, -0.202, 0, 0.018, 0.141, 0.187, 0x343035);
    }
    for (let i = 0; i < 4; i++)
      this.block(
        this.bag,
        -0.16 + i * 0.114,
        0.137 + 0.029 * (i % 3),
        0,
        0.094,
        0.235,
        0.147,
        0xfff9ee,
      );
    this.update(0, 0);
  }
  addDelivery(kit: CourseCyclistKit, batch: RiderBatch) {
    const cyclist = kit.make(new Color(0x145c73), 47, true, 0.52);
    this.cyclist = cyclist;
    this.root.add(cyclist.group);
    batch.add(cyclist);
  }
  private block(
    parent: Group,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
  ) {
    let paint = this.boxes.get(c);
    if (!paint) {
      paint = new MeshBasicMaterial({ color: c, toneMapped: false });
      this.boxes.set(c, paint);
    }
    const m = new Mesh(parent === this.paper ? this.roll : this.box, paint);
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    parent.add(m);
  }
  private locate(d: number, lane: number, y: number, yaw: number) {
    const p = this.course.place(d, lane, this.point);
    this.actor.position.set(p.x, p.y + y, p.z);
    this.actor.rotation.set(0, p.heading + yaw, 0);
    this.actor.updateMatrixWorld();
  }
  private draw(c: number) {
    this.part.updateWorldMatrix(false, false);
    this.people.setMatrixAt(this.count, this.part.matrixWorld);
    this.people.setColorAt(this.count++, this.tint.setHex(c));
  }
  private oval(x: number, y: number, z: number, w: number, h: number, d: number, c: number) {
    this.part.position.set(x, y, z);
    this.part.rotation.set(0, 0, 0);
    this.part.scale.set(w, h, d);
    this.draw(c);
  }
  private limb(
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    d: number,
    r: number,
    c: number,
  ) {
    this.joint.set(a - x, b - y, d - z);
    const len = this.joint.length();
    this.part.position.set((x + a) / 2, (y + b) / 2, (z + d) / 2);
    this.part.quaternion.setFromUnitVectors(this.up, this.joint.normalize());
    this.part.scale.set(r, len * 0.52, r);
    this.draw(c);
  }
  // Soft contact shadows under feet and wheels follow the actor rather
  // than a fixed place on the route.
  private shade(x: number, z: number, width: number, length: number) {
    this.part.position.set(x, 0.026, z);
    this.part.rotation.set(-Math.PI / 2, 0, 0);
    this.part.scale.set(width, length, 1);
    this.part.updateWorldMatrix(false, false);
    this.contacts.setMatrixAt(this.contacts.count++, this.part.matrixWorld);
  }

  private resident(i: 0 | 1 | 2, phase: number) {
    const skin = complexions[i];
    const shirt = shirts[i];
    const run = i === 1,
      reach = run ? 0.348 : 0.238;
    const stride = i === 0 ? 0 : Math.sin(phase);
    const bob = i === 0 ? 0 : stride * stride * (run ? 0.058 : 0.032);
    const hip = 0.866 + bob;
    for (const side of sides) {
      const foot = side * stride * reach,
        x = 0.113 * side;
      const lift = i === 0 ? 0 : Math.max(0, side * Math.cos(phase)) * (run ? 0.255 : 0.102);
      const knee = foot * 0.57 - 0.076 - lift * 0.69;
      this.limb(x, hip, 0, x, 0.5 + lift * 0.38, knee, 0.101, 0x404c64);
      this.limb(x, 0.5 + lift * 0.38, knee, x, 0.138 + lift, foot, 0.077, run ? skin : 0x3d4f65);
      this.oval(x, 0.087 + lift, foot - 0.052, 0.097, 0.077, 0.161, run ? 0xf4eece : 0x553e35);
    }
    this.oval(0, hip + 0.028, 0, 0.208, 0.155, 0.172, 0x354453);
    this.oval(0, hip + 0.304, run ? -0.062 : 0, 0.243, 0.358, 0.18, shirt);
    const z = run ? -0.135 : -0.052;
    this.oval(0, hip + 0.624, z, 0.082, 0.122, 0.085, skin);
    this.oval(0, hip + 0.779, z, 0.132, 0.176, 0.139, skin);
    this.oval(0, hip + 0.886, z + 0.019, 0.146, 0.081, 0.149, i === 0 ? 0xb8a494 : 0x392b25);
    this.oval(0, hip + 0.758, z - 0.124, 0.034, 0.048, 0.044, skin);
    if (i === 0) {
      // A porcelain cup in one hand, a wave above the railing in the other.
      this.limb(-0.194, 1.4, 0, -0.299, 1.14, -0.066, 0.081, shirt);
      this.limb(-0.299, 1.14, -0.066, -0.216, 1.24, -0.247, 0.064, skin);
      this.oval(-0.216, 1.3, -0.25, 0.081, 0.118, 0.081, 0xfff2ce);
      this.oval(-0.216, 1.397, -0.25, 0.068, 0.011, 0.067, 0x61402c);
      const wave = 0.198 * Math.sin(phase);
      this.limb(0.182, 1.41, 0, 0.367, 1.47, -0.08, 0.079, shirt);
      this.limb(0.367, 1.47, -0.08, 0.552 + wave, 1.77, -0.133, 0.068, skin);
      this.oval(0.552 + wave, 1.796, -0.143, 0.072, 0.109, 0.057, skin);
      this.poses.neighbourWave = wave;
      return;
    }
    if (run) {
      this.oval(0, hip + 0.89, z - 0.089, 0.161, 0.031, 0.193, 0xd88132);
      this.oval(0, hip + 0.779, z + 0.179, 0.082, 0.138, 0.131, 0x38231d);
    }
    for (const side of sides) {
      const swing = !run && side === 1 ? 0 : -stride * side * reach * 0.76;
      const elbow = 0.296 * side;
      this.limb(0.191 * side, hip + 0.534, z, elbow, hip + 0.26, swing, 0.075, shirt);
      this.limb(
        elbow,
        hip + 0.26,
        swing,
        elbow,
        hip + (run ? 0.352 : 0.218),
        swing - 0.246,
        0.061,
        skin,
      );
      this.oval(elbow, hip + (run ? 0.352 : 0.218), swing - 0.246, 0.06, 0.072, 0.06, skin);
    }
  }

  private terrier(phase: number) {
    const coat = 0xd68b4c,
      pale = 0xffebd6;
    const bob = 0.026 * Math.sin(phase * 2);
    // The diagonally opposite paws rise together during a trot.
    const stride = 0.155 * Math.sin(phase);
    for (const leg of sides)
      for (const side of sides) {
        const x = 0.518 + 0.093 * side,
          z = -1.073 + leg * 0.247;
        const reach = stride * leg * side;
        const rise = 0.079 * Math.max(0, side * leg * Math.cos(phase));
        this.limb(x, 0.376 + bob, z, x, 0.078 + rise, z + reach, 0.055, coat);
        this.oval(x, 0.061 + rise, z + reach - 0.023, 0.055, 0.056, 0.089, pale);
      }
    this.poses.pawStride = stride;
    this.oval(0.518, 0.438 + bob, -1.084, 0.174, 0.185, 0.426, coat);
    this.oval(0.518, 0.508 + bob, -1.325, 0.173, 0.204, 0.154, pale);
    this.oval(0.518, 0.615 + bob, -1.374, 0.169, 0.069, 0.137, 0xf23b21);
    this.oval(0.518, 0.735 + bob, -1.424, 0.174, 0.177, 0.18, coat);
    this.oval(0.518, 0.684 + bob, -1.553, 0.117, 0.077, 0.134, pale);
    this.oval(0.518, 0.693 + bob, -1.676, 0.06, 0.039, 0.042, 0x352b26);
    for (const side of sides) {
      this.oval(0.518 + 0.159 * side, 0.751 + bob, -1.395, 0.054, 0.119, 0.096, 0x6a3e2f);
      this.oval(0.518 + 0.078 * side, 0.777 + bob, -1.579, 0.023, 0.028, 0.021, 0x221c19);
    }
    const tail = 0.51 + stride * 0.63;
    this.limb(0.518, 0.477 + bob, -0.729, tail, 0.658 + bob, -0.474, 0.055, coat);
    this.limb(tail, 0.658 + bob, -0.474, tail, 0.807 + bob, -0.509, 0.053, pale);
    // Let the leash bow downwards between the wrist and the collar.
    this.limb(0.296, 1.11, -0.246, 0.43, 0.697, -0.778, 0.022, 0xef371c);
    this.limb(0.43, 0.697, -0.778, 0.518, 0.642 + bob, -1.346, 0.022, 0xef371c);
  }

  update(metres: number, t: number) {
    this.contacts.count = 0;
    this.count = 0;
    this.poses.sprinklerAngle = this.poses.paperHeight = this.poses.neighbourWave = null;
    this.poses.dropletHeight = this.poses.paperSpin = this.poses.pawStride = null;
    this.drops.visible = Math.abs(metres - 2460) < 125;
    if (this.drops.visible) this.sprinkle(t);
    const delivery = Math.abs(metres - 3730) < 140;
    this.paper.visible = this.bag.visible = delivery;
    if (this.cyclist) this.cyclist.group.visible = delivery;
    if (delivery && this.cyclist) this.deliver(metres, t, this.cyclist);
    else this.lastThrow = -1;
    if (Math.abs(metres - 4910) < 140) {
      this.locate(4925.72, -11.49, 0.624, -1.86);
      this.shade(0, 0, 0.91, 0.95);
      this.resident(0, t * 2.24);
      // The phase advances in proportion to distance on each sidewalk.
      // Turn beside the driveways before heading back down the block.
      const run = (t - 30) * 0.179,
        walk = (t - 30) * 0.123;
      const jog = 14 * Math.sin(run),
        stroll = 9 * Math.sin(walk);
      this.locate(4927.32 - jog, 6.88, 0.15, Math.atan2(0.125, -Math.cos(run)));
      this.shade(0, 0, 0.91, 1.48);
      this.resident(1, jog * 3.57);
      this.locate(4915.07 + stroll, -6.94, 0.15, Math.atan2(0.125, Math.cos(walk)));
      this.shade(0, 0, 0.93, 1.37);
      this.shade(0.518, -1.07, 0.78, 1.65);
      this.resident(2, stroll * 4.32);
      this.terrier(stroll * 7.36);
    }
    this.contacts.visible = this.contacts.count > 0;
    if (this.contacts.visible) this.contacts.instanceMatrix.needsUpdate = true;
    this.people.visible = this.count > 0;
    if (this.people.visible) {
      this.people.count = this.count;
      this.people.instanceMatrix.needsUpdate = true;
      if (this.people.instanceColor) this.people.instanceColor.needsUpdate = true;
    }
  }
  private sprinkle(t: number) {
    // Set the sprinkler on the grass immediately behind the path. All
    // streams start on the same oscillating bar. A drop keeps the angle
    // the bar had when it left the nozzle.
    this.locate(2468.266, 8.57, 0.102, -0.2);
    this.shade(0, 0, 0.85, 0.81);
    const angle = Math.sin(t * 1.42) * 0.71;
    this.poses.sprinklerAngle = angle;
    for (const side of sides) {
      this.limb(-0.25, 0.054, 0.244 * side, 0.25, 0.054, 0.244 * side, 0.055, 0xfdb929);
      this.limb(0, 0.06, 0.24 * side, 0, 0.164, 0.232 * side, 0.068, 0x2d414a);
    }
    this.limb(0, 0.155, -0.239, 0, 0.155, 0.239, 0.051, 0x37a7af);
    let x = 0,
      z = 0.24;
    for (let i = 1; i <= 28; i++) {
      const a = i / 28,
        b = 1.2 * Math.sin(a * 11.4);
      const nx = 3.812 * a + 0.48 * Math.sin(a * 6.1),
        nz = 0.24 + b + 0.39 * Math.sin(17 * a);
      this.limb(x, 0.031, z, nx, 0.031, nz, 0.037, 0x157957);
      x = nx;
      z = nz;
    }
    const p = this.actor.position,
      yaw = this.actor.rotation.y;
    const cs = Math.cos(yaw),
      sn = Math.sin(yaw);
    const g = 9.81;
    for (let jet = 0; jet < nozzles; jet++) {
      const nozzle = (jet - 6) / 6;
      const vy = 6.7 - 0.96 * nozzle * nozzle;
      const duration = (vy + Math.sqrt(vy * vy + 2 * g * 0.186)) / g;
      for (let i = 0; i < beads; i++) {
        const u = ((i + ((jet * 7) % 5) * 0.21) / beads + t / duration) % 1;
        const age = u * duration,
          tilt = 0.71 * Math.sin(1.42 * (t - age));
        const vx = Math.sin(tilt) * 3.9;
        const vz = nozzle * 2.65;
        const drift = u * u * 0.084 * Math.cos(i * 3.05 + jet * 5.56);
        const dx = vx * age + drift,
          dz = nozzle * 0.21 + vz * age + 0.47 * drift;
        const py = p.y + 0.189 + age * (vy - g * age * 0.5);
        this.part.position.set(p.x + cs * dx + sn * dz, py, p.z + cs * dz - sn * dx);
        this.joint.set(cs * vx + sn * vz, vy - g * age, cs * vz - sn * vx);
        this.part.quaternion.setFromUnitVectors(this.up, this.joint.normalize());
        // The lit streaks near the nozzle break into round beads.
        const width = 0.021 + (0.007 * (i % 4)) / 3;
        this.part.scale.set(width, 0.034 + 0.109 * (1 - u) * (1 - u), width);
        this.part.updateMatrix();
        this.drops.setMatrixAt(jet * beads + i, this.part.matrix);
        if (jet === 6 && i === 0) this.poses.dropletHeight = py;
      }
    }
    this.drops.instanceMatrix.needsUpdate = true;
  }

  private deliver(metres: number, t: number, cyclist: RiderModel) {
    const along = metres + 3.91 + 1.12 * Math.sin(t * 0.36);
    const lane = 2.478;
    this.locate(along, lane, 0.042, 0);
    this.shade(0, 0, 0.84, 2.19);
    const p = this.course.pavedPlace(along, lane, this.point);
    cyclist.group.position.set(p.x, p.y, p.z);
    cyclist.group.rotation.set(p.pitch, p.heading, 0, 'YXZ');
    cyclist.pose(t * 7.85, 0.15);
    const basket = this.course.place(along - 0.579, lane, this.target);
    this.bag.position.set(basket.x, basket.y + 0.855, basket.z);
    this.bag.rotation.set(p.pitch, p.heading, 0, 'YXZ');

    // The newspaper leaves the rack in the direction of travel. Once it
    // touches down, keep it on the lawn while the bicycle carries on.
    const cycle = (t + 0.567) / 2.5;
    const turn = Math.floor(cycle);
    const u = Math.min(1, (cycle - turn) * 2);
    if (t === 0 || this.lastThrow !== turn || Math.abs(along - this.release) > 60) {
      this.lastThrow = turn;
      this.release = along - 0.579;
    }
    const q = this.course.place(this.release + 6.28 * u, lane + u * 6.75, this.target);
    const height = 1.15 * (1 - u) + 7.67 * u * (1 - u) + 0.181 * u;
    this.paper.position.set(q.x, q.y + height, q.z);
    this.paper.rotation.set(u * Math.PI * 2, q.heading + u * 0.54, u * Math.PI * 3);
    this.poses.paperHeight = this.paper.position.y;
    this.poses.paperSpin = this.paper.rotation.z;
  }
  frameView(metres: number, camera: Vector3, ahead: CoursePlace) {
    for (const [at, to, lane, lift] of views) {
      const gap = Math.abs(at - metres);
      if (gap > 50) continue;
      const r = this.course.place(metres, 0, this.point),
        p = this.course.place(to + metres - at, lane, this.target);
      const w = Math.min(1, (50 - gap) / 23);
      aimAtLandmark(camera, ahead, r, p, w, lift, 2.35, 4.8, 18.8);
    }
  }
  report() {
    return this.poses;
  }
  dispose() {
    this.root.clear();
    this.people.dispose();
    this.drops.dispose();
    this.contacts.dispose();
    if (this.cyclist) for (const item of this.cyclist.owned) item.dispose();
    for (const m of [
      this.sphere,
      this.plane,
      this.contactPaint,
      this.drop,
      this.box,
      this.roll,
      this.peoplePaint,
      this.dropsPaint,
      ...this.boxes.values(),
      ...this.maps,
      ...Object.values(this.materials),
    ])
      m.dispose();
    this.boxes.clear();
  }
}
