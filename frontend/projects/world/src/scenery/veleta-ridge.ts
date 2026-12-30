import { roadView } from './road-view';
import type { Texture } from 'three/webgpu';
import {
  BoxGeometry,
  Color,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  MeshStandardMaterial,
  BufferGeometry,
  Float32BufferAttribute,
  CylinderGeometry,
  TorusGeometry,
  Vector3,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
} from 'three/webgpu';
import { color, mix, normalWorld, positionWorld, smoothstep, texture, uv } from 'three/tsl';
import { caribanaCyclists, type SceneRider } from './caribana-cyclists';
import type { Course, CoursePlace } from './course';
type Riders = Awaited<ReturnType<typeof caribanaCyclists>>;
const place = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
// Metres, focus, lane, height above head, target height at 14m, follow distance.
const views = [
  [140, 175, 5.3, 0.5, 3.0, 7.6],
  [5470, 5520, -56, 1.85, 5.3, 10.85],
  [10620, 10686, 122, 2.2, -0.25, 8.9],
  [15260, 15316, -7, 0.75, 5.4, 10.7],
  [20610, 20646, 2, 0.45, 1.95, 7.6],
  [24980, 25052, 69, 2.05, -0.7, 8.6],
] as const;

const observatory = 15344;

// A single folded shell and continuous glass belt are shared by both lines.
function gondola() {
  const points: number[] = [],
    colours: number[] = [];
  const outline = [
    [-0.66, 1],
    [0, 1],
    [0.66, 1],
    [1, 0.66],
    [1, 0],
    [1, -0.66],
    [0.66, -1],
    [0, -1],
    [-0.66, -1],
    [-1, -0.66],
    [-1, 0],
    [-1, 0.66],
  ] as const;
  const band = (
    floor: number,
    ceiling: number,
    w: number,
    r: number,
    base: number,
    top: number,
  ) => {
    for (let i = 0; i < outline.length; i++) {
      const shade = 0.74 + 0.22 * Math.cos(i * 0.53 - 0.9);
      for (const corner of [0, 1, 2, 0, 2, 3]) {
        const above = corner >= 2;
        const [x, z] = outline[(i + (corner === 1 || corner === 2 ? 1 : 0)) % outline.length]!;
        const span = above ? r : w;
        points.push(x * span, above ? ceiling : floor, z * span * 1.14);
        const colour = new Color(above ? top : base).multiplyScalar(shade);
        colours.push(colour.r, colour.g, colour.b);
      }
    }
  };
  band(-0.64, -0.55, 0, 0.79, 0x111a2b, 0x344659);
  band(-0.55, -0.4, 0.79, 0.98, 0x12283d, 0xafc6d6);
  band(-0.4, 0.21, 0.98, 1.15, 0x0146cd, 0x007ff8);
  band(0.21, 0.27, 1.15, 1.18, 0xdceefa, 0xdceefa);
  band(0.27, 1.28, 1.18, 1.03, 0x091321, 0x36617c);
  band(1.28, 1.48, 1.03, 0.88, 0x0245c3, 0x0866e5);
  band(1.48, 1.5, 0.88, 0, 0x5e83ad, 0xa6bece);
  const body = new BufferGeometry();
  body.setAttribute('position', new Float32BufferAttribute(points, 3));
  body.setAttribute('color', new Float32BufferAttribute(colours, 3));
  return body;
}

// The 30 m reflector has seven rings. Split the vertices at the panel
// boundaries for subtle changes in reflected sky with no extra draw calls.
function reflector(low: boolean) {
  const points: number[] = [],
    colours: number[] = [];
  const pearl = new Color(0xfffdf5),
    blue = new Color(0x7093b8);
  const face = new Color();
  for (let ring = 0; ring < 7; ring++) {
    for (let panel = 0; panel < 60; panel++) {
      const tone = Math.cos((panel * Math.PI) / 30 - 1.4) * 0.32 + 0.38;
      const shade = ((ring * 31 + panel * 13) % 9) / 100;
      for (const index of [0, 1, 2, 0, 2, 3]) {
        const r = ((ring + (index > 1 ? 1 : 0)) * 15) / 7;
        const a = ((panel + (index === 1 || index === 2 ? 1 : 0)) * Math.PI) / 30;
        points.push(r * Math.cos(a), (r * r) / 42, r * Math.sin(a));
        face
          .copy(blue)
          .lerp(pearl, 0.95 - (r / 15) * tone - shade)
          // High has bloom. Low needs the reflected sunlight baked into the facets.
          .multiplyScalar(
            low
              ? 1.56 - 0.73 * Math.sin(a) - (ring % 2) * 0.18
              : Math.min(1.04, 1.25 - 0.42 * Math.sin(a) - (ring % 2) * 0.16),
          );
        colours.push(face.r, face.g, face.b);
      }
    }
  }
  const bowl = new BufferGeometry();
  bowl.setAttribute('position', new Float32BufferAttribute(points, 3));
  bowl.setAttribute('color', new Float32BufferAttribute(colours, 3));
  return bowl;
}

export class VeletaRidge {
  readonly root = new Group();
  readonly materials: Record<
    string,
    MeshBasicMaterial | MeshBasicNodeMaterial | MeshStandardMaterial
  >;
  private readonly geo = new Set<BufferGeometry>();
  private readonly local: MeshBasicMaterial[] = [];
  private readonly cabins: Group[] = [];
  private readonly mount = new Group();
  private readonly dish = new Group();
  private readonly cyclists: SceneRider[] = [];
  private readonly point = place();
  private readonly target = place();
  private readonly poses = {
    cabinHeight: null as number | null,
    dishAzimuth: null as number | null,
    pedalAngle: null as number | null,
  };
  static async load(course: Course, low: boolean) {
    const loader = new TextureLoader();
    const plain = new MeshStandardMaterial({ color: 0xffffff });
    const res = await Promise.allSettled(
      ['scree', 'ridge', 'granada', 'flora', 'village', 'sign'].map((n) =>
        loader.loadAsync('courses/veleta-' + n + '.webp'),
      ),
    );
    const maps = res.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const err = res.find((r) => r.status === 'rejected');
    try {
      if (err) throw err.reason;
      const kit = await caribanaCyclists(plain, low);
      try {
        return new VeletaRidge(course, maps, kit, plain, low);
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
    low: boolean,
  ) {
    for (const m of maps) {
      m.flipY = false;
      m.colorSpace = SRGBColorSpace;
      m.anisotropy = 4;
    }
    const [scree, ridge, valley, flora, village, sign] = maps;
    scree!.wrapS = scree!.wrapT = RepeatWrapping;
    const world = positionWorld.xz;
    const slate = texture(scree!, world.mul(0.47))
      .rgb.mul(0.65)
      .add(texture(scree!, world.mul(0.076)).rgb.mul(0.35));
    const land = new MeshBasicNodeMaterial({ side: DoubleSide });
    land.colorNode = slate.mul(normalWorld.y.abs().mul(0.36).add(0.27));
    const tarmac = new MeshBasicNodeMaterial({ side: DoubleSide });
    tarmac.colorNode = mix(color(0x323536), color(0x8a8983), texture(scree!, world.mul(1.7)).r);
    const track = new MeshBasicNodeMaterial({ side: DoubleSide });
    track.colorNode = mix(color(0x534e49), color(0xb5a78e), texture(scree!, world.mul(0.48)).r);
    // Fade the handheld panorama into the ridge on all four edges, including
    // the sides revealed as the rider approaches and leaves the overlook.
    const panorama = new MeshBasicNodeMaterial({
      side: DoubleSide,
      transparent: true,
      depthWrite: false,
      fog: false,
    });
    const st = uv();
    panorama.colorNode = mix(
      color(0x1d538c),
      texture(valley!, st).rgb,
      smoothstep(0.01, 0.3, st.y),
    );
    panorama.opacityNode = smoothstep(0, 0.15, st.x)
      .mul(smoothstep(0, 0.15, st.x.oneMinus()))
      .mul(smoothstep(0, 0.045, st.y))
      .mul(smoothstep(0, 0.12, st.y.oneMinus()));
    const skyline = new MeshBasicNodeMaterial({ side: DoubleSide, fog: false });
    skyline.colorNode = mix(
      color(0x062f63),
      texture(ridge!, st).rgb,
      smoothstep(0.035, 0.28, st.y),
    );
    this.materials = {
      NevadaSlate: land,
      NevadaSlateBanks: new MeshBasicMaterial({ map: scree, side: DoubleSide, color: 0xb1a89b }),
      VeletaTarmac: tarmac,
      SummitTrack: track,
      Mulhacen: skyline,
      GranadaVega: panorama,
      Pradollano: new MeshBasicMaterial({ map: village, side: DoubleSide, alphaTest: 0.5 }),
      NevadaFlora: new MeshBasicMaterial({ map: flora, side: DoubleSide, alphaTest: 0.5 }),
      VeletaPosts: new MeshBasicMaterial({ map: sign, side: DoubleSide, alphaTest: 0.5 }),
    };
    const unit = new BoxGeometry();
    this.geo.add(unit);
    const paint = (hex: number) => {
      const m = new MeshBasicMaterial({ color: hex, side: DoubleSide });
      this.local.push(m);
      return m;
    };
    const iron = paint(0x243341),
      silver = paint(0xbec4c5),
      windows = paint(0x496476);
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
    const body = gondola();
    this.geo.add(body);
    const blue = paint(0xffffff);
    blue.vertexColors = true;
    for (let i = 0; i < 16; i++) {
      const cabin = new Group();
      cabin.add(new Mesh(body, blue));
      for (const side of [-1, 1]) {
        box(cabin, 0, 0.76, side * 1.28, 0.05, 1.11, 0.17, iron);
        box(cabin, side * 1.12, 0.76, 0, 0.15, 1.11, 0.055, iron);
      }
      box(cabin, 0.35, 1.55, 0, 1.16, 0.18, 0.41, iron);
      box(cabin, 0.84, 2.16, 0, 0.16, 1.19, 0.22, silver);
      box(cabin, 0.42, 2.8, 0, 0.99, 0.16, 0.21, silver);
      box(cabin, 0, 3, 0, 0.24, 0.38, 1.12, iron);
      this.cabins.push(cabin);
      this.root.add(cabin);
    }
    const bearing = paint(0x314558),
      enamel = paint(0xf1f4f3);
    const lathe = (
      group: Group,
      y: number,
      lower: number,
      upper: number,
      height: number,
      material: MeshBasicMaterial,
    ) => {
      const geometry = new CylinderGeometry(upper, lower, height, 32);
      this.geo.add(geometry);
      const part = new Mesh(geometry, material);
      part.position.y = y;
      group.add(part);
    };
    lathe(this.mount, 7, 6.8, 6.8, 1, bearing);
    lathe(this.mount, 8, 6.5, 6.5, 1.35, silver);
    lathe(this.mount, 8.76, 6.5, 6.5, 0.3, bearing);
    box(this.mount, 0, 12, 0, 11.1, 6.3, 9.3, windows);
    for (const side of [-1, 1]) {
      box(this.mount, side * 4, 13.05, -0.85, 3.3, 8.6, 7.9, enamel);
      box(this.mount, side * 4, 14, 3.1, 2.2, 2.6, 0.21, silver);
    }
    const panelSkin = paint(0xffffff);
    panelSkin.vertexColors = true;
    panelSkin.toneMapped = false;
    const bowl = reflector(low);
    this.geo.add(bowl);
    this.dish.add(new Mesh(bowl, panelSkin));
    lathe(this.dish, -1.72, 6.4, 7, 3.3, silver);
    lathe(this.dish, -4.01, 4.8, 5.9, 1.95, bearing);
    const rim = new TorusGeometry(15, 0.18, 6, 60);
    this.geo.add(rim);
    const rimMesh = new Mesh(rim, enamel);
    rimMesh.rotation.x = Math.PI / 2;
    rimMesh.position.y = 225 / 42;
    this.dish.add(rimMesh);
    const axis = new Vector3(0, 1, 0);
    for (let i = 0; i < 4; i++) {
      const angle = (i * Math.PI) / 2 + Math.PI / 4;
      const foot = new Vector3(14.9 * Math.cos(angle), 5.28, 14.9 * Math.sin(angle));
      const end = new Vector3(0, 10.6, 0);
      const dir = end.clone().sub(foot);
      const strut = new Mesh(unit, bearing);
      strut.position.copy(foot).lerp(end, 0.5);
      strut.scale.set(0.29, dir.length(), 0.29);
      strut.quaternion.setFromUnitVectors(axis, dir.normalize());
      this.dish.add(strut);
    }
    lathe(this.dish, 10.4, 1, 1.14, 1.85, bearing);
    lathe(this.dish, 11.5, 1.14, 0.93, 0.46, enamel);
    this.dish.position.set(0, 18, 5.4);
    this.mount.add(this.dish);
    this.root.add(this.mount);
    for (const [i, hex] of [0xb64d40, 0x475f92].entries()) {
      const r = kit.make(new Color(hex), i + 5);
      r.setCastShadow(false);
      this.root.add(r.group);
      this.cyclists.push(r);
    }
    this.update(0, 0);
  }
  update(metres: number, t: number) {
    this.materials['GranadaVega']!.visible = Math.abs(metres - 10620) < 420;
    // Interpolate the same 6 m chords as the Blender cables. On a bend, the
    // heading changes considerably within one 72 m span between towers.
    let sampled = false;
    for (let i = 0; i < this.cabins.length; i++) {
      const cabin = this.cabins[i]!;
      const uphill = i % 2 === 1;
      const progress = (t * 4.8 + Math.floor(i / 2) * 72 + (uphill ? 47 : 66)) % 576;
      const d = uphill ? 110 + progress : 686 - progress;
      cabin.visible = Math.abs(metres - d) < 150;
      if (!cabin.visible) continue;
      const a = 110 + Math.floor((d - 110) / 6) * 6;
      const phase = ((a - 110) % 72) / 72;
      const lane = uphill ? 7.3 : 10.7;
      const p = this.course.place(a, lane, this.point);
      const q = this.course.place(a + 6, lane, this.target);
      const f = (d - a) / 6;
      const y0 = p.y + 6.6 - 0.74 * Math.sin(Math.PI * phase);
      const y1 = q.y + 6.6 - 0.74 * Math.sin(Math.PI * (phase + 1 / 12));
      cabin.position.set(p.x + (q.x - p.x) * f, y0 + (y1 - y0) * f, p.z + (q.z - p.z) * f);
      cabin.rotation.y = p.heading;
      if (!sampled) this.poses.cabinHeight = cabin.position.y;
      sampled = true;
    }
    this.mount.visible = Math.abs(metres - observatory) < 800;
    if (this.mount.visible) {
      const p = this.course.place(observatory, -25, this.point);
      this.mount.position.set(p.x, p.y, p.z);
      const azimuth = -0.15 + 0.16 * Math.sin(t * 0.075);
      this.mount.rotation.y = p.heading + azimuth;
      this.dish.rotation.x = 0.98 + 0.06 * Math.cos(t * 0.065);
      this.poses.dishAzimuth = azimuth;
    }
    for (const [i, r] of this.cyclists.entries()) {
      r.group.visible = metres > 24000;
      if (!r.group.visible) continue;
      const p = this.course.place(
        metres + 13.5 + i * 4.2 + 1.4 * Math.sin(t * 0.23 + i),
        -0.89 - i * 0.49,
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
    for (const [at, to, lane, lift, pitch, distance] of views) {
      const gap = Math.abs(at - metres);
      if (gap >= 80) continue;
      const r = this.course.place(metres, 0, this.point);
      // Advance the bearing as the bike passes under a cable or barrier.
      // A fixed target can cross behind the bike in the last part of the arc.
      const target = this.course.place(to + (metres - at), lane, this.target);
      const t = Math.min(1, (80 - gap) / 65);
      roadView(
        camera,
        ahead,
        r,
        target.x,
        target.z,
        t * t * (3 - 2 * t),
        lift,
        pitch,
        distance,
        'alongside',
      );
      break;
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
