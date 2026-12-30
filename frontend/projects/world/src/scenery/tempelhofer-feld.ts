import { roadView } from './road-view';
import {
  BoxGeometry,
  BufferGeometry,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshLambertNodeMaterial,
  MeshBasicNodeMaterial,
  RepeatWrapping,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
  type Texture,
} from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  vertexColor,
  mix,
  positionWorld,
  sin,
  smoothstep,
  texture,
  uniform,
  uv,
  vec2,
  vec3,
} from 'three/tsl';
import type { Course, CoursePlace } from './course';
// Each view follows the road heading. The offset never turns back towards a
// landmark after the bike passes it. Values are yaw, lift, pitch and setback.
const views = [
  [120, -0.04, 0.74, 0.72, 6.25],
  [2480, -0.47, 0.82, 2.3, 6.4],
  [4910, 0.14, 0.51, 2.42, 6.55],
  [7160, 0.085, 0.7, 1.1, 6.1],
  [9520, 0.41, 0.68, 2.11, 6.35],
  [12640, 0.16, 0.55, 1.51, 6.18],
] as const;

const scratch = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
export class TempelhoferFeld {
  readonly root = new Group();
  readonly materials = {
    Land: new MeshLambertNodeMaterial({ vertexColors: true, side: DoubleSide, flatShading: true }),
    Peaks: new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }),
    RunwaySlabs: new MeshBasicNodeMaterial({ side: DoubleSide }),
    TempelGrass: new MeshBasicNodeMaterial({ side: DoubleSide }),
    BerlinHorizon: new MeshBasicNodeMaterial({ side: DoubleSide, fog: false }),
    TerminalBays: new MeshBasicMaterial({ side: DoubleSide }),
    SkylarkGrass: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.44 }),
    AllmendeBeds: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.4 }),
    FieldVisitors: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.44 }),
    AirfieldSigns: new MeshBasicMaterial({ side: DoubleSide }),
  };
  private readonly foil = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
  private readonly cloth = [
    new MeshLambertMaterial({ color: 0xf14832, side: DoubleSide }),
    new MeshLambertMaterial({ color: 0xfffaee, side: DoubleSide }),
  ];
  private readonly box = new BoxGeometry();
  private readonly sphere = new SphereGeometry(1, 12, 8);
  private readonly paints = new Map<number, MeshBasicMaterial>();
  private readonly owned: BufferGeometry[] = [];
  private readonly time = uniform(0);
  private readonly kiteGroups: Group[] = [];
  private readonly cords: Mesh[] = [];
  private readonly skaters: Group[] = [];
  private readonly contact = new CircleGeometry(1, 16);
  private readonly shade = new MeshBasicMaterial({
    color: 0x2b2723,
    transparent: true,
    opacity: 0.41,
    depthWrite: false,
  });
  private readonly runners: Group[] = [];
  private readonly legs: Group[] = [];
  private readonly socks: Group[] = [];
  private readonly sockSegments: Group[][] = [];
  private readonly a = new Vector3();
  private readonly b = new Vector3();
  private readonly dir = new Vector3();
  private readonly up = new Vector3(0, 1, 0);
  private readonly point = scratch();
  private readonly poses = {
    kiteBank: null as number | null,
    runnerStride: null as number | null,
    windsockYaw: null as number | null,
  };
  static async load(course: Course) {
    const loader = new TextureLoader();
    const results = await Promise.allSettled(
      [
        'tempelhof-terminal',
        'tempelhof-meadow',
        'tempelhof-garden',
        'tempelhof-sky',
        'tempelhof-concrete',
        'tempelhof-sign',
        'tempelhof-park',
        'tempelhof-turf',
      ].map((n) => loader.loadAsync('courses/' + n + '.webp')),
    );
    const maps = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : [])),
      err = results.find((r) => r.status === 'rejected');
    if (err) {
      for (const m of maps) m.dispose();
      throw err.reason;
    }
    return new TempelhoferFeld(course, maps);
  }
  private constructor(
    private readonly course: Course,
    private readonly maps: Texture[],
  ) {
    for (const m of maps) {
      m.flipY = false;
      m.colorSpace = SRGBColorSpace;
    }
    this.materials.TerminalBays.map = maps[0]!;
    this.materials.SkylarkGrass.map = maps[1]!;
    this.materials.AllmendeBeds.map = maps[2]!;
    this.materials.AirfieldSigns.map = maps[5]!;
    this.materials.FieldVisitors.map = maps[6]!;
    for (const i of [4, 7]) maps[i]!.wrapS = maps[i]!.wrapT = RepeatWrapping;
    // Keep paint legible on the shaded side of the fuselage and tent folds.
    this.materials.Land.emissiveNode = vertexColor().rgb.mul(0.26);
    const xy = positionWorld.xz;
    const slabs = texture(maps[4]!, xy.mul(0.13)).rgb;
    const aggregate = texture(maps[4]!, xy.mul(0.74)).rgb;
    const concrete = mix(slabs, aggregate, 0.31).mul(0.79);
    // GLTF flips Blender's second coordinate. Keep transverse joints in
    // road metres so both the compressed straights and curves line up.
    const d = uv().y.oneMinus();
    const across = uv().x;
    const grid = vec2(across.div(5.5).add(slabs.r.mul(0.016)), d.div(8.3)).fract();
    const joint = smoothstep(0.001, 0.014, grid.x).mul(smoothstep(0.001, 0.008, grid.y));
    const strip = (start: number, end: number) =>
      smoothstep(start, start + 66, d).mul(smoothstep(end - 66, end, d).oneMinus());
    const runway = strip(-250, 1880).add(strip(4440, 6280)).add(strip(10800, 12300));
    const asphalt = mix(aggregate, slabs, 0.37).mul(0.39);
    const ruts = smoothstep(0.17, 0.84, sin(across.mul(2.7).add(slabs.r.mul(1.6)))).mul(
      smoothstep(1, 8, across.abs()).oneMinus(),
    );
    this.materials.RunwaySlabs.colorNode = mix(asphalt, concrete, runway)
      .mul(joint.mul(0.37).add(0.63))
      .mul(ruts.mul(-0.15).add(1));
    const turf = texture(maps[7]!, xy.mul(0.19)).rgb;
    const variation = texture(maps[7]!, xy.mul(0.022)).r;
    this.materials.TempelGrass.colorNode = mix(
      turf.mul(vec3(0.82, 0.99, 0.76)),
      vec3(0.39, 0.35, 0.105),
      smoothstep(0.22, 0.52, variation).mul(0.7),
    );
    const sky = uv().add(
      vec2(
        sin(this.time.mul(0.018))
          .mul(0.009)
          .mul(smoothstep(0.18, 0.44, uv().y.oneMinus())),
        0,
      ),
    );
    this.materials.BerlinHorizon.colorNode = texture(maps[3]!, sky).rgb;
    for (let i = 0; i < 4; i++) {
      const kite = new Group(),
        span = i ? 3.3 : 5.2;
      // Arch the foil across its span, then bulge individual inflated cells.
      // Shared vertices are painted once, keeping a single mesh per sail.
      const position: number[] = [],
        paint: number[] = [];
      const base = [0xffce24, 0x21bfa6, 0xff643b, 0x5195eb][i]!;
      const point = (x: number, v: number, bulge: number, shade: number, c: number) => {
        position.push(
          x * span,
          2.25 * (1 - x * x) - v * 2.65 + bulge,
          1.33 * v - 0.65 * x * x + bulge,
        );
        const tint = new Color(c).multiplyScalar(shade);
        paint.push(tint.r, tint.g, tint.b);
      };
      for (let j = 0; j < 16; j++) {
        const x0 = (j - 8) / 8,
          x1 = x0 + 0.125;
        const section = (v0: number, v1: number, c: number) => {
          for (const [x, y, m, n] of [
            [x0, x0 + 0.0625, 0, 0.12],
            [x0 + 0.0625, x1, 0.12, 0],
          ] as const) {
            const a = () => point(x, v0, m, 0.82 + m, c);
            const b = () => point(y, v0, n, 0.84 + n, c);
            const d = () => point(x, v1, m, 0.94 + m, c);
            const e = () => point(y, v1, n, 0.94 + n, c);
            a();
            b();
            e();
            a();
            e();
            d();
          }
        };
        section(0, 0.16, 0x1e2837);
        section(0.16, 0.9, j === 0 || j === 15 ? 0x273343 : j === 4 || j === 11 ? 0xfff9e5 : base);
        section(0.9, 1, 0x253445);
      }
      const geometry = new BufferGeometry();
      geometry.setAttribute('position', new Float32BufferAttribute(position, 3));
      geometry.setAttribute('color', new Float32BufferAttribute(paint, 3));
      this.owned.push(geometry);
      kite.add(new Mesh(geometry, this.foil));
      this.kiteGroups.push(kite);
      this.root.add(kite);
      const skater = new Group();
      skater.add(this.boarder([0x20415b, 0x2c8c8f, 0xbc5343, 0x5953a4][i]!));
      this.shadow(skater);
      this.skaters.push(skater);
      this.root.add(skater);
      for (let side = 0; side < 2; side++) {
        const line = new Mesh(this.box, this.paint(0x716d63));
        this.cords.push(line);
        this.root.add(line);
      }
    }
    for (let i = 0; i < 3; i++) {
      const r = new Group();
      this.shadow(r);
      this.person(r, [0xc0674b, 0x5b80a6, 0xc49940][i]!, true);
      this.root.add(r);
      this.runners.push(r);
    }
    for (const [i, d] of [4924, 12659].entries()) {
      const p = course.place(d, i ? 7.0 : 26.3);
      const root = new Group();
      root.position.set(p.x, p.y + 8.47, p.z);
      const segments: Group[] = [];
      let parent = root;
      for (let j = 0; j < 5; j++) {
        const part = new Group();
        if (j) part.position.z = 0.84;
        const geo = new CylinderGeometry(
          0.57 - (j + 1) * 0.047,
          0.57 - j * 0.047,
          0.864,
          12,
          1,
          true,
        );
        this.owned.push(geo);
        const mesh = new Mesh(geo, this.cloth[j % 2]!);
        mesh.rotation.x = Math.PI / 2;
        mesh.position.z = 0.42;
        part.add(mesh);
        parent.add(part);
        segments.push(part);
        parent = part;
      }
      this.socks.push(root);
      this.sockSegments.push(segments);
      this.root.add(root);
    }
    this.update(0, 0);
  }
  private paint(c: number) {
    let m = this.paints.get(c);
    if (!m) {
      m = new MeshBasicMaterial({ color: c, side: DoubleSide });
      this.paints.set(c, m);
    }
    return m;
  }
  private shape(
    parent: Group,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    box = false,
  ) {
    const part = new Mesh(box ? this.box : this.sphere, this.paint(c));
    part.position.set(x, y, z);
    part.scale.set(w, h, d);
    parent.add(part);
    return part;
  }
  private shadow(g: Group) {
    const patch = new Mesh(this.contact, this.shade);
    patch.scale.set(0.46, 1.3, 1);
    patch.rotation.x = -Math.PI / 2;
    patch.position.set(0.19, 0.026, 0.36);
    g.add(patch);
  }
  private boarder(shirt: number) {
    // The rider pivots as a unit around the board. Bake the limbs, deck,
    // wheels and bar once so each boarder costs just one opaque draw call.
    const rider = new Group();
    this.person(rider, shirt, false);
    this.shape(rider, 0, 0.18, 0, 0.51, 0.081, 1.53, 0xb7793d, true);
    this.shape(rider, 0, 1.37, -0.42, 0.96, 0.068, 0.068, 0xee5a35, true);
    for (const z of [-0.54, 0.54])
      for (const x of [-0.29, 0.29]) this.shape(rider, x, 0.112, z, 0.088, 0.116, 0.116, 0x1f6591);
    rider.updateMatrixWorld();
    const parts: BufferGeometry[] = [];
    rider.traverse((node) => {
      if (!(node instanceof Mesh)) return;
      const geom: BufferGeometry = node.geometry.clone().applyMatrix4(node.matrixWorld);
      const tint: Color = node.material.color;
      const count = geom.getAttribute('position').count;
      const colors = new Float32BufferAttribute(new Float32Array(3 * count), 3);
      for (let j = 0; j < count; j++) colors.setXYZ(j, tint.r, tint.g, tint.b);
      geom.setAttribute('color', colors);
      parts.push(geom);
    });
    const geometry = mergeGeometries(parts);
    this.owned.push(geometry);
    for (const part of parts) part.dispose();
    return new Mesh(geometry, this.foil);
  }
  private person(g: Group, shirt: number, runs: boolean) {
    for (const side of [-1, 1]) {
      const leg = new Group();
      leg.position.set(side * 0.116, runs ? 0.91 : 1.07, side * (runs ? 0.006 : 0.19));
      this.shape(leg, 0, -0.2, 0, 0.136, 0.235, 0.146, 0x46525e);
      this.shape(leg, 0, -0.53, 0.008, 0.096, 0.246, 0.105, 0xbb8b69);
      this.shape(leg, 0, -0.84, -0.078, 0.105, 0.089, 0.183, 0x6c625c);
      g.add(leg);
      if (runs) this.legs.push(leg);
      else leg.rotation.x = side * 0.23;
      this.shape(
        g,
        side * 0.29,
        runs ? 1.28 : 1.36,
        runs ? side * 0.1 : -0.092,
        0.103,
        0.24,
        0.103,
        0xbe916d,
      );
      this.shape(
        g,
        side * 0.33,
        runs ? 1.13 : 1.34,
        runs ? -0.16 : -0.27,
        0.09,
        0.095,
        0.19,
        0xbb8b69,
      );
    }
    this.shape(g, 0, runs ? 1.23 : 1.36, 0, 0.284, 0.38, 0.18, shirt);
    this.shape(g, 0, runs ? 1.76 : 1.84, -0.01, 0.151, 0.184, 0.15, 0xc39a7a);
    this.shape(g, 0, runs ? 1.87 : 1.95, 0.016, 0.16, 0.105, 0.157, runs ? 0x62534a : 0x4d6167);
  }
  update(metres: number, t: number) {
    this.time.value = t;
    this.poses.kiteBank = this.poses.runnerStride = this.poses.windsockYaw = null;
    const near = Math.abs(metres - 4910) < 420;
    for (const [i, kite] of this.kiteGroups.entries()) {
      const skater = this.skaters[i]!;
      skater.visible = kite.visible = near;
      const l = this.cords[i * 2]!,
        r = this.cords[i * 2 + 1]!;
      l.visible = r.visible = near;
      if (!near) continue;
      const p = this.course.place(
        4921 + i * 21 + 4 * Math.sin(t * 0.16 + i),
        [-6.2, 13.4, 2.4, 9.5][i]! + 1.1 * Math.cos(t * 0.17 + i),
        this.point,
      );
      skater.position.set(p.x, p.y + 0.068, p.z);
      skater.rotation.y = p.heading - 0.16;
      skater.children[0]!.rotation.z = 0.09 * Math.sin(t * 0.46 + i);
      const q = this.course.place(
        4934 + i * 21 + 2.7 * Math.sin(t * 0.37 + i),
        i === 0
          ? -10.25 + 2.5 * Math.cos(t * 0.41)
          : (i === 1 ? 13 : i === 2 ? 0 : 17) + 4.6 * Math.cos(t * 0.44 + i),
        this.point,
      );
      kite.position.set(q.x, q.y + [8.4, 10.5, 16.2, 24][i]! + 0.82 * Math.sin(t * 0.63 + i), q.z);
      kite.rotation.set(
        0.21 * Math.sin(t * 0.46 + i),
        q.heading + 0.17,
        (i % 2 ? -0.35 : 0.31) + 0.19 * Math.sin(t * 0.61 + i),
      );
      if (i === 0) this.poses.kiteBank = kite.rotation.z;
      for (const [s, line] of [
        [-1, l],
        [1, r],
      ] as const) {
        this.a
          .set(s * 0.41, 1.37, -0.42)
          .applyEuler(skater.children[0]!.rotation)
          .applyEuler(skater.rotation)
          .add(skater.position);
        this.b
          .set(s * (i ? 2.5 : 4.3), 0.52, 0.27)
          .applyEuler(kite.rotation)
          .add(kite.position);
        this.dir.copy(this.b).sub(this.a);
        line.position.copy(this.a).lerp(this.b, 0.5);
        line.scale.set(0.034, this.dir.length(), 0.034);
        line.quaternion.setFromUnitVectors(this.up, this.dir.normalize());
      }
    }
    for (const [i, runner] of this.runners.entries()) {
      runner.visible = Math.abs(metres - 7160) < 360;
      if (!runner.visible) continue;
      const q = this.course.place(
          7175 + i * 6.1 + 5.8 * Math.sin(t * 0.19 + i),
          -3.2 - i * 0.37,
          this.point,
        ),
        phase = t * 5.4 + i;
      runner.position.set(q.x, q.y + 0.06, q.z);
      runner.rotation.y = q.heading + 0.19;
      this.legs[2 * i]!.rotation.x = 0.54 * Math.sin(phase);
      this.legs[2 * i + 1]!.rotation.x = -0.54 * Math.sin(phase);
      if (!i) this.poses.runnerStride = this.legs[0]!.rotation.x;
    }
    for (const [i, sock] of this.socks.entries()) {
      sock.visible = Math.abs(metres - (i ? 12640 : 4910)) < 380;
      if (!sock.visible) continue;
      sock.rotation.y = 0.22 + 0.27 * Math.sin(t * 0.7 + i);
      for (const [j, s] of this.sockSegments[i]!.entries()) {
        s.rotation.x = 0.052 + 0.075 * Math.sin(t * 2.7 - j * 0.63);
        s.rotation.y = 0.065 * Math.sin(t * 1.9 - j * 0.64);
      }
      if (i === 1) this.poses.windsockYaw = sock.rotation.y;
    }
  }
  frameView(metres: number, camera: Vector3, ahead: CoursePlace) {
    for (const [at, yaw, lift, pitch, back] of views) {
      const gap = Math.abs(at - metres);
      if (gap >= 75) continue;
      const r = this.course.place(metres, 0, this.point);
      const t = Math.min(1, (75 - gap) / 59);
      roadView(
        camera,
        ahead,
        r,
        r.x - 14 * Math.sin(r.heading + yaw),
        r.z - 14 * Math.cos(r.heading + yaw),
        t * t * (3 - 2 * t),
        lift,
        pitch,
        back,
      );
      break;
    }
  }
  report() {
    return this.poses;
  }
  dispose() {
    this.root.clear();
    for (const item of [
      this.box,
      this.sphere,
      this.foil,
      this.contact,
      this.shade,
      ...this.cloth,
      ...this.owned,
      ...this.paints.values(),
      ...Object.values(this.materials),
      ...this.maps,
    ])
      item.dispose();
  }
}
