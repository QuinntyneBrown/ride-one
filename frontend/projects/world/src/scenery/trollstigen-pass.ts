import { aimAtLandmark } from './road-view';
import type { BufferGeometry, Vector3, Texture } from 'three/webgpu';
import {
  BoxGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
} from 'three/webgpu';
import {
  cameraPosition,
  color,
  mix,
  normalWorld,
  positionWorld,
  sin,
  smoothstep,
  texture,
  uniform,
  uv,
} from 'three/tsl';
import type { Course, CoursePlace } from './course';

const views = [
  // Distance, target distance, lane, target height and eye height.
  [140, 155, -4.8, 2.52, 2.38],
  [2450, 2490, -4, 3.2, 2.33],
  [4980, 5048, 6, 9, 4.48],
  [7280, 7306, -1.2, 1.37, 2.47],
  [9450, 9535, -15, 15, 2.52],
  [11780, 11801, -25, -3.6, 7.83],
] as const;

export class TrollstigenPass {
  readonly root = new Group();
  readonly materials: Record<
    string,
    MeshBasicMaterial | MeshBasicNodeMaterial | MeshLambertMaterial
  >;
  private readonly time = uniform(0);
  private readonly geometries: BufferGeometry[] = [];
  private readonly paints: MeshBasicMaterial[] = [];
  private readonly vehicles: Group[] = [];
  private readonly point: CoursePlace = { x: 0, y: 0, z: 0, heading: 0, pitch: 0 };
  private readonly target = { ...this.point };
  private readonly poses = {
    camperTravel: null as number | null,
    waterPhase: null as number | null,
    cloudTravel: null as number | null,
  };

  static async load(course: Course, low: boolean) {
    const loader = new TextureLoader();
    const loaded = await Promise.allSettled(
      [
        'heath',
        'granite',
        'peaks',
        'cascade',
        'visitors',
        'camper',
        'wagon',
        'motorbike',
        'camper-front',
        'wagon-front',
        'motorbike-front',
      ].map((name) => loader.loadAsync('courses/trollstigen-' + name + '.webp')),
    );
    const maps = loaded.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    try {
      const error = loaded.find((r) => r.status === 'rejected');
      if (error) throw error.reason;
      return new TrollstigenPass(course, maps, low);
    } catch (error) {
      for (const map of maps) map.dispose();
      throw error;
    }
  }

  private constructor(
    private readonly course: Course,
    private readonly maps: Texture[],
    low: boolean,
  ) {
    for (const map of maps) {
      map.flipY = false;
      map.colorSpace = SRGBColorSpace;
      map.anisotropy = low ? 2 : 4;
    }
    const [heath, granite, peaks, fall, visitors, ...traffic] = maps;
    for (const map of [heath!, granite!]) map.wrapS = map.wrapT = RepeatWrapping;
    const xz = positionWorld.xz;
    // Project steep faces from the side to keep the granite grain readable.
    const normal = normalWorld.abs();
    const mist = smoothstep(78, 810, positionWorld.sub(cameraPosition).length()).mul(0.19);
    const haze = color(0x687f98);
    const grain = positionWorld.mul(0.022).add(sin(positionWorld.mul(0.061)).mul(0.093));
    const vertical = mix(
      texture(granite!, grain.zy).rgb,
      texture(granite!, grain.xy).rgb,
      smoothstep(-0.35, 0.35, normal.z.sub(normal.x)),
    );
    const cracks = texture(granite!, grain.xz.mul(1.89)).rgb;
    const detail = texture(heath!, xz.mul(0.087)).rgb;
    const ledge = sin(xz.x.mul(0.061).add(xz.y.mul(0.128)))
      .mul(0.14)
      .add(sin(xz.x.mul(0.19).sub(xz.y.mul(0.121))).mul(0.095));
    const moss = mix(color(0x364426), color(0x899345), detail.g.mul(1.85).add(ledge));
    const graniteNode = new MeshBasicNodeMaterial({ side: DoubleSide });
    const stone = mix(vertical, cracks, smoothstep(0.23, 0.79, normal.y)).mul(
      ledge.mul(1.52).add(0.79),
    );
    const frost = smoothstep(763, 1020, positionWorld.y).mul(
      smoothstep(0.94, 1.13, normal.y.add(ledge).sub(cracks.r.mul(0.8))),
    );
    const windward = smoothstep(672, 848, positionWorld.y)
      .mul(smoothstep(0.36, 0.62, normal.y.add(ledge.mul(1.5))))
      .mul(smoothstep(0.09, 0.18, cracks.g));
    graniteNode.colorNode = mix(mix(stone, color(0xdde6ec), windward), haze, mist);
    const slope = new MeshBasicNodeMaterial({ side: DoubleSide });
    const turf = mix(moss, stone, smoothstep(0.13, 0.75, normal.y.oneMinus().add(ledge)));
    slope.colorNode = mix(mix(turf, color(0xe6ebef), frost), haze, mist);
    const floor = new MeshBasicNodeMaterial({ side: DoubleSide });
    const across = uv().x.abs();
    const tyres = smoothstep(0.17, 0.32, across.sub(1.41).abs().sub(0.79).abs());
    const wet = texture(granite!, xz.mul(0.47))
      .r.mul(0.72)
      .add(tyres.mul(0.14))
      .add(sin(uv().y.mul(0.29)).mul(0.085).add(0.12));
    const edge = smoothstep(0.057, 0.092, across.sub(2.58).abs()).oneMinus();
    const stripe = smoothstep(-0.33, -0.24, sin(uv().y.mul(5.81))).mul(edge);
    floor.colorNode = mix(mix(color(0x282e36), color(0x585f69), wet), color(0xf1ece2), stripe);
    const cascade = new MeshBasicNodeMaterial({
      side: DoubleSide,
      transparent: true,
      depthWrite: false,
    });
    // Slip a second set of highlights down the rock while keeping the
    // shoreline and the extremities locked to the authored channel.
    const sample = texture(fall!, uv());
    const pulse = sin(uv().y.mul(53).sub(this.time.mul(4.3)).add(uv().x.mul(13)));
    const spray = texture(fall!, uv().add(pulse.mul(0.019)));
    const flow = sin(
      uv()
        .y.mul(141)
        .sub(this.time.mul(5.7))
        .add(sin(uv().x.mul(15))),
    );
    cascade.colorNode = mix(sample.rgb, spray.rgb, 0.27).mul(flow.mul(0.16).add(1.45));
    cascade.opacityNode = mix(sample.a, spray.a, 0.34);
    const sky = new MeshBasicNodeMaterial({ side: DoubleSide, fog: false });
    const cloud = sin(uv().x.mul(18).add(this.time.mul(0.037))).add(
      sin(uv().x.mul(44).sub(this.time.mul(0.021)).add(uv().y.mul(5))),
    );
    // Blend into low cloud across the far ends of the photograph.
    const veil = smoothstep(0.26, 0.51, uv().x.sub(0.5).abs()).mul(0.87);
    const distant = mix(texture(peaks!, uv()).rgb, color(0xa6b5c2), veil);
    const clouds = mix(
      distant,
      color(0xbac4c7),
      smoothstep(-0.96, 1.38, cloud)
        .mul(smoothstep(0.42, 0.77, uv().y.oneMinus()))
        .mul(0.35),
    );
    sky.colorNode = mix(clouds, color(0x889da9), smoothstep(0.87, 1.33, uv().y.oneMinus()));
    const hikers = new MeshBasicNodeMaterial({ side: DoubleSide, alphaTest: 0.5 });
    const coats = texture(visitors!, uv());
    hikers.colorNode = coats.rgb;
    hikers.opacityNode = coats.a.mul(
      smoothstep(0.45, 0.68, coats.r.min(coats.g).min(coats.b)).oneMinus(),
    );
    this.materials = {
      Land: new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }),
      RaumaAsphalt: floor,
      RaumaSlope: slope,
      RaumaPeaks: sky,
      Stigfossen: cascade,
      RaumaGranite: graniteNode,
      RaumaVisitors: hikers,
    };
    const block = new BoxGeometry();
    this.geometries.push(block);
    const dimensions = [
      [5.9, 2.68, 2.18],
      [4.55, 1.52, 1.74],
      [2.09, 1.43, 0.63],
    ];
    for (const [i, map] of traffic.slice(0, 3).entries()) {
      const group = new Group(),
        [length, height, width] = dimensions[i]!;
      const body = new MeshBasicMaterial({ color: [0xcacac4, 0x39576a, 0x353838][i] });
      const image = new MeshBasicMaterial({ map, alphaTest: 0.44, side: DoubleSide });
      const glass = new MeshBasicMaterial({ color: 0x63757d });
      this.paints.push(body, image, glass);
      const core = new Mesh(block, body);
      core.scale.set(width! * 0.91, height! * 0.5, length! * 0.89);
      core.position.y = height! * 0.51;
      group.add(core);
      const cab = new Mesh(block, glass);
      cab.scale.set(width! * 0.87, height! * 0.28, length! * (i === 0 ? 0.87 : 0.5));
      cab.position.y = height! * 0.77;
      group.add(cab);
      const side = new PlaneGeometry(length!, height!);
      this.geometries.push(side);
      const front = new PlaneGeometry(width!, height!);
      this.geometries.push(front);
      const frontUv = front.getAttribute('uv');
      for (let n = 0; n < frontUv.count; n++) {
        frontUv.setX(n, 1 - frontUv.getX(n));
        frontUv.setY(n, 1 - frontUv.getY(n));
      }
      const trim = new MeshBasicMaterial({
        map: this.maps[8 + i],
        side: DoubleSide,
        alphaTest: 0.43,
      });
      this.paints.push(trim);
      const nose = new Mesh(front, trim);
      nose.position.set(0, height! * 0.5, -length! * 0.5);
      group.add(nose);
      const coords = side.getAttribute('uv');
      for (let v = 0; v < coords.count; v++) coords.setY(v, 1 - coords.getY(v));
      for (const dir of [-1, 1]) {
        const mesh = new Mesh(side, image);
        mesh.position.set(dir * width! * 0.5, height! * 0.5, 0);
        mesh.rotation.y = (dir * Math.PI) / 2;
        group.add(mesh);
      }
      this.vehicles.push(group);
      this.root.add(group);
    }
    this.update(0, 0);
  }

  update(metres: number, t: number) {
    this.time.value = t;
    this.poses.waterPhase = Math.abs(metres - 4980) < 480 ? t : null;
    this.poses.cloudTravel = t;
    for (const [i, g] of this.vehicles.entries()) {
      g.visible = Math.abs(metres - 7280) < 420;
      if (!g.visible) continue;
      const p = this.course.place(
        7306 + i * 10 + 12 * Math.sin(t * 0.1 + i * 0.05),
        1.2,
        this.point,
      );
      g.position.set(p.x, p.y + 0.1, p.z);
      g.rotation.set(-p.pitch, p.heading + Math.PI, 0, 'YXZ');
      if (i === 0) this.poses.camperTravel = g.position.x;
    }
  }
  frameView(metres: number, camera: Vector3, ahead: CoursePlace) {
    for (const [at, to, lane, lift, eye] of views) {
      const gap = Math.abs(metres - at);
      if (gap > 50) continue;
      const r = this.course.place(metres, 0, this.point),
        p = this.course.place(to, lane, this.target);
      const w = Math.min(1, (50 - gap) / 32, (to - metres) / 17);
      if (w <= 0) continue;
      aimAtLandmark(
        camera,
        ahead,
        r,
        p,
        w * w * (3 - 2 * w),
        lift,
        eye,
        4.8,
        18.8,
        at === 4980 ? 'alongside' : 'forward',
      );
    }
  }
  report() {
    return this.poses;
  }
  dispose() {
    this.root.clear();
    for (const item of [
      ...this.geometries,
      ...this.paints,
      ...this.maps,
      ...Object.values(this.materials),
    ])
      item.dispose();
  }
}
