import { aimAtLandmark } from './road-view';
import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  Object3D,
  PlaneGeometry,
  RepeatWrapping,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { color, positionWorld, texture, uv, vec3 } from 'three/tsl';
import type { Course, CoursePlace } from './course';
const LAP = 5600 / 3;
const point = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
const surface = (mask = false) =>
  new MeshBasicMaterial({ side: DoubleSide, alphaTest: mask ? 0.48 : 0 });
const views = [
  [80, 145, 0, 3.6],
  [210, 224, 3.4, 2.6],
  [340, 362, 4.13, 6.92],
  [2340 - LAP, 486, -2.9, 2.1],
  [4290 - 2 * LAP, 571, 2.75, 2.32],
  [6250 - 3 * LAP, 700, 0, 13.5],
] as const;

/** Wedges meet a gold roundel. Share vertex positions at each radial seam
 * so that the waving cloth stays continuous across the colour changes. */
function pavilhao() {
  const cloth = new BufferGeometry();
  const xyz: number[] = [],
    rgb: number[] = [];
  const tint = new Color();
  const corner = (ray: number, r: number, paint: number) => {
    const a = Math.PI * (ray / 32 - 0.25);
    const x = Math.cos(a),
      y = Math.sin(a);
    // Circular centre, square border.
    const reach = 0.92 / Math.max(Math.abs(x), Math.abs(y));
    const distance = r <= 0.3 ? r : 0.3 + ((reach - 0.3) * (r - 0.3)) / 0.7;
    xyz.push(0.92 + x * distance, y * distance, 0);
    tint.setHex(paint);
    rgb.push(tint.r, tint.g, tint.b);
  };
  const radii = [0, 0.133, 0.226, 0.27, 0.3, 0.44, 0.63, 0.77, 0.947, 1];
  for (let ray = 0; ray < 64; ray++) {
    const panel = ray % 8 < 4 ? 0x123ed0 : 0xffffff;
    for (let j = 0; j < radii.length - 1; j++) {
      const r = radii[j]!,
        s = radii[j + 1]!;
      const ink =
        j === 0 || j === 2 || j === 8 ? 0xffcd47 : j === 1 ? 0x173398 : j === 3 ? 0xfffff6 : panel;
      corner(ray, r, ink);
      corner(ray, s, ink);
      corner(ray + 1, s, ink);
      if (j > 0) {
        corner(ray, r, ink);
        corner(ray + 1, s, ink);
        corner(ray + 1, r, ink);
      }
    }
  }
  cloth.setAttribute('position', new BufferAttribute(new Float32Array(xyz), 3));
  cloth.setAttribute('color', new BufferAttribute(new Float32Array(rgb), 3));
  return cloth;
}

export class RioParade {
  readonly root = new Group();
  readonly materials = {
    SapucaiConcrete: new MeshBasicNodeMaterial({ side: DoubleSide }),
    RioArquibancadas: surface(),
    Alas: surface(true),
    EscolaPaint: surface(),
    ParadeShadows: new MeshBasicNodeMaterial({
      side: DoubleSide,
      transparent: true,
      depthWrite: false,
    }),
    SapucaiBeams: new MeshBasicMaterial({
      side: DoubleSide,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexColors: true,
      fog: false,
    }),
    SapucaiLamps: new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, fog: false }),
  };
  private readonly station = point();
  private readonly target = point();
  private readonly box = new BoxGeometry();
  private readonly orb = new SphereGeometry(1, 9, 5);
  private readonly drum = new CylinderGeometry(1, 1, 1, 14);
  private readonly colours = new Map<number, MeshBasicMaterial>();
  private readonly cutouts: PlaneGeometry[] = [];
  private readonly skirt = new CylinderGeometry(0.245, 1, 1, 20);
  private readonly paint = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
  private readonly assemblies: BufferGeometry[] = [];
  private readonly baianas: Group[] = [];
  private readonly macaw = new Group();
  private readonly wings: Group[] = [];
  private readonly ala = new Group();
  private readonly dancers: Group[] = [];
  private readonly bateria = new Group();
  private readonly mallets: Group[] = [];
  private readonly couple = new Group();
  private readonly bearer = new Group();
  private readonly escort = new Group();
  private readonly banner = pavilhao();
  private readonly salute = new Group();
  private readonly palms: Group[] = [];
  private readonly confetti = new Group();
  private readonly paper = new PlaneGeometry(0.062, 0.092);
  private readonly paperPaint = new MeshBasicMaterial({ side: DoubleSide });
  private readonly flakes = new InstancedMesh(this.paper, this.paperPaint, 48);
  private readonly pose = new Object3D();
  private readonly readings = {
    sambadromeStation: 0,
    acrossRunway: 0,
    macawLift: null as number | null,
    skirtSpin: null as number | null,
    dancerStep: null as number | null,
    surdoMallet: null as number | null,
    surdoPalm: null as number | null,
    escortSalute: null as number | null,
    bannerTurn: null as number | null,
  };
  static async load(course: Course) {
    const loader = new TextureLoader();
    const results = await Promise.allSettled(
      ['concrete', 'grandstands', 'alas', 'banner'].map((k) =>
        loader.loadAsync('courses/sambadrome-' + k + '.webp'),
      ),
    );
    const textures = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const failure = results.find((r) => r.status === 'rejected');
    if (failure) {
      for (const t of textures) t.dispose();
      throw failure.reason;
    }
    return new RioParade(course, textures);
  }
  private colour(value: number) {
    let c = this.colours.get(value);
    if (!c) {
      c = new MeshBasicMaterial({ color: value, side: DoubleSide });
      this.colours.set(value, c);
    }
    return c;
  }
  private place(group: Group, d: number, lane: number, up = 0) {
    const p = this.course.place(d, lane, this.station);
    group.position.set(p.x, p.y + up, p.z);
    group.rotation.y = p.heading;
  }
  private part(
    g: Group,
    value: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    shape = this.box as BoxGeometry | CylinderGeometry | SphereGeometry,
  ) {
    const m = new Mesh(shape, this.colour(value));
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    g.add(m);
    return m;
  }
  private portrait(g: Group, x: number, z: number, i: number, w: number, h: number) {
    const plane = new PlaneGeometry(w, h);
    plane.translate(0, h / 2, 0);
    this.cutouts.push(plane);
    const uv = plane.getAttribute('uv');
    for (let k = 0; k < uv.count; k++)
      uv.setXY(
        k,
        ((i % 3) + 0.007 + uv.getX(k) * 0.986) / 3,
        (Math.floor(i / 3) + 0.007 + (1 - uv.getY(k)) * 0.986) / 2,
      );
    const m = new Mesh(plane, this.materials.Alas);
    m.position.set(x, 0, z);
    g.add(m);
    return m;
  }

  // One vertex-colour draw per rigid joint, regardless of the number of feathers or beads.
  private assemble(group: Group) {
    const pieces: BufferGeometry[] = [];
    for (const child of [...group.children]) {
      if (!(child instanceof Mesh) || child.material.map) continue;
      child.updateMatrix();
      const piece: BufferGeometry = child.geometry.clone().applyMatrix4(child.matrix);
      const colours = new Float32Array(piece.getAttribute('position').count * 3);
      // Soft key from the grandstand and bounce off the pale concrete runway.
      const normal = piece.getAttribute('normal');
      for (let i = 0; i < normal.count; i++) {
        const key =
          0.45 +
          0.62 * Math.max(0, normal.getY(i) * 0.71 - normal.getX(i) * 0.41 + normal.getZ(i) * 0.54);
        const rim = 0.23 * Math.pow(1 - Math.abs(normal.getZ(i)), 3);
        const color = child.material.color;
        colours[3 * i] = color.r * key + rim * 0.28;
        colours[3 * i + 1] = color.g * key + rim * 0.62;
        colours[3 * i + 2] = color.b * (key + 0.05) + rim;
      }
      piece.setAttribute('color', new BufferAttribute(colours, 3));
      pieces.push(piece);
      group.remove(child);
    }
    const joined = mergeGeometries(pieces)!;
    for (const piece of pieces) piece.dispose();
    this.assemblies.push(joined);
    group.add(new Mesh(joined, this.paint));
  }
  private ball(g: Group, tint: number, x: number, y: number, z: number, a: number, b = a, c = a) {
    return this.part(g, tint, x, y, z, a, b, c, this.orb);
  }
  private macawFloat() {
    const bird = this.macaw;
    const blue = 0x1052ad,
      navy = 0x0c1a51,
      teal = 0x06bdd8,
      gold = 0xffb51d,
      sun = 0xffed81,
      ink = 0x101027;
    this.place(bird, 362, 9.8, 4.2);
    this.root.add(bird);
    // Front faces +Z towards the approaching bike. Turn the profile towards the road.
    bird.rotation.y -= 0.96;
    for (const side of [-1, 1]) {
      const x = side * 0.56;
      this.ball(bird, ink, x, 0.38, 0.33, 0.23, 0.55, 0.26);
      for (const toe of [-1, 0, 1])
        this.ball(bird, 0x515371, x + toe * 0.18, 0.11, 0.64, 0.12, 0.1, 0.4);
      for (let i = 0; i < 4; i++) {
        const feather = this.ball(
          bird,
          [navy, blue, teal, blue][i]!,
          side * (0.22 + 0.15 * i),
          1.48,
          -2.21,
          0.31,
          0.16,
          2.75,
        );
        feather.rotation.x = -0.34;
        feather.rotation.y = side * 0.16;
      }
    }
    this.ball(bird, blue, 0, 2.4, 0, 1.67, 2.34, 1.59).rotation.x = 0.28;
    this.ball(bird, gold, 0, 2.47, 0.68, 1.47, 1.91, 1.25).rotation.x = 0.24;
    this.ball(bird, sun, 0, 2.81, 1.03, 1.18, 1.47, 0.98).rotation.x = 0.19;
    this.ball(bird, ink, 0, 4.05, 1.29, 1.09, 0.85, 0.91);
    this.ball(bird, teal, 0, 4.98, 0.88, 1.41, 1.57, 1.47);
    this.ball(bird, 0x16b984, 0, 5.87, 1.09, 1.19, 0.82, 1.23);
    // Ivory cheeks, radiating black lines and a deep hooked upper bill.
    this.ball(bird, ink, 0, 4.74, 2.31, 0.68, 0.76, 0.8);
    this.ball(bird, 0x333653, 0, 5.04, 2.63, 0.72, 0.68, 0.78);
    this.ball(bird, ink, 0, 4.55, 3.08, 0.5, 0.8, 0.35).rotation.x = -0.27;
    this.ball(bird, 0x707690, -0.35, 5.42, 2.89, 0.16, 0.12, 0.32);
    for (const side of [-1, 1]) {
      const cheek = new Group();
      cheek.position.set(side * 0.85, 5.2, 1.78);
      cheek.rotation.y = side * 0.71;
      bird.add(cheek);
      this.ball(cheek, 0xfff9dc, 0, 0, 0, 0.79, 0.88, 0.35);
      for (let i = 0; i < 3; i++) {
        const mark = this.ball(
          cheek,
          ink,
          side * (0.12 - i * 0.04),
          -0.12 - 0.16 * i,
          0.343,
          0.55 - i * 0.065,
          0.041,
          0.05,
        );
        mark.rotation.z = side * 0.28;
      }
      this.ball(cheek, ink, 0, 0.24, 0.29, 0.34);
      this.ball(cheek, gold, 0, 0.24, 0.395, 0.26);
      this.ball(cheek, ink, 0, 0.24, 0.53, 0.18);
      this.ball(cheek, 0xffffff, -0.04, 0.32, 0.682, 0.064);
      this.assemble(cheek);
      const wing = new Group();
      wing.position.set(side * 1.12, 3.25, 0);
      bird.add(wing);
      this.wings.push(wing);
      for (let i = 0; i < 11; i++) {
        const a = 1.04 - i * 0.145;
        const span = 5.1 - i * 0.147;
        const feather = this.ball(
          wing,
          [navy, blue, 0x196bdf][i % 3]!,
          side * span * 0.53 * Math.cos(a),
          span * 0.53 * Math.sin(a),
          -0.068 * i,
          0.31,
          span * 0.54,
          0.178,
        );
        feather.rotation.z = side * (a - Math.PI / 2);
        const cover = this.ball(
          wing,
          i % 2 ? 0x0694d8 : teal,
          side * span * 0.31 * Math.cos(a),
          span * 0.31 * Math.sin(a),
          0.27 - 0.041 * i,
          0.26,
          span * 0.32,
          0.224,
        );
        cover.rotation.z = feather.rotation.z;
        this.ball(
          wing,
          sun,
          side * span * 0.51 * Math.cos(a),
          span * 0.51 * Math.sin(a),
          0.49 - 0.041 * i,
          0.094,
        );
      }
      this.ball(wing, 0x05accd, side * 0.61, 0.41, 0.43, 0.96, 0.83, 0.42);
      this.assemble(wing);
    }
    this.assemble(bird);
  }
  private costume(g: Group, trim: number, shoulder: number) {
    const lace = 0xfff8e9,
      gold = 0xffda53,
      navy = 0x192064;
    // A hoop under the feather hem holds its flare on the turn.
    this.part(g, trim, 0, 0.59, 0, 1.1, 0.9, 1.1, this.skirt);
    this.part(g, gold, 0, 0.2, 0, 1.09, 0.12, 1.09, this.drum);
    for (let i = 0; i < 20; i++) {
      const a = (i * Math.PI) / 10,
        x = Math.sin(a),
        z = Math.cos(a);
      this.ball(g, lace, x * 1.07, 0.22, z * 1.07, 0.176, 0.183, 0.176);
      const panel = this.ball(
        g,
        i % 2 ? navy : lace,
        x * 0.64,
        0.64,
        z * 0.64,
        0.117,
        0.485,
        0.099,
      );
      panel.rotation.order = 'YXZ';
      panel.rotation.y = a;
      panel.rotation.x = -0.77;
      this.ball(g, gold, 0.879 * x, 0.447, 0.879 * z, 0.061);
    }
    this.ball(g, lace, 0, 1.21, 0, 0.285, 0.395, 0.216);
    this.ball(g, trim, 0, 0.986, 0, 0.336, 0.108, 0.337);
    this.ball(g, gold, 0, 1.33, 0.229, 0.08, 0.101, 0.036);
    this.ball(g, 0x824631, 0, 1.65, 0.034, 0.193, 0.24, 0.185);
    this.ball(g, 0x341325, 0, 1.58, 0.214, 0.059, 0.031, 0.018);
    this.ball(g, 0xffeadc, 0, 1.59, 0.228, 0.049, 0.012, 0.009);
    this.ball(g, 0xa45734, 0, 1.65, 0.223, 0.032, 0.041, 0.033);
    for (const side of [-1, 1]) {
      this.ball(g, lace, side * 0.069, 1.69, 0.201, 0.035, 0.028, 0.018);
      this.ball(g, 0x18122a, side * 0.069, 1.69, 0.216, 0.017, 0.022, 0.012);
      this.ball(g, 0x341325, side * 0.069, 1.737, 0.194, 0.04, 0.011, 0.013);
      this.ball(g, gold, side * 0.193, 1.57, 0.065, 0.047, 0.07, 0.047);
      this.ball(g, shoulder, side * 0.28, 1.35, 0, 0.197, 0.198, 0.16);
    }
    this.ball(g, gold, 0, 1.85, 0, 0.255, 0.133, 0.237);
    for (let i = -4; i <= 4; i++) {
      this.ball(
        g,
        i % 2 ? lace : trim,
        i * 0.081,
        2.094 - Math.abs(i) * 0.049,
        -0.045,
        0.085,
        0.27,
        0.082,
      ).rotation.z = -i * 0.225;
      this.ball(g, gold, i * 0.061, 1.885 - Math.abs(i) * 0.022, 0.123, 0.041);
    }
  }
  private baianaRank() {
    const dancer = new Group();
    this.costume(dancer, 0x04bfd2, 0x1393c6);
    for (const side of [-1, 1]) {
      this.ball(dancer, 0xfff8e9, side * 0.45, 1.28, 0.132, 0.237, 0.129, 0.137).rotation.z =
        -side * 0.41;
      this.ball(dancer, 0x945143, side * 0.63, 1.23, 0.19, 0.093);
    }
    this.assemble(dancer);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const person = dancer.clone();
        person.position.set(
          side * (5.35 + 3.13 * (i % 2)) - 5.6,
          0,
          9.8 - (i >= 2 ? 4 : 0) - (side < 0 ? 1.6 : 0) - (i % 2) * 0.88,
        );
        this.baianas.push(person);
        this.ala.add(person);
      }
    }
  }

  /** Costumed adult in a beaded tunic. Reuse the proportions for the escort. */
  private tunic(g: Group, coat: number, plume: number, skin: number) {
    const gold = 0xffcf55,
      white = 0xfffaeb;
    this.ball(g, coat, 0, 1.13, 0, 0.28, 0.46, 0.198);
    this.part(g, gold, 0, 0.92, 0, 0.263, 0.076, 0.191, this.drum);
    this.ball(g, skin, 0, 1.6, 0.038, 0.172, 0.215, 0.163);
    this.ball(g, 0x341325, 0, 1.521, 0.187, 0.055, 0.026, 0.02);
    this.ball(g, 0xffeadc, 0, 1.53, 0.203, 0.045, 0.01, 0.008);
    this.ball(g, skin, 0, 1.59, 0.19, 0.028, 0.04, 0.028);
    for (const s of [-1, 1]) {
      this.ball(g, white, s * 0.063, 1.64, 0.192, 0.031, 0.024, 0.014);
      this.ball(g, 0x171230, s * 0.063, 1.64, 0.206, 0.016, 0.021, 0.012);
      this.ball(g, 0x341325, s * 0.063, 1.682, 0.17, 0.041, 0.011, 0.017);
      this.ball(g, white, s * 0.142, 0.51, 0, 0.103, 0.472, 0.12).rotation.z = s * 0.1;
      this.ball(g, plume, s * 0.185, 0.071, 0.075, 0.11, 0.074, 0.197);
      this.ball(g, gold, s * 0.181, 0.18, 0, 0.111, 0.048, 0.124);
      this.ball(g, plume, s * 0.27, 1.35, 0.047, 0.18, 0.164, 0.19);
      this.ball(g, gold, s * 0.28, 1.38, 0.056, 0.201, 0.079, 0.161);
      for (let i = 0; i < 4; i++)
        this.ball(g, gold, s * (0.03 + i * 0.057), 1.2 + i * 0.053, 0.188, 0.038);
    }
    this.part(g, coat, 0, 1.819, 0, 0.209, 0.231, 0.211, this.drum);
    this.part(g, gold, 0, 1.733, 0, 0.222, 0.064, 0.227, this.drum);
    for (let i = -3; i <= 3; i++) {
      this.ball(
        g,
        i % 2 ? white : plume,
        i * 0.103,
        2.042 - 0.029 * i * i,
        -0.071,
        0.072,
        0.285,
        0.066,
      ).rotation.z = -i * 0.275;
    }
    this.ball(g, gold, 0, 1.87, 0.205, 0.065, 0.091, 0.043);
  }

  private drumline() {
    const body = new Group(),
      wrist = new Group(),
      palm = new Group();
    const shirt = 0x1036a1,
      sky = 0x199fd9,
      skin = 0x9a4d32,
      gold = 0xffce39,
      chrome = 0xe0f2fd;
    this.tunic(body, shirt, sky, skin);
    const shell = (tint: number, top: number, radius: number, h: number) =>
      this.part(body, tint, 0, top, 0.44, radius, h, radius, this.drum);
    shell(0x123779, 0.69, 0.352, 0.64);
    shell(0xffe3b7, 1.02, 0.368, 0.046);
    for (const h of [0.354, 0.983]) {
      shell(chrome, h, 0.382, 0.05);
      shell(gold, h + 0.057, 0.364, 0.049);
    }
    for (let i = 0; i < 10; i++) {
      const a = (Math.PI * i) / 5;
      const x = Math.sin(a) * 0.368,
        z = 0.44 + Math.cos(a) * 0.368;
      this.part(body, chrome, x, 0.69, z, 0.023, 0.64, 0.023);
      this.ball(body, gold, x, 0.952, z, 0.037);
      this.ball(body, sky, x, 0.613, z, 0.075, 0.128, 0.076);
    }
    for (const s of [-1, 1]) {
      this.ball(body, shirt, s * 0.32, 1.25, 0.151, 0.095, 0.12, 0.16).rotation.x = 0.78;
      this.ball(body, gold, s * 0.317, 1.192, 0.246, 0.091, 0.064, 0.088);
    }
    // A padded mallet rebounds at the near edge. The other palm damps the skin between strikes.
    wrist.position.set(-0.31, 1.198, 0.247);
    this.ball(wrist, skin, 0, 0, 0, 0.073);
    this.part(wrist, 0xffdfa9, 0.126, 0, 0.167, 0.038, 0.038, 0.534).rotation.y = 0.647;
    this.ball(wrist, 0x110f26, 0.257, 0, 0.335, 0.072, 0.072, 0.089);
    this.ball(wrist, gold, 0.231, 0, 0.298, 0.055);
    palm.position.set(0.31, 1.18, 0.238);
    this.ball(palm, skin, -0.04, 0, 0.114, 0.058, 0.053, 0.142).rotation.y = -0.316;
    this.ball(palm, gold, -0.077, 0, 0.194, 0.068, 0.066, 0.042);
    this.ball(palm, skin, -0.104, 0, 0.263, 0.068, 0.038, 0.099).rotation.y = -0.299;
    for (const joint of [body, wrist, palm]) this.assemble(joint);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const player = body.clone();
        player.position.set(
          s * (5.05 + (i % 3) * 1.52),
          0,
          -Math.floor(i / 3) * 2.42 - (i % 3) * 0.57 - (s > 0 ? 1.7 : 0),
        );
        player.rotation.y = -s * 0.41;
        const stick = wrist.clone(),
          hand = palm.clone();
        this.mallets.push(stick);
        this.palms.push(hand);
        player.add(stick, hand);
        this.bateria.add(player);
      }
    }
    this.place(this.bateria, 477.82, 0, 0.117);
    this.root.add(this.bateria);
  }

  private presentation() {
    const skin = 0x824631,
      gold = 0xffce4d,
      blue = 0x1244b7,
      white = 0xfff9e5;
    this.costume(this.bearer, blue, white);
    this.tunic(this.escort, white, blue, 0x9d5138);
    for (const side of [-1, 1]) {
      this.ball(this.bearer, white, side * 0.407, 1.56, 0.15, 0.083, 0.282, 0.081).rotation.z =
        -side * 0.504;
      this.ball(this.bearer, skin, side * 0.55, 1.8, 0.16, 0.073, 0.109, 0.074);
      if (side < 0) {
        this.ball(this.escort, white, -0.496, 1.45, 0.064, 0.279, 0.091, 0.082).rotation.z = -0.35;
        this.ball(this.escort, 0x9d5138, -0.749, 1.56, 0.072, 0.091, 0.064, 0.058);
      }
    }
    this.salute.position.set(0.34, 1.34, 0.126);
    this.ball(this.salute, white, 0.224, 0, 0.041, 0.282, 0.119, 0.132);
    this.ball(this.salute, gold, 0.467, 0, 0.041, 0.038, 0.106, 0.104);
    this.ball(this.salute, 0x9d5138, 0.574, 0.021, 0.047, 0.093, 0.061, 0.057);
    for (const joint of [this.escort, this.salute, this.bearer]) this.assemble(joint);
    this.escort.add(this.salute);
    this.couple.add(this.escort, this.bearer);
    this.place(this.couple, 562.62, 6.85, 0.119);
    this.couple.rotation.y -= 0.49;

    const staff = new Group();
    staff.position.set(0.279, 0.902, 0.156);
    staff.rotation.z = -0.279;
    this.bearer.add(staff);
    this.part(staff, blue, 0, 1.42, 0, 0.022, 2.84, 0.022, this.drum);
    this.ball(staff, gold, 0, 2.834, 0, 0.063, 0.081, 0.063);
    this.assemble(staff);
    const cloth = new Mesh(this.banner, this.paint);
    cloth.position.set(0.006, 1.846, 0);
    staff.add(cloth);
    this.root.add(this.couple);
  }
  private constructor(
    private readonly course: Course,
    private readonly textures: Texture[],
  ) {
    [
      this.materials.SapucaiConcrete,
      this.materials.RioArquibancadas,
      this.materials.Alas,
      this.materials.EscolaPaint,
    ].forEach((m, i) => {
      const t = textures[i]!;
      t.colorSpace = SRGBColorSpace;
      t.flipY = false;
      t.anisotropy = i === 1 ? 8 : 4;
      m.map = t;
    });
    this.materials.ParadeShadows.colorNode = color(0x151233);
    this.materials.ParadeShadows.opacityNode = uv()
      .sub(0.5)
      .length()
      .smoothstep(0.06, 0.5)
      .oneMinus()
      .mul(0.57);
    this.materials.SapucaiBeams.forceSinglePass = true;
    this.materials.ParadeShadows.forceSinglePass = true;
    textures[0]!.wrapS = textures[0]!.wrapT = RepeatWrapping;
    // Paired banks project crossing pools of light. Taper to the street lighting at each bend.
    const x = positionWorld.x,
      z = positionWorld.z;
    const runway = z.abs().sub(11).div(-34).add(1).clamp(0, 1);
    const footlight = z.abs().div(14).clamp(0, 1).pow(1.68);
    const wash = (offset: number) =>
      x
        .add(z.mul(offset))
        .mul(Math.PI / 17)
        .cos()
        .mul(0.5)
        .add(0.5)
        .pow(3);
    const pools = wash(0.49).add(wash(-0.49)).mul(0.5);
    const lamp = x
      .sub(14)
      .mul(Math.PI / 13.82)
      .cos()
      .mul(0.5)
      .add(0.5)
      .pow(3);
    const kerb = z
      .sub(1400 / (3 * Math.PI))
      .abs()
      .div(7.3)
      .clamp(0.05, 1);
    const street = vec3(0.38, 0.34, 0.52).add(vec3(0.67, 0.37, 0.12).mul(lamp).mul(kerb));
    const spots = vec3(0.69, 0.74, 1.04)
      .add(vec3(0.89, 0.85, 0.72).mul(pools))
      .add(vec3(0.19, -0.54, 0.59).mul(footlight));
    this.materials.SapucaiConcrete.colorNode = texture(textures[0]!).rgb.mul(
      street.add(spots.sub(street).mul(runway)),
    );
    this.place(this.ala, 224, 5.6, 0.12);
    for (let i = 0; i < 6; i++) {
      const g = new Group();
      g.position.set((i % 2) * 1.55, 0, -Math.floor(i / 2) * 2.08);
      this.portrait(g, 0, 0, i % 2 ? 5 : 0, 1.9, 2.13);
      this.dancers.push(g);
      this.ala.add(g);
    }
    this.baianaRank();
    this.root.add(this.ala);
    this.macawFloat();
    this.drumline();
    this.presentation();
    for (let i = 0; i < this.flakes.count; i++)
      this.flakes.setColorAt(i, new Color([0xecce72, 0xb66987, 0x69b9c5, 0xdccdc7][i % 4]!));
    this.flakes.frustumCulled = false;
    this.confetti.add(this.flakes);
    this.root.add(this.confetti);
  }
  update(metres: number, time: number) {
    const d = ((metres % LAP) + LAP) % LAP,
      r = this.readings;
    r.sambadromeStation = metres;
    r.dancerStep = r.surdoMallet = r.bannerTurn = null;
    r.skirtSpin = r.macawLift = r.surdoPalm = r.escortSalute = null;
    this.macaw.visible = d < 390;
    if (this.macaw.visible) {
      const lift = 0.07 + 0.18 * Math.sin(2.19 * time);
      this.wings[0]!.rotation.z = -lift;
      this.wings[1]!.rotation.z = lift;
      r.macawLift = this.wings[1]!.rotation.z;
    }
    this.ala.visible = Math.abs(d - 224) < 105;
    if (this.ala.visible) {
      for (const [i, g] of this.dancers.entries()) {
        const beat = time * 3.8 + i * 0.88;
        g.position.y = 0.1 * Math.abs(Math.sin(beat));
        g.rotation.z = 0.095 * Math.sin(beat);
        g.rotation.y = 0.29 * Math.sin(beat * 0.5);
      }
      for (const [i, b] of this.baianas.entries()) {
        b.rotation.y = (i % 2 ? -1 : 1) * time * 2.1 + i * 0.54;
        b.rotation.z = 0.04 * Math.sin(time * 4.2 + i);
      }
      r.skirtSpin = this.baianas[0]!.rotation.y;
      r.dancerStep = this.dancers[0]!.rotation.z;
    }
    this.bateria.visible = Math.abs(d - 480) < 126;
    if (this.bateria.visible) {
      for (const [i, m] of this.mallets.entries()) {
        const beat = Math.sin(time * 7.08 + (i % 2) * Math.PI + i * 0.104);
        m.rotation.x = -0.426 + 0.687 * beat;
        this.palms[i]!.rotation.x = 0.047 - 0.33 * beat;
      }
      r.surdoPalm = this.palms[0]!.rotation.x;
      r.surdoMallet = this.mallets[0]!.rotation.x;
    }
    this.couple.visible = Math.abs(d - 562) < 128;
    if (this.couple.visible) {
      this.bearer.rotation.y = 0.36 * Math.sin(time * 1.05);
      this.salute.rotation.z = 0.56 + 0.51 * Math.cos(time * 2.1);
      r.escortSalute = this.salute.rotation.z;
      this.escort.position.set(
        -2.19 + 0.28 * Math.cos(time * 1.05),
        0.07 * Math.abs(Math.sin(time * 2.1)),
        0.53 + 0.43 * Math.sin(time * 1.05),
      );
      this.escort.rotation.y = 0.38 * Math.sin(time * 1.05 + 0.91);
      const p = this.banner.getAttribute('position');
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i);
        p.setZ(
          i,
          x * (0.13 * Math.sin(x * 3.5 - time * 2.8) + 0.041 * Math.sin(x * 6.9 - time * 3.7)),
        );
      }
      p.needsUpdate = true;
      r.bannerTurn = this.bearer.rotation.y;
    }
    this.confetti.visible = d < 703;
    if (this.confetti.visible) {
      this.place(this.confetti, metres + 10, 0, 0.2);
      for (let i = 0; i < this.flakes.count; i++) {
        const phase = time * (0.6 + 0.11 * (i % 3)) + i * 0.75;
        this.pose.position.set(
          Math.sin(i * 2.39) * 8.4 + 0.38 * Math.sin(phase),
          6.6 - (((phase % 6.6) + 6.6) % 6.6),
          -((i * 7) % 24),
        );
        this.pose.rotation.set(phase, phase * 0.64, phase * 0.49);
        this.pose.updateMatrix();
        this.flakes.setMatrixAt(i, this.pose.matrix);
      }
      this.flakes.instanceMatrix.needsUpdate = true;
    }
  }
  sightline(metres: number, camera: Vector3, ahead: CoursePlace) {
    const d = ((metres % LAP) + LAP) % LAP,
      v = views.find((row) => Math.abs(d - row[0]) < 29);
    if (!v) return;
    const leading = Math.min(1, (1 - Math.abs(d - v[0]) / 29) * 1.33);
    const f = leading * leading * (3 - 2 * leading);
    // Keep the camera inside the costumes as a float passes alongside.
    // Slide the focus down the lane to keep the same bearing as a performer draws level.
    const focus = d + v[1] - v[0];
    const r = this.course.place(metres, 0, this.station);
    const t = this.course.place(focus, v[2], this.target);
    aimAtLandmark(camera, ahead, r, t, f, v[3], 2.28, 5, 19);
  }
  report(metres: number, camera: Vector3) {
    const r = this.course.place(metres, 0, this.station);
    this.readings.acrossRunway = Math.abs(
      (camera.x - r.x) * Math.cos(r.heading) - (camera.z - r.z) * Math.sin(r.heading),
    );
    return this.readings;
  }
  dispose() {
    this.root.clear();
    for (const item of [
      this.box,
      this.orb,
      this.drum,
      this.skirt,
      this.paint,
      ...this.assemblies,
      this.paper,
      this.paperPaint,
      this.flakes,
      this.banner,
      ...this.cutouts,
      ...this.colours.values(),
      ...Object.values(this.materials),
      ...this.textures,
    ])
      item.dispose();
  }
}
