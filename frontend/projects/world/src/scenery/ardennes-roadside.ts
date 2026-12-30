import { aimAtLandmark } from './road-view';
import {
  BoxGeometry,
  BufferAttribute,
  Color,
  type BufferGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  MirroredRepeatWrapping,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Course, CoursePlace } from './course';

const point = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
const surface = (cutout = false) =>
  new MeshBasicMaterial({ side: DoubleSide, alphaTest: cutout ? 0.46 : 0 });
const views = [
  [80, 119, -9, 5.7],
  [5430, 5445, 10.8, 1.11],
  [11640, 11661, 3.9, 1.25],
  [12570, 12594, 0.1, 1.1],
  [13390, 13422, 0.2, 8],
  [15560, 15576, 23, 0],
] as const;

export class ArdennesRoadside {
  readonly root = new Group();
  readonly materials = {
    ArdennesAsphalt: surface(),
    WalloonFrontages: surface(),
    LiegeCrowd: surface(true),
    ArdennesFoliage: surface(true),
    FanLettering: surface(true),
    RedouteBoards: surface(),
  };
  private readonly box = new BoxGeometry();
  private readonly oval = new SphereGeometry(1, 12, 8);
  private readonly colours = new Map<number, MeshBasicMaterial>();
  private readonly cow = new Group();
  private readonly head = new Group();
  private readonly car = new Group();
  private readonly bridge = new Group();
  private readonly flag = new Group();
  private readonly cloth = new PlaneGeometry(1.65, 1.14, 12, 3);
  private readonly p = point();
  private readonly target = point();
  private readonly readings = {
    redouteStation: 0,
    trainTravel: null as number | null,
    calfEar: null as number | null,
    mittWave: null as number | null,
    signTilt: null as number | null,
    flagWave: null as number | null,
    cowGraze: null as number | null,
    teamCarTravel: null as number | null,
  };
  static async load(course: Course) {
    const loader = new TextureLoader();
    const results = await Promise.allSettled(
      ['asphalt', 'materials', 'crowd', 'forest', 'paint', 'signs'].map((name) =>
        loader.loadAsync('courses/redoute-' + name + '.webp'),
      ),
    );
    const textures = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const failure = results.find((r) => r.status === 'rejected');
    if (failure) {
      for (const texture of textures) texture.dispose();
      throw failure.reason;
    }
    return new ArdennesRoadside(course, textures);
  }
  private colour(tint: number) {
    let material = this.colours.get(tint);
    if (!material) {
      material = new MeshBasicMaterial({ color: tint, side: DoubleSide });
      this.colours.set(tint, material);
    }
    return material;
  }
  // Batch the rigid geometry once per joint. The moving cloth and sign art keep their own UVs.
  private readonly rigid = new Map<Group, BufferGeometry[]>();
  private readonly batches: BufferGeometry[] = [];
  private readonly enamel = new MeshBasicMaterial({ vertexColors: true });
  private readonly rail = new Group();
  private readonly train = new Group();
  private readonly ear = new Group();
  private readonly camper = new Group();
  private readonly mitt = new Group();
  private readonly fan = new Group();
  private readonly sign = new Group();
  private readonly lettering = new PlaneGeometry(1.54, 0.68);
  private part(
    group: Group,
    tint: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    round = false,
    tilt = 0,
  ) {
    const part = (round ? this.oval : this.box)
      .clone()
      .scale(w, h, d)
      .rotateZ(tilt)
      .translate(x, y, z);
    const n = part.getAttribute('normal');
    const rgb = new Float32Array(n.count * 3);
    const base = new Color(tint);
    for (let i = 0; i < n.count; i++) {
      const shade = 0.81 + 0.19 * n.getY(i) - 0.08 * n.getX(i);
      rgb[3 * i] = base.r * shade;
      rgb[3 * i + 1] = base.g * shade;
      rgb[3 * i + 2] = base.b * shade;
    }
    part.setAttribute('color', new BufferAttribute(rgb, 3));
    if (!this.rigid.has(group)) this.rigid.set(group, []);
    this.rigid.get(group)!.push(part);
  }
  private batch() {
    for (const [group, pieces] of this.rigid) {
      const geometry = mergeGeometries(pieces)!;
      group.add(new Mesh(geometry, this.enamel));
      this.batches.push(geometry);
      for (const part of pieces) part.dispose();
    }
    this.rigid.clear();
  }
  private regional() {
    this.plant(this.rail, 259, 0, 11.67);
    this.rail.add(this.train);
    const glass = 0x203241;
    for (const x of [-15, 0, 15]) {
      this.part(this.train, 0xdbdfdf, x, 1.91, 0, 14.77, 2.98, 2.84);
      this.part(this.train, 0x9ca2a5, x, 3.45, 0, 13.96, 0.28, 2.54);
      this.part(this.train, 0x3a454b, x, 0.49, 0, 14.48, 0.56, 2.52);
      this.part(this.train, 0x899196, x + 1.4, 3.72, 0, 4.2, 0.32, 1.8);
      for (const s of [-1, 1]) {
        this.part(this.train, 0x135bba, x, 1.02, 1.43 * s, 14.66, 0.26, 0.055);
        for (let i = -3; i <= 3; i++)
          this.part(this.train, glass, x + 1.33 * i, 2.24, 1.43 * s, 1.22, 1.06, 0.06);
        for (const end of [-1, 1]) {
          const door = x + 5.73 * end;
          this.part(this.train, 0xf0451d, door, 1.72, s * 1.47, 1.62, 2.75, 0.06);
          for (const edge of [-1, 1])
            this.part(this.train, glass, door + 0.36 * edge, 2.23, s * 1.51, 0.52, 0.95, 0.05);
          for (const wheel of [-0.57, 0.57])
            this.part(
              this.train,
              0x252931,
              x + end * 5.5 + wheel,
              0.34,
              s * 1.07,
              0.34,
              0.34,
              0.18,
              true,
            );
        }
      }
    }
    for (const s of [-1, 1]) {
      this.part(this.train, 0x3f4445, s * 7.5, 1.95, 0, 0.36, 2.8, 2.68);
      this.part(this.train, 0xffcb1e, s * 22.4, 1.92, 0, 1.2, 2.99, 2.87);
      this.part(this.train, glass, s * 22.53, 2.42, 0, 1.09, 1.43, 2.94);
      this.part(this.train, 0xfff6ce, s * 22.88, 1.3, 0, 0.5, 0.38, 2.88);
      this.part(this.train, 0x3c4652, 1, 4.42 + 0.62 * s, 0, 2.6, 0.1, 0.13, false, s * 0.52);
    }
    this.part(this.train, 0x343c3b, 2.14, 5.69, 0, 0.26, 0.095, 2);
  }
  private cattle() {
    this.plant(this.cow, 5440, 8.9, -0.25);
    this.cow.rotation.y += 2.48;
    const milk = 0xedebdb,
      coal = 0x2c2b2b;
    const calf = new Group();
    this.cow.add(calf);
    // Keep the calf on the near side of the cow.
    calf.position.set(-3.42, 0, -5.6);
    calf.rotation.y -= 0.65;
    for (const animal of [this.cow, calf]) {
      this.part(animal, 0x485b31, 0, 0.018, 0, 0.645, 0.026, 1.23, true);
      this.part(animal, milk, 0, 1.08, 0, 0.51, 0.57, 1.16, true);
      this.part(animal, coal, 0, 1.24, 0.64, 0.48, 0.46, 0.52, true);
      this.part(animal, coal, 0, 1.16, -0.38, 0.54, 0.54, 0.4, true);
      for (const x of [-0.27, 0.27])
        for (const z of [-0.66, 0.69]) {
          this.part(animal, milk, x, 0.48, z, 0.164, 1.09, 0.17);
          this.part(animal, coal, x, 0.05, z, 0.18, 0.16, 0.21);
        }
      const face = animal === calf ? new Group() : this.head;
      face.position.set(0, 1.28, -0.78);
      animal.add(face);
      this.part(face, milk, 0, -0.04, -0.4, 0.307, 0.39, 0.58, true);
      this.part(face, 0xe4aca4, 0, -0.24, -0.88, 0.28, 0.185, 0.24, true);
      for (const s of [-1, 1]) {
        this.part(face, coal, s * 0.23, 0.04, -0.62, 0.067, 0.07, 0.07, true);
        this.part(face, 0x513837, s * 0.13, -0.21, -1.08, 0.048, 0.045, 0.04, true);
        const ear = animal === calf && s === 1 ? this.ear : new Group();
        ear.position.set(s * 0.22, 0.12, -0.36);
        face.add(ear);
        this.part(ear, coal, s * 0.14, 0.04, 0, 0.24, 0.107, 0.122, true);
        this.part(ear, 0xffbc16, s * 0.22, -0.04, -0.098, 0.11, 0.16, 0.038);
      }
    }
    calf.scale.setScalar(0.66);
  }
  private supporters() {
    this.plant(this.camper, 11649, 3.83, -0.22);
    this.plant(this.fan, 12581, 3.89, -0.22);
    for (const fan of [this.camper, this.fan]) {
      const jersey = fan === this.camper ? 0xf47719 : 0x388cc5;
      for (const s of [-1, 1]) {
        this.part(fan, 0x2b3949, s * 0.14, 0.46, 0, 0.185, 0.97, 0.23, false, s * 0.094);
        this.part(fan, 0x24282d, s * 0.19, 0.07, 0.066, 0.21, 0.136, 0.32);
        this.part(fan, 0xdf9d74, s * 0.342, 1.65, 0, 0.118, 0.73, 0.13, false, -s * 0.34);
        this.part(fan, jersey, s * 0.277, 1.48, 0, 0.197, 0.25, 0.22, false, -s * 0.34);
      }
      this.part(fan, jersey, 0, 1.17, 0, 0.296, 0.435, 0.206, true);
      this.part(fan, 0xe8af82, 0, 1.676, 0.01, 0.166, 0.199, 0.176, true);
      this.part(fan, 0x49372b, 0, 1.61, 0.114, 0.139, 0.034, 0.106, true);
      for (const side of [-1, 1]) {
        this.part(fan, 0x2f3741, side * 0.077, 1.708, 0.17, 0.074, 0.05, 0.03, true);
        this.part(fan, 0xde9c6b, side * 0.44, 1.98, 0.03, 0.105, 0.14, 0.09, true);
      }
      this.part(fan, 0xe7ede8, 0, 1.235, 0.204, 0.425, 0.09, 0.02);
      this.part(fan, jersey, 0, 1.834, 0.026, 0.183, 0.115, 0.199, true);
      this.part(fan, jersey, 0, 1.807, 0.201, 0.334, 0.04, 0.19);
    }
    this.camper.add(this.mitt);
    this.mitt.position.set(-0.43, 1.9, 0);
    const foam = 0xff6a0b;
    this.part(this.mitt, foam, 0, 0.27, 0.02, 0.28, 0.34, 0.12, true);
    this.part(this.mitt, foam, 0.273, 0.397, 0, 0.102, 0.212, 0.1, true, -0.68);
    for (let i = -2; i <= 1; i++)
      this.part(
        this.mitt,
        foam,
        0.128 * i + 0.06,
        0.635 - 0.041 * i * i,
        0,
        0.074,
        0.279,
        0.083,
        true,
        -0.13 * i,
      );
    this.part(this.mitt, 0xffecb5, 0, 0.241, 0.143, 0.321, 0.079, 0.01);
    this.fan.add(this.sign);
    this.sign.position.set(0, 2.23, 0.13);
    this.part(this.sign, 0xc29b61, 0, 0, 0, 1.89, 0.75, 0.09);
    this.part(this.sign, 0x483830, 0, 0.001, 0.045, 1.79, 0.65, 0.016);
    // Top-right tile of the road lettering atlas.
    const uv = this.lettering.getAttribute('uv');
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, 0.55 + 0.405 * uv.getX(i), 0.239 - 0.227 * uv.getY(i));
    const yell = new Mesh(this.lettering, this.materials.FanLettering);
    yell.position.z = 0.059;
    this.sign.add(yell);
  }
  private rack() {
    for (const z of [-0.59, 0.59]) {
      this.part(this.car, 0x222a2e, 0, 1.91, z, 2.73, 0.09, 0.075);
      for (const x of [-0.57, 0.57]) {
        for (let i = 0; i < 14; i++) {
          const a = (i * Math.PI) / 7;
          this.part(
            this.car,
            0x151e24,
            x + 0.355 * Math.sin(a),
            2.31 + 0.355 * Math.cos(a),
            z,
            0.172,
            0.044,
            0.043,
            false,
            -a,
          );
        }
        this.part(this.car, 0xffc324, x * 0.63, 2.57, z, 0.749, 0.054, 0.064, false, -x * 1.54);
      }
      this.part(this.car, 0xffc324, 0, 2.77, z, 0.68, 0.058, 0.063);
      this.part(this.car, 0xffc324, 0, 2.57, z, 0.069, 0.64, 0.065, false, -0.42);
      this.part(this.car, 0x282b2e, 0.189, 2.89, z, 0.31, 0.078, 0.086);
    }
  }
  private plant(group: Group, d: number, lane: number, up = 0) {
    const p = this.course.place(d, lane, this.p);
    group.position.set(p.x, p.y + up, p.z);
    group.rotation.y = p.heading;
    this.root.add(group);
  }
  private constructor(
    private readonly course: Course,
    private readonly textures: Texture[],
  ) {
    Object.values(this.materials).forEach((mat, i) => {
      const texture = textures[i]!;
      texture.flipY = false;
      texture.colorSpace = SRGBColorSpace;
      mat.map = texture;
    });
    textures[0]!.wrapS = textures[0]!.wrapT = MirroredRepeatWrapping;
    textures[0]!.anisotropy = 4;
    this.plant(this.flag, 12582, -4.3);
    this.part(this.flag, 0x797974, 0, 1.8, 0, 0.052, 3.7, 0.052);
    this.cloth.translate(0.825, 3.06, 0);
    // Each row uses a separate group so the three sewn bands stay aligned as the cloth bends.
    this.cloth.clearGroups();
    for (let row = 0; row < 3; row++)
      for (let band = 0; band < 3; band++) this.cloth.addGroup((row * 12 + band * 4) * 6, 24, band);
    this.flag.add(
      new Mesh(
        this.cloth,
        [0x242421, 0xe9c948, 0xc7403e].map((c) => this.colour(c)),
      ),
    );
    this.regional();
    this.cattle();
    this.supporters();
    this.plant(this.bridge, 13413, 0, 14.7);
    this.bridge.add(this.car);
    this.car.position.z = 4.89;
    this.part(this.car, 0xb13932, 0, 0.74, 0, 4.5, 0.76, 1.82);
    this.part(this.car, 0x233d4d, -0.15, 1.38, 0, 2.81, 0.67, 1.62);
    for (const s of [-1, 1]) {
      this.part(this.car, 0xf3eee6, -0.18, 1.09, 0.929 * s, 3.94, 0.179, 0.06);
      this.part(this.car, 0x2f353a, 0.22, 1.397, 0.828 * s, 0.116, 0.64, 0.08);
      this.part(this.car, 0xeddab0, 2.19, 0.891, 0.777 * s, 0.145, 0.29, 0.352);
      this.part(this.car, 0xe43f17, -2.19, 0.84, 0.778 * s, 0.139, 0.244, 0.305);
      this.part(this.car, 0x383d42, 1.399, 1.413, 0.712 * s, 0.115, 0.777, 0.18, false, 0.654);
      this.part(this.car, 0xffffff, -1.512, 1.38, 0.791 * s, 0.119, 0.715, 0.12);
      for (const x of [-1.46, 1.42])
        this.part(this.car, 0xf0e4c7, x, 0.431, 1.002 * s, 0.214, 0.214, 0.026, true);
    }
    this.part(this.car, 0xe9e9dc, 0, 1.76, 0, 2.65, 0.12, 1.67);
    for (const x of [-1.46, 1.42])
      for (const z of [-0.89, 0.89])
        this.part(this.car, 0x2c3031, x, 0.43, z, 0.41, 0.41, 0.12, true);
    this.rack();
    this.batch();
  }
  update(metres: number, time: number) {
    this.readings.redouteStation = metres;
    this.rail.visible = Math.abs(metres - 259) < 310;
    this.camper.visible = Math.abs(metres - 11649) < 150;
    this.fan.visible = Math.abs(metres - 12581) < 150;
    this.readings.trainTravel =
      this.readings.mittWave =
      this.readings.signTilt =
      this.readings.calfEar =
        null;
    if (this.rail.visible) {
      // Traverse once per 30 s. Both endpoints are hidden past the wooded abutments.
      this.train.position.x = 5.6 * ((time + 14) % 30) - 84;
      this.readings.trainTravel = this.train.position.x;
    }
    if (this.camper.visible) {
      this.mitt.rotation.z = 0.31 + 0.57 * Math.sin(time * 4.9);
      this.readings.mittWave = this.mitt.rotation.z;
    }
    if (this.fan.visible) {
      this.sign.rotation.z = 0.14 * Math.sin(time * 2.16);
      this.readings.signTilt = this.sign.rotation.z;
    }
    this.flag.visible = Math.abs(metres - 12582) < 180;
    this.cow.visible = Math.abs(metres - 5444) < 150;
    this.bridge.visible = Math.abs(metres - 13413) < 250;
    this.readings.flagWave = this.readings.cowGraze = this.readings.teamCarTravel = null;
    if (this.flag.visible) {
      const p = this.cloth.getAttribute('position');
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i);
        p.setZ(i, x * (0.12 * Math.sin(x * 4 - time * 3) + 0.041 * Math.sin(x * 8 - time * 4)));
      }
      p.needsUpdate = true;
      this.readings.flagWave = p.getZ(8);
    }
    if (this.cow.visible) {
      this.ear.rotation.z = 0.31 * Math.sin(time * 4.7) + 0.09 * Math.cos(time * 2.9);
      this.readings.calfEar = this.ear.rotation.z;
      this.head.rotation.x = -0.67 + 0.54 * Math.sin(time * 0.66);
      this.readings.cowGraze = this.head.rotation.x;
    }
    if (this.bridge.visible) {
      this.car.position.x = 7.7 * ((time + 18) % 19) - 73;
      this.readings.teamCarTravel = this.car.position.x;
    }
  }
  sightline(metres: number, camera: Vector3, ahead: CoursePlace) {
    const view = views.find((v) => Math.abs(metres - v[0]) < 55);
    if (!view) return;
    const u = Math.min(1, (55 - Math.abs(metres - view[0])) / 44);
    const f = u * u * (3 - 2 * u);
    const r = this.course.place(metres, 0, this.p),
      t = this.course.place(metres + view[1] - view[0], view[2], this.target);
    const summit = view[0] === 15560;
    const eye = summit ? 5.37 : 1.95;
    if (summit) {
      t.y = r.y - 8.95;
    }
    aimAtLandmark(camera, ahead, r, t, f, view[3], eye, 5, 19);
  }
  report() {
    return this.readings;
  }
  dispose() {
    this.root.clear();
    for (const item of [
      this.box,
      this.oval,
      this.cloth,
      this.lettering,
      this.enamel,
      ...this.batches,
      ...this.colours.values(),
      ...Object.values(this.materials),
      ...this.textures,
    ])
      item.dispose();
  }
}
