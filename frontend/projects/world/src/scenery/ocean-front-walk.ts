import { aimAtLandmark } from './road-view';
import {
  BoxGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  TorusGeometry,
} from 'three/webgpu';
import type { BufferGeometry, Texture, Vector3 } from 'three/webgpu';
import { color, mix, positionWorld, sin, smoothstep, texture, uniform, uv } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Course, CoursePlace } from './course';
const place = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
const HUB = 21.8;
const RADIUS = 12.95;
const BOWL = [
  [0.34, -1.52],
  [0.56, -1.3],
  [0.72, -0.93],
  [0.83, -0.5],
  [0.92, 0.01],
  [0.97, 0.33],
] as const;
const views = [
  [140, 161, -16, 3.35],
  [1320, 1337, 22, 5.2],
  [2640, 2662, -15, 0],
  [3810, 3830, -12, 2.4],
  [4680, 4702, -17, 3.35],
  [5110, 5134, -21, 3.4],
  [6770, 6850, -79, 12],
] as const;
export class OceanFrontWalk {
  readonly root = new Group();
  readonly materials: Record<string, MeshBasicMaterial | MeshBasicNodeMaterial>;
  private readonly geometries: BufferGeometry[] = [];
  private readonly paint: (MeshBasicMaterial | MeshBasicNodeMaterial)[] = [];
  private readonly time = uniform(0);
  private readonly wheel = new Group();
  private readonly rotor = new Group();
  private readonly cabins: Mesh[] = [];
  private readonly skaters: Mesh[] = [];
  private readonly busker = new Group();
  private readonly arm = new Group();
  private readonly point = place();
  private readonly target = place();
  private readonly poses = {
    skaterTravel: null as number | null,
    strumAngle: null as number | null,
    gondolaHeight: null as number | null,
  };
  static async load(course: Course, low: boolean) {
    const loader = new TextureLoader();
    const result = await Promise.allSettled(
      [
        'shops',
        'palms',
        'performers',
        'sand',
        'coast',
        'walls',
        'skaters',
        'busker',
        'forearm',
        'signs',
      ].map((k) => loader.loadAsync('courses/venice-' + k + '.webp')),
    );
    const maps = result.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    try {
      const e = result.find((r) => r.status === 'rejected');
      if (e) throw e.reason;
      return new OceanFrontWalk(course, maps, low);
    } catch (e) {
      for (const m of maps) m.dispose();
      throw e;
    }
  }
  private constructor(
    private readonly course: Course,
    private readonly maps: Texture[],
    low: boolean,
  ) {
    const [shops, palms, people, sand, sky, walls, skaters, busker, forearm, signs] = maps;
    for (const m of maps) {
      m.flipY = false;
      m.colorSpace = SRGBColorSpace;
      m.anisotropy = low ? 2 : 4;
    }
    sand!.wrapS = sand!.wrapT = RepeatWrapping;
    const xz = positionWorld.xz;
    const paving = new MeshBasicNodeMaterial({ side: DoubleSide });
    const grit = texture(sand!, xz.mul(0.58)).r;
    const wear = texture(sand!, xz.mul(0.049)).g;
    // Project the deck's 29 m width across both paths, with soft edges where the rider enters and leaves.
    const pier = course.place(6850);
    const along = positionWorld.x
      .sub(pier.x)
      .mul(Math.sin(pier.heading))
      .add(positionWorld.z.sub(pier.z).mul(Math.cos(pier.heading)));
    const daylight = mix(color(0x313c51), color(0xffffff), smoothstep(13.2, 15.8, along.abs()));
    paving.colorNode = mix(
      color(0x646a74),
      color(0xbab6ab),
      grit.mul(0.78).add(wear.mul(0.35)),
    ).mul(daylight);
    const shore = new MeshBasicNodeMaterial({ side: DoubleSide });
    shore.colorNode = texture(sand!)
      .rgb.mul(mix(color(0xf0c897), color(0xfff8ed), wear))
      .mul(daylight);
    const skyBand = new MeshBasicNodeMaterial({
      side: DoubleSide,
      transparent: true,
      depthWrite: false,
      fog: false,
    });
    skyBand.colorNode = texture(sky!).rgb;
    skyBand.opacityNode = smoothstep(0, 0.29, uv().y);
    // The across-shore UV is continuous through turns. Break up the crests
    // with two drifting ripples from the already resident sand map.
    const water = new MeshBasicNodeMaterial({ side: DoubleSide });
    const phase = this.time.mul(0.85);
    const noise = texture(sand!, xz.mul(0.09).add(phase.mul(0.028))).g;
    const surf = sin(
      uv()
        .x.mul(62)
        .add(phase)
        .add(sin(uv().y.mul(1.08)))
        .add(noise.mul(2.6)),
    );
    const coast = mix(color(0x359ba1), color(0x226491), smoothstep(0, 0.47, uv().x));
    const foam = smoothstep(0.54, 0.99, surf).mul(smoothstep(0.06, 0.34, uv().x).oneMinus());
    water.colorNode = mix(coast.mul(noise.mul(0.38).add(0.76)), color(0xe0faf9), foam);
    const cut = (m: Texture) =>
      new MeshBasicMaterial({ map: m, side: DoubleSide, alphaTest: 0.59 });
    this.materials = {
      BraudeConcrete: paving,
      VeniceSand: shore,
      VeniceShade: new MeshBasicMaterial({
        side: DoubleSide,
        transparent: true,
        depthWrite: false,
        opacity: 0.4,
        color: 0x17243c,
      }),
      WalkShops: cut(shops!),
      BeachSigns: new MeshBasicMaterial({ map: signs, side: DoubleSide }),
      FanPalms: cut(palms!),
      VeniceMurals: new MeshBasicMaterial({ map: walls, side: DoubleSide }),
      BeachPerformers: cut(people!),
      SantaMonicaBay: skyBand,
      BeachSurf: water,
    };
    const block = new BoxGeometry();
    this.geometries.push(block);
    const mat = (c: number) => {
      const m = new MeshBasicMaterial({ color: c });
      this.paint.push(m);
      return m;
    };
    const steel = mat(0xfffef4);
    const bar = (
      g: Group,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      l: number,
      m: MeshBasicMaterial,
    ) => {
      const mesh = new Mesh(block, m);
      mesh.position.set(x, y, z);
      mesh.scale.set(w, h, l);
      g.add(mesh);
      return mesh;
    };
    const anchor = (d: number, lane: number, g: Group) => {
      const p = course.place(d, lane, this.point);
      g.position.set(p.x, p.y, p.z);
      g.rotation.y = p.heading;
      this.root.add(g);
    };
    const wheel = this.wheel;
    anchor(6850, -82, wheel);
    wheel.rotation.y += 0.68;
    wheel.add(this.rotor);
    this.rotor.position.y = HUB;
    const hoop = new TorusGeometry(RADIUS, 0.27, 6, 80);
    this.geometries.push(hoop);
    const spokes: BoxGeometry[] = [];
    const parts = [
      new CylinderGeometry(1.23, 0.89, 1.12, 10).translate(0, -0.64, 0),
      new CylinderGeometry(1.05, 1.26, 0.28, 10).translate(0, 0.78, 0),
    ];
    for (const s of [-1, 1])
      parts.push(new CylinderGeometry(0.056, 0.056, 1.38, 4).translate(s, 0.2, 0));
    const cabin = mergeGeometries(parts);
    this.geometries.push(cabin);
    for (const p of parts) p.dispose();
    const cabinPaint = [mat(0xeb3023), mat(0xffcb08)];
    for (let i = 0; i < 20; i++) {
      const a = (i * Math.PI) / 10;
      for (const side of [-1, 1]) {
        const spoke = new BoxGeometry(0.118, RADIUS, 0.12);
        spoke.rotateZ(side * 0.082);
        spoke.translate(0, RADIUS / 2, side * 0.68);
        spoke.rotateZ(a);
        spokes.push(spoke);
      }
      const g = new Mesh(cabin, cabinPaint[i % 2]);
      this.rotor.add(g);
      this.cabins.push(g);
      g.position.set(-RADIUS * Math.sin(a), RADIUS * Math.cos(a), 0);
    }
    for (const side of [-1, 1]) {
      const rim = new Mesh(hoop, steel);
      rim.position.z = side * 1.34;
      this.rotor.add(rim);
      bar(wheel, side * 3.3, 14.12, -1.89, 0.77, 16.72, 0.78, steel).rotation.z = side * 0.411;
    }
    const merged = mergeGeometries(spokes);
    const hub = new CylinderGeometry(1.97, 1.97, 4.02, 20).rotateX(Math.PI / 2);
    this.geometries.push(merged, hub);
    this.rotor.add(new Mesh(merged, steel), new Mesh(hub, mat(0x067b9b)));
    for (const s of spokes) s.dispose();
    const sprite = (w: number, h: number, map: Texture, lo = 0, hi = 1) => {
      const geometry = new PlaneGeometry(w, h);
      const uv = geometry.getAttribute('uv');
      for (let i = 0; i < uv.count; i++) uv.setXY(i, lo + uv.getX(i) * (hi - lo), 1 - uv.getY(i));
      geometry.translate(0, h / 2, 0);
      this.geometries.push(geometry);
      const m = cut(map);
      this.paint.push(m);
      return new Mesh(geometry, m);
    };
    for (let i = 0; i < 3; i++) {
      const sk = sprite(2.08, 1.84, skaters!, i * 0.25, (i + 1) * 0.25);
      this.root.add(sk);
      this.skaters.push(sk);
    }
    anchor(3841, -5.6, this.busker);
    this.busker.rotation.y += 0.23;
    this.busker.add(sprite(1.18, 1.91, busker!));
    const hand = sprite(1.18, 1.91, forearm!);
    this.arm.position.set(-0.32, 1.35, 0.012);
    hand.position.set(0.32, -1.35, 0);
    this.arm.add(hand);
    this.busker.add(this.arm);
    this.update(0, 0);
  }
  update(metres: number, t: number) {
    this.time.value = t;
    this.wheel.visible = metres > 5650;
    this.busker.visible = Math.abs(metres - 3841) < 320;
    this.rotor.rotation.z = (t * Math.PI) / 12;
    for (const c of this.cabins) c.rotation.z = -this.rotor.rotation.z;
    this.poses.gondolaHeight = HUB + RADIUS * Math.cos(this.rotor.rotation.z);
    this.arm.rotation.z = 0.15 * Math.sin(t * 8.7);
    this.poses.strumAngle = this.arm.rotation.z;
    for (const [i, s] of this.skaters.entries()) {
      const a = t * (0.66 - i * 0.045) + i * 2.36;
      const roller = i === 2;
      const radius = 0.7 + 0.26 * Math.cos(2 * a);
      const d = roller
        ? 2657 + 10 * Math.sin(a)
        : 2665 + i * 27 + (i ? 11.1 : 11.5) * radius * Math.cos(a);
      const lane = roller
        ? 6.8
        : -(
            (i ? 22 : 15) +
            (i ? 8.1 : 7.3) * radius * Math.sin(a) * (1 + (i ? -0.13 : 0.14) * Math.sin(3 * a))
          );
      const p = this.course.place(d, lane, this.point);
      s.visible = Math.abs(metres - 2665) < 310;
      // Sample the same radial profile as the deck in tools/blender/venice.py.
      let y = 0.1;
      if (!roller) {
        for (let k = 1; k < BOWL.length; k++) {
          const [r1, z1] = BOWL[k]!;
          if (radius > r1) continue;
          const [r0, z0] = BOWL[k - 1]!;
          y = z0 + ((radius - r0) * (z1 - z0)) / (r1 - r0);
          break;
        }
      }
      s.position.set(p.x, p.y + y, p.z);
      s.rotation.set(
        0,
        p.heading + (i === 2 ? 0.2 : 0.62) * Math.sin(a),
        0.08 * Math.cos(a),
        'YXZ',
      );
      if (i === 0) this.poses.skaterTravel = s.position.x;
    }
  }
  frameView(metres: number, camera: Vector3, ahead: CoursePlace) {
    for (const [at, to, lane, lift] of views) {
      const gap = Math.abs(at - metres);
      if (gap > 48) continue;
      const r = this.course.place(metres, 0, this.point),
        p = this.course.place(to, lane, this.target);
      const w = Math.min(1, (48 - gap) / 24);
      const height = at === 2640 ? 6.05 : 2.74;
      aimAtLandmark(camera, ahead, r, p, w, lift, height, 4.9, 18.9);
    }
  }
  report() {
    return this.poses;
  }
  dispose() {
    this.root.clear();
    for (const m of [
      ...this.maps,
      ...this.geometries,
      ...this.paint,
      ...Object.values(this.materials),
    ])
      m.dispose();
  }
}
