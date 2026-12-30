import type { BufferGeometry, Texture, MeshBasicNodeMaterial } from 'three/webgpu';
import {
  BoxGeometry,
  Color,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  LatheGeometry,
  CylinderGeometry,
  Vector2,
  type Vector3,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
} from 'three/webgpu';
import { arenaPanels, LeeValleyDisplays } from './lee-valley-displays';
import { CourseCyclistKit, type RiderModel } from '../course-cyclist';
import { RiderBody } from '../rider-body';
import type { Course, CoursePlace } from './course';

const place = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
export class LeeValleyTrack {
  readonly root = new Group();
  readonly materials: Record<
    string,
    MeshBasicMaterial | MeshBasicNodeMaterial | MeshStandardMaterial
  >;
  private readonly geo = new Set<BufferGeometry>();
  private readonly local: (MeshBasicMaterial | MeshStandardMaterial)[] = [];
  private readonly bell = new Group();
  private readonly warmup = new Group();
  private readonly roller = new Group();
  private readonly timing = new LeeValleyDisplays();
  private readonly cyclists: RiderModel[] = [];
  private readonly point = place();
  private readonly target = place();
  private readonly poses = {
    bellSwing: null as number | null,
    rollerAngle: null as number | null,
    pedalAngle: null as number | null,
  };
  static async load(course: Course, low: boolean) {
    const loader = new TextureLoader();
    const plain = new MeshStandardMaterial({ color: 0xffffff, vertexColors: true });
    const res = await Promise.allSettled(
      ['pine', 'stands', 'team', 'banners'].map((n) =>
        loader.loadAsync('courses/velodrome-' + n + '.webp'),
      ),
    );
    const maps = res.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const err = res.find((r) => r.status === 'rejected');
    try {
      if (err) throw err.reason;
      const body = await RiderBody.load('/riders/rider.glb');
      const kit = new CourseCyclistKit(plain, body, false, low);
      try {
        return new LeeValleyTrack(course, maps, kit, plain, body);
      } catch (error) {
        kit.dispose();
        body.dispose();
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
    private readonly kit: CourseCyclistKit,
    private readonly plain: MeshStandardMaterial,
    private readonly body: RiderBody,
  ) {
    for (const m of maps) {
      m.flipY = false;
      m.colorSpace = SRGBColorSpace;
      m.anisotropy = 4;
    }
    const [pine, stands, team, banners] = maps;
    const panels = arenaPanels(banners!);
    maps.push(panels);
    pine!.wrapS = pine!.wrapT = RepeatWrapping;
    this.materials = {
      LeePine: new MeshBasicMaterial({ map: pine, side: DoubleSide }),
      LeeTeam: new MeshBasicMaterial({ map: team, alphaTest: 0.44, side: DoubleSide }),
      LeeStands: new MeshBasicMaterial({
        map: stands,
        color: 0xbbcafa,
        alphaTest: 0.44,
        side: DoubleSide,
      }),
      LeeGlass: new MeshBasicMaterial({
        color: 0x79c1dc,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
        side: DoubleSide,
      }),
      LeeBanners: new MeshBasicMaterial({
        map: panels,
        side: DoubleSide,
        color: new Color(3.1, 3.1, 3.1),
        toneMapped: false,
      }),
    };
    const unit = new BoxGeometry();
    this.geo.add(unit);
    const paint = (hex: number) => {
      const m = new MeshBasicMaterial({ color: hex, side: DoubleSide });
      this.local.push(m);
      return m;
    };
    const iron = paint(0x41464c),
      brass = new MeshStandardMaterial({
        color: 0xeda31e,
        roughness: 0.31,
        metalness: 0.4,
        side: DoubleSide,
      }),
      silver = paint(0xc2c9c9),
      red = paint(0xb73c32);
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
    this.root.add(this.timing.screens, this.warmup);
    const rack = new Group();
    const p = course.place(0, -4.15, this.point);
    rack.position.set(p.x, 0.81, p.z);
    rack.rotation.y = p.heading;
    box(rack, 0, 0.84, 0, 0.08, 1.68, 0.08, iron);
    box(rack, 0.25, 1.43, 0, 0.56, 0.06, 0.06, silver);
    this.bell.position.set(0.48, 1.4, 0);
    const bellProfile = [
      [0.035, 0],
      [0.07, -0.03],
      [0.082, -0.092],
      [0.076, -0.107],
      [0.095, -0.19],
      [0.14, -0.32],
      [0.22, -0.4],
      [0.224, -0.41],
      [0.24, -0.419],
      [0.24, -0.447],
      [0.21, -0.456],
    ];
    const bronze = new LatheGeometry(
      bellProfile.map(([x, y]) => new Vector2(x, y)),
      20,
    );
    this.geo.add(bronze);
    this.local.push(brass);
    this.bell.add(new Mesh(bronze, brass));
    box(this.bell, 0, -0.44, 0, 0.07, 0.15, 0.07, iron);
    this.timing.counter.position.y = 1.78;
    this.timing.counter.rotation.y = 0.38;
    rack.add(this.bell, this.timing.counter);
    this.root.add(rack);
    const wp = course.place(154, -8.2, this.point);
    this.warmup.position.set(wp.x, -0.42, wp.z);
    this.warmup.rotation.y = wp.heading;
    for (const x of [-0.37, 0.37]) box(this.warmup, x, 0.12, 0, 0.08, 0.22, 1.98, iron);
    const drum = new CylinderGeometry(0.13, 0.13, 0.78, 12);
    this.geo.add(drum);
    for (const z of [-0.71, 0.51, 0.82]) {
      const roller = new Mesh(drum, silver);
      roller.rotation.z = Math.PI / 2;
      roller.position.set(0, 0.22, z);
      this.warmup.add(roller);
    }
    this.roller.position.set(0, 0.22, -0.71);
    box(this.roller, 0.405, 0.055, 0, 0.035, 0.1, 0.035, red);
    this.warmup.add(this.roller);
    const disc = new CylinderGeometry(0.301, 0.301, 0.024, 32);
    disc.rotateZ(Math.PI / 2);
    this.geo.add(disc);
    const carbon = paint(0x24282b);
    for (const [i, hex] of [0xc82949, 0xb6214c, 0xd62d4e, 0x107b91].entries()) {
      const rider = kit.make(new Color(hex), i + 5);

      const rear = new Mesh(disc, carbon);
      rear.position.set(0, 0.34, 0.5);
      rider.group.add(rear);
      this.cyclists.push(rider);
      if (i === 3) {
        rider.group.position.y = 0.355;
        this.warmup.add(rider.group);
      } else this.root.add(rider.group);
    }
    this.update(0, 0);
  }
  update(metres: number, t: number) {
    this.timing.update(metres, t);
    const lap = metres % 250;
    // The official rings as a rider approaches and crosses the home straight.
    const distanceToLine = Math.min(lap, 250 - lap);
    this.bell.rotation.x = 0.57 * Math.sin(t * 11) * Math.max(0, 1 - distanceToLine / 33);
    this.poses.bellSwing = this.bell.rotation.x;
    this.roller.rotation.x = t * 14;
    this.poses.rollerAngle = this.roller.rotation.x;
    for (const [i, rider] of this.cyclists.entries()) {
      const crank = t * (8.8 + i * 0.11) + i * 1.7;
      if (i === 3) {
        rider.pose(crank, 0.03);
        continue;
      }
      const p = this.course.place(
        metres + 9.8 + i * 2.04 + 0.67 * Math.sin(t * 0.38),
        1.15 + i * 0.05,
        this.point,
      );
      rider.group.position.set(p.x, p.y + 0.07, p.z);
      rider.group.rotation.set(p.pitch, p.heading, p.bank ?? 0, 'YXZ');
      rider.pose(crank, 0.04 + 0.02 * Math.sin(crank));
      if (i === 0) this.poses.pedalAngle = crank;
    }
    this.kit.roll(metres);
  }
  frameView(metres: number, camera: Vector3, ahead: CoursePlace) {
    // Backing straight away from a landmark puts the eye under the 42° banking.
    // Follow the boards instead. Keep the aim level as the cross-slope changes.
    const pens = glance(metres - 3140);
    const roof = glance(metres - 4690);
    const stands = glance(metres - 6300);
    const bell = glance(metres - 8510);
    const follow = 5.1 + 2.4 * pens + 2.1 * roof + 1.2 * stands + 11.5 * bell;
    const back = this.course.place(metres - follow, 0, this.point);
    const front = this.course.place(metres + 8, -4.7 * pens + 1.2 * stands, this.target);
    camera.set(back.x, back.y + 1.9 + 1.1 * pens + 0.9 * bell, back.z);
    ahead.x = front.x;
    ahead.z = front.z;
    ahead.y = back.y + 0.4 + 2.7 * roof + 0.9 * stands - 0.55 * pens;
  }
  report() {
    return this.poses;
  }
  dispose() {
    this.timing.dispose();
    this.root.clear();
    for (const r of this.cyclists) for (const owned of r.owned) owned.dispose();
    this.kit.dispose();
    this.body.dispose();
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

function glance(offset: number) {
  const t = Math.max(0, 1 - Math.abs(offset) / 42);
  return t * t * (3 - 2 * t);
}
