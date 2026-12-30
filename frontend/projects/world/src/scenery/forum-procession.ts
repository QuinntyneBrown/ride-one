import { aimAtLandmark } from './road-view';
import {
  BoxGeometry,
  Color,
  DynamicDrawUsage,
  InstancedMesh,
  TorusGeometry,
  BufferGeometry,
  BufferAttribute,
  type Object3D,
  ConeGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  RepeatWrapping,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  Vector3,
} from 'three/webgpu';
import type { Course, CoursePlace } from './course';
const lap = 14980.8333333333 / 3;
const point = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
const surface = (cutout = false) =>
  new MeshBasicMaterial({ side: DoubleSide, alphaTest: cutout ? 0.49 : 0 });
const colosseumBend = 11150 - 2 * lap;
const views = [
  [80, 105, 45, 17],
  [520, 536, -57, 12],
  [910, 1185, -64, 23],
  [1370, 1393, -23.6, 9.6],
  [2210, 2240, -9.2, 6.6],
  [colosseumBend, 1218, -47, 19],
  [2544, 2572, 34.8, 9],
  [2680, 2808, 83, 6],
  [3319, 3355, -29, 8],
  [4160, 4209, -37, 11],
] as const;

export class ForumProcession {
  readonly root = new Group();
  readonly materials = {
    Sampietrini: surface(),
    RomanTravertine: new MeshLambertMaterial({ side: DoubleSide }),
    ImperialBrick: new MeshLambertMaterial({ side: DoubleSide }),
    ArchReliefs: surface(),
    RomanPines: surface(true),
    RomanWalkers: surface(true),
    RomanPalazzi: surface(),
    MarketBays: surface(),
    MarbleMonument: surface(true),
    BronzeHorse: surface(true),
  };
  private readonly paint = new MeshLambertMaterial();
  private readonly actors = new Group();
  private readonly parts: { shape: BufferGeometry; node: Group; tint: Color }[] = [];
  private readonly batches: {
    mesh: InstancedMesh;
    parts: { actor: Object3D; node: Group; tint: Color }[];
  }[] = [];
  private readonly up = new Vector3(0, 1, 0);
  private readonly axis = new Vector3();
  private readonly rim = new TorusGeometry(0.973, 0.027, 7, 40);
  private readonly box = new BoxGeometry();
  private readonly oval = new SphereGeometry(1, 14, 9);
  private readonly coloursAtGate;
  private readonly ordinary = this.makeOrdinary();
  private readonly player = this.makeViolinist();
  private readonly canopy = new ConeGeometry(0.7, 0.36, 12);
  private readonly colours = new Map<number, MeshBasicMaterial>();
  private readonly guides;
  private readonly rubber = new TorusGeometry(0.815, 0.185, 9, 32);
  private readonly photographer;
  private readonly trafficLanes;
  private readonly roadPoint = point();
  private readonly sight = point();
  private readonly readings = {
    romeStation: 0,
    pedalHeight: null as number | null,
    tricolourTip: null as number | null,
    bowPosition: null as number | null,
    flockHeight: null as number | null,
    guideHand: null as number | null,
    guideUmbrella: null as number | null,
    phoneLift: null as number | null,
    scooterBank: null as number | null,
    vespaTravel: null as number | null,
    taxiTravel: null as number | null,
  };
  static async load(course: Course) {
    const loader = new TextureLoader();
    const result = await Promise.allSettled(
      [
        'setts',
        'travertine',
        'brick',
        'relief',
        'pines',
        'tourists',
        'palazzi',
        'market',
        'monument',
        'horse',
      ].map((name) => loader.loadAsync('courses/rome-' + name + '.webp')),
    );
    const textures = result.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const failure = result.find((r) => r.status === 'rejected');
    if (failure) {
      for (const t of textures) t.dispose();
      throw failure.reason;
    }
    return new ForumProcession(course, textures);
  }
  // A part in the pose tree has only a transform. Each shape is drawn once
  // across the visible visitors, with a colour and matrix per instance.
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
      const mesh = new InstancedMesh(shape, this.paint, parts.length);
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      // Actors move between different sections of the city. Cull each at its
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

  // The festival cyclist rides laps of a short oval in the pedestrian plaza.
  // Both rims roll the same distance. The cranks are fixed to the front hub.
  private makeOrdinary() {
    const body = new Group();
    this.actors.add(body);
    const metal = 0x243644,
      tyre = 0x36291f,
      skin = 0xc87b49,
      vest = 0xc63b32,
      cotton = 0xffeed4;
    const wheels = [
      { r: 0.635, z: 0 },
      { r: 0.203, z: 0.872 },
    ].map(({ r, z }) => {
      const hub = new Group();
      hub.position.set(0, r, z);
      body.add(hub);
      this.pose(hub, tyre, 0, 0, 0, r, r, r, this.rim).rotation.y = Math.PI / 2;
      const spokes = z === 0 ? 20 : 10;
      for (let i = 0; i < spokes; i++)
        this.pose(hub, i === 0 ? 0xf5cf84 : 0x998774, 0, 0, 0, 0.007, r, 0.006).rotation.x =
          (i * Math.PI) / spokes;
      this.pose(hub, metal, 0, 0, 0, 0.125, 0.044, 0.044);
      return { hub, r };
    });
    const stay = (ay: number, az: number, by: number, bz: number, x = 0, r = 0.021, c = metal) => {
      const link = this.pose(body, c, x, 0, 0, r, 1, r);
      this.segment(link, ay, az, by, bz);
      return link;
    };
    for (const side of [-1, 1]) {
      const x = 0.066 * side;
      stay(0.635, 0, 1.29, -0.028, x);
      stay(1.31, 0.107, 1.194, 0.496, x);
      stay(1.194, 0.496, 0.926, 0.713, x);
      stay(0.926, 0.713, 0.202, 0.872, x);
      stay(0.322, 0.845, 0.322, 0.97, x);
    }
    stay(1.3, 0.11, 1.56, -0.112);
    this.pose(body, metal, 0, 1.56, -0.112, 0.63, 0.036, 0.039, this.box);
    this.pose(body, 0x6e3c24, 0, 1.34, 0.132, 0.113, 0.046, 0.159);
    this.pose(body, 0x203246, 0, 1.435, 0.118, 0.167, 0.119, 0.127);
    this.pose(body, vest, 0, 1.696, 0.074, 0.173, 0.281, 0.126).rotation.x = -0.18;
    this.pose(body, cotton, 0, 1.863, -0.031, 0.151, 0.081, 0.071);
    this.pose(body, skin, 0, 2.031, -0.011, 0.118, 0.157, 0.12);
    this.pose(body, 0x562f21, 0, 2.066, 0.04, 0.125, 0.137, 0.117);
    this.pose(body, skin, 0, 2.026, -0.129, 0.032, 0.037, 0.028);
    this.pose(body, 0x41221a, 0, 1.98, -0.122, 0.067, 0.02, 0.014);
    this.pose(body, 0xe3af53, 0, 2.132, -0.012, 0.221, 0.024, 0.201);
    this.pose(body, 0xf5c467, 0, 2.193, -0.012, 0.147, 0.094, 0.134);
    this.pose(body, 0xaf2925, 0, 2.172, -0.012, 0.154, 0.032, 0.139);
    for (const side of [-1, 1]) {
      this.pose(body, 0x231a1e, side * 0.059, 2.064, -0.117, 0.018, 0.015, 0.017);
      this.pose(body, 0x292830, side * 0.044, 1.904, -0.09, 0.046, 0.034, 0.035);
      stay(1.837, 0.034, 1.662, 0.103, side * 0.18, 0.064, cotton).rotation.z = side * 0.27;
      stay(1.667, 0.103, 1.561, -0.112, side * 0.232, 0.056, cotton);
      this.pose(body, skin, side * 0.235, 1.56, -0.112, 0.052, 0.049, 0.051);
    }
    const legs = [-1, 1].map((sign) => {
      const x = sign * 0.145;
      const rod = this.pose(body, metal, x, 0, 0, 0.018, 1, 0.018);
      const pedal = this.pose(body, 0xc39052, x, 0, 0, 0.136, 0.024, 0.071, this.box);
      const shoe = this.pose(body, tyre, x, 0, 0, 0.056, 0.046, 0.126);
      const thigh = this.pose(body, metal, x, 0, 0, 0.084, 1, 0.081);
      const shin = this.pose(body, 0x3f5166, x, 0, 0, 0.059, 1, 0.06);
      return { sign, rod, pedal, shoe, thigh, shin };
    });
    this.pose(body, 0x65584d, 0, 0.008, 0.38, 0.112, 0.009, 1.02);
    return { body, wheels, legs };
  }

  private parade(d: number, t: number) {
    const { body, legs, wheels } = this.ordinary;
    body.visible = d < 263 || d > lap - 90;
    this.readings.pedalHeight = null;
    if (!body.visible) return;
    const radius = 3.2,
      length = 44,
      side = length + Math.PI * radius;
    const travel = (t - 30) * 2.95;
    const phase = (((travel + 18) % (side * 2)) + side * 2) % (side * 2);
    const along = phase % side;
    const turn = Math.max(0, (along - length) / radius),
      out = phase < side;
    const yaw = turn + (out ? 0 : Math.PI);
    const s =
      96 + (out ? 1 : -1) * (Math.min(along, length) - length * 0.5 + radius * Math.sin(turn));
    const p = this.course.place(s, 11.88 - radius * Math.cos(yaw), this.roadPoint);
    body.position.set(p.x, p.y + 0.23, p.z);
    body.rotation.y = p.heading - yaw;
    body.rotation.z = turn > 0 ? -0.156 * Math.sin(turn) : 0;
    for (const { hub, r } of wheels) hub.rotation.x = -travel / r;
    const angle = wheels[0]!.hub.rotation.x;
    for (const { sign, rod, pedal, shoe, thigh, shin } of legs) {
      const y = 0.635 + 0.123 * sign * Math.cos(angle),
        z = 0.123 * sign * Math.sin(angle);
      this.segment(rod, 0.635, 0, y, z);
      pedal.position.setY(y).setZ(z);
      shoe.position.setY(y + 0.048).setZ(z - 0.023);
      // Solve the knee at the forward intersection of equal leg segments.
      const ay = y + 0.087,
        az = z + 0.023,
        dy = ay - 1.43,
        dz = az - 0.122;
      const span = Math.hypot(dy, dz),
        h = Math.sqrt(Math.max(0, 0.449 ** 2 - span * span * 0.25)) / span;
      const ky = 1.43 + dy * 0.5 + dz * h,
        kz = 0.122 + dz * 0.5 - dy * h;
      this.segment(thigh, 1.43, 0.122, ky, kz);
      this.segment(shin, ky, kz, ay, az);
      if (sign > 0) this.readings.pedalHeight = pedal.position.y;
    }
  }
  private makeViolinist() {
    const body = new Group();
    this.actors.add(body);
    const skin = 0x935430,
      wool = 0x357883,
      navy = 0x302f47,
      amber = 0xc16122;
    for (const i of [-1, 1]) {
      const x = i * 0.135;
      this.pose(body, navy, x, 0.461, 0.019 * i, 0.099, 0.469, 0.095);
      this.pose(body, 0x493630, x, 0.067, -0.061 + 0.019 * i, 0.079, 0.061, 0.164);
      this.pose(body, 0x201e2e, i * 1.07, 0.251, 0, 0.37, 0.502, 0.32, this.box);
      this.pose(body, 0x51495a, i * 1.07, 0.235, -0.167, 0.142, 0.142, 0.023);
    }
    this.pose(body, wool, 0, 1.119, 0, 0.231, 0.384, 0.161);
    this.pose(body, navy, 0, 0.868, 0.009, 0.226, 0.168, 0.14);
    this.pose(body, 0xe7af43, 0, 1.405, -0.043, 0.173, 0.096, 0.139);
    this.pose(body, skin, 0, 1.607, -0.04, 0.14, 0.188, 0.145).rotation.z = 0.21;
    this.pose(body, 0x261813, 0.014, 1.709, 0.014, 0.16, 0.142, 0.163);
    this.pose(body, 0x261813, 0.083, 1.737, 0.159, 0.123, 0.119, 0.114);
    this.pose(body, skin, -0.042, 1.593, -0.18, 0.03, 0.044, 0.029);
    for (const side of [-1, 1]) {
      this.pose(body, 0x2b1620, side * 0.062 - 0.034, 1.629, -0.168, 0.017, 0.014, 0.017);
    }
    this.pose(body, navy, 0, 0.067, -0.795, 0.57, 0.061, 0.223);
    this.pose(body, 0xb84633, 0, 0.111, -0.803, 0.51, 0.036, 0.186);
    this.pose(body, navy, 0, 0.218, -0.61, 0.57, 0.21, 0.048).rotation.x = 0.39;
    for (let i = 0; i < 6; i++)
      this.pose(
        body,
        0xeac569,
        (i - 2.5) * 0.103,
        0.15,
        -0.79 + 0.064 * Math.sin(i * 41),
        0.029,
        0.01,
        0.029,
      );
    const instrument = new Group();
    instrument.position.set(-0.085, 1.443, -0.138);
    instrument.rotation.y = 0.83;
    body.add(instrument);
    this.pose(instrument, amber, 0, 0, -0.058, 0.124, 0.051, 0.107);
    this.pose(instrument, amber, 0, 0, -0.165, 0.07, 0.043, 0.124);
    this.pose(instrument, amber, 0, 0, -0.251, 0.103, 0.046, 0.091);
    this.pose(instrument, 0x402424, 0, 0.049, -0.382, 0.049, 0.023, 0.375, this.box);
    this.pose(instrument, amber, 0, 0.056, -0.575, 0.032, 0.034, 0.044);
    this.pose(instrument, 0xe6b370, 0, 0.064, -0.132, 0.075, 0.042, 0.013, this.box);
    this.pose(instrument, skin, 0, 0.012, -0.466, 0.061, 0.072, 0.052);
    const arm = (c: number) => this.pose(body, c, 0, 0, 0, 0.063, 1, 0.063);
    this.connect(arm(wool), -0.169, 1.302, 0, -0.3, 1.094, -0.233);
    this.connect(arm(wool), -0.3, 1.094, -0.233, -0.429, 1.454, -0.455);
    const bow = new Group();
    instrument.add(bow);
    this.pose(bow, 0x71351a, -0.29, 0.015, 0, 0.781, 0.016, 0.015, this.box);
    this.pose(bow, 0xf4e3be, -0.29, -0.004, 0, 0.765, 0.008, 0.01, this.box);
    this.pose(bow, skin, 0, 0, 0, 0.065, 0.052, 0.05);
    this.pose(body, 0x675845, 0, 0.004, -0.06, 0.364, 0.009, 0.251);
    return { body, bow, upper: arm(wool), fore: arm(wool) };
  }

  private connect(link: Group, x: number, y: number, z: number, u: number, v: number, w: number) {
    this.axis.set(u - x, v - y, w - z);
    link.scale.y = this.axis.length() * 0.5 + 0.023;
    link.position.set((x + u) * 0.5, (y + v) * 0.5, (z + w) * 0.5);
    link.quaternion.setFromUnitVectors(this.up, this.axis.normalize());
  }

  private recital(d: number, time: number) {
    const { body, bow, upper, fore } = this.player;
    body.visible = Math.abs(d - 530) < 115;
    this.readings.bowPosition = null;
    if (!body.visible) return;
    // Draw across the strings, leaving the bridge fixed against the shoulder.
    const stroke = 0.323 + 0.222 * Math.sin(time * 4.6 + 0.47 * Math.sin(time * 2.3));
    bow.rotation.z = 0.068 * Math.sin(time * 2.3);
    bow.position.set(stroke, 0.077 + stroke * Math.tan(bow.rotation.z), -0.178);
    this.readings.bowPosition = bow.position.x;
    const x = -0.085 + stroke * Math.cos(0.83) - 0.178 * Math.sin(0.83);
    const z = -0.138 - stroke * Math.sin(0.83) - 0.178 * Math.cos(0.83);
    // Solve the free elbow on the circle between shoulder and grip.
    // Project a relaxed, outward elbow direction onto the plane of that circle.
    const dx = x - 0.176,
      dy = 1.443 + bow.position.y - 1.323,
      dz = z;
    const square = dx * dx + dy * dy + dz * dz;
    const dot = (0.95 * dx - 0.47 * dy) / square;
    const px = 0.95 - dot * dx,
      py = -0.47 - dot * dy,
      pz = -dot * dz;
    const offset = Math.sqrt(Math.max(0, 0.358 ** 2 - square * 0.25)) / Math.hypot(px, py, pz);
    const ex = 0.176 + dx * 0.5 + px * offset,
      ey = 1.323 + dy * 0.5 + py * offset,
      ez = dz * 0.5 + pz * offset;
    this.connect(upper, 0.176, 1.323, 0, ex, ey, ez);
    this.connect(fore, ex, ey, ez, x, 1.443 + bow.position.y, z);
  }
  private hangColours(side: number) {
    const cloth = new Group();
    this.actors.add(cloth);
    this.place(cloth, 105, 45);
    const strips: Group[] = [];
    for (let i = 0; i < 24; i++) {
      const color = i < 8 ? 0x157348 : i < 16 ? 0xfff8ea : 0xd53427;
      const strip = this.pose(cloth, color, -17, 18.39, -side * 33.4, 0.095, 3.42, 0.272, this.box);
      strips.push(strip);
    }
    return { cloth, strips, side };
  }

  private tricolours(d: number, t: number) {
    this.readings.tricolourTip = null;
    for (const { cloth, strips, side } of this.coloursAtGate) {
      cloth.visible = d < 340 || d > lap - 144;
      if (!cloth.visible) continue;
      let u = -17,
        v = -side * 33.4;
      for (const [i, strip] of strips.entries()) {
        const s = (i + 0.5) / 24;
        const yaw = 0.19 + 0.81 * s * Math.sin(8 * s - 3.24 * t + side) + 0.24 * Math.sin(t * 2.12);
        const dx = 0.253 * Math.sin(yaw),
          dz = 0.253 * Math.cos(yaw);
        strip.rotation.y = yaw;
        strip.position.set(
          u + 0.5 * dx,
          18.25 + s * (0.24 * Math.sin(7 * s - 2.53 * t) - 0.38),
          v + 0.5 * dz,
        );
        u += dx;
        v += dz;
      }
      this.readings.tricolourTip = strips[23]!.position.x;
    }
  }
  // Keep the flock in one dynamic mesh. Each bird has a body and two
  // independently lifted triangles, with a travelling compression wave.
  private readonly flights = new BufferAttribute(new Float32Array(435 * 27), 3).setUsage(
    DynamicDrawUsage,
  );
  private readonly flock = new Mesh(
    new BufferGeometry().setAttribute('position', this.flights),
    this.colour(0x302836),
  );

  private murmuration(d: number, t: number) {
    const flock = this.flock;
    flock.visible = Math.abs(d - 910) < 245;
    this.readings.flockHeight = null;
    if (!flock.visible) return;
    flock.position.set(
      1004 + 21 * Math.sin(t * 0.21),
      56 + 4.8 * Math.sin(t * 0.43),
      -17 - 17 * Math.cos(t * 0.21),
    );
    this.readings.flockHeight = flock.position.y;

    const points = this.flights;
    for (let i = 0, j = 0; i < points.count / 9; i++) {
      const a = i * 2.39996;
      const u = (((i * 0.77937) % 1) - 0.5) * 2;
      const phase = t * 1.27 - 3.5 * u;
      const radius = Math.sqrt(1 - u * u) * (4.2 + 1.78 * Math.sin(phase));
      const x = 7 * Math.sin(phase * 0.6) + 4 * Math.sin(4 * a);
      const y = 6.3 * Math.cos(phase) + radius * Math.cos(a);
      const z = 32 * u + radius * Math.sin(a);
      const bank = Math.sin(t * 2.43 + u * 4.83) * 0.46;
      const span = 0.53 + 0.08 * Math.sin(7 * a);
      const stroke = Math.sin(t * (32 + Math.cos(a) * 5) + 3 * a) * span * 0.76;
      points.setXYZ(j++, x, y, z - 0.21);
      points.setXYZ(j++, x - 0.083, y, z + 0.17);
      points.setXYZ(j++, x + 0.083, y, z + 0.17);
      for (let sign = -1; sign <= 1; sign += 2) {
        points.setXYZ(j++, x, y, z - 0.11);
        points.setXYZ(j++, x + sign * span, y + stroke + sign * bank * span, z + 0.14);
        points.setXYZ(j++, x, y, z + 0.08);
      }
    }
    points.needsUpdate = true;
  }

  private makeGuide(d: number, tint: number) {
    const g = new Group();
    this.actors.add(g);
    this.place(g, d, -10);
    g.rotation.y -= 2.17;
    const navy = 0x242741,
      skin = 0xedac73;
    for (let sign = -1; sign <= 1; sign += 2) {
      this.pose(g, navy, 0.123 * sign, 0.49, 0.048 * sign, 0.105, 0.48, 0.096);
      this.pose(g, 0x563237, 0.123 * sign, 0.074, 0.048 * sign - 0.054, 0.093, 0.069, 0.17);
      this.pose(g, skin, 0.061 * sign, 1.624, -0.138, 0.034, 0.016, 0.017);
      this.pose(g, 0x181625, 0.059 * sign, 1.624, -0.146, 0.04, 0.032, 0.021);
    }
    this.pose(g, 0x82635c, 0, 0.04, 0.012, 0.33, 0.016, 0.21);
    this.pose(g, navy, 0, 0.894, 0, 0.23, 0.194, 0.17);
    this.pose(g, 0xfbe0b4, 0, 1.195, 0, 0.245, 0.349, 0.162);
    this.pose(g, tint, 0, 1.392, 0, 0.249, 0.078, 0.18);
    this.pose(g, tint, 0.119, 1.215, -0.132, 0.051, 0.17, 0.031).rotation.z = 0.2;
    this.pose(g, skin, 0, 1.606, -0.018, 0.146, 0.189, 0.136);
    this.pose(g, 0x522f2b, 0, 1.681, 0.034, 0.163, 0.143, 0.153);
    this.pose(g, skin, 0, 1.59, -0.156, 0.029, 0.038, 0.032);
    this.pose(g, 0xefbb5a, 0, 1.748, 0, 0.246, 0.024, 0.277);
    this.pose(g, 0xdc9f42, 0, 1.77, 0, 0.155, 0.118, 0.176);
    // Raise the entire arm about the shoulder so the fingertip always
    // stays joined to the sleeve. The other hand grips the parasol pivot.
    const arm = new Group();
    g.add(arm);
    arm.position.set(0.186, 1.327, 0);
    this.pose(arm, 0xfbe0b4, 0.139, 0, 0, 0.217, 0.081, 0.079);
    this.pose(arm, skin, 0.427, 0, 0, 0.174, 0.053, 0.049);
    this.pose(arm, skin, 0.612, 0, 0, 0.079, 0.064, 0.051);
    const finger = this.pose(arm, skin, 0.696, 0.038, 0, 0.078, 0.019, 0.018);

    this.pose(g, 0xfbe0b4, -0.251, 1.228, -0.004, 0.088, 0.205, 0.077).rotation.z = -0.24;
    this.pose(g, skin, -0.314, 1.135, -0.147, 0.059, 0.063, 0.196).rotation.x = 0.44;
    this.pose(g, skin, -0.326, 1.21, -0.317, 0.065, 0.077, 0.061);
    const parasol = new Group();
    parasol.position.set(-0.326, 1.21, -0.317);
    g.add(parasol);
    this.pose(parasol, 0x533246, 0, 0.42, 0, 0.017, 0.603, 0.017);
    this.pose(parasol, tint, 0, 1.034, 0, 1, 1, 1, this.canopy);
    this.pose(parasol, 0xeeb761, 0, 1.229, 0, 0.034, 0.066, 0.034);
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * i) / 6;
      this.pose(
        parasol,
        0xffd489,
        0.693 * Math.sin(a),
        0.856,
        0.693 * Math.cos(a),
        0.028,
        0.028,
        0.028,
      );
    }
    return { g, arm, finger, parasol, d };
  }

  private showRuins(d: number, time: number) {
    this.readings.guideHand = this.readings.guideUmbrella = null;
    for (const { g, arm, finger, parasol, d: station } of this.guides) {
      g.visible = Math.abs(d - station) < 110;
      if (!g.visible) continue;
      parasol.rotation.z = 0.22 + 0.16 * Math.sin(time * 0.9 + station);
      arm.rotation.z = -0.22 + 0.86 * Math.sin(time * 0.93 + 0.52);
      this.readings.guideUmbrella = parasol.rotation.z;
      this.readings.guideHand =
        arm.position.y +
        Math.sin(arm.rotation.z) * finger.position.x +
        Math.cos(arm.rotation.z) * finger.position.y;
    }
  }

  private colour(value: number) {
    let m = this.colours.get(value);
    if (!m) {
      m = new MeshBasicMaterial({ color: value, side: DoubleSide });
      this.colours.set(value, m);
    }
    return m;
  }
  private makePhotographer() {
    const body = new Group(),
      lens = new Group();
    this.actors.add(body);
    this.place(body, 1378, -8.84);
    body.rotation.y += 0.82;
    body.position.y += 0.03;
    body.add(lens);
    const skin = 0x955132,
      shirt = 0x278b91;
    for (let i = -1; i <= 1; i += 2) {
      this.pose(body, 0x26314b, i * 0.137, 0.495, i * 0.049, 0.093, 0.464, 0.103);
      this.pose(body, 0x413328, i * 0.137, 0.066, i * 0.049 - 0.061, 0.09, 0.067, 0.17);
      this.pose(lens, skin, i * 0.121, 0, 0, 0.043, 0.061, 0.056);
    }
    this.pose(body, shirt, 0, 1.147, 0, 0.246, 0.392, 0.174);
    this.pose(body, skin, 0, 1.628, -0.037, 0.154, 0.176, 0.153);
    this.pose(body, 0x2b242a, 0, 1.692, 0.025, 0.171, 0.163, 0.176);
    this.pose(body, 0xd44c29, 0, 1.749, 0.011, 0.171, 0.132, 0.188);
    this.pose(body, 0xac3119, 0, 1.767, -0.092, 0.15, 0.022, 0.219);
    this.pose(body, 0xa14c22, 0, 1.177, 0.171, 0.221, 0.321, 0.137);
    this.pose(body, 0x713426, 0, 1.059, 0.264, 0.165, 0.114, 0.076);
    this.pose(body, 0x60504c, 0, 0.034, 0.024, 0.369, 0.011, 0.22);
    this.pose(lens, 0x171628, 0, 0, 0, 0.213, 0.114, 0.025, this.box);
    this.pose(lens, 0x9fc8ee, 0, 0, 0.013, 0.187, 0.098, 0.005, this.box);
    this.pose(lens, 0x556685, 0.076, 0.033, -0.016, 0.013, 0.013, 0.006);
    const arms = [-1, 1].map((sign) => ({
      sign,
      upper: this.pose(body, shirt, 0, 0, 0, 0.081, 1, 0.083),
      lower: this.pose(body, skin, 0, 0, 0, 0.057, 1, 0.056),
    }));
    return { body, lens, arms };
  }

  private photograph(d: number, t: number) {
    const { body, lens, arms } = this.photographer;
    body.visible = Math.abs(d - 1378) < 185;
    this.readings.phoneLift = null;
    if (!body.visible) return;
    const high = 0.5 + 0.5 * Math.tanh(2.93 * Math.sin(t * 1.14));
    const y = 1.22 + 0.531 * high,
      z = -0.47 - 0.051 * high;
    lens.position.set(0, y, z);
    lens.rotation.x = 0.16 + 0.29 * high;
    this.readings.phoneLift = lens.position.y;
    // A fixed shoulder-to-hand span determines both elbow positions.
    for (const { sign, upper, lower } of arms) {
      const dy = y - 1.354,
        dx = 0.121 - 0.214,
        len = Math.hypot(dy, z);
      const bend = Math.sqrt(0.359 ** 2 - (dx * dx + len * len) * 0.25);
      const ex = sign * 0.1675,
        ey = 1.354 + dy * 0.5 + (bend * z) / len,
        ez = z * 0.5 - (bend * dy) / len;
      this.connect(upper, sign * 0.214, 1.354, 0, ex, ey, ez);
      this.connect(lower, ex, ey, ez, 0.121 * sign, y, z);
    }
  }

  // Parameterising an ellipse directly by time makes the traffic brake
  // at the ends. Invert a table of arc lengths to maintain constant speed.
  private serviceLane(side: number) {
    const body = new Group(),
      chassis = new Group();
    this.actors.add(body);
    body.add(chassis);
    const a = 14.5 + side * 1.88,
      b = 34.5 + side * 1.88;
    const lengths = [0],
      step = Math.PI / 128;
    let distance = 0;
    for (let i = 0; i < 256; i++) {
      const phase = step * (i + 0.5);
      distance += step * Math.hypot(a * Math.sin(phase), b * Math.cos(phase));
      lengths.push(distance);
    }
    const wheels: { hub: Group; tyre: Group; radius: number; front: boolean }[] = [];
    const wheel = (x: number, z: number, r: number) => {
      const hub = new Group(),
        tyre = new Group();
      chassis.add(hub);
      hub.add(tyre);
      hub.position.set(x, r, z);
      this.pose(tyre, 0x242228, 0, 0, 0, r, r, r, this.rubber).rotation.y = Math.PI / 2;
      this.pose(tyre, 0x677079, 0, 0, 0, r * 0.244, r * 0.696, r * 0.696);
      for (let sign = -1; sign <= 1; sign += 2) {
        this.pose(tyre, 0xc2bba7, sign * r * 0.241, 0, 0, r * 0.051, r * 0.507, r * 0.507);
        for (let j = 0; j < 3; j++)
          this.pose(
            tyre,
            0xefe9de,
            sign * r * 0.291,
            0,
            0,
            0.019,
            r * 1.01,
            r * 0.116,
            this.box,
          ).rotation.x = (j * Math.PI) / 3;
      }
      wheels.push({ hub, tyre, radius: r, front: z < 0 });
    };
    return { body, chassis, a, b, lengths, distance, step, wheels, wheel };
  }

  private makeScooter() {
    const lane = this.serviceLane(1);
    const v = lane.chassis;
    const scarlet = 0xc72d1b,
      wine = 0x952016,
      navy = 0x28314e;
    const chrome = 0xcacdd2,
      leather = 0x442821,
      skin = 0xc98657;
    lane.wheel(0, -0.589, 0.253);
    lane.wheel(0, 0.589, 0.253);
    this.pose(v, scarlet, 0, 0.33, -0.124, 0.488, 0.094, 0.918, this.box);
    this.pose(v, scarlet, 0, 0.52, 0.391, 0.343, 0.315, 0.49);
    this.pose(v, scarlet, 0, 0.75, -0.429, 0.309, 0.439, 0.151);
    this.pose(v, scarlet, 0, 0.459, -0.601, 0.168, 0.116, 0.285);
    this.pose(v, chrome, 0, 0.873, -0.523, 0.049, 0.338, 0.054);
    this.pose(v, scarlet, 0, 1.14, -0.504, 0.139, 0.147, 0.153);
    this.pose(v, chrome, 0, 1.14, -0.616, 0.122, 0.121, 0.056);
    this.pose(v, 0xffedb4, 0, 1.14, -0.653, 0.099, 0.098, 0.033);
    this.pose(v, leather, 0, 0.84, 0.312, 0.236, 0.083, 0.389);
    this.pose(v, 0xff4422, 0, 0.638, 0.844, 0.098, 0.066, 0.051);
    this.pose(v, chrome, 0, 0.74, 0.68, 0.48, 0.028, 0.254, this.box);
    this.pose(v, 0x211f24, 0, 0.99, 0.786, 0.238, 0.235, 0.096);
    this.pose(v, chrome, 0, 0.99, 0.87, 0.174, 0.174, 0.049);
    this.pose(v, chrome, 0, 1.114, -0.416, 0.747, 0.038, 0.046, this.box);
    // The rider and grips tilt with the bodywork. Both feet are planted
    // on the running board. The steering joint carries the front wheel.
    for (let sign = -1; sign <= 1; sign += 2) {
      const x = sign * 0.192,
        u = sign * 0.317;
      this.pose(v, wine, sign * 0.251, 0.525, 0.432, 0.142, 0.175, 0.335);
      this.pose(v, chrome, sign * 0.334, 0.526, 0.438, 0.06, 0.056, 0.226);
      const link = (c: number, r: number) => this.pose(v, c, 0, 0, 0, r, 1, r);
      this.connect(link(chrome, 0.022), u, 1.114, -0.423, sign * 0.401, 1.375, -0.45);
      this.pose(v, chrome, sign * 0.403, 1.405, -0.454, 0.071, 0.074, 0.023);
      this.pose(v, leather, u, 1.114, -0.416, 0.103, 0.037, 0.047);
      this.pose(v, skin, u, 1.124, -0.416, 0.071, 0.064, 0.072);
      this.connect(link(0xad4c23, 0.088), x, 1.313, 0.046, sign * 0.289, 1.132, -0.168);
      this.connect(link(0xb05a2c, 0.076), sign * 0.289, 1.132, -0.168, u, 1.125, -0.412);
      this.connect(link(navy, 0.109), x, 0.921, 0.134, x, 0.788, -0.21);
      this.connect(link(navy, 0.097), x, 0.788, -0.21, x, 0.477, -0.132);
      this.pose(v, leather, x, 0.432, -0.186, 0.076, 0.066, 0.145);
    }
    this.pose(v, navy, 0, 0.942, 0.158, 0.222, 0.142, 0.166);
    this.pose(v, 0xb15627, 0, 1.178, 0.091, 0.234, 0.318, 0.174).rotation.x = -0.215;
    this.pose(v, 0xf7ca48, 0, 1.417, 0.022, 0.169, 0.084, 0.176);
    this.pose(v, skin, 0, 1.587, -0.018, 0.149, 0.187, 0.153);
    this.pose(v, 0xf9e6bf, 0, 1.684, -0.019, 0.176, 0.151, 0.174);
    this.pose(v, 0x1a212b, 0, 1.624, -0.149, 0.154, 0.061, 0.043);
    this.pose(v, 0xf7dfbf, 0, 1.786, -0.014, 0.078, 0.051, 0.129);
    return lane;
  }

  private makeTaxi() {
    const lane = this.serviceLane(-1),
      car = lane.chassis;
    const cream = 0xf7eee1,
      glass = 0x36465b,
      trim = 0x151f29;
    const box = (c: number, x: number, y: number, z: number, w: number, h: number, d: number) =>
      this.pose(car, c, x, y, z, w, h, d, this.box);
    box(cream, 0, 0.699, 0, 1.75, 0.637, 4.3);
    box(cream, 0, 0.964, 0.018, 1.83, 0.154, 4.16);
    box(glass, 0, 1.256, 0.169, 1.635, 0.492, 2.27);
    box(cream, 0, 1.541, 0.153, 1.74, 0.102, 2.321);
    box(0xffde82, 0, 1.674, 0.011, 0.53, 0.18, 0.21);
    box(trim, 0, 1.648, -0.1, 0.37, 0.058, 0.021);
    box(glass, 0, 1.247, -1.079, 1.6, 0.552, 0.307).rotation.x = 0.569;
    box(trim, 0, 0.714, -2.153, 0.88, 0.207, 0.052);
    box(0xfbecc0, 0, 0.551, -2.176, 0.472, 0.116, 0.024);
    box(trim, 0, 0.719, 2.153, 0.62, 0.17, 0.052);
    for (let side = -1; side <= 1; side += 2) {
      for (const z of [-1.316, 1.293]) lane.wheel(side * 0.847, z, 0.34);
      for (const z of [-0.963, 0.22, 1.25]) box(cream, side * 0.826, 1.256, z, 0.057, 0.549, 0.101);
      for (const z of [0.053, 1.057]) box(trim, side * 0.879, 0.875, z, 0.02, 0.041, 0.146);
      box(cream, side * 0.792, 1.249, -1.212, 0.061, 0.676, 0.08).rotation.x = 0.57;
      box(cream, side * 0.942, 1.158, -0.884, 0.253, 0.104, 0.122);
      box(trim, side * 0.878, 0.684, 0, 0.04, 0.065, 3.973);
      box(0xffe6a2, side * 0.667, 0.821, -2.161, 0.387, 0.144, 0.067);
      box(0xcc3425, side * 0.68, 0.816, 2.164, 0.372, 0.178, 0.073);
    }
    return lane;
  }

  private traffic(d: number, t: number) {
    this.readings.scooterBank = this.readings.vespaTravel = this.readings.taxiTravel = null;
    for (const lane of this.trafficLanes) {
      const { body, chassis, lengths, distance, a, b, step } = lane;
      body.visible = Math.abs(d - 2210) < 243;
      if (!body.visible) continue;
      const scooter = lane === this.trafficLanes[0];
      const speed = scooter ? 4.8 : -4.25;
      const initial = scooter ? 0.586 : 0.147;
      const s = (distance * initial + t * speed) % distance;
      const travel = s < 0 ? s + distance : s;
      let lo = 0,
        hi = 256;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (lengths[mid]! <= travel) lo = mid;
        else hi = mid;
      }
      const phi = step * (lo + (travel - lengths[lo]!) / (lengths[hi]! - lengths[lo]!));
      const sin = Math.sin(phi),
        cos = Math.cos(phi),
        z = 929 + b * sin;
      const dx = -a * sin,
        dz = b * cos,
        len = Math.hypot(dx, dz),
        sign = Math.sign(speed);
      const curvature = (a * b) / (len * len * len);
      body.position.set(1575 + a * cos, 32.51 + 0.017 * (z - 929), z);
      body.rotation.set(
        Math.atan((0.017 * sign * dz) / len),
        Math.atan2(-sign * dx, -sign * dz),
        0,
        'YXZ',
      );
      chassis.rotation.z = scooter ? -Math.atan((speed * speed * curvature) / 9.81) : 0;
      for (const { hub, tyre, radius, front } of lane.wheels) {
        hub.rotation.y = front ? -sign * Math.atan((scooter ? 1.178 : 2.609) * curvature) : 0;
        tyre.rotation.x = (-Math.abs(speed) * t) / radius;
      }
      if (scooter) {
        this.readings.scooterBank = chassis.rotation.z;
        this.readings.vespaTravel = z;
      } else this.readings.taxiTravel = z;
    }
  }

  private place(group: Group, d: number, lane: number) {
    const p = this.course.place(d, lane, this.roadPoint);
    group.position.set(p.x, p.y + 0.2, p.z);
    group.rotation.y = p.heading;
  }
  private constructor(
    private readonly course: Course,
    private readonly textures: Texture[],
  ) {
    Object.values(this.materials).forEach((m, i) => {
      const t = textures[i]!;
      t.colorSpace = SRGBColorSpace;
      t.flipY = false;
      if (i < 3) {
        t.wrapS = t.wrapT = RepeatWrapping;
        t.anisotropy = 4;
      }
      m.map = t;
    });
    this.materials.RomanWalkers.alphaTest = 0.76;
    this.materials.RomanWalkers.color.setHex(0xdabea0);
    this.guides = [this.makeGuide(1169, 0xd1205d), this.makeGuide(1380, 0x337bd4)];
    this.flock.frustumCulled = false;
    this.root.add(this.flock);
    this.photographer = this.makePhotographer();
    this.trafficLanes = [this.makeScooter(), this.makeTaxi()];
    this.coloursAtGate = [this.hangColours(-1), this.hangColours(1)];
    this.place(this.player.body, 529, -9.68);
    this.player.body.position.y += 0.03;
    this.player.body.rotation.y -= 2.08;
    this.batchParts();
    this.update(0, 0);
  }
  update(metres: number, time: number) {
    this.readings.romeStation = metres;
    const d = ((metres % lap) + lap) % lap;
    this.tricolours(d, time);
    this.parade(d, time);
    this.recital(d, time);
    this.showRuins(d, time);
    this.murmuration(d, time);
    this.photograph(d, time);
    this.traffic(d, time);
    this.drawVisitors();
  }
  sightline(metres: number, camera: Vector3, ahead: CoursePlace) {
    const d = ((metres % lap) + lap) % lap;
    const v = views.find((row) => Math.abs(d - row[0]) < 53);
    if (!v) return;

    const r = this.course.place(metres, 0, this.roadPoint),
      t = this.course.place(v[1], v[2], this.sight);
    // Use world coordinates on both approaches to the amphitheatre.
    if (v[0] === 910 || v[0] === colosseumBend) {
      t.x = v[0] === colosseumBend ? 1218 : 1190;
      t.z = v[0] === colosseumBend ? -47 : -76;
      t.y = 24;
    }
    // Let the point of interest track forward on exit. A fixed point on a
    // tight bend otherwise whips round the cyclist as the bearing crosses 90°.
    const past = Math.max(0, d - v[0]);
    const carry = (past * past) / (past + 2.5);
    t.x -= Math.sin(r.heading) * carry;
    t.z -= Math.cos(r.heading) * carry;
    const u = Math.min(1, (53 - Math.abs(d - v[0])) / 38, Math.max(0, 1 - past / 48));
    const f = u * u * (3 - 2 * u);
    aimAtLandmark(camera, ahead, r, t, f, v[3], 2.21, 5.4, 16);
  }
  report() {
    return this.readings;
  }
  dispose() {
    this.root.clear();
    for (const item of [
      this.paint,
      this.rim,
      ...this.batches.map((b) => b.mesh),
      this.box,
      this.oval,
      this.canopy,
      this.flock.geometry,
      this.rubber,
      ...this.colours.values(),
      ...Object.values(this.materials),
      ...this.textures,
    ])
      item.dispose();
  }
}
