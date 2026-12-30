import { aimAtLandmark } from './road-view';
import type { BufferGeometry, Texture } from 'three/webgpu';
import {
  BoxGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SphereGeometry,
  type Vector3,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
} from 'three/webgpu';
import { color, mix, normalWorld, positionWorld, smoothstep, texture, uv } from 'three/tsl';
import { caribanaCyclists, type SceneRider } from './caribana-cyclists';
import type { Course, CoursePlace } from './course';
type Riders = Awaited<ReturnType<typeof caribanaCyclists>>;
const place = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
const views = [
  [140, 169, -0.8, 2.1],
  [1720, 1750, 9.2, 3.8],
  [3320, 3345, 4.3, 2.9],
  [4940, 4974, -4.5, 3.4],
  [6830, 6860, 3.8, 3.4],
  [8220, 8325, -6.4, 29],
] as const;
/** The upper half keeps the authored bronze and summit boards. Bake all of the
 * local lettering once, including the countdown on the nine separate stones. */
function roadSigns(source: Texture) {
  const canvas = document.createElement('canvas');
  canvas.width = 1536;
  canvas.height = 1024;
  const g = canvas.getContext('2d')!;
  g.drawImage(source.image as HTMLImageElement, 0, 0, 1536, 512);
  // Deepen the two bronze recesses so they stay distinct from the pale granite
  // after the marker has been filtered down to a few pixels.
  g.save();
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = '#997e68';
  g.fillRect(615, 69, 133, 156);
  g.fillRect(591, 249, 183, 41);
  g.restore();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (let i = 0; i < 9; i++) {
    const x = i * 160;
    g.fillStyle = '#f3eee0';
    g.fillRect(x, 512, 160, 256);
    g.fillStyle = '#ffd140';
    g.fillRect(x, 512, 160, 65);
    g.fillStyle = '#1f2224';
    g.font = 'bold 41px sans-serif';
    g.fillText('D 974', x + 80, 547);
    g.font = 'bold 25px sans-serif';
    g.fillText('SOMMET', x + 80, 628);
    g.font = 'bold 49px sans-serif';
    g.fillText(i === 8 ? '500 m' : 8 - i + ' km', x + 80, 690, 148);
  }
  const boards = [
    ['LE CHALET REYNARD', '#9c251a', '#fff5e2'],
    ['BAR   •   TERRASSE', '#9c251a', '#fff5e2'],
    ['FONTAINE DE LA GRAVE', '#c7bdae', '#443f39'],
    ['COL DES TEMPÊTES', '#302f2a', '#fff7e5'],
    ['←  MONT VENTOUX', '#f9f6ec', '#161819'],
    ['SAULT   →', '#f9f6ec', '#161819'],
  ] as const;
  for (const [i, [title, bg, fg]] of boards.entries()) {
    const x = (i % 2) * 768,
      y = 768 + Math.floor(i / 2) * 80;
    g.fillStyle = bg;
    g.fillRect(x, y, 768, 80);
    g.fillStyle = fg;
    g.font = 'bold 62px sans-serif';
    g.fillText(title, x + 384, y + 42, 726);
  }
  return new CanvasTexture(canvas);
}

export class VentouxSummit {
  readonly root = new Group();
  readonly materials: Record<
    string,
    MeshBasicMaterial | MeshBasicNodeMaterial | MeshStandardMaterial
  >;
  private readonly geo = new Set<BufferGeometry>();
  private readonly local: MeshBasicMaterial[] = [];
  private readonly flags: { cloth: PlaneGeometry; group: Group; station: number }[] = [];
  private readonly arm = new Group();
  private readonly cyclists: SceneRider[] = [];
  private readonly point = place();
  private readonly target = place();
  private readonly poses = {
    flagTip: null as number | null,
    armAngle: null as number | null,
    pedalAngle: null as number | null,
  };
  static async load(course: Course, low: boolean) {
    const loader = new TextureLoader();
    const plain = new MeshStandardMaterial({ color: 0xffffff, vertexColors: true });
    const res = await Promise.allSettled(
      ['scree', 'panorama', 'markers', 'cedars', 'fans', 'chalk'].map((n) =>
        loader.loadAsync('courses/ventoux-' + n + '.webp'),
      ),
    );
    const maps = res.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const err = res.find((r) => r.status === 'rejected');
    try {
      if (err) throw err.reason;
      const kit = await caribanaCyclists(plain, low);
      try {
        return new VentouxSummit(course, maps, kit, plain);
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
    const [scree, panorama, source, cedars, fans, chalk] = maps;
    const markers = roadSigns(source!);
    markers.flipY = false;
    markers.colorSpace = SRGBColorSpace;
    markers.anisotropy = 4;
    maps.push(markers);
    scree!.wrapS = scree!.wrapT = RepeatWrapping;
    const world = positionWorld.xz;
    // The coarse texture resolves angular fragments at cycling speed. The mesh's
    // second weight carries broad, much softer shadow across the folds above it.
    const fragments = texture(scree!, world.mul(0.092)).rgb;
    const chips = fragments.sub(0.52).mul(1.92).add(0.55).max(0.08);
    const land = new MeshBasicNodeMaterial({ side: DoubleSide });
    const limestone = chips.mul(uv().y).mul(normalWorld.y.abs().mul(0.48).add(0.56));
    land.colorNode = mix(limestone, limestone.mul(color(0x5a6038)), uv().x);
    const road = new MeshBasicNodeMaterial({ side: DoubleSide });
    const asphalt = mix(color(0x292c30), color(0x686665), texture(scree!, world.mul(0.92)).r);
    const needles = texture(scree!, world.mul(0.014)).r;
    const shade = smoothstep(0.39, 0.8, needles).mul(0.47).add(0.38);
    road.colorNode = asphalt.mul(mix(shade, 1, smoothstep(1392, 1420, positionWorld.y)));
    const cut = (m: Texture) =>
      new MeshBasicMaterial({ map: m, alphaTest: 0.48, side: DoubleSide });
    this.materials = {
      VentouxLimestone: land,
      D974Tarmac: road,
      Vaucluse: new MeshBasicMaterial({ map: panorama, fog: false, side: DoubleSide }),
      VentouxStation: new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }),
      VentouxCedars: new MeshBasicMaterial({
        map: cedars!,
        color: 0x89a37e,
        alphaTest: 0.48,
        side: DoubleSide,
      }),
      VentouxMarkers: cut(markers),
      VentouxChalk: cut(chalk!),
      VentouxFans: cut(fans!),
    };
    const unit = new BoxGeometry();
    this.geo.add(unit);
    const paint = (hex: number) => {
      const m = new MeshBasicMaterial({ color: hex, side: DoubleSide });
      this.local.push(m);
      return m;
    };
    const iron = paint(0x535855),
      blue = paint(0x32569c),
      red = paint(0xc84c42),
      white = paint(0xf0ebdd),
      skin = paint(0xbf8d70);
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
    for (const station of [1765, 4974, 8252]) {
      const group = new Group();
      const p = course.place(station, -4.5, this.point);
      group.position.set(p.x, p.y, p.z);
      group.rotation.y = p.heading + 0.25;
      box(group, 0, 2.1, 0, 0.072, 4.2, 0.072, iron);
      const cloth = new PlaneGeometry(2.2, 1.26, 18, 4);
      cloth.translate(1.1, 0, 0);
      cloth.clearGroups();
      for (let row = 0; row < 4; row++)
        for (let part = 0; part < 3; part++) cloth.addGroup((row * 18 + part * 6) * 6, 36, part);
      this.geo.add(cloth);
      const mesh = new Mesh(cloth, [blue, white, red]);
      mesh.position.y = 3.46;
      group.add(mesh);
      this.flags.push({ group, cloth, station });
      this.root.add(group);
    }
    const supporter = new Group();
    const at = course.place(8246, 4.25, this.point);
    supporter.position.set(at.x, at.y - 0.075, at.z);
    supporter.rotation.y = at.heading - 0.38;
    const round = new SphereGeometry(1, 10, 8);
    this.geo.add(round);
    const oval = (
      group: Group,
      material: MeshBasicMaterial,
      x: number,
      y: number,
      w: number,
      h: number,
      d: number,
      tilt = 0,
    ) => {
      const mesh = new Mesh(round, material);
      mesh.position.set(x, y, 0);
      mesh.scale.set(w, h, d);
      mesh.rotation.z = tilt;
      group.add(mesh);
    };
    for (const side of [-1, 1]) {
      oval(supporter, iron, side * 0.14, 0.5, 0.115, 0.52, 0.142, side * 0.094);
      box(supporter, side * 0.18, 0.067, 0.034, 0.154, 0.13, 0.33, white);
    }
    oval(supporter, red, 0, 1.15, 0.275, 0.46, 0.184);
    oval(supporter, skin, 0, 1.66, 0.15, 0.192, 0.153);
    oval(supporter, blue, 0, 1.772, 0.17, 0.105, 0.176);
    box(supporter, 0, 1.753, 0.123, 0.24, 0.031, 0.239, blue);
    oval(supporter, skin, -0.289, 1.14, 0.084, 0.31, 0.095, -0.13);
    this.arm.position.set(0.195, 1.395, 0);
    oval(this.arm, skin, 0.119, 0.228, 0.077, 0.31, 0.082, -0.48);
    oval(this.arm, skin, 0.25, 0.5, 0.078, 0.126, 0.072, -0.08);
    supporter.add(this.arm);
    this.root.add(supporter);
    for (const [i, hex] of [0xb64d40, 0x475f92].entries()) {
      const r = kit.make(new Color(hex), i + 5);
      r.setCastShadow(false);
      this.root.add(r.group);
      this.cyclists.push(r);
    }
    this.update(0, 0);
  }
  update(metres: number, t: number) {
    for (const { cloth, group, station } of this.flags) {
      group.visible = Math.abs(metres - station) < 360;
      if (!group.visible) continue;
      const pos = cloth.getAttribute('position');
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const z =
          (x / 2.2) *
          (0.26 * Math.sin(x * 4 - t * 6) + 0.1 * Math.sin(x * 8 + t * 3 + pos.getY(i) * 2));
        pos.setZ(i, z);
      }
      pos.needsUpdate = true;
      if (station === 4974) this.poses.flagTip = pos.getZ(18);
    }
    this.arm.rotation.z = 0.52 + 0.48 * Math.sin(t * 4.8);
    this.poses.armAngle = this.arm.rotation.z;
    for (const [i, r] of this.cyclists.entries()) {
      r.group.visible = metres < 2400 || metres > 6200;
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
    for (const [at, to, lane, lift] of views) {
      const gap = Math.abs(at - metres);
      if (gap > 50) continue;
      const r = this.course.place(metres, 0, this.point),
        // Keep the horizon in front of the rider while passing a near landmark.
        p = this.course.place(to + Math.max(0, metres - at), lane, this.target);
      const w = Math.min(1, (50 - gap) / 23);
      const height = at === 3320 ? 3.3 : 2.35;
      aimAtLandmark(camera, ahead, r, p, w, lift, height, 4.8, 18.8);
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
