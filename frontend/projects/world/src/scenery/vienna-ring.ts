import type { BufferGeometry, Texture } from 'three/webgpu';
import {
  BoxGeometry,
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  Object3D,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  CylinderGeometry,
  type Vector3,
  SRGBColorSpace,
  TextureLoader,
  RepeatWrapping,
} from 'three/webgpu';
import {
  color,
  mix,
  positionWorld,
  smoothstep,
  texture,
  vertexColor,
  uv as surfaceUV,
} from 'three/tsl';
import { caribanaCyclists, type SceneRider } from './caribana-cyclists';
import type { Course, CoursePlace } from './course';
import { gradeView } from './road-view';
type Riders = Awaited<ReturnType<typeof caribanaCyclists>>;
const place = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });

const views = [
  [140, 184, 33, 12],
  [1190, 1245, -78, 11],
  [2020, 2070, -33, 6],
  [2465, 2584, -131, 33],
  [3035, 3154, -131, 29],
  [4710, 4754, -25, 4],
] as const;
export class ViennaRing {
  readonly root = new Group();
  readonly materials: Record<string, MeshBasicMaterial | MeshBasicNodeMaterial>;
  private readonly geo = new Set<BufferGeometry>();
  private readonly local: (MeshBasicMaterial | MeshBasicNodeMaterial)[] = [];
  private readonly tram = new Group();
  private readonly jets: Object3D[] = [];
  private readonly water: InstancedMesh;
  private readonly cyclist: SceneRider;
  private readonly target = place();
  private readonly point = place();
  private readonly poses = { tramTravel: 0, jetHeight: 0, pedalAngle: 0 };
  static async load(course: Course, low: boolean) {
    const loader = new TextureLoader();
    const plain = new MeshStandardMaterial({ color: 0xffffff, vertexColors: true });
    const res = await Promise.allSettled([
      ...['oper', 'palaces', 'trees', 'tram', 'gothic'].map((n) =>
        loader.loadAsync('courses/vienna-' + n + '.webp'),
      ),
      loader.loadAsync('courses/brickyard-asphalt.webp'),
    ]);
    const maps = res.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const err = res.find((r) => r.status === 'rejected');
    try {
      if (err) throw err.reason;
      const kit = await caribanaCyclists(plain, low);
      try {
        return new ViennaRing(course, maps, kit, plain);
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

    const [oper, palaces, trees, tram, gothic, aggregate] = maps;
    aggregate!.wrapS = aggregate!.wrapT = RepeatWrapping;
    const flat = (map: Texture) =>
      new MeshBasicMaterial({ map, alphaTest: 0.49, side: DoubleSide });
    const asphalt = new MeshBasicNodeMaterial({ side: DoubleSide });
    const xz = positionWorld.xz;
    asphalt.colorNode = mix(
      color(0x393b40),
      color(0x737273),
      texture(aggregate!, xz.mul(0.22)).g.mul(3).clamp(),
    ).mul(vertexColor().rgb);
    const paving = new MeshBasicNodeMaterial({ side: DoubleSide });
    const tile = xz.mul(1.5).fract();
    paving.colorNode = mix(
      color(0x9c9690),
      color(0xc5c0b4),
      smoothstep(0.015, 0.045, tile.x.min(tile.y)),
    ).mul(vertexColor().rgb);
    this.materials = {
      RingAsphalt: asphalt,
      RingPaving: paving,
      RingCycle: new MeshBasicMaterial({ color: 0x699c85, vertexColors: true }),
      RingRails: new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }),
      RingLawns: new MeshBasicMaterial({ color: 0x718746 }),
      Staatsoper: flat(oper!),
      RingPalaces: flat(palaces!),
      RingGothic: flat(gothic!),
      RingTrees: flat(trees!),
    };
    const paint = (hex: number) => {
      const mat = new MeshBasicMaterial({ color: hex });
      this.local.push(mat);
      return mat;
    };
    const block = new BoxGeometry();
    this.geo.add(block);
    const shell = paint(0xffffff);
    const panels = new InstancedMesh(block, shell, 26);
    const part = new Object3D();
    const red = new Color(0xbc2724),
      roof = new Color(0xe5dcca),
      window = new Color(0x304149),
      black = new Color(0x383a3d);
    panels.count = 0;
    this.tram.add(panels);
    const box = (x: number, y: number, z: number, w: number, h: number, l: number, tint: Color) => {
      part.scale.set(w, h, l);
      part.position.set(x, y, z);
      part.updateMatrix();
      panels.setMatrixAt(panels.count, part.matrix);
      panels.setColorAt(panels.count++, tint);
    };
    for (const centre of [-7.9, 0, 7.9]) {
      box(0, 1, centre, 2.52, 1.12, 7.66, red);
      box(0, 2.06, centre, 2.43, 1.08, 7.64, window);
      box(0, 2.72, centre, 2.54, 0.3, 7.65, roof);
    }
    // Keep the double-sided panels aligned. Mirroring one puts a second
    // collector at the opposite end of the tram.
    const side = new PlaneGeometry(24.8, 6.5);
    const uv = side.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
    this.geo.add(side);
    const skin = flat(tram!);
    this.local.push(skin);
    for (const sign of [-1, 1]) {
      const m = new Mesh(side, skin);
      m.rotation.y = Math.PI / 2;
      m.position.set(1.28 * sign, 3.09, 0);
      this.tram.add(m);
    }
    for (const sign of [-1, 1]) {
      box(0, 1.68, sign * 11.8, 2.55, 0.13, 0.25, roof);
      box(0, 0.5, sign * 11.8, 2.57, 0.21, 0.25, black);
      box(0, 1.02, sign * 11.85, 0.31, 0.3, 0.18, new Color(0xffdd9c));
      box(0, 2.76, sign * 11.8, 1.47, 0.22, 0.15, black);
      box(0, 2.76, sign * 11.9, 0.92, 0.061, 0.1, new Color(0xffad4b));
      box(-0.8, 3.09, sign * 10.9, 0.44, 0.48, 0.45, black);
    }
    for (const z of [-9.6, -3.9, 3.9, 9.6]) box(0, 0.29, z, 2.33, 0.49, 2.7, black);
    box(0, 6.04, -7.68, 2.6, 0.09, 0.28, black);
    const patch = new PlaneGeometry(3.8, 26).rotateX(-Math.PI / 2).translate(0, 0.014, 0);
    this.geo.add(patch);
    const shadow = new MeshBasicNodeMaterial({
      color: 0x1c1a25,
      transparent: true,
      depthWrite: false,
    });
    const edge = surfaceUV().sub(0.5).abs();
    shadow.opacityNode = edge.x
      .smoothstep(0.26, 0.5)
      .oneMinus()
      .mul(edge.y.smoothstep(0.42, 0.5).oneMinus())
      .mul(0.68);
    this.local.push(shadow);
    this.tram.add(new Mesh(patch, shadow));
    this.root.add(this.tram);
    const spray = new CylinderGeometry(0.049, 0.1, 1, 6);
    spray.translate(0, 0.5, 0);
    this.geo.add(spray);
    const aqua = paint(0xc3ded9);
    this.water = new InstancedMesh(spray, aqua, 10);
    this.root.add(this.water);
    const basin = course.place(2053, -17.2, this.point);
    for (let j = 0; j < 10; j++) {
      const jet = new Object3D(),
        a = (j * Math.PI) / 5;
      jet.position.set(basin.x + 2.5 * Math.cos(a), basin.y + 0.8, basin.z + 2.5 * Math.sin(a));
      jet.rotation.z = 0.17 * Math.cos(a);
      jet.rotation.x = 0.17 * Math.sin(a);
      this.jets.push(jet);
    }
    this.cyclist = kit.make(new Color(0x335d77), 4);
    this.cyclist.setCastShadow(false);
    this.root.add(this.cyclist.group);
    this.update(0, 0);
  }
  update(metres: number, t: number) {
    const lap = ((metres % 5300) + 5300) % 5300;
    const tramStation = (8 + 5.3 * t) % 5300;
    const p = this.course.place(tramStation, 6.7, this.point);
    this.tram.position.set(p.x, p.y + 0.06, p.z);
    this.tram.rotation.set(p.pitch, p.heading, 0, 'YXZ');
    this.poses.tramTravel = p.x;
    for (let i = 0; i < this.jets.length; i++) {
      const m = this.jets[i]!;
      m.scale.y = 1.15 + 0.41 * Math.sin(t * 3.3 + i * 0.61);
      m.updateMatrix();
      this.water.setMatrixAt(i, m.matrix);
    }
    this.water.instanceMatrix.needsUpdate = true;
    this.poses.jetHeight = this.jets[0]!.scale.y;
    this.cyclist.group.visible = lap > 4350 && lap < 5050;
    if (this.cyclist.group.visible) {
      const q = this.course.place((lap + 18 + 1.8 * Math.sin(t * 0.3)) % 5300, -13, this.point);
      this.cyclist.group.position.set(q.x, q.y + 0.14, q.z);
      this.cyclist.group.rotation.set(q.pitch, q.heading, 0, 'YXZ');
      const crank = t * 5.4;
      this.cyclist.pose(crank, 0.031 * Math.sin(crank), 0.17);
      this.poses.pedalAngle = crank;
    }
  }
  frameView(metres: number, camera: Vector3, ahead: CoursePlace, reducedMotion: boolean) {
    const lap = ((metres % 5300) + 5300) % 5300;
    gradeView(this.course, lap, camera, ahead, reducedMotion, views, this.point, this.target);
  }
  report() {
    return this.poses;
  }
  dispose() {
    this.root.traverse((child) => {
      if (child instanceof InstancedMesh) child.dispose();
    });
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
