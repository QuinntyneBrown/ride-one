import { valleyAtlas, verges } from './teotihuacan-paint';
import { balloon, flights } from './teotihuacan-flight';
import { aimAtLandmark } from './road-view';
import type { BufferGeometry, Texture, Vector3 } from 'three/webgpu';
import {
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
} from 'three/webgpu';
import type { Course, CoursePlace } from './course';

// A camera turn eases through each plaza and returns to the ceremonial axis.
const views = [
  [140, 159, 19, 3.9],
  [4200, 4350, 0, 4],
  [8480, 8542, 151, 16],
  [12780, 12877, -15, 19],
  [17450, 17463, 6, 2.2],
  [22050, 22275, 0, 6],
] as const;
const place = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });

export class AvenueOfTheDead {
  readonly root = new Group();
  private readonly geometry: BufferGeometry[] = [];
  private readonly ownedMaterials: (MeshBasicMaterial | MeshStandardMaterial)[] = [];
  private readonly balloons: { group: Group; distance: number; lateral: number; height: number }[] =
    [];
  private readonly climber = new Group();
  private readonly seller = new Group();
  private readonly hat = new Group();
  private readonly point = place();
  private readonly target = place();
  private readonly pose = {
    basketHeight: null as number | null,
    stairStep: null as number | null,
    hatLift: null as number | null,
  };
  readonly materials: Record<string, MeshBasicMaterial | MeshStandardMaterial>;
  static async load(course: Course) {
    const loader = new TextureLoader();
    const results = await Promise.allSettled(
      ['masonry', 'plateau', 'serpent', 'plants', 'people', 'earth', 'scrub'].map((name) =>
        loader.loadAsync('courses/teotihuacan-' + name + '.webp'),
      ),
    );
    const maps = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const error = results.find((r) => r.status === 'rejected');
    if (error) {
      for (const m of maps) m.dispose();
      throw error.reason;
    }
    return new AvenueOfTheDead(course, maps);
  }
  private constructor(
    private readonly course: Course,
    private readonly maps: Texture[],
  ) {
    for (const map of maps) {
      map.flipY = false;
      map.colorSpace = SRGBColorSpace;
      map.anisotropy = 4;
    }
    const [stone, sky, serpent, plants, people, dust, grass] = maps;
    stone!.wrapS = stone!.wrapT = RepeatWrapping;
    dust!.wrapS = dust!.wrapT = grass!.wrapS = grass!.wrapT = RepeatWrapping;
    const rock = new MeshBasicMaterial({
      map: stone,
      vertexColors: true,
      side: DoubleSide,
    });
    const symbols = valleyAtlas(serpent!.image as HTMLImageElement);
    const pads = verges(plants!.image as HTMLImageElement);
    this.maps.push(symbols, pads);
    this.materials = {
      VolcanicStone: rock,
      QuetzalFaces: new MeshBasicMaterial({
        map: symbols,
        side: DoubleSide,
        transparent: true,
        depthWrite: false,
      }),
      SunPyramid: rock,
      MoonPyramid: rock,
      AvenueDust: new MeshBasicMaterial({ map: dust, vertexColors: true, side: DoubleSide }),
      HighlandGrass: new MeshBasicMaterial({
        map: grass,
        color: 0xd5ffe0,
        vertexColors: true,
        side: DoubleSide,
      }),
      AnahuacSky: new MeshBasicMaterial({ map: sky, side: DoubleSide, fog: false }),
      HighlandPlants: new MeshBasicMaterial({ map: pads, side: DoubleSide, alphaTest: 0.44 }),
      ValleyVisitors: new MeshBasicMaterial({ map: people, side: DoubleSide, alphaTest: 0.44 }),
    };
    const silk = new MeshBasicMaterial({
      vertexColors: true,
      side: DoubleSide,
      toneMapped: false,
    });
    const fleet = Array.from({ length: 5 }, (_, i) => balloon(i));
    this.geometry.push(...fleet);
    this.ownedMaterials.push(silk);
    for (const [i, [distance, lateral, height, scale]] of flights.entries()) {
      const group = new Group();
      group.add(new Mesh(fleet[i % fleet.length], silk));
      group.scale.setScalar(scale);
      group.rotation.y = i * 0.43;
      this.root.add(group);
      this.balloons.push({ group, distance, lateral, height });
    }
    const person = (parent: Group, index: number, w: number, h: number) => {
      const geo = new PlaneGeometry(w, h);
      const uv = geo.getAttribute('uv');
      for (let i = 0; i < uv.count; i++)
        uv.setXY(i, (index + 0.01 + uv.getX(i) * 0.98) / 4, 1 - uv.getY(i));
      const mesh = new Mesh(geo, this.materials['ValleyVisitors']);
      mesh.position.y = h / 2;
      parent.add(mesh);
      this.geometry.push(geo);
      this.root.add(parent);
    };
    person(this.climber, 1, 1.75, 2.05);
    person(this.seller, 0, 1.38, 1.88);
    const felt = new MeshStandardMaterial({ color: 0xd7af6e });
    const brim = new CylinderGeometry(0.39, 0.4, 0.042, 18),
      crown = new CylinderGeometry(0.16, 0.205, 0.19, 14);
    this.geometry.push(brim, crown);
    this.ownedMaterials.push(felt);
    const cap = new Mesh(crown, felt);
    cap.position.y = 0.1;
    this.hat.add(new Mesh(brim, felt), cap);
    this.seller.add(this.hat);
    this.hat.position.set(0.48, 1.2, 0.08);
    this.update(0, 0);
  }
  update(metres: number, time: number) {
    for (const [i, b] of this.balloons.entries()) {
      const g = b.group;
      g.visible = Math.abs(metres - b.distance) < 1750;
      if (!g.visible) continue;
      const p = this.course.place(
        b.distance + 13 * Math.sin(time * 0.035 + i),
        b.lateral + 12 * Math.sin(time * 0.047 + i * 1.3),
        this.point,
      );
      g.position.set(p.x, p.y + b.height + 1.6 * Math.sin(time * 0.23 + i), p.z);
      g.rotation.z = 0.035 * Math.sin(time * 0.24 + i);
      if (i === 3) this.pose.basketHeight = g.position.y;
    }
    this.climber.visible = Math.abs(metres - 8480) < 400;
    if (this.climber.visible) {
      const step = 9 + 6 * Math.sin(time * 0.1);
      const p = this.course.place(8542, 28 + step * 0.375, this.point);
      this.climber.position.set(
        p.x,
        p.y + step * (12.6 / 37) + 0.06 * Math.abs(Math.sin(time * 3.1)),
        p.z,
      );
      this.climber.rotation.y = p.heading - 1.05;
      this.pose.stairStep = this.climber.position.y;
    }
    this.seller.visible = Math.abs(metres - 17450) < 250;
    if (this.seller.visible) {
      const p = this.course.place(17459, 6.35, this.point);
      this.seller.position.set(p.x, p.y, p.z);
      this.seller.rotation.y = p.heading - 0.43;
      this.hat.position.y = 1.18 + 0.25 * Math.sin(time * 1.24);
      this.hat.rotation.z = 0.18 * Math.sin(time * 0.84);
      this.pose.hatLift = this.hat.position.y;
    }
  }
  frameView(metres: number, camera: Vector3, ahead: CoursePlace) {
    for (const [at, to, lane, lift] of views) {
      const gap = Math.abs(at - metres);
      if (gap > 50) continue;
      const r = this.course.place(metres, 0, this.point),
        p = this.course.place(to, lane, this.target);
      const w = Math.min(1, (50 - gap) / 23);
      aimAtLandmark(camera, ahead, r, p, w, lift, 2.35, 4.8, 18.8);
    }
  }
  report() {
    return this.pose;
  }
  dispose() {
    this.root.clear();
    for (const resource of new Set([
      ...this.geometry,
      ...this.ownedMaterials,
      ...Object.values(this.materials),
      ...this.maps,
    ]))
      resource.dispose();
  }
}
