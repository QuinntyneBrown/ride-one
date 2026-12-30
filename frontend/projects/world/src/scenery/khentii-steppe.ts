import { aimAtLandmark } from './road-view';
import {
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
  BackSide,
  MeshBasicNodeMaterial,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import {
  cameraPosition,
  color,
  mix,
  positionWorld,
  sin,
  smoothstep,
  texture,
  uniform,
  uv,
  vec2,
  vec3,
} from 'three/tsl';
import type { Course, CoursePlace } from './course';
import { SteppeHerd, groundShade } from './steppe-herd';
import { SteppeWind } from './steppe-wind';

const viewpoints = [
  [120, 151, -4, 1.4],
  [3160, 3182, -12, 2.3],
  [6550, 6566, -4.3, 1.3],
  [9740, 9754, -7.6, 2.2],
  [13420, 13432, 4.2, 1.5],
  [18740, 18769, 18, 2.5],
] as const;
const point = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
export class KhentiiSteppe {
  readonly root = new Group();
  readonly materials = {
    SteppeRuts: new MeshBasicNodeMaterial({ side: DoubleSide, fog: false }),
    SteppeTurf: new MeshBasicNodeMaterial({ side: DoubleSide, fog: false }),
    GerFelt: new MeshBasicMaterial({ side: DoubleSide }),
    SteppeFlowers: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.42 }),
  };
  private readonly evening = uniform(0);
  private readonly clock = uniform(0);
  private readonly herd: SteppeHerd;
  private readonly shadowPlane = new PlaneGeometry(1, 1);
  private readonly shadowMaterial = new MeshBasicNodeMaterial({
    color: 0x272e24,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
  });
  private readonly wind: SteppeWind;
  private readonly position = point();
  private readonly focus = point();
  private readonly sky = new Mesh(
    new SphereGeometry(24500, 24, 12),
    new MeshBasicNodeMaterial({ side: BackSide, depthWrite: false, fog: false }),
  );

  /** Preserve the blue above the low evening light. The panorama spans the forward
   * hemisphere. Sampling by sightline keeps the horizon level along all 19 km. */
  private skyLight(map: Texture) {
    const ray = positionWorld.sub(cameraPosition).normalize();
    const height = ray.y;
    // Keep distant mountains stationary while the cloud layer drifts.
    const drift = sin(this.clock.mul(0.012))
      .mul(0.083)
      .mul(smoothstep(0.055, 0.18, height));
    const panorama = texture(
      map,
      vec2(ray.z.mul(0.419).add(0.5).sub(drift), height.mul(-1.48).add(0.758)),
    ).rgb;
    const top = smoothstep(0.35, 0.51, height);
    const clouds = mix(panorama, color(0x2467ad), top);
    const range = ray.sub(vec3(0.995, 0.076, 0.065)).length();
    const horizon = smoothstep(0.018, 0.32, height).oneMinus();
    const afterglow = smoothstep(0.0, 0.54, range).oneMinus();
    const amber = mix(color(0xf98443), color(0xffda89), afterglow);
    const twilight = mix(clouds.mul(color(0xc1a2b6)), amber, horizon.mul(0.79)).add(
      afterglow.pow(3).mul(vec3(0.73, 0.35, 0.09)),
    );
    const disc = smoothstep(0.014, 0.017, range).oneMinus();
    this.sky.material.colorNode = mix(
      clouds,
      mix(twilight, vec3(4.6, 3.4, 1.86), disc),
      this.evening,
    );
    this.sky.position.set(9000, 110, 0);
    // The renderer draws its fallback dome at -1 and the course at 0.
    this.sky.renderOrder = -0.5;
    this.root.add(this.sky);
  }

  static async load(course: Course) {
    const loader = new TextureLoader();
    const result = await Promise.allSettled(
      ['steppe-felt', 'steppe-ruts', 'steppe-sky', 'steppe-flowers', 'gardena-turf'].map((name) =>
        loader.loadAsync('courses/' + name + '.webp'),
      ),
    );
    const maps = result.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const error = result.find((r) => r.status === 'rejected');
    if (error) {
      for (const map of maps) map.dispose();
      throw error.reason;
    }
    return new KhentiiSteppe(course, maps);
  }
  private constructor(
    private readonly course: Course,
    private readonly maps: Texture[],
  ) {
    this.shadowMaterial.opacityNode = smoothstep(0.19, 0.5, uv().sub(0.5).length())
      .oneMinus()
      .mul(0.78);
    for (const map of maps) {
      map.colorSpace = SRGBColorSpace;
      map.flipY = false;
    }
    const [felt, ruts, sky, flowers, turf] = maps as [Texture, Texture, Texture, Texture, Texture];
    ruts.wrapT = turf.wrapS = turf.wrapT = RepeatWrapping;
    this.materials.GerFelt.map = felt;
    this.skyLight(sky);
    this.materials.SteppeFlowers.map = flowers;
    // Soft-edged cloud streaks move together across the rolling turf and both
    // sets of ruts. A second scale of grass breaks up the long straight verges.
    const wind = this.clock.mul(0.035);
    const wave = sin(positionWorld.x.mul(0.019).add(positionWorld.z.mul(0.014)).add(wind)).add(
      sin(positionWorld.z.mul(0.032).sub(positionWorld.x.mul(0.012)).add(wind)).mul(0.68),
    );
    const shadows = smoothstep(-0.63, 0.8, wave).mul(0.52).add(0.48);
    const grass = texture(turf, positionWorld.xz.mul(0.13)).rgb;
    const patch = texture(turf, positionWorld.xz.mul(0.022)).rgb;
    const straw = sin(positionWorld.z.mul(0.19).add(sin(positionWorld.x.mul(0.113)).mul(1.8)))
      .mul(0.09)
      .add(0.24);
    const slope = mix(color(0x88c4b0), color(0xf5da88), straw);
    const season = mix(slope, color(0xffb958), this.evening);
    const pasture = mix(grass, patch, 0.19).mul(season).mul(shadows).mul(1.38);
    const haze = smoothstep(62, 510, positionWorld.sub(cameraPosition).length()).mul(0.47);
    const ridges = mix(color(0x709db5), color(0x9f6f53), this.evening);
    const plain = mix(
      mix(pasture, ridges, haze),
      ridges,
      smoothstep(440, 1100, positionWorld.sub(cameraPosition).length()).mul(0.64),
    );
    this.materials.SteppeTurf.colorNode = plain;
    const u = uv().x.add(sin(positionWorld.x.mul(0.44).add(positionWorld.z)).mul(0.006));
    const tread = texture(ruts, vec2(u, uv().y)).rgb;
    const verge = smoothstep(0.95, 1.23, tread.g.div(tread.r.add(0.001)));
    const bank = smoothstep(0.036, 0.089, u.sub(0.5).abs().sub(0.194).abs());
    const tracks = tread
      .mul(mix(color(0xefcea7), color(0xffbc7a), this.evening))
      .mul(shadows)
      .mul(bank.mul(-0.36).add(1));
    const edge = smoothstep(0.32, 0.41, u.sub(0.5).abs());
    // Reveal the other trail through the uncut turf where two tracks meet.
    const sod = edge.max(verge);
    this.materials.SteppeRuts.maskNode = sod.lessThan(0.95);
    this.materials.SteppeRuts.colorNode = mix(tracks, plain, sod);
    for (const [metres, lane, radius] of [
      [225, -36, 3.3],
      [3182, -12, 3.9],
      [3201, -23, 3.2],
      [3218, -15, 3.5],
      [4440, 29, 3.4],
      [11040, -28, 3.2],
      [13455, -31, 3.1],
      [18769, 18, 3.6],
      [18790, 24, 3.1],
    ] as const) {
      const p = course.place(metres, lane, this.position);
      const shadow = new Mesh(this.shadowPlane, this.shadowMaterial);
      const length = metres > 18000 ? radius * 4 : radius * 1.65;
      groundShade(shadow, p, length * 2, radius * 2.3);
      this.root.add(shadow);
    }
    this.herd = new SteppeHerd(course, this.shadowPlane, this.shadowMaterial);
    this.root.add(this.herd.mesh, this.herd.dust, this.herd.contacts);
    this.wind = new SteppeWind(course);
    this.root.add(this.wind.root);
    this.update(0, 0);
  }
  update(metres: number, time: number) {
    this.herd.update(metres, time);
    this.wind.update(metres, time);
    this.clock.value = time;
    const dusk = Math.max(0, Math.min(1, (metres - 14100) / 4500));
    this.evening.value = dusk * dusk * (3 - 2 * dusk);
  }

  frameView(metres: number, camera: Vector3, ahead: CoursePlace) {
    for (const [at, to, lane, lift] of viewpoints) {
      const gap = Math.abs(at - metres);
      if (gap > 50) continue;
      const r = this.course.place(metres, 0, this.position),
        p = this.course.place(to, lane, this.focus);
      // Ease out before the target swings behind the bike. A partial turn
      // leaves the landmark next to the rider instead of behind the jersey.
      const t = Math.max(0, Math.min(1, (50 - gap) / 36, (to - metres) / 18));
      const weight = 0.48 * t * t * (3 - 2 * t);
      aimAtLandmark(camera, ahead, r, p, weight, lift, 2.16, 5.2, 14);
    }
  }
  report() {
    return {
      horseStride: this.herd.horseStride,
      foreHoofLift: this.herd.foreHoofLift,
      horseMuzzle: this.herd.horseMuzzle,
      yakMuzzle: this.herd.yakMuzzle,
      herderTravel: this.herd.herderTravel,
      scarfFold: this.wind.scarfFold,
      scarfLift: this.wind.scarfLift,
      smokeDrift: this.wind.smokeDrift,
    };
  }
  dispose() {
    this.root.clear();
    this.herd.dispose();
    this.wind.dispose();
    this.sky.geometry.dispose();
    this.sky.material.dispose();
    for (const resource of [
      this.shadowPlane,
      this.shadowMaterial,
      ...this.maps,
      ...Object.values(this.materials),
    ])
      resource.dispose();
  }
}
