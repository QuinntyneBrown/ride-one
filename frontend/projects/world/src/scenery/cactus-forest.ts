import { mergeStaticGroup } from './world-kit';
import { aimAtLandmark } from './road-view';
import {
  BackSide,
  BoxGeometry,
  BufferGeometry,
  Float32BufferAttribute,
  Color,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  MeshStandardMaterial,
  RepeatWrapping,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import { mix, positionLocal, uniform, uv, vec3 } from 'three/tsl';
import type { Course, CoursePlace } from './course';
const point = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
const surface = (mask = false) =>
  new MeshBasicMaterial({ side: DoubleSide, alphaTest: mask ? 0.48 : 0 });
const views = [
  [80, 98, 5.35, 1.8],
  [1210, 1228, 3.2, 5.1],
  [2680, 2702, 1.5, 1.5],
  [4810, 4830, 3.2, 3.3],
  [7320, 7338, 9.5, 2.75],
  [9740, 9770, -6.5, 4.4],
] as const;

export class CactusForest {
  readonly root = new Group();
  readonly materials = {
    ForestDrivePavement: surface(),
    BajadaFlora: new MeshBasicMaterial({
      side: DoubleSide,
      alphaTest: 0.44,
      vertexColors: true,
      toneMapped: false,
    }),
    Dapple: new MeshBasicNodeMaterial({
      side: DoubleSide,
      transparent: true,
      depthWrite: false,
      color: 0x281a33,
    }),
    ParkBoards: surface(true),
    RinconMountains: new MeshBasicMaterial({
      side: DoubleSide,
      vertexColors: true,
      fog: false,
      toneMapped: false,
    }),
    SonoranBajada: new MeshBasicMaterial({ side: DoubleSide, vertexColors: true }),
  };
  private readonly day = uniform(0);
  readonly sky = {
    material: new MeshBasicNodeMaterial({
      side: BackSide,
      fog: false,
      depthWrite: false,
      toneMapped: false,
    }),
    at: (seconds: number) => {
      this.day.value = Math.max(0, Math.min(1, (seconds - 160) / 780));
    },
  };
  private readonly station = point();
  private readonly target = point();
  private readonly body = new SphereGeometry(1, 8, 5);
  private readonly box = new BoxGeometry();
  private readonly runner = new Group();
  private readonly quail = new Group();
  private readonly hawk = new Group();
  private readonly hawkHead = new Group();
  private readonly balloon = new Group();
  private readonly woodpecker = new Group();
  private readonly woodpeckerHead = new Group();
  private readonly hen = new Group();
  private readonly runnerLegs = [new Group(), new Group()];
  private readonly maleLegs = [new Group(), new Group()];
  private readonly femaleLegs = [new Group(), new Group()];
  private readonly colours = new Map<number, MeshStandardMaterial>();
  private readonly solid = new MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  private readonly extras: { dispose(): void }[] = [];
  private readonly basketHeight: number;
  private readonly readings = {
    saguaroStation: 0,
    roadrunnerStride: null as number | null,
    quailStep: null as number | null,
    hawkTurn: null as number | null,
    balloonHeight: null as number | null,
    woodpeckerPitch: null as number | null,
  };
  static async load(course: Course) {
    const loader = new TextureLoader();
    const results = await Promise.allSettled(
      ['pavement', 'plants', 'boards', 'gravel'].map((k) =>
        loader.loadAsync('courses/saguaro-' + k + '.webp'),
      ),
    );
    const textures = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const failure = results.find((r) => r.status === 'rejected');
    if (failure) {
      for (const t of textures) t.dispose();
      throw failure.reason;
    }
    return new CactusForest(course, textures);
  }
  private place(g: Group, d: number, lane: number, up: number) {
    const p = this.course.place(d, lane, this.station);
    g.position.set(p.x, p.y + up, p.z);
    g.rotation.y = p.heading;
  }
  private part(
    g: Group,
    tint: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    round = true,
  ) {
    let c = this.colours.get(tint);
    if (!c) {
      c = new MeshStandardMaterial({ color: tint, roughness: 0.85 });
      this.colours.set(tint, c);
    }
    const m = new Mesh(round ? this.body : this.box, c);
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    g.add(m);
    return m;
  }
  private constructor(
    private readonly course: Course,
    private readonly textures: Texture[],
  ) {
    [
      this.materials.ForestDrivePavement,
      this.materials.BajadaFlora,
      this.materials.ParkBoards,
    ].forEach((m, i) => {
      const t = textures[i]!;
      t.colorSpace = SRGBColorSpace;
      t.flipY = false;
      m.map = t;
    });
    const gravel = textures[3]!;
    gravel.colorSpace = SRGBColorSpace;
    gravel.wrapS = gravel.wrapT = RepeatWrapping;
    gravel.anisotropy = 2;
    this.materials.SonoranBajada.map = gravel;
    textures[0]!.wrapS = textures[0]!.wrapT = RepeatWrapping;
    textures[0]!.anisotropy = 4;
    const shade = uv().sub(0.5).abs();
    this.materials.Dapple.opacityNode = shade.x
      .smoothstep(0.28, 0.5)
      .oneMinus()
      .mul(shade.y.smoothstep(0.38, 0.5).oneMinus())
      .mul(0.41);
    const direction = positionLocal.normalize(),
      elevation = direction.y.max(0);
    const c = (hex: number) => {
      const h = new Color(hex);
      return vec3(h.r, h.g, h.b);
    };
    const dawn = mix(
      mix(c(0xffce6a), c(0xf77250), elevation.smoothstep(0.06, 0.2)),
      c(0x305ba9),
      elevation.smoothstep(0.14, 0.46),
    );
    const blue = mix(c(0xffda8b), c(0x2762ae), elevation.smoothstep(0, 0.55));
    const [x, y, z] = course.file.sun;
    const glow = direction
      .dot(vec3(x, y, z))
      .max(0)
      .pow(22)
      .mul(0.75);
    this.sky.material.colorNode = mix(dawn, blue, this.day).add(c(0xffc57a).mul(glow));

    this.buildRunner();
    this.buildQuail(this.quail, this.maleLegs, true);
    this.buildQuail(this.hen, this.femaleLegs, false);
    const contact = new MeshBasicMaterial({
      color: 0x21152c,
      opacity: 0.38,
      transparent: true,
      depthWrite: false,
    });
    this.extras.push(contact);
    for (const bird of [this.runner, this.quail, this.hen]) {
      const shadow = new Mesh(this.body, contact);
      shadow.scale.set(bird === this.runner ? 0.315 : 0.168, 0.009, 0.083);
      shadow.position.set(-0.04, 0.014, 0.02);
      bird.add(shadow);
    }
    this.buildHawk();
    this.buildWoodpecker();
    this.basketHeight = this.buildBalloon();
    this.root.add(this.runner, this.quail, this.hen, this.hawk, this.woodpecker, this.balloon);
  }
  private batch(group: Group, joints: Group[] = []) {
    mergeStaticGroup(group, this.extras, new Set(joints), this.solid);
    for (const joint of joints) mergeStaticGroup(joint, this.extras, undefined, this.solid);
  }
  private legs(parent: Group, legs: Group[], x: number, length: number) {
    for (const [i, leg] of legs.entries()) {
      parent.add(leg);
      leg.position.set(x, length, 0.04 * (i ? 1 : -1));
      this.part(leg, 0x6d5445, -0.009, -length * 0.26, 0, 0.014, length * 0.29, 0.014).rotation.z =
        -0.31;
      this.part(leg, 0x84694a, 0.002, -length * 0.71, 0, 0.011, length * 0.31, 0.011).rotation.z =
        0.36;
      this.part(leg, 0x775c43, 0.037, -length, 0, 0.048, 0.012, 0.017);
    }
  }
  private buildRunner() {
    const bird = this.runner;
    // The outstretched neck and long, almost horizontal tail balance the running stride.
    this.legs(bird, this.runnerLegs, -0.032, 0.172);
    this.part(bird, 0xebcc9d, 0, 0.221, 0, 0.187, 0.095, 0.077);
    this.part(bird, 0x764432, 0.152, 0.291, 0, 0.118, 0.077, 0.06).rotation.z = 0.68;
    this.part(bird, 0xedc895, 0.186, 0.281, 0, 0.085, 0.044, 0.057).rotation.z = 0.87;
    this.part(bird, 0x392931, 0.25, 0.375, 0, 0.088, 0.067, 0.066);
    this.part(bird, 0x312434, 0.19, 0.438, 0, 0.088, 0.027, 0.038).rotation.z = -0.36;
    this.part(bird, 0x2f2330, 0.345, 0.365, 0, 0.083, 0.021, 0.027).rotation.z = -0.11;
    this.part(bird, 0x47313a, -0.275, 0.248, 0, 0.25, 0.029, 0.055).rotation.z = -0.105;
    this.part(bird, 0xfff3cb, -0.505, 0.273, 0, 0.03, 0.024, 0.034);
    for (const side of [-1, 1]) {
      this.part(bird, 0xf26b23, 0.22, 0.389, 0.062 * side, 0.035, 0.019, 0.012);
      this.part(bird, 0x65afe1, 0.246, 0.39, 0.065 * side, 0.025, 0.013, 0.011);
      this.part(bird, 0x191524, 0.27, 0.39, 0.065 * side, 0.016, 0.016, 0.01);
      this.part(bird, 0x5c4232, -0.035, 0.25, 0.061 * side, 0.16, 0.058, 0.03).rotation.z = 0.07;
      for (let i = 0; i < 5; i++) {
        this.part(
          bird,
          0xffeda6,
          -0.123 + 0.045 * i,
          0.24 + 0.004 * i,
          0.088 * side,
          0.011,
          0.029,
          0.008,
        ).rotation.z = -0.42;
      }
    }
    this.batch(bird, this.runnerLegs);
  }
  private buildQuail(bird: Group, legs: Group[], male: boolean) {
    const face = male ? 0x251c2b : 0x986f50;
    this.legs(bird, legs, -0.016, 0.091);
    this.part(bird, 0xb4ada0, 0, 0.177, 0, 0.148, 0.12, 0.098);
    this.part(bird, 0x60535b, -0.131, 0.199, 0, 0.104, 0.036, 0.056).rotation.z = 0.19;
    this.part(bird, face, 0.104, 0.283, 0, 0.071, 0.069, 0.066);
    this.part(bird, 0x1a1420, 0.176, 0.284, 0, 0.036, 0.017, 0.022);
    this.part(bird, male ? 0xb34917 : 0xba9364, 0.095, 0.337, 0, 0.069, 0.03, 0.052);
    this.part(bird, 0x31222a, 0.12, 0.378, 0, 0.009, 0.051, 0.008).rotation.z = -0.53;
    this.part(bird, 0x1c1419, 0.156, 0.409, 0, 0.023, 0.033, 0.019).rotation.z = 0.63;
    for (const side of [-1, 1]) {
      this.part(bird, 0x743f2a, -0.032, 0.19, 0.078 * side, 0.096, 0.071, 0.035);
      this.part(
        bird,
        male ? 0xffecd9 : 0xd5ad81,
        0.095,
        0.28,
        0.056 * side,
        0.012,
        0.06,
        0.011,
      ).rotation.z = 0.48;
      this.part(bird, 0xd9be82, 0.128, 0.306, 0.058 * side, 0.013, 0.012, 0.009);
      this.part(bird, 0x140c10, 0.13, 0.307, 0.065 * side, 0.008, 0.009, 0.007);
      for (let i = 0; i < 3; i++)
        this.part(
          bird,
          0xffdbb2,
          -0.068 + 0.036 * i,
          0.18,
          0.111 * side,
          0.008,
          0.039,
          0.007,
        ).rotation.z = -0.47;
    }
    bird.scale.setScalar(male ? 1.32 : 1.16);
    this.batch(bird, legs);
  }
  private buildHawk() {
    const bird = this.hawk,
      head = this.hawkHead;
    this.place(bird, 1224, 6.1, 6.5);
    bird.rotation.y += 0.56;
    bird.scale.setScalar(1.24);
    this.part(bird, 0x432630, 0, 0.273, 0, 0.16, 0.223, 0.13).rotation.z = 0.24;
    this.part(bird, 0x23182c, 0.176, 0.14, 0, 0.198, 0.051, 0.071).rotation.z = -0.47;
    this.part(bird, 0xfff2d7, 0.341, 0.058, 0, 0.04, 0.042, 0.064).rotation.z = -0.47;
    head.position.set(-0.074, 0.452, 0);
    bird.add(head);
    this.part(head, 0x3c2028, 0, 0.01, 0, 0.116, 0.103, 0.102);
    this.part(head, 0xffc22e, -0.105, 0, 0, 0.052, 0.03, 0.04);
    this.part(head, 0x281923, -0.146, -0.02, 0, 0.022, 0.043, 0.03).rotation.z = 0.24;
    for (const side of [-1, 1]) {
      this.part(head, 0xffbf29, -0.045, 0.033, 0.088 * side, 0.019, 0.018, 0.012);
      this.part(head, 0x0a0810, -0.05, 0.035, 0.096 * side, 0.011, 0.012, 0.008);
      this.part(bird, 0x4b272b, 0.045, 0.267, 0.105 * side, 0.114, 0.207, 0.058).rotation.z = 0.61;
      this.part(bird, 0xaf411a, -0.004, 0.334, 0.141 * side, 0.085, 0.107, 0.034).rotation.z = 0.62;
      this.part(bird, 0xffac15, -0.031, 0.069, 0.066 * side, 0.026, 0.074, 0.021);
      this.part(bird, 0xed9322, -0.065, 0.019, 0.066 * side, 0.066, 0.029, 0.03);
    }
    this.batch(bird, [head]);
  }
  private buildWoodpecker() {
    const nest = this.woodpecker,
      head = this.woodpeckerHead;
    this.place(nest, 4816, 4.7, 2.42);
    nest.rotation.y += 0.48;
    this.part(nest, 0x8e5623, -0.376, 0.114, 0, 0.034, 0.108, 0.092);
    this.part(nest, 0x171017, -0.397, 0.114, 0, 0.029, 0.08, 0.065);
    this.part(nest, 0x2e2131, -0.484, -0.21, 0, 0.03, 0.142, 0.035).rotation.z = 0.46;
    this.part(nest, 0xe4b279, -0.512, -0.051, 0, 0.081, 0.151, 0.072).rotation.z = 0.25;
    for (const side of [-1, 1]) {
      this.part(nest, 0x161427, -0.554, -0.063, 0.051 * side, 0.056, 0.113, 0.038).rotation.z =
        0.22;
      for (let i = 0; i < 5; i++)
        this.part(
          nest,
          0xfff6e3,
          -0.542 - 0.007 * i,
          -0.133 + 0.035 * i,
          0.084 * side,
          0.048,
          0.009,
          0.008,
        ).rotation.z = 0.2;
      this.part(nest, 0x655553, -0.414, -0.112, 0.041 * side, 0.056, 0.015, 0.011);
      this.part(head, 0x231427, 0.033, 0.013, 0.062 * side, 0.014, 0.014, 0.009);
    }
    head.position.set(-0.56, 0.103, 0);
    nest.add(head);
    this.part(head, 0xe4b37a, 0, 0, 0, 0.074, 0.072, 0.069);
    this.part(head, 0xff1617, -0.011, 0.059, 0, 0.054, 0.024, 0.045);
    this.part(head, 0x241620, 0.105, 0.008, 0, 0.053, 0.016, 0.019);
    this.batch(nest, [head]);
  }

  private buildBalloon() {
    // A warm rim across narrow gores and a stepped chevron below the equator.
    const basket = this.balloon;
    this.part(basket, 0x996033, 0, 0, 0, 1.56, 1.42, 1.4, false);
    this.part(basket, 0x362037, 0, 0.68, 0, 1.76, 0.19, 1.6, false);
    for (const x of [-0.68, 0.68]) {
      for (const z of [-0.59, 0.59])
        this.part(basket, 0x372133, x, 1.88, z, 0.087, 2.5, 0.087, false);
    }
    this.batch(basket);
    const rings = [
      [1.35, 3],
      [1.94, 4],
      [3.74, 6],
      [5.27, 7.6],
      [6.46, 9],
      [7.41, 10.4],
      [8.07, 11.8],
      [8.46, 13.2],
      [8.5, 14.6],
      [8.21, 16],
      [7.49, 17.44],
      [6.29, 18.71],
      [4.54, 19.83],
      [2.15, 20.55],
      [0, 20.71],
    ] as const;
    const xyz: number[] = [],
      rgb: number[] = [],
      indices: number[] = [];
    const palette = [
      0x481638, 0xe82720, 0xff691c, 0xffc200, 0xffdc30, 0xeb261c, 0x721440, 0x004657, 0x08a693,
      0xfff2a1, 0xffa00e, 0xfe4419, 0xb71440, 0x521838,
    ];
    const colour = new Color();
    for (let i = 0; i < 48; i++) {
      const seam = Math.floor(i / 2) % 4;
      for (let j = 0; j < rings.length - 1; j++) {
        const start = xyz.length / 3;
        const stripe = j >= 3 && j < 9 ? j + Math.abs(seam - 2) - 1 : j;
        colour.setHex(palette[stripe]!);
        for (const u of [i, i + 1]) {
          const a = (u * Math.PI) / 24;
          const curve = u % 2 ? 1 : 0.984;
          const sun = (0.84 + 0.39 * Math.cos(a + 0.56)) * (u % 2 ? 1 : 0.79);
          for (const [radius, y] of [rings[j]!, rings[j + 1]!]) {
            xyz.push(radius * curve * Math.cos(a), y, radius * curve * Math.sin(a));
            rgb.push(colour.r * sun, colour.g * sun, colour.b * sun);
          }
        }
        indices.push(start, start + 1, start + 2, start + 2, start + 1, start + 3);
      }
    }
    const cloth = new BufferGeometry();
    cloth.setAttribute('position', new Float32BufferAttribute(xyz, 3));
    cloth.setAttribute('color', new Float32BufferAttribute(rgb, 3));
    cloth.setIndex(indices);
    const paint = new MeshBasicMaterial({
      vertexColors: true,
      toneMapped: false,
      side: DoubleSide,
    });
    this.extras.push(cloth, paint);
    basket.add(new Mesh(cloth, paint));
    const p = this.course.place(1210, -12, this.station);
    const y = p.y + 39;
    basket.position.set(p.x - 211 * Math.sin(p.heading), y, p.z - 211 * Math.cos(p.heading));
    return y;
  }
  private step(legs: Group[], phase: number, range: number) {
    const angle = range * Math.sin(phase);
    legs[0]!.rotation.z = angle;
    legs[1]!.rotation.z = -angle;
    return angle;
  }
  update(metres: number, time: number) {
    const r = this.readings;
    r.saguaroStation = metres;
    r.roadrunnerStride = r.quailStep = r.hawkTurn = r.balloonHeight = r.woodpeckerPitch = null;
    this.runner.visible = Math.abs(metres - 2680) < 145;
    if (this.runner.visible) {
      const turn = 0.48 * time;
      const stride = this.step(this.runnerLegs, time * 13.8, 0.71);
      this.place(
        this.runner,
        2685 + 1.03 * Math.cos(turn),
        -1.76 + 0.54 * Math.sin(turn),
        0.104 - 0.117 * (1 - Math.cos(stride)),
      );
      this.runner.rotation.y += Math.atan2(-Math.sin(turn), 0.54 * Math.cos(turn));
      r.roadrunnerStride = stride;
    }
    this.quail.visible = this.hen.visible = Math.abs(metres - 7320) < 140;
    if (this.quail.visible) {
      const t = 0.46 * time;
      const z = 7323 + 1.3 * Math.cos(t),
        lane = 3.84 + 0.42 * Math.sin(t);
      this.place(this.quail, z, lane, 0.03);
      this.place(this.hen, z + 0.46, lane - 0.48, 0.03);
      this.quail.rotation.y += Math.atan2(-1.3 * Math.sin(t), 0.42 * Math.cos(t));
      this.hen.rotation.y = this.quail.rotation.y;
      r.quailStep = this.step(this.maleLegs, 8 * time, 0.5);
      this.step(this.femaleLegs, 8 * time + 0.79, 0.53);
    }
    this.hawk.visible = this.balloon.visible = Math.abs(metres - 1210) < 270;
    if (this.hawk.visible) {
      this.hawkHead.rotation.y = 0.72 * Math.sin(time * 0.71);
      r.hawkTurn = this.hawkHead.rotation.y;
      this.balloon.position.y = this.basketHeight + 4.55 * Math.sin(time * 0.036);
      r.balloonHeight = this.balloon.position.y;
    }
    this.woodpecker.visible = Math.abs(metres - 4810) < 135;
    if (this.woodpecker.visible) {
      this.woodpeckerHead.rotation.z = 0.23 + 0.26 * Math.sin(time * 8.36);
      r.woodpeckerPitch = this.woodpeckerHead.rotation.z;
    }
  }
  sightline(metres: number, camera: Vector3, ahead: CoursePlace) {
    const v = views.find((row) => Math.abs(metres - row[0]) < 54);
    if (!v) return;
    // Keep the reference distance ahead of the rider through each bend. A fixed
    // point beside the road can flip the view as the rider passes it.
    const weight = 1 - Math.abs(metres - v[0]) / 54;
    const f = weight * weight * (3 - 2 * weight);
    const r = this.course.place(metres, 0, this.station),
      t = this.course.place(metres + (v[1] - v[0]), v[2], this.target);
    aimAtLandmark(camera, ahead, r, t, f, v[3], 2.17, 5, 19);
  }
  report() {
    return this.readings;
  }
  dispose() {
    this.root.clear();
    this.sky.material.dispose();
    for (const item of [
      this.body,
      this.box,
      ...this.extras,
      this.solid,
      ...this.colours.values(),
      ...Object.values(this.materials),
      ...this.textures,
    ])
      item.dispose();
  }
}
