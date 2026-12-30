import { roadView } from './road-view';
import { PaineWildlife } from './paine-wildlife';
import {
  DoubleSide,
  Group,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  MirroredRepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import { positionWorld, sin, texture, uniform, uv, vertexColor } from 'three/tsl';
import type { Course, CoursePlace } from './course';
const point = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });

// Chase camera offsets at the six illustrated stations. At short range a
// moving target lets the sign and animals drift behind without ever aiming
// back down the course. The distant ridges stay fixed in their own valleys.
const views = [
  {
    at: 80,
    aim: 92,
    lane: 5.31,
    follow: 0.86,
    span: 74,
    eye: 2.09,
    pitch: 2.78,
    back: 6.83,
    view: 'right',
  },
  {
    at: 2240,
    aim: 2301,
    lane: -1080,
    follow: 0,
    span: 183,
    eye: 1.86,
    pitch: 4.63,
    back: 8.58,
    view: 'panorama',
  },
  {
    at: 4570,
    aim: 4570,
    lane: 6.7,
    follow: 0.98,
    span: 155,
    eye: 1.43,
    pitch: 1.48,
    back: 5.21,
    view: 'panorama',
  },
  {
    at: 7220,
    aim: 7250,
    lane: -59,
    follow: 0.39,
    span: 146,
    eye: 6.53,
    pitch: -0.68,
    back: 8.86,
    view: 'panorama',
  },
  {
    at: 9820,
    aim: 9940,
    lane: -956,
    follow: 0,
    span: 195,
    eye: 4.59,
    pitch: 5.26,
    back: 12.91,
    view: 'panorama',
  },
  {
    at: 12540,
    aim: 12553,
    lane: -74,
    follow: 0.52,
    span: 179,
    eye: 5.03,
    pitch: 0.31,
    back: 8.37,
    view: 'panorama',
  },
] as const;
export class PehoeWind {
  readonly root = new Group();
  readonly materials = {
    PehoeGravel: new MeshBasicNodeMaterial({ side: DoubleSide }),
    PehoeWater: new MeshBasicNodeMaterial({ side: DoubleSide }),
    PaineDetails: new MeshBasicNodeMaterial({ side: DoubleSide }),
    PaineFarShore: new MeshBasicNodeMaterial({ side: DoubleSide, fog: false }),
    CuernosRelief: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.39, fog: false }),
    TorresRelief: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.39, fog: false }),
    SaltoCurtain: new MeshBasicMaterial({ side: DoubleSide }),
    Coiron: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.72 }),
    PaineCloud: new MeshBasicMaterial({
      side: DoubleSide,
      transparent: true,
      opacity: 0.51,
      depthWrite: false,
      fog: false,
    }),
    Guanacos: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.41 }),
  };
  private readonly clock = uniform(0);

  private readonly p = point();
  private readonly q = point();
  private readonly wildlife: PaineWildlife;
  static async load(course: Course) {
    const results = await Promise.allSettled(
      ['gravel', 'coiron', 'guanacos', 'lenticular', 'cuernos', 'torres', 'salto', 'whitecaps'].map(
        (k) => new TextureLoader().loadAsync('courses/paine-' + k + '.webp'),
      ),
    );
    const images = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const err = results.find((r) => r.status === 'rejected');
    if (err) {
      for (const image of images) image.dispose();
      throw err.reason;
    }
    return new PehoeWind(course, images);
  }
  private constructor(
    private readonly course: Course,
    private readonly textures: Texture[],
  ) {
    for (const t of textures) {
      t.flipY = false;
      t.colorSpace = SRGBColorSpace;
    }
    const [gravel, coiron, animals, cloud, cuernos, torres, salto, whitecaps] = textures;
    gravel!.wrapS = gravel!.wrapT = MirroredRepeatWrapping;
    this.materials.CuernosRelief.map = cuernos!;
    this.materials.TorresRelief.map = torres!;
    this.materials.SaltoCurtain.map = salto!;
    whitecaps!.wrapS = whitecaps!.wrapT = MirroredRepeatWrapping;
    this.materials.Coiron.map = coiron!;
    this.materials.Guanacos.map = animals!;
    this.materials.PaineCloud.map = cloud!;

    this.materials.CuernosRelief.color.setRGB(1.19, 0.881, 0.841);
    this.materials.TorresRelief.color.setRGB(1.55, 0.871, 0.634);
    this.materials.PaineCloud.color.setRGB(1.18, 1.07, 1.026);
    this.materials.Coiron.color.setRGB(0.44, 0.296, 0.112);

    // Lift the road's existing stone grain onto the inclined rock faces.
    // This keeps the shore in the same material family as the foreground.
    const face = positionWorld.xz.add(positionWorld.y.mul(0.681));
    this.materials.PaineFarShore.colorNode = vertexColor().rgb.mul(
      texture(gravel!, face.mul(0.048)).rgb.mul(1.63).add(0.33),
    );
    this.materials.PaineDetails.colorNode = vertexColor().rgb.mul(
      texture(gravel!, face.mul(0.433)).rgb.mul(1.26).add(0.442),
    );
    // Transverse washboard ripples break and return over the course. A
    // second, finer grain keeps the compacted tracks legible from the saddle.
    const distance = positionWorld.x;
    const ripples = sin(distance.mul(21.3).add(positionWorld.z.mul(2.34)));
    const washboard = sin(distance.mul(0.121)).smoothstep(-0.24, 0.53).mul(ripples);
    const stones = texture(gravel!, uv().mul(2.31)).rgb;
    this.materials.PehoeGravel.colorNode = vertexColor()
      .rgb.mul(texture(gravel!, uv()).rgb.mul(0.82).add(0.52))
      .mul(stones.mul(0.41).add(0.77))
      .mul(washboard.mul(0.086).add(0.974));

    // Short, broken glints move along the long axis of the lake. The shelf
    // below the overlook is greener than the open water around the islands.
    const crest = sin(
      positionWorld.z.mul(2.84).add(positionWorld.x.mul(0.13)).add(this.clock.mul(2.1)),
    ).smoothstep(0.81, 1);
    const broken = sin(
      positionWorld.x.mul(0.53).add(positionWorld.z.mul(0.26)).sub(this.clock.mul(1.2)),
    ).smoothstep(0.33, 0.99);
    const shimmer = texture(
      whitecaps!,
      positionWorld.xz.mul(0.027).add(this.clock.mul(0.0042)),
    ).rgb;
    this.materials.PehoeWater.colorNode = vertexColor()
      .rgb.mul(shimmer.mul(0.63).add(0.74))
      .add(crest.mul(broken).mul(0.018));

    this.wildlife = new PaineWildlife(course, cloud!);
    this.root.add(this.wildlife.root);
  }

  update(metres: number, time: number) {
    this.clock.value = time;
    this.wildlife.update(metres, time);
  }

  sightline(metres: number, camera: Vector3, ahead: CoursePlace) {
    const s = views.find((v) => Math.abs(metres - v.at) < v.span);
    if (!s) return;
    const offset = metres - s.at;
    const f = Math.min(1, (1 - Math.abs(offset) / s.span) * 1.22);
    const r = this.course.place(metres, 0, this.p);
    const t = this.course.place(s.aim + s.follow * offset, s.lane, this.q);
    roadView(camera, ahead, r, t.x, t.z, f, s.eye - 1.8, s.pitch, s.back, s.view);
  }

  report() {
    return this.wildlife.report();
  }

  dispose() {
    this.root.clear();
    this.wildlife.dispose();
    for (const resource of [...Object.values(this.materials), ...this.textures]) resource.dispose();
  }
}
