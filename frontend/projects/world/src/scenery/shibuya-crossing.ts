import { roadView } from './road-view';
import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  Object3D,
  PlaneGeometry,
  RepeatWrapping,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  BufferGeometry,
  Float32BufferAttribute,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import { color, float, mix, sin, smoothstep, texture, uniform, uv, vec2 } from 'three/tsl';
import type { Course, CoursePlace } from './course';

const COUNT = 96;
const lap = 4075;
const scratch = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });

// The first four groups occupy the perimeter walks. The fifth is the wide diagonal.
const paths = [
  [0, -15.1],
  [0, 15.1],
  [Math.PI / 2, -15],
  [Math.PI / 2, 15],
  [Math.PI / 4, 0],
] as const;

// Build the seams into a single transparent canopy. A second translucent sphere would
// double the number of blended layers in the most crowded part of the ride.
function umbrellaGeometry() {
  const xyz: number[] = [],
    colors: number[] = [];
  function vertex(angle: number, radius: number, height: number, value: number) {
    xyz.push(Math.sin(angle) * radius, height, Math.cos(angle) * radius);
    colors.push(value, value, value);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      b = a + Math.PI / 4;
    const shade = [0.65, 0.86, 0.94, 0.77, 0.6, 0.58, 0.75, 0.83][i]!;
    for (const [start, end, value] of [
      [a, a + 0.028, 0.22],
      [a + 0.028, b, shade],
    ] as const) {
      vertex(a, 0, 1, value);
      vertex(start, 0.64, 0.72, value);
      vertex(end, 0.64, 0.72, value);
      vertex(start, 0.64, 0.72, value);
      vertex(start, 1, 0, value * 0.64);
      vertex(end, 1, 0, value * 0.74);
      vertex(start, 0.64, 0.72, value);
      vertex(end, 1, 0, value * 0.74);
      vertex(end, 0.64, 0.72, value);
    }
  }
  const panel = new BufferGeometry();
  panel.setAttribute('position', new Float32BufferAttribute(xyz, 3));
  panel.setAttribute('color', new Float32BufferAttribute(colors, 3));
  return panel;
}

type Detail = [
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
  depth: number,
  tint: number,
  tilt?: number,
];

function carriages() {
  const pieces: Detail[] = [];
  for (let car = -1; car <= 1; car++) {
    const x = car * 15.4;
    pieces.push(
      [x, 1.35, 0, 15, 2.64, 2.96, 0xb5c4cf],
      [x, 2.69, 0, 14.9, 0.19, 3.05, 0xd5dad7],
      [x, 2.96, 0, 7.3, 0.41, 2.1, 0x748391],
      [x, 0.07, 0, 14.4, 0.32, 2.89, 0x1f2331],
    );
    if (car !== 1) pieces.push([x + 7.71, 1.36, 0, 0.45, 2.52, 2.42, 0x263342]);
    for (const side of [-1, 1]) {
      for (const door of [-5, 0, 5]) {
        const u = x + door;
        pieces.push(
          [u, 1.27, side * 1.51, 1.54, 2.42, 0.082, 0xa7d855],
          [u, 1.31, side * 1.56, 0.051, 2.46, 0.033, 0x445442],
        );
        for (const j of [-1, 1]) {
          pieces.push(
            [u + 0.36 * j, 1.71, side * 1.56, 0.46, 1.04, 0.04, 0x3e574c],
            [u + 0.36 * j, 1.74, side * 1.59, 0.4, 0.89, 0.02, 0xfaf6d0],
          );
        }
      }
      for (const gap of [-6.67, -2.5, 2.5, 6.67]) {
        const u = x + gap;
        const span = Math.abs(gap) > 3 ? 1.17 : 2.94;
        pieces.push(
          [u, 1.71, side * 1.51, span, 1.19, 0.062, 0x344253],
          [u, 1.71, side * 1.56, span - 0.11, 1.04, 0.047, 0xffefbf],
        );
        for (let i = 0; i < 3 && span > 2; i++) {
          const a = u + (i - 1) * 0.66;
          const h = (car + i + side) % 2 ? 0.34 : 0.51;
          pieces.push(
            [a, 1.19 + h * 0.5, side * 1.6, 0.44, h, 0.05, 0x343548],
            [a, 1.24 + h, side * 1.61, 0.24, 0.24, 0.05, 0x4b4554],
          );
        }
      }
    }
  }
  for (const side of [-1, 1]) {
    pieces.push(
      [side * 22.94, 1.38, 0, 0.18, 2.78, 3.04, 0x99d451],
      [side * 23.07, 1.66, 0, 0.12, 1.93, 2.78, 0x142133],
      [side * 23.17, 2.31, 0, 0.08, 0.21, 1.58, 0xfff3cf],
    );
    for (const j of [-1, 1])
      pieces.push([
        side * 23.17,
        2.33,
        j * 1.11,
        0.08,
        0.2,
        0.22,
        side === 1 ? 0xfffbdc : 0xff3729,
      ]);
  }
  return pieces;
}

export class ShibuyaCrossing {
  readonly root = new Group();
  readonly materials = {
    TokyoFrontages: new MeshBasicMaterial({ side: DoubleSide }),
    Tokyo109: new MeshBasicNodeMaterial({ side: DoubleSide }),
    TokyoScreen: new MeshBasicNodeMaterial({ side: DoubleSide }),
    TokyoWetRoad: new MeshBasicNodeMaterial({ side: DoubleSide }),
  };
  private readonly poses = {
    pedestrianKnee: null as number | null,
    screenGlow: null as number | null,
    canopyHeight: null as number | null,
    pavementGlow: null as number | null,
    trainPosition: null as number | null,
    frontWheelAngle: null as number | null,
    lanternSwing: null as number | null,
  };
  private readonly displayTint = uniform(new Color(0xffffff));
  private readonly sweep = uniform(0);
  private readonly body = new BoxGeometry();
  private readonly round = new SphereGeometry(1, 7, 5);
  private readonly umbrella = umbrellaGeometry();
  private readonly shaft = new CylinderGeometry(0.013, 0.013, 1, 5);
  private readonly crowd = new Group();
  private readonly walk = new Group();
  private readonly wait = new Group();
  private readonly bronze = new Mesh(
    new PlaneGeometry(2.45, 4.12),
    new MeshBasicMaterial({ alphaTest: 0.4, side: DoubleSide }),
  );
  private readonly train = new Group();
  private readonly taxi = new Group();
  private readonly wheels: Group[] = [];
  private readonly tyre = new CylinderGeometry(0.318, 0.318, 0.194, 16);
  private readonly hub = new CylinderGeometry(0.191, 0.191, 0.214, 12);
  private readonly tyrePaint = new MeshBasicMaterial({ color: 0x12111b });
  private readonly hubPaint = new MeshBasicMaterial({ color: 0x9ba8bc });
  private readonly eave = new Group();
  private readonly paper = new MeshBasicMaterial({ color: 0xff933c });
  private readonly dummy = new Object3D();
  private readonly place = scratch();
  private readonly target = scratch();
  private readonly coats = this.batch(this.round, COUNT);
  private readonly heads = this.batch(this.round, COUNT);
  private readonly legs = this.batch(this.body, COUNT * 4);
  private readonly feet = this.batch(this.body, COUNT * 2);
  private readonly arms = this.batch(this.body, COUNT * 2);
  private readonly bags = this.batch(this.body, COUNT);
  private readonly pools = this.batch(this.round, COUNT);
  private readonly hair = this.batch(this.round, COUNT);
  private readonly poles = this.batch(this.shaft, COUNT);
  private readonly covers = this.batch(this.umbrella, COUNT, true);

  private readonly groups = [
    this.coats,
    this.heads,
    this.legs,
    this.arms,
    this.feet,
    this.bags,
    this.pools,
    this.hair,
    this.poles,
    this.covers,
  ];
  private readonly vehicles: InstancedMesh<BoxGeometry, MeshBasicMaterial>[] = [];
  static async load(course: Course) {
    const loader = new TextureLoader();
    const files = [
      'shibuya-frontages',
      'shibuya-109',
      'shibuya-broadcast',
      'fishhill-tarmac',
      'shibuya-hachiko',
    ];
    const results = await Promise.allSettled(
      files.map((f) => loader.loadAsync('courses/' + f + '.webp')),
    );
    const maps = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const error = results.find((r) => r.status === 'rejected');
    if (error) {
      maps.forEach((t) => t.dispose());
      throw error.reason;
    }
    return new ShibuyaCrossing(course, maps);
  }
  private batch(g: BufferGeometry, count: number, clear = false) {
    const b = new InstancedMesh(
      g,
      new MeshBasicMaterial({
        transparent: clear,
        opacity: clear ? 0.72 : 1,
        vertexColors: clear,
        depthWrite: !clear,
        side: DoubleSide,
      }),
      count,
    );
    b.frustumCulled = false;
    this.crowd.add(b);
    return b;
  }
  private constructor(
    private readonly course: Course,
    private readonly maps: Texture[],
  ) {
    for (const t of maps) {
      t.colorSpace = SRGBColorSpace;
      t.flipY = false;
    }
    const [front, number, screen, road] = maps as [Texture, Texture, Texture, Texture];
    road.wrapS = road.wrapT = RepeatWrapping;
    front.wrapS = front.wrapT = RepeatWrapping;
    this.materials.TokyoFrontages.map = front;
    // Isolate the existing sign’s red lettering and white keyline from its gray field.
    const ink = texture(number).rgb;
    this.materials.Tokyo109.colorNode = mix(
      mix(color(0x4b5369), color(0xfff3ec), smoothstep(0.67, 0.89, ink.g)),
      color(0xff216e),
      smoothstep(0.085, 0.646, ink.r.sub(ink.g)),
    );
    const portrait = maps[4]!;
    portrait.flipY = true;
    this.bronze.material.map = portrait;
    const dog = course.place(132, -13.4),
      approach = course.place(118);
    this.bronze.position.set(dog.x, dog.y + 2.46, dog.z);
    this.bronze.rotation.y = Math.atan2(approach.x - dog.x, approach.z - dog.z);
    this.wetLight(front, screen, road);

    const colors = [
      0x222c41, 0x9b365f, 0x38484b, 0x495579, 0x806564, 0x7d405e, 0xba9982, 0xb6cbcf, 0x483847,
    ];
    const domes = [
      0xb7dee1, 0x364664, 0x202537, 0xfaeaf7, 0xf3dce5, 0xedeafa, 0x51405e, 0x303449, 0xbddaf1,
      0xda495b, 0x88869e,
    ];
    const shade = new Color();
    for (let i = 0; i < COUNT; i++) {
      this.coats.setColorAt(i, shade.setHex(colors[i % colors.length]!));
      this.heads.setColorAt(i, shade.setHex([0xe2b29c, 0xb08068, 0xc99b86, 0x875749][i % 4]!));
      this.hair.setColorAt(i, shade.setHex(0x292332));
      this.covers.setColorAt(i, shade.setHex(domes[i % domes.length]!));
      this.poles.setColorAt(i, shade.setHex(0x9ca5ad));
      this.bags.setColorAt(i, shade.setHex([0x212838, 0x3a3136, 0x82634f][i % 3]!));
      this.pools.setColorAt(i, shade.setHex(0x171929));
      for (let j = 0; j < 2; j++) {
        this.arms.setColorAt(i * 2 + j, shade.setHex(colors[i % colors.length]!));
        this.feet.setColorAt(i * 2 + j, shade.setHex(i % 3 ? 0x1c1e2c : 0xc3c2c4));
        this.legs.setColorAt(i * 4 + j * 2, shade.setHex(i % 4 ? 0x343748 : 0x6f7b90));
        this.legs.setColorAt(i * 4 + j * 2 + 1, shade);
      }
    }
    this.crowd.add(this.walk, this.wait);
    this.crossingLights();
    this.details(this.train, carriages());
    this.assembleCab();
    this.hangLanterns();
    this.root.add(this.bronze, this.crowd, this.train, this.taxi, this.eave);
  }

  private crossingLights() {
    const stop = 0xff364c,
      go = 0x42ffbf;
    for (const [group, crossing] of [
      [this.walk, true],
      [this.wait, false],
    ] as const) {
      const parts: Detail[] = [];
      const level = crossing ? 2.56 : 2.99;
      const lamp = crossing ? go : stop;
      for (const side of [-1, 1]) {
        const z = side * 18.06;
        parts.push(
          [
            17.04,
            5.69,
            side * 13.84 + (crossing ? -0.68 : 0.68),
            0.064,
            0.435,
            0.435,
            crossing ? stop : go,
          ],
          [17.04, level, z, 0.08, 0.176, 0.088, lamp],
          [17.04, level + 0.146, z, 0.08, 0.081, 0.081, lamp],
          [17.04, level - 0.11, z - (crossing ? 0.078 : 0.036), 0.083, 0.121, 0.052, lamp],
          [17.04, level - 0.11, z + (crossing ? 0.078 : 0.036), 0.083, 0.121, 0.052, lamp],
        );
      }
      this.details(group, parts);
    }
  }

  private wetLight(front: Texture, screen: Texture, road: Texture) {
    const lateral = uv().x;
    // The glTF texture origin is at the top left. Restore the along-road coordinate in metres.
    const along = float(1).sub(uv().y);
    const aggregate = texture(road, vec2(lateral, along).div(4.2)).rgb;
    const wet = texture(road, vec2(lateral.mul(0.27), along.mul(0.063))).rgb;
    const asphalt = aggregate.mul(color(0x676a87)).mul(wet.g.add(0.73));
    const ripple = aggregate.r
      .sub(0.17)
      .mul(0.29)
      .add(sin(along.mul(4.9)).mul(0.007));
    const shop = texture(
      front,
      vec2(
        lateral
          .mul(0.092)
          .add(ripple)
          .add(sin(along.mul(0.024)).mul(0.47)),
        along.mul(0.0096).add(wet.g.mul(0.075)),
      ),
      3.3,
    ).rgb;
    // Stretch one billboard reflection down the approach to the screen. Its highlight and the
    // display use the same clock, including pause, and a broad mask breaks it up in the gutter.
    const spread = lateral.mul(0.055).add(0.29).add(ripple);
    const reflection = texture(screen, vec2(spread, along.sub(789).mul(0.022)).clamp(0, 1), 4).rgb;
    const footprint = smoothstep(0.08, 0.22, spread)
      .mul(smoothstep(0.76, 0.97, spread).oneMinus())
      .mul(smoothstep(782, 813, along))
      .mul(smoothstep(828, 841, along).oneMinus());
    const shine = sin(lateral.mul(2.55).add(wet.r.mul(5)).add(along.mul(0.052)))
      .mul(0.29)
      .add(0.54);
    const gutter = smoothstep(1, 11, lateral.abs());
    const reflected = shop.mul(shine).mul(gutter.mul(0.27).add(0.068));
    this.materials.TokyoWetRoad.colorNode = asphalt
      .add(reflected)
      .add(reflection.mul(this.displayTint).mul(footprint).mul(shine).mul(0.242));
    const scan = sin(uv().x.mul(6.28).add(this.sweep)).mul(0.18).add(1);
    this.materials.TokyoScreen.colorNode = texture(screen).rgb.mul(this.displayTint).mul(scan);
  }

  private details(parent: Group, pieces: Detail[]) {
    const group = new InstancedMesh(this.body, new MeshBasicMaterial(), pieces.length);
    const paint = new Color();
    for (const [i, [x, y, z, w, h, d, tint, tilt]] of pieces.entries()) {
      this.pose(group, i, x, y, z, w, h, d, tilt);
      group.setColorAt(i, paint.setHex(tint));
    }
    parent.add(group);
    this.vehicles.push(group);
  }

  private assembleCab() {
    const black = 0x191b27,
      paint = 0x213243,
      silver = 0xbcc8cd,
      window = 0x526d79,
      amber = 0xffbd5c;
    const body: Detail[] = [
      [0, 0.029, 0, 1.89, 0.018, 4.7, 0x111525],
      [0, 0.565, 0, 1.824, 0.56, 4.55, black],
      [0, 0.861, 0, 1.82, 0.182, 4.47, paint],
      [0, 1.251, 0.21, 1.69, 0.62, 2.42, window],
      [0, 1.614, 0.218, 1.73, 0.14, 2.56, paint],
      [0, 1.69, 0.218, 1.66, 0.036, 2.5, silver],
      [0, 1.768, 0.051, 0.68, 0.14, 0.38, black],
      [0, 1.885, 0.051, 0.61, 0.185, 0.33, amber],
      [0, 1.885, 0.219, 0.33, 0.126, 0.025, 0xfbfff4],
      [0, 1.216, -1.106, 1.68, 0.705, 0.073, 0x6c8a9f, 0.34],
      [0, 1.216, 1.528, 1.68, 0.705, 0.073, 0x344957, -0.34],
      [0, 0.597, 2.29, 1.71, 0.099, 0.061, silver],
      [0, 0.399, 2.293, 1.8, 0.128, 0.093, paint],
      [0, 0.711, 2.306, 0.48, 0.204, 0.042, 0x20634d],
      [0, 0.767, 2.332, 0.39, 0.046, 0.024, 0xffefd7],
      [0, 0.671, 2.332, 0.291, 0.043, 0.024, 0xfadbc2],
      [0, 0.624, -2.31, 0.84, 0.192, 0.091, silver],
      [0, 0.697, -2.36, 0.77, 0.069, 0.042, black],
    ];
    for (const side of [-1, 1]) {
      body.push(
        [side * 0.69, 0.783, 2.268, 0.379, 0.196, 0.133, 0xff454f],
        [side * 0.824, 0.786, 2.339, 0.074, 0.159, 0.039, 0xffaf40],
        [side * 0.656, 0.753, -2.294, 0.451, 0.19, 0.094, 0xfff7dd],
        [side * 0.895, 0.851, 0.091, 0.045, 0.086, 4.41, amber],
        [side * 0.898, 0.671, 0.091, 0.057, 0.042, 4.41, silver],
        [side * 0.855, 1.247, 0.191, 0.063, 0.63, 0.107, black],
        [side * 0.85, 1.247, -1.113, 0.063, 0.7, 0.097, paint, 0.34],
        [side * 0.85, 1.247, 1.528, 0.063, 0.7, 0.097, paint, -0.34],
        [side * 0.852, 1.557, 0.21, 0.061, 0.06, 2.42, silver],
        [side * 0.919, 0.961, -1.239, 0.264, 0.065, 0.056, black],
        [side * 1.056, 1.026, -1.217, 0.164, 0.107, 0.093, paint],
      );
      for (const longitudinal of [-1.446, 1.471]) {
        body.push([side * 0.922, 0.786, longitudinal * 0.409, 0.056, 0.039, 0.232, silver]);
        const wheel = new Group();
        wheel.position.set(side * 0.835, 0.326, longitudinal);
        const rubber = new Mesh(this.tyre, this.tyrePaint);
        const hub = new Mesh(this.hub, this.hubPaint);
        rubber.rotation.z = hub.rotation.z = Math.PI / 2;
        wheel.add(rubber, hub);
        this.details(wheel, [
          [side * 0.113, 0, 0, 0.021, 0.073, 0.349, 0x45505d],
          [side * 0.113, 0, 0, 0.021, 0.349, 0.073, 0x45505d],
          [side * 0.129, 0, 0, 0.032, 0.092, 0.092, silver],
        ]);
        this.wheels.push(wheel);
        this.taxi.add(wheel);
      }
    }
    this.details(this.taxi, body);
  }

  private hangLanterns() {
    // The cords pivot at the end of the eave, just in front of the fabric curtain.
    const p = this.course.place(2664.2, -25.94);
    this.eave.position.set(p.x, p.y + 3.806, p.z);
    this.eave.rotation.y = p.heading;
    for (let i = -2; i <= 2; i++) {
      const pivot = new Group();
      pivot.position.x = i * 1.215;
      const paper = new Mesh(this.round, this.paper);
      paper.scale.set(0.348, 0.43, 0.337);
      paper.position.y = -0.752;
      pivot.add(paper);
      this.details(pivot, [
        [0, -0.18, 0, 0.034, 0.366, 0.034, 0xd8ae84],
        [0, -0.36, 0, 0.376, 0.076, 0.383, 0x391b26],
        [0, -1.135, 0, 0.371, 0.073, 0.37, 0x391b26],
        [0, -0.717, 0.338, 0.057, 0.324, 0.024, 0x50252b],
        [0, -0.619, 0.338, 0.211, 0.046, 0.024, 0x50252b],
        [0, -0.793, 0.338, 0.164, 0.036, 0.024, 0x50252b],
      ]);
      this.eave.add(pivot);
    }
  }

  private pose(
    batch: InstancedMesh,
    index: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tilt = 0,
    heading = 0,
  ) {
    this.dummy.position.set(x, y, z);
    this.dummy.scale.set(w, h, d);
    this.dummy.rotation.set(tilt, heading, 0, 'YXZ');
    this.dummy.updateMatrix();
    batch.setMatrixAt(index, this.dummy.matrix);
  }

  private sidewalk(time: number) {
    // Reuse the same instances for the smaller groups outside the restaurants.
    this.crowd.position.set(0, 0, 0);
    this.crowd.rotation.y = 0;
    this.walk.visible = false;
    this.wait.visible = false;
    const count = 16;
    for (let i = 0; i < count; i++) {
      const side = i % 2 ? 1 : -1;
      const along = (time * 1.29 + Math.floor(i / 2) * 9.33 + side * 3.48) % 74.64;
      const v = this.course.place(2660 + (along - 37.32) * side, 12.52 * side, this.place);
      this.walker(i, v.x, v.z, v.y + 0.155, v.heading + (side === 1 ? Math.PI : 0), along, true);
    }
    this.submitCrowd(count);
  }

  private submitCrowd(count: number) {
    for (const group of this.groups) {
      group.count = (group.instanceMatrix.count * count) / COUNT;
      group.instanceMatrix.needsUpdate = true;
    }
  }

  private commuters(time: number) {
    const p = this.course.place(745, 0, this.place);
    this.crowd.position.set(p.x, p.y + 0.07, p.z);
    this.crowd.rotation.y = p.heading + Math.PI / 2;
    // Keep the race lane open. Transverse groups meet at the two sides of the
    // bike corridor and turn back; the outside walks link corner to corner.
    const elapsed = time % 25;
    this.walk.visible = elapsed < 18.6;
    this.wait.visible = !this.walk.visible;
    const phase = Math.floor(time / 25) % 2 === 0 ? 1 : -1;
    for (let i = 0; i < COUNT; i++) {
      const walk = i % 6;
      const [angle, offset] = paths[Math.min(4, walk)]!;
      const side = Math.floor(i / 6) % 2 === 0 ? 1 : -1;
      // Stagger each stream without making anyone miss the closing signal.
      // Each easing curve runs from zero to one and has a positive slope throughout.
      const row = Math.floor(i / 12);
      const progress = Math.min(elapsed / 18, 1);
      const spread = Math.sin(progress * Math.PI);
      const local = progress + spread * (walk >= 4 ? 0.127 : walk < 2 ? -0.112 : 0.04);
      const crossing = local > 0 && local < 1;
      const track =
        walk < 2
          ? side * (0.63 + (row % 2) * 1.18)
          : walk < 4
            ? ((row % 4) - 1.5) * 1.22
            : (walk === 4 ? -1 : 1) * (0.68 + (row % 2) * 1.2);
      const lane = track + offset;
      // At red each corner has its own queue. On green, open the space between rows.
      const pair = Math.floor(row / 2);
      const advance = 2 * local - 1;
      let dist = phase * side * advance * 18.96 + side * (1.5 - pair) * (1.23 + spread * 2.6);
      let direction = phase * side;
      if (walk >= 2) {
        const near = walk < 4 ? 3.65 : 7.15;
        const reach = walk < 4 ? 14.3 : 21.3;
        const line = walk < 4 ? Math.floor(row / 4) : pair;
        dist = side * (near + Math.abs(advance) * reach + line * (1.26 + 1.22 * spread));
        direction = advance > 0 ? side : -side;
      }
      const x = dist * Math.cos(angle) - lane * Math.sin(angle);
      const z = -dist * Math.sin(angle) - lane * Math.cos(angle);
      const face = Math.atan2(Math.cos(angle) * direction, -Math.sin(angle) * direction);
      const kerb = Math.abs(x) > 15 && Math.abs(z) > 19 ? 0.069 : 0;
      this.walker(i, x, z, kerb, face, dist * direction, crossing);
    }
    this.submitCrowd(COUNT);
  }

  private walker(
    i: number,
    x: number,
    z: number,
    base: number,
    face: number,
    travel: number,
    crossing: boolean,
  ) {
    const size = 0.92 + 0.035 * ((i * 13) % 6);
    const dx = Math.sin(face),
      dz = Math.cos(face);
    // One complete stride for every 1.54 metres covered, even as the queues fan out.
    const step = (travel * Math.PI * 2) / 1.54 + i;
    const stride = crossing ? Math.sin(step) * 0.51 : 0;
    const bob = base + (crossing ? 0.037 * Math.cos(step * 2) : 0);
    const hip = 0.81 * size + bob;
    for (let leg = 0; leg < 2; leg++) {
      const sideOffset = leg === 0 ? -1 : 1;
      const across = 0.103 * sideOffset;
      const angle = stride * sideOffset;
      const upperY = hip - 0.19 * size;
      const fx = x + across * dz;
      const fz = z - across * dx;
      const bend = crossing ? Math.max(0, Math.cos(step) * sideOffset) * 0.46 : 0;
      const upper = angle - bend * 0.46;
      const lower = angle + bend;
      const knee = -0.37 * size * Math.sin(upper);
      const foot = knee - 0.37 * size * Math.sin(lower);
      this.pose(
        this.legs,
        i * 4 + 2 * leg,
        fx + dx * knee * 0.5,
        upperY,
        fz + dz * knee * 0.5,
        0.157,
        size * 0.43,
        0.17,
        upper,
        face,
      );
      this.pose(
        this.legs,
        i * 4 + 2 * leg + 1,
        fx + dx * (knee + foot) * 0.5,
        base + 0.26 * size + bend * 0.15,
        fz + dz * (knee + foot) * 0.5,
        0.14,
        0.39 * size,
        0.14,
        lower,
        face,
      );
      if (i === 0 && leg === 0) this.poses.pedestrianKnee = this.dummy.rotation.x;
      this.pose(
        this.feet,
        i * 2 + leg,
        fx + dx * (foot + 0.056),
        base + 0.064 + bend * 0.25,
        fz + dz * (foot + 0.056),
        0.16,
        0.11,
        0.268,
        0,
        face,
      );
      const hand = leg === 0 ? -0.45 : -angle * 0.78;
      const arm = 0.26 * Math.sin(-hand);
      this.pose(
        this.arms,
        i * 2 + leg,
        x + dz * across * 2.4 + dx * arm,
        1.07 * size + bob,
        z - dx * across * 2.4 + dz * arm,
        0.124,
        0.56 * size,
        0.148,
        hand,
        face,
      );
    }
    this.pose(this.coats, i, x, 1.066 * size + bob, z, 0.267, 0.449 * size, 0.187, 0.076, face);
    this.pose(
      this.bags,
      i,
      x - dx * 0.197,
      1.12 * size + bob,
      z - dz * 0.197,
      0.32,
      i % 4 ? 0.4 : 0.23,
      0.15,
      0.071,
      face,
    );
    this.pose(
      this.heads,
      i,
      x + 0.054 * dx,
      1.555 * size + bob,
      z + 0.054 * dz,
      0.145,
      0.172,
      0.149,
      0,
      face,
    );
    this.pose(
      this.hair,
      i,
      x + 0.028 * dx,
      1.648 * size + bob,
      z + 0.028 * dz,
      0.158,
      0.116,
      0.165,
      0,
      face,
    );
    const centerX = x - 0.243 * dz + 0.18 * dx;
    const centerZ = z + 0.243 * dx + 0.18 * dz;
    const height = 1.88 * size + bob;
    this.pose(this.poles, i, centerX, 1.56 * size + bob, centerZ, 1, 1.34 * size, 1);
    this.pose(this.covers, i, centerX, height, centerZ, 0.664, 0.319, 0.664, 0.062, face);
    if (i === 0) this.poses.canopyHeight = this.dummy.position.y;
    this.pose(this.pools, i, x, base + 0.002, z, 0.34, 0.016, 0.58, 0, face);
  }
  update(metres: number, time: number) {
    const d = metres % lap;
    const hill = Math.abs(d - 2660) < 150;
    this.crowd.visible = hill || Math.abs(d - 745) < 202;
    this.poses.pedestrianKnee = null;
    this.poses.canopyHeight = null;
    if (hill) this.sidewalk(time);
    else if (this.crowd.visible) this.commuters(time);
    this.displayTint.value.setRGB(
      0.98 + 0.23 * Math.sin(time * 1.3),
      0.88 + 0.21 * Math.sin(time * 1.7),
      1.02 + 0.23 * Math.sin(time * 0.78),
    );
    this.sweep.value = time * 0.68;
    this.poses.screenGlow = Math.abs(d - 815) < 172 ? this.displayTint.value.g : null;
    this.poses.pavementGlow = Math.abs(d - 810) < 47 ? this.displayTint.value.b : null;

    const span = d < 420 ? 155 : 782;
    this.train.visible = Math.abs(d - span) < 236;
    const p = this.course.place(span, ((time * 5.4 + 75) % 162) - 81, this.place);
    this.train.position.set(p.x, p.y + 8.61, p.z);
    this.train.rotation.y = p.heading;
    this.poses.trainPosition = this.train.visible ? p.x + p.z : null;
    // The taxi comes off the outer lane and eases onto the climbing street.
    const travel = time * 5.8;
    const station = 1433 + ((travel + 62) % 174);
    const turn = Math.max(0, Math.min(1, (station - 1488) / 28));
    const inward = 2.67 * turn * turn * (3 - 2 * turn);
    const cab = this.course.place(station, -7.98 + inward, this.place);
    this.taxi.visible = Math.abs(d - station) < 252;
    this.taxi.position.set(cab.x, cab.y, cab.z);
    this.taxi.rotation.set(
      cab.pitch,
      cab.heading - Math.atan((2.67 * 6 * turn * (1 - turn)) / 28),
      0,
      'YXZ',
    );
    for (const w of this.wheels) w.rotation.x = -travel / 0.318;
    this.poses.frontWheelAngle = this.taxi.visible ? this.wheels[0]!.rotation.x : null;
    this.eave.visible = Math.abs(d - 2664) < 172;
    for (const [i, pendant] of this.eave.children.entries()) {
      pendant.rotation.z = 0.114 * Math.sin(time * 3.41 + i * 0.66);
      pendant.rotation.x = 0.048 * Math.cos(time * 3.05 + i * 0.45);
    }
    this.poses.lanternSwing = this.eave.visible ? this.eave.children[0]!.rotation.z : null;
  }

  frameView(metres: number, camera: Vector3, ahead: CoursePlace) {
    const d = metres % lap;
    // Carry the sightline forward as the rider passes the landmark, to avoid a whip
    // around the bike. Return to the chase before turning into the next view.
    for (const [at, offset, pitch, lift, back, range] of [
      [120, -11, 2.67, 0.42, 6.6, 54],
      metres < lap ? [720, 0, 1.44, 1.74, 8.21, 45] : [715, 6.24, 3.05, 0.16, 6.19, 45],
      [810, -9.6, 3.53, 0.23, 6.95, 45],
      [1480, -5.48, 3.8, 0.26, 6.94, 64],
      [2650, -9, 3.03, 0.16, 6.24, 57],
    ] as const) {
      const gap = Math.abs(at - d);
      if (gap >= range) continue;
      const rider = this.course.place(metres, 0, this.place);
      const target = this.course.place(metres + 21, offset, this.target);
      const grade = Math.tan(rider.pitch);
      const a = 1 - gap / range;
      roadView(
        camera,
        ahead,
        rider,
        target.x,
        target.z,
        a * a * (3 - 2 * a),
        lift - back * grade,
        pitch + 14 * grade,
        back,
      );
    }
  }
  report() {
    return this.poses;
  }
  dispose() {
    this.root.clear();
    this.crowd.clear();
    this.train.clear();
    this.taxi.clear();
    this.eave.clear();
    this.wheels.length = 0;
    for (const b of [...this.groups, ...this.vehicles]) {
      b.dispose();
      b.material.dispose();
    }
    for (const asset of [
      this.bronze.material,
      this.bronze.geometry,
      this.body,
      this.round,
      this.umbrella,
      this.shaft,
      ...this.maps,
      this.tyre,
      this.hub,
      this.hubPaint,
      this.tyrePaint,
      this.paper,
      ...Object.values(this.materials),
    ])
      asset.dispose();
  }
}
