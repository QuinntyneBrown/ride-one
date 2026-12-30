import { roadView } from './road-view';
import {
  BoxGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Color,
  Object3D,
  InstancedMesh,
  Float32BufferAttribute,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  MeshLambertMaterial,
  RepeatWrapping,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  TorusGeometry,
  BufferGeometry,
  type Texture,
  Vector3,
} from 'three/webgpu';
import { positionWorld, texture } from 'three/tsl';
import type { Course, CoursePlace } from './course';

// Station, sightline distance and lane, then chase pitch, extra height,
// and following distance. Left of the rider is a negative lane.
const views = [
  [120, 31, 0, 4.01, 0.59, 7.41],
  [2230, 4.6, -7.85, 2.31, 1.67, 7.41],
  [4540, 5.75, -11.45, 1.44, 1.87, 7.41],
  [6910, 12, -43, 4.55, 2.11, 10.34],
  [9120, 6.4, 39, 1.31, 4.126, 10.99],
  [12650, 38, -6.25, 3.79, 1.11, 9.43],
] as const;
const scratch = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });

// The white hat has a dipped front, curled sides and a cattleman crease
// down the middle of its crown. The ribbon follows the same tapered shell.
function hatSurface(piece: 'brim' | 'band' | 'crown') {
  const points: number[] = [];
  const faces: number[] = [];
  const rings: [number, number][] =
    piece === 'brim'
      ? [
          [0.43, 0.04],
          [0.62, 0.01],
          [0.83, 0.02],
          [0.95, 0.05],
          [1, 0.1],
          [0.997, 0.13],
        ]
      : piece === 'band'
        ? [
            [0.493, 0.08],
            [0.48, 0.215],
          ]
        : [
            [0.49, 0.03],
            [0.46, 0.24],
            [0.43, 0.48],
            [0.38, 0.6],
            [0.32, 0.63],
            [0.17, 0.61],
            [0, 0.6],
          ];
  for (let i = 0; i < rings.length; i++) {
    const [r, h] = rings[i]!;
    for (let j = 0; j < 40; j++) {
      const a = (j * Math.PI) / 20;
      const x = r * Math.cos(a),
        z = r * Math.sin(a);
      const y =
        piece === 'brim'
          ? h + 0.35 * x ** 4 - 0.15 * z * z
          : h - 0.13 * Math.exp(-86 * x * x) * Math.max(0, (h - 0.4) * 5);
      points.push(0.88 * x, y, z);
      if (i > 0) {
        const u = i * 40 + j,
          v = i * 40 + ((j + 1) % 40);
        faces.push(u - 40, u, v, v, v - 40, u - 40);
      }
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(points, 3));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  return geo;
}

export class StampedeGrounds {
  readonly root = new Group();
  readonly materials = {
    RodeoStand: new MeshBasicMaterial({ side: DoubleSide }),
    WesternShops: new MeshBasicMaterial({ side: DoubleSide }),
    WhiteHats: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.46 }),
    CalgarySkyline: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.38 }),
    RiverCamp: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.4 }),
    ParadeRoad: new MeshBasicNodeMaterial({ side: DoubleSide }),
  };
  private readonly float = new Group();
  private readonly team = new Group();
  private readonly midway = new Group();
  private readonly wheel = new Group();
  private readonly river = new Group();
  private readonly lift = new Group();
  private readonly chairs: { seat: Group; direction: number; start: number }[] = [];
  private readonly ripples: Object3D[] = [];
  private readonly cabins: Group[] = [];
  private readonly legs: {
    parent: Group;
    leg: Group;
    shin: Group;
    front: boolean;
    phase: number;
  }[] = [];
  private readonly guard = new Group();
  private readonly flags: Group[] = [];
  private readonly canvas = new CylinderGeometry(1, 1, 1, 18, 1, true, -Math.PI / 2, Math.PI);
  private readonly hoop = new TorusGeometry(1, 0.038, 5, 18, Math.PI);
  private readonly floatWheels: Group[] = [];
  private readonly wagonWheels: Group[] = [];
  private readonly box = new BoxGeometry();
  private readonly cylinder = new CylinderGeometry(1, 1, 1, 12);
  private readonly ball = new SphereGeometry(1, 8, 6);
  private readonly rim = new TorusGeometry(1, 0.075, 6, 20);
  private readonly band = new Group();
  private readonly hat = new Group();
  private readonly mallets: Group[] = [];
  private readonly boots: Group[] = [];
  private readonly brim = hatSurface('brim');
  private readonly crown = hatSurface('crown');
  private readonly ribbon = hatSurface('band');
  private readonly bell = new CylinderGeometry(1, 0.25, 1, 12, 1, true);
  private readonly paint = new MeshLambertMaterial({ side: DoubleSide });
  private readonly pending = new Map<BufferGeometry, { node: Object3D; colour: number }[]>();
  private readonly batches: { rig: Group; parts: Object3D[]; batch: InstancedMesh }[] = [];
  private readonly assemblies = [
    this.band,
    this.float,
    this.team,
    this.guard,
    this.river,
    this.lift,
    this.midway,
  ];
  private readonly point = scratch();
  private readonly target = scratch();
  private readonly poses = {
    bassMallet: null as number | null,
    hatTip: null as number | null,
    floatAxle: null as number | null,
    horseStride: null as number | null,
    wagonAxle: null as number | null,
    standardAngle: null as number | null,
    wheelAngle: null as number | null,
    rippleTravel: null as number | null,
    chairTravel: null as number | null,
  };
  static async load(course: Course) {
    const loader = new TextureLoader();
    const result = await Promise.allSettled(
      [
        'stampede-fronts',
        'stampede-crowd',
        'stampede-skyline',
        'stampede-riders',
        'fishhill-tarmac',
        'stampede-stand',
      ].map((n) => loader.loadAsync('courses/' + n + '.webp')),
    );
    const maps = result.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const error = result.find((r) => r.status === 'rejected');
    if (error) {
      for (const m of maps) m.dispose();
      throw error.reason;
    }
    return new StampedeGrounds(course, maps);
  }
  private constructor(
    private readonly course: Course,
    private readonly maps: Texture[],
  ) {
    for (const m of maps) {
      m.colorSpace = SRGBColorSpace;
      m.flipY = false;
    }
    const [shop, hats, sky, camp, road, stand] = maps as [
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
    ];
    this.materials.WesternShops.map = shop;
    this.materials.WhiteHats.map = hats;
    this.materials.CalgarySkyline.map = sky;
    this.materials.RiverCamp.map = camp;
    this.materials.RodeoStand.map = stand;
    road.wrapS = road.wrapT = RepeatWrapping;
    this.materials.ParadeRoad.colorNode = texture(road, positionWorld.xz.mul(0.13)).rgb;
    this.buildBand();
    this.batch(this.band);
    this.buildFloat();
    this.batch(this.float);
    this.buildTeam();
    this.batch(this.team);
    this.buildGuard();
    this.batch(this.guard);
    this.buildRiver();
    this.batch(this.river);
    this.buildLift();
    this.batch(this.lift);
    this.buildWheel();
    this.batch(this.midway);
    this.place(this.midway, 12694, -34.44);
    this.midway.rotation.y += 0.583;
    this.update(0, 0);
  }
  private part(
    g: Group,
    geo: BufferGeometry,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const node = new Object3D();
    node.position.set(x, y, z);
    node.scale.set(w, h, d);
    g.add(node);
    let list = this.pending.get(geo);
    if (!list) {
      list = [];
      this.pending.set(geo, list);
    }
    list.push({ node, colour: c });
    return node;
  }

  // Each moving assembly submits one draw per shape, including the small
  // fittings. Update only visible rigs and keep the colour buffers static.
  private batch(rig: Group) {
    const ink = new Color();
    for (const [geo, items] of this.pending) {
      const batch = new InstancedMesh(geo, this.paint, items.length);
      items.forEach(({ colour }, i) => batch.setColorAt(i, ink.setHex(colour)));
      batch.frustumCulled = false;
      this.batches.push({ rig, parts: items.map(({ node }) => node), batch });
      this.root.add(batch);
    }
    this.pending.clear();
  }

  private rod(
    g: Group,
    c: number,
    x: number,
    y: number,
    z: number,
    u: number,
    v: number,
    w: number,
    r: number,
  ) {
    const dir = new Vector3(u - x, v - y, w - z);
    const p = this.part(
      g,
      this.cylinder,
      c,
      (x + u) * 0.5,
      (y + v) * 0.5,
      (z + w) * 0.5,
      r,
      dir.length(),
      r,
    );
    p.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), dir.normalize());
    return p;
  }

  private whiteHat(g: Group, x: number, y: number, z: number, size: number) {
    this.part(g, this.brim, 0xfff9e9, x, y, z, size, size, size);
    this.part(g, this.crown, 0xfffaee, x, y, z, size, size, size);
    this.part(g, this.ribbon, 0x962828, x, y, z, size, size, size);
  }
  private axle(g: Group, x: number, y: number, z: number, r: number) {
    const hub = new Group();
    hub.position.set(x, y, z);
    g.add(hub);
    this.part(hub, this.rim, 0x483b32, 0, 0, 0, r, r, r).rotation.y = Math.PI / 2;
    for (let i = 0; i < 5; i++)
      this.part(hub, this.box, 0xae8a57, 0, 0, 0, 0.075, 0.06, 1.91 * r).rotation.x =
        (i * Math.PI) / 5;
    return hub;
  }
  private buildBand() {
    const ink = 0x172030,
      red = 0xc32525,
      gold = 0xf7bb42,
      cream = 0xfff4dd;
    for (const side of [-1, 1]) {
      for (let j = 0; j < 8; j++) {
        const x = side * (5.88 + 1.08 * (j % 2)),
          z = 6 - 2.1 * Math.floor(j / 2);
        const player = new Group();
        this.band.add(player);
        player.position.set(x, 0.136, z);
        player.rotation.y = Math.PI + side * 0.36;
        this.part(player, this.ball, 0x735444, 0, 0.012, 0, 0.47, 0.008, 0.31);
        const skin = [0x9b6243, 0xcd946c, 0xe6ae87, 0x754735][(j + side + 2) % 4]!;
        this.part(player, this.ball, red, 0, 1.18, 0, 0.217, 0.37, 0.151);
        this.part(player, this.cylinder, ink, 0, 0.948, 0, 0.19, 0.094, 0.134);
        this.part(player, this.box, gold, 0, 0.955, -0.133, 0.085, 0.067, 0.015);
        this.part(player, this.ball, skin, 0, 1.62, -0.014, 0.125, 0.172, 0.132);
        this.part(player, this.cylinder, ink, 0, 1.476, 0, 0.113, 0.077, 0.113);
        this.whiteHat(player, 0, 1.746, -0.019, 0.28);
        for (const s of [-1, 1]) {
          const boot = new Group();
          player.add(boot);
          boot.position.set(0.1 * s, 0.92, 0);
          this.boots.push(boot);
          this.part(boot, this.cylinder, ink, 0, -0.404, 0, 0.084, 0.83, 0.093);
          this.part(boot, this.ball, 0x2a2426, 0, -0.847, -0.043, 0.089, 0.069, 0.144);
          this.part(boot, this.box, gold, 0.081 * s, -0.4, 0, 0.01, 0.69, 0.024);
          this.rod(player, red, 0.158 * s, 1.39, 0, 0.248 * s, 1.16, -0.11, 0.076);
        }
        if (j % 4 < 2) {
          this.part(player, this.cylinder, ink, 0, 1.14, -0.483, 0.308, 0.364, 0.308).rotation.z =
            Math.PI / 2;
          for (const s of [-1, 1]) {
            this.part(
              player,
              this.cylinder,
              cream,
              0.184 * s,
              1.14,
              -0.483,
              0.291,
              0.018,
              0.291,
            ).rotation.z = Math.PI / 2;
            this.part(
              player,
              this.rim,
              red,
              0.191 * s,
              1.14,
              -0.483,
              0.294,
              0.294,
              0.25,
            ).rotation.y = Math.PI / 2;
            this.rod(player, cream, 0.248 * s, 1.16, -0.11, 0.253 * s, 1.038, -0.32, 0.052);
            const mount = new Group();
            player.add(mount);
            mount.position.set(0.26 * s, 1.038, -0.32);
            this.mallets.push(mount);
            this.rod(mount, gold, 0, 0, 0, 0, 0.172, -0.227, 0.019);
            this.part(mount, this.ball, cream, 0, 0.172, -0.227, 0.063, 0.062, 0.063);
          }
        } else {
          for (const s of [-1, 1])
            this.rod(player, cream, 0.248 * s, 1.16, -0.11, 0.046 * s, 1.54, -0.31, 0.052);
          this.rod(player, gold, 0, 1.57, -0.143, 0, 1.61, -0.57, 0.032);
          this.part(player, this.rim, gold, 0, 1.493, -0.34, 0.091, 0.148, 0.18).rotation.y =
            Math.PI / 2;
          this.part(player, this.bell, gold, 0, 1.62, -0.614, 0.156, 0.24, 0.156).rotation.x =
            -1.49;
          this.part(
            player,
            this.cylinder,
            0x8e5319,
            0,
            1.63,
            -0.714,
            0.128,
            0.022,
            0.128,
          ).rotation.x = Math.PI / 2;
        }
      }
    }
    this.place(this.band, 133, 0);
    this.band.rotation.order = 'YXZ';
    this.band.rotation.x = this.point.pitch;
  }

  private buildFloat() {
    const red = 0xcd3436,
      gold = 0xf9bb40,
      cream = 0xffeecc;
    this.part(this.float, this.ball, 0x56473e, 0, 0.142, 0, 1.64, 0.012, 3.43);
    this.part(this.float, this.box, 0x8c2723, 0, 0.93, 0, 2.51, 0.62, 6.46);
    this.part(this.float, this.box, gold, 0, 1.25, 0, 2.74, 0.134, 6.69);
    this.part(this.float, this.box, 0x26788a, 0, 1.38, 0, 2.58, 0.15, 6.5);
    this.part(this.float, this.cylinder, red, 0, 1.625, 0, 1.17, 0.38, 1.4);
    this.part(this.float, this.cylinder, gold, 0, 1.84, 0, 1.19, 0.072, 1.44);
    this.hat.position.y = 1.86;
    this.hat.rotation.order = 'ZYX';
    this.hat.rotation.y = -2.07;
    this.whiteHat(this.hat, 0, 0, 0, 2.57);
    this.float.add(this.hat);
    for (const s of [-1, 1]) {
      for (const z of [-2.12, 2.12])
        this.floatWheels.push(this.axle(this.float, s * 1.316, 0.71, z, 0.54));
      for (let j = -12; j <= 12; j++) {
        const z = j * 0.251;
        this.part(
          this.float,
          this.ball,
          j % 2 ? cream : red,
          s * 1.295,
          1.346,
          z,
          0.142,
          0.17,
          0.14,
        );
        this.part(this.float, this.ball, gold, s * 1.265, 0.824, z, 0.043, 0.047, 0.048);
      }
      for (let k = -1; k <= 1; k++) {
        this.rod(this.float, gold, k * 0.951, 1.38, 3 * s, k * 0.951, 2.21, 3 * s, 0.04);
        this.part(this.float, this.ball, 0xf99f20, k * 0.951, 2.24, 3 * s, 0.143, 0.143, 0.143);
        for (let j = 0; j < 10; j++) {
          const a = (j * Math.PI) / 5;
          this.part(
            this.float,
            this.ball,
            cream,
            k * 0.951 + 0.199 * Math.cos(a),
            2.24 + 0.199 * Math.sin(a),
            3 * s,
            0.123,
            0.066,
            0.054,
          ).rotation.z = a;
        }
      }
    }
  }
  private mount(
    parent: Group,
    x: number,
    z: number,
    coat: number,
    index: number,
    mounted: boolean,
  ) {
    const horse = new Group();
    horse.position.set(x, 0, z);
    parent.add(horse);
    const leather = 0x37211b,
      black = 0x241c19,
      ivory = 0xffefd5,
      tack = mounted ? 0xae2426 : 0x147ad6;
    this.part(horse, this.ball, 0x805334, 0, 0.01, 0, 0.52, 0.005, 1.21);
    this.part(horse, this.ball, coat, 0, 1.21, 0, 0.345, 0.394, 0.825);
    for (const end of [-1, 1])
      this.part(horse, this.ball, coat, 0, 1.24, end * 0.553, 0.365, 0.412, 0.385);
    this.part(horse, this.ball, coat, 0, 1.57, -0.757, 0.25, 0.573, 0.302).rotation.x = -0.718;
    this.part(horse, this.ball, black, 0, 1.795, -0.644, 0.104, 0.45, 0.176).rotation.x = -0.825;
    this.part(horse, this.ball, coat, 0, 1.81, -1.186, 0.19, 0.37, 0.227).rotation.x = 0.841;
    this.part(horse, this.ball, leather, 0, 1.607, -1.452, 0.152, 0.141, 0.186);
    this.part(horse, this.ball, black, 0, 1.084, 1.124, 0.127, 0.623, 0.114).rotation.x = -0.681;
    this.part(horse, this.ball, tack, 0, 1.286, -0.23, 0.387, 0.453, 0.088);
    this.part(horse, this.ball, ivory, 0, 1.287, -0.203, 0.391, 0.455, 0.018);
    if (index % 2 === 0) this.rod(horse, ivory, 0, 2.008, -1.31, 0, 1.703, -1.571, 0.047);
    for (const side of [-1, 1]) {
      this.part(horse, this.ball, black, 0.175 * side, 1.943, -1.194, 0.035, 0.04, 0.046);
      this.part(
        horse,
        this.ball,
        coat,
        0.112 * side,
        2.113,
        -0.985,
        0.055,
        0.141,
        0.058,
      ).rotation.x = 0.327;
      this.part(horse, this.ball, black, side * 0.122, 1.636, -1.533, 0.035, 0.034, 0.044);
      this.rod(horse, tack, side * 0.134, 1.586, -1.43, side * 0.071, 1.725, -1.56, 0.036);
      this.rod(horse, tack, side * 0.148, 1.617, -1.429, side * 0.16, 2.012, -0.986, 0.032);
      this.rod(horse, tack, side * 0.16, 2.012, -0.986, side * 0.037, 2.075, -1.07, 0.032);
      this.rod(horse, tack, side * 0.391, 1.158, -0.275, side * 0.278, 1.59, -0.623, 0.06);
      this.rod(horse, tack, side * 0.365, 1.081, -0.538, side * 0.17, 1.26, -0.933, 0.047);
      if (mounted)
        this.rod(horse, leather, side * 0.16, 1.612, -1.407, 0.16 * side, 1.859, -0.451, 0.021);
      else {
        this.rod(horse, tack, 0.163 * side, 1.646, -1.381, 0.402 * side, 1.457, 0.921, 0.017);
        this.rod(horse, ivory, 0.38 * side, 1.178, -0.539, 0.397 * side, 1.097, 1.342, 0.019);
      }
      for (const front of [false, true]) {
        const leg = new Group(),
          shin = new Group();
        horse.add(leg);
        leg.add(shin);
        leg.position.set(side * 0.185, 1.107, front ? -0.548 : 0.551);
        shin.position.y = -0.578;
        this.legs.push({
          parent,
          leg,
          shin,
          front,
          phase: index * 0.17 + (front ? 0.404 : 0) + (side > 0 ? 0.155 : 0),
        });
        this.part(leg, this.ball, coat, 0, -0.083, 0, 0.16, 0.316, 0.172);
        this.part(leg, this.cylinder, coat, 0, -0.325, 0, 0.094, 0.513, 0.104);
        this.part(shin, this.ball, coat, 0, 0, 0, 0.106, 0.127, 0.116);
        this.part(shin, this.cylinder, black, 0, -0.243, 0, 0.056, 0.489, 0.064);
        this.part(shin, this.cylinder, mounted ? ivory : tack, 0, -0.325, 0, 0.066, 0.175, 0.075);
        this.part(shin, this.ball, black, 0, -0.504, -0.028, 0.095, 0.092, 0.124);
      }
    }
    return horse;
  }
  // Stance is followed by a gathered swing. Resolve each hoof target with
  // two links. The fore knee folds forward and the hind hock folds back.
  private gallop(time: number) {
    for (const { parent, leg, shin, front, phase } of this.legs) {
      if (!parent.visible) continue;
      const beat = (time * (parent === this.team ? 1.92 : 1.41) + phase) % 1;
      const swing = Math.max(0, (beat - 0.228) / 0.772);
      const z =
        beat < 0.228
          ? -0.324 + (0.648 * beat) / 0.228
          : 0.324 * Math.cos(Math.PI * swing) + 0.257 * Math.sin(2 * Math.PI * swing);
      const y = 1.02 - 0.324 * Math.sin(Math.PI * swing) ** 2;
      const reach = Math.min(1.077, Math.hypot(y, z));
      const fold =
        Math.acos((reach * reach - 0.578 ** 2 - 0.504 ** 2) / (2 * 0.578 * 0.504)) *
        (front ? -1 : 1);
      leg.rotation.x =
        Math.atan2(-z, y) - Math.atan2(0.504 * Math.sin(fold), 0.578 + 0.504 * Math.cos(fold));
      shin.rotation.x = fold;
    }
  }

  private rider(horse: Group, y: number, driver: boolean) {
    const red = 0xd22629,
      leather = 0x402420,
      cream = 0xfff1d4;
    const body = new Group();
    horse.add(body);
    body.position.set(0, y, driver ? -0.41 : 0);
    const lean = driver ? 0.29 : 0.069;
    this.part(body, this.ball, red, 0, 0.324, -lean * 0.47, 0.219, 0.372, 0.148).rotation.x = -lean;
    this.part(body, this.ball, 0xa26f51, 0, 0.785, -lean, 0.137, 0.179, 0.148);
    this.whiteHat(body, 0, 0.908, -lean, 0.274);
    this.part(body, this.cylinder, leather, 0, 0.149, -0.049, 0.221, 0.078, 0.168);
    for (const side of [-1, 1]) {
      this.rod(body, red, side * 0.162, 0.46, -lean * 0.62, side * 0.287, 0.271, -0.247, 0.083);
      this.rod(body, red, side * 0.287, 0.271, -0.247, 0.203 * side, 0.36, -0.436, 0.072);
      this.part(body, this.ball, leather, side * 0.203, 0.36, -0.436, 0.069, 0.072, 0.088);
      const fabric = driver ? 0x304162 : cream;
      this.rod(body, fabric, side * 0.235, 0, 0, side * 0.381, -0.286, -0.293, 0.127);
      this.rod(body, fabric, side * 0.381, -0.286, -0.293, side * 0.391, -0.62, -0.165, 0.101);
      this.part(body, this.ball, leather, 0.391 * side, -0.67, -0.221, 0.082, 0.079, 0.165);
    }
    return body;
  }
  private buildTeam() {
    const g = this.team,
      cream = 0xffedd2,
      blue = 0x1262ae;
    this.part(g, this.box, 0x514031, 0, 0.79, 1.001, 1.658, 0.223, 3.044);
    this.part(g, this.box, blue, 0, 1.167, 1.001, 1.601, 0.617, 3.036);
    this.part(g, this.box, cream, 0, 1.484, 1.419, 1.691, 0.08, 2.25);
    this.part(g, this.canvas, cream, 0, 1.503, 1.404, 0.812, 2.28, 0.818).rotation.x = -Math.PI / 2;
    for (const z of [0.296, 0.992, 1.771, 2.5])
      this.part(g, this.hoop, blue, 0, 1.502, z, 0.819, 0.822, 0.41);
    this.part(g, this.ball, blue, 0, 1.494, 2.509, 0.827, 0.832, 0.072);
    this.rider(g, 1.421, true);
    this.rod(g, 0x493b2e, 0, 0.758, -0.419, 0, 0.959, -6.101, 0.067);
    for (const s of [-1, 1]) {
      this.part(g, this.box, cream, s * 0.812, 1.03, 1.04, 0.06, 0.069, 2.969);
      for (let j = 0; j < 4; j++) {
        this.part(
          g,
          this.box,
          cream,
          s * 0.821,
          1.267,
          0.523 * j + 0.593,
          0.056,
          0.181,
          0.181,
        ).rotation.x = 0.785;
      }
      this.rod(g, cream, s * 0.195, 1.764, -0.88, s * 0.91, 1.624, -3.788, 0.021);
      this.rod(g, blue, s * 0.947, 1.492, -1.572, s * 0.928, 1.537, -6.389, 0.022);
      for (const z of [-0.012, 2.028]) {
        const axle = this.axle(g, s * 0.921, 0.67, z, 0.618);
        this.part(axle, this.rim, blue, 0, 0, 0, 0.577, 0.577, 0.75).rotation.y = Math.PI / 2;
        this.part(axle, this.cylinder, blue, 0, 0, 0, 0.114, 0.256, 0.114).rotation.z = Math.PI / 2;
        this.wagonWheels.push(axle);
      }
    }
    [0x572d21, 0x764936, 0xa75d39, 0x4d281c].forEach((coat, i) =>
      this.mount(
        g,
        i % 2 ? 0.603 : -0.603,
        (i < 2 ? -2.424 : -5.263) - (i % 2 ? 0.124 : 0),
        coat,
        i,
        false,
      ),
    );
  }
  private buildGuard() {
    for (let i = 0; i < 5; i++) {
      const colour = [0x602911, 0xbb8a55, 0x663a20, 0xa65631, 0x4c3428][i]!;
      const horse = this.mount(this.guard, i % 2 ? -1.47 : 0, (i - 2) * 5.28, colour, i, true);
      const rider = this.rider(horse, 1.531, false);
      const pole = new Group();
      rider.add(pole);
      pole.position.set(0.205, 0.346, -0.412);
      this.flags.push(pole);
      this.rod(pole, 0x452915, 0, -0.649, 0, 0, 2.123, 0, 0.034);
      this.part(pole, this.ball, 0xffcc52, 0, 2.144, 0, 0.067, 0.067, 0.067);
      for (let j = 0; j < 9; j++) {
        const cloth = j === 1 || j === 7 ? 0xffe5c1 : i % 2 ? 0x0a7c86 : 0xd61b28;
        this.part(
          pole,
          this.box,
          cloth,
          Math.sin(j * 1.12) * 0.111,
          1.538 - j * 0.019,
          j * 0.235 + 0.117,
          0.046,
          1.055,
          0.277,
        ).rotation.y = 0.422 * Math.cos(j * 1.12);
      }
    }
  }
  private buildRiver() {
    this.place(this.river, 9123, 27.25);
    this.river.rotation.order = 'YXZ';
    this.river.rotation.x = this.point.pitch;
    for (let i = 0; i < 138; i++) {
      const fleck = this.part(
        this.river,
        this.ball,
        [0x99c9be, 0x5fa8a6, 0xb1d2ba][i % 3]!,
        11.446 * Math.sin(4.016 * i),
        0.008,
        0,
        0.024 + (i % 3) * 0.032,
        0.009,
        0.438 + 0.218 * (i % 4),
      );
      fleck.rotation.y = 0.11 * Math.sin(i * 2);
      this.ripples.push(fleck);
    }
  }

  private buildLift() {
    const aqua = 0x02a7aa,
      shade = 0x046b71,
      cream = 0xf8ead5,
      black = 0x252932;
    for (const direction of [-1, 1]) {
      for (let j = 0; j < 16; j++) {
        const seat = new Group();
        this.lift.add(seat);
        this.chairs.push({ seat, direction, start: j * 15 + (direction > 0 ? 7.018 : 1.966) });
        this.part(seat, this.box, black, 0, 0.04, 0, 0.18, 0.16, 0.471);
        this.rod(seat, aqua, 0, 0, 0, 0, -0.949, 0, 0.056);
        this.rod(seat, aqua, 0, -0.938, 0, 0.806, -1.477, 0, 0.043);
        this.rod(seat, aqua, 0, -0.938, 0, -0.806, -1.477, 0, 0.043);
        this.part(seat, this.ball, aqua, 0, -1.369, 0, 0.963, 0.294, 0.791);
        this.part(seat, this.box, cream, 0, -1.51, 0, 1.73, 0.069, 1.039);
        this.part(seat, this.box, shade, 0, -2.68, 0, 1.772, 0.197, 0.844);
        this.part(seat, this.box, aqua, 0, -2.332, 0.372, 1.794, 0.723, 0.29);
        this.part(seat, this.box, cream, 0, -2.329, 0.524, 1.477, 0.518, 0.056);
        this.rod(seat, aqua, -0.82, -2.162, -0.381, 0.82, -2.162, -0.381, 0.044);
        for (const side of [-1, 1]) {
          this.rod(seat, shade, side * 0.821, -2.162, -0.381, side * 0.821, -2.162, 0.395, 0.044);
          this.rod(seat, aqua, side * 0.821, -2.77, 0, side * 0.821, -1.41, 0, 0.042);
          if ((j + side) % 3 === 0) continue;
          const x = side * 0.392;
          this.part(
            seat,
            this.ball,
            [0xc54e24, 0x17678f, 0xf8c464, 0xf6ebdb][(j + side + 1) % 4]!,
            x,
            -2.284,
            0.079,
            0.197,
            0.329,
            0.143,
          );
          this.part(seat, this.ball, 0xa97451, x, -1.887, 0.061, 0.121, 0.152, 0.131);
          this.part(seat, this.ball, black, x, -1.788, 0.079, 0.128, 0.088, 0.14);
          for (const leg of [-0.095, 0.095]) {
            this.rod(seat, black, x + leg, -2.45, 0.073, x + leg, -2.437, -0.482, 0.082);
            this.rod(seat, black, x + leg, -2.437, -0.482, x + leg, -2.899, -0.372, 0.065);
          }
        }
      }
    }
  }
  private runLift(time: number) {
    for (const { seat, direction, start } of this.chairs) {
      const along = (start + time * 2.133) % 240;
      const t = (along % 48) / 48;
      this.place(
        seat,
        12535 + (direction > 0 ? along : 240 - along),
        direction > 0 ? -3.96 : -7.83,
      );
      seat.position.y += 9.36 - 1.372 * 4 * t * (1 - t);
      if (direction < 0) seat.rotation.y += Math.PI;
    }
  }

  private buildWheel() {
    const white = 0xf6ecda,
      steel = 0x717f8a,
      yellow = 0xffb337,
      red = 0xdb342f;
    this.midway.add(this.wheel);
    this.wheel.position.y = 14.267;
    for (const side of [-1, 1]) {
      for (const x of [-5.635, 5.635]) {
        this.rod(this.midway, red, x, -0.23, side * 3.731, 0, 14.267, side * 1.883, 0.307);
        this.rod(this.midway, white, x, 0.14, side * 3.732, -x * 0.535, 6.642, side * 2.941, 0.099);
      }
      this.rod(this.midway, steel, -5.49, 0.71, side * 3.658, 5.49, 0.71, side * 3.658, 0.143);
      this.part(
        this.wheel,
        this.cylinder,
        red,
        0,
        0,
        side * 1.633,
        1.611,
        0.419,
        1.611,
      ).rotation.x = Math.PI / 2;
      this.part(
        this.wheel,
        this.cylinder,
        yellow,
        0,
        0,
        side * 1.891,
        0.961,
        0.144,
        0.961,
      ).rotation.x = Math.PI / 2;
    }
    this.rod(this.midway, steel, 0, 14.267, -2.15, 0, 14.267, 2.15, 0.317);
    const count = 20;
    for (let j = 0; j < count; j++) {
      const a = (j * Math.PI * 2) / count,
        b = a + (Math.PI * 2) / count;
      const x = Math.cos(a),
        y = Math.sin(a),
        u = Math.cos(b),
        v = Math.sin(b);
      for (const side of [-1, 1]) {
        const z = side * 1.358;
        for (const r of [10.34, 12.47]) {
          this.rod(this.wheel, r < 12 ? yellow : white, r * x, r * y, z, r * u, r * v, z, 0.126);
        }
        this.rod(this.wheel, white, 0, 0, z, 12.47 * x, 12.47 * y, z, 0.089);
        this.rod(this.wheel, white, 10.34 * x, 10.34 * y, z, 12.47 * u, 12.47 * v, z, 0.074);
        this.rod(this.wheel, white, 10.34 * u, 10.34 * v, z, 12.47 * x, 12.47 * y, z, 0.074);
        this.part(this.wheel, this.ball, red, 12.47 * x, 12.47 * y, z, 0.248, 0.248, 0.207);
      }
      this.rod(this.wheel, steel, 12.47 * x, 12.47 * y, -1.36, 12.47 * x, 12.47 * y, 1.36, 0.093);
      const cab = new Group();
      cab.position.set(12.47 * x, 12.47 * y, 0);
      this.wheel.add(cab);
      this.cabins.push(cab);
      const colour = [red, 0xeb9331, 0x118b9c, 0x4372aa, 0xbf3b6a][j % 5]!;
      this.part(cab, this.cylinder, colour, 0, -1.127, 0, 1.066, 0.693, 0.851);
      this.part(cab, this.cylinder, white, 0, -0.807, 0, 1.109, 0.102, 0.88);
      this.part(cab, this.ball, colour, 0, -0.078, 0, 1.211, 0.293, 1.017);
      for (const s of [-1, 1]) {
        this.rod(cab, white, s * 0.655, -0.833, 0.488, s * 0.655, -0.083, 0.488, 0.055);
        this.rod(cab, white, s * 0.655, -0.833, -0.488, s * 0.655, -0.083, -0.488, 0.055);
      }
    }
  }
  private place(g: Group, d: number, lane: number) {
    const p = this.course.place(d, lane, this.point);
    g.position.set(p.x, p.y, p.z);
    g.rotation.y = p.heading;
  }
  update(metres: number, time: number) {
    this.float.visible = Math.abs(metres - 2243) < 190;
    this.team.visible = Math.abs(metres - 4558) < 210;
    this.midway.visible = Math.abs(metres - 12682) < 265;
    if (this.float.visible) {
      // Let the flatbed advance with the procession. The hat rocks on its pivot.
      const travel = 22 * Math.tanh((metres - 2230) / 130) + 0.57 * Math.sin(time * 0.8);
      this.place(this.float, 2234.6 + travel, -7.85);
      this.float.rotation.order = 'YXZ';
      this.float.rotation.x = this.point.pitch;
      this.hat.rotation.z = -0.15 + 0.168 * Math.sin(time * 1.55);
      for (const axle of this.floatWheels) axle.rotation.x = -travel / 0.54;
    }

    this.guard.visible = Math.abs(metres - 6910) < 203;
    if (this.team.visible) {
      // The field runs alongside the bike. Keep the lead pair in sight as
      // the rider enters the straight, then let them pull ahead at the turn.
      const travel = 104 * Math.tanh((metres - 4540) / 113);
      this.place(this.team, 4542.09 + travel, -11.45);
      this.team.rotation.order = 'YXZ';
      this.team.rotation.x = this.point.pitch;
      this.team.position.y += 0.163;
      for (const axle of this.wagonWheels) axle.rotation.x = -(travel + time * 1.95) / 0.618;
    }
    if (this.guard.visible) {
      const travel = 58 * Math.tanh((metres - 6910) / 80);
      this.place(this.guard, 6914 + travel, -15.55);
      this.guard.position.y += 0.163;
      this.guard.rotation.order = 'YXZ';
      this.guard.rotation.x = this.point.pitch;
      this.flags.forEach((pole, i) => {
        pole.rotation.x = 0.255 + 0.088 * Math.sin(time * 4 + i);
        pole.rotation.y = 0.166 * Math.sin(time * 6.92 + i);
      });
    }
    this.gallop(time);
    this.poses.standardAngle = this.guard.visible ? this.flags[0]!.rotation.x : null;
    this.poses.wagonAxle = this.team.visible ? this.wagonWheels[0]!.rotation.x : null;

    this.river.visible = Math.abs(metres - 9123) < 213;
    if (this.river.visible) {
      for (let i = 0; i < this.ripples.length; i++) {
        const fleck = this.ripples[i]!;
        const fraction = (i * 0.327 + time * 0.017) % 1;
        fleck.position.z = (0.5 - fraction) * 73;
        fleck.scale.x = (0.041 + (i % 3) * 0.044) * Math.sin(Math.PI * fraction);
      }
    }
    this.poses.rippleTravel = this.river.visible ? this.ripples[0]!.position.z : null;
    this.lift.visible = Math.abs(metres - 12655) < 265;
    if (this.lift.visible) this.runLift(time);
    this.poses.chairTravel = this.lift.visible ? this.chairs[0]!.seat.position.x : null;
    if (this.midway.visible) {
      this.wheel.rotation.z = time * 0.073;
      for (const cab of this.cabins) cab.rotation.z = -this.wheel.rotation.z;
    }
    this.band.visible = Math.abs(metres - 133) < 135;
    if (this.band.visible) {
      const beat = Math.sin(time * 6.6);
      for (let i = 0; i < this.mallets.length; i++)
        this.mallets[i]!.rotation.z = (i % 2 ? 1 : -1) * (0.17 + (i % 2 ? 1 : -1) * 0.16 * beat);
      for (let i = 0; i < this.boots.length; i++)
        this.boots[i]!.rotation.x = (i % 2 ? 1 : -1) * 0.265 * beat;
    }
    this.poses.bassMallet = this.band.visible ? this.mallets[0]!.rotation.z : null;
    this.poses.hatTip = this.float.visible ? this.hat.rotation.z : null;
    for (const rig of this.assemblies) if (rig.visible) rig.updateMatrixWorld(true);
    for (const { rig, parts, batch } of this.batches) {
      batch.visible = rig.visible;
      if (!rig.visible) continue;
      for (let i = 0; i < parts.length; i++) batch.setMatrixAt(i, parts[i]!.matrixWorld);
      batch.instanceMatrix.needsUpdate = true;
    }
    this.poses.floatAxle = this.float.visible ? this.floatWheels[0]!.rotation.x : null;
    this.poses.horseStride = this.team.visible ? this.legs[0]!.leg.rotation.x : null;
    this.poses.wheelAngle = this.midway.visible ? this.wheel.rotation.z : null;
  }
  frameView(metres: number, camera: Vector3, ahead: CoursePlace) {
    for (const [station, distance, lane, pitch, lift, follow] of views) {
      const gap = Math.abs(station - metres);
      if (gap >= 72) continue;
      // Preserve the bearing relative to the rider. A fixed point can
      // pull the camera backwards as the rider passes the landmark.
      const rider = this.course.place(metres, 0, this.point);
      const p = this.course.place(distance + metres, lane, this.target);
      const t = 1 - gap / 72;
      roadView(
        camera,
        ahead,
        rider,
        p.x,
        p.z,
        t * t * (3 - 2 * t),
        lift,
        pitch,
        follow,
        'panorama',
      );
      return;
    }
  }
  get sideLandmark() {
    return this.team.position;
  }
  report() {
    return this.poses;
  }
  dispose() {
    this.root.clear();
    for (const { batch } of this.batches) batch.dispose();
    this.batches.length = 0;
    for (const resource of [
      this.box,
      this.cylinder,
      this.ball,
      this.rim,
      ...this.maps,
      this.paint,
      this.brim,
      this.crown,
      this.ribbon,
      this.bell,
      this.canvas,
      this.hoop,
      ...Object.values(this.materials),
    ])
      resource.dispose();
  }
}
