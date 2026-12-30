import { aimAtLandmark } from './road-view';
import {
  BoxGeometry,
  DynamicDrawUsage,
  CylinderGeometry,
  MeshLambertMaterial,
  SphereGeometry,
  type BufferGeometry,
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  Object3D,
  PlaneGeometry,
  SRGBColorSpace,
  RepeatWrapping,
  TextureLoader,
  TorusGeometry,
  type Texture,
  Vector3,
} from 'three/webgpu';
import {
  cameraPosition,
  modelScale,
  mix,
  positionLocal,
  positionWorld,
  sin,
  smoothstep,
  uniform,
  uv,
  vec3,
} from 'three/tsl';
import type { Course, CoursePlace } from './course';

const ASSETS = [
  'fan-palm',
  'leaning-palm',
  'paired-palms',
  'harbor',
  'trail',
  'skater',
  'cruiser',
  'surfer',
  'sand',
  'paving',
  'apartments',
  'hut',
] as const;
const printed = () => new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.4 });
const station = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });

// Metres seaward of the route, shared with the sand profile in santamonica.py.
const shore = (d: number) =>
  41 + 11 * Math.sin(d / 277) - 18 * Math.exp(-(((d - 3260) / 145) ** 2));

const VIEWS = [
  [80, 110, -3.8, 1.45],
  [1860, 1882, -12, 3.3],
  [3210, 3238, -24, -0.326],
  [5060, 5092, 12.76, 4.175],
  [8490, 8754, -91, 21],
  [8712, 8770, -48, 8.1],
  [8800, 8830, 0, 5.12],
];

export class PacificPark {
  readonly root = new Group();
  readonly materials = {
    FanPalm: printed(),
    LeaningPalm: printed(),
    PairedPalms: printed(),
    HarborSign: printed(),
    BeachApartments: printed(),
    TowerBoards: printed(),
    BeachSand: new MeshBasicMaterial({ side: DoubleSide, vertexColors: true }),
    BraudeConcrete: new MeshBasicMaterial({ side: DoubleSide }),
    TrailShield: printed(),
    PacificWater: new MeshBasicNodeMaterial({ side: DoubleSide }),
  };
  private readonly clock = uniform(0);
  private readonly paint = new MeshLambertMaterial();
  private readonly actors = new Group();
  private readonly parts: { shape: BufferGeometry; node: Group; tint: Color }[] = [];
  private readonly batches: {
    mesh: InstancedMesh;
    parts: { actor: Object3D; node: Group; tint: Color }[];
  }[] = [];
  private readonly box = new BoxGeometry();
  private readonly oval = new SphereGeometry(1, 10, 7);
  private readonly tire = new TorusGeometry(0.306, 0.034, 8, 24);
  private readonly wall = new TorusGeometry(0.281, 0.019, 7, 24);
  private readonly flag = new Group();
  private readonly cloth: Group[] = [];
  private readonly cruisers = [this.buildCruiser(), this.buildCruiser()];

  private readonly card = new PlaneGeometry(1, 1);
  private readonly rimGeometry = new TorusGeometry(1, 0.012, 5, 64);
  private readonly cream = new MeshBasicMaterial({ color: 0xfff8ea });
  private readonly blue = new MeshBasicMaterial({ color: 0x497088 });
  private readonly red = new MeshBasicMaterial({ color: 0xcb5046 });
  private readonly wheel = new Group();
  private readonly octagon = new CylinderGeometry(1, 1, 1, 8);
  private readonly cars = new Group();
  private readonly hanging = new Group();
  private readonly cabins = Array.from({ length: 20 }, (_, i) => this.buildCabin(i));
  private readonly chainage = [0];
  private readonly spokes = new InstancedMesh(this.box, this.cream, 40);
  private readonly train = Array.from({ length: 5 }, (_, i) => this.buildCar(i));
  private readonly dummy = new Object3D();
  private readonly rider = station();
  private readonly people = [printed(), printed(), printed()];
  private readonly racks: { d: number; base: Group; display: Group }[] = [];
  private readonly up = new Vector3(0, 1, 0);
  private readonly axis = new Vector3();
  private readonly skaters = [this.makeSkater(), this.makeSkater()];
  private readonly paddler = this.makeBoard();
  private readonly flock = [this.makeGull(), this.makeGull(), this.makeGull()];
  private readonly sampled = station();
  private readonly reads = {
    santamonicaStation: 0,
    crankAngle: 0,
    flagTip: 0,
    skaterStride: 0,
    heelHeight: 0,
    paddleDepth: 0,
    gondolaRise: 0,
    coasterTravel: 0,
    passengerHeight: 0,
    coasterBank: 0,
  };
  static async load(course: Course) {
    const loader = new TextureLoader();
    const results = await Promise.allSettled(
      ASSETS.map((n) => loader.loadAsync('courses/santamonica-' + n + '.webp')),
    );
    const textures = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const failure = results.find((r) => r.status === 'rejected');
    if (failure) {
      for (const texture of textures) texture.dispose();
      throw failure.reason;
    }
    return new PacificPark(course, textures);
  }
  private constructor(
    private readonly course: Course,
    private readonly textures: Texture[],
  ) {
    const park = course.file.pacificPark!;
    const faces = [
      this.materials.FanPalm,
      this.materials.LeaningPalm,
      this.materials.PairedPalms,
      this.materials.HarborSign,
      this.materials.TrailShield,
      ...this.people,
      this.materials.BeachSand,
      this.materials.BraudeConcrete,
      this.materials.BeachApartments,
      this.materials.TowerBoards,
    ];
    for (const [i, material] of faces.entries()) {
      const texture = textures[i]!;
      texture.colorSpace = SRGBColorSpace;
      texture.flipY = i >= 5 && i <= 7;
      if (i === 8 || i === 9) {
        texture.wrapS = texture.wrapT = RepeatWrapping;
        texture.anisotropy = 4;
      }
      material.map = texture;
    }
    // Only the first 49 metres of water have a dense wave grid. The same
    // phase anchors the board in the swell as the crests run up the beach.
    const x = uv().x,
      offshore = uv().y.oneMinus(),
      t = this.clock;
    const phase = offshore
      .mul(0.727)
      .add(t.mul(1.612))
      .add(sin(x.mul(0.144)).mul(0.775));
    const swell = sin(phase);
    const shallows = smoothstep(14, 36, offshore).oneMinus();
    const surge = smoothstep(-1, 3, offshore);
    const chop = sin(x.mul(2.11).add(offshore.mul(4.53)).add(t.mul(1.24))).add(
      sin(x.mul(5.32).sub(offshore.mul(1.749)).sub(t.mul(2.91))),
    );
    const cap = smoothstep(0.68, 0.97, swell.add(chop.mul(0.091)));
    const ripple = sin(x.mul(0.28).add(offshore.mul(2.84)).sub(t.mul(0.868)))
      .mul(0.026)
      .mul(smoothstep(33, 109, offshore).oneMinus());
    // Convert the lift in metres to the local units of each packed GLB mesh.
    this.materials.PacificWater.positionNode = positionLocal.add(
      vec3(0, swell.mul(0.138).add(cap.mul(0.146)).mul(shallows).mul(surge).div(modelScale.y), 0),
    );
    const depth = smoothstep(1, 65, offshore);
    const deep = mix(vec3(0.11, 0.47, 0.477), vec3(0.048, 0.196, 0.341), depth);
    const face = deep
      .add(vec3(0.04, 0.135, 0.114).mul(swell.mul(shallows)))
      .add(ripple)
      .add(chop.mul(0.011));
    const foam = cap.mul(0.905).add(chop.mul(0.029)).mul(shallows).max(surge.oneMinus().mul(0.87));
    const eye = positionWorld.sub(cameraPosition);
    const reflection = eye.xz.normalize().dot(vec3(...this.course.file.sun).xz.normalize());
    const glitter = smoothstep(0.958, 1, reflection)
      .mul(smoothstep(0.26, 1.86, chop.add(swell.mul(0.2))))
      .mul(0.573)
      .mul(smoothstep(38, 104, eye.length()).oneMinus());
    const blue = mix(face, vec3(1, 0.715, 0.348), glitter);
    this.materials.PacificWater.colorNode = mix(blue, vec3(0.932, 0.962, 0.937), foam);
    this.wheel.position.set(...park.wheelCentre);
    this.root.add(this.wheel);
    this.wheel.rotation.y = Math.PI / 2;
    for (const z of [-1.07, 1.07]) {
      const rim = new Mesh(this.rimGeometry, this.cream);
      rim.scale.setScalar(park.wheelRadius);
      rim.position.z = z;
      this.wheel.add(rim);
      const accent = new Mesh(this.rimGeometry, this.red);
      accent.position.z = z;
      accent.scale.setScalar(park.wheelRadius * 0.763);
      this.wheel.add(accent);
    }
    const hub = new Mesh(this.oval, this.blue);
    hub.scale.set(2.65, 2.65, 1.549);
    this.wheel.add(hub, this.spokes);
    this.spokes.frustumCulled = false;
    for (let i = 1; i < park.track.length; i++) {
      const a = park.track[i - 1]!,
        b = park.track[i]!;
      this.chainage.push(this.chainage[i - 1]! + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]));
    }
    this.hanging.position.copy(this.wheel.position);
    this.hanging.rotation.copy(this.wheel.rotation);
    this.cars.add(this.hanging);
    this.actors.add(this.cars);
    this.rentals();
    this.makeFlag();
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
      // Actors move between different sections of the beach. Cull each at its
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

  private buildCruiser() {
    const body = new Group();
    this.actors.add(body);
    const teal = 0x57cdbe,
      cream = 0xfff2ce,
      skin = 0xc48058,
      hair = 0x34231b,
      peach = 0xef664a,
      navy = 0x213349;
    const rod = (
      ay: number,
      az: number,
      by: number,
      bz: number,
      r: number,
      tint: number,
      x = 0,
    ) => {
      const part = this.part(body, tint, x, 0, 0, r, 1, r);
      this.segment(part, ay, az, by, bz);
      return part;
    };
    const wheels = [-0.584, 0.584].map((z) => {
      const hub = new Group();
      hub.position.set(0, 0.341, z);
      body.add(hub);
      for (const [surface, color] of [
        [this.tire, 0x443938],
        [this.wall, cream],
      ] as const) {
        const ring = this.part(hub, color, 0, 0, 0, 1, 1, 1, surface);
        ring.rotation.y = Math.PI / 2;
      }
      this.part(hub, navy, 0, 0, 0, 0.083, 0.05, 0.05);
      for (let i = 0; i < 6; i++)
        this.part(hub, i ? 0xa8baba : cream, 0, 0, 0, 0.006, 0.275, 0.006).rotation.x =
          (i * Math.PI) / 6;
      this.part(hub, 0xff8e27, 0, 0.186, 0, 0.012, 0.047, 0.016);
      return hub;
    });
    const crank = this.part(body, navy, 0, 0.31, 0, 0.062, 0.127, 0.127);
    rod(0.341, -0.584, 0.31, 0, 0.022, teal);
    rod(0.341, -0.584, 0.815, -0.164, 0.02, teal);
    rod(0.31, 0, 0.94, -0.214, 0.027, teal);
    rod(0.31, 0, 0.782, 0.405, 0.039, teal);
    rod(0.655, -0.11, 0.536, 0.129, 0.024, teal);
    rod(0.536, 0.129, 0.817, 0.395, 0.024, teal);
    rod(0.341, 0.584, 0.994, 0.31, 0.026, teal);
    rod(0.994, 0.31, 1.176, 0.287, 0.022, cream);
    this.part(body, cream, 0, 1.174, 0.287, 0.301, 0.019, 0.019);
    this.part(body, 0x7b462e, 0, 0.942, -0.182, 0.134, 0.041, 0.172);
    this.part(body, 0xc58747, 0, 0.937, 0.572, 0.398, 0.231, 0.306, this.box);
    for (const h of [0.842, 0.932, 1.043])
      this.part(body, 0xe6b06c, 0, h, 0.572, 0.412, 0.022, 0.324, this.box);
    this.part(body, peach, 0, 1.242, -0.119, 0.224, 0.319, 0.159).rotation.x = 0.27;
    this.part(body, navy, 0, 1.004, -0.197, 0.206, 0.143, 0.161);
    this.part(body, skin, 0, 1.601, -0.024, 0.115, 0.151, 0.121);
    this.part(body, hair, 0, 1.672, -0.062, 0.126, 0.132, 0.147);
    this.part(body, cream, 0, 1.732, -0.031, 0.147, 0.117, 0.157);
    this.part(body, teal, 0, 1.771, -0.026, 0.147, 0.068, 0.156);
    this.part(body, navy, 0, 1.633, 0.073, 0.127, 0.029, 0.037);
    this.part(body, skin, 0, 1.589, 0.093, 0.021, 0.028, 0.02);
    const legs = [-1, 1].map((sign) => {
      rod(1.408, -0.061, 1.202, 0.053, 0.065, skin, 0.222 * sign);
      rod(1.202, 0.053, 1.174, 0.25, 0.052, skin, 0.241 * sign);
      rod(1.408, -0.061, 1.294, 0.003, 0.076, peach, 0.212 * sign);
      rod(1.174, 0.292, 1.174, 0.181, 0.023, navy, 0.245 * sign);
      this.part(body, skin, 0.245 * sign, 1.175, 0.235, 0.046, 0.043, 0.053);
      const x = sign * 0.12;
      return {
        sign,
        arm: rod(0, 0, 0, 0, 0.016, cream, 0.08 * sign),
        pedal: this.part(body, navy, x, 0, 0, 0.11, 0.021, 0.102, this.box),
        thigh: rod(0, 0, 0, 0, 0.087, navy, x),
        shin: rod(0, 0, 0, 0, 0.061, skin, x),
        shoe: this.part(body, cream, x, 0, 0, 0.056, 0.045, 0.126),
      };
    });
    this.part(body, 0x7b6757, 0.043, 0.013, -0.012, 0.207, 0.008, 0.903);
    return { body, wheels, crank, legs };
  }

  private makeFlag() {
    this.actors.add(this.flag);
    const mast = this.course.place(1882, -12.035, this.sampled);
    this.flag.position.set(
      mast.x + 1.55 * Math.sin(mast.heading),
      mast.y + 7.069,
      mast.z + 1.55 * Math.cos(mast.heading),
    );
    this.flag.rotation.y = mast.heading;
    let parent = this.flag;
    for (let n = 0; n < 10; n++) {
      const seam = new Group();
      if (n) seam.position.z = 0.194;
      parent.add(seam);
      this.cloth.push(seam);
      for (let j = 0; j < 7; j++)
        this.part(
          seam,
          n < 4 && j < 4 ? 0x224384 : j % 2 ? 0xfff8df : 0xf73435,
          0,
          -0.078 - 0.151 * j,
          0.097,
          0.023,
          0.153,
          0.196,
          this.box,
        );
      if (n < 4)
        for (let j = 0; j < 3; j++)
          this.part(
            seam,
            0xfff8df,
            0,
            -0.09 - 0.193 * j - 0.044 * (n % 2),
            0.097,
            0.018,
            0.046,
            0.046,
          );
      parent = seam;
    }
  }

  private promenade(metres: number, time: number) {
    this.flag.visible = Math.abs(1882 - metres) < 205;
    if (this.flag.visible) {
      for (const [n, seam] of this.cloth.entries()) {
        seam.rotation.y = (n ? 0 : -0.387) + 0.154 * Math.sin(time * 4.65 - n * 0.839);
        seam.rotation.x = (n ? 0 : 0.168) + 0.0401 * Math.cos(time * 3.82 - n * 0.72);
      }
      this.reads.flagTip = this.cloth[9]!.rotation.y;
    }
    // Cycle traffic follows the seaward walk. Recycle only outside its visible span.
    const pace = 3.05,
      phase = 89.5 + pace * (30 - time),
      gap = 317;
    for (const [i, { body, wheels, crank, legs }] of this.cruisers.entries()) {
      const d = phase + gap * (Math.floor((metres - phase + 62) / gap) + i);
      body.visible = d >= -30 && d <= 8880 && d - metres < 260;
      if (!body.visible) continue;
      const p = this.course.place(d, -5.403, this.sampled);
      body.position.set(p.x, p.y - 0.031, p.z);
      body.rotation.y = p.heading;
      for (const w of wheels) w.rotation.x = (time * pace) / 0.341;
      crank.rotation.x = (time * pace) / 0.637;
      this.reads.crankAngle = crank.rotation.x;
      for (const { sign, arm, pedal, thigh, shin, shoe } of legs) {
        const y = 0.31 + 0.169 * sign * Math.cos(crank.rotation.x);
        const z = 0.169 * sign * Math.sin(crank.rotation.x);
        this.segment(arm, 0.31, 0, y, z);
        pedal.position.setY(y).setZ(z);
        shoe.position.setY(y + 0.056).setZ(z + 0.018);
        // Intersect equal-radius arcs from the hip and ankle. The knee bends forward.
        const ankleY = y + 0.084,
          ankleZ = z - 0.019,
          dy = ankleY - 1.009,
          dz = ankleZ + 0.175;
        const span = Math.hypot(dy, dz);
        const rise = Math.sqrt(Math.max(0, 0.438 ** 2 - (span * 0.5) ** 2)) / span;
        const ky = 1.009 + dy * 0.5 + rise * dz,
          kz = -0.175 + dz * 0.5 - rise * dy;
        this.segment(thigh, 1.009, -0.175, ky, kz);
        this.segment(shin, ky, kz, ankleY, ankleZ);
      }
    }
  }

  // Aim a link along its long axis between two moving joints.
  private link(node: Group, x: number, y: number, z: number, bx: number, by: number, bz: number) {
    const axis = this.axis.set(bx - x, by - y, bz - z);
    node.scale.y = 0.5 * axis.length() + 0.015;
    node.position.set((x + bx) / 2, (y + by) / 2, (z + bz) / 2);
    node.quaternion.setFromUnitVectors(this.up, axis.normalize());
  }

  private makeSkater() {
    const body = new Group(),
      torso = new Group();
    this.actors.add(body);
    body.add(torso);
    const skin = 0xbc7248,
      hair = 0x372018,
      tee = 0xffb521,
      shorts = 0x1f5b6e,
      boot = 0xfbefe1;
    this.part(torso, shorts, 0, 0.031, 0, 0.232, 0.136, 0.164);
    this.part(torso, tee, 0, 0.295, 0.032, 0.207, 0.278, 0.141);
    this.part(torso, boot, 0, 0.374, 0.033, 0.209, 0.028, 0.142);
    this.part(torso, skin, 0, 0.646, 0.058, 0.112, 0.152, 0.121);
    this.part(torso, hair, 0, 0.678, -0.011, 0.131, 0.156, 0.122);
    this.part(torso, hair, 0.018, 0.654, -0.174, 0.088, 0.076, 0.159);
    this.part(torso, 0x2b5a6f, 0, 0.728, 0.066, 0.149, 0.119, 0.152);
    this.part(torso, tee, 0, 0.771, 0.066, 0.15, 0.052, 0.161);
    this.part(torso, 0x392035, 0, 0.676, 0.163, 0.129, 0.038, 0.035);
    this.part(torso, skin, 0, 0.635, 0.176, 0.029, 0.031, 0.021);
    const shade = this.part(body, 0x82705c, 0, 0.009, -0.018, 0.253, 0.009, 0.389);
    const legs = [-1, 1].map((sign) => {
      const arm = new Group(),
        skate = new Group();
      torso.add(arm);
      arm.position.set(0.213 * sign, 0.453, 0.015);
      this.part(arm, skin, 0.046 * sign, -0.141, -0.016, 0.061, 0.167, 0.066);
      this.part(arm, tee, 0.037 * sign, -0.056, -0.012, 0.077, 0.103, 0.077);
      this.part(arm, skin, 0.069 * sign, -0.34, 0.075, 0.057, 0.158, 0.051).rotation.x = -0.703;
      this.part(arm, skin, 0.064 * sign, -0.44, 0.166, 0.044, 0.046, 0.059);
      body.add(skate);
      this.part(arm, shorts, 0.064 * sign, -0.259, -0.016, 0.056, 0.055, 0.067);
      this.part(skate, boot, 0, 0.208, -0.04, 0.051, 0.079, 0.052);
      this.part(skate, tee, 0, 0.26, -0.038, 0.054, 0.022, 0.053);
      this.part(skate, boot, 0, 0.131, -0.047, 0.067, 0.089, 0.083);
      this.part(skate, boot, 0, 0.106, 0.034, 0.071, 0.054, 0.129);
      this.part(skate, shorts, 0, 0.076, 0, 0.108, 0.042, 0.261, this.box);
      this.part(skate, tee, 0, 0.039, 0.134, 0.033, 0.036, 0.028);
      for (const x of [-0.057, 0.057])
        for (const z of [-0.089, 0.089]) {
          this.part(skate, 0xff7764, x, 0.038, z, 0.022, 0.039, 0.039);
          this.part(skate, hair, x * 1.35, 0.038, z, 0.006, 0.019, 0.019);
        }
      return {
        sign,
        skate,
        arm,
        pad: this.part(body, 0x25394c, 0, 0, 0, 0.072, 0.069, 0.079),
        thigh: this.part(body, shorts, 0, 0, 0, 0.092, 1, 0.094),
        shin: this.part(body, skin, 0, 0, 0, 0.067, 1, 0.068),
      };
    });
    return { body, torso, legs, shade };
  }

  private skating(metres: number, time: number) {
    const phase = 5070.5 + (30 - time) * 2.68;
    const step = time * 3.893;
    for (const [i, { body, torso, legs, shade }] of this.skaters.entries()) {
      const d = phase + 429 * (Math.floor((metres - phase + 64) / 429) + i);
      body.visible = d >= -30 && d <= 8875 && d - metres < 368;
      if (!body.visible) continue;
      const p = this.course.place(d, -4.071, this.sampled);
      body.position.set(p.x, p.y - 0.026, p.z);
      body.rotation.y = p.heading;
      const sway = Math.sin(step);
      const hipX = sway * 0.109,
        hipY = 0.933 - 0.049 * sway * sway;
      torso.position.set(hipX, hipY, 0);
      torso.rotation.set(0.205, -0.205 * sway, -0.179 * sway);
      shade.position.x = hipX;
      this.reads.skaterStride = torso.rotation.z;
      for (const { sign, skate, arm, pad, thigh, shin } of legs) {
        const push = sign * Math.cos(step),
          recovery = Math.max(0, -sign * sway);
        const high = 0.172 * recovery * recovery;
        skate.position.set(
          sign * (0.148 + 0.249 * recovery),
          high,
          push * 0.208 - 0.145 * recovery,
        );
        skate.rotation.set(-high * 1.86, sign * (0.094 + recovery * 0.359), 0);
        arm.rotation.set(0.297 + push * 0.851, 0, 0.224 * sign);
        const { x, y, z } = skate.position;
        const cx = hipX + 0.122 * sign;
        const kneeX = (cx + x) / 2,
          kneeY = 0.5 * (hipY + y + 0.171);
        const kneeZ =
          z * 0.5 +
          Math.sqrt(
            Math.max(0.002, 0.393 ** 2 - ((cx - x) ** 2 + (hipY - y - 0.164) ** 2 + z * z) * 0.25),
          );
        pad.position.set(kneeX, kneeY, kneeZ + 0.016);
        this.link(thigh, cx, hipY, 0, kneeX, kneeY, kneeZ);
        this.link(shin, kneeX, kneeY, kneeZ, x, y + 0.143, z - 0.033);
        if (sign === 1) this.reads.heelHeight = y - legs[0]!.skate.position.y;
      }
    }
  }
  private makeBoard() {
    const board = new Group(),
      torso = new Group();
    this.actors.add(board);
    board.add(torso);
    const ivory = 0xffffeb,
      teal = 0x15b9b2,
      skin = 0xdb9362,
      hair = 0x3b231e,
      dark = 0x183855;
    this.part(board, 0xff7146, 0, 0, 0, 0.457, 0.142, 1.926);
    this.part(board, ivory, 0, 0.064, 0, 0.421, 0.101, 1.864);
    this.part(board, teal, 0, 0.108, -0.22, 0.4, 0.061, 0.922);
    this.part(board, 0xffbe27, 0, 0.117, 1.185, 0.065, 0.028, 0.548);
    for (const sign of [-1, 1]) {
      this.part(board, skin, 0.161 * sign, 0.223, 0.033 * sign, 0.075, 0.051, 0.152);
      this.part(
        board,
        skin,
        0.161 * sign,
        0.438,
        0.081 + 0.034 * sign,
        0.069,
        0.249,
        0.077,
      ).rotation.x = 0.247;
      this.part(
        board,
        dark,
        0.154 * sign,
        0.802,
        0.012 + 0.034 * sign,
        0.113,
        0.269,
        0.119,
      ).rotation.x = -0.365;
      this.part(board, ivory, sign * 0.478, 0.009, -1.483, 0.081, 0.029, 0.736).rotation.y =
        -0.276 * sign;
    }
    this.part(board, dark, 0, 0.942, -0.071, 0.223, 0.164, 0.155);
    this.part(torso, teal, 0, 0.255, 0, 0.265, 0.313, 0.181);
    this.part(torso, ivory, 0, 0.396, 0.043, 0.277, 0.046, 0.143);
    this.part(torso, skin, 0, 0.665, 0.04, 0.135, 0.17, 0.142);
    this.part(torso, hair, 0, 0.731, -0.029, 0.156, 0.147, 0.129);
    this.part(torso, 0xfb6431, 0, 0.777, 0.048, 0.164, 0.098, 0.182);
    this.part(torso, 0xfb6431, 0, 0.751, 0.216, 0.16, 0.027, 0.101);
    const blade = this.part(board, 0xffa31d, 0, 0, 0, 0.119, 1, 0.063);
    const shaft = this.part(board, dark, 0, 0, 0, 0.024, 1, 0.024);
    const arms = [-1, 1].map((sign) => ({
      shoulder: new Vector3(0.226 * sign, 0.431, 0.032),
      hand: this.part(board, skin, 0, 0, 0, 0.058, 0.067, 0.061),
      upper: this.part(board, skin, 0, 0, 0, 0.076, 1, 0.073),
      lower: this.part(board, skin, 0, 0, 0, 0.059, 1, 0.056),
    }));
    return { board, torso, arms, blade, shaft };
  }

  private paddle(metres: number, time: number) {
    const { board, torso, arms, blade, shaft } = this.paddler;
    board.visible = Math.abs(metres - 3210) < 238;
    if (!board.visible) return;
    // A continuous oval outside the wash. Keep both the heading and the
    // turn at either end tangent to the changing shoreline.
    const a = (time - 30) * 0.043,
      d = 3227 - 55 * Math.sin(a);
    const offshore = 11.324 + 28 * (1 - Math.cos(a));
    const p = this.course.place(d, -shore(d) - offshore, this.sampled);
    const next = d - 55 * Math.sin(a + 0.012) + 55 * Math.sin(a);
    const q = this.course.place(
      next,
      -shore(next) - 11.324 - 28 * (1 - Math.cos(a + 0.012)),
      this.rider,
    );
    const wave = Math.sin(offshore * 0.727 + time * 1.612 + Math.sin(d * 0.144) * 0.775);
    const fade = Math.max(0, Math.min(1, (36 - offshore) / 22));
    const lift = fade * (0.138 * wave + 0.146 * Math.max(0, (wave - 0.68) / 0.32));
    board.position.set(p.x, 0.39 + lift, p.z);
    board.rotation.set(
      0.058 * wave * fade,
      Math.atan2(q.x - p.x, q.z - p.z),
      0.023 * Math.sin(time * 3.21),
      'YXZ',
    );

    // The top hand reaches across the board. The blade enters ahead of
    // the rider, exits beside the foot and turns flat on the recovery.
    const stroke = time * 3.014,
      pull = Math.sin(stroke),
      reach = Math.cos(stroke);
    torso.position.set(0, 0.938, -0.075);
    torso.rotation.x = 0.289 + 0.171 * reach + 0.116 * pull;
    torso.rotation.y = -0.372 * reach;
    torso.updateMatrix();
    const x = 0.115 + 0.057 * reach,
      y = 1.621 - 0.178 * pull,
      z = 0.397 + 0.135 * reach;
    const dx = 0.438 + 0.141 * (1 - pull),
      dz = 0.172 + 0.752 * reach;
    const dy = -Math.sqrt(1.891 ** 2 - dx * dx - dz * dz);
    this.link(shaft, x, y, z, x + 0.88 * dx, y + 0.88 * dy, z + 0.88 * dz);
    this.link(blade, x + 0.78 * dx, y + 0.78 * dy, z + 0.78 * dz, x + dx, y + dy, z + dz);
    blade.rotateY(0.955 * Math.max(0, -pull));
    this.reads.paddleDepth = board.position.y + y + dy;
    for (const [i, { shoulder, hand, upper, lower }] of arms.entries()) {
      const start = this.axis.copy(shoulder).applyMatrix4(torso.matrix);
      const sx = start.x,
        sy = start.y,
        sz = start.z;
      const t = i ? 0.331 : 0.008;
      const hx = x + t * dx,
        hy = y + t * dy,
        hz = z + t * dz;
      hand.position.set(hx, hy, hz);
      const ex = 0.5 * (sx + hx) + (i ? 0.136 : -0.115);
      const ey = 0.5 * (sy + hy) + (i ? -0.083 : 0.134);
      const ez = 0.5 * (sz + hz) - 0.078;
      this.link(upper, sx, sy, sz, ex, ey, ez);
      this.link(lower, ex, ey, ez, hx, hy, hz);
    }
  }

  private makeGull() {
    const bird = new Group();
    this.actors.add(bird);
    const white = 0xf7f4df,
      grey = 0x8a95a4,
      black = 0x1b2430;
    this.part(bird, white, 0, 0, 0, 0.122, 0.115, 0.368);
    this.part(bird, white, 0, 0.094, 0.275, 0.079, 0.076, 0.122);
    this.part(bird, 0xfac045, 0, 0.082, 0.409, 0.027, 0.024, 0.088);
    this.part(bird, grey, 0, 0.058, -0.269, 0.142, 0.023, 0.198);
    const wings = [-1, 1].map((sign) => {
      const wing = new Group(),
        tip = new Group();
      wing.position.set(sign * 0.057, 0.069, 0.038);
      wing.add(tip);
      bird.add(wing);
      tip.position.set(sign * 0.421, 0.063, 0.043);
      this.part(wing, grey, 0.223 * sign, 0.032, 0.023, 0.287, 0.047, 0.164).rotation.z =
        sign * 0.135;
      this.part(tip, grey, 0.146 * sign, 0, -0.065, 0.214, 0.027, 0.123).rotation.y = 0.365 * sign;
      this.part(tip, black, 0.331 * sign, 0, -0.141, 0.167, 0.026, 0.077).rotation.y = 0.478 * sign;
      return { sign, wing, tip };
    });
    return { bird, wings };
  }

  private gulls(metres: number, time: number) {
    const beach = Math.round((metres - 3210) / 426) * 426 + 3210;
    for (const [i, { bird, wings }] of this.flock.entries()) {
      bird.visible = Math.abs(metres - beach) < 173;
      if (!bird.visible) continue;
      const a = time * 0.328 + i * 0.361;
      const d = beach + 35 + 14 * Math.cos(a) + i * 2.82;
      const p = this.course.place(d, -28 - 18 * Math.sin(a) - i * 1.71, this.sampled);
      bird.position.set(p.x, 6.751 + Math.sin(a * 2) + i * 0.717, p.z);
      bird.rotation.set(
        0.145 * Math.sin(2 * a),
        p.heading + Math.atan2(-18 * Math.cos(a), 14 * Math.sin(a)),
        0.312,
      );
      for (const { sign, wing, tip } of wings) {
        const beat = time * 9.91 + i * 1.667;
        const flap = Math.max(0, Math.sin(a * 1.81));
        wing.rotation.z = sign * (0.193 + 0.476 * flap * Math.sin(beat));
        tip.rotation.z = sign * (-0.495 + 0.633 * flap * Math.sin(beat - 0.93));
      }
    }
  }

  private rentals() {
    // Use the original painted activity cards on the rental boards.
    for (const d of [104, 648, 1824, 3339, 5016, 5711, 7820, 8416]) {
      const place = this.course.place(d, 7.818, this.sampled);
      const base = new Group();
      base.position.set(place.x, place.y - 0.132, place.z);
      base.rotation.y = place.heading - 0.761;
      this.actors.add(base);
      const display = new Group();
      display.position.copy(base.position);
      display.rotation.copy(base.rotation);
      this.root.add(display);
      this.racks.push({ d, base, display });
      for (const x of [-2.391, 2.391]) {
        this.part(base, 0x62554a, x, 1.118, 0, 0.142, 2.837, 0.137, this.box);
        this.part(base, 0xfe9930, x, 2.535, 0, 0.169, 0.164, 0.169, this.box);
      }
      this.part(base, 0x277d93, 0, 1.337, 0, 4.862, 1.788, 0.127, this.box);
      this.part(base, 0xf9b24d, 0, 2.206, 0, 4.888, 0.14, 0.18, this.box);
      for (const [i, face] of this.people.entries()) {
        const image = new Mesh(this.card, face);
        image.scale.set(1.458, 1.371, 1);
        image.position.set((i - 1) * 1.552, 1.314, 0.081);
        display.add(image);
      }
    }
  }

  private buildCabin(i: number) {
    const pivot = new Group();
    this.hanging.add(pivot);
    const body = i % 2 ? 0xe93126 : 0xffb824;
    const white = 0xfff2d4,
      canvas = i % 2 ? 0xff6049 : 0xffd03d;
    this.part(pivot, body, 0, -1.31, 0, 1.226, 0.691, 1.025, this.octagon);
    this.part(pivot, white, 0, -0.941, 0, 1.253, 0.103, 1.076, this.octagon);
    this.part(pivot, canvas, 0, 0.188, 0, 1.375, 0.251, 1.142, this.octagon);
    this.part(pivot, white, 0, 0.267, 0, 1.124, 0.276, 0.962, this.octagon);
    let passenger: Group | undefined;
    for (const sign of [-1, 1]) {
      for (const side of [-1, 1])
        this.part(pivot, white, sign * 0.898, -0.454, side * 0.588, 0.079, 1.197, 0.081, this.box);
      this.part(pivot, white, 0, -0.686, sign * 0.711, 1.96, 0.062, 0.067, this.box);
      this.part(pivot, 0x33485d, 0, -0.028, sign * 1.03, 0.144, 0.148, 0.126);
      if ((i + sign * 3) % 6 === 0) continue;
      this.part(
        pivot,
        (i + sign) % 3 ? 0x206287 : 0xf76424,
        0.395 * sign,
        -0.804,
        0,
        0.256,
        0.351,
        0.199,
      );
      passenger = this.part(
        pivot,
        (i + sign) % 4 ? 0xc6855a : 0xf0b783,
        0.395 * sign,
        -0.432,
        0,
        0.165,
        0.192,
        0.169,
      );
      this.part(pivot, 0x492722, 0.395 * sign, -0.34, 0, 0.172, 0.143, 0.165);
    }
    return { pivot, passenger };
  }

  private buildCar(i: number) {
    const car = new Group();
    this.cars.add(car);
    const yellow = 0xffc52c,
      trim = 0xfff6d1;
    const shell = i % 2 ? 0xcc2725 : 0xf03829;
    this.part(car, shell, 0, 0.396, 0, 1.681, 0.459, 2.974, this.box);
    this.part(car, yellow, 0, 0.583, 0, 1.762, 0.135, 2.998, this.box);
    for (const sign of [-1, 1]) {
      this.part(car, shell, 0.784 * sign, 0.766, 0, 0.176, 0.336, 2.957, this.box);
      for (const z of [-0.941, 0.941]) {
        this.part(car, 0x302c32, 0.691 * sign, 0.136, z, 0.105, 0.174, 0.174);
      }
      for (let j = 0; j < 3; j++) {
        const z = (j - 1) * 0.961;
        this.part(car, 0x27334a, sign * 0.376, 0.928, z - 0.245, 0.531, 0.699, 0.173, this.box);
        if ((i + j + sign + 1) % 5 === 0) continue;
        this.part(car, j % 2 ? trim : 0x239b98, sign * 0.374, 1.017, z, 0.213, 0.319, 0.19);
        this.part(
          car,
          (i + j) % 3 ? 0xd99768 : 0xad6946,
          sign * 0.374,
          1.384,
          z,
          0.147,
          0.177,
          0.146,
        );
        this.part(car, 0x41302a, sign * 0.374, 1.462, z - 0.019, 0.157, 0.106, 0.15);
      }
    }
    for (const z of [-0.6, 0.361, 1.322])
      this.part(car, trim, 0, 0.972, z, 1.578, 0.054, 0.061, this.box);
    return car;
  }

  private pose(
    mesh: InstancedMesh,
    i: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    angle = 0,
  ) {
    const p = this.dummy;
    p.position.set(x, y, z);
    p.rotation.set(0, 0, angle);
    p.scale.set(w, h, d);
    p.updateMatrix();
    mesh.setMatrixAt(i, p.matrix);
  }
  update(metres: number, time: number) {
    this.clock.value = time;
    this.reads.santamonicaStation = metres;
    const park = this.course.file.pacificPark!;
    this.wheel.visible = this.cars.visible = metres > 7550;
    if (this.wheel.visible) {
      // 2.5 rpm at cruising speed. Slow near the platform in each turn.
      const q = (time * Math.PI) / 15;
      const spin = q - 0.25 * Math.sin(q);
      for (const [i, { pivot, passenger }] of this.cabins.entries()) {
        const angle = spin + (i * Math.PI) / 10;
        const x = park.wheelRadius * Math.cos(angle),
          y = park.wheelRadius * Math.sin(angle);
        for (const j of [0, 1])
          this.pose(
            this.spokes,
            i * 2 + j,
            0.5 * x,
            0.5 * y,
            1.07 * (2 * j - 1),
            park.wheelRadius,
            0.151,
            0.176,
            angle,
          );
        // Only translate the pivots. Each cabin hangs upright from its axle.
        pivot.position.set(x, y, 0);
        if (!i) {
          this.reads.gondolaRise = pivot.position.y;
          this.reads.passengerHeight =
            park.wheelCentre[1] + pivot.position.y + passenger!.position.y;
        }
      }
      this.spokes.instanceMatrix.needsUpdate = true;
      const track = park.track,
        count = track.length - 1;
      const circumference = this.chainage[count]!;
      for (const [i, car] of this.train.entries()) {
        // Wheelbases follow distance along the track, even through tight bends
        // where neighbouring Blender samples are less than a metre apart.
        const distance = (time * 11.47 + circumference - i * 3.272) % circumference;
        let index = 0,
          next = count;
        while (next > index + 1) {
          const mid = (index + next) >> 1;
          if (this.chainage[mid]! <= distance) index = mid;
          else next = mid;
        }
        const a = track[index]!,
          b = track[next]!;
        const f =
          (distance - this.chainage[index]!) / (this.chainage[next]! - this.chainage[index]!);
        const s = index + f;
        const x = b[0] - a[0],
          y = b[1] - a[1],
          z = b[2] - a[2];
        car.position.set(a[0] + f * x, a[1] + f * y, a[2] + f * z);
        const c = track[(index + count - 1) % count]!,
          e = track[(index + 2) % count]!;
        const tx = (b[0] - c[0]) * (1 - f) + (e[0] - a[0]) * f;
        const ty = (b[1] - c[1]) * (1 - f) + (e[1] - a[1]) * f;
        const tz = (b[2] - c[2]) * (1 - f) + (e[2] - a[2]) * f;
        car.rotation.set(
          -Math.atan2(ty, Math.hypot(tx, tz)),
          Math.atan2(tx, tz),
          0.275 + 0.164 * Math.cos((4 * Math.PI * s) / count),
          'YXZ',
        );
        if (!i) {
          this.reads.coasterTravel = car.position.x;
          this.reads.coasterBank = car.rotation.z;
        }
      }
    }
    this.promenade(metres, time);
    this.paddle(metres, time);
    this.gulls(metres, time);
    this.skating(metres, time);
    for (const { d, base, display } of this.racks)
      base.visible = display.visible = d - metres > -32 && d - metres < 172;
    this.drawVisitors();
  }
  sightline(metres: number, camera: Vector3, ahead: CoursePlace) {
    // Fit the two pier views into their own windows, with a forward
    // stretch between them. There are just 88 m between the two centres.
    const span = metres > 8620 ? 43 : 55;
    const view = VIEWS.find((v) => Math.abs(metres - v[0]!) < span);
    if (!view) return;
    const [anchor, target, lane, lift] = view as [number, number, number, number];

    const r = this.course.place(metres, 0, this.rider),
      t = this.course.place(target, lane, this.sampled);
    // Carry the target forward on exit so the sightline never turns back through the bike.
    const past = Math.max(0, metres - anchor);
    const carry = (past * past) / (past + 3);
    t.x -= Math.sin(r.heading) * carry;
    t.z -= Math.cos(r.heading) * carry;
    const u = Math.min(1, (span - Math.abs(metres - anchor)) / 32, Math.max(0, 1 - past / span));
    const w = u * u * (3 - 2 * u);
    aimAtLandmark(camera, ahead, r, t, w, lift, anchor === 8712 ? 2.66 : 2.4, 5.1, 19);
  }
  report() {
    return this.reads;
  }
  dispose() {
    this.root.clear();
    for (const item of [
      this.box,
      this.rimGeometry,
      this.tire,
      this.wall,
      this.oval,
      this.paint,
      ...this.batches.map((b) => b.mesh),
      this.card,
      this.cream,
      this.blue,
      this.red,
      this.spokes,
      this.octagon,
      ...this.people,
      ...Object.values(this.materials),
      ...this.textures,
    ])
      item.dispose();
  }
}
