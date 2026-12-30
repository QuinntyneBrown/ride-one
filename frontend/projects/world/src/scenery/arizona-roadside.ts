import { arizonaLetters } from './arizona-letters';
import { RoadsideModel } from './arizona-model';
import { roadView } from './road-view';
import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  LineBasicMaterial,
  LineSegments,
  MeshBasicMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import type { Course, CoursePlace } from './course';

const point = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
const surface = (cutout = false) =>
  new MeshBasicMaterial({ side: DoubleSide, alphaTest: cutout ? 0.49 : 0 });
// Station, falloff, forward/right components of a travelling sightline, eye, rise and follow.
const views = [
  [80, 67, 28, 3, 3.12, 0.57, 6.55],
  [240, 64, 14, 13, 2.12, 0.75, 5.4],
  [1160, 103, 2, -26, 5.13, 0.83, 9.4],
  [1755, 78, 18, -16, 2.57, 1.91, 6.5],
  [2640, 99, 19, -13, 2.51, 1.64, 6.3],
  [3860, 89, 19, 13, 2.43, 1.41, 6.21],
  [5130, 92, 18, 14, 2.42, 1.49, 6.35],
  [5216, 63, 26, 17, 2.59, 1.76, 7.3],
  [5860, 94, 20, 13, 2.62, 1.72, 6.35],
  [7260, 98, 23, -5, 2.09, 1.72, 6.23],
] as const;
export class ArizonaRoadside {
  readonly root = new Group();
  readonly materials = {
    ArizonaHighway: surface(),
    MotherRoadShops: surface(),
    ArizonaScrub: surface(true),
    HighwayShields: surface(true),
  };

  private readonly letters: Texture;
  private readonly train = new RoadsideModel(300, 1);
  private readonly car = new RoadsideModel(80, 46);
  private readonly burro = new RoadsideModel(40, 48);
  private readonly foal = new RoadsideModel(40, 48);
  private readonly weed = new Group();
  private readonly twigs = new BufferGeometry();
  private readonly twigPaint = new LineBasicMaterial({ color: 0xc6a16a });
  private readonly station = point();

  private readonly reportValues = {
    route66Station: 0,
    freightTravel: null as number | null,
    tyreAngle: null as number | null,
    foalStep: null as number | null,
    burroStep: null as number | null,
    weedRoll: null as number | null,
    chevyTravel: null as number | null,
  };
  static async load(course: Course) {
    const loader = new TextureLoader();
    const result = await Promise.allSettled(
      ['highway', 'frontages', 'scrub', 'signs'].map((k) =>
        loader.loadAsync('courses/route66-' + k + '.webp'),
      ),
    );
    const textures = result.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const failure = result.find((r) => r.status === 'rejected');
    if (failure) {
      for (const t of textures) t.dispose();
      throw failure.reason;
    }
    return new ArizonaRoadside(course, textures);
  }
  private constructor(
    private readonly course: Course,
    private readonly textures: Texture[],
  ) {
    const { ArizonaHighway, MotherRoadShops, ArizonaScrub, HighwayShields } = this.materials;
    [ArizonaHighway, MotherRoadShops, ArizonaScrub].forEach((m, i) => {
      const t = textures[i]!;
      t.colorSpace = SRGBColorSpace;
      t.flipY = false;
      m.map = t;
    });
    textures[0]!.wrapS = textures[0]!.wrapT = RepeatWrapping;
    textures[0]!.anisotropy = 4;

    this.letters = arizonaLetters(textures[3]!.image as HTMLImageElement);
    HighwayShields.map = this.letters;
    this.root.add(this.train, this.car, this.burro, this.foal);
    const lines: number[] = [];
    const add = (x: number, y: number, z: number, a: number, b: number, c: number) =>
      lines.push(x, y, z, a, b, c);
    for (let j = 0; j < 79; j++) {
      const yaw = j * 2.399963,
        vertical = (2 * j + 1) / 79 - 1,
        flat = Math.sqrt(1 - vertical * vertical);
      const x = 0.51 * flat * Math.cos(yaw),
        y = 0.46 * vertical,
        z = 0.49 * flat * Math.sin(yaw);
      const a = 0.65 * x + 0.041 * Math.sin(j),
        b = 0.62 * y + 0.055 * Math.cos(j),
        c = 0.57 * z + 0.067 * Math.sin(2 * j);
      add(0.15 * x, -0.23, 0.16 * z, a, b, c);
      add(a, b, c, x - 0.07, y - 0.057, z + 0.08);
      add(a, b, c, x, y, z);
      add(a, b, c, x + 0.11 * Math.sin(j), y + 0.082, z - 0.073 * Math.cos(j));
    }
    this.twigs.setAttribute('position', new Float32BufferAttribute(lines, 3));
    this.weed.add(new LineSegments(this.twigs, this.twigPaint));
    this.root.add(this.weed);
  }

  update(metres: number, time: number) {
    const r = this.reportValues;
    r.route66Station = metres;
    this.train.visible = Math.abs(metres - 1160) < 260;
    r.freightTravel = this.train.visible ? this.train.freight(this.course, time) : null;
    this.car.visible = Math.abs(metres - 5130) < 210;
    r.chevyTravel = this.car.visible ? this.car.coupe(this.course, time) : null;
    r.tyreAngle = this.car.visible ? this.car.wheel : null;
    this.burro.visible = this.foal.visible = Math.abs(metres - 7260) < 155;
    r.burroStep = this.burro.visible ? this.burro.burro(this.course, time, false) : null;
    r.foalStep = this.foal.visible ? this.foal.burro(this.course, time, true) : null;

    this.weed.visible = Math.abs(metres - 80) < 135;
    r.weedRoll = null;
    if (this.weed.visible) {
      const phase = time * 0.43;
      const lane = 7.3 * Math.sin(phase + 0.47);
      const p = this.course.place(96 + 2.3 * Math.sin(phase), lane, this.station);
      const height = 0.104 - 0.38 * Math.min(1, Math.max(0, Math.abs(lane) - 4.25) * 2);
      this.weed.position.set(p.x, p.y + height + 0.5 + 0.098 * Math.abs(Math.sin(phase * 5)), p.z);
      this.weed.rotation.set(0, p.heading, -lane / 0.49, 'YXZ');
      r.weedRoll = this.weed.rotation.z;
    }
  }

  sightline(metres: number, camera: Vector3, ahead: CoursePlace) {
    for (const [station, span, forward, right, eye, rise, follow] of views) {
      const delta = Math.abs(metres - station);
      if (delta >= span) continue;
      const p = this.course.place(metres, 0, this.station);
      const s = Math.sin(p.heading),
        c = Math.cos(p.heading);
      const t = Math.min(1, (span - delta) / (0.8 * span));
      roadView(
        camera,
        ahead,
        p,
        p.x - forward * s + right * c,
        p.z - forward * c - right * s,
        t * t * (3 - 2 * t),
        eye - 1.8,
        rise + 14 * Math.sin(p.pitch),
        follow,
        'alongside',
      );
    }
  }

  report() {
    return this.reportValues;
  }

  dispose() {
    this.root.clear();
    for (const item of [
      this.car,
      this.train,
      this.foal,
      this.burro,
      this.letters,
      this.twigs,
      this.twigPaint,
      ...Object.values(this.materials),
      ...this.textures,
    ])
      item.dispose();
  }
}
