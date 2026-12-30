import { aimAtLandmark } from './road-view';
import type { BufferGeometry, Texture } from 'three/webgpu';
import {
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  type Vector3,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
} from 'three/webgpu';
import { color, mix, positionWorld, smoothstep, texture, sin, uniform, uv } from 'three/tsl';
import { caribanaCyclists, type SceneRider } from './caribana-cyclists';
import type { Course, CoursePlace } from './course';
type Riders = Awaited<ReturnType<typeof caribanaCyclists>>;
const place = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
const views = [
  [140, 170, -1, 2],
  [6310, 6361, 70, -20],
  [11430, 11509, 3, 6.9],
  [16720, 16801, -18, 15],
  [21850, 21903, -2.5, 8.1],
  [23970, 24025, -3, 6.3],
] as const;
function waterVisible(metres: number) {
  return Math.abs(metres - 11460) < 250 || Math.abs(metres - 6310) < 260;
}
export class VeronaFinale {
  readonly root = new Group();
  readonly materials: Record<
    string,
    MeshBasicMaterial | MeshBasicNodeMaterial | MeshStandardMaterial
  >;
  private readonly geo = new Set<BufferGeometry>();
  private readonly local: MeshBasicMaterial[] = [];
  private readonly scarves: { cloth: PlaneGeometry; group: Group; station: number }[] = [];
  private readonly time = uniform(0);
  private readonly cyclists: SceneRider[] = [];
  private readonly point = place();
  private readonly target = place();
  private readonly poses = {
    scarfTip: null as number | null,
    waterPhase: null as number | null,
    pedalAngle: null as number | null,
  };
  static async load(course: Course, low: boolean) {
    const loader = new TextureLoader();
    const plain = new MeshStandardMaterial({ color: 0xffffff, vertexColors: true });
    const res = await Promise.allSettled(
      [
        'verona-paving',
        'verona-facades',
        'verona-tifosi',
        'verona-hills',
        'verona-signs',
        'mediterranean-trees',
        'napa-vines',
        'poggio-stone',
        'gardena-turf',
      ].map((n) => loader.loadAsync('courses/' + n + '.webp')),
    );
    const maps = res.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const err = res.find((r) => r.status === 'rejected');
    try {
      if (err) throw err.reason;
      const kit = await caribanaCyclists(plain, low);
      try {
        return new VeronaFinale(course, maps, kit, plain);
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
    const [paving, facades, tifosi, hills, signs, trees, vines, stone, grass] = maps;
    stone!.wrapS = stone!.wrapT = grass!.wrapS = grass!.wrapT = RepeatWrapping;
    paving!.wrapS = paving!.wrapT = RepeatWrapping;
    const world = positionWorld.xz;
    const marble = new MeshBasicNodeMaterial({ side: DoubleSide });
    marble.colorNode = texture(paving!, world.mul(0.27)).rgb;
    const road = new MeshBasicNodeMaterial({ side: DoubleSide });
    road.colorNode = mix(color(0x484946), color(0x828077), texture(paving!, world.mul(1.45)).r);
    const land = new MeshBasicNodeMaterial({ side: DoubleSide });
    land.colorNode = texture(grass!, world.mul(0.13)).rgb.mul(color(0xcecd9a));
    const water = new MeshBasicNodeMaterial({ side: DoubleSide });
    // Drift two scales of broken highlights along the Adige on ride time.
    const stream = world.y.add(this.time.mul(1.35));
    const eddy = texture(grass!, world.mul(0.044).add(this.time.mul(0.013))).g;
    const flecks = texture(stone!, world.mul(0.17).sub(this.time.mul(0.043))).r;
    const swell = sin(stream.mul(1.41).add(world.x.mul(0.53)).add(eddy.mul(31)));
    const chop = sin(world.x.mul(3.42).sub(stream.mul(2.17)).add(flecks.mul(18)));
    const glint = swell.mul(0.22).add(chop.mul(0.12)).add(0.47).add(eddy.mul(0.24));
    water.colorNode = mix(color(0x27575c), color(0x77a594), glint).add(
      color(0xb6d6ce).mul(smoothstep(0.78, 0.94, glint)),
    );
    const skyline = new MeshBasicNodeMaterial({
      fog: false,
      side: DoubleSide,
      transparent: true,
      depthWrite: false,
    });
    skyline.colorNode = texture(hills!).rgb;
    skyline.opacityNode = smoothstep(0, 0.06, uv().y);
    const cut = (m: Texture) =>
      new MeshBasicMaterial({ map: m, side: DoubleSide, alphaTest: 0.46 });
    this.materials = {
      TorricelleRoad: road,
      VeronaMarble: marble,
      ArenaStone: new MeshBasicMaterial({ map: paving, side: DoubleSide, color: 0xd9b79c }),
      ListonPaving: marble,
      VeronaLand: land,
      VeronaFacades: cut(facades!),
      VeronaTifosi: cut(tifosi!),
      VeronaSigns: new MeshBasicMaterial({ map: signs, side: DoubleSide }),
      TorricelleVista: skyline,
      VeronaGroves: cut(trees!),
      VeronaVines: cut(vines!),
      VeronaWalls: new MeshBasicMaterial({ map: stone, side: DoubleSide, color: 0xd9cfbf }),
      VeronaShade: new MeshBasicMaterial({
        color: 0x1e2931,
        transparent: true,
        opacity: 0.27,
        depthWrite: false,
        side: DoubleSide,
      }),
      AdigeWater: water,
    };
    // A vertex stripe on each end keeps the moving scarf to a single draw.
    const scarf = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
    const trim = new Color(0xf0d3db);
    const pink = new Color(0xc34375);
    this.local.push(scarf);
    for (const station of [21884, 23991, 23993, 23998]) {
      const group = new Group();
      const p = course.place(station, station % 2 ? 4.22 : -4.22, this.point);
      group.position.set(p.x, p.y + 1.98, p.z);
      group.rotation.y = p.heading + 0.25;
      const cloth = new PlaneGeometry(1.48, 0.26, 16, 2);
      const positions = cloth.getAttribute('position');
      const dye = new Float32BufferAttribute(new Float32Array(positions.count * 3), 3);
      for (let i = 0; i < positions.count; i++) {
        const c = Math.abs(positions.getX(i)) > 0.55 ? trim : pink;
        dye.setXYZ(i, c.r, c.g, c.b);
      }
      cloth.setAttribute('color', dye);
      this.geo.add(cloth);
      group.add(new Mesh(cloth, scarf));
      this.scarves.push({ station, cloth, group });
      this.root.add(group);
    }
    for (const [i, hex] of [0xb64d40, 0x475f92].entries()) {
      const r = kit.make(new Color(hex), i + 5);
      r.setCastShadow(false);
      this.root.add(r.group);
      this.cyclists.push(r);
    }
    this.update(0, 0);
  }
  update(metres: number, t: number) {
    this.materials['TorricelleVista']!.visible = metres < 9800;
    this.time.value = t;
    this.poses.waterPhase = waterVisible(metres) ? this.time.value : null;
    for (const { station, cloth, group } of this.scarves) {
      group.visible = Math.abs(metres - station) < 200;
      if (!group.visible) continue;
      const pos = cloth.getAttribute('position');
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        pos.setZ(i, 0.13 * Math.sin(t * 4.6 + x * 4 + station) + 0.07 * Math.cos(t * 3 + x * 6));
      }
      pos.needsUpdate = true;
      group.rotation.z = 0.12 * Math.sin(t * 3.2 + station);
      if (station === 23991) this.poses.scarfTip = pos.getZ(0);
    }
    for (const [i, r] of this.cyclists.entries()) {
      r.group.visible = metres < 7400 || (metres > 19000 && metres < 23900);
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
        p = this.course.place(to, lane, this.target);
      const w = Math.min(1, (50 - gap) / 23);
      const height = at === 6310 ? 3.7 : 2.35;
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
