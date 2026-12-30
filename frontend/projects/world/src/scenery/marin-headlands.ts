import { aimAtLandmark } from './road-view';
import {
  Color,
  DoubleSide,
  Group,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import { color, mix, positionWorld, sin, smoothstep, texture, uniform, uv, vec2 } from 'three/tsl';
import { caribanaCyclists, type SceneRider } from './caribana-cyclists';
import type { Course, CoursePlace } from './course';
// Distant photos dissolve into the sky and the next layer of hills at every edge.
function vista() {
  return new MeshBasicNodeMaterial({
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
    fog: false,
  });
}

const views = [
  [120, 165, 0, 5],
  [2310, 2339, 0.4, 1.1],
  [4770, 4830, -310, -4],
  [6950, 7094, -350, 20],
  [9420, 9460, -425, -17],
  [11920, 11999, 11, 10],
] as const;
const scratch = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
type Riders = Awaited<ReturnType<typeof caribanaCyclists>>;

export class MarinHeadlands {
  readonly root = new Group();
  readonly materials = {
    MarinInversion: vista(),
    RedwoodBark: new MeshBasicNodeMaterial({ side: DoubleSide }),
    MuirRedwoods: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.42, color: 0xa7c3ad }),
    BayHorizon: vista(),
    GateWater: new MeshBasicNodeMaterial({ side: DoubleSide, fog: false }),
    StinsonShore: vista(),
    MarinSigns: new MeshBasicMaterial({ side: DoubleSide }),
    MarinRidge: new MeshBasicNodeMaterial({ side: DoubleSide }),
    PanoramicRoad: new MeshBasicNodeMaterial({ side: DoubleSide }),
    Inversion: new MeshBasicNodeMaterial({
      side: DoubleSide,
      transparent: true,
      depthWrite: false,
    }),
  };
  private readonly club: SceneRider[] = [];
  private readonly time = uniform(0);
  private readonly point = scratch();
  private readonly target = scratch();
  private readonly poses = {
    clubCrank: null as number | null,
    fogDrift: null as number | null,
    surfTravel: null as number | null,
  };
  static async load(course: Course, low: boolean) {
    const loader = new TextureLoader(),
      plain = new MeshStandardMaterial({ color: 0xffffff, vertexColors: true });
    const results = await Promise.allSettled(
      [
        'tamalpais-redwoods',
        'tamalpais-bay',
        'tamalpais-stinson',
        'tamalpais-trail',
        'tamalpais-grass',
        'galibier-tarmac',
        'galibier-cloud',
        'tamalpais-bark',
        'tamalpais-inversion',
      ].map((n) => loader.loadAsync('courses/' + n + '.webp')),
    );
    const maps = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : [])),
      failure = results.find((r) => r.status === 'rejected');
    try {
      if (failure) throw failure.reason;
      const kit = await caribanaCyclists(plain, low);
      try {
        return new MarinHeadlands(course, maps, kit, plain);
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
    this.materials.MuirRedwoods.map = maps[0]!;
    // Below the image, continue with coastal haze instead of stretching the last row of hills.
    this.materials.BayHorizon.colorNode = mix(
      texture(maps[1]!).rgb,
      color(0xbccbd2),
      smoothstep(0.84, 1.0, uv().y),
    );
    this.materials.BayHorizon.opacityNode = smoothstep(0.02, 0.34, uv().y);
    this.materials.MarinSigns.map = maps[3]!;
    for (const m of maps.slice(4, 8)) m.wrapS = m.wrapT = RepeatWrapping;
    const margin = sin(uv().x.mul(Math.PI)).mul(sin(uv().y.mul(Math.PI)));
    this.materials.MarinInversion.colorNode = texture(
      maps[8]!,
      uv().add(vec2(sin(this.time.mul(0.047)).mul(0.003), 0)),
    ).rgb;
    this.materials.MarinInversion.opacityNode = smoothstep(0.035, 0.43, margin);

    const ground = positionWorld.xz;
    const upper = smoothstep(294, 359, positionWorld.y);
    const grassland = smoothstep(3000, 3720, uv().x);
    // Two scales keep the cool shadows pooled under the grove while breaking their edges.
    const shadows = sin(ground.x.mul(0.29).add(sin(ground.y.mul(0.52)))).mul(
      sin(ground.y.mul(0.58).add(sin(ground.x.mul(0.57)))),
    );
    const branches = sin(ground.x.mul(2.3).add(sin(ground.y.mul(4.1)))).mul(
      sin(ground.y.mul(2.74).add(sin(ground.x.mul(5.27)))),
    );
    const dapple = smoothstep(0.1, 0.65, shadows.add(branches.mul(0.24)));
    const canopy = mix(color(0x7d9099), color(0xffefd0), dapple);
    const bark = texture(maps[7]!).rgb;
    this.materials.RedwoodBark.colorNode = bark.mul(mix(color(0x998f93), color(0xf8dfbb), dapple));
    const soil = texture(maps[4]!, ground.mul(0.16)).rgb;
    const scrub = texture(maps[4]!, ground.mul(0.016)).g;
    const patches = smoothstep(0.115, 0.32, scrub.add(shadows.mul(0.049)));
    const duff = soil.mul(mix(color(0x82a154), color(0xb7aa87), patches)).mul(canopy);
    const hollows = sin(ground.x.mul(0.034).add(ground.y.mul(0.018))).mul(
      sin(ground.y.mul(0.054).add(scrub)),
    );
    const straw = soil.mul(mix(color(0x98bf72), color(0xffe298), patches)).mul(1.58);
    const knolls = mix(color(0x92a4ae), color(0xfff6ed), smoothstep(-0.84, 0.14, hollows));
    const bank = mix(duff, straw.mul(knolls), grassland);
    const shoulder = soil.mul(mix(canopy, color(0xebdec9), grassland));
    this.materials.MarinRidge.colorNode = mix(shoulder, bank, smoothstep(3.9, 5.1, uv().y));
    const road = texture(maps[5]!, ground.mul(0.22)).rgb;
    const light = mix(canopy, color(0xdce2e4), upper);
    this.materials.PanoramicRoad.colorNode = road.mul(light);
    const cloud = texture(
      maps[6]!,
      ground.mul(0.0048).add(vec2(this.time.mul(0.016), this.time.mul(0.005))),
    );
    // Slightly rippled bay below the fog. Fade into the haze before the
    // water reaches the distant skyline or either end of the valley.
    const ripples = sin(
      ground.x
        .mul(0.15)
        .add(sin(ground.y.mul(1.8)))
        .add(this.time.mul(0.36)),
    );
    const shimmer = cloud.r.mul(0.41).add(0.27).add(ripples.mul(0.098));
    this.materials.GateWater.colorNode = mix(
      color(0xbccbd2),
      mix(color(0x356786), color(0xacc4c2), shimmer),
      smoothstep(0.022, 0.4, margin),
    );
    this.materials.Inversion.colorNode = mix(color(0xabbac4), color(0xfff3df), cloud.r);
    this.materials.Inversion.opacityNode = smoothstep(0.01, 0.43, cloud.r)
      .mul(smoothstep(0.01, 0.81, margin))
      .mul(0.58);
    // Approximate the sand line in the Stinson panorama. Positive values lie
    // offshore. Only the ocean receives a moving crest, never the lagoon.
    const beach = texture(maps[2]!, uv()).rgb;
    const along = uv().y.sub(0.48);
    const offshore = along.mul(along.mul(-0.91).sub(0.48)).add(0.599).sub(uv().x);
    const ocean = smoothstep(0.43, 0.53, uv().y).mul(smoothstep(0, 0.021, offshore));
    const shallow = ocean.mul(smoothstep(0, 0.27, offshore).oneMinus());
    const water = mix(beach, color(0x309b9a), shallow.mul(0.79));
    const ripple = sin(along.mul(73))
      .mul(0.52)
      .add(sin(uv().x.mul(165)).mul(0.27));
    const crest = sin(offshore.mul(136).add(ripple).add(this.time.mul(2.3)));
    const broken = sin(uv().y.mul(207).add(uv().x.mul(93)))
      .mul(0.27)
      .add(0.72);
    const surf = ocean.mul(smoothstep(0.02, 0.124, offshore).oneMinus());
    this.materials.StinsonShore.colorNode = mix(
      water,
      color(0xfffaf0),
      surf.mul(smoothstep(0.59, 0.99, crest)).mul(broken),
    );
    this.materials.StinsonShore.opacityNode = smoothstep(0.012, 0.23, margin);
    for (const [i, jersey] of [0xff512e, 0x1baadd, 0xffdc2b, 0xf7f3e5].entries()) {
      const rider = kit.make(new Color(jersey), i + 5);
      rider.setCastShadow(false);
      this.club.push(rider);
      this.root.add(rider.group);
    }
    this.update(0, 0);
  }
  update(metres: number, t: number) {
    this.time.value = t;
    this.poses.fogDrift = metres > 3650 && metres < 8100 ? t * 0.016 : null;
    this.poses.surfTravel = Math.abs(metres - 9420) < 480 ? t * 2.3 : null;
    this.poses.clubCrank = null;
    for (const [i, r] of this.club.entries()) {
      r.group.visible = metres > 1850 && metres < 2790;
      if (!r.group.visible) continue;
      const d = metres + 7 + i * 2.35 + 1.2 * Math.sin(t * 0.23 + i * 0.18);
      const p = this.course.place(d, 1.26 + (i % 2) * 0.82, this.point);
      r.group.position.set(p.x, p.y + 0.06, p.z);
      r.group.rotation.set(p.pitch, p.heading, 0, 'YXZ');
      const angle = t * (7.35 + i * 0.11) + i * 1.9;
      r.pose(angle, 0.035 * Math.sin(t * 1.4 + i), 0.17 + 0.075 * Math.sin(t * 0.61 + i));
      if (i === 0) this.poses.clubCrank = angle;
    }
  }
  frameView(metres: number, camera: Vector3, ahead: CoursePlace) {
    for (const [at, to, lane, lift] of views) {
      const gap = Math.abs(at - metres);
      if (gap > 145) continue;
      // Near targets follow the bike so a junction never swings through the
      // camera as the rider passes its sign. Distant panoramas stay fixed.
      const target = Math.abs(lane) < 20 ? metres + (to - at) : to;
      const r = this.course.place(metres, 0, this.point),
        p = this.course.place(target, lane, this.target);
      // A side view needs a long lead-in. Ease around the rider, then hold the
      // authored sightline for the middle 30 metres before facing uphill again.
      const t = Math.min(1, (145 - gap) / 130);
      const w = t * t * (3 - 2 * t);
      const back = at === 6950 ? 7.3 : 4.8;
      aimAtLandmark(camera, ahead, r, p, w, lift, 2.35, back, 18.8);
    }
  }
  report() {
    return this.poses;
  }
  dispose() {
    this.root.clear();
    this.kit.dispose();
    this.plain.dispose();
    for (const item of [...Object.values(this.materials), ...this.maps]) item.dispose();
  }
}
