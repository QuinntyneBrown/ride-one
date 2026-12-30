import { MontrealOverlook, ParkVisitor } from './montroyal-motion';
import { camillienPavement, parcSigns, pavilionReflection } from './montroyal-paint';
import { landmarkView } from './road-view';
import {
  vec2,
  cameraPosition,
  texture,
  mix,
  positionWorld,
  sin,
  smoothstep,
  uniform,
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
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import type { Course, CoursePlace } from './course';
import { CourseCyclistKit, type RiderModel } from '../course-cyclist';
import type { RiderBody } from '../rider-body';
const point = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });

// Camera turns start and finish while the subject is in front of the rider.
// Frame the chalet on the approach and the town on the left after passing it.
const stops = [
  [80, 102, 2.38, 1.54, 0.59, 50, 22],
  [4420, 4444, 1, 2.37, 1.08, 46, 23],
  [4592, 4640, -123, 0.3, 4.96, 60, 46],
  [8190, 8215, 7.06, 1.96, 0.94, 52, 24],
  [13030, 13076, -58, 0.83, 1.98, 74, 57],
  [18635, 18696, 21, 4.84, 0.84, 81, 61],
  [24509, 24592, 35, 2.26, 0.69, 58, 17],
  [24566, 24598, -126, -0.54, 5.88, 40, 68],
] as const;

export class MontRoyalPark {
  readonly root = new Group();
  private readonly p = point();
  private readonly target = point();
  private readonly phase = uniform(0);
  private readonly labels = parcSigns();
  private readonly reflection = pavilionReflection();
  private readonly pavement = camillienPavement();
  private readonly overlook: MontrealOverlook;
  readonly materials = {
    RoyalWoods: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.61, color: 0xe6e3d6 }),
    ParcSigns: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.4, map: this.labels }),
    BelvedereCity: new MeshBasicMaterial({ side: DoubleSide }),
    CastorsWater: new MeshBasicNodeMaterial({ side: DoubleSide }),
    ParkRoad: new MeshLambertMaterial({ vertexColors: true, flatShading: true, side: DoubleSide }),
    RoyalRidge: new MeshBasicMaterial({ side: DoubleSide, vertexColors: true, map: this.pavement }),
  };
  private readonly kit: CourseCyclistKit;
  private readonly cyclists: RiderModel[];
  private readonly kitSurface = new MeshLambertMaterial({ vertexColors: true });
  private readonly runner = new ParkVisitor(0xd43726, true);
  private readonly walker = new ParkVisitor(0x1d8391, false);
  private readonly shown = {
    clubStation: null as number | null,
    wheelTurn: null as number | null,
    bendPedal: null as number | null,
    runnerStride: null as number | null,
    lakePhase: null as number | null,
    summitWalker: null as number | null,
    sailHeading: null as number | null,
    flagWave: null as number | null,
    beaconTurn: null as number | null,
  };
  static async load(course: Course, body: RiderBody) {
    const results = await Promise.allSettled(
      ['woods', 'ville'].map((name) =>
        new TextureLoader().loadAsync('courses/montroyal-' + name + '.webp'),
      ),
    );
    const imgs = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const fail = results.find((r) => r.status === 'rejected');
    if (fail) {
      for (const i of imgs) i.dispose();
      throw fail.reason;
    }
    return new MontRoyalPark(course, body, imgs);
  }
  private constructor(
    private readonly course: Course,
    body: RiderBody,
    private readonly images: Texture[],
  ) {
    const [woods, sky] = images as [Texture, Texture];
    for (const img of images) {
      img.colorSpace = SRGBColorSpace;
      img.flipY = false;
    }
    this.materials.RoyalWoods.map = woods;
    this.materials.BelvedereCity.map = sky;

    // Project a reflected ray onto the front wall of the pavilion. Distort
    // it with long and capillary waves. This needs no second render pass.
    const front = course.place(13076, -42);
    const axis = front.heading - 0.18,
      cs = Math.cos(axis),
      sn = Math.sin(axis);
    const x = positionWorld.x.sub(front.x),
      z = positionWorld.z.sub(front.z);
    const u = x.mul(-sn).sub(z.mul(cs)),
      v = z.mul(sn).sub(x.mul(cs));
    const wind = sin(u.mul(0.94).add(v.mul(1.33)).add(this.phase.mul(1.79)));
    const fine = sin(v.mul(9.81).add(u.mul(3.17)).add(wind.mul(2.44)).sub(this.phase.mul(2.63)));
    const long = sin(v.mul(2.98).sub(this.phase).add(u.mul(0.66)).add(wind.mul(1.74)));
    const band = fine.mul(0.37).add(long.mul(0.41)).add(wind.mul(0.22));
    const ray = positionWorld.sub(cameraPosition);
    const rise = v.oneMinus().add(23.42);
    const span = ray.z.mul(sn).sub(ray.x.mul(cs)).max(0.4);
    const scale = rise.div(span);
    const ru = u
      .add(ray.x.mul(-sn).sub(ray.z.mul(cs)).mul(scale))
      .add(band.mul(1.41))
      .add(4.21)
      .div(39)
      .add(0.5);
    const rv = ray.y.negate().mul(scale).add(band.mul(1.38)).div(10.56).oneMinus();
    const mask = smoothstep(0, 0.049, ru.min(ru.oneMinus()).min(rv).min(rv.oneMinus())).mul(
      smoothstep(0.2, 1.2, span),
    );
    const reflected = texture(this.reflection, vec2(ru, rv)).rgb;
    const water = mix(
      vertexColor().rgb.mul(vec3(0.49, 0.68, 0.89)),
      vec3(0.32, 0.51, 0.68),
      band.mul(0.28).add(0.39),
    );
    const surface = mix(water, reflected, mask.mul(0.69));
    this.materials.CastorsWater.colorNode = mix(
      surface,
      vec3(0.96, 0.86, 0.69),
      smoothstep(0.75, 0.95, band).mul(0.67),
    );
    this.overlook = new MontrealOverlook(course);
    this.root.add(this.overlook, this.runner, this.walker);
    this.kit = new CourseCyclistKit(this.kitSurface, body, false, true);
    this.cyclists = [0xce2b47, 0x19929e, 0xeeb32c, 0x2f5685].map((c, i) => {
      const rider = this.kit.make(new Color(c), 27 + i * 13, false, 0.55);
      this.root.add(rider.group);
      return rider;
    });
  }

  update(metres: number, time: number) {
    this.phase.value = time * 0.89;
    this.overlook.update(metres, time);
    this.shown.sailHeading = this.overlook.sailHeading;
    this.shown.lakePhase = this.shown.sailHeading !== null ? this.phase.value : null;
    this.shown.flagWave = this.overlook.flagWave;
    this.shown.beaconTurn = this.overlook.beaconTurn;
    const bend = Math.abs(metres - 4446) < 254;
    const climb = metres < 744 || bend;
    this.shown.clubStation = this.shown.wheelTurn = this.shown.bendPedal = null;
    if (climb) {
      this.kit.roll(time * (bend ? 5.35 : 6.77));
      this.shown.wheelTurn = this.kit.wheelRadians;
    }
    for (const [i, rider] of this.cyclists.entries()) {
      rider.group.visible = climb;
      if (!climb) continue;
      const d =
        metres +
        5.26 +
        (i % 2) * 2.19 +
        Math.floor(i / 2) * 5.33 +
        0.7 * Math.sin(time * 0.49 + i * 0.38);
      const lane = 3.45 + (i % 2) * 1.13 + 0.063 * Math.sin(time * 0.44 + i);
      const p = this.course.place(d, lane, this.p);
      rider.group.position.set(p.x, p.y + 0.031, p.z);
      rider.group.rotation.set(-p.pitch, p.heading, 0, 'YXZ');
      const phase = time * (6.9 + i * 0.34) + i * 1.41;
      rider.pose(phase, bend ? 0.71 : 0.18);
      if (!i) {
        this.shown.clubStation = d;
        this.shown.bendPedal = bend ? phase : null;
      }
    }
    this.shown.runnerStride = this.shown.summitWalker = null;
    this.runner.visible = Math.abs(metres - 8217) < 238;
    this.walker.visible = Math.abs(metres - 18674) < 178;
    if (this.runner.visible)
      this.shown.runnerStride = this.walk(this.runner, 8171, 155, 9.32, 0.13, 2.91, 5.41, time);
    if (this.walker.visible)
      this.shown.summitWalker = this.walk(this.walker, 18622, 51, 8.27, 0.09, 1.23, 3.66, time);
  }
  private walk(
    actor: ParkVisitor,
    centre: number,
    radius: number,
    lane: number,
    level: number,
    speed: number,
    rate: number,
    time: number,
  ) {
    const offset = (time - 30) * speed + radius + 32;
    const step = ((offset % (4 * radius)) + 4 * radius) % (4 * radius);
    const d = centre + radius - Math.abs(step - 2 * radius);
    const p = this.course.place(d, lane, this.p);
    actor.position.set(p.x, p.y + level, p.z);
    actor.rotation.y = p.heading + (step > 2 * radius ? Math.PI : 0);
    return actor.pose(rate * time);
  }

  sightline(metres: number, camera: Vector3, ahead: CoursePlace) {
    for (const [at, to, lane, rise, lift, before, after] of stops) {
      const f = metres - at;
      if (f <= -before || f >= after) continue;
      const t = Math.min(1, (1 - Math.abs(f) / (f < 0 ? before : after)) * 1.28);
      const rider = this.course.place(metres, 0, this.p),
        target = this.course.place(to, lane, this.target);
      landmarkView(
        camera,
        ahead,
        rider,
        target,
        t * t * (3 - 2 * t),
        rise,
        lift,
        true,
        Math.abs(lane) > 30 ? 'alongside' : 'forward',
      );
      break;
    }
  }
  report() {
    return this.shown;
  }
  dispose() {
    this.root.clear();
    this.overlook.dispose();
    this.runner.release();
    this.walker.release();
    for (const rider of this.cyclists) for (const resource of rider.owned) resource.dispose();
    this.kit.dispose();
    for (const item of [
      this.kitSurface,
      this.labels,
      this.pavement,
      this.reflection,
      ...this.images,
      ...Object.values(this.materials),
    ])
      item.dispose();
  }
}
