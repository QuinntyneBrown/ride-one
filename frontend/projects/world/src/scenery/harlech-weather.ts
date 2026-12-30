import { gradeView, roadView } from './road-view';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  BoxGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  TorusGeometry,
  BufferAttribute,
  PlaneGeometry,
  RepeatWrapping,
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  MirroredRepeatWrapping,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import { positionWorld, texture, vec3, vertexColor } from 'three/tsl';
import type { Course, CoursePlace } from './course';
const point = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
const views = [
  [80, 132, -15.7, 3.38],
  [3420, 3443, -1.35, 1.45],
  [10860, 10888, -0.64, 1.7],
  [11120, 11146, -0.32, 1.42],
] as const;

// Batch the hard edges, ropes and curved fittings of each moving object into
// one draw. Only the parent transforms change with the workout clock.
class Parts {
  private readonly parts: BufferGeometry[] = [];

  add(shape: BufferGeometry, tint: number, x: number, y: number, z: number) {
    const count = shape.getAttribute('position').count;
    const paint = new Float32Array(count * 3);
    const colour = new Color(tint);
    for (let i = 0; i < count; i++) colour.toArray(paint, i * 3);
    this.parts.push(shape.translate(x, y, z).setAttribute('color', new BufferAttribute(paint, 3)));
  }

  box(x: number, y: number, z: number, w: number, h: number, d: number, tint: number) {
    this.add(new BoxGeometry(w, h, d), tint, x, y, z);
  }

  join() {
    const body = mergeGeometries(this.parts);
    for (const part of this.parts) part.dispose();
    return body;
  }
}

function train() {
  const body = new Parts();
  const silver = 0xc8d5dc,
    charcoal = 0x1c2534,
    glass = 0x384853,
    red = 0xc72732;
  for (const direction of [-1, 1]) {
    // Class 158 pair. The front gangway divides the yellow cab and headlamps.
    const z = direction * 11.55;
    body.box(0, 0.64, z, 2.56, 0.68, 21.6, charcoal);
    body.box(0, 1.96, z, 2.73, 2.53, 22.78, silver);
    body.box(0, 3.29, z, 2.45, 0.18, 22.8, 0xb0bcc4);
    for (let i = -3; i <= 3; i++) body.box(0, 3.41, z + i * 2.8, 1.35, 0.16, 1.16, 0x7c8b9b);
    for (const s of [-1, 1]) {
      const x = 1.37 * s;
      body.box(x, 1, z, 0.04, 0.105, 22.75, red);
      body.box(x, 2.33, z, 0.04, 1.15, 22.8, charcoal);
      for (let i = -4; i <= 4; i++) {
        body.box(x * 1.014, 2.32, z + i * 1.82, 0.03, 0.96, 1.66, glass);
        body.box(
          x * 1.027,
          2.68,
          z + i * 1.82,
          0.02,
          0.12,
          1.63,
          i % 3 === 1 ? 0xbaac80 : 0x738da2,
        );
      }
      for (const end of [-1, 1]) {
        body.box(x * 1.02, 1.82, z + 9.38 * end, 0.075, 2.22, 1.38, red);
        body.box(x * 1.054, 2.23, z + 9.38 * end, 0.018, 0.9, 0.82, glass);
        body.box(x * 1.03, 1.83, z + 9.38 * end, 0.06, 2.15, 0.05, charcoal);
        for (const axle of [-1, 1])
          body.add(
            new CylinderGeometry(0.39, 0.39, 0.47, 10).rotateZ(Math.PI / 2),
            charcoal,
            s * 0.91,
            0.4,
            z + 7.5 * end + axle,
          );
      }
      const face = 23 * direction;
      body.box(0.87 * s, 1.96, face, 1, 2.59, 0.17, 0xffce30);
      body.box(0.88 * s, 2.43, face * 1.005, 0.84, 0.97, 0.11, charcoal);
      body.box(0.88 * s, 2.5, face * 1.008, 0.73, 0.67, 0.035, 0x586c77);
      body.box(0.91 * s, 1.31, face * 1.006, 0.56, 0.29, 0.1, charcoal);
      body.box(1.04 * s, 1.31, face * 1.01, 0.21, 0.21, 0.08, direction > 0 ? 0xfff6c9 : 0xff3c30);
    }
    body.box(0, 1.85, 23 * direction, 0.87, 2.84, 0.63, charcoal);
    body.box(0, 1.77, 23.33 * direction, 0.5, 2.06, 0.06, 0x56616d);
  }
  body.box(0, 1.91, 0, 2.15, 2.33, 0.87, charcoal);
  return body.join();
}

function hangingSign() {
  const p = new Parts(),
    brass = 0xf5ca62;
  for (const x of [-0.33, 0.33]) p.box(x, -0.115, 0, 0.03, 0.27, 0.04, 0x22262c);
  p.box(0, -0.67, 0, 1.22, 0.91, 0.09, brass);
  p.box(0, -0.67, 0, 1.15, 0.84, 0.115, 0x202833);
  p.add(new SphereGeometry(1, 12, 8).scale(0.26, 0.214, 0.081), brass, 0, -0.68, 0);
  p.add(new TorusGeometry(0.125, 0.03, 5, 10), brass, -0.267, -0.65, 0.069);
  p.add(new CylinderGeometry(0.048, 0.09, 0.34, 6).rotateZ(-0.9), brass, 0.287, -0.6, 0.048);
  p.box(0, -0.46, 0, 0.34, 0.045, 0.14, brass);
  p.box(0, -0.406, 0, 0.08, 0.072, 0.14, brass);
  p.box(0, -0.95, 0, 0.55, 0.038, 0.14, brass);
  return p.join();
}

function tyreSwing() {
  const p = new Parts();
  p.add(new TorusGeometry(0.324, 0.108, 8, 18), 0x24292b, 0, -1.98, 0);
  p.add(new TorusGeometry(0.32, 0.03, 6, 18), 0x515357, 0, -1.98, 0.093);
  for (const side of [-1, 1]) {
    p.box(side * 0.164, -0.87, 0, 0.058, 1.73, 0.061, 0x515049);
    p.box(side * 0.164, -1.64, 0, 0.058, 0.16, 0.058, 0x4c5048);
  }
  return p.join();
}

function pennants() {
  const pieces = new Parts();
  // This run is parallel to the 37.45% ramp, draped between two fence posts.
  for (let i = 0; i < 12; i++) {
    const run = (i + 0.5) * 0.68;
    const x = run * Math.hypot(1, 0.3745);
    const y = -0.22 * Math.sin((Math.PI * run) / 8.16);
    pieces.add(
      new CylinderGeometry(0.365, 0, 0.603, 3, 1, false, Math.PI / 2).scale(1, 1, 0.085),
      i % 3 === 1 ? 0xdf2637 : i % 3 === 2 ? 0xfffade : 0x128952,
      x,
      y - 0.28,
      0,
    );
  }
  return pieces.join();
}
// One original red silhouette across the five hinged panels. Apply both
// halves of the bicolour and the device to the same cloth to avoid z fighting.
function welshFlag() {
  const canvas = document.createElement('canvas');
  canvas.width = 300;
  canvas.height = 180;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#faf9ed';
  ctx.fillRect(0, 0, 300, 90);
  ctx.fillStyle = '#008858';
  ctx.fillRect(0, 90, 300, 90);
  ctx.fillStyle = '#c01932';
  ctx.fill(
    new Path2D(
      'M39 66 L55 53 67 51 61 34 86 49 95 46 120 65 103 64 118 82 104 80 113 95 150 88 127 62 120 32 114 14 171 33 219 66 195 59 184 76 164 66 170 91 195 96 Q239 123 245 89 L224 76 261 78 270 116 255 102 Q250 139 197 122 L204 140 230 152 195 156 170 118 149 145 133 154 111 153 128 143 137 120 101 116 82 130 72 153 37 153 59 141 68 116 52 100 37 103 40 85 63 92 88 106 81 80 55 84 64 72 76 67 51 71 Z',
    ),
  );
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  return new MeshBasicMaterial({ map, side: DoubleSide });
}
export class HarlechWeather {
  readonly root = new Group();
  readonly materials = {
    HarlechBanks: new MeshBasicNodeMaterial({ side: DoubleSide }),
    HarlechLane: new MeshBasicNodeMaterial({ side: DoubleSide }),
    GwyneddCottages: new MeshBasicMaterial({ side: DoubleSide }),
    WelshStone: new MeshBasicMaterial({ side: DoubleSide, vertexColors: true }),
    HarlechLocals: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.42 }),
    GwyneddSigns: new MeshBasicMaterial({ side: DoubleSide }),
    TremadogBay: new MeshBasicMaterial({
      side: DoubleSide,
      transparent: true,
      depthWrite: false,
      fog: false,
    }),
  };
  private readonly geo = new Set<BufferGeometry>();
  private readonly paint = new Map<number, MeshBasicMaterial>();
  private readonly ball = new SphereGeometry(1, 10, 7);
  private readonly box = new BoxGeometry();
  private readonly spectator = new Group();
  private readonly arm = new Group();
  private readonly flag = new Group();
  private readonly solid = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
  private readonly fabric = welshFlag();
  private readonly coachPaint = new MeshBasicMaterial({ vertexColors: true, transparent: true });
  private readonly carriages = new Mesh(train(), this.coachPaint);
  private readonly rail = new Group();
  private readonly sign = new Mesh(hangingSign(), this.solid);
  private readonly bunting = new Mesh(pennants(), this.solid);
  private readonly swing = new Mesh(tyreSwing(), this.solid);
  private readonly panels: Group[] = [];
  private readonly drops = new BufferGeometry();
  private readonly lines = new LineBasicMaterial({
    color: 0xc3cfd8,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  private readonly rain = new LineSegments(this.drops, this.lines);
  private readonly p = point();
  private readonly q = point();
  private readonly readings = {
    trainTravel: null as number | null,
    teaSwing: null as number | null,
    raceFlutter: null as number | null,
    tyreSwing: null as number | null,
    rainFall: null as number | null,
    spectatorWave: null as number | null,
    flagFold: null as number | null,
  };
  static async load(course: Course) {
    const results = await Promise.allSettled(
      [
        'penllech-cottages',
        'penllech-stone',
        'penllech-locals',
        'penllech-signs',
        'penllech-bay',
        'serpentine-asphalt',
        'serpentine-grass',
      ].map((k) => new TextureLoader().loadAsync('courses/' + k + '.webp')),
    );
    const images = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const failed = results.find((r) => r.status === 'rejected');
    if (failed) {
      for (const t of images) t.dispose();
      throw failed.reason;
    }
    return new HarlechWeather(course, images);
  }
  private colour(c: number) {
    let m = this.paint.get(c);
    if (!m) {
      m = new MeshBasicMaterial({ color: c, side: DoubleSide });
      this.paint.set(c, m);
    }
    return m;
  }
  private part(g: Group, c: number, pos: number[], size: number[], square = false) {
    const m = new Mesh(square ? this.box : this.ball, this.colour(c));
    m.position.set(pos[0]!, pos[1]!, pos[2]!);
    m.scale.set(size[0]!, size[1]!, size[2]!);
    g.add(m);
    return m;
  }
  private constructor(
    private readonly course: Course,
    private readonly textures: Texture[],
  ) {
    for (const t of textures) {
      t.flipY = false;
      t.colorSpace = SRGBColorSpace;
    }
    const [houses, stone, locals, signs, bay, asphalt, grass] = textures;
    stone!.wrapS = stone!.wrapT = MirroredRepeatWrapping;
    this.materials.GwyneddCottages.map = houses!;
    this.materials.WelshStone.map = stone!;
    this.materials.HarlechLocals.map = locals!;
    this.materials.GwyneddSigns.map = signs!;
    this.materials.TremadogBay.map = bay!;
    for (const tile of [asphalt!, grass!]) {
      tile.wrapS = tile.wrapT = RepeatWrapping;
      tile.anisotropy = 4;
    }
    // Two scales of the same aggregate. Only the broad, damp patches pick
    // up the blue sky. Retain the darker repairs painted into the mesh.
    const grit = texture(asphalt!, positionWorld.xz.div(3.5)).rgb;
    const wet = texture(asphalt!, positionWorld.xz.div(18)).r.smoothstep(0.105, 0.16);
    this.materials.HarlechLane.colorNode = vertexColor()
      .rgb.mul(grit.mul(3.6).add(0.304))
      .add(wet.mul(vec3(0.032, 0.047, 0.063)));
    this.materials.HarlechBanks.colorNode = vertexColor().rgb.mul(
      texture(grass!, positionWorld.xz.add(positionWorld.y.mul(0.54)).div(3.25))
        .rgb.mul(1.97)
        .add(0.61),
    );
    this.geo.add(this.box);
    this.geo.add(this.ball);
    this.geo.add(this.drops);
    for (const s of [-1, 1]) {
      this.part(this.spectator, 0x485058, [s * 0.098, 0.43, 0], [0.096, 0.41, 0.108]);
      this.part(this.spectator, 0x413c38, [s * 0.098, 0.082, -0.06], [0.099, 0.073, 0.16]);
    }
    this.part(this.spectator, 0x7c8a62, [0, 1.15, 0], [0.26, 0.42, 0.17]);
    this.part(this.spectator, 0xb8987c, [0, 1.67, 0], [0.14, 0.16, 0.13]);
    this.part(this.spectator, 0x5d6252, [0, 1.77, 0], [0.15, 0.08, 0.14]);
    this.part(this.spectator, 0x73825b, [-0.25, 1.13, 0], [0.082, 0.24, 0.09]);
    this.arm.position.set(0.2, 1.43, 0);
    this.arm.rotation.z = -0.67;
    this.part(this.arm, 0x71815a, [0.075, 0.162, 0], [0.084, 0.207, 0.09]);
    this.part(this.arm, 0xb49a7e, [0.11, 0.39, 0], [0.07, 0.1, 0.057]);
    this.spectator.add(this.arm);
    const place = (group: Group | Mesh, d: number, left: number, up: number, yaw = 0) => {
      const p = course.place(d, -left, this.p);
      group.position.set(p.x, p.y + up, p.z);
      group.rotation.order = 'YXZ';
      group.rotation.y = p.heading + yaw;
      this.root.add(group);
    };
    place(this.spectator, 11136, 2.46, 1.08, 1.31);
    place(this.rail, 108, 18, 1.38);
    this.rail.add(this.carriages);
    place(this.sign, 3432, 3.94, 3.47);
    place(this.bunting, 11122, 1.86, 2.94, Math.PI / 2);
    this.bunting.rotation.order = 'YZX';
    this.bunting.rotation.z = Math.atan(0.3745);
    place(this.swing, 13691, 14, 2.95, 0.44);
    // Match the gatehouse axis and the stair turrets in penllech.py.
    place(this.flag, 13728, 43, 0, 1.025);
    for (const side of [-1, 1]) {
      let parent = new Group();
      parent.position.set(5.2 * side, 21.3, -7.5);
      this.flag.add(parent);
      this.part(parent, 0xe6e9e8, [0, 3.34, 0], [0.14, 7.6, 0.14], true);
      for (let i = 0; i < 5; i++) {
        const joint = new Group();
        joint.position.set(i ? 0.92 : 0, i ? 0 : 6.8, 0);
        const cloth = new PlaneGeometry(0.92, 2.76);
        const uvs = cloth.getAttribute('uv');
        for (let j = 0; j < uvs.count; j++) uvs.setX(j, (i + uvs.getX(j)) / 5);
        this.geo.add(cloth);
        const strip = new Mesh(cloth, this.fabric);
        strip.position.set(0.46, -1.38, 0);
        joint.add(strip);
        parent.add(joint);
        parent = joint;
        this.panels.push(joint);
      }
    }
    this.drops.setAttribute('position', new Float32BufferAttribute(new Float32Array(48 * 6), 3));
    this.rain.frustumCulled = false;
    this.root.add(this.rain);
  }
  update(metres: number, time: number) {
    const r = this.course.place(metres, 0, this.p);
    this.rain.position.set(r.x, r.y, r.z);
    this.rain.rotation.y = r.heading;
    this.rain.visible = metres < 13100;
    this.readings.rainFall = null;
    if (this.rain.visible) {
      const coords = this.drops.attributes['position']!;
      for (let i = 0; i < 48; i++) {
        const phase = (time * (0.81 + 0.09 * (i % 4)) + i * 0.137) % 1,
          x = (((i * 13) % 47) - 23) * 0.31 + phase * 1.23,
          y = 6.3 * (1 - phase),
          z = -((i * 7) % 19) + 2;
        coords.setXYZ(i * 2, x, y, z);
        coords.setXYZ(i * 2 + 1, x + 0.054, y - 0.27, z + 0.028);
      }
      coords.needsUpdate = true;
      this.readings.rainFall = coords.getY(0);
    }
    this.rail.visible = metres < 260;
    // The return to the far end takes place at zero opacity, behind the
    // trees at the limits of the railway cutting.
    const phase = ((time + 15) % 30) - 15;
    this.carriages.position.z = phase * 5.6 - 15;
    this.coachPaint.opacity = Math.min(1, (15 - Math.abs(phase)) / 1.9);
    this.readings.trainTravel = this.rail.visible ? this.carriages.position.z : null;
    this.sign.visible = Math.abs(metres - 3432) < 123;
    this.sign.rotation.x = 0.16 * Math.sin(time * 2.19);
    this.readings.teaSwing = this.sign.visible ? this.sign.rotation.x : null;
    this.bunting.visible = Math.abs(metres - 11122) < 97;
    this.bunting.rotation.x = 0.195 + 0.35 * Math.sin(time * 4.78);
    this.readings.raceFlutter = this.bunting.visible ? this.bunting.rotation.x : null;
    this.swing.visible = Math.abs(metres - 13691) < 132;
    this.swing.rotation.x = 0.365 * Math.sin(time * 2.21 + 0.87);
    this.readings.tyreSwing = this.swing.visible ? this.swing.rotation.x : null;
    this.spectator.visible = Math.abs(metres - 11136) < 150;
    this.arm.rotation.z = -0.62 + 0.31 * Math.sin(time * 3.1);
    this.readings.spectatorWave = this.spectator.visible ? this.arm.rotation.z : null;
    this.flag.visible = Math.abs(metres - 13728) < 475;
    for (const [i, g] of this.panels.entries())
      g.rotation.y = 0.1 + 0.2 * Math.sin(time * 2.42 - i * 0.6);
    this.readings.flagFold = this.flag.visible ? this.panels[2]!.rotation.y : null;
  }

  frameView(metres: number, camera: Vector3, ahead: CoursePlace, reducedMotion: boolean) {
    // Use the local tangent through the hairpin. A distant point on the
    // road here is already on the opposite side of the bank.
    gradeView(this.course, metres, camera, ahead, reducedMotion, views, this.p, this.q);
    if (reducedMotion) return;
    const turn = Math.max(
      0,
      Math.min(1, (84 - Math.abs(metres - 13680)) / 60, (13728 - metres) / 43),
    );
    if (!turn) return;
    const gate = this.course.place(13728, -43, this.q);
    roadView(camera, ahead, this.p, gate.x, gate.z, turn * turn * (3 - 2 * turn), 0.51, 4.12, 7.5);
  }
  report() {
    return this.readings;
  }
  dispose() {
    this.root.clear();
    this.lines.dispose();
    this.fabric.map!.dispose();
    this.fabric.dispose();
    this.coachPaint.dispose();
    this.solid.dispose();
    for (const obj of [this.carriages, this.swing, this.sign, this.bunting]) obj.geometry.dispose();
    for (const x of [
      ...this.geo,
      ...this.paint.values(),
      ...Object.values(this.materials),
      ...this.textures,
    ])
      x.dispose();
  }
}
