import { aimAtLandmark } from './road-view';
import {
  BoxGeometry,
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import {
  color,
  mix,
  positionWorld,
  sin,
  smoothstep,
  texture,
  uniform,
  uv,
  vec2,
  vertexColor,
} from 'three/tsl';
import { caribanaCyclists, type SceneRider } from './caribana-cyclists';
import type { Course, CoursePlace } from './course';
const scratch = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
const views = [
  [120, 290, 0, 21],
  [2780, 2850, -510, 1],
  [5310, 5353, 6, 2.5],
  [7930, 7994, -26, 10],
  [10480, 10557, -28, 15],
  [13190, 13244, 20, 7],
] as const;
type Riders = Awaited<ReturnType<typeof caribanaCyclists>>;
/** One instanced mesh keeps the carrier, saloon and window frames in one draw. */
function cableCar() {
  const enamel = 0x1247d0,
    alloy = 0x9ea9b7,
    rubber = 0x161b29;
  const parts: [number, number, number, number, number, number, number][] = [
    [0, -1.17, 0, 2.95, 0.24, 4.9, rubber],
    [0, -0.82, 0, 3.02, 0.57, 5.09, enamel],
    [0, -0.43, 0, 3.03, 0.23, 5.08, 0xf9faff],
    [0, 0.4, 0, 2.95, 1.49, 4.96, 0x1b344f],
    [0, 1.21, 0, 3.08, 0.26, 5.14, enamel],
    [0, 1.42, 0, 2.89, 0.17, 4.87, alloy],
    [0.17, 1.64, 0, 1.68, 0.29, 1.96, alloy],
    [0.77, 2.68, 0, 0.31, 2.23, 0.56, alloy],
    [0.36, 3.68, 0, 1.13, 0.24, 1.51, rubber],
  ];
  for (const side of [-1, 1]) {
    parts.push([0, 0.4, side * 2.49, 0.1, 1.47, 0.1, alloy]);
    for (const z of [-2.46, -0.84, 0.84, 2.46]) {
      parts.push([side * 1.48, 0.35, z, 0.09, 1.91, 0.1, alloy]);
    }
  }
  const car = new InstancedMesh(
    new BoxGeometry(),
    new MeshBasicMaterial({ toneMapped: false }),
    parts.length,
  );
  const matrix = new Matrix4();
  for (const [i, [x, y, z, w, h, d, paint]] of parts.entries()) {
    car.setMatrixAt(i, matrix.makeScale(w, h, d).setPosition(x, y, z));
    car.setColorAt(i, new Color(paint));
  }
  return car;
}

export class LasCanadas {
  readonly root = new Group();
  readonly materials = {
    FrozenLava: new MeshBasicNodeMaterial({ side: DoubleSide }),
    TradeHorizon: new MeshBasicNodeMaterial({
      side: DoubleSide,
      fog: false,
      transparent: true,
      depthWrite: false,
    }),
    IzanaDrum: new MeshBasicMaterial({ side: DoubleSide, vertexColors: true, toneMapped: false }),
    PicoTeide: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.35, fog: false }),
    CanaryPlants: new MeshBasicMaterial({ color: 0x81ac81, side: DoubleSide, alphaTest: 0.43 }),
    Tajinaste: new MeshBasicMaterial({
      side: DoubleSide,
      alphaTest: 0.4,
      vertexColors: true,
      toneMapped: false,
    }),
    CloudSea: new MeshBasicNodeMaterial({ side: DoubleSide, transparent: true, depthWrite: false }),
    RoqueTuff: new MeshBasicNodeMaterial({ side: DoubleSide, toneMapped: false }),
    CalderaRoad: new MeshBasicNodeMaterial({ side: DoubleSide }),
    Malpais: new MeshBasicNodeMaterial({ side: DoubleSide }),
  };
  private readonly club: SceneRider[] = [];
  private readonly time = uniform(0);
  private readonly point = scratch();
  private readonly target = scratch();
  private readonly cabin = cableCar();
  private readonly poses = {
    trainingCrank: null as number | null,
    tradeCloud: null as number | null,
    cabinTravel: null as number | null,
  };
  private readonly lower: CoursePlace;
  private readonly upper: CoursePlace;
  static async load(course: Course, low: boolean) {
    const loader = new TextureLoader(),
      plain = new MeshStandardMaterial({ color: 0xffffff, vertexColors: true });
    const results = await Promise.allSettled(
      [
        'teide-cone',
        'teide-canarias',
        'teide-lava',
        'galibier-tarmac',
        'galibier-cloud',
        'teide-inversion',
        'teide-tuff',
      ].map((n) => loader.loadAsync('courses/' + n + '.webp')),
    );
    const maps = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : [])),
      failure = results.find((r) => r.status === 'rejected');
    try {
      if (failure) throw failure.reason;
      const kit = await caribanaCyclists(plain, low);
      try {
        return new LasCanadas(course, maps, kit, plain);
      } catch (error) {
        kit.dispose();
        throw error;
      }
    } catch (error) {
      plain.dispose();
      for (const m of maps) m.dispose();
      throw error;
    }
  }
  private constructor(
    private readonly course: Course,
    private readonly maps: Texture[],
    private readonly kit: Riders,
    private readonly plain: MeshStandardMaterial,
  ) {
    for (const m of maps) {
      m.flipY = false;
      m.colorSpace = SRGBColorSpace;
    }
    this.materials.PicoTeide.map = maps[0]!;
    this.materials.CanaryPlants.map = this.materials.Tajinaste.map = maps[1]!;
    for (const m of maps.slice(2)) m.wrapS = m.wrapT = RepeatWrapping;
    const xy = positionWorld.xz,
      stone = texture(maps[2]!, xy.mul(0.19)).rgb;
    const scree = texture(maps[2]!, xy.mul(0.039)).r;
    this.materials.Malpais.colorNode = vertexColor().rgb.mul(
      stone.r.mul(2.5).add(scree.mul(1.14)).add(0.54),
    );
    this.materials.TradeHorizon.colorNode = texture(
      maps[5]!,
      uv().add(vec2(sin(this.time.mul(0.085)).mul(0.006), 0)),
    ).rgb;
    // Feather all four edges, especially the blue strip above the trade cloud.
    this.materials.TradeHorizon.opacityNode = smoothstep(0.32, 0.49, uv().y)
      .mul(smoothstep(0, 0.16, uv().y.oneMinus()))
      .mul(smoothstep(0, 0.2, sin(uv().x.mul(Math.PI))));
    this.materials.FrozenLava.colorNode = texture(maps[2]!, uv()).rgb.mul(0.24);
    this.materials.RoqueTuff.colorNode = vertexColor().rgb.mul(
      texture(maps[6]!, uv().mul(0.61)).r.mul(1.37).add(0.64),
    );
    // Fade the pine shadows as the road clears the tree line.
    const needleShade = smoothstep(0.11, 0.48, texture(maps[4]!, xy.mul(0.032)).r)
      .mul(0.64)
      .add(0.36);
    this.materials.CalderaRoad.colorNode = texture(maps[3]!, xy.mul(0.19))
      .rgb.mul(0.36)
      .add(color(0x302f33))
      .mul(mix(color(0xffffff), color(0xffffff).mul(needleShade), vertexColor().r));
    const cloud = texture(
      maps[4]!,
      xy.mul(0.0038).add(vec2(this.time.mul(0.015), this.time.mul(0.004))),
    );
    const edges = sin(uv().x.mul(Math.PI)).mul(sin(uv().y.mul(Math.PI)));
    this.materials.CloudSea.colorNode = mix(color(0xb4cce4), color(0xfffdf5), cloud.r);
    this.materials.CloudSea.opacityNode = edges
      .mul(0.91)
      .mul(smoothstep(0.01, 0.45, cloud.r).mul(0.5).add(0.5));
    for (const [i, jersey] of [0xc4473b, 0x2f6983, 0xe4ac43].entries()) {
      const r = kit.make(new Color(jersey), i + 5);
      r.setCastShadow(false);
      this.club.push(r);
      this.root.add(r.group);
    }
    this.lower = course.place(10511, -35);
    this.upper = course.place(10685, -41);
    this.root.add(this.cabin);
    this.update(0, 0);
  }
  update(metres: number, t: number) {
    this.time.value = t;
    this.poses.tradeCloud = Math.abs(metres - 2780) < 1100 ? t * 0.015 : null;
    this.poses.trainingCrank = null;
    for (const [i, r] of this.club.entries()) {
      r.group.visible = Math.abs(metres - 5310) < 510;
      if (!r.group.visible) continue;
      const p = this.course.place(
        metres + 9 + i * 3.4 + 1.4 * Math.sin(t * 0.17),
        0.75 + (i % 2) * 0.87,
        this.point,
      );
      r.group.position.set(p.x, p.y + 0.065, p.z);
      r.group.rotation.set(p.pitch, p.heading, 0, 'YXZ');
      const angle = t * (7.6 + i * 0.14) + i * 1.7;
      r.pose(angle, 0.024 * Math.sin(t * 1.7 + i), 0.12 + 0.065 * Math.sin(t * 0.72 + i));
      if (i === 0) this.poses.trainingCrank = angle;
    }
    this.cabin.visible = Math.abs(metres - 10480) < 650;
    this.poses.cabinTravel = null;
    if (this.cabin.visible) {
      const a = this.lower,
        b = this.upper,
        f = 0.135 + 0.086 * Math.sin(t * 0.13);
      this.cabin.position.set(
        a.x + (b.x - a.x) * f,
        a.y + 14.82 + (b.y + 24 - a.y) * f,
        a.z + (b.z - a.z) * f,
      );
      this.cabin.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
      this.poses.cabinTravel = this.cabin.position.x;
    }
  }
  frameView(metres: number, camera: Vector3, ahead: CoursePlace) {
    for (const [at, to, lane, lift] of views) {
      const gap = Math.abs(at - metres);
      if (gap >= 110) continue;
      // Keep the sight line ahead of the cyclist even after passing the landmark.
      const r = this.course.place(metres, 0, this.point),
        p = this.course.place(metres + (to - at), lane, this.target);
      const t = gap / 110;
      const w = 1 - t * t * (3 - 2 * t);
      aimAtLandmark(camera, ahead, r, p, w, lift, 2.35, 4.8, 18.8);
    }
  }
  report() {
    return this.poses;
  }
  dispose() {
    this.root.clear();
    this.cabin.dispose();
    this.kit.dispose();
    this.plain.dispose();
    for (const item of [
      this.cabin.geometry,
      this.cabin.material,
      ...Object.values(this.materials),
      ...this.maps,
    ])
      item.dispose();
  }
}
