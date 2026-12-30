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
import {
  cameraPosition,
  positionWorld,
  sin,
  texture,
  uniform,
  uv,
  vec2,
  vec3,
  vertexColor,
} from 'three/tsl';
import type { Course, CoursePlace } from './course';
import { roadView } from './road-view';
import { SeattleLandmarks } from './seattle-landmarks';

const point = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
// First four heights are above the street. The two panoramas are measured
// from the water, as the road descends towards the piers and climbs again.
const views = [
  [80, 98.4, 0, 3.07, 'forward'],
  [1790, 1795.5, -8.55, 2.37, 'left'],
  [3380, 3385.5, 8.55, 2.26, 'right'],
  [5220, 5228, 12.5, 3.04, 'right'],
  [7690, 7744, -85, 9.18, 'forward'],
  [10130, 10215, -124, 17, 'forward'],
] as const;

export class ElliottMarket {
  readonly root = new Group();
  readonly materials = {
    MarketBrick: new MeshBasicNodeMaterial({ side: DoubleSide }),
    ElliottWater: new MeshBasicNodeMaterial({ side: DoubleSide }),
    MarketMasonry: new MeshBasicMaterial({ side: DoubleSide, color: 0xb7897e }),
    SeattleMarket: new MeshBasicMaterial({ side: DoubleSide, vertexColors: true }),
    ArcadeCounters: new MeshBasicMaterial({ side: DoubleSide, color: 0xc3a98e }),
    MarketShoppers: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.4 }),
    MarketLettering: new MeshBasicMaterial({ side: DoubleSide }),
    PublicMarketClock: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.37, fog: false }),
    OlympicRidge: new MeshBasicNodeMaterial({
      side: DoubleSide,
      transparent: true,
      depthWrite: false,
      fog: false,
    }),
  };

  private readonly wave = uniform(0);
  private readonly p = point();
  private readonly q = point();
  private readonly landmarks: SeattleLandmarks;

  static async load(course: Course) {
    const results = await Promise.allSettled(
      ['fronts', 'counters', 'shoppers', 'lettering', 'clock', 'olympics', 'brick'].map((k) =>
        new TextureLoader().loadAsync('courses/pikeplace-' + k + '.webp'),
      ),
    );
    const images = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const failed = results.find((r) => r.status === 'rejected');
    if (failed) {
      for (const t of images) t.dispose();
      throw failed.reason;
    }
    return new ElliottMarket(course, images);
  }

  private constructor(
    private readonly course: Course,
    private readonly textures: Texture[],
  ) {
    for (const t of textures) {
      t.flipY = false;
      t.colorSpace = SRGBColorSpace;
    }
    const [fronts, counters, shoppers, lettering, clock, olympics, brick] = textures;
    this.materials.SeattleMarket.map = fronts!;
    this.materials.MarketMasonry.map = brick!;
    this.materials.ArcadeCounters.map = counters!;
    this.materials.MarketShoppers.map = shoppers!;
    this.materials.MarketLettering.map = lettering!;
    this.materials.PublicMarketClock.map = clock!;
    // Where the road turns parallel to the range, fade the glancing
    // end of the panorama into the dawn haze before the far clip plane.
    const mountains = texture(olympics!, uv());
    const haze = positionWorld.distance(cameraPosition).smoothstep(425, 724);
    this.materials.OlympicRidge.colorNode = mountains.rgb;
    this.materials.OlympicRidge.opacityNode = mountains.a.mul(haze.oneMinus());

    this.materials.PublicMarketClock.color.setRGB(1.73, 0.77, 0.74);
    brick!.wrapS = brick!.wrapT = RepeatWrapping;
    this.paving(brick!);
    this.water();
    this.landmarks = new SeattleLandmarks(course);
    this.root.add(this.landmarks.root);
  }

  private paving(brick: Texture) {
    // UV now measures metres along and across the street. Small dark joints
    // interrupt the warm strips of reflected light beneath the market roofs.
    const u = uv().x,
      v = uv().y.sub(1);
    const pavers = texture(brick, uv().mul(vec2(0.394, 0.524))).rgb;
    const grout = pavers.r.smoothstep(0.154, 0.292);
    const shimmer = sin(u.mul(3.71).add(v.mul(5.6)))
      .mul(0.57)
      .add(sin(u.mul(0.94).sub(v.mul(8.04))).mul(0.32));
    const wash = sin(v.mul(3.48).add(shimmer.mul(0.37)))
      .mul(0.46)
      .add(0.54);
    const edge = v.abs().smoothstep(1.6, 4.18);
    const dry = pavers.mul(vertexColor().rgb.mul(0.394).add(0.326));
    const damp = vec3(0.096, 0.143, 0.214).mul(wash.mul(0.57).add(0.43));
    const window = sin(u.mul(0.43).add(v.mul(0.53))).smoothstep(0.28, 0.973);
    const gold = edge.mul(window).mul(wash).mul(grout);
    const sign = u.sub(91).abs().smoothstep(0, 16).oneMinus();
    const red = sin(v.mul(3.8).add(shimmer.mul(0.36)))
      .smoothstep(0.01, 0.922)
      .mul(sign)
      .mul(grout)
      .mul(0.86);
    this.materials.MarketBrick.colorNode = dry
      .add(damp.mul(grout.mul(0.608).add(0.121)))
      .add(vec3(0.267, 0.147, 0.047).mul(gold))
      .add(vec3(0.35, 0.041, 0.036).mul(red));
  }

  private water() {
    // Two crossing ripples break up a warm band below the ridge. Both are
    // pinned to the same clock as the ferry, including reduced motion.
    const x = positionWorld.x,
      z = positionWorld.z;
    const wind = sin(x.mul(0.21).add(z.mul(0.042)).add(this.wave.mul(0.96)));
    const chop = sin(x.mul(0.18).add(z.mul(2.73)).sub(this.wave.mul(1.86)).add(wind.mul(1.41)));
    const spray = sin(x.mul(2.912).sub(z.mul(5.123)).sub(this.wave.mul(1.1)));
    const cross = sin(x.mul(0.52).sub(z.mul(0.419)).add(spray).add(this.wave.mul(0.55)));
    const light = chop.mul(0.71).add(cross.mul(0.29)).smoothstep(0.62, 0.99);
    this.materials.ElliottWater.colorNode = vertexColor()
      .rgb.mul(wind.mul(0.136).add(0.923))
      .add(vec3(0.357, 0.243, 0.165).mul(light));
  }

  update(metres: number, time: number) {
    this.wave.value = time;
    this.landmarks.update(metres, time);
  }

  sightline(metres: number, camera: Vector3, ahead: CoursePlace) {
    for (const [at, to, lane, height, view] of views) {
      const bay = at >= 7690;
      const gap = metres - at;
      const blend = 1 - Math.abs(gap) / (bay ? 91 : gap < 0 ? 51 : 33);
      if (blend <= 0) continue;
      // Keep a forward reference as the rider passes the stall. A fixed
      // target on a narrow street would briefly spin the camera backwards.
      const r = this.course.place(metres, 0, this.p);
      const lead = gap < -4 ? 0 : gap > 4 ? gap : (gap + 4) ** 2 / 16;
      const t = this.course.place(to + lead, lane, this.q);
      const back = at === 7690 ? 7.33 : bay ? 6.46 : 5.94;
      const eye = at === 7690 ? 3.91 : bay ? 2.78 : 2.12;
      const target = bay ? height : t.y + height;
      const pitch = eye + (14 * (target - r.y - eye)) / (Math.hypot(t.x - r.x, t.z - r.z) + back);
      roadView(
        camera,
        ahead,
        r,
        t.x,
        t.z,
        blend * blend * (3 - 2 * blend),
        eye - 1.8,
        pitch,
        back,
        view,
      );
      return;
    }
  }

  report() {
    return this.landmarks.report();
  }

  dispose() {
    this.root.clear();
    this.landmarks.dispose();
    for (const resource of [...Object.values(this.materials), ...this.textures]) resource.dispose();
  }
}
