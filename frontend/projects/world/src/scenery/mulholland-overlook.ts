import { roadView } from './road-view';
import { positionWorld, sin, vertexColor } from 'three/tsl';
import {
  BoxGeometry,
  BufferAttribute,
  CircleGeometry,
  ConeGeometry,
  BufferGeometry,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Course, CoursePlace } from './course';
const point = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
// Centre, turn from the rider's heading in degrees (+left), eye lift,
// sightline height above the grade and follow distance, all in metres.
const stops = [
  [80, -3.2, 0.31, 0.64, 5.34],
  [2630, 41.5, 1.34, -0.46, 5.95],
  [5190, -28, 0.54, 1.91, 5.61],
  [8270, 35, 0.28, 1.95, 5.7],
  [12060, -50.5, 2.29, -1.38, 6.19],
  [16420, 49, 2.93, -2.02, 6.56],
] as const;
function roadsterBody() {
  const vertices: number[] = [],
    indices: number[] = [];
  for (const [i, [z, w, y]] of [
    [-2.15, 0.72, 0.62],
    [-1.81, 0.92, 0.81],
    [-0.74, 0.96, 0.88],
    [0.4, 0.94, 0.83],
    [1.55, 0.92, 0.84],
    [2.06, 0.8, 0.71],
  ].entries()) {
    for (const [x, up] of [
      [-w! * 0.84, 0.33],
      [-w!, y! - 0.13],
      [-w! * 0.85, y!],
      [w! * 0.85, y!],
      [w!, y! - 0.13],
      [w! * 0.84, 0.33],
    ])
      vertices.push(x!, up!, z!);
    if (i)
      for (let j = 0; j < 6; j++) {
        const a = (i - 1) * 6 + j,
          b = (i - 1) * 6 + ((j + 1) % 6);
        indices.push(a, a + 6, b + 6, a, b + 6, b);
      }
  }
  for (let j = 1; j < 5; j++) indices.push(0, j, j + 1, 30, 31 + j, 30 + j);
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
function fanLeaf() {
  const v: number[] = [0, 0, 0];
  const f: number[] = [];
  for (let i = 0; i <= 38; i++) {
    const a = (i - 19) * 0.058;
    const length = (i % 2 ? 1.57 : 1.094) * (1 + 0.14 * Math.cos(2 * a));
    v.push(length * Math.sin(a), 0.063 * (i % 2) - 0.37 * length * length, -length * Math.cos(a));
    if (i) f.push(0, i, i + 1);
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(v, 3));
  geo.setIndex(f);
  geo.computeVertexNormals();
  return geo;
}

function sweptWing() {
  const geo = new BufferGeometry();
  const v: number[] = [],
    f: number[] = [];
  for (const side of [-1, 1]) {
    const start = v.length / 3;
    for (const [x, y, z] of [
      [0, 0, -2.29],
      [5.26, 0.51, 0.385],
      [9.34, 1.01, 2.78],
      [9.64, 1.89, 3.19],
    ] as const) {
      const span = x === 0 ? 4.03 : x < 8 ? 2.17 : x < 9.5 ? 0.78 : 0.44;
      for (const [lift, a] of [
        [0, 0],
        [0.16, 0.34],
        [0, 1],
        [-0.105, 0.38],
      ] as const) {
        v.push(x * side, y + lift, z + span * a);
      }
      const j = v.length / 3 - 4;
      if (j > start)
        for (let k = 0; k < 4; k++) {
          const i = j + k,
            b = j + ((k + 1) % 4);
          f.push(i, b, b - 4, i, b - 4, i - 4);
        }
    }
  }
  geo.setAttribute('position', new Float32BufferAttribute(v, 3));
  geo.setIndex(f);
  geo.computeVertexNormals();
  return geo;
}

export class MulhollandOverlook {
  readonly root = new Group();
  readonly materials = {
    RidgePavement: new MeshBasicNodeMaterial({ side: DoubleSide }),
    CanyonPlants: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.45 }),
    LosAngelesBasin: new MeshBasicMaterial({
      side: DoubleSide,
      transparent: true,
      depthWrite: false,
    }),
    ValleyGrid: new MeshBasicMaterial({ side: DoubleSide, transparent: true, depthWrite: false }),
    MountLeeSlope: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.36 }),
    MountLeeLetters: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.41 }),
    MulhollandSigns: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.43 }),
  };
  private readonly p = point();
  private readonly t = point();
  private readonly car = new Group();
  private readonly sage = new Group();
  private readonly palm = new Group();
  private readonly fans: Group[] = [];
  private readonly frond = fanLeaf();
  private readonly quail = new Group();
  private readonly plume = new Group();
  private readonly beak = new Group();
  private readonly freeway = new Group();
  private readonly visitor = new Group();
  private readonly shoulders = new Group();
  private readonly scope = new Group();
  private readonly plane = new Group();
  private readonly wing = sweptWing();
  private readonly body = roadsterBody();
  private readonly cube = new BoxGeometry(1, 1, 1);
  private readonly ball = new SphereGeometry(1, 12, 8);
  private readonly wheel = new CylinderGeometry(1, 1, 1, 16);
  private readonly blade = new PlaneGeometry(2.85, 1.65);
  private readonly foliage = new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.43 });
  private readonly paints = new Map<number, MeshLambertMaterial>();
  private readonly tyres: Group[] = [];
  private readonly coyote = new Group();
  private readonly muzzle = new Group();
  private readonly ear = new ConeGeometry(1, 1, 7);
  private readonly finish = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  private readonly parts: BufferGeometry[] = [];
  private readonly disc = new CircleGeometry(1, 20).rotateX(-Math.PI / 2);
  private readonly shade = new MeshBasicMaterial({
    color: 0x2a1921,
    opacity: 0.51,
    transparent: true,
    depthWrite: false,
  });
  private readonly shown = {
    freewayTravel: null as number | null,
    palmBend: null as number | null,
    quailCall: null as number | null,
    planeBank: null as number | null,
    scopePan: null as number | null,
    wheelRoll: null as number | null,
    coyoteLift: null as number | null,
    carTravel: null as number | null,
    sageSway: null as number | null,
    viewerTurn: null as number | null,
  };
  static async load(course: Course) {
    const res = await Promise.allSettled(
      ['plants', 'downtown', 'valley', 'letters', 'signs', 'lee'].map((n) =>
        new TextureLoader().loadAsync('courses/mulholland-' + n + '.webp'),
      ),
    );
    const imgs = res.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : [])),
      fail = res.find((r) => r.status === 'rejected');
    if (fail) {
      for (const img of imgs) img.dispose();
      throw fail.reason;
    }
    return new MulhollandOverlook(course, imgs);
  }
  private material(c: number) {
    let m = this.paints.get(c);
    if (!m) {
      m = new MeshLambertMaterial({ color: c, side: DoubleSide });
      this.paints.set(c, m);
    }
    return m;
  }
  private part(
    g: Group,
    geo: BufferGeometry,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const m = new Mesh(geo, this.material(c));
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    g.add(m);
    return m;
  }
  private constructor(
    private readonly course: Course,
    private readonly images: Texture[],
  ) {
    const [plant, basin, valley, letters, signs, lee] = images as [
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
    ];
    for (const img of images) {
      img.colorSpace = SRGBColorSpace;
      img.flipY = false;
    }
    this.materials.CanyonPlants.map = plant;
    this.materials.LosAngelesBasin.map = basin;
    this.materials.ValleyGrid.map = valley;
    this.materials.MountLeeLetters.map = letters;
    this.materials.MountLeeSlope.map = lee;
    this.materials.MulhollandSigns.map = signs;
    this.materials.RidgePavement.colorNode = vertexColor().rgb.mul(
      sin(positionWorld.x.mul(72).add(positionWorld.z.mul(89)))
        .mul(0.034)
        .add(0.96),
    );
    this.convertible();
    this.coyoteAtTurnout();
    this.fanPalm();
    this.quailAtLee();
    this.freewayTraffic();
    this.foliage.map = plant;
    const uv = this.blade.attributes['uv']!;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, 2 / 3 + uv.getX(i) / 3, 1 - uv.getY(i));
    }
    const sage = course.place(5220, 5.95, this.p);
    this.sage.position.set(sage.x, sage.y - 0.17, sage.z);
    for (let i = 0; i < 4; i++) {
      const m = new Mesh(this.blade, this.foliage);
      m.position.set(i * 0.58, 0.78, -i * 0.67);
      m.rotation.y = 0.55 * i;
      this.sage.add(m);
    }
    this.lookout();
    this.flyover();
    this.root.add(this.car, this.coyote, this.sage, this.visitor);
  }
  // Rigid details share one vertex-coloured mesh per joint. Keep the wheels
  // and head free to move, even on Low, without drawing each bolt separately.
  private batch(parent: Group) {
    const parts: BufferGeometry[] = [];
    for (const object of [...parent.children]) {
      if (object instanceof Group) this.batch(object);
      if (!(object instanceof Mesh) || !(object.material instanceof MeshLambertMaterial)) continue;
      object.updateMatrix();
      const geometry: BufferGeometry = object.geometry.clone().applyMatrix4(object.matrix);
      geometry.deleteAttribute('uv');
      const colours = new Float32Array(3 * geometry.getAttribute('position').count);
      for (let j = 0; j < colours.length; j += 3) object.material.color.toArray(colours, j);
      geometry.setAttribute('color', new BufferAttribute(colours, 3));
      parts.push(geometry);
      object.removeFromParent();
    }
    if (!parts.length) return;
    const merged = mergeGeometries(parts);
    this.parts.push(merged);
    parent.add(new Mesh(merged, this.finish));
    for (const part of parts) part.dispose();
  }

  private shadow(parent: Group, x: number, y: number, z: number, width: number, depth: number) {
    const mark = new Mesh(this.disc, this.shade);
    mark.scale.set(width, 1, depth);
    mark.position.set(x, y, z);
    parent.add(mark);
  }

  private convertible() {
    const chrome = 0xe7e1ca,
      red = 0xdc2918,
      leather = 0xffcb8e,
      dark = 0x282025;
    const car = this.car;
    car.add(new Mesh(this.body, this.material(red)));
    this.part(car, this.cube, dark, 0, 0.864, 0.04, 1.52, 0.049, 1.53);
    this.part(car, this.cube, chrome, 0, 0.884, 0.764, 1.57, 0.039, 0.06);
    this.part(car, this.cube, 0x733b2b, 0, 1.004, 0.58, 1.39, 0.3, 0.21);
    this.part(car, this.cube, leather, 0, 1.07, 0.66, 1.37, 0.169, 0.16);
    this.part(car, this.cube, 0x748da6, 0, 1.076, -0.64, 1.52, 0.524, 0.048).rotation.x = 0.467;
    this.part(car, this.cube, chrome, 0, 1.32, -0.518, 1.61, 0.05, 0.053);
    this.part(car, this.cube, chrome, 0, 0.467, 2.093, 1.77, 0.113, 0.144);
    this.part(car, this.cube, chrome, 0, 0.443, -2.147, 1.65, 0.105, 0.106);
    this.part(car, this.cube, dark, 0, 0.615, 2.074, 1.47, 0.126, 0.038);
    this.part(car, this.cube, 0xe6b968, 0, 0.575, 2.103, 0.334, 0.16, 0.025);
    for (const s of [-1, 1]) {
      this.part(car, this.cube, chrome, s * 0.77, 1.094, -0.635, 0.047, 0.54, 0.046).rotation.x =
        0.467;
      this.part(car, this.cube, red, s * 0.802, 0.734, 1.36, 0.114, 0.205, 1.46).rotation.x = 0.039;
      this.part(car, this.cube, chrome, s * 0.837, 0.839, 1.35, 0.045, 0.041, 1.46).rotation.x =
        0.039;
      this.part(car, this.cube, chrome, s * 0.936, 0.583, 0.022, 0.031, 0.053, 3.02);
      this.part(car, this.ball, chrome, s * 0.974, 1.017, -0.454, 0.108, 0.055, 0.071);
      this.part(car, this.cube, chrome, s * 0.81, 0.948, -0.451, 0.3, 0.05, 0.043).rotation.z =
        s * 0.492;
      this.part(car, this.cube, 0xffe990, s * 0.53, 0.606, -2.163, 0.31, 0.149, 0.033);
      this.part(car, this.cube, 0xff240b, s * 0.651, 0.63, 2.107, 0.244, 0.106, 0.061);
      this.part(car, this.cube, leather, s * 0.387, 1.02, 0.255, 0.607, 0.38, 0.18).rotation.x =
        0.136;
      this.part(car, this.ball, leather, s * 0.387, 1.225, 0.296, 0.166, 0.123, 0.085);
      for (const z of [-1.29, 1.34]) {
        const tyre = new Group();
        this.tyres.push(tyre);
        tyre.position.set(s * 0.851, 0.335, z);
        car.add(tyre);
        for (const [depth, w, r, c] of [
          [0, 0.221, 0.335, 0x211d20],
          [0.108, 0.019, 0.265, 0xffefd1],
          [0.12, 0.019, 0.193, dark],
          [0.13, 0.024, 0.163, chrome],
          [0.152, 0.019, 0.057, red],
        ] as const) {
          this.part(tyre, this.wheel, c, s * depth, 0, 0, r, w, r).rotation.z = Math.PI * 0.5;
        }
        for (let i = 0; i < 6; i++) {
          const phase = (i * Math.PI) / 3;
          this.part(
            tyre,
            this.ball,
            0x534943,
            s * 0.147,
            0.121 * Math.cos(phase),
            0.121 * Math.sin(phase),
            0.013,
            0.032,
            0.021,
          ).rotation.x = phase;
        }
      }
    }
    // One driver behind the wheel, with two forearms extending to the rim.
    this.part(car, this.ball, 0x32857d, -0.386, 1.078, -0.02, 0.236, 0.285, 0.165);
    this.part(car, this.ball, 0xb37450, -0.386, 1.382, -0.064, 0.118, 0.146, 0.123);
    this.part(car, this.ball, 0x423330, -0.386, 1.466, -0.041, 0.131, 0.109, 0.132);
    this.part(car, this.ball, dark, -0.386, 1.059, -0.348, 0.176, 0.13, 0.052);
    for (const x of [-0.57, -0.202]) {
      this.part(car, this.ball, 0xb37450, x, 1.104, -0.213, 0.064, 0.078, 0.178).rotation.x = 0.37;
    }
    this.shadow(car, 0, 0.013, 0.09, 1.054, 2.304);
    this.batch(car);
  }

  private drive(metres: number, time: number) {
    this.car.visible = metres < 650 || Math.abs(metres - 8300) < 160;
    this.shown.carTravel = this.shown.wheelRoll = null;
    if (!this.car.visible) return;
    const lane = 2.36;
    // Let it disappear around the next bend instead of cutting it off
    // directly ahead of the handlebars.
    const gap =
      metres < 650 ? Math.max(0, metres - 470) : Math.max(0, Math.abs(metres - 8300) - 38);
    const separation = 0.83 * (gap - 19 + 19 * Math.exp(-gap / 19));
    const d = metres + 14 + separation + 3.55 * Math.sin(time * 0.16);
    const p = this.course.pavedPlace(d, lane, this.p);
    this.car.position.set(p.x, p.y, p.z);
    this.car.rotation.set(p.pitch, p.heading, 0, 'YXZ');
    // The front wheels crest a rise before the chassis does. Project each
    // contact patch along the bend and give its hub an independent travel.
    const cos = Math.cos(p.pitch),
      sin = Math.sin(p.pitch);
    const ux = Math.cos(p.heading),
      uz = -Math.sin(p.heading);
    for (const tyre of this.tyres) {
      const { x, z } = tyre.position;
      const px = p.x + ux * x - uz * z * cos,
        pz = p.z + uz * x + ux * z * cos;
      let along = d - z;
      for (let i = 0; i < 2; i++) {
        const nearest = this.course.place(along, lane + x, this.t);
        along -=
          (px - nearest.x) * Math.sin(nearest.heading) +
          (pz - nearest.z) * Math.cos(nearest.heading);
      }
      const road = this.course.pavedPlace(along, lane + x, this.t);
      tyre.position.y = 0.334 + (road.y - p.y + z * sin) / cos;
      tyre.rotation.x = -d / 0.335;
    }
    this.shown.carTravel = d;
    this.shown.wheelRoll = this.tyres[0]!.rotation.x;
  }

  private coyoteAtTurnout() {
    const ledge = this.course.place(2634, -8.95, this.p);
    const body = this.coyote,
      head = this.muzzle;
    body.position.set(ledge.x, ledge.y + 0.36, ledge.z);
    body.rotation.y = ledge.heading - 0.22;
    body.scale.setScalar(1.34);
    const coat = 0xd59b56,
      dark = 0x48352d,
      throat = 0xffdb9e;
    this.part(body, this.ball, coat, 0, 0.538, 0.034, 0.157, 0.227, 0.414);
    this.part(body, this.ball, throat, 0, 0.438, 0.002, 0.13, 0.144, 0.322);
    this.part(body, this.ball, 0x8f623a, 0, 0.661, 0.044, 0.124, 0.111, 0.374);
    this.part(body, this.ball, coat, 0, 0.532, 0.328, 0.15, 0.192, 0.197);
    this.part(body, this.ball, coat, 0, 0.695, -0.257, 0.155, 0.225, 0.158).rotation.x = -0.334;
    this.part(body, this.ball, throat, 0, 0.671, -0.305, 0.122, 0.201, 0.139).rotation.x = -0.325;
    for (const s of [-1, 1]) {
      const z = s * 0.04;
      this.part(body, this.ball, coat, 0.094 * s, 0.448, -0.207 + z, 0.061, 0.205, 0.081);
      this.part(body, this.wheel, 0xc38c56, 0.094 * s, 0.201, -0.217 + z, 0.031, 0.355, 0.033);
      this.part(body, this.ball, dark, 0.094 * s, 0.033, -0.246 + z, 0.052, 0.034, 0.09);
      this.part(body, this.ball, coat, 0.1 * s, 0.416, 0.296 - z, 0.071, 0.211, 0.118).rotation.x =
        0.205;
      this.part(body, this.wheel, coat, 0.1 * s, 0.239, 0.331 - z, 0.047, 0.216, 0.047).rotation.x =
        -0.59;
      this.part(
        body,
        this.wheel,
        0xc38c56,
        0.1 * s,
        0.106,
        0.372 - z,
        0.032,
        0.157,
        0.032,
      ).rotation.x = 0.114;
      this.part(body, this.ball, dark, 0.1 * s, 0.033, 0.336 - z, 0.056, 0.034, 0.092);
    }
    this.part(body, this.ball, coat, 0, 0.392, 0.624, 0.106, 0.132, 0.318).rotation.x = 0.748;
    this.part(body, this.ball, dark, 0.013, 0.199, 0.829, 0.067, 0.069, 0.124).rotation.x = 0.643;
    body.add(head);
    head.position.set(0, 0.789, -0.313);
    this.part(head, this.ball, coat, 0, 0.059, -0.082, 0.14, 0.14, 0.161);
    this.part(head, this.ball, throat, 0, -0.006, -0.175, 0.103, 0.069, 0.129);
    this.part(head, this.ball, coat, 0, 0.044, -0.226, 0.081, 0.065, 0.147);
    this.part(head, this.ball, 0x211821, 0, 0.045, -0.353, 0.046, 0.036, 0.041);
    this.part(head, this.ball, dark, 0, -0.021, -0.254, 0.065, 0.022, 0.092);
    this.part(head, this.ball, throat, 0, -0.041, -0.233, 0.059, 0.024, 0.104);
    for (const s of [-1, 1]) {
      this.part(head, this.ear, coat, 0.076 * s, 0.234, -0.045, 0.076, 0.221, 0.063).rotation.z =
        -s * 0.21;
      this.part(head, this.ear, dark, 0.074 * s, 0.229, -0.079, 0.047, 0.166, 0.036).rotation.z =
        -s * 0.21;
      this.part(head, this.ball, throat, 0.106 * s, 0.085, -0.167, 0.032, 0.029, 0.047);
      this.part(head, this.ball, 0x211721, 0.115 * s, 0.074, -0.183, 0.027, 0.022, 0.027);
    }
    this.shadow(body, 0, 0.006, 0.05, 0.217, 0.539);
    this.batch(body);
  }

  private sniff(metres: number, time: number) {
    this.coyote.visible = Math.abs(metres - 2634) < 90;
    this.shown.coyoteLift = null;
    if (!this.coyote.visible) return;
    const lift = 0.16 + 0.235 * Math.sin(time * 1.52) + 0.034 * Math.sin(time * 7.87);
    this.muzzle.rotation.set(lift, -0.61 + 0.247 * Math.sin(time * 0.874), -0.07, 'YXZ');
    this.shown.coyoteLift = this.muzzle.rotation.x;
  }

  private freewayTraffic() {
    const p = this.course.place(2630, 0, this.p);
    this.freeway.position.set(p.x, p.y, p.z);
    // The deck spans use the tangent of the closest four-metre survey
    // point while their origin is halfway between samples.
    const survey = this.course.place(2632, 0, this.t);
    this.freeway.rotation.y = survey.heading - Math.atan2(0.297, 0.955);
    this.root.add(this.freeway);
    const colours = [0xc34331, 0x98adb4, 0x393744, 0xf4e4c2, 0xcc873b, 0x668696, 0xede9da];
    for (let i = 0; i < 14; i++) {
      const car = new Group();
      const enamel = colours[i % colours.length]!;
      const glass = 0x19303d;
      this.part(car, this.cube, glass, 0, 0.125, 0, 1.35, 0.29, 3.25);
      this.part(car, this.cube, enamel, 0, 0.492, 0, 1.52, 0.63, 3.76);
      this.part(car, this.cube, glass, 0, 1, 0.17, 1.37, 0.5, 2.1);
      this.part(car, this.cube, enamel, 0, 1.25, 0.17, 1.33, 0.12, 2);
      for (const s of [-1, 1]) {
        this.part(car, this.cube, 0xe03a1c, s * 0.54, 0.586, 1.9, 0.3, 0.16, 0.092);
        this.part(car, this.cube, 0xffedb8, s * 0.54, 0.586, -1.9, 0.3, 0.16, 0.092);
      }
      this.batch(car);
      this.freeway.add(car);
    }
  }

  private flow(metres: number, time: number) {
    this.freeway.visible = Math.abs(metres - 2630) < 180;
    this.shown.freewayTravel = null;
    if (!this.freeway.visible) return;
    for (let i = 0; i < this.freeway.children.length; i++) {
      const car = this.freeway.children[i]!;
      const direction = i % 2 ? 1 : -1;
      const x = direction * (((i * 10.14 + time * (12 + direction)) % 142) - 71) - 6;
      // Follow the same four-metre spans as the concrete deck in Blender.
      const n = (x + 64) / 4;
      const j = Math.floor(n),
        f = n - j;
      const y0 = 16 * Math.sin(j * 0.212),
        y1 = 16 * Math.sin((j + 1) * 0.212);
      const z0 = 1.38 * Math.sin(j * 0.14),
        z1 = 1.38 * Math.sin((j + 1) * 0.14);
      car.position.set(
        -(65 + y0 + f * (y1 - y0) - direction * 3.45),
        -10.515 + z0 + f * (z1 - z0),
        -x,
      );
      car.rotation.set(
        direction * Math.atan2(z1 - z0, Math.hypot(4, y1 - y0)),
        Math.atan2(y1 - y0, 4) + (direction < 0 ? Math.PI : 0),
        0,
        'YXZ',
      );
    }
    this.shown.freewayTravel = this.freeway.children[0]!.position.z;
  }

  private fanPalm() {
    const p = this.course.place(5216, 8.62, this.p);
    const palm = this.palm;
    palm.position.set(p.x, p.y - 1.47, p.z);
    palm.rotation.y = p.heading;
    this.root.add(palm);
    const height = 10.47;
    for (let i = 0; i < 34; i++) {
      const y = (i * height) / 34;
      const r = 0.294 - i * 0.00374;
      const grain = i % 4 === 0 ? 0x99623b : 0xaf8459;
      const x = 0.41 * (y / height) ** 2;
      this.part(palm, this.wheel, grain, x, y, 0, r, 0.347, r).rotation.z = -x * 0.124;
      this.part(
        palm,
        this.wheel,
        0x765238,
        x,
        y - 0.119,
        0,
        r + 0.023,
        0.078,
        r + 0.023,
      ).rotation.z = -x * 0.124;
    }
    this.part(palm, this.ball, 0x77512f, 0.406, 9.88, 0, 0.517, 1.03, 0.508);
    // Folded dry leaves hang close to the trunk beneath the fresh fans.
    for (let i = 0; i < 25; i++) {
      const t = i * 2.4;
      const colour = i % 3 ? 0x88603b : 0xae844b;
      this.part(
        palm,
        this.ear,
        colour,
        0.41 + 0.43 * Math.cos(t),
        9.35 + 0.36 * Math.cos(i * 1.3),
        0.43 * Math.sin(t),
        0.24,
        1.62,
        0.25,
      ).rotation.set(0.247 * Math.sin(t), 0, -0.267 * Math.cos(t));
    }
    for (let i = 0; i < 29; i++) {
      const fan = new Group();
      const t = i * 2.4;
      const length = 1 - 0.007 * i;
      const angle = -0.53 + i * 0.072;
      fan.position.set(0.38, 10.14 + i * 0.029, 0);
      fan.rotation.set(angle, t, 0, 'YXZ');
      this.part(fan, this.cube, 0x888343, 0, 0, -0.491 * length, 0.087, 0.075, length);
      this.part(
        fan,
        this.frond,
        [0x4f7331, 0x92a044, 0x747c33, 0x658539][i % 4]!,
        0,
        0,
        -0.94 * length,
        length,
        length,
        length,
      );
      this.fans.push(fan);
      palm.add(fan);
    }
    this.batch(palm);
  }

  private wind(metres: number, time: number) {
    this.palm.visible = Math.abs(metres - 5216) < 190;
    this.shown.palmBend = null;
    if (!this.palm.visible) return;
    const breeze = 0.11 * Math.sin(time * 1.54) + 0.034 * Math.sin(time * 3.74);
    for (let i = 0; i < this.fans.length; i++) {
      const fan = this.fans[i]!;
      const t = i * 2.4;
      fan.rotation.x = -0.53 + i * 0.072 + breeze * Math.cos(t) + 0.049 * Math.sin(t + 0.57 * time);
      fan.rotation.z = 0.09 * Math.cos(i + 0.97 * time);
    }
    this.shown.palmBend = this.fans[0]!.rotation.x;
  }

  private quailAtLee() {
    const p = this.course.place(8275, -6.947, this.p);
    const body = this.quail;
    const head = this.plume;
    const mantle = 0x756b65,
      chin = 0x211f24,
      white = 0xffedd5,
      slate = 0x7593a4,
      rust = 0xbc6934;
    body.position.set(p.x, p.y + 0.96, p.z);
    body.rotation.y = p.heading - 0.12;
    body.scale.setScalar(2.11);
    body.add(head);
    head.position.set(0, 0.272, -0.083);
    this.root.add(body);
    this.part(body, this.ball, slate, 0, 0.171, 0.004, 0.095, 0.106, 0.162).rotation.x = 0.294;
    this.part(body, this.ball, mantle, 0, 0.214, 0.036, 0.09, 0.072, 0.148).rotation.x = 0.265;
    this.part(body, this.ball, 0xffdda6, 0, 0.126, -0.039, 0.083, 0.074, 0.112);
    this.part(body, this.ball, rust, 0, 0.118, -0.077, 0.069, 0.05, 0.078);
    for (const s of [-1, 1]) {
      const x = s * 0.032;
      this.part(body, this.wheel, 0x64482e, x, 0.052, -x * 0.57, 0.008, 0.107, 0.008).rotation.x =
        -0.137;
      for (const m of [-1, 0, 1])
        this.part(
          body,
          this.ball,
          0x866247,
          x + m * 0.006,
          0.007,
          -0.027 - x * 0.57,
          0.005,
          0.004,
          0.028,
        ).rotation.y = -m * 0.395;
      this.part(
        body,
        this.ball,
        0x635751,
        s * 0.063,
        0.188,
        0.059,
        0.047,
        0.069,
        0.145,
      ).rotation.x = 0.394;
      for (let k = 0; k < 6; k++) {
        const z = k * 0.033 - 0.037;
        this.part(
          body,
          this.ball,
          0xdcb27c,
          s * (0.104 - 0.002 * k),
          0.174 - 0.012 * k,
          z,
          0.008,
          0.023,
          0.011,
        ).rotation.x = -0.45;
      }
      this.part(body, this.ball, mantle, x, 0.158, 0.204, 0.035, 0.017, 0.108).rotation.x = 0.08;
      this.part(body, this.ball, 0xaf8b6a, x, 0.172, 0.237, 0.008, 0.006, 0.059).rotation.x = 0.08;
    }
    this.part(head, this.ball, slate, 0, -0.006, -0.009, 0.078, 0.075, 0.074);
    this.part(head, this.ball, white, 0, 0.003, -0.036, 0.068, 0.073, 0.07);
    this.part(head, this.ball, chin, 0, 0.004, -0.047, 0.065, 0.064, 0.067);
    this.part(head, this.ball, white, 0, 0.051, -0.02, 0.07, 0.033, 0.077);
    this.part(head, this.ball, rust, 0, 0.067, -0.018, 0.066, 0.035, 0.074);
    for (const s of [-1, 1]) {
      this.part(head, this.ball, white, s * 0.055, 0.023, -0.076, 0.012, 0.013, 0.013);
      this.part(head, this.ball, 0x1a1416, s * 0.057, 0.024, -0.077, 0.012, 0.012, 0.012);
    }
    this.part(head, this.ear, 0x382c28, 0, 0.012, -0.12, 0.027, 0.066, 0.022).rotation.x =
      -Math.PI / 2;
    head.add(this.beak);
    this.beak.position.set(0, 0.005, -0.091);
    this.part(this.beak, this.ear, 0x64442a, 0, -0.009, -0.027, 0.023, 0.059, 0.012).rotation.x =
      -Math.PI / 2;
    // The dark crest rises before hooking down in front of the head.
    this.part(head, this.ball, chin, 0, 0.121, -0.056, 0.008, 0.039, 0.007).rotation.x = -0.243;
    this.part(head, this.ball, chin, 0, 0.155, -0.077, 0.012, 0.013, 0.034).rotation.x = -0.14;
    this.part(head, this.ball, chin, 0, 0.137, -0.113, 0.015, 0.034, 0.018).rotation.x = 0.394;
    this.shadow(body, 0, 0.003, 0.019, 0.088, 0.136);
    this.batch(body);
  }

  private call(metres: number, time: number) {
    this.quail.visible = Math.abs(metres - 8275) < 84;
    this.shown.quailCall = null;
    if (!this.quail.visible) return;
    const beat = (time * 1.42) % 5;
    const phase = beat < 2 ? Math.sin(beat * Math.PI) ** 2 : 0;
    this.beak.rotation.x = -0.545 * phase;
    this.plume.rotation.set(
      0.118 + 0.22 * phase + 0.068 * Math.sin(time * 2.62),
      -0.48 + 0.32 * Math.sin(time * 1.52),
      -0.048,
      'YXZ',
    );
    this.shown.quailCall = this.plume.rotation.x;
  }

  private flyover() {
    const p = this.course.place(12060, 0, this.p);
    const frame = new Group(),
      plane = this.plane;
    frame.position.set(p.x, p.y, p.z);
    frame.rotation.y = p.heading - 1.045;
    frame.add(plane);
    this.root.add(frame);
    const white = 0xffefd6,
      blue = 0x306886,
      grey = 0xaab7bf,
      dark = 0x303c4c;
    this.part(plane, this.ball, white, 0, 0, 0, 1.19, 1.24, 11);
    this.part(plane, this.ball, grey, 0, -0.33, 0.37, 1.11, 0.991, 9.85);
    this.part(plane, this.ball, dark, 0, 0.507, -8.78, 0.73, 0.34, 1.016);
    this.part(plane, this.wing, white, 0, -0.232, -0.36, 1, 1, 1);
    this.part(plane, this.wing, blue, 0, 0.658, 8.44, 0.416, 0.361, 0.47);
    this.part(plane, this.ear, blue, 0, 2.14, 8.95, 0.268, 4.52, 1.72).rotation.x = 0.515;
    this.part(plane, this.ball, 0xff9d36, 0, 2.96, 9.41, 0.201, 0.457, 0.71);
    for (const s of [-1, 1]) {
      this.part(plane, this.ball, blue, s * 4.12, -0.36, -0.59, 0.666, 0.65, 1.51);
      this.part(plane, this.wheel, grey, s * 4.12, -0.36, -1.68, 0.571, 0.73, 0.58).rotation.x =
        Math.PI / 2;
      this.part(plane, this.wheel, dark, s * 4.12, -0.36, -2.06, 0.458, 0.12, 0.435).rotation.x =
        Math.PI / 2;
      for (let i = 0; i < 13; i++) {
        const z = -6.9 + 1.06 * i;
        const x = 1.16 * Math.sqrt(1 - (z * z) / 121);
        this.part(plane, this.ball, dark, s * x, 0.286, z, 0.096, 0.156, 0.177);
      }
    }
    this.batch(plane);
  }

  private bank(metres: number, time: number) {
    this.plane.visible = Math.abs(metres - 12060) < 163;
    this.shown.planeBank = null;
    if (!this.plane.visible) return;
    const x = 311 - ((time * 19.1 + 334) % 622);
    const roll = 0.217 * Math.sin(time * 0.36) + 0.134;
    this.plane.position.set(x, 24.1 + x * 0.017 + 1.57 * Math.cos(time * 0.361), -178 + 0.084 * x);
    this.plane.rotation.set(-0.014, 1.487, roll, 'YXZ');
    this.shown.planeBank = this.plane.rotation.z;
  }

  private lookout() {
    const p = this.course.place(16422, -8.46, this.p);
    const base = this.visitor,
      person = this.shoulders,
      scope = this.scope;
    base.position.set(p.x, p.y + 0.023, p.z);
    base.rotation.y = p.heading + 1.86;
    base.add(person, scope);
    person.position.y = 0.91;
    const navy = 0x273346,
      steel = 0x58626b,
      skin = 0xbe754b,
      hair = 0x321f24,
      blue = 0x1477b5,
      light = 0x6dbee0,
      cream = 0xf6d5a7;
    this.part(base, this.wheel, steel, 0, 0.049, 0, 0.248, 0.097, 0.248);
    this.part(base, this.wheel, blue, 0, 0.65, 0, 0.089, 1.15, 0.089);
    this.part(base, this.wheel, light, 0, 1.151, 0, 0.133, 0.092, 0.133);
    this.part(scope, this.wheel, blue, 0, 1.237, 0, 0.149, 0.108, 0.149);
    this.part(scope, this.cube, blue, 0, 1.317, 0, 0.481, 0.116, 0.217);
    for (const s of [-1, 1]) {
      this.part(scope, this.cube, blue, s * 0.211, 1.46, 0, 0.078, 0.37, 0.143);
      this.part(scope, this.wheel, steel, s * 0.243, 1.568, 0, 0.087, 0.056, 0.087).rotation.z =
        Math.PI / 2;
      this.part(scope, this.wheel, blue, s * 0.081, 1.585, -0.075, 0.114, 0.446, 0.124).rotation.x =
        Math.PI / 2;
      this.part(
        scope,
        this.wheel,
        light,
        s * 0.081,
        1.585,
        -0.309,
        0.119,
        0.069,
        0.127,
      ).rotation.x = Math.PI / 2;
      this.part(scope, this.wheel, navy, s * 0.081, 1.585, -0.344, 0.098, 0.029, 0.096).rotation.x =
        Math.PI / 2;
      this.part(scope, this.wheel, steel, s * 0.037, 1.585, 0.17, 0.054, 0.082, 0.053).rotation.x =
        Math.PI / 2;
      this.part(scope, this.wheel, navy, s * 0.037, 1.585, 0.219, 0.047, 0.046, 0.045).rotation.x =
        Math.PI / 2;
      this.part(scope, this.wheel, steel, s * 0.237, 1.424, 0.106, 0.035, 0.265, 0.035).rotation.x =
        -0.157;
    }
    for (const s of [-1, 1]) {
      const z = 0.535 + s * 0.093;
      this.part(base, this.ball, navy, s * 0.119, 0.506, z, 0.098, 0.482, 0.113).rotation.x =
        s * 0.135;
      this.part(base, this.ball, 0xba5c2f, s * 0.111, 0.066, z - 0.037, 0.092, 0.074, 0.173);
      this.part(base, this.ball, cream, s * 0.111, 0.031, z - 0.051, 0.096, 0.039, 0.181);
      this.shadow(base, s * 0.11, 0.004, z, 0.144, 0.268);
      this.part(
        person,
        this.ball,
        0xd9582f,
        s * 0.203,
        0.334,
        0.423,
        0.097,
        0.188,
        0.104,
      ).rotation.x = 0.723;
      this.part(person, this.ball, skin, s * 0.235, 0.339, 0.326, 0.079, 0.115, 0.081).rotation.x =
        0.98;
      this.part(person, this.ball, skin, s * 0.238, 0.437, 0.207, 0.063, 0.174, 0.071).rotation.x =
        -0.795;
      this.part(person, this.ball, skin, s * 0.241, 0.538, 0.094, 0.067, 0.076, 0.061);
    }
    this.part(base, this.ball, navy, 0, 0.926, 0.548, 0.195, 0.181, 0.147);
    this.part(person, this.ball, 0xe77237, 0, 0.237, 0.49, 0.226, 0.313, 0.16).rotation.x = -0.21;
    this.part(person, this.ball, cream, 0, 0.462, 0.46, 0.187, 0.063, 0.137);
    this.part(person, this.wheel, skin, 0, 0.521, 0.437, 0.083, 0.137, 0.078);
    this.part(person, this.ball, skin, 0, 0.663, 0.389, 0.131, 0.157, 0.132);
    this.part(person, this.ball, hair, 0, 0.717, 0.439, 0.145, 0.116, 0.135);
    this.part(person, this.ball, hair, 0, 0.773, 0.555, 0.098, 0.092, 0.097);
    this.part(person, this.ball, navy, 0, 0.775, 0.364, 0.158, 0.068, 0.162);
    this.part(person, this.ball, navy, 0, 0.767, 0.246, 0.129, 0.018, 0.111);
    this.batch(base);
  }

  update(metres: number, time: number) {
    this.bank(metres, time);
    this.wind(metres, time);
    this.call(metres, time);
    this.flow(metres, time);
    this.drive(metres, time);
    this.sniff(metres, time);
    this.sage.visible = Math.abs(metres - 5220) < 175;
    this.shown.sageSway = null;
    if (this.sage.visible) {
      this.sage.rotation.z = 0.058 * Math.sin(time * 1.77);
      this.shown.sageSway = this.sage.rotation.z;
    }
    this.visitor.visible = Math.abs(metres - 16422) < 190;
    this.shown.viewerTurn = null;
    this.shown.scopePan = null;
    if (this.visitor.visible) {
      const pan = 0.139 * Math.sin(time * 0.634) + 0.045 * Math.sin(time * 0.94);
      this.scope.rotation.y = pan;
      this.shoulders.rotation.y = pan;
      this.shown.scopePan = this.scope.rotation.y;
      this.shown.viewerTurn = this.shoulders.rotation.y;
    }
  }
  sightline(metres: number, camera: Vector3, ahead: CoursePlace) {
    // Move the target with the bicycle. Aiming at a fixed pole made the
    // camera change direction abruptly when the rider passed it.
    const stop = stops.find(([at]) => Math.abs(metres - at) < 84);
    if (!stop) return;
    const [at, turn, lift, rise, distance] = stop;
    // Ease into the ridge view from the start line. The regular approach
    // starts at 4 m and crowds the tyre against the route panel on this grade.
    const lead = stop === stops[0] && metres < at ? 160 : 84;
    const weight = 1 - Math.abs(at - metres) / lead;
    const rider = this.course.place(metres, 0, this.p);
    const angle = (turn * Math.PI) / 180;
    const heading = rider.heading + angle;
    const grade = Math.tan(rider.pitch) * Math.cos(angle);
    roadView(
      camera,
      ahead,
      rider,
      rider.x - 16 * Math.sin(heading),
      rider.z - 16 * Math.cos(heading),
      weight * weight * (3 - 2 * weight),
      lift - distance * grade,
      rise + 14 * grade,
      distance,
    );
  }
  report() {
    return this.shown;
  }
  dispose() {
    this.root.clear();
    this.plane.removeFromParent();
    for (const g of [
      this.car,
      this.coyote,
      this.quail,
      this.plume,
      this.beak,
      this.palm,
      ...this.fans,
      ...this.freeway.children,
      this.freeway,
      this.muzzle,
      ...this.tyres,
      this.sage,
      this.visitor,
      this.shoulders,
      this.scope,
      this.plane,
    ])
      g.clear();
    for (const item of [
      this.ear,
      this.frond,
      this.wing,
      this.disc,
      this.shade,
      this.finish,
      ...this.parts,
      this.body,
      this.cube,
      this.ball,
      this.wheel,
      this.blade,
      this.foliage,
      ...this.paints.values(),
      ...this.images,
      ...Object.values(this.materials),
    ])
      item.dispose();
    this.paints.clear();
  }
}
