import { aimAtLandmark } from './road-view';
import {
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  Object3D,
  RepeatWrapping,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import {
  color,
  mix,
  positionWorld,
  sin,
  smoothstep,
  texture,
  uniform,
  uv,
  fract,
  floor,
  abs,
  max,
  pow,
} from 'three/tsl';
import type { Course, CoursePlace } from './course';
// Distance, sightline target, lateral offset, target height and eye height (metres).
const views = [
  [120, 134, 0, 4.86, 2.35],
  [1830, 1994, -9, 31, 2.35],
  [3570, 3594, -2.9, 3.85, 2.35],
  [5320, 5337, -0.68, 4.85, 2.35],
  [7210, 7276, 8, 11, 2.35],
  [9870, 9935, -28, 4.63, 4.1],
] as const;
// In strasbourg_lights.chalet the serving hatch is 15° to the lane.
const alongHatch = Math.cos(Math.PI / 12);
const acrossHatch = Math.sin(Math.PI / 12);
const scratch = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
export class GrandeIle {
  readonly root = new Group();
  readonly materials = {
    AlsaceFronts: new MeshBasicMaterial({ side: DoubleSide }),
    AlsaceChalets: new MeshBasicMaterial({ side: DoubleSide }),
    CathedralStone: new MeshBasicMaterial({
      side: DoubleSide,
      alphaTest: 0.44,
      color: new Color().setRGB(1.85, 1.35, 0.84),
    }),
    KleberFir: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.43 }),
    MarketGarlands: new MeshBasicMaterial({
      side: DoubleSide,
      transparent: true,
      alphaTest: 0.09,
      depthWrite: false,
    }),
    PontsStone: new MeshBasicMaterial({ side: DoubleSide }),
    MarketShoppers: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.46 }),
    MarketSetts: new MeshBasicNodeMaterial({ side: DoubleSide }),
    IllWater: new MeshBasicNodeMaterial({ side: DoubleSide }),
  };
  private readonly mist = new SpriteMaterial({
    color: 0xf2d9bf,
    transparent: true,
    opacity: 0.49,
    depthWrite: false,
  });
  private readonly steam: Sprite[] = [];
  private readonly lamp = new SphereGeometry(0.194, 5, 3);
  private readonly glow = new MeshBasicMaterial({ color: 0xffefd8, toneMapped: false });
  private readonly bulbs = new InstancedMesh(this.lamp, this.glow, 428);
  private readonly clock = uniform(0);
  private readonly point = scratch();
  private readonly target = scratch();
  private readonly poses = {
    steamRise: null as number | null,
    treeGlow: null as number | null,
    canalRipple: null as number | null,
  };
  static async load(course: Course) {
    const loader = new TextureLoader();
    const result = await Promise.allSettled(
      [
        'strasbourg-fronts',
        'strasbourg-stalls',
        'strasbourg-cathedral',
        'strasbourg-fir',
        'strasbourg-shoppers',
        'strasbourg-cobbles',
        'galibier-cloud',
        'strasbourg-garlands',
        'strasbourg-ponts',
      ].map((n) => loader.loadAsync('courses/' + n + '.webp')),
    );
    const maps = result.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : [])),
      error = result.find((r) => r.status === 'rejected');
    if (error) {
      for (const m of maps) m.dispose();
      throw error.reason;
    }
    return new GrandeIle(course, maps);
  }
  private constructor(
    private readonly course: Course,
    private readonly maps: Texture[],
  ) {
    for (const m of maps) {
      m.colorSpace = SRGBColorSpace;
      m.flipY = false;
    }
    const [fronts, stalls, cathedral, fir, shoppers, cobbles, mist] = maps as [
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
    ];
    this.materials.MarketGarlands.map = maps[7]!;
    this.materials.PontsStone.map = maps[8]!;
    this.materials.AlsaceFronts.map = fronts;
    this.materials.AlsaceChalets.map = stalls;
    this.materials.CathedralStone.map = cathedral;
    this.materials.KleberFir.map = fir;
    this.materials.MarketShoppers.map = shoppers;
    cobbles.wrapS = cobbles.wrapT = RepeatWrapping;
    // The laid stones follow bends and fan out as the lane enters the squares.
    // Use the same cobble sample for the wet glints and the cool, dry grout.
    const stone = texture(cobbles, positionWorld.xz.mul(0.32)).rgb;
    const grain = stone.g;
    const along = uv().y.mul(4);
    const lane = uv().x.sub(0.5).mul(7.2);
    const row = along.mul(3.54).add(grain.mul(0.16));
    const column = lane.mul(2.6).add(floor(row).mul(0.5)).add(grain.mul(0.09));
    const edge = max(abs(fract(row).sub(0.5)), abs(fract(column).sub(0.5)));
    const grout = smoothstep(0.416, 0.506, edge);
    // Break the reflected amber and cobalt strips into uneven paving-length pools.
    // The slight shift per stone keeps bright edges from tracking the wheel.
    const scatter = fract(sin(floor(row).mul(1.17).add(floor(column).mul(4.36))).mul(17.72));
    const cross = lane.add(grain.sub(0.17).mul(1.71)).add(scatter.sub(0.5).mul(0.443));
    const amber = sin(cross.mul(1.72).add(sin(along.mul(0.3)).mul(0.43)));
    const pool = sin(along.mul(0.34).add(lane)).mul(0.31).add(0.69);
    const puddle = smoothstep(
      -0.84,
      0.84,
      sin(along.mul(1.28).add(cross.mul(1.38))).add(
        sin(cross.mul(5.3).sub(floor(row).mul(0.83))).mul(0.6),
      ),
    );
    const shine = pow(abs(amber), 7)
      .mul(pool)
      .mul(puddle.mul(1.28).add(0.058))
      .mul(smoothstep(0.052, 0.256, grain))
      .mul(scatter.add(0.64));
    const copper = mix(
      color(0xff6631),
      color(0xffda87),
      smoothstep(-0.85, 0.87, sin(along.mul(0.19)))
        .mul(0.6)
        .add(0.4),
    );
    const wet = mix(color(0x7798ce), copper, smoothstep(-0.86, -0.71, amber));
    this.materials.MarketSetts.colorNode = stone
      .mul(color(0x9794a3))
      .add(wet.mul(shine.mul(2.91)))
      .mul(grout.mul(-0.55).add(1));
    // In the continuous river UVs, u is metres upstream of the bridge,
    // v is distance across the Ill. Keep the long reflections tied to
    // their islands, with movement only on the crests between them.
    const river = uv().x;
    const bank = abs(uv().y);
    const wind = sin(river.mul(0.37).add(bank.mul(1.5)).sub(this.clock));
    const wake = sin(
      river
        .mul(5.7)
        .add(sin(bank.mul(1.9).add(wind)))
        .add(this.clock.mul(1.6)),
    );
    const crest = sin(
      river
        .mul(11.74)
        .add(bank.mul(1.63))
        .add(sin(bank.mul(3.13)).mul(1.81))
        .add(wake.mul(2.48))
        .sub(this.clock),
    );
    const wave = wake.mul(0.58).add(crest.mul(0.29)).add(wind.mul(0.26));
    const glint = smoothstep(-0.36, 0.87, wave);
    // The camera sees each tower's reflection extend back toward its own bank.
    const reflected = bank.add(river.mul(-0.44)).add(wave.mul(1.36)).add(wind);
    const island = (site: number) => smoothstep(2.18, 7.4, abs(reflected.sub(site))).oneMinus();
    const upstream = smoothstep(9, 59, abs(river)).oneMinus();
    const gilt = max(island(15), island(53)).mul(upstream);
    const vault = max(island(26), island(42)).mul(upstream);
    const lanterns = pow(abs(sin(reflected.mul(0.73))), 9).mul(smoothstep(0.35, 0.97, wave));
    const shade = mix(color(0x111329), color(0x48518b), glint.mul(0.73));
    this.materials.IllWater.colorNode = shade
      .add(color(0xffc667).mul(gilt).mul(glint.mul(1.92).add(0.031)))
      .add(color(0xb270ff).mul(vault).mul(glint.mul(1.62).add(0.23)))
      .add(color(0xffbb72).mul(lanterns.mul(0.65)));
    this.mist.map = mist;
    for (let i = 0; i < 12; i++) {
      const s = new Sprite(this.mist);
      this.root.add(s);
      this.steam.push(s);
    }
    const tree = course.place(7276, 10.3, this.point),
      part = new Object3D(),
      tint = new Color();
    for (let i = 0; i < this.bulbs.count; i++) {
      const h = 2.1 + Math.pow(i / this.bulbs.count, 1.16) * 23.6,
        angle = i * 2.397,
        rad = (1 - h / 27) * 7.48;
      part.position.set(tree.x + rad * Math.cos(angle), tree.y + h, tree.z + rad * Math.sin(angle));
      part.scale.setScalar(i % 5 ? 1.18 : 0.88);
      part.updateMatrix();
      this.bulbs.setMatrixAt(i, part.matrix);
      this.bulbs.setColorAt(i, tint.setHex(i % 5 === 0 ? 0xff3e23 : i % 3 ? 0xffffff : 0xffce77));
    }
    this.bulbs.computeBoundingSphere();
    this.root.add(this.bulbs);
    this.update(0, 0);
  }
  update(metres: number, t: number) {
    this.poses.steamRise = null;
    const near = Math.abs(metres - 3570) < 160;
    for (const [i, s] of this.steam.entries()) {
      s.visible = near;
      if (!near) continue;
      const part = (t * 0.41 + i * 0.27) % 1,
        offset = ((i % 3) - 1) * 0.91,
        p = this.course.place(
          3582 - 1.53 * acrossHatch + alongHatch * offset,
          -5.98 + 1.53 * alongHatch + acrossHatch * offset,
          this.point,
        );
      s.position.set(
        p.x + 0.15 * Math.sin(t + i) + part * 0.15,
        p.y + 1.58 + part * 0.92,
        p.z + 0.16 * Math.cos(t + i),
      );
      s.scale.set(0.21 + part * 0.72, 0.28 + part * 0.78, 1);
      if (i === 0) this.poses.steamRise = s.position.y;
    }
    this.bulbs.visible = Math.abs(metres - 7252) < 220;
    this.poses.treeGlow = null;
    if (this.bulbs.visible) {
      const glow = 0.89 + 0.11 * Math.sin(t * 2.1);
      this.glow.color.setRGB(1, glow, 0.8 + glow * 0.2);
      this.poses.treeGlow = glow;
    }
    this.clock.value = t * 1.38;
    this.poses.canalRipple = metres > 9500 ? Math.sin(this.clock.value) : null;
  }
  frameView(metres: number, camera: Vector3, ahead: CoursePlace) {
    for (const [at, to, lane, lift, eye] of views) {
      const gap = Math.abs(at - metres);
      if (gap > 105) continue;
      const r = this.course.place(metres, 0, this.point),
        p = this.course.place(to + metres - at, lane, this.target);
      const fade = gap / 105;
      const w = 1 - fade * fade * (3 - 2 * fade);
      aimAtLandmark(camera, ahead, r, p, w, lift, eye, 4.8, 18.8);
    }
  }
  report() {
    return this.poses;
  }
  dispose() {
    this.root.clear();
    this.bulbs.dispose();
    for (const m of [
      this.lamp,
      this.glow,
      this.mist,
      ...this.maps,
      ...Object.values(this.materials),
    ])
      m.dispose();
  }
}
