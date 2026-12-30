import { roadView } from './road-view';
import { Workshop } from './wiesn-workshop';
import { Dray } from './wiesn-dray';
import { stein, Trombonist, Balloons, AlmondKettles } from './wiesn-details';
import { carousel, BigWheel } from './wiesn-rides';
import {
  DoubleSide,
  Group,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import { cos, mix, positionWorld, sin, uniform, vec3, vertexColor } from 'three/tsl';
import type { Course, CoursePlace } from './course';

const point = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
const picture = (cut = false) =>
  new MeshBasicMaterial({ side: DoubleSide, alphaTest: cut ? 0.38 : 0 });

// Aim across the rider at the street-side figures, parallel to the train
// of horses and up at the two taller silhouettes. Close subjects follow
// the rider before easing out to avoid turning back down the street.
const views = [
  { at: 80, aim: 106, lane: 3.16, follow: 0.84, span: 79, eye: 1.61, pitch: 4.29, back: 6.95 },
  {
    at: 1860,
    aim: 1862.31,
    lane: -3.48,
    follow: 0.96,
    span: 86,
    eye: 1.62,
    pitch: 2.09,
    back: 4.81,
  },
  { at: 3410, aim: 3410.57, lane: 4.2, follow: 1, span: 121, eye: 2.22, pitch: 2.91, back: 6.34 },
  { at: 5790, aim: 5812, lane: -48, follow: 0.52, span: 142, eye: 1.96, pitch: 5.36, back: 8.52 },
  {
    at: 7710,
    aim: 7714.98,
    lane: 5.74,
    follow: 0.98,
    span: 89,
    eye: 1.76,
    pitch: 2.2,
    back: 4.97,
  },
  {
    at: 10190,
    aim: 10263,
    lane: -4.86,
    follow: 0.56,
    span: 139,
    eye: 1.63,
    pitch: 4.92,
    back: 8.08,
  },
] as const;
export class WiesnParade {
  readonly root = new Group();
  readonly materials = {
    WiesnStreet: new MeshBasicNodeMaterial({ side: DoubleSide }),
    WiesnHalls: picture(),
    WiesnStalls: picture(),
    WiesnGuests: picture(true),
    BavariaFigure: picture(true),
    Blaskapelle: picture(true),
    BeerHallSigns: picture(),
    BavarianBunting: picture(),
  };
  private readonly p = point();
  private readonly t = point();

  private readonly night = uniform(0);
  private readonly shop = new Workshop();
  private readonly mug = stein(this.shop);
  private readonly solo = new Trombonist(this.shop);
  private readonly wagon = new Dray(this.shop);
  private readonly balloons = new Balloons(this.shop);
  private readonly almonds = new AlmondKettles(this.shop);
  private readonly counter = new Group();
  private readonly wheel = new BigWheel(this.shop);
  private readonly rides = carousel(this.shop);
  private readonly pose = {
    steinTurn: null as number | null,
    brassBeat: null as number | null,
    slideReach: null as number | null,
    horseStep: null as number | null,
    drayTravel: null as number | null,
    balloonRise: null as number | null,
    almondTurn: null as number | null,
    roundaboutTurn: null as number | null,
    wheelTurn: null as number | null,
  };
  static async load(course: Course) {
    const loaded = await Promise.allSettled(
      ['hall', 'stall', 'guests', 'statue', 'parade', 'signs', 'bunting'].map((key) =>
        new TextureLoader().loadAsync('courses/oktoberfest-' + key + '.webp'),
      ),
    );
    const textures = loaded.flatMap((result) =>
      result.status === 'fulfilled' ? [result.value] : [],
    );
    const failure = loaded.find((result) => result.status === 'rejected');
    if (failure) {
      for (const texture of textures) texture.dispose();
      throw failure.reason;
    }
    return new WiesnParade(course, textures);
  }

  private place(group: Group, m: number, lane: number, turn = 0, rise = 0) {
    const p = this.course.pavedPlace(m, lane, this.p);
    group.position.set(p.x, p.y + rise, p.z);
    group.rotation.y = p.heading + Math.PI / 2 + turn;
  }
  private constructor(
    private readonly course: Course,
    private readonly textures: Texture[],
  ) {
    const mats = [
      this.materials.WiesnHalls,
      this.materials.WiesnStalls,
      this.materials.WiesnGuests,
      this.materials.BavariaFigure,
      this.materials.Blaskapelle,
      this.materials.BeerHallSigns,
      this.materials.BavarianBunting,
    ];
    for (const [i, texture] of textures.entries()) {
      texture.colorSpace = SRGBColorSpace;
      texture.flipY = false;
      mats[i]!.map = texture;
    }

    // Follow the road's 150 m heading curve. Integrating the first-order
    // sine gives the lateral axis to within 15 cm at the six approaches.
    // Only the near-grey asphalt receives the pools of warm lamplight.
    const ink = vertexColor().rgb;
    const along = positionWorld.x.mul(1.0049).sub(80);
    const lane = positionWorld.z.sub(cos(along.div(150)).sub(0.8611).mul(20.87));
    const bitumen = ink.r
      .sub(0.174)
      .abs()
      .add(ink.g.sub(0.165).abs())
      .add(ink.b.sub(0.174).abs())
      .smoothstep(0.038, 0.091)
      .oneMinus();
    const grain = sin(positionWorld.x.mul(48.387).add(positionWorld.z.mul(71.437)))
      .mul(172.12)
      .fract()
      .sub(0.5);
    const wear = sin(lane.mul(3.03).add(sin(along.mul(0.19)).mul(0.67)));
    const kerb = lane.abs().smoothstep(4.2, 8);
    // The tent shadow falls diagonally across the avenue. A second band
    // follows the wires across the lane, then fades out in the evening.
    const diagonal = along.add(lane.mul(0.96));
    const shade = sin(diagonal.mul(0.129))
      .add(sin(diagonal.mul(0.3)).mul(0.31))
      .smoothstep(0.52, 0.92);
    const wire = sin(diagonal.mul(0.737)).abs().smoothstep(0.003, 0.072).oneMinus();
    const light = sin(along.mul(0.479).add(lane.mul(0.195)))
      .mul(0.5)
      .add(0.5);
    const pool = light.mul(light).mul(kerb.mul(0.49).add(0.51));
    const texture = grain.mul(0.126).add(wear.mul(0.053)).add(0.98).sub(kerb.mul(0.21));
    const day = shade.mul(0.34).add(wire.mul(0.061)).oneMinus().mul(texture);
    const dusk = vec3(0.19, 0.228, 0.36)
      .add(pool.mul(vec3(0.72, 0.34, 0.086)))
      .mul(texture);
    const paving = ink.mul(mix(vec3(day), dusk, this.night));
    const amber = ink.r.smoothstep(0.47, 0.9);
    const tint = mix(vec3(1), vec3(0.34, 0.423, 0.65), this.night.mul(amber.oneMinus()));
    this.materials.WiesnStreet.colorNode = mix(ink.mul(tint), paving, bitumen);

    this.counter.add(this.almonds.root);
    this.place(this.mug, 116, 20, -Math.PI / 2 + 0.47, 22.25);
    this.place(this.solo.root, 1859.29, -2.89, -0.68);
    this.place(this.balloons.root, 5811, -50, -0.31);
    this.place(this.counter, 7713, 6.93, -Math.PI + 0.36);
    this.place(this.wheel.root, 10271, -26, -Math.PI / 2 - 0.296);
    this.place(this.rides, 10207, -20.7);
    this.root.add(
      this.mug,
      this.solo.root,
      this.wagon.root,
      this.balloons.root,
      this.counter,
      this.wheel.root,
      this.rides,
    );
  }

  update(metres: number, time: number) {
    const fade = Math.max(0, Math.min(1, (metres - 3900) / 5900));
    this.night.value = fade * fade * (3 - 2 * fade);
    this.mug.visible = Math.abs(metres - 116) < 234;
    this.mug.rotation.y = 0.52 + time * 0.371;
    this.pose.steinTurn = this.mug.visible ? this.mug.rotation.y : null;
    this.solo.root.visible = Math.abs(metres - 1863) < 129;
    this.pose.slideReach = this.solo.root.visible ? this.solo.update(time) : null;
    this.pose.brassBeat = this.solo.root.visible ? this.solo.beat : null;
    const m = this.wagon.update(metres, time);
    this.pose.drayTravel = m;
    this.pose.horseStep = m !== null ? this.wagon.step : null;
    if (m !== null) this.place(this.wagon.root, m, 4.15);
    this.balloons.root.visible = Math.abs(metres - 5811) < 231;
    this.pose.balloonRise = this.balloons.root.visible ? this.balloons.update(time) : null;
    this.counter.visible = Math.abs(metres - 7713) < 109;
    this.pose.almondTurn = this.counter.visible ? this.almonds.update(time) : null;
    this.wheel.root.visible = Math.abs(metres - 10271) < 497;
    this.pose.wheelTurn = this.wheel.root.visible ? this.wheel.update(time) : null;
    this.rides.visible = Math.abs(metres - 10207) < 231;
    this.rides.rotation.y = -0.257 * time;
    this.pose.roundaboutTurn = this.rides.visible ? this.rides.rotation.y : null;
  }
  sightline(metres: number, camera: Vector3, ahead: CoursePlace) {
    const s = views.find((v) => Math.abs(metres - v.at) < v.span);
    if (!s) return;
    const offset = metres - s.at;
    const f = Math.min(1, (1 - Math.abs(offset) / s.span) * 1.19);
    const r = this.course.place(metres, 0, this.p);
    const t = this.course.place(s.aim + s.follow * offset, s.lane, this.t);
    roadView(camera, ahead, r, t.x, t.z, f, s.eye - 1.8, s.pitch, s.back, 'panorama');
  }
  report() {
    return this.pose;
  }
  dispose() {
    this.root.clear();
    this.shop.dispose();
    for (const item of [...Object.values(this.materials), ...this.textures]) item.dispose();
  }
}
