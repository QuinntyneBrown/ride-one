import { roadView } from './road-view';
import { BayLights } from './bayfront-lights';
import { BayWater } from './bayfront-water';
import { PromenadeRunners } from './bayfront-runners';
import { mix, positionWorld, texture, uniform, vec2, vertexColor } from 'three/tsl';
import {
  DoubleSide,
  Group,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import type { Course, CoursePlace } from './course';
import { SingaporeFlyer } from './singapore-flyer';

const point = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
// The aim direction travels with the rider even after a landmark passes.
// Station, angle to the road, chase distance, lift and aim height.
const views = [
  [80, -31, 6.25, 0.38, 2.85],
  [1840, -15, 5.7, 0.22, 1],
  [3620, 28, 5.95, 0.16, 1.7],
  [5360, -7, 5.3, 0.08, 1.1],
  [7580, 30, 7, 0.04, 4.3],
  [10120, 19, 7.9, 0.1, 5.35],
] as const;

export class BayfrontNight {
  readonly root = new Group();
  private readonly palms = new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.45 });
  private readonly visitors = new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.44 });
  private readonly statue = new MeshBasicMaterial({
    side: DoubleSide,
    alphaTest: 0.41,
    fog: false,
  });
  private readonly hotel = new MeshBasicNodeMaterial({ side: DoubleSide, fog: false });
  private readonly offices = new MeshBasicNodeMaterial({ side: DoubleSide, fog: false });
  private readonly paving = new MeshBasicNodeMaterial({ side: DoubleSide });
  private readonly ripple = new MeshBasicNodeMaterial({ side: DoubleSide, fog: false });
  private readonly sea = new MeshBasicNodeMaterial({ side: DoubleSide, fog: false });
  private readonly lights = new MeshBasicMaterial({
    side: DoubleSide,
    vertexColors: true,
    fog: false,
  });
  private readonly blossom = new MeshBasicMaterial({
    side: DoubleSide,
    fog: false,
    vertexColors: true,
  });
  readonly materials = {
    BayPalms: this.palms,
    BayVisitors: this.visitors,
    Merlion: this.statue,
    SkyParkTowers: this.hotel,
    RafflesWindows: this.offices,
    BayPavers: this.paving,
    BayReflections: this.ripple,
    Sea: this.sea,
    BayLandmarks: this.lights,
    SupertreeCrowns: this.blossom,
  };
  private readonly phase = uniform(0);
  private readonly wheel = new SingaporeFlyer();
  private readonly runners: PromenadeRunners;
  private readonly water: BayWater;
  private readonly beams: BayLights;
  private readonly origin = point();
  private readonly drawn = {
    cameraLane: null as number | null,
    footLift: null as number | null,
    joggerStation: null as number | null,
    boatPosition: null as number | null,
    jetHeight: null as number | null,
    stageBeam: null as number | null,
    helixLight: null as number | null,
    groveHue: null as number | null,
    capsuleHeight: null as number | null,
  };

  static async load(course: Course) {
    const loader = new TextureLoader();
    const results = await Promise.allSettled(
      ['hotel', 'offices', 'palms', 'visitors', 'merlion'].map((n) =>
        loader.loadAsync('courses/marinabay-' + n + '.webp'),
      ),
    );
    const images: Texture[] = [];
    for (const r of results) if (r.status === 'fulfilled') images.push(r.value);
    const bad = results.find((r) => r.status === 'rejected');
    if (bad) {
      for (const i of images) i.dispose();
      throw bad.reason;
    }
    return new BayfrontNight(course, images);
  }
  private constructor(
    private readonly course: Course,
    private readonly images: Texture[],
  ) {
    const [hotel, offices, palm, people, lion] = images as [
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
    ];
    for (const t of images) t.colorSpace = SRGBColorSpace;
    for (const t of [hotel, offices]) {
      t.wrapS = t.wrapT = RepeatWrapping;
      t.anisotropy = 4;
    }
    for (const t of [palm, people, lion]) t.flipY = false;
    this.palms.map = palm;
    this.visitors.map = people;
    this.statue.map = lion;
    const uv = vec2(positionWorld.x.add(positionWorld.z.mul(0.79)), positionWorld.y.negate());
    this.hotel.colorNode = texture(hotel, uv.mul(0.039)).rgb.mul(1.42);
    this.offices.colorNode = texture(offices, uv.mul(0.045)).rgb.mul(0.72);
    const variation = positionWorld.x
      .mul(0.71)
      .fract()
      .smoothstep(0.004, 0.027)
      .mul(positionWorld.z.mul(1.37).fract().smoothstep(0.004, 0.039));
    const lamps = positionWorld.x
      .add(positionWorld.z.mul(0.838))
      .mul(0.213)
      .cos()
      .mul(0.09)
      .add(0.73);
    this.paving.colorNode = vertexColor().rgb.mul(variation.mul(0.29).add(lamps));
    const wave = positionWorld.z.mul(0.41).add(positionWorld.x.mul(0.058)).add(this.phase).sin();
    const chop = positionWorld.x
      .add(positionWorld.z.mul(0.42))
      .mul(3.7)
      .add(this.phase.mul(2.19))
      .cos();
    this.ripple.colorNode = vertexColor().rgb.mul(chop.mul(0.32).add(wave.mul(0.35)).add(0.74));
    this.sea.colorNode = mix(
      vertexColor().rgb,
      vec2(0.013, 0.057).xyy,
      wave.mul(0.067).add(chop.mul(0.052)).add(0.12),
    );

    const hub = course.place(10254, 87);
    const viewer = course.place(10120);
    this.wheel.root.position.set(hub.x, hub.y + 45, hub.z);
    this.wheel.root.rotation.y = Math.atan2(viewer.x - hub.x, viewer.z - hub.z);
    this.runners = new PromenadeRunners(course);
    this.water = new BayWater(course);
    this.beams = new BayLights(course);
    this.root.add(this.runners.root, this.water.root, this.beams.root, this.wheel.root);
  }

  update(metres: number, time: number) {
    this.phase.value = time * 0.83;
    const hue = 0.76 + 0.12 * Math.sin(time * 0.19);
    this.blossom.color.setHSL(hue, 0.86, 0.74);
    this.drawn.groveHue = Math.abs(metres - 7650) < 350 ? hue : null;
    this.wheel.root.visible = metres > 9460;
    this.drawn.capsuleHeight = this.wheel.root.visible ? this.wheel.update(time) : null;
    this.runners.update(metres, time);
    this.water.update(metres, time);
    this.beams.update(metres, time);
    this.drawn.joggerStation = this.runners.station;
    this.drawn.footLift = this.runners.lift;
    this.drawn.jetHeight = this.water.jetHeight;
    this.drawn.boatPosition = this.water.boatPosition;
    this.drawn.stageBeam = this.beams.stageBeam;
    this.drawn.helixLight = this.beams.helixLight;
  }

  sightline(metres: number, camera: Vector3, ahead: CoursePlace) {
    this.drawn.cameraLane = null;
    for (const [station, angle, follow, lift, pitch] of views) {
      const gap = Math.abs(metres - station);
      if (gap >= 132) continue;
      const p = this.course.place(metres, 0, this.origin);
      const yaw = p.heading - (angle * Math.PI) / 180;
      const t = Math.min(1, (132 - gap) / 116);
      roadView(
        camera,
        ahead,
        p,
        p.x - 20 * Math.sin(yaw),
        p.z - 20 * Math.cos(yaw),
        t * t * (3 - 2 * t),
        lift,
        pitch,
        follow,
      );
      this.drawn.cameraLane =
        (camera.x - p.x) * Math.cos(p.heading) - (camera.z - p.z) * Math.sin(p.heading);
      break;
    }
  }

  report() {
    return this.drawn;
  }

  dispose() {
    this.root.clear();
    this.wheel.dispose();
    this.runners.dispose();
    this.beams.dispose();
    this.water.dispose();
    for (const item of [...this.images, ...Object.values(this.materials)]) item.dispose();
  }
}
