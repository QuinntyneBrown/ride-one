import { aimAtLandmark } from './road-view';
import {
  BoxGeometry,
  DoubleSide,
  InstancedMesh,
  Color,
  CylinderGeometry,
  Object3D,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
} from 'three/webgpu';
import type { BufferGeometry, Texture, Vector3 } from 'three/webgpu';
import { color, mix, positionWorld, sin, smoothstep, texture, uniform, uv } from 'three/tsl';
import type { Course, CoursePlace } from './course';
const place = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
const views = [
  [140, 175, -1, 2],
  [5180, 5196, -5.94, 3.96],
  [10350, 10372, -13.72, 8.85],
  [14820, 14836, -5.48, 3.05],
  [20140, 20163, -8.23, 3.15],
  [26410, 26445, -54, -2.7],
] as const;

export class ValparaisoCerros {
  readonly root = new Group();
  readonly materials: Record<string, MeshBasicMaterial | MeshBasicNodeMaterial>;
  private readonly geometries: BufferGeometry[] = [];
  private readonly parts: InstancedMesh[] = [];
  private readonly paints: MeshBasicMaterial[] = [];
  private readonly cars = [new Group(), new Group()];
  private readonly trolley = new Group();
  private readonly dog = new Group();
  private readonly time = uniform(0);
  private readonly point = place();
  private readonly target = place();
  private readonly poses = {
    ascensorClimb: null as number | null,
    trolleyTravel: null as number | null,
    dogTravel: null as number | null,
  };
  static async load(course: Course, low: boolean) {
    const loader = new TextureLoader();
    const result = await Promise.allSettled(
      ['houses', 'murals', 'harbour', 'people', 'cobbles'].map((k) =>
        loader.loadAsync('courses/valparaiso-' + k + '.webp'),
      ),
    );
    const maps = result.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    try {
      const e = result.find((r) => r.status === 'rejected');
      if (e) throw e.reason;
      return new ValparaisoCerros(course, maps, low);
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
    const [homes, mural, sea, people, cobbles] = maps;
    for (const m of maps) {
      m.flipY = false;
      m.colorSpace = SRGBColorSpace;
      m.anisotropy = low ? 2 : 4;
    }
    cobbles!.wrapS = cobbles!.wrapT = RepeatWrapping;
    const xz = positionWorld.xz;
    const paving = new MeshBasicNodeMaterial({ side: DoubleSide });
    paving.colorNode = mix(texture(cobbles!, xz.mul(0.24)).rgb, color(0xc3a48c), 0.32).mul(
      smoothstep(2.64, 3.65, uv().x).mul(0.32).add(0.68),
    );
    const road = new MeshBasicNodeMaterial({ side: DoubleSide });
    road.colorNode = texture(cobbles!, xz.mul(0.51)).rgb.mul(
      smoothstep(1.29, 2.68, uv().x.abs()).mul(-0.34).add(0.96),
    );
    // The strip after the three mural panels carries whitewash for the piano risers.
    const paint = new MeshBasicNodeMaterial({ side: DoubleSide });
    paint.colorNode = mix(
      texture(mural!, uv()).rgb,
      mix(color(0xfff9ee), texture(cobbles!, xz).rgb, 0.08),
      smoothstep(1, 1.001, uv().x),
    );
    const sky = new MeshBasicNodeMaterial({ side: DoubleSide, fog: false });
    const localMist = smoothstep(0.23, 0.71, uv().y.oneMinus()).mul(
      sin(uv().x.mul(13).add(this.time.mul(0.028)))
        .mul(0.06)
        .add(0.12),
    );
    const harbour = mix(texture(sea!, uv()).rgb, color(0xe6c8bd), localMist);
    const air = mix(harbour, color(0x77a5d5), smoothstep(0.89, 1.58, uv().y.oneMinus()));
    // The quay and the panorama share a material. Only the water uses the second UV strip.
    const ripple = sin(
      positionWorld.x
        .mul(2.1)
        .add(this.time)
        .add(sin(positionWorld.z.mul(1.4))),
    );
    const water = mix(
      color(0x2e6381),
      color(0x7eacca),
      ripple
        .mul(0.17)
        .add(0.51)
        .add(sin(positionWorld.z.mul(3.8).add(this.time)).mul(0.16)),
    );
    sky.colorNode = mix(air, water, smoothstep(1.04, 1.94, uv().x));
    const cut = (map: Texture) => new MeshBasicMaterial({ map, side: DoubleSide, alphaTest: 0.47 });
    this.materials = {
      CerroCobbles: road,
      CerroPaving: paving,
      CerroHouses: cut(homes!),
      CerroMurals: paint,
      CerroNeighbours: cut(people!),
      PuertoPacifico: sky,
    };
    const plate = (map: Texture, w: number, h: number, col = 0, count = 1) => {
      const geometry = new PlaneGeometry(w, h);
      this.geometries.push(geometry);
      const coords = geometry.getAttribute('uv');
      for (let n = 0; n < coords.count; n++) {
        coords.setX(n, (col + 0.001 + 0.998 * coords.getX(n)) / count);
        coords.setY(n, 1 - coords.getY(n));
      }
      const mat = cut(map);
      this.paints.push(mat);
      return new Mesh(geometry, mat);
    };
    // Build each moving assembly once. Keep the glazing and ironwork in the same
    // draw as the body, even when the camera is close enough to see behind it.
    const box = new BoxGeometry();
    const wheel = new CylinderGeometry(0.5, 0.5, 1, 16);
    const finish = new MeshBasicMaterial();
    this.paints.push(finish);
    this.geometries.push(box, wheel);
    const piece = new Object3D();
    const tint = new Color();
    const group = (parent: Group, geometry: BufferGeometry, capacity: number) => {
      const parts = new InstancedMesh(geometry, finish, capacity);
      parts.count = 0;
      this.parts.push(parts);
      parent.add(parts);
      return (
        x: number,
        y: number,
        z: number,
        w: number,
        h: number,
        l: number,
        c: number,
        rx = 0,
        rz = 0,
      ) => {
        piece.position.set(x, y, z);
        piece.scale.set(w, h, l);
        piece.rotation.set(rx, 0, rz);
        piece.updateMatrix();
        parts.setMatrixAt(parts.count, piece.matrix);
        parts.setColorAt(parts.count++, tint.setHex(c));
      };
    };
    const green = 0x18744c,
      red = 0xc2343b,
      black = 0x18252c,
      glass = 0x29424e,
      ivory = 0xffedc3,
      silver = 0xb7c1c6;
    for (const car of this.cars) {
      const add = group(car, box, 80);
      // Origin is the centre of the inclined undercarriage, with local +Z downhill.
      add(0, 1.32, 0, 2.54, 0.19, 2.5, black);
      add(0, 1.98, 0, 2.44, 1.16, 2.39, red);
      add(0, 2.3, 0.01, 2.45, 0.28, 2.41, green);
      add(0, 2.11, 0.01, 2.46, 0.15, 2.42, ivory);
      add(0, 3, 0, 2.42, 1.22, 2.35, glass);
      for (const side of [-1, 1]) {
        const x = side * 1.237;
        add(side * 0.83, 0, 0, 0.14, 0.17, 3.29, black, Math.atan(0.91));
        add(side * 0.83, 0.18, 1.08, 0.15, 2.19, 0.17, black);
        add(side * 0.83, 0.64, 0.54, 0.16, 1.93, 0.14, black, -0.59);
        add(x, 1.96, 0, 0.073, 1.1, 2.46, red);
        add(x, 2.26, 0.78, 0.102, 0.53, 0.92, green);
        add(x, 2, 0.77, 0.11, 0.18, 0.94, ivory);
        for (let j = 0; j < 12; j++) {
          const a = j / 12;
          add(x, 2.43 - a * 0.41, -0.44 + 0.8 * a, 0.12, 0.18 + a * 0.8, 0.087, green);
        }
        add(x, 2.25, -0.08, 0.13, 0.18, 1.03, ivory, 0.735);
        for (const z of [-1.19, -0.41, 0.41, 1.19]) {
          add(x, 3.03, z, 0.09, 1.28, 0.07, z < -0.43 ? red : green);
          add(z, 3.03, side * 1.19, 0.07, 1.28, 0.093, green);
        }
        add(x, 2.48, 0, 0.085, 0.08, 2.47, ivory);
        add(0, 2.48, side * 1.205, 2.44, 0.08, 0.074, ivory);
      }
      add(0, 3.67, 0, 2.69, 0.14, 2.63, black);
      add(0, 3.81, -0.875, 2.6, 0.18, 0.85, red);
      add(0, 3.81, -0.33, 2.6, 0.18, 0.24, ivory);
      add(0, 3.81, 0.55, 2.6, 0.18, 1.52, green);
      this.root.add(car);
    }
    const bus = group(this.trolley, box, 96);
    const round = group(this.trolley, wheel, 20);
    bus(0, 0.012, 0, 2.25, 0.018, 10.6, 0x413637);
    bus(0, 0.96, 0, 2.43, 1.13, 11.56, green);
    bus(0, 1.68, 0, 2.43, 0.32, 11.55, ivory);
    bus(0, 2.28, 0, 2.4, 1.05, 11.49, glass);
    bus(0, 2.83, 0, 2.45, 0.18, 11.51, ivory);
    bus(0, 3, 0, 2.32, 0.23, 11.34, silver);
    bus(0, 3.15, 0, 1.91, 0.12, 10.78, silver);
    bus(0, 3.24, -1, 1.63, 0.2, 2.02, black);
    bus(0, 2.92, 5.79, 1.76, 0.33, 0.15, black);
    bus(0, 2.92, 5.876, 1.62, 0.211, 0.035, ivory);
    for (const s of [-1, 1]) {
      bus(0, 2.29, s * 5.76, 0.084, 0.98, 0.09, black);
      bus(0, 0.51, s * 5.81, 2.43, 0.144, 0.14, silver);
      bus(s * 1.215, 0.84, 0, 0.05, 0.07, 11.41, silver);
      bus(s * 1.35, 2.5, 5.58, 0.16, 0.43, 0.15, black);
      bus(s * 1.28, 2.68, 5.58, 0.22, 0.06, 0.12, silver);
      round(s * 0.89, 1.55, 5.82, 0.27, 0.111, 0.27, silver, Math.PI / 2);
      round(s * 0.89, 1.55, 5.887, 0.197, 0.04, 0.197, ivory, Math.PI / 2);
      for (let j = 0; j <= 12; j++) {
        bus(s * 1.197, 2.28, j * 0.948 - 5.69, 0.076, 1, 0.079, ivory);
      }
      for (const z of [-3.44, 3.36]) {
        round(s * 1.18, 0.528, z, 1.053, 0.36, 1.053, black, 0, Math.PI / 2);
        round(s * 1.38, 0.528, z, 0.61, 0.08, 0.61, silver, 0, Math.PI / 2);
        round(s * 1.43, 0.528, z, 0.34, 0.07, 0.34, black, 0, Math.PI / 2);
        round(s * 1.47, 0.528, z, 0.18, 0.052, 0.18, silver, 0, Math.PI / 2);
      }
      // Match the two 5.6 m contacts in the square. The poles trail behind the cab.
      const rise = 5.6 - 0.17 - 3.34;
      bus(
        s * 0.42,
        3.34 + rise * 0.5,
        -3.64,
        0.054,
        Math.hypot(5.62, rise),
        0.054,
        black,
        -Math.atan2(5.62, rise),
      );
    }
    for (const z of [-2.04, 4.85]) {
      bus(1.24, 1.56, z, 0.088, 2.39, 1.34, ivory);
      for (let i = 0; i < 4; i++) {
        bus(1.297, 2.19, z - 0.47 + i * 0.31, 0.05, 0.91, 0.23, glass);
        bus(1.297, 1.01, z - 0.47 + i * 0.31, 0.05, 1.32, 0.28, green);
        bus(1.327, 1.05, z - 0.47 + i * 0.31, 0.026, 0.79, 0.195, glass);
      }
    }
    this.root.add(this.trolley);
    const dog = plate(people!, 1.25, 0.82, 2, 4);
    dog.position.y = 0.41;
    this.dog.add(dog);
    this.root.add(this.dog);
    this.update(0, 0);
  }
  update(metres: number, t: number) {
    this.time.value = t;
    const p = this.course.place(10360, -14.4, this.point),
      dx = -Math.sin(p.heading),
      dz = -Math.cos(p.heading);
    for (const [i, car] of this.cars.entries()) {
      car.visible = Math.abs(metres - 10360) < 435;
      if (!car.visible) continue;
      const u = 10.5 + (i === 0 ? 1 : -1) * 8.63 * Math.cos(t * 0.093),
        v = i === 0 ? -1.55 : 1.55;
      car.position.set(p.x + u * dx + v * dz, p.y + u * 0.91 + 0.57, p.z + u * dz - v * dx);
      car.rotation.y = p.heading;
      if (i === 0) this.poses.ascensorClimb = car.position.y;
    }
    this.trolley.visible = Math.abs(metres - 20140) < 450;
    if (this.trolley.visible) {
      const bus = this.course.place(20156, -6.6, this.point);
      const travel = 6.15 * Math.cos(t * 0.097);
      this.trolley.position.set(
        bus.x - travel * Math.sin(bus.heading),
        bus.y + 0.17,
        bus.z - travel * Math.cos(bus.heading),
      );
      this.trolley.rotation.y = bus.heading;
      this.poses.trolleyTravel = travel;
    }
    this.dog.visible = Math.abs(metres - 14820) < 270;
    if (this.dog.visible) {
      const animal = this.course.place(14826 + 2.27 * Math.sin(t * 0.32), -3.15, this.point);
      this.dog.position.set(
        animal.x,
        animal.y + 0.046 + 0.065 * Math.abs(Math.sin(t * 4.2)),
        animal.z,
      );
      this.dog.rotation.y = animal.heading + 0.48 + 0.33 * Math.sin(t * 0.32);
      this.poses.dogTravel = animal.x + animal.z;
    }
  }
  frameView(metres: number, camera: Vector3, ahead: CoursePlace) {
    for (const [at, to, lane, lift] of views) {
      const gap = Math.abs(at - metres);
      if (gap > 48) continue;
      const r = this.course.place(metres, 0, this.point),
        p = this.course.place(to, lane, this.target),
        w = Math.min(1, (48 - gap) / 24) * Math.max(0, Math.min(1, (at + 9 - metres) / 9));
      aimAtLandmark(camera, ahead, r, p, w, lift, at === 26410 ? 5.22 : 2.46, 4.9, 18.9);
    }
  }
  report() {
    return this.poses;
  }
  dispose() {
    this.root.clear();
    for (const part of this.parts) part.dispose();
    for (const m of [
      ...this.maps,
      ...this.geometries,
      ...this.paints,
      ...Object.values(this.materials),
    ])
      m.dispose();
  }
}
