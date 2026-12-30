import { aimAtLandmark } from './road-view';
import {
  BoxGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  RepeatWrapping,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import {
  cameraPosition,
  vec2,
  color,
  mix,
  positionWorld,
  sin,
  smoothstep,
  texture,
  uniform,
  uv,
} from 'three/tsl';
import type { Course, CoursePlace } from './course';
const views = [
  [120, 164, -9, 4.4, 2.35],
  [2080, 2110, 28, -2.4, 5.2],
  [4250, 4268, 18.6, 0.12, 3.17],
  [6470, 6489, 13, 1.6, 2.35],
  [8360, 8420, 220, -7, 4.1],
  [10410, 10470, 10, 5, 3.35],
] as const;
const scratch = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
function shore(d: number) {
  return 48 + 9 * Math.sin(d / 152) + 6 * Math.cos(d / 318);
}
function sand(d: number, v: number, z: number) {
  const f = Math.max(0, Math.min(1, (v - 7) / (shore(d) - 7)));
  return z - 0.19 + (0.12 - z) * f - Math.max(0, v - shore(d)) * 0.14;
}
export class Tayelet {
  readonly root = new Group();
  readonly materials = {
    TayeletCafe: new MeshBasicNodeMaterial({ side: DoubleSide, alphaTest: 0.44 }),
    TayeletPaving: new MeshBasicNodeMaterial({ side: DoubleSide }),
    LevantSand: new MeshBasicNodeMaterial({ side: DoubleSide }),
    LevantSea: new MeshBasicNodeMaterial({ side: DoubleSide, fog: false }),
    SeaWash: new MeshBasicNodeMaterial({ side: DoubleSide, transparent: true, depthWrite: false }),
    TelAvivHotels: new MeshBasicMaterial({ side: DoubleSide }),
    DatePalms: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.43 }),
    JaffaStone: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.41 }),
    WesternSky: new MeshBasicNodeMaterial({ side: DoubleSide, fog: false }),
    GordonPool: new MeshBasicNodeMaterial({ side: DoubleSide }),
  };
  private readonly time = uniform(0);
  private readonly point = scratch();
  private readonly target = scratch();
  private readonly box = new BoxGeometry();
  private readonly sphere = new SphereGeometry(1, 12, 8);
  private readonly paints = new Map<number, MeshBasicMaterial>();
  private readonly boats: Group[] = [];
  private readonly players: Group[] = [];
  private readonly arms: Group[] = [];
  private readonly volleyball = new Group();
  private readonly matkotBall = new Group();
  private readonly poses = {
    gordonRoll: null as number | null,
    beachBall: null as number | null,
    swashTravel: null as number | null,
  };
  static async load(course: Course) {
    const loader = new TextureLoader();
    const results = await Promise.allSettled(
      [
        'telaviv-hotels',
        'telaviv-palms',
        'telaviv-jaffa',
        'telaviv-sunset',
        'telaviv-circles',
        'telaviv-sand',
        'galibier-tarmac',
        'telaviv-cafe',
      ].map((n) => loader.loadAsync('courses/' + n + '.webp')),
    );
    const maps = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : [])),
      err = results.find((r) => r.status === 'rejected');
    if (err) {
      for (const m of maps) m.dispose();
      throw err.reason;
    }
    return new Tayelet(course, maps);
  }
  private constructor(
    private readonly course: Course,
    private readonly maps: Texture[],
  ) {
    for (const m of maps) {
      m.flipY = false;
      m.colorSpace = SRGBColorSpace;
    }
    const counter = texture(maps[7]!, uv());
    // Use spare UV bands for the counter trim (2), hanging bulbs (3) and yellow court tape (4).
    const trim = uv().x.greaterThan(1.5);
    const trimOrBulb = uv()
      .x.greaterThan(2.5)
      .select(color(0xff7100).rgb.mul(5), color(0x00dcc0).rgb);
    const paint = uv().x.greaterThan(3.5).select(color(0xffad00).rgb, trimOrBulb);
    this.materials.TayeletCafe.colorNode = trim.select(paint, counter.rgb);
    this.materials.TayeletCafe.opacityNode = trim.select(1, counter.a);
    this.materials.TelAvivHotels.map = maps[0]!;
    this.materials.DatePalms.map = maps[1]!;
    this.materials.JaffaStone.map = maps[2]!;
    for (const m of maps.slice(4)) m.wrapS = m.wrapT = RepeatWrapping;
    const xy = positionWorld.xz,
      grain = texture(maps[6]!, xy.mul(0.28)).r;
    const path = texture(maps[4]!, uv().mul(0.19)).rgb,
      lane = color(0xb55f52).mul(grain.mul(0.32).add(0.86));
    const white = smoothstep(1.52, 1.54, uv().x.abs()).mul(smoothstep(1.63, 1.61, uv().x.abs()));
    const dash = smoothstep(0.02, 0.114, uv().x.abs())
      .oneMinus()
      .mul(smoothstep(0.33, 0.43, sin(uv().y.mul(2.1))));
    this.materials.TayeletPaving.colorNode = mix(
      mix(lane, path, smoothstep(1.63, 1.66, uv().x.abs())),
      color(0xe7d9bf),
      white.max(dash),
    );
    this.materials.LevantSand.colorNode = texture(maps[5]!, xy.mul(0.27)).rgb.mul(
      grain.mul(0.51).add(0.84),
    );
    const swell = sin(
      xy.y
        .mul(0.37)
        .add(sin(xy.x.mul(0.14)).mul(1.2))
        .add(this.time),
    );
    const light = 0.3;
    const ray = positionWorld.sub(cameraPosition).normalize();
    // Project the single Western sky in camera space. Avoid showing the sea
    // baked into the bottom of the plate, or duplicating the sun on the east.
    const sky = texture(
      maps[3]!,
      vec2(ray.x.sub(light).mul(-0.25).add(0.25), ray.y.mul(-1.76).add(0.788).clamp(0, 0.788)),
    ).rgb;
    const east = mix(color(0xeab9a0).rgb, color(0x8ea4bd).rgb, smoothstep(0, 0.41, ray.y));
    this.materials.WesternSky.colorNode = mix(east, sky, smoothstep(-0.72, -0.12, ray.z));
    const ripples = sin(
      xy.y
        .mul(2.7)
        .add(sin(xy.x.mul(0.64).add(xy.y.mul(0.31))).mul(1.3))
        .add(this.time.mul(2.4)),
    );
    const chop = texture(maps[6]!, xy.mul(vec2(0.15, 0.82)).add(vec2(0, this.time.mul(0.31)))).r;
    const sea = mix(color(0x36b7aa).rgb, color(0x30587a).rgb, smoothstep(0.04, 0.81, uv().x)).mul(
      chop.mul(0.61).add(ripples.mul(0.09)).add(swell.mul(0.17)).add(0.81),
    );
    const scatter = ray.x.sub(light).abs().add(chop.mul(0.067));
    const beam = smoothstep(0.027, 0.165, scatter)
      .oneMinus()
      .mul(smoothstep(0.1, 0.68, ray.z));
    const glints = smoothstep(0.56, 1.08, ripples.add(chop).add(swell.mul(0.22)));
    this.materials.LevantSea.colorNode = mix(
      sea,
      color(0xff6708).rgb.mul(4.3),
      beam.mul(glints.mul(0.91).add(0.09)),
    );
    const wash = sin(
      uv()
        .x.mul(17)
        .add(this.time.mul(1.3))
        .add(sin(uv().y.mul(4.81)).mul(1.88))
        .add(sin(uv().y.mul(12.7).add(this.time)).mul(0.9))
        .add(chop.mul(4.26)),
    );
    this.materials.SeaWash.colorNode = color(0xf6faff).rgb.mul(1.64);
    this.materials.SeaWash.opacityNode = smoothstep(0.15, 0.79, wash)
      .mul(smoothstep(0, 0.09, uv().x))
      .mul(smoothstep(0.85, 1, uv().x).oneMinus())
      .mul(chop.mul(2).add(0.45).min(0.98));
    this.materials.GordonPool.colorNode = mix(
      color(0x00b9ef),
      color(0x15fff2),
      swell.mul(0.27).add(0.46),
    );
    for (let i = 0; i < 9; i++) {
      const boat = new Group();
      this.shape(boat, 0, 0.3, 0, 1.22, 0.54, 3.95, i % 2 ? 0xeee8d8 : 0xc38a62);
      this.shape(boat, 0, 0.78, -0.23, 1.52, 0.35, 2.6, 0x2365ae, true);
      this.shape(boat, 0, 5.86, -0.36, 0.09, 10.1, 0.09, 0xe0ded3, true);
      this.shape(boat, 0, 1.56, 1.07, 0.08, 0.09, 2.65, 0x6b7676, true);
      this.boats.push(boat);
      this.root.add(boat);
    }
    for (let i = 0; i < 6; i++) {
      const g = new Group(),
        arm = new Group(),
        skin = [0xb67e59, 0xc39272, 0xad7859, 0xd6a683][i % 4]!;
      for (const side of [-1, 1]) {
        this.shape(g, 0.14 * side, 0.35, side * 0.17, 0.103, 0.295, 0.106, skin).rotation.x = -0.31;
        this.shape(g, 0.14 * side, 0.65, side * 0.11 - 0.09, 0.126, 0.254, 0.132, skin).rotation.x =
          0.41;
        this.shape(g, 0.13 * side, 0.09, side * 0.15 - 0.08, 0.115, 0.08, 0.18, 0x534335);
        this.shape(
          g,
          0.13 * side,
          0.85,
          side * 0.07,
          0.14,
          0.23,
          0.16,
          i % 2 ? 0x426d84 : 0x59565a,
        );
      }
      this.shape(g, 0, 1.2, 0, 0.32, 0.39, 0.2, [0xe64725, 0x00c4f2, 0xe64725, 0x00c4f2][i % 4]!);
      this.shape(g, 0, 1.77, 0, 0.151, 0.18, 0.15, skin);
      this.shape(g, 0, 1.88, 0.022, 0.156, 0.11, 0.16, 0x55423b);
      arm.position.set(0.26, 1.48, -0.05);
      this.shape(arm, 0.17, 0, -0.14, 0.23, 0.077, 0.095, skin);
      this.shape(arm, 0.35, 0.095, -0.25, 0.085, 0.18, 0.091, skin);
      if (i >= 4) {
        this.shape(arm, 0.37, 0.32, -0.23, 0.041, 0.18, 0.052, 0x90674e);
        this.shape(arm, 0.37, 0.52, -0.23, 0.18, 0.23, 0.044, 0xc56a31).rotation.y = 0.31;
      }
      this.shape(g, -0.31, 1.29, -0.06, 0.103, 0.26, 0.1, skin);
      g.add(arm);
      this.players.push(g);
      this.arms.push(arm);
      this.root.add(g);
    }
    this.shape(this.volleyball, 0, 0, 0, 0.17, 0.17, 0.17, 0xf3cd65);
    this.shape(this.volleyball, 0, 0.03, 0.02, 0.177, 0.075, 0.167, 0x4a80a1);
    this.shape(this.matkotBall, 0, 0, 0, 0.065, 0.065, 0.065, 0x413a39);
    this.root.add(this.volleyball, this.matkotBall);
    this.update(0, 0);
  }
  private shape(
    parent: Group,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    box = false,
  ) {
    let m = this.paints.get(c);
    if (!m) {
      m = new MeshBasicMaterial({ color: c });
      this.paints.set(c, m);
    }
    const part = new Mesh(box ? this.box : this.sphere, m);
    part.position.set(x, y, z);
    part.scale.set(w, h, d);
    parent.add(part);
    return part;
  }
  update(metres: number, t: number) {
    this.time.value = t;
    this.poses.swashTravel = Math.abs(metres - 8360) < 450 ? t * 1.3 : null;
    this.poses.beachBall = this.poses.gordonRoll = null;
    for (const [i, b] of this.boats.entries()) {
      b.visible = Math.abs(metres - 2080) < 460;
      if (!b.visible) continue;
      const d = 2106 + 7.7 * i,
        p = this.course.place(d, shore(d) + 7 + (i % 3) * 3.9, this.point);
      b.position.set(p.x, 0.13 + 0.085 * Math.sin(t * 1.4 + i), p.z);
      b.rotation.set(0.03 * Math.sin(t + i), p.heading + 0.45, 0.059 * Math.sin(t * 1.5 + i));
      if (i === 0) this.poses.gordonRoll = b.rotation.z;
    }
    const play = Math.abs(metres - 4250) < 340;
    this.volleyball.visible = this.matkotBall.visible = play;
    if (!play) {
      for (const player of this.players) player.visible = false;
      return;
    }
    // Reflect a linear flight at each player, with the jump peaking on contact.
    const volley = Math.abs(((t * 0.64) % 2) - 1);
    const rally = Math.abs(((t * 1.48) % 2) - 1);
    for (const [i, g] of this.players.entries()) {
      g.visible = true;
      const side = i % 2 ? 1 : -1;
      const paddle = i >= 4;
      const active = i < 2 || paddle;
      const f = paddle ? rally : volley;
      const hit = active ? Math.max(0, 1 - Math.abs(f - (side + 1) / 2) * 5) : 0;
      const d = paddle ? 4256 + side * 2.8 : 4268 + side * (active ? 4 : 6.2);
      const lane = (paddle ? 11 : active ? 17 : 19.8) + side * 0.6;
      const p = this.course.place(d, lane, this.point);
      const jump = paddle ? 0 : 0.34 * hit * hit;
      g.position.set(p.x, sand(d, lane, p.y) + jump, p.z);
      g.rotation.y = p.heading + (side > 0 ? Math.PI : 0);
      this.arms[i]!.rotation.x = paddle ? -0.9 * hit : -0.65 * (1 - hit);
      this.arms[i]!.rotation.z = active ? -0.71 * (1 - hit) : -0.64 + 0.21 * Math.sin(t * 2 + i);
    }
    const d = 4264.27 + 7.46 * volley;
    const p = this.course.place(d, 17, this.point);
    this.volleyball.position.set(p.x, sand(d, 17, p.y) + 2.28 + 9.6 * volley * (1 - volley), p.z);
    this.volleyball.rotation.z = t * 5;
    this.poses.beachBall = this.volleyball.position.y;
    const n = 4253.76 + 4.48 * rally;
    const q = this.course.place(n, 11, this.point);
    this.matkotBall.position.set(q.x, sand(n, 11, q.y) + 1.61 + 1.18 * rally * (1 - rally), q.z);
  }
  frameView(metres: number, camera: Vector3, ahead: CoursePlace) {
    for (const [at, to, lane, lift, eye] of views) {
      const gap = Math.abs(at - metres);
      if (gap > 65) continue;
      const r = this.course.place(metres, 0, this.point);
      // Move the aim point with the rider to avoid swinging round as a
      // nearby court or counter passes the camera.
      const p = this.course.place(to + (metres - at), lane, this.target);
      const t = 1 - gap / 65;
      const w = t * t * (3 - 2 * t);
      aimAtLandmark(camera, ahead, r, p, w, lift, eye, 4.8, 18.8);
    }
  }
  report() {
    return this.poses;
  }
  dispose() {
    this.root.clear();
    for (const item of [
      this.box,
      this.sphere,
      ...this.paints.values(),
      ...Object.values(this.materials),
      ...this.maps,
    ])
      item.dispose();
  }
}
