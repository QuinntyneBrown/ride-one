import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { aimAtLandmark } from './road-view';
import {
  BoxGeometry,
  BufferGeometry,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshLambertNodeMaterial,
  PlaneGeometry,
  RepeatWrapping,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import { attribute, positionWorld, texture } from 'three/tsl';
import type { Course, CoursePlace } from './course';
import type { CourseCyclistKit, RiderModel } from '../course-cyclist';
import type { RiderBatch } from './rider-batch';

const lap = 5543.75;
const scratch = (): CoursePlace => ({ x: 0, y: 0, z: 0, pitch: 0, heading: 0 });
const views = [
  [100, 144, 24, 7.5],
  [1420, 1452, 24, 7],
  [3180, 3230, 6, 4.5],
  [4150, 4201, 0, 3.9],
  [4850, 4870, -7.9, 1.46],
  [5480, 5499, 11, 3.6],
] as const;

// Sections of the GT coupe from the front splitter to the rear diffuser.
function shell(rows: readonly (readonly number[])[]) {
  const points: number[] = [],
    indices: number[] = [];
  for (const [z, half, bottom, top] of rows) {
    const ring = [
      [-half! * 0.7, bottom],
      [-half!, bottom! + 0.09],
      [-half! * 0.94, top! - 0.07],
      [-half! * 0.66, top],
      [half! * 0.66, top],
      [half! * 0.94, top! - 0.07],
      [half!, bottom! + 0.09],
      [half! * 0.7, bottom],
    ];
    for (const [x, y] of ring) points.push(x!, y!, z!);
  }
  for (let row = 0; row < rows.length - 1; row++)
    for (let j = 0; j < 8; j++) {
      const a = row * 8 + j,
        b = row * 8 + ((j + 1) % 8);
      indices.push(a, b, a + 8, a + 8, b, b + 8);
    }
  for (const offset of [0, 8 * (rows.length - 1)])
    for (let i = 1; i < 7; i++) indices.push(offset, offset + i, offset + i + 1);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export class SilverstoneTrack {
  readonly root = new Group();
  readonly materials = {
    CircuitAsphalt: new MeshLambertNodeMaterial(),
    CircuitBoards: new MeshBasicMaterial({ side: DoubleSide }),
    PaddockAtlas: new MeshBasicMaterial({ side: DoubleSide }),
  };
  private readonly metal = new Map<number, MeshLambertMaterial>();
  private readonly box = new BoxGeometry();
  private readonly cylinder = new CylinderGeometry(1, 1, 1, 20);
  private readonly sphere = new SphereGeometry(1, 12, 8);
  private readonly combined: BufferGeometry[] = [];
  private readonly painted = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  private readonly tail = new MeshBasicMaterial({ color: 0xff3419 });
  private readonly contact = new CircleGeometry(1, 20);
  private readonly shade = new MeshBasicMaterial({
    color: 0x0d111c,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  private readonly hull = shell([
    [-2.24, 0.79, 0.19, 0.41],
    [-1.77, 0.99, 0.23, 0.62],
    [-0.83, 1.01, 0.23, 0.72],
    [0.82, 1.02, 0.23, 0.68],
    [1.65, 1, 0.28, 0.78],
    [2.16, 0.89, 0.31, 0.68],
  ]);
  private readonly canopy = shell([
    [-0.88, 0.86, 0.57, 0.66],
    [-0.28, 0.75, 0.61, 1.14],
    [0.58, 0.73, 0.62, 1.17],
    [1.33, 0.86, 0.63, 0.74],
  ]);
  private readonly car = new Group();
  private readonly trolley = new Group();
  private readonly marshal = new Group();
  private readonly flag = new Group();
  private readonly chequers = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
  private readonly cloth = new BufferGeometry();
  private readonly trainers: RiderModel[] = [];
  private readonly rollers: Group[] = [];
  private readonly strides: Group[] = [];
  private readonly banners: {
    key: 'clubFlag' | 'standFlag' | 'bridgeFlag';
    group: Group;
    cloth: PlaneGeometry;
    at: number;
  }[] = [];
  private readonly wheels: Group[] = [];
  private readonly actor = scratch();
  private readonly target = scratch();
  private readonly poses = {
    clubFlag: null as number | null,
    standFlag: null as number | null,
    bridgeFlag: null as number | null,
    rollerAngle: null as number | null,
    trainerLean: null as number | null,
    wheelRotation: null as number | null,
    steeringAngle: null as number | null,
    trolleyTravel: null as number | null,
    flagAngle: null as number | null,
  };
  static async load(course: Course) {
    const loader = new TextureLoader();
    const result = await Promise.allSettled(
      ['silverstone-paddock', 'silverstone-boards', 'fishhill-tarmac'].map((n) =>
        loader.loadAsync('courses/' + n + '.webp'),
      ),
    );
    const maps = result.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const error = result.find((r) => r.status === 'rejected');
    if (error) {
      for (const t of maps) t.dispose();
      throw error.reason;
    }
    return new SilverstoneTrack(course, maps);
  }
  private constructor(
    private readonly course: Course,
    private readonly maps: Texture[],
  ) {
    for (const t of maps) {
      t.colorSpace = SRGBColorSpace;
      t.flipY = false;
    }
    const [paddock, boards, road] = maps as [Texture, Texture, Texture];
    road.wrapS = road.wrapT = RepeatWrapping;
    road.anisotropy = 4;
    this.materials.PaddockAtlas.map = paddock;
    this.materials.CircuitBoards.map = boards;
    this.materials.CircuitAsphalt.colorNode = texture(road, positionWorld.xz.div(1.9)).rgb.mul(
      attribute('color', 'vec3'),
    );
    this.buildCoupe();
    for (const side of [-1, 1]) {
      for (const station of [-1.36, 1.39]) {
        const wheel = new Group();
        wheel.position.set(side * 0.971, 0.34, station);
        this.car.add(wheel);
        this.wheels.push(wheel);
        const tyre = this.part(wheel, this.cylinder, 0, 0, 0, 0.34, 0.22, 0.34, 0x282b2e);
        tyre.rotation.z = Math.PI / 2;
        const rim = this.part(
          wheel,
          this.cylinder,
          side * 0.121,
          0,
          0,
          0.225,
          0.012,
          0.225,
          0x242933,
        );
        rim.rotation.z = Math.PI / 2;
        for (let j = 0; j < 5; j++) {
          const spoke = this.part(
            wheel,
            this.box,
            side * 0.133,
            0,
            0,
            0.024,
            0.045,
            0.37,
            0xc7d5da,
          );
          spoke.rotation.x = (j * Math.PI) / 5;
        }
      }
    }
    this.part(this.trolley, this.box, 0, 0.42, 0, 1.28, 0.17, 2.12, 0x5d686d);
    for (const x of [-0.55, 0.55])
      for (const z of [-0.83, 0.83]) {
        const axle = new Group();
        axle.position.set(x, 0.22, z);
        this.trolley.add(axle);
        this.rollers.push(axle);
        const roller = this.part(axle, this.cylinder, 0, 0, 0, 0.21, 0.14, 0.21, 0x292d30);
        roller.rotation.z = Math.PI / 2;
        this.part(axle, this.box, Math.sign(x) * 0.079, 0, 0, 0.035, 0.32, 0.062, 0xdcd5c6);
      }
    for (let i = 0; i < 3; i++)
      this.part(this.trolley, this.cylinder, 0, 0.56 + i * 0.23, -0.27, 0.53, 0.21, 0.53, 0x333536);
    for (const x of [-0.52, 0.52])
      this.part(this.trolley, this.box, x, 0.83, 0.88, 0.07, 0.94, 0.07, 0x919b9c);
    this.part(this.trolley, this.box, 0, 1.26, 0.88, 1.08, 0.08, 0.08, 0x919b9c);
    this.person(this.trolley, 0, 1.43, 0x176699);
    this.part(this.trolley, this.box, 0, 1.748, 1.256, 0.27, 0.028, 0.23, 0x203944);
    for (const x of [-0.39, 0.39]) {
      this.part(this.trolley, this.box, x, 1.19, 1.146, 0.105, 0.106, 0.56, 0x105684);
      this.part(this.trolley, this.sphere, x, 1.23, 0.884, 0.086, 0.092, 0.071, 0xf8dd39);
      this.part(this.trolley, this.box, x, 0.54, 0.53, 0.19, 0.055, 0.56, 0xdc3538);
    }
    for (let i = 0; i < 3; i++)
      this.part(
        this.trolley,
        this.cylinder,
        0,
        0.57 + i * 0.23,
        -0.27,
        0.54,
        0.038,
        0.54,
        0xfaaf38,
      );
    this.part(this.trolley, this.cylinder, 0, 1.138, -0.27, 0.32, 0.038, 0.32, 0x8897a0);
    this.part(this.trolley, this.box, 0, 0.415, 0, 1.3, 0.14, 2.19, 0xe33737);
    this.person(this.marshal, 0, 0, 0xf3671c);
    for (const side of [-1, 1]) {
      this.part(this.marshal, this.box, side * 0.12, 0.53, 0, 0.185, 0.69, 0.205, 0xe96228);
      this.part(this.marshal, this.box, side * 0.12, 0.35, 0, 0.19, 0.079, 0.21, 0xe7e9e6);
      this.part(this.marshal, this.box, side * 0.12, 0.07, 0.04, 0.19, 0.14, 0.29, 0x252c35);
      this.part(this.marshal, this.sphere, side * 0.158, 1.65, 0, 0.054, 0.088, 0.065, 0x1c3043);
    }
    this.part(this.marshal, this.box, 0, 1.16, 0.18, 0.36, 0.3, 0.045, 0xf3f4ed);
    this.part(this.marshal, this.box, 0, 1.18, 0.217, 0.28, 0.057, 0.04, 0x334554);
    this.part(this.marshal, this.sphere, -0.285, 1.36, 0, 0.084, 0.086, 0.097, 0x17202d);
    this.flag.position.set(-0.24, 1.35, 0);
    this.marshal.add(this.flag);
    this.part(this.flag, this.box, -0.75, 0, 0, 1.62, 0.036, 0.036, 0xe7e3d6);
    const cloth = this.cloth;
    const vertices: number[] = [],
      colours: number[] = [];
    const corner = (x: number, y: number, value: number) => {
      vertices.push(-0.47 - 0.18 * x, -0.18 * y + 0.02 * Math.sin(x), 0.06 * Math.sin(x * 1.8));
      colours.push(value, value, value);
    };
    for (let x = 0; x < 6; x++) {
      for (let y = 0; y < 4; y++) {
        const c = (x + y) % 2 ? 1 : 0.018;
        corner(x, y, c);
        corner(x + 1, y, c);
        corner(x, y + 1, c);
        corner(x + 1, y, c);
        corner(x + 1, y + 1, c);
        corner(x, y + 1, c);
      }
    }
    cloth.setAttribute('position', new Float32BufferAttribute(vertices, 3));
    cloth.setAttribute('color', new Float32BufferAttribute(colours, 3));
    this.flag.add(new Mesh(cloth, this.chequers));
    this.castShadow(this.car, 1.2, 2.61, 0.09);
    this.castShadow(this.trolley, 0.82, 1.65, 0.06);
    this.castShadow(this.marshal, 0.39, 0.5, 0.047);
    for (const part of [
      this.car,
      this.marshal,
      this.trolley,
      ...this.wheels,
      ...this.rollers,
      ...this.strides,
    ])
      this.pack(part);
    this.root.add(this.car, this.marshal, this.trolley);
    this.addBanners('clubFlag', 1420, 1433, 17, 10.1, 4.8, 1);
    this.addBanners('standFlag', 3180, 3192, 18, 7.3, 4, 5);
    this.addBanners('bridgeFlag', 4150, 4164, -14, 6.3, 3.6, 4);
  }
  /** One lit mesh per rigid assembly. The tail lamps, cloth and wheels stay independent. */
  private pack(parent: Group) {
    const parts = parent.children.filter(
      (item): item is Mesh<BufferGeometry, MeshLambertMaterial> =>
        item instanceof Mesh && item.material instanceof MeshLambertMaterial,
    );
    const shapes = parts.map((part) => {
      part.updateMatrix();
      const shape = part.geometry.clone().applyMatrix4(part.matrix);
      shape.deleteAttribute('uv');
      const colour = new Float32Array(shape.getAttribute('position').count * 3);
      for (let i = 0; i < colour.length; i += 3) part.material.color.toArray(colour, i);
      shape.setAttribute('color', new Float32BufferAttribute(colour, 3));
      return shape;
    });
    const merged = mergeGeometries(shapes);
    for (const shape of shapes) shape.dispose();
    if (!merged) return;
    parent.remove(...parts);
    this.combined.push(merged);
    parent.add(new Mesh(merged, this.painted));
  }

  private castShadow(parent: Group, width: number, depth: number, lift: number) {
    const blob = new Mesh(this.contact, this.shade);
    blob.rotation.x = -Math.PI / 2;
    blob.scale.set(width, depth, 1);
    blob.position.set(0.035, lift, 0.038);
    parent.add(blob);
  }

  private buildCoupe() {
    const paint = 0x154f8d,
      dark = 0x111d2b,
      yellow = 0xffad19,
      white = 0xfcf5d5;
    this.car.add(new Mesh(this.hull, this.tint(paint)), new Mesh(this.canopy, this.tint(0x233747)));
    const trim = (x: number, y: number, z: number, w: number, h: number, d: number, tint: number) =>
      this.part(this.car, this.box, x, y, z, w, h, d, tint);
    // Windshield, swept headlight pods, rear hatch and roof aerial.
    trim(0, 1.152, 0.17, 1.17, 0.063, 0.83, yellow);
    trim(0, 1.25, 0.33, 0.014, 0.21, 0.018, dark).rotation.x = 0.37;
    trim(0, 0.54, -2.06, 1.37, 0.043, 0.46, yellow).rotation.x = -0.21;
    trim(0, 0.324, -2.235, 1.19, 0.21, 0.043, dark);
    trim(0, 0.162, -2.063, 1.96, 0.065, 0.62, dark);
    trim(0, 0.156, 0.1, 1.82, 0.073, 3.79, dark);
    trim(0, 0.736, 1.72, 1.71, 0.05, 0.64, yellow);
    // Rear diffuser, horizontal lamp strip and the wing on two narrow mounts.
    trim(0, 0.33, 2.14, 1.74, 0.26, 0.144, dark);
    trim(0, 0.593, 2.152, 1.58, 0.116, 0.044, dark);
    trim(0, 0.456, 2.175, 1.54, 0.066, 0.055, yellow);
    trim(0, 1.265, 1.905, 2.18, 0.075, 0.428, dark).rotation.x = -0.128;
    trim(0, 1.317, 2.099, 2.18, 0.043, 0.052, yellow);
    for (let i = -3; i <= 3; i++)
      trim(i * 0.215, 0.239, 2.073, 0.045, 0.187, 0.33, dark).rotation.x = -0.17;
    const centre = new Mesh(this.box, this.tail);
    centre.scale.set(0.158, 0.145, 0.055);
    centre.position.set(0, 0.332, 2.217);
    this.car.add(centre);
    for (const side of [-1, 1]) {
      trim(side * 0.442, 1.0, 1.834, 0.054, 0.58, 0.112, dark).rotation.x = 0.281;
      trim(side * 1.051, 1.261, 1.928, 0.047, 0.218, 0.475, yellow);
      trim(side * 0.63, 0.493, -2.164, 0.391, 0.109, 0.21, white).rotation.y = -side * 0.21;
      const lamp = new Mesh(this.box, this.tail);
      lamp.position.set(side * 0.548, 0.586, 2.186);
      lamp.scale.set(0.478, 0.068, 0.048);
      this.car.add(lamp);
      trim(side * 0.597, 0.538, 2.19, 0.338, 0.019, 0.027, 0xe64926);
      trim(side * 0.956, 0.764, -0.463, 0.198, 0.124, 0.212, yellow);
      trim(side * 0.837, 0.712, -0.469, 0.174, 0.043, 0.04, dark);
      trim(side * 0.579, 0.934, 0.928, 0.081, 0.078, 1.02, yellow).rotation.x = 0.507;
      trim(side * 0.593, 0.919, -0.564, 0.086, 0.073, 0.898, paint).rotation.x = -0.752;
      trim(side * 0.707, 0.926, 0.245, 0.071, 0.48, 0.118, dark);
      trim(side * 0.985, 0.328, 0.015, 0.057, 0.18, 1.92, yellow);
      trim(side * 0.993, 0.193, 0, 0.132, 0.124, 1.94, dark);
      trim(side * 0.966, 0.504, -0.026, 0.081, 0.256, 0.746, white);
      trim(side * 1.007, 0.481, 0.021, 0.021, 0.071, 0.62, paint).rotation.x = -0.107;
      for (let i = 0; i < 4; i++)
        trim(side * 0.936, 0.53, 0.612 + i * 0.09, 0.082, 0.267, 0.041, dark).rotation.x = 0.33;
      for (const z of [-1.36, 1.39]) {
        trim(side * 0.91, 0.692, z, 0.26, 0.136, 0.58, paint);
        trim(side * 1.022, 0.739, z, 0.072, 0.055, 0.508, yellow);
        for (const direction of [-1, 1]) {
          trim(side * 0.958, 0.632, z + 0.343 * direction, 0.177, 0.142, 0.312, paint).rotation.x =
            direction * 0.6;
        }
      }
    }
  }

  private addBanners(
    key: 'clubFlag' | 'standFlag' | 'bridgeFlag',
    at: number,
    first: number,
    lane: number,
    height: number,
    width: number,
    count: number,
  ) {
    // A row shares the same fabric, from the fixed leading seam to the free edge.
    const group = new Group(),
      cloth = new PlaneGeometry(width, width * 0.54, 36, 18);
    cloth.translate(width / 2, -width * 0.27, 0);
    const colors: number[] = [];
    for (let j = 0; j <= 18; j++)
      for (let i = 0; i <= 36; i++) {
        const x = Math.abs(i / 18 - 1),
          y = Math.abs(j / 9 - 1),
          diagonal = Math.abs(x - y);
        const red = 0xdc233b,
          ivory = 0xfdfbf1;
        const tint =
          key === 'clubFlag'
            ? x < 0.1 || y < 0.2 || (diagonal < 0.06 && x > 0.18 && y > 0.27)
              ? red
              : x < 0.17 || y < 0.31 || diagonal < 0.19
                ? ivory
                : 0x173c72
            : Math.abs(x - y * 0.38 - 0.12) < 0.18
              ? ivory
              : key === 'standFlag'
                ? 0xe2223d
                : 0x087252;
        colors.push(...new Color(tint).toArray());
      }
    cloth.setAttribute('color', new Float32BufferAttribute(colors, 3));
    for (let i = 0; i < count; i++) {
      const p = this.course.place(first + 16 * i, lane, this.actor);
      const mast = new Group();
      mast.position.set(p.x, p.y, p.z);
      mast.rotation.y = p.heading + (key === 'clubFlag' ? -0.58 : 0.41);
      this.part(mast, this.cylinder, 0, height / 2 - 0.5, 0, 0.069, height + 1, 0.069, 0x96a1a6);
      const fabric = new Mesh(cloth, this.chequers);
      fabric.position.y = height - 0.16;
      mast.add(fabric);
      group.add(mast);
    }
    this.banners.push({ key, group, cloth, at });
    this.root.add(group);
  }
  /** The bikes sit across the apron on the three roller stands in silverstone.py. */
  addTrainers(kit: CourseCyclistKit, batch: RiderBatch) {
    for (const [i, tint] of [0x0ba8bd, 0xf5b32a, 0xcd2770].entries()) {
      const rider = kit.make(new Color(tint), 19 + i, true, 0.48);
      this.trainers.push(rider);
      this.root.add(rider.group);
      batch.add(rider);
      const p = this.course.place(103.5 + i * 3, 10.35, this.actor);
      rider.group.position.set(p.x, p.y + 0.15, p.z);
      rider.group.rotation.y = p.heading + Math.PI / 2;
      rider.group.visible = false;
    }
  }

  private tint(c: number) {
    let mat = this.metal.get(c);
    if (!mat) {
      mat = new MeshLambertMaterial({ color: c, side: DoubleSide });
      this.metal.set(c, mat);
    }
    return mat;
  }
  private part(
    parent: Group,
    g: BufferGeometry,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tint: number,
  ) {
    const mesh = new Mesh(g, this.tint(tint));
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    parent.add(mesh);
    return mesh;
  }
  private person(parent: Group, x: number, z: number, tint: number) {
    for (const j of [-1, 1]) {
      if (parent === this.trolley) {
        const leg = new Group();
        leg.position.set(x + j * 0.114, 0.87, z);
        this.part(leg, this.box, 0, -0.389, 0, 0.161, 0.79, 0.193, 0x18344c);
        this.part(leg, this.box, 0, -0.8, -0.065, 0.18, 0.13, 0.31, 0x25282c);
        this.strides.push(leg);
        parent.add(leg);
      }
      this.part(parent, this.sphere, x + j * 0.25, 1.13, z, 0.104, 0.3, 0.12, tint);
    }
    this.part(parent, this.sphere, x, 1.12, z, 0.27, 0.42, 0.2, tint);
    this.part(parent, this.sphere, x, 1.65, z, 0.16, 0.19, 0.155, 0xbd9079);
    this.part(parent, this.sphere, x, 1.79, z, 0.18, 0.083, 0.18, 0xe2dcd1);
  }
  update(metres: number, seconds: number) {
    const d = metres % lap;
    for (let i = 0; i < this.trainers.length; i++) {
      const rider = this.trainers[i]!;
      rider.group.visible = d < 150 || d > lap - 35;
      if (rider.group.visible) rider.pose((seconds * (80 + i * 6) * Math.PI) / 30 + i * 2.1);
    }
    // Stowe is one circuit lane wide on each side of the cycle route. The car
    // draws level before edging ahead, staying more than five metres left.
    this.car.visible = Math.abs(d - 4850) < 330;
    if (this.car.visible) {
      const phase = seconds * 0.17;
      // Approach from behind and pull away down to Vale before leaving the view.
      const t = Math.max(0, (Math.abs(d - 4850) - 160) / 170);
      const separation = t * t * (3 - 2 * t) * (d < 4850 ? -35 : 215);
      const station = metres + separation + 6.7 + 4.85 * Math.sin(phase);
      const lateral = seconds * 0.56;
      const lane = -5.8 + 0.26 * Math.sin(lateral);
      const p = this.course.place(station, lane, this.actor);
      const nose = this.course.place(station + 8, lane, this.target);
      // Convert the bend and the smooth lateral adjustment into front wheel
      // steering using the coupé's 2.75 m wheelbase and nominal 10.4 m/s speed.
      const delta = nose.heading - p.heading;
      const curvature = Math.atan2(Math.sin(delta), Math.cos(delta)) / 8;
      const speed = 10.4 + 4.85 * 0.17 * Math.cos(phase);
      const drift = Math.atan2(-0.26 * 0.56 * Math.cos(lateral), speed);
      const steer = Math.atan(
        2.75 * (curvature + (0.26 * 0.56 ** 2 * Math.sin(lateral)) / (speed * speed)),
      );
      this.car.position.set(p.x, p.y, p.z);
      this.car.rotation.set(p.pitch, p.heading + drift, 0, 'YXZ');
      for (const wheel of this.wheels) {
        wheel.rotation.set(-station / 0.34, wheel.position.z < 0 ? steer : 0, 0, 'YXZ');
      }
      const brake = Math.min(1, Math.max(0, Math.sin(phase)) + 31 * Math.abs(curvature));
      this.tail.color.setRGB(0.94 + brake, 0.012 + brake * 0.026, 0.011);
    }
    this.poses.wheelRotation = this.car.visible ? this.wheels[0]!.rotation.x : null;
    this.poses.steeringAngle = this.car.visible ? this.wheels[0]!.rotation.y : null;
    const travel = Math.sin(seconds * 0.16) * 5;
    const crew = this.course.place(1438 + travel, 12, this.actor);
    for (const axle of this.rollers) axle.rotation.x = -travel / 0.21;
    for (let i = 0; i < this.strides.length; i++)
      this.strides[i]!.rotation.x = 0.29 * Math.sin(travel * 5.2 + Math.PI * i);
    this.poses.rollerAngle = Math.abs(d - 1420) < 145 ? this.rollers[0]!.rotation.x : null;
    for (const { key, cloth, group, at } of this.banners) {
      group.visible = Math.abs(d - at) < 215;
      this.poses[key] = null;
      if (!group.visible) continue;
      const points = cloth.getAttribute('position');
      for (let i = 0; i < points.count; i++) {
        const x = points.getX(i);
        points.setZ(i, 0.125 * x * Math.sin(x * 1.8 + points.getY(i) * 0.4 - seconds * 3.4));
      }
      points.needsUpdate = true;
      this.poses[key] = points.getZ(36);
    }
    this.trolley.visible = Math.abs(d - 1420) < 145;
    this.trolley.position.set(crew.x, crew.y + 0.052, crew.z);
    this.trolley.rotation.y = crew.heading;
    this.poses.trolleyTravel = this.trolley.visible
      ? this.trolley.position.x + this.trolley.position.z
      : null;
    const post = this.course.place(5491, 11.5, this.actor);
    this.marshal.visible = d > 5340 || d < 28;
    this.marshal.position.set(post.x, post.y, post.z);
    this.marshal.rotation.y = post.heading;
    this.flag.rotation.z = -0.76 + 0.46 * Math.sin(seconds * 2.6);
    this.poses.flagAngle = this.marshal.visible ? this.flag.rotation.z : null;
  }
  frameView(metres: number, camera: Vector3, ahead: CoursePlace) {
    const d = metres % lap;
    for (const [at, to, lane, lift] of views) {
      // Keep looking ahead as the cyclist passes the subject. Blend across
      // the Club finish seam as well as on either side of every other view.
      const gap = Math.min(Math.abs(at - d), lap - Math.abs(at - d));
      if (gap >= 74) continue;
      const r = this.course.place(metres, 0, this.actor),
        landmark = this.course.place(d + to - at, lane, this.target);
      const t = gap / 74;
      const w = (1 - t) * (1 - t) * (1 + 2 * t);
      aimAtLandmark(camera, ahead, r, landmark, w, lift, 2.4, 5, 19);
    }
  }
  report() {
    // Vertical component of the first frame’s lateral axis as the rider rocks the bike.
    const rider = this.trainers[0];
    this.poses.trainerLean = rider?.group.visible ? rider.still.matrixWorld.elements[1] : null;
    return this.poses;
  }
  dispose() {
    this.root.clear();
    this.car.clear();
    this.trolley.clear();
    this.marshal.clear();
    this.flag.clear();
    for (const row of this.banners) row.cloth.dispose();
    this.banners.length = 0;
    this.strides.length = 0;
    this.rollers.length = 0;
    this.wheels.length = 0;
    for (const rider of this.trainers) {
      for (const item of rider.owned) item.dispose();
    }
    this.trainers.length = 0;
    for (const asset of [
      this.painted,
      ...this.combined,
      this.tail,
      this.contact,
      this.shade,
      this.chequers,
      this.cloth,
      this.hull,
      this.canopy,
      this.box,
      this.cylinder,
      this.sphere,
      ...this.maps,
      ...this.metal.values(),
      ...Object.values(this.materials),
    ])
      asset.dispose();
    this.metal.clear();
    this.combined.length = 0;
  }
}
