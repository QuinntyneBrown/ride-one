import { roadView } from './road-view';
import { Workshop } from './north-shore-kit';
import { BeachWalk, Paddleboard, queue, scale } from './north-shore-people';
import { Breakers } from './north-shore-reef';
import { bentPalm, spectators, turbines } from './north-shore-wind';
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
import { positionWorld, sin, vertexColor } from 'three/tsl';
import type { Course, CoursePlace } from './course';

const point = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });

// The look direction follows the bicycle down the shore. Avoid the abrupt
// reverse pan that comes from aiming at a fixed arch once the rider passes it.
const views = [
  { at: 80, aim: 107, lane: 1.89, follow: 0.93, span: 98, eye: 2.01, pitch: 2.05, back: 5.63 },
  {
    at: 1330,
    aim: 1358,
    lane: -14.1,
    follow: 0.88,
    span: 112,
    eye: 3.77,
    pitch: -0.58,
    back: 6.85,
  },
  {
    at: 2860,
    aim: 2894,
    lane: -32.4,
    follow: 0.84,
    span: 157,
    eye: 3.71,
    pitch: 1.188,
    back: 7.36,
  },
  { at: 4490, aim: 4510, lane: -30, follow: 0.91, span: 137, eye: 4.99, pitch: -1.08, back: 7.28 },
  { at: 6560, aim: 6581, lane: -3.91, follow: 0.93, span: 96, eye: 2.02, pitch: 2.21, back: 6.18 },
  { at: 8490, aim: 8500, lane: 14.12, follow: 0.94, span: 136, eye: 2.48, pitch: 1.37, back: 6.41 },
] as const;
const spots = [
  { stop: 2860, at: 2903, lane: -49, turn: -0.18 },
  { stop: 4490, at: 4505.74, lane: -34.2, turn: -0.349 },
  { stop: 6560, at: 6606, lane: -49, turn: 0.07 },
] as const;

export class NorthShoreSurf {
  readonly root = new Group();
  readonly materials = {
    KamHighway: new MeshBasicNodeMaterial({ side: DoubleSide }),
    NorthShoreSea: new MeshBasicNodeMaterial({ side: DoubleSide }),
    ShoreFlora: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.41 }),
    HaleiwaFronts: new MeshBasicMaterial({ side: DoubleSide }),
    KahukuTruck: new MeshBasicMaterial({ side: DoubleSide }),
    NorthShoreSigns: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.44 }),
    KoolauRidges: new MeshBasicMaterial({ side: DoubleSide, transparent: true, depthWrite: false }),
    TradeClouds: new MeshBasicMaterial({ side: DoubleSide, transparent: true, depthWrite: false }),
    OahuBreakers: new MeshBasicMaterial({ side: DoubleSide, transparent: true, depthWrite: false }),
  };

  private readonly p = point();
  private readonly t = point();
  private readonly shop = new Workshop();
  private readonly fruit = scale(this.shop);
  private readonly paddle = new Paddleboard(this.shop);
  private readonly set: Breakers;
  private readonly sand = new Group();
  private readonly walker = new BeachWalk(this.shop);
  private readonly crowd = spectators(this.shop);
  private readonly palm = bentPalm(this.shop);
  private readonly customers = queue(this.shop);
  private readonly turbines = turbines(this.shop);
  private readonly pose = {
    waveCrest: null as number | null,
    surferStride: null as number | null,
    queueTurn: null as number | null,
    fruitScale: null as number | null,
    paddleReach: null as number | null,
    foamFront: null as number | null,
    boardRoll: null as number | null,
    frondBend: null as number | null,
    bladeTurn: null as number | null,
  };
  static async load(course: Course) {
    const results = await Promise.allSettled(
      ['flora', 'shops', 'trucks', 'signs', 'ridges', 'breakers', 'clouds', 'swell'].map((key) =>
        new TextureLoader().loadAsync('courses/northshore-' + key + '.webp'),
      ),
    );
    const textures = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const failed = results.find((r) => r.status === 'rejected');
    if (failed) {
      for (const t of textures) t.dispose();
      throw failed.reason;
    }
    return new NorthShoreSurf(course, textures);
  }

  private place(group: Group, metres: number, lane: number, up = 0, turn = 0) {
    const p = this.course.place(metres, lane, this.p);
    group.position.set(p.x, p.y + up, p.z);
    group.rotation.y = p.heading + Math.PI / 2 + turn;
  }
  private constructor(
    private readonly course: Course,
    private readonly textures: Texture[],
  ) {
    for (const t of textures) {
      t.flipY = false;
      t.colorSpace = SRGBColorSpace;
    }
    const [flora, shop, truck, signs, ridge, breaker, clouds, swell] = textures;
    this.set = new Breakers(this.shop, swell!);
    this.materials.TradeClouds.map = clouds!;
    this.materials.ShoreFlora.map = flora!;
    this.materials.HaleiwaFronts.map = shop!;
    this.materials.KahukuTruck.map = truck!;
    this.materials.NorthShoreSigns.map = signs!;
    this.materials.KoolauRidges.map = ridge!;
    this.materials.OahuBreakers.map = breaker!;

    const road = vertexColor().rgb;
    const x = positionWorld.x,
      z = positionWorld.z;
    const grain = sin(x.mul(58.51).add(z.mul(94.13)))
      .mul(175.115)
      .fract()
      .sub(0.5);
    const patches = sin(x.mul(0.98).add(sin(z.mul(3.14))));
    this.materials.KamHighway.colorNode = road.mul(
      grain.mul(0.209).add(patches.mul(0.043)).add(0.992),
    );

    // Crossing ripples break up the straight colour bands in the shallows.
    const swash = sin(x.mul(0.938).add(sin(z.mul(0.727))));
    const chop = sin(z.mul(4.8).add(x.mul(0.51)).add(swash.mul(3.51)));
    this.materials.NorthShoreSea.colorNode = road.mul(
      swash.mul(0.048).add(chop.mul(0.055)).add(0.977),
    );

    this.place(this.fruit, 93, 5.98, 2.68);
    this.place(this.paddle.root, 1351.39, -17.49, 0, -0.314);
    this.paddle.root.position.y = 0.159;
    this.paddle.root.scale.setScalar(1.13);
    this.sand.add(this.walker.root);
    this.place(this.sand, 4502.8, -7.62);
    this.place(this.crowd, 4512.6, -6.38, -0.111);
    this.place(this.palm.palm, 6572.5, -8.13, -0.33);
    this.place(this.customers, 8502.46, 9.34);
    this.place(this.turbines.root, 8490, 0);
    this.root.add(
      this.fruit,
      this.paddle.root,
      this.set.root,
      this.sand,
      this.crowd,
      this.palm.palm,
      this.customers,
      this.turbines.root,
    );
  }

  update(metres: number, time: number) {
    const pose = this.pose;
    this.fruit.visible = Math.abs(metres - 93) < 113;
    this.fruit.rotation.z = 0.113 * Math.sin(2.68 * time);
    pose.fruitScale = this.fruit.visible ? this.fruit.rotation.z : null;

    this.paddle.root.visible = Math.abs(metres - 1346) < 166;
    pose.paddleReach = this.paddle.root.visible ? this.paddle.update(time) : null;

    const spot = spots.find((s) => Math.abs(metres - s.stop) < 249);
    if (spot) {
      this.place(this.set.root, spot.at, spot.lane, 0, spot.turn);
      this.set.root.position.y = 0.154;
    }
    Object.assign(pose, this.set.update(spot?.stop, time));

    this.sand.visible = Math.abs(metres - 4503) < 119;
    this.crowd.visible = this.sand.visible;
    pose.surferStride = this.sand.visible ? this.walker.update(time) : null;

    this.palm.palm.visible = Math.abs(metres - 6572) < 193;
    this.palm.head.rotation.x = 0.122 * Math.sin(time * 1.38) + 0.048 * Math.cos(time * 3.02);
    this.palm.head.rotation.z = 0.078 * Math.sin(time * 1.668);
    pose.frondBend = this.palm.palm.visible ? this.palm.head.rotation.x : null;

    this.customers.visible = Math.abs(metres - 8504) < 138;
    const turn = 0.317 * Math.sin(time * 0.89);
    this.customers.children[0]!.rotation.y = turn - Math.PI / 2;
    pose.queueTurn = this.customers.visible ? turn : null;

    this.turbines.root.visible = Math.abs(metres - 8490) < 438;
    for (const [i, b] of this.turbines.blades.entries()) {
      b.rotation.z = time * (0.719 + i * 0.024) + i;
    }
    pose.bladeTurn = this.turbines.root.visible ? this.turbines.blades[0]!.rotation.z : null;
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
    this.set.dispose();
    this.shop.dispose();
    for (const item of [...Object.values(this.materials), ...this.textures]) item.dispose();
  }
}
