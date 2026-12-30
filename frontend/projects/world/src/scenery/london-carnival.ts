import { landmarkView } from './road-view';
import {
  BoxGeometry,
  BufferAttribute,
  CircleGeometry,
  Color,
  DataTexture,
  DynamicDrawUsage,
  InstancedMesh,
  LinearFilter,
  Object3D,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MirroredRepeatWrapping,
  PlaneGeometry,
  SphereGeometry,
  TorusGeometry,
  SRGBColorSpace,
  TextureLoader,
  type BufferGeometry,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Course, CoursePlace } from './course';
const point = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
const stops = [
  [80, -11.1, 3.13, 0.41],
  [1040, -3.69, 1.95, 0.165],
  [2130, -5.57, 2.61, 0.41],
  [3090, 1.27, 1.67, 1.18],
  [4370, -1.8, 2.44, 0.27],
  [5610, -6.37, 1.89, 0.29],
] as const;

function joint(parent: Group, x: number, y: number, z: number) {
  const group = new Group();
  group.position.set(x, y, z);
  parent.add(group);
  return group;
}

// The ridge stands proud of the vanes, and the taper curls away from the dancer.
// All the quills in both fans share this profile.
function plume() {
  const geometry = new PlaneGeometry(1, 1, 2, 16);
  const p = geometry.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2,
      t = p.getY(i) + 0.5;
    const spread = Math.pow(Math.max(0.003, Math.sin(t * Math.PI)), 0.66);
    const fringe = Math.floor(i / 3) % 3 === 0 ? 0.76 : 1;
    p.setXYZ(i, u * spread * fringe, t, (1 - Math.abs(u)) * 0.042 * spread - 0.23 * t * t);
  }
  geometry.computeVertexNormals();
  return geometry;
}

// A soft, ragged edge lets the layers thin out in the rising column without
// adding an image request or a render pass.
function smokeTexture() {
  const size = 64;
  const pixels = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const x = (((i % size) + 0.5) * 2) / size - 1;
    const y = ((Math.floor(i / size) + 0.5) * 2) / size - 1;
    const angle = Math.atan2(y, x);
    const wave = 0.068 * Math.sin(5 * angle) + 0.041 * Math.cos(9 * angle);
    const alpha = Math.max(0, 1 - Math.hypot(x, y) / (0.872 + wave));
    const gaps =
      0.732 + 0.17 * Math.sin(15 * y + Math.sin(x * 11)) + 0.09 * Math.cos(9 * x - 7 * y);
    pixels[i * 4] = pixels[i * 4 + 1] = pixels[i * 4 + 2] = 255;
    pixels[i * 4 + 3] = Math.floor(255 * alpha * gaps);
  }
  const map = new DataTexture(pixels, size, size);
  map.magFilter = map.minFilter = LinearFilter;
  map.needsUpdate = true;
  return map;
}

export class LondonCarnival {
  readonly root = new Group();
  readonly materials = {
    GroveTarmac: new MeshBasicMaterial({ side: DoubleSide, vertexColors: true }),
    GroveTerraces: new MeshBasicMaterial({ side: DoubleSide }),
    CarnivalPavements: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.45 }),
    LondonMas: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.4 }),
    PlaneTrees: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.45 }),
    CaribbeanFlags: new MeshBasicMaterial({ side: DoubleSide }),
    BassBins: new MeshBasicMaterial({ side: DoubleSide }),
  };
  private readonly p = point();
  private readonly t = point();
  private readonly float = new Group();
  private readonly selector = new Group();
  private readonly cue = joint(this.selector, -0.237, 2.575, 0.27);
  private readonly dancers = new Group();
  private readonly smoke = new Group();
  private readonly drum = new CylinderGeometry(1, 1, 1, 21, 1, true);
  private readonly rim = new TorusGeometry(1, 0.031, 5, 20).rotateX(Math.PI / 2);
  private readonly tyres: Group[] = [];
  private readonly arms: { pivot: Group; strike: number }[] = [];
  private readonly cube = new BoxGeometry(1, 1, 1);
  private readonly sphere = new SphereGeometry(1, 12, 8);
  private readonly wheel = new CylinderGeometry(1, 1, 1, 16);
  private readonly bowl = new SphereGeometry(1, 18, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  private readonly dyes = new Map<number, MeshLambertMaterial>();
  private readonly flag = new Group();
  private readonly cloth = new PlaneGeometry(2.98, 1.52, 24, 5);
  private readonly costume = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  private readonly parts: BufferGeometry[] = [];
  private readonly feather = plume();
  private readonly disc = new CircleGeometry(1, 18).rotateX(-Math.PI / 2);
  private readonly shade = new MeshBasicMaterial({
    color: 0x151120,
    transparent: true,
    opacity: 0.41,
    depthWrite: false,
  });
  private readonly rightFoot = new Group();
  private readonly leftFoot = new Group();
  private readonly shoulders = joint(this.dancers, 0, 0.89, 0);
  private readonly fan = joint(this.shoulders, 0, 0.43, -0.207);
  private readonly upperLegs: Group[] = [];
  private readonly lowerLegs: Group[] = [];
  private readonly sleeves: Group[] = [];

  private readonly paper = new PlaneGeometry(0.096, 0.148);
  private readonly paperDye = new MeshBasicMaterial({ side: DoubleSide });
  private readonly confetti = new InstancedMesh(this.paper, this.paperDye, 294);
  private readonly scrap = new Object3D();
  private readonly paperFall = new Group();
  private readonly kitchen = new Group();
  private readonly cookArm = joint(this.kitchen, -1.024, 1.169, 0.154);
  private readonly tongs = joint(this.cookArm, 0.322, -0.012, 0);
  private readonly steam = smokeTexture();
  private readonly wisp = new PlaneGeometry(1, 1);
  private readonly vapour = new MeshBasicMaterial({
    color: 0xfff6e2,
    map: this.steam,
    side: DoubleSide,
    transparent: true,
    opacity: 0.53,
    depthWrite: false,
  });
  private readonly shown = {
    confettiFall: null as number | null,
    tongLift: null as number | null,
    selectorCue: null as number | null,
    flagFold: null as number | null,
    plumeTilt: null as number | null,
    masStep: null as number | null,
    panStrike: null as number | null,
    panTravel: null as number | null,
    smokeRise: null as number | null,
  };
  static async load(course: Course) {
    const res = await Promise.allSettled(
      ['road', 'terraces', 'crowd', 'mas', 'tree', 'flags', 'amps'].map((key) =>
        new TextureLoader().loadAsync('courses/nottinghill-' + key + '.webp'),
      ),
    );
    const maps = res.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : [])),
      error = res.find((r) => r.status === 'rejected');
    if (error) {
      for (const map of maps) map.dispose();
      throw error.reason;
    }
    return new LondonCarnival(course, maps);
  }
  private part(
    parent: Group,
    geometry: BufferGeometry,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
  ) {
    let mat = this.dyes.get(c);
    if (!mat) {
      mat = new MeshLambertMaterial({ color: c, side: DoubleSide });
      this.dyes.set(c, mat);
    }
    const mesh = new Mesh(geometry, mat);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, l);
    parent.add(mesh);
    return mesh;
  }
  private stand(group: Group, d: number, offset: number) {
    const p = this.course.pavedPlace(d, offset, this.p);
    group.position.set(p.x, p.y, p.z);
    group.rotation.set(p.pitch, p.heading, 0, 'YXZ');
  }
  // Consolidate the rigid parts of each joint once. A headdress with many
  // individually coloured feathers costs one draw call when the dancer moves.
  private batch(parent: Group) {
    const parts: BufferGeometry[] = [];
    for (const object of [...parent.children]) {
      if (object instanceof Group) this.batch(object);
      if (!(object instanceof Mesh) || !(object.material instanceof MeshLambertMaterial)) continue;
      object.updateMatrix();
      const geometry: BufferGeometry = object.geometry.clone().applyMatrix4(object.matrix);
      const colours = new Float32Array(3 * geometry.getAttribute('position').count);
      for (let j = 0; j < colours.length; j += 3) object.material.color.toArray(colours, j);
      geometry.setAttribute('color', new BufferAttribute(colours, 3));
      parts.push(geometry);
      object.removeFromParent();
    }
    if (!parts.length) return;
    const merged = mergeGeometries(parts);
    this.parts.push(merged);
    parent.add(new Mesh(merged, this.costume));
    for (const geo of parts) geo.dispose();
  }
  private shadow(parent: Group, x: number, z: number, width: number, depth: number) {
    const shadow = new Mesh(this.disc, this.shade);
    shadow.position.set(x, 0.012, z);
    shadow.scale.set(width, 1, depth);
    parent.add(shadow);
  }
  private colours() {
    this.stand(this.flag, 89, -8.47);
    const holder = this.flag;
    this.part(holder, this.wheel, 0x232934, 0, 2.98, 0, 0.055, 5.96, 0.055);
    this.part(holder, this.sphere, 0xf4bb52, 0, 5.99, 0, 0.092, 0.11, 0.092);
    for (const y of [4.23, 5.74])
      this.part(holder, this.wheel, 0xc7c3b2, 0, y, 0, 0.081, 0.06, 0.081);
    // Reuse the middle cell of the flag atlas. Keep the hoist pinned.
    const uv = this.cloth.getAttribute('uv');
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, (1.006 + 0.988 * uv.getX(i)) / 3, 1 - uv.getY(i));
    const flag = new Mesh(this.cloth, this.materials.CaribbeanFlags);
    flag.position.set(1.49, 4.985, 0);
    holder.add(flag);
    this.batch(holder);
  }
  private face(parent: Group, y: number, skin: number) {
    const hair = 0x241725;
    this.part(parent, this.sphere, skin, 0, y - 0.16, 0, 0.082, 0.13, 0.081);
    this.part(parent, this.sphere, skin, 0, y, 0.015, 0.139, 0.171, 0.142);
    this.part(parent, this.sphere, hair, 0, y + 0.092, -0.03, 0.156, 0.113, 0.151);
    this.part(parent, this.sphere, skin, 0, y - 0.02, 0.15, 0.032, 0.038, 0.026);
    this.part(parent, this.sphere, 0x691e26, 0, y - 0.076, 0.14, 0.053, 0.017, 0.012);
    this.part(parent, this.sphere, 0xffebcc, 0, y - 0.072, 0.15, 0.034, 0.008, 0.006);
    for (const side of [-1, 1]) {
      this.part(parent, this.sphere, skin, 0.135 * side, y - 0.017, 0, 0.025, 0.047, 0.026);
      this.part(parent, this.sphere, 0x291f26, 0.056 * side, y + 0.021, 0.144, 0.021, 0.012, 0.012);
      this.part(
        parent,
        this.sphere,
        hair,
        0.055 * side,
        y + 0.054,
        0.14,
        0.036,
        0.008,
        0.009,
      ).rotation.z = -0.16 * side;
    }
  }
  private masBand() {
    const dancer = this.dancers,
      bodice = this.shoulders,
      gold = 0xffb420,
      mint = 0x56fbdb,
      blue = 0x0872a4,
      teal = 0x0ab5af,
      skin = 0x9a5138;
    this.stand(dancer, 1042.62, -4.53);
    dancer.rotateY(0.78);
    this.shadow(dancer, -0.22, -0.21, 0.94, 0.41);
    this.face(bodice, 0.75, skin);
    this.part(bodice, this.sphere, teal, 0, 0.296, 0, 0.193, 0.323, 0.148);
    this.part(bodice, this.sphere, 0x583079, 0, 0.014, 0, 0.218, 0.157, 0.142);
    this.part(bodice, this.wheel, gold, 0, 0.113, 0, 0.194, 0.082, 0.149);
    this.part(bodice, this.sphere, gold, 0, 0.467, 0, 0.234, 0.108, 0.161);
    this.part(bodice, this.sphere, blue, 0, 0.414, 0.147, 0.053, 0.074, 0.026);
    this.part(bodice, this.wheel, gold, 0, 0.836, 0.008, 0.161, 0.055, 0.164);
    for (let i = -4; i <= 4; i++) {
      const crown = this.part(
        bodice,
        this.feather,
        i % 2 ? mint : teal,
        0.034 * i,
        0.848,
        0.059,
        0.05,
        0.39 - 0.044 * Math.abs(i),
        0.6,
      );
      crown.rotation.z = -i * 0.167;
      this.part(
        bodice,
        this.sphere,
        i % 2 ? blue : mint,
        i * 0.029,
        0.837,
        0.169 - 0.004 * i * i,
        0.018,
        0.029,
        0.016,
      );
    }
    for (const s of [-1, 1]) {
      this.part(bodice, this.sphere, gold, s * 0.145, 0.665, 0.015, 0.021, 0.044, 0.018);
      for (let j = 0; j < 4; j++)
        this.part(
          bodice,
          this.sphere,
          0x26152b,
          s * 0.145,
          0.747 - j * 0.061,
          -0.094,
          0.057,
          0.071,
          0.054,
        );
      for (let j = 0; j < 6; j++) {
        this.part(
          bodice,
          this.sphere,
          j % 2 ? 0xffffca : gold,
          s * (0.035 + j * 0.025),
          0.248 + j * 0.026,
          0.148 - j * 0.005,
          0.023,
          0.024,
          0.024,
        );
      }
      for (let j = 0; j < 11; j++) {
        const angle = 0.158 + 0.166 * j,
          height = 1.97 - 0.087 * j;
        const quill = this.part(
          this.fan,
          this.feather,
          [blue, teal, 0x2788ce, 0x10dece][j % 4]!,
          s * 0.161,
          0.012,
          -0.125 + 0.008 * j,
          0.235,
          height,
          1.3,
        );
        quill.rotation.z = -s * angle;
        const eye = this.part(
          this.fan,
          this.feather,
          j % 3 ? mint : gold,
          s * 0.161,
          0.012,
          -0.057 + 0.008 * j,
          0.091,
          height * 0.86,
          1.02,
        );
        eye.rotation.z = -s * angle;
        const cover = this.part(
          this.fan,
          this.feather,
          j % 2 ? gold : 0xff6539,
          s * 0.201,
          0.033,
          0.037 + 0.008 * j,
          0.098,
          height * 0.56,
          0.51,
        );
        cover.rotation.z = -s * (angle + 0.084);
      }
      const arm = joint(bodice, s * 0.206, 0.464, 0);
      this.sleeves.push(arm);
      this.part(arm, this.sphere, gold, s * 0.022, 0, 0, 0.099, 0.09, 0.101);
      this.part(arm, this.sphere, skin, s * 0.157, -0.029, 0, 0.175, 0.066, 0.069).rotation.z =
        -s * 0.21;
      this.part(arm, this.sphere, skin, s * 0.389, 0.019, 0.08, 0.058, 0.064, 0.168).rotation.set(
        -0.66,
        s * 0.95,
        0,
        'YXZ',
      );
      this.part(arm, this.sphere, gold, s * 0.474, 0.104, 0.146, 0.069, 0.065, 0.064);
      this.part(arm, this.sphere, skin, s * 0.526, 0.14, 0.173, 0.067, 0.08, 0.048).rotation.z =
        -s * 0.6;
      const thigh = joint(dancer, s * 0.116, 0.88, 0),
        shin = joint(thigh, 0, -0.418, 0);
      this.upperLegs.push(thigh);
      this.lowerLegs.push(shin);
      this.part(thigh, this.sphere, skin, 0, -0.237, 0, 0.095, 0.231, 0.089);
      this.part(thigh, this.wheel, 0x583079, 0, -0.114, 0, 0.103, 0.232, 0.115);
      this.part(thigh, this.wheel, gold, 0, -0.215, 0, 0.108, 0.035, 0.12);
      this.part(shin, this.sphere, skin, 0, -0.186, 0, 0.074, 0.236, 0.077);
      this.part(shin, this.wheel, teal, 0, -0.307, 0, 0.068, 0.182, 0.066);
      this.part(shin, this.wheel, gold, 0, -0.247, 0, 0.076, 0.04, 0.077);
      const foot = s === 1 ? this.rightFoot : this.leftFoot;
      dancer.add(foot);
      this.part(foot, this.sphere, gold, 0, 0.078, 0.065, 0.09, 0.075, 0.16);
      this.part(foot, this.cube, 0xf8f2dd, 0, 0.023, 0.059, 0.161, 0.039, 0.273);
    }
    this.batch(dancer);
  }
  private step(time: number) {
    const beat = time * 3.9;
    const hips = 0.875 - 0.054 * Math.cos(beat * 2);
    this.shoulders.position.y = hips;
    this.shoulders.rotation.set(0.028, 0.145 * Math.sin(beat), 0.061 * Math.sin(beat));
    this.fan.rotation.z = 0.073 * Math.sin(beat - 0.68);
    for (let i = 0; i < 2; i++) {
      const s = 2 * i - 1;
      const lift = Math.max(0, s * Math.cos(beat));
      const foot = i ? this.rightFoot : this.leftFoot;
      foot.position.set(s * 0.116, 0.146 * lift, 0.235 * lift);
      // Solve both links together. The supporting heel stays on the tarmac.
      const down = hips - 0.095 - foot.position.y;
      const bend = Math.acos(Math.min(1, Math.hypot(down, foot.position.z) / 0.836));
      this.upperLegs[i]!.position.y = hips;
      this.upperLegs[i]!.rotation.x = -Math.atan2(foot.position.z, down) - bend;
      this.lowerLegs[i]!.rotation.x = 2 * bend;
      this.sleeves[i]!.rotation.set(0.12, 0.42 * Math.cos(beat), s * 0.27 + 0.31 * Math.sin(beat));
    }
  }
  private booth() {
    const selector = this.selector,
      mint = 0x60ebcf,
      black = 0x21202a,
      gold = 0xffb41f,
      skin = 0x7d4234;
    this.stand(selector, 2138.25, -7.68);
    // Same 1.04 rad corner as the two banks of bass bins.
    selector.rotateY(Math.PI / 2 - 1.04);
    for (const s of [-1, 1]) {
      this.part(selector, this.cube, 0x2b2630, 0.144 * s, 1.55, 0.314, 0.177, 0.96, 0.192);
      this.part(selector, this.cube, black, 0.604 * s, 2.166, 0.81, 0.638, 0.064, 0.472);
      this.part(selector, this.wheel, 0x11121a, 0.602 * s, 2.213, 0.83, 0.213, 0.03, 0.213);
      this.part(selector, this.wheel, gold, 0.602 * s, 2.233, 0.83, 0.058, 0.015, 0.058);
      this.part(
        selector,
        this.cube,
        0xe7ded3,
        0.823 * s,
        2.258,
        0.819,
        0.018,
        0.014,
        0.253,
      ).rotation.y = s * 0.31;
    }
    this.part(selector, this.cube, black, 0, 2.164, 0.835, 0.526, 0.072, 0.48);
    for (let j = -2; j <= 2; j++) {
      this.part(selector, this.cube, mint, j * 0.092, 2.214, 0.821, 0.038, 0.03, 0.064);
      this.part(selector, this.wheel, 0xee6837, j * 0.092, 2.223, 0.695, 0.023, 0.027, 0.023);
    }
    this.part(selector, this.sphere, 0xf94947, 0, 2.354, 0.27, 0.286, 0.453, 0.198);
    this.face(joint(selector, 0, 0, 0.27), 2.881, skin);
    for (const s of [-1, 1]) {
      this.part(
        selector,
        this.wheel,
        black,
        s * 0.176,
        2.873,
        0.271,
        0.092,
        0.063,
        0.09,
      ).rotation.z = Math.PI / 2;
      this.part(
        selector,
        this.wheel,
        gold,
        s * 0.207,
        2.873,
        0.271,
        0.063,
        0.016,
        0.062,
      ).rotation.z = Math.PI / 2;
      this.part(
        selector,
        this.cube,
        black,
        s * 0.159,
        2.982,
        0.253,
        0.035,
        0.149,
        0.055,
      ).rotation.z = s * 0.2;
    }
    this.part(selector, this.sphere, black, 0, 3.054, 0.27, 0.186, 0.037, 0.111);
    this.part(selector, this.sphere, skin, 0.263, 2.441, 0.41, 0.086, 0.225, 0.105).rotation.x =
      -0.372;
    this.part(selector, this.sphere, skin, 0.209, 2.313, 0.628, 0.07, 0.078, 0.214).rotation.y =
      -0.26;
    this.part(selector, this.sphere, skin, 0.157, 2.255, 0.79, 0.093, 0.061, 0.1);
    const arm = this.cue;
    this.part(arm, this.sphere, skin, -0.133, 0.056, 0.059, 0.185, 0.084, 0.094).rotation.z = -0.42;
    this.part(arm, this.sphere, skin, -0.166, 0.204, 0.049, 0.07, 0.165, 0.073).rotation.z = -0.64;
    this.part(arm, this.sphere, skin, -0.091, 0.311, 0.027, 0.075, 0.1, 0.062);
    this.batch(selector);
  }

  private panPlayer(x: number, z: number, heading: number, skin: number, bass = false) {
    const group = joint(this.float, x, 1.175, z);
    group.rotation.y = heading;
    const pink = 0xfe3e75,
      amber = 0xffb82e,
      plum = 0x352853;
    this.part(group, this.sphere, pink, 0, 1.167, 0, 0.239, 0.376, 0.172);
    this.part(group, this.wheel, amber, 0, 1.384, 0.015, 0.212, 0.049, 0.158);
    this.face(group, 1.627, skin);
    this.part(group, this.wheel, pink, 0, 1.715, -0.008, 0.163, 0.062, 0.156);
    for (const side of [-1, 1]) {
      this.part(group, this.sphere, plum, side * 0.11, 0.529, 0, 0.098, 0.48, 0.101);
      this.part(group, this.sphere, 0x262835, side * 0.116, 0.077, 0.066, 0.098, 0.077, 0.158);
      this.part(
        group,
        this.sphere,
        skin,
        side * 0.234,
        1.247,
        0.079,
        0.065,
        0.185,
        0.067,
      ).rotation.x = -0.56;
      this.part(group, this.sphere, pink, side * 0.216, 1.345, 0.04, 0.102, 0.118, 0.092);
      // The rubber tip just meets the inner note on each pan. The longer
      // bass sticks need a shallower stroke at the same elbow height.
      const arm = joint(group, side * 0.233, 1.185, 0.161);
      const stick = bass ? 0.269 : 0.152;
      const reach = 0.205 + stick;
      this.arms.push({ pivot: arm, strike: Math.asin((1.185 - 1.085) / reach) });
      this.part(arm, this.sphere, skin, -side * 0.044, 0, 0.102, 0.059, 0.056, 0.124).rotation.y =
        -side * 0.421;
      this.part(arm, this.sphere, skin, -side * 0.097, 0, 0.202, 0.063, 0.067, 0.071);
      this.part(arm, this.wheel, pink, -side * 0.05, 0, 0.145, 0.068, 0.041, 0.061).rotation.x =
        Math.PI / 2;

      this.part(arm, this.cube, 0xd5a570, -side * 0.101, 0, 0.205 + stick / 2, 0.027, 0.027, stick);
      this.part(arm, this.sphere, plum, -side * 0.101, 0, 0.205 + stick, 0.029, 0.029, 0.033);
      this.pan(group, 0.315 * side, bass ? 0.627 : 0.505, bass);
    }
  }
  private pan(parent: Group, x: number, z: number, bass: boolean) {
    const blue = 0x42536c,
      ivory = 0xfaffff;
    const skirt = bass ? 0.651 : 0.188;
    const height = 1.116;
    const pan = joint(parent, x, height, z);
    this.part(pan, this.drum, bass ? 0x156f88 : 0x9eb5ce, 0, -skirt / 2, 0, 0.284, skirt, 0.284);
    this.part(pan, this.rim, ivory, 0, 0, 0, 0.283, 0.283, 0.283);
    this.part(pan, this.rim, blue, 0, -skirt, 0, 0.284, 0.284, 0.284);
    this.part(pan, this.bowl, 0xa4c7da, 0, 0, 0, 0.28, 0.119, 0.28);
    for (let j = 0; j < 8; j++) {
      const a = (j * Math.PI) / 4;
      const note = this.part(
        pan,
        this.sphere,
        j % 3 ? 0x607997 : ivory,
        0.183 * Math.sin(a),
        -0.071,
        0.183 * Math.cos(a),
        0.054,
        0.016,
        0.078,
      );
      note.rotation.set(-0.333, a, 0, 'YXZ');
    }
    this.part(pan, this.sphere, ivory, 0, -0.095, 0, 0.068, 0.016, 0.079);
    for (const side of [-1, 1]) {
      this.part(pan, this.cube, blue, side * 0.298, -0.569, 0, 0.027, 1.095, 0.039);
      this.part(pan, this.cube, blue, side * 0.298, -1.1, 0, 0.038, 0.027, 0.386);
    }
  }
  private lorry() {
    const body = this.float,
      blue = 0x087e97,
      amber = 0xf7be25,
      steel = 0x658294,
      ink = 0x1c2231,
      pink = 0xf73865;
    this.shadow(body, 0, 0, 1.54, 4.58);
    this.part(body, this.cube, ink, 0, 0.725, -0.681, 1.96, 0.459, 7.09);
    this.part(body, this.cube, blue, 0, 0.968, 0, 2.616, 0.317, 6.237);
    this.part(body, this.cube, amber, 0, 1.122, 0, 2.635, 0.107, 6.265);
    // Keep the roof and side windows of the white cab visible from the deck.
    this.part(body, this.cube, 0xefe7d4, 0, 1.484, -3.956, 2.31, 1.45, 1.544);
    this.part(body, this.cube, 0x154259, 0, 1.966, -3.956, 2.337, 0.734, 1.563);
    this.part(body, this.cube, 0xeff4e4, 0, 2.375, -3.956, 2.392, 0.17, 1.639);
    this.part(body, this.cube, steel, 0, 1.972, -4.75, 0.057, 0.769, 0.031);
    this.part(body, this.cube, ink, 0, 0.813, -4.71, 2.38, 0.241, 0.306);
    this.part(body, this.cube, ink, 0, 0.541, 3.084, 2.504, 0.148, 0.118);
    this.part(body, this.cube, amber, 0, 0.762, 3.151, 0.514, 0.137, 0.028);
    for (let j = -4; j <= 4; j++) {
      this.part(
        body,
        this.cube,
        j % 2 === 0 ? amber : pink,
        j * 0.185,
        0.948,
        3.127,
        0.116,
        0.206,
        0.036,
      ).rotation.z = -0.416;
    }
    for (const s of [-1, 1]) {
      for (const dz of [-4.665, -3.242])
        this.part(body, this.cube, 0xefe7d4, s * 1.129, 1.952, dz, 0.107, 0.811, 0.113);
      this.part(body, this.cube, 0xffecbd, s * 0.946, 1.139, -4.722, 0.299, 0.161, 0.086);
      this.part(body, this.cube, 0xf13544, s * 1.058, 0.919, 3.123, 0.287, 0.14, 0.109);
      for (const dz of [-3.94, 1.216, 2.336]) {
        const wheel = joint(body, s * 1.093, 0.421, dz);
        this.tyres.push(wheel);
        this.part(wheel, this.wheel, ink, 0, 0, 0, 0.426, 0.298, 0.426).rotation.z = Math.PI / 2;
        this.part(wheel, this.wheel, steel, s * 0.156, 0, 0, 0.238, 0.041, 0.238).rotation.z =
          Math.PI / 2;
        this.part(wheel, this.wheel, ink, s * 0.185, 0, 0, 0.096, 0.044, 0.096).rotation.z =
          Math.PI / 2;
        for (let j = 0; j < 5; j++) {
          const a = (j * 2 * Math.PI) / 5;
          this.part(
            wheel,
            this.sphere,
            0xf5ebe1,
            s * 0.187,
            0.149 * Math.cos(a),
            0.149 * Math.sin(a),
            0.026,
            0.028,
            0.028,
          );
        }
      }
      for (const dz of [-2.925, 0, 2.925])
        this.part(body, this.cube, steel, s * 1.262, 2.411, dz, 0.065, 2.53, 0.066);
      for (const y of [1.534, 2.005, 3.633])
        this.part(body, this.cube, y > 3 ? pink : amber, s * 1.262, y, 0, 0.066, 0.063, 5.886);
      this.part(body, this.cube, steel, 0, 3.633, s * 2.93, 2.529, 0.055, 0.055);
    }
    // Tie the garland to both end frames, above the players' heads.
    for (let j = 0; j <= 18; j++) {
      const a = (j * Math.PI) / 18;
      for (const s of [-1, 1]) {
        const y = 3.154 + 0.919 * Math.sin(a);
        this.part(
          body,
          this.sphere,
          [pink, amber, 0x22bfcc, 0xfff0c9][j % 4]!,
          1.26 * Math.cos(a),
          y,
          2.955 * s,
          0.167,
          0.188,
          0.162,
        );
      }
    }
    this.panPlayer(0.266, 1.952, -0.686, 0x874133);
    this.panPlayer(0.186, 0.251, -0.659, 0xb96b45);
    this.panPlayer(-0.323, -1.599, -0.648, 0x5c2c23, true);
    this.batch(body);
  }
  private streetKitchens() {
    const grill = this.kitchen,
      skin = 0x804630,
      navy = 0x242339,
      ivory = 0xfff5d7,
      red = 0xd83727,
      steel = 0xdee8ef;
    this.stand(grill, 5613.8, -5.09);
    grill.rotateY(Math.PI / 2 - 1.07);
    const cook = joint(grill, -1.248, 0, 0.024);
    cook.rotation.y = 0.832;
    this.shadow(cook, 0, 0, 0.378, 0.263);
    this.shadow(grill, 0, 0, 0.97, 0.473);
    for (const s of [-1, 1]) {
      this.part(cook, this.sphere, navy, s * 0.133, 0.52, 0, 0.118, 0.497, 0.113);
      this.part(cook, this.sphere, navy, s * 0.133, 0.084, 0.043, 0.097, 0.083, 0.158);
    }
    this.part(cook, this.sphere, ivory, 0, 1.143, 0, 0.257, 0.41, 0.182);
    this.part(cook, this.cube, navy, 0, 0.882, 0.144, 0.428, 0.047, 0.086);
    this.part(cook, this.cube, navy, 0, 0.861, 0.169, 0.413, 0.503, 0.04);
    this.part(cook, this.cube, navy, 0, 1.246, 0.181, 0.285, 0.388, 0.031);
    this.part(cook, this.cube, red, 0, 1.269, 0.207, 0.271, 0.063, 0.018);
    this.part(cook, this.wheel, red, 0, 1.47, 0, 0.16, 0.081, 0.148);
    this.face(cook, 1.681, skin);
    this.part(cook, this.wheel, navy, 0, 1.799, -0.022, 0.178, 0.13, 0.171);
    this.part(cook, this.sphere, navy, 0, 1.754, 0.144, 0.148, 0.014, 0.172);
    this.part(cook, this.sphere, ivory, -0.207, 1.321, 0.039, 0.106, 0.155, 0.114);
    this.part(cook, this.sphere, skin, -0.244, 1.148, 0.082, 0.073, 0.179, 0.071).rotation.x =
      -0.22;
    this.part(cook, this.sphere, skin, -0.179, 1.085, 0.173, 0.074, 0.138, 0.068).rotation.z =
      -0.75;
    this.part(cook, this.sphere, skin, -0.081, 1.147, 0.208, 0.075, 0.066, 0.075);
    this.part(grill, this.sphere, ivory, -1.073, 1.351, 0.043, 0.115, 0.143, 0.13);
    this.part(grill, this.sphere, skin, -1.059, 1.255, 0.119, 0.085, 0.149, 0.083).rotation.x =
      -0.336;
    this.part(this.cookArm, this.sphere, skin, 0.123, 0, 0, 0.186, 0.071, 0.078);
    this.part(this.cookArm, this.sphere, navy, 0.287, 0, 0, 0.117, 0.078, 0.073);
    for (const handle of [this.cookArm, this.tongs]) {
      const x = handle === this.cookArm ? 0.322 : 0;
      this.part(handle, this.cube, steel, x + 0.171, 0, 0, 0.359, 0.022, 0.026);
      this.part(handle, this.sphere, steel, x + 0.373, 0, 0, 0.062, 0.025, 0.031);
    }
    this.batch(grill);
    grill.add(this.smoke);
    for (let i = 0; i < 15; i++) this.smoke.add(new Mesh(this.wisp, this.vapour));
  }

  private rigConfetti() {
    const tones = [0xf13871, 0xffc21e, 0x15979a, 0xff6848, 0x9637ec, 0xfffbce];
    this.stand(this.paperFall, 4375.4, 0);
    this.paperFall.add(this.confetti);
    this.confetti.instanceMatrix.setUsage(DynamicDrawUsage);
    this.confetti.frustumCulled = false;
    const dye = new Color();
    for (let j = 0; j < this.confetti.count; j++)
      this.confetti.setColorAt(j, dye.setHex(tones[(j + Math.floor(j / 7)) % tones.length]!));
  }

  private flutter(time: number) {
    // Stagger release, tumble and drift. Leave the central lane clear at
    // eye level. Shrink each piece at release and on landing.
    const paper = this.scrap;
    for (let i = 0; i < this.confetti.count; i++) {
      const seed = i * 0.618033989;
      const p = (seed + time * (0.214 + 0.012 * (i % 9))) % 1;
      const gust = 6.283 * p + 13 * seed;
      const side = i % 2 === 0 ? -1 : 1;
      const offset = 2.79 + ((i * 7) % 41) * 0.086 + 0.632 * Math.sin(gust);
      paper.position.set(
        side * offset,
        5.94 - 5.833 * p * (0.83 + 0.17 * p),
        -0.1 + Math.cos(gust) * 0.424 + (((i * 13) % 37) - 18) * 0.187,
      );
      paper.rotation.set(p * 12 + seed, gust * 0.73, p * 11 - i);
      paper.scale.setScalar((0.67 + 0.09 * (i % 7)) * Math.min(1, 13 * p, 24 * (1 - p)));
      paper.updateMatrix();
      this.confetti.setMatrixAt(i, paper.matrix);
    }
    this.confetti.instanceMatrix.needsUpdate = true;
    this.confetti.getMatrixAt(0, this.scrap.matrix);
    this.shown.confettiFall = this.scrap.matrix.elements[13]!;
  }

  private cooking(time: number) {
    const lift = 0.5 - 0.5 * Math.cos(time * 2.41);
    this.cookArm.rotation.z = -0.177 + 0.645 * lift;
    this.tongs.rotation.z = 0.034 + 0.19 * Math.pow(lift, 2);
    this.shown.tongLift = this.cookArm.rotation.z;
    for (const [i, puff] of this.smoke.children.entries()) {
      const p = (time * 0.235 + i / this.smoke.children.length) % 1;
      const wave = p * 7 + 0.86 * i;
      const size = (0.41 + 1.21 * p) * Math.min(1, p * 11, (1 - p) * 6);
      puff.position.set(
        -0.157 + 0.204 * Math.sin(wave) + p * p * 0.931,
        1.075 + p * 2.684,
        0.075 + 0.164 * Math.cos(wave) - p * 0.231,
      );
      puff.scale.set(size, size * (1.17 + 0.083 * Math.sin(wave)), 1);
      puff.rotation.z = p * 4 + i;
    }
    this.shown.smokeRise = this.smoke.children[0]!.position.y;
  }
  private constructor(
    private readonly course: Course,
    private readonly textures: Texture[],
  ) {
    for (const t of textures) {
      t.flipY = false;
      t.colorSpace = SRGBColorSpace;
    }
    const [road, homes, crowd, mas, tree, flags, amps] = textures;
    road!.wrapS = road!.wrapT = MirroredRepeatWrapping;
    this.materials.GroveTarmac.map = road!;
    this.materials.GroveTerraces.map = homes!;
    this.materials.CarnivalPavements.map = crowd!;
    this.materials.LondonMas.map = mas!;
    this.materials.PlaneTrees.map = tree!;
    this.materials.CaribbeanFlags.map = flags!;
    this.materials.BassBins.map = amps!;
    this.root.add(this.float, this.dancers, this.flag, this.kitchen, this.paperFall);
    this.colours();
    this.masBand();
    this.root.add(this.selector);
    this.booth();
    this.lorry();
    this.streetKitchens();
    this.rigConfetti();
  }
  update(metres: number, time: number) {
    this.flag.visible = Math.abs(metres - 89) < 155;
    this.shown.flagFold = null;
    if (this.flag.visible) {
      const p = this.cloth.getAttribute('position');
      for (let i = 0; i < p.count; i++) {
        const u = (i % 25) / 24,
          v = Math.floor(i / 25) / 5;
        const wave = time * 3.15 - u * 8.9 + v * 0.85;
        p.setXYZ(
          i,
          -1.49 + u * (2.87 + 0.042 * Math.cos(wave)),
          (0.5 - v) * 1.52 + u * (0.077 * Math.sin(wave) - 0.212),
          u * 0.276 * Math.sin(wave),
        );
      }
      p.needsUpdate = true;
      this.shown.flagFold = p.getZ(24);
    }
    this.dancers.visible = Math.abs(metres - 1042.62) < 147;
    this.shown.masStep = null;
    this.shown.plumeTilt = null;
    if (this.dancers.visible) {
      this.step(time);
      this.shown.masStep = this.leftFoot.position.y - this.rightFoot.position.y;
      this.shown.plumeTilt = this.fan.rotation.z;
    }
    this.selector.visible = Math.abs(metres - 2138.25) < 147;
    this.shown.selectorCue = null;
    if (this.selector.visible) {
      this.cue.rotation.z = 0.301 + 0.791 * Math.sin(time * 2.38);
      this.shown.selectorCue = this.cue.rotation.z;
    }
    const distance = Math.abs(metres - 3090);
    this.float.visible = distance < 246;
    this.shown.panStrike = null;
    this.shown.panTravel = null;
    if (this.float.visible) {
      // Close on the band, ride alongside it, then let it pull away.
      // Blend the relative speed continuously, including at either edge.
      const gap = Math.max(0, distance - 32);
      const separation = 0.78 * (gap - 22 + 22 * Math.exp(-gap / 22));
      const d = metres + 3.85 + separation + 1.12 * Math.atan(0.016 * time - 0.49);
      this.stand(this.float, d, 4.3);
      this.shown.panTravel = d;
      // The deck follows the centre grade. Let each axle travel through the
      // suspension as the front and rear wheels reach a change in gradient.
      const pitch = this.float.rotation.x;
      for (const wheel of this.tyres) {
        const { x, z } = wheel.position;
        const road = this.course.pavedPlace(d - z, 4.3 + x, this.p);
        wheel.position.y =
          (road.y - this.float.position.y + 0.424 + z * Math.sin(pitch)) / Math.cos(pitch);
        wheel.rotation.x = -d / 0.426;
      }
      for (const [i, arm] of this.arms.entries()) {
        const phase = time * 7.65 + Math.floor(i / 2) * 1.461 + (i % 2) * Math.PI;
        arm.pivot.rotation.x = arm.strike - 0.381 * (1 + Math.cos(phase));
      }
      this.shown.panStrike = this.arms[0]!.pivot.rotation.x;
    }
    this.paperFall.visible = Math.abs(metres - 4375.4) < 122;
    this.shown.confettiFall = null;
    if (this.paperFall.visible) this.flutter(time);

    this.kitchen.visible = Math.abs(metres - 5613.8) < 145;
    this.shown.smokeRise = null;
    this.shown.tongLift = null;
    if (this.kitchen.visible) this.cooking(time);
  }
  sightline(metres: number, camera: Vector3, ahead: CoursePlace) {
    // Slide the target with the rider. A fixed point can swing through the
    // rear hemisphere as the rider passes the pole or the moving band.
    const stop = stops.find(([at]) => Math.abs(metres - at) < 68);
    if (!stop) return;
    const [at, lane, rise, lift] = stop;
    const t = Math.max(0, 1 - Math.abs(metres - at) / 68);
    const rider = this.course.place(metres, 0, this.p);
    const focus = this.course.place(metres + 14, lane, this.t);
    landmarkView(camera, ahead, rider, focus, t * t * (3 - 2 * t), rise, lift);
  }
  report() {
    return this.shown;
  }
  dispose() {
    this.root.clear();
    this.float.clear();
    this.smoke.clear();
    this.dancers.clear();
    for (const d of [
      this.sphere,
      this.cube,
      this.wheel,
      this.bowl,
      this.rim,
      this.drum,
      this.vapour,
      this.steam,
      this.wisp,
      this.confetti,
      this.paper,
      this.paperDye,
      this.cloth,
      this.costume,
      this.feather,
      this.disc,
      this.shade,
      ...this.parts,
      ...this.dyes.values(),
      ...Object.values(this.materials),
      ...this.textures,
    ])
      d.dispose();
    this.dyes.clear();
  }
}
