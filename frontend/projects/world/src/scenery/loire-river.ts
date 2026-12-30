import {
  modelScale,
  normalWorld,
  positionLocal,
  positionWorld,
  texture,
  uniform,
  vec2,
  vec3,
  vertexColor,
} from 'three/tsl';
import {
  Color,
  DoubleSide,
  Group,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  MeshLambertMaterial,
  MirroredRepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import type { Course, CoursePlace } from './course';
import { CourseCyclistKit, type RiderModel } from '../course-cyclist';
import { LoireBoats } from './loire-boats';
import type { RiderBody } from '../rider-body';

const point = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
// Metres, yaw toward the right bank in degrees, eye, sightline lift and setback.
const stops = [
  [5, 0, 1.8, 0, 4.45],
  [80, -18, 2.16, -0.78, 5.9],
  [130, -20, 2.21, -0.61, 5.48],
  [208, 0, 1.8, 0, 4.45],
  [1980, 0, 1.8, 0, 4.45],
  [2120, 39, 3.41, 6.79, 12.32],
  [2177, 62, 3.26, 7.19, 12.24],
  [2280, 0, 1.8, 0, 4.45],
  [4160, 0, 1.8, 0, 4.45],
  [4267, 22, 2.21, -0.05, 5.7],
  [4320, 33, 2.79, 0.84, 6.84],
  [4374, 41, 2.34, 1.29, 6.23],
  [4499, 0, 1.8, 0, 4.45],
  [6432, 0, 1.8, 0, 4.45],
  [6580, -46, 3.11, -1.39, 7.32],
  [6632, -66, 2.32, -1.47, 6.01],
  [6761, 0, 1.8, 0, 4.45],
  [8760, 0, 1.8, 0, 4.45],
  [8920, -40, 4.21, -1.16, 9.06],
  [8993, -63, 4.26, 2.97, 10.63],
  [9124, 0, 1.8, 0, 4.45],
  [11455, 0, 1.8, 0, 4.45],
  [11600, -42, 3.43, 0.15, 8.07],
  [11681, -67, 4.93, 4.58, 12.42],
  [11812, 0, 1.8, 0, 4.45],
] as const;

export class LoireRiver {
  readonly root = new Group();
  private readonly trees = new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.44 });
  private readonly vines = new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.45 });
  private readonly facades = new MeshBasicMaterial({ side: DoubleSide, fog: false });
  private readonly village = new MeshBasicMaterial({ side: DoubleSide });
  private readonly stone = new MeshBasicNodeMaterial({ side: DoubleSide, fog: false });
  private readonly banks = new MeshBasicNodeMaterial({ side: DoubleSide });
  private readonly pavement = new MeshBasicNodeMaterial({ side: DoubleSide });
  private readonly water = new MeshBasicNodeMaterial({ side: DoubleSide });
  private readonly reflection = new MeshBasicNodeMaterial({
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
    opacity: 0.6,
  });
  private readonly disc = new MeshBasicMaterial({ color: 0xffefcf, side: DoubleSide, fog: false });
  readonly materials = {
    LoireTrees: this.trees,
    LoireGallery: this.facades,
    TrellisedVines: this.vines,
    CaveHouses: this.village,
    LoireMasonry: this.stone,
    LoireBanks: this.banks,
    LoireLane: this.pavement,
    LoireReflection: this.reflection,
    Sea: this.water,
    Sun: this.disc,
  };
  private readonly phase = uniform(0);
  private readonly archDrift = uniform(0);
  private readonly traffic: LoireBoats;
  private readonly plain = new MeshLambertMaterial({ vertexColors: true });
  private readonly kit: CourseCyclistKit;
  private readonly riders: RiderModel[];
  private readonly p = point();
  private readonly origin = point();
  private readonly drawn = {
    touringStation: null as number | null,
    archRipple: null as number | null,
  };
  static async load(course: Course, body: RiderBody) {
    const loader = new TextureLoader();
    const names = [
      'loire-avenue',
      'loire-facades',
      'loire-tuffeau',
      'fishhill-grass',
      'utrecht-asphalt',
      'napa-vines',
    ];
    const results = await Promise.allSettled(
      names.map((n) => loader.loadAsync('courses/' + n + '.webp')),
    );
    const images: Texture[] = [];
    for (const r of results) if (r.status === 'fulfilled') images.push(r.value);
    const failed = results.find((r) => r.status === 'rejected');
    if (failed) {
      for (const img of images) img.dispose();
      throw failed.reason;
    }
    return new LoireRiver(course, body, images);
  }
  private constructor(
    private readonly course: Course,
    body: RiderBody,
    private readonly images: Texture[],
  ) {
    let low = Infinity;
    for (let i = 1; i < course.file.points.length; i += 3)
      low = Math.min(low, course.file.points[i]!);
    const [leaves, homes, limestone, grass, asphalt, vines] = images as [
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
    ];
    for (const t of images) t.colorSpace = SRGBColorSpace;
    leaves.flipY = homes.flipY = vines.flipY = false;
    this.vines.map = vines;
    vines.anisotropy = 4;
    this.trees.map = leaves;
    this.facades.map = this.village.map = homes;
    for (const t of [grass, limestone, asphalt]) {
      t.wrapS = t.wrapT = MirroredRepeatWrapping;
      t.anisotropy = 4;
    }

    const blocks = texture(
      limestone,
      vec2(positionWorld.x.add(positionWorld.z.mul(0.71)), positionWorld.y).mul(0.134),
    ).rgb;
    const finish = vertexColor().rgb;
    // A raking light picks out curved tuffeau walls and roof ridges.
    const key = normalWorld
      .dot(vec3(-0.59, 0.68, 0.43))
      .mul(0.25)
      .add(0.91);
    this.stone.colorNode = finish.mul(blocks.mul(0.96).add(0.34)).mul(key);
    const turf = texture(grass, positionWorld.xz.mul(0.167)).rgb;
    this.banks.colorNode = finish.mul(turf.mul(1.35).add(0.37));
    const grit = texture(asphalt, positionWorld.xz.mul(0.51)).rgb;
    const canopy = texture(grass, positionWorld.xz.mul(0.041)).r;
    this.pavement.colorNode = finish.mul(grit.mul(5.84).add(0.17)).mul(canopy.mul(0.75).add(0.59));
    const wind = texture(
      grass,
      positionWorld.xz.mul(vec2(0.028, 0.116)).add(vec2(this.phase.mul(0.012), 0)),
    ).r;
    const swirls = positionWorld.x
      .mul(0.43)
      .add(positionWorld.z.mul(0.9))
      .sin()
      .mul(1.51)
      .add(wind.mul(10.3));
    const ripple = positionWorld.z
      .mul(3.72)
      .add(positionWorld.x.mul(0.68))
      .add(this.phase)
      .add(swirls)
      .sin();
    const eddy = positionWorld.x
      .mul(0.86)
      .sub(positionWorld.z.mul(4.06))
      .sub(this.phase.mul(1.48))
      .add(swirls.mul(0.57))
      .sin();
    const crest = ripple.add(eddy).mul(0.25).add(0.5);
    this.water.colorNode = finish
      .mul(crest.mul(0.32).add(0.52))
      .add(vec3(0.52, 0.73, 0.94).mul(wind.mul(0.27).add(crest.pow(18).mul(wind).mul(0.91))));
    this.reflection.positionNode = positionLocal.add(
      vec3(
        this.archDrift.mul(1.71),
        0,
        positionWorld.x.mul(1.03).add(this.phase).sin().mul(0.36),
      ).div(vec3(modelScale)),
    );
    this.reflection.colorNode = finish.mul(crest.mul(0.67).add(0.55));
    this.reflection.opacityNode = crest.mul(0.71).add(0.17);
    this.traffic = new LoireBoats(course, low - 1.42);
    this.root.add(this.traffic.root);
    this.kit = new CourseCyclistKit(this.plain, body, false, true);
    this.riders = [0x8d9a78, 0xbb7662].map((col, i) => {
      const model = this.kit.make(new Color(col), 17 + i * 23, false, 0.52);
      model.group.add(this.traffic.models.panniers(i));
      this.root.add(model.group);
      return model;
    });
  }
  update(metres: number, time: number) {
    this.phase.value = time * 0.89;
    this.archDrift.value = 0.3 * Math.sin(time * 1.28);
    this.drawn.archRipple = Math.abs(metres - 6640) < 160 ? this.archDrift.value : null;
    this.traffic.update(metres, time);
    this.drawn.touringStation = null;
    for (let i = 0; i < this.riders.length; i++) {
      const m = this.riders[i]!,
        speed = i === 0 ? 4.55 : -4.0,
        offset = time * speed + 94 + i * 6;
      const station = Math.ceil((metres - 12 - offset) / 131) * 131 + offset;
      m.group.visible = station >= 0 && station < this.course.file.lengthMetres;
      if (!m.group.visible) continue;
      const p = this.course.place(station, i === 0 ? 1.33 : -1.29, this.p);
      m.group.position.set(p.x, p.y, p.z);
      m.group.rotation.set(
        i === 0 ? p.pitch : -p.pitch,
        p.heading + (i === 0 ? 0 : Math.PI),
        0.015 * Math.sin(time * 4 + i),
        'YXZ',
      );
      m.pose(time * (5.6 + i * 0.6));
      if (this.drawn.touringStation === null) this.drawn.touringStation = station;
    }
  }
  sightline(metres: number, camera: Vector3, ahead: CoursePlace) {
    for (let i = 1; i < stops.length; i++) {
      const start = stops[i - 1]!,
        end = stops[i]!;
      if (metres < start[0] || metres > end[0] || (!start[1] && !end[1])) continue;
      const t = (metres - start[0]) / (end[0] - start[0]);
      const blend = t * t * (3 - 2 * t);
      const yaw = ((start[1] + (end[1] - start[1]) * blend) * Math.PI) / 180;
      const eye = start[2] + (end[2] - start[2]) * blend;
      const rise = start[3] + (end[3] - start[3]) * blend;
      const back = start[4] + (end[4] - start[4]) * blend;
      const rider = this.course.place(metres, 0, this.origin);
      const x = Math.sin(rider.heading - yaw),
        z = Math.cos(rider.heading - yaw);
      const grade = Math.cos(yaw) * Math.tan(rider.pitch);
      // Blend the first and last samples into the curved-road chase view.
      const weight = start[1] === 0 ? blend : end[1] === 0 ? 1 - blend : 1;
      camera.x += (rider.x + back * x - camera.x) * weight;
      camera.y += (rider.y + eye - back * grade - camera.y) * weight;
      camera.z += (rider.z + back * z - camera.z) * weight;
      ahead.x += (rider.x - 14 * x - ahead.x) * weight;
      ahead.y += (rider.y + rise + 14 * grade - ahead.y) * weight;
      ahead.z += (rider.z - 14 * z - ahead.z) * weight;
      break;
    }
  }
  report() {
    return Object.assign(this.drawn, this.traffic.pose);
  }
  dispose() {
    this.root.clear();
    for (const m of this.riders) for (const item of m.owned) item.dispose();
    this.kit.dispose();
    this.traffic.dispose();
    for (const item of [...this.images, ...Object.values(this.materials), this.plain])
      item.dispose();
  }
}
