import { roadView } from './road-view';
import type { BufferGeometry, Texture, Vector3 } from 'three/webgpu';
import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  MeshStandardMaterial,
  MeshStandardNodeMaterial,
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
  vertexColor,
  vec2,
} from 'three/tsl';
import { caribanaCyclists, type SceneRider } from './caribana-cyclists';
import type { Course, CoursePlace } from './course';
type Riders = Awaited<ReturnType<typeof caribanaCyclists>>;
const place = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
// Station, yaw from the road, lift, sightline pitch and trailing distance.
// Pan on the local tangent as the rider moves. A fixed point on a
// hairpin can swing behind the camera before the framing fades away.
const views = [
  [140, 0.022, 0.54, 1.86, 6.48],
  [2340, 0.056, 7.26, 1.44, 14.51],
  [4610, 0.38, 2.22, 0.12, 8.7],
  [6550, -0.62, 10.01, -1.87, 15.38],
  [8460, -0.045, 0.47, 1.66, 6.49],
  [10690, -0.16, 1.57, 2.66, 8.64],
] as const;
export class ValTremola {
  readonly root = new Group();
  readonly materials: Record<
    string,
    MeshBasicMaterial | MeshBasicNodeMaterial | MeshStandardNodeMaterial
  >;
  private readonly geo = new Set<BufferGeometry>();
  private readonly local: MeshBasicMaterial[] = [];
  private readonly time = uniform(0);
  private readonly bus = new Group();
  private readonly tourer = new Group();
  private readonly cyclists: SceneRider[] = [];
  private readonly point = place();
  private readonly poses = {
    busTravel: null as number | null,
    tourerTravel: null as number | null,
    pedalAngle: null as number | null,
  };
  static async load(course: Course, low: boolean) {
    const loader = new TextureLoader();
    const plain = new MeshStandardMaterial({ color: 0xffffff });
    const res = await Promise.allSettled(
      [
        'setts',
        'granite',
        'valley',
        'hospice',
        'riders',
        'postauto',
        'tourer',
        'alpine-turf',
        'sign',
        'bus-front',
        'car-front',
      ].map((n) => loader.loadAsync('courses/tremola-' + n + '.webp')),
    );
    const maps = res.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const err = res.find((r) => r.status === 'rejected');
    try {
      if (err) throw err.reason;
      const kit = await caribanaCyclists(plain, low);
      try {
        return new ValTremola(course, maps, kit, plain);
      } catch (error) {
        kit.dispose();
        throw error;
      }
    } catch (error) {
      for (const m of maps) m.dispose();
      plain.dispose();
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
      m.anisotropy = 4;
    }
    const [setts, granite, sky, homes, riders, bus, car, grass, sign, busFront, carFront] = maps;
    for (const map of [setts!, granite!, grass!]) map.wrapS = map.wrapT = RepeatWrapping;
    const xz = positionWorld.xz;
    const turf = new MeshBasicNodeMaterial({ side: DoubleSide });
    const grain = texture(grass!, xz.mul(0.123)).rgb;
    const distance = cameraPosition.sub(positionWorld).length();
    const wallUV = positionWorld.xy.add(positionWorld.z.mul(0.31));
    const grainUV = positionWorld.zy.add(positionWorld.x.mul(0.43));
    const crags = mix(
      texture(granite!, wallUV.mul(0.069)).rgb,
      texture(granite!, grainUV.mul(0.091)).rgb,
      normalWorld.x.abs(),
    );
    const slope = normalWorld.y.abs().oneMinus();
    const patch = sin(xz.x.mul(0.07).add(xz.y.mul(0.034)))
      .add(sin(xz.y.mul(0.19)))
      .mul(0.087);
    const exposure = smoothstep(0.025, 0.33, slope.add(patch));
    const moss = mix(color(0x41673c), color(0x98b654), patch.mul(2.3).add(0.5));
    const pasture = grain.mul(moss).mul(2.25);
    const weathered = crags.mul(color(0x9daeb9)).mul(1.19);
    const sunlight = normalWorld.x.mul(0.31).add(normalWorld.z.mul(0.19)).add(0.86);
    const near = mix(pasture, weathered, exposure).mul(sunlight);
    const haze = smoothstep(70, 450, distance);
    turf.colorNode = mix(near, color(0x6f8ca4), haze.mul(0.72));

    // The same mottled surface ties the split blocks to the escarpment.
    // Leave saturated wayfinding colours and glazing clear of it.
    // The distant post rows used to float after their pavement chunks
    // disappeared. Keep the little details inside the terrain radius.
    const masonry = new MeshBasicNodeMaterial({ side: DoubleSide, alphaTest: 0.53 });
    const detail = smoothstep(300, 365, distance).oneMinus();
    masonry.opacityNode = detail;
    const base = vertexColor().rgb;
    const unpainted = smoothstep(0.1, 0.27, base.r.sub(base.b).abs()).oneMinus();
    const flecks = texture(granite!, grainUV.mul(0.34).add(wallUV.mul(0.22))).rgb;
    const rocks = mix(base, base.mul(flecks.mul(1.61).add(0.48)), unpainted);
    const scrub = smoothstep(0.035, 0.061, base.g.sub(base.r)).mul(
      smoothstep(0.036, 0.085, base.g.sub(base.b)),
    );
    masonry.colorNode = mix(rocks, pasture.mul(0.89), scrub).mul(sunlight.add(0.13));

    const peaks = new MeshBasicNodeMaterial({ side: DoubleSide, fog: false });
    const veins = texture(granite!, grainUV.mul(0.0067).add(wallUV.mul(0.0022))).rgb;
    peaks.colorNode = mix(
      base.mul(veins.mul(1.14).add(0.72)),
      color(0x98b6cb),
      smoothstep(840, 5100, distance).mul(0.42),
    );

    // One row of rose porphyry. Use the local road UV so joints follow
    // the fan courses even around the tightest curve.
    const cobbles = new MeshBasicNodeMaterial({ side: DoubleSide, alphaTest: 0.53 });
    cobbles.opacityNode = detail;
    const laid = texture(setts!).rgb;
    const centre = smoothstep(0.018, 0.022, uv().x.abs()).oneMinus();
    const seam = smoothstep(0.42, 0.495, uv().y.mul(19).fract().sub(0.5).abs());
    const paving = laid.mul(color(0xd1cec9)).mul(1.16);
    const porphyry = laid.mul(color(0xf27e62)).mul(seam.mul(-0.51).add(1.14));
    const edge = smoothstep(0.63, 0.905, uv().x.abs());
    cobbles.colorNode = mix(paving, porphyry, centre).mul(edge.mul(-0.31).add(1));

    const water = new MeshBasicNodeMaterial({ side: DoubleSide });
    const ripple = sin(xz.x.mul(0.57).add(xz.y.mul(0.83)).add(this.time.mul(1.9)))
      .add(sin(xz.y.mul(1.79).sub(this.time.mul(1.51))))
      .add(sin(xz.x.mul(3.83).add(xz.y.mul(1.77)).add(this.time.mul(2.51))).mul(0.57));
    const shine = smoothstep(1.86, 2.48, ripple);
    const summit = smoothstep(1900, 2030, positionWorld.y);
    const torrent = mix(color(0x126574), color(0x64d8ca), ripple.mul(0.19).add(0.47));
    const lake = mix(color(0x0b578b), color(0x408ebb), ripple.mul(0.17).add(0.56));
    water.colorNode = mix(torrent, lake, summit).add(color(0xc2e7ef).mul(shine).mul(0.26));

    const horizon = new MeshBasicNodeMaterial({
      side: DoubleSide,
      fog: false,
      transparent: true,
      depthWrite: false,
    });
    horizon.colorNode = texture(sky!, uv().mul(vec2(0.56, 0.48)).add(vec2(0.22, 0.05))).rgb;
    horizon.opacityNode = smoothstep(0, 0.195, uv().x)
      .mul(smoothstep(0.805, 1, uv().x).oneMinus())
      .mul(smoothstep(0, 0.19, uv().y))
      .mul(smoothstep(0.25, 0.56, uv().y).oneMinus());
    const terrace = new MeshStandardNodeMaterial({
      map: granite,
      bumpMap: granite,
      bumpScale: 0.058,
      roughness: 1,
      emissiveMap: granite,
      emissive: 0xada999,
      emissiveIntensity: 0.42,
      side: DoubleSide,
      alphaTest: 0.53,
    });
    terrace.opacityNode = detail;
    this.materials = {
      FanSetts: cobbles,
      Peaks: peaks,
      Land: masonry,
      TerraceStone: terrace,
      AlpineGraniteTurf: turf,
      TicinoWater: water,
      GotthardHospice: new MeshBasicMaterial({ map: homes, side: DoubleSide }),
      GotthardVisitors: new MeshBasicMaterial({ map: riders, side: DoubleSide, alphaTest: 0.47 }),
      LeventinaSky: horizon,
      TremolaSigns: new MeshBasicMaterial({ map: sign, side: DoubleSide }),
    };
    const unit = new BoxGeometry();
    this.geo.add(unit);
    const paint = (hex: number) => {
      const m = new MeshBasicMaterial({ color: hex, side: DoubleSide, toneMapped: false });
      this.local.push(m);
      return m;
    };
    const black = paint(0x404449),
      gold = paint(0xffb900),
      red = paint(0x833d41),
      silver = paint(0xb3b1a9),
      glass = paint(0x768590);
    const box = (
      g: Group,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      l: number,
      m: MeshBasicMaterial,
    ) => {
      const mesh = new Mesh(unit, m);
      mesh.position.set(x, y, z);
      mesh.scale.set(w, h, l);
      g.add(mesh);
    };
    const skin = (g: Group, map: Texture, l: number, h: number, w: number, front: Texture) => {
      const mat = new MeshBasicMaterial({ map, side: DoubleSide, alphaTest: 0.44 });
      this.local.push(mat);
      const geo = new PlaneGeometry(l, h);
      const uv = geo.getAttribute('uv');
      for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
      this.geo.add(geo);
      for (const s of [-1, 1]) {
        const m = new Mesh(geo, mat);
        m.rotation.y = (s * Math.PI) / 2;
        m.position.set(s * w * 0.5, h * 0.5, 0);
        g.add(m);
      }
      const noseGeometry = new PlaneGeometry(w, h);
      const noseUv = noseGeometry.getAttribute('uv');
      for (let i = 0; i < noseUv.count; i++) noseUv.setY(i, 1 - noseUv.getY(i));
      this.geo.add(noseGeometry);
      const noseMaterial = new MeshBasicMaterial({ map: front, side: DoubleSide, alphaTest: 0.44 });
      this.local.push(noseMaterial);
      const nose = new Mesh(noseGeometry, noseMaterial);
      nose.position.set(0, h / 2, -l / 2);
      g.add(nose);
    };
    box(this.bus, 0, 1.47, 0, 2.29, 1.98, 8.91, gold);
    box(this.bus, 0, 2.51, 0.28, 2.24, 0.2, 8.38, gold);
    for (const s of [-1, 1]) {
      box(this.bus, 0, 1.93, s * 4.48, 2.18, 0.83, 0.11, glass);
      box(this.bus, 0, 0.58, s * 4.5, 2.31, 0.15, 0.12, silver);
      for (const x of [-0.89, 0.89]) box(this.bus, x, 0.91, s * 4.53, 0.22, 0.16, 0.1, silver);
    }
    skin(this.bus, bus!, 9.53, 2.94, 2.42, busFront!);
    // The period PostAuto carries its radiator forward of the glazing.
    const ivory = paint(0xffefcf);
    const disk = new CylinderGeometry(1, 1, 1, 14);
    this.geo.add(disk);
    const round = (
      x: number,
      y: number,
      z: number,
      r: number,
      depth: number,
      paint: MeshBasicMaterial,
      lamp = false,
    ) => {
      const mesh = new Mesh(disk, paint);
      mesh.scale.set(r, depth, r);
      mesh.position.set(x, y, z);
      if (lamp) mesh.rotation.x = Math.PI / 2;
      else mesh.rotation.z = Math.PI / 2;
      this.bus.add(mesh);
    };
    const rubber = paint(0x1c242a);
    const shadow = new MeshBasicMaterial({
      color: 0x111e2c,
      transparent: true,
      opacity: 0.39,
      depthWrite: false,
    });
    this.local.push(shadow);
    box(this.bus, 0, 0.022, -0.5, 2.41, 0.024, 10, shadow);
    box(this.bus, 0, 2.7, 0.26, 2.31, 0.19, 8.34, ivory);
    box(this.bus, 0, 1.03, -5.1, 1.27, 0.97, 1.24, gold);
    box(this.bus, 0, 0.91, -5.77, 0.98, 0.64, 0.07, black);
    for (let i = -2; i <= 2; i++)
      box(this.bus, 0, 0.91 + i * 0.111, -5.82, 0.91, 0.028, 0.026, silver);
    for (const s of [-1, 1]) {
      box(this.bus, s * 0.878, 0.75, -5.03, 0.53, 0.4, 1.03, black);
      round(s * 0.878, 0.92, -5.58, 0.207, 0.083, silver, true);
      round(s * 0.878, 0.92, -5.64, 0.16, 0.081, ivory, true);
      for (const z of [-4.65, 2.19]) {
        round(s * 1.02, 0.47, z, 0.475, 0.34, rubber);
        round(s * 1.21, 0.47, z, 0.249, 0.09, silver);
      }
      box(this.bus, s * 1.23, 2.06, -4.58, 0.38, 0.05, 0.06, silver);
      box(this.bus, s * 1.42, 2.04, -4.58, 0.17, 0.33, 0.08, black);
    }
    box(this.bus, 0, 0.47, -5.83, 2.2, 0.12, 0.12, silver);
    box(this.tourer, 0, 0.67, 0, 1.66, 0.68, 4.32, red);
    box(this.tourer, 0, 1.13, 0.22, 1.43, 0.53, 2.29, glass);
    box(this.tourer, 0, 1.43, 0.22, 1.43, 0.11, 2.16, red);
    box(this.tourer, 0, 0.52, -2.19, 1.71, 0.13, 0.12, silver);
    box(this.tourer, 0, 0.55, 2.19, 1.71, 0.11, 0.12, black);
    skin(this.tourer, car!, 4.59, 1.57, 1.79, carFront!);
    this.root.add(this.bus, this.tourer);
    for (const [i, hex] of [0xd13832, 0x267aca].entries()) {
      const r = kit.make(new Color(hex), i + 5);
      r.setCastShadow(false);
      this.root.add(r.group);
      this.cyclists.push(r);
    }
    this.update(0, 0);
  }
  update(metres: number, t: number) {
    this.time.value = t;
    this.bus.visible = Math.abs(metres - 8460) < 81;
    this.tourer.visible = Math.abs(metres - 8360) < 83;
    if (this.bus.visible) {
      const p = this.course.place(
        8471.8 + (8460 - metres) * 0.8 - 0.68 * Math.sin(t * 0.38),
        1.72,
        this.point,
      );
      this.bus.position.set(p.x, p.y + 0.096, p.z);
      this.bus.rotation.set(-p.pitch, p.heading + Math.PI, 0, 'YXZ');
      this.poses.busTravel = this.bus.position.x;
    }
    if (this.tourer.visible) {
      const p = this.course.place(
        8372 + (8360 - metres) * 0.74 - 1.73 * Math.sin(t * 0.31),
        1.57,
        this.point,
      );
      this.tourer.position.set(p.x, p.y + 0.1, p.z);
      this.tourer.rotation.set(-p.pitch, p.heading + Math.PI, 0, 'YXZ');
      this.poses.tourerTravel = this.tourer.position.x;
    }
    for (const [i, r] of this.cyclists.entries()) {
      r.group.visible = metres < 625 || Math.abs(metres - 8525) < 350;
      if (!r.group.visible) continue;
      const p = this.course.place(
        metres + 6.3 + i * 3.5 + 0.67 * Math.sin(t * 0.23 + i),
        -1.02 - i * 1.04,
        this.point,
      );
      r.group.position.set(p.x, p.y + 0.09, p.z);
      r.group.rotation.set(p.pitch, p.heading, 0, 'YXZ');
      const crank = t * (5.6 + i * 0.22) + i * 1.67;
      r.pose(crank, 0.033 * Math.sin(crank), 0.27 + 0.09 * Math.sin(t * 0.59));
      if (i === 0) this.poses.pedalAngle = crank;
    }
  }
  frameView(metres: number, camera: Vector3, ahead: CoursePlace) {
    for (const [at, yaw, lift, pitch, back] of views) {
      const gap = Math.abs(at - metres);
      if (gap >= 69) continue;
      const r = this.course.place(metres, 0, this.point);
      const s = Math.min(1, (69 - gap) / 55);
      const heading = r.heading + yaw;
      roadView(
        camera,
        ahead,
        r,
        r.x - Math.sin(heading) * 14,
        r.z - Math.cos(heading) * 14,
        s * s * (3 - 2 * s),
        lift,
        pitch,
        back,
      );
      return;
    }
  }
  report() {
    return this.poses;
  }
  dispose() {
    this.root.clear();
    this.kit.dispose();
    this.plain.dispose();
    for (const item of new Set([
      ...this.geo,
      ...this.local,
      ...Object.values(this.materials),
      ...this.maps,
    ]))
      item.dispose();
  }
}
