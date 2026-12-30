import { roadView } from './road-view';
import { mergeStaticGroup } from './world-kit';
import {
  BoxGeometry,
  CanvasTexture,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  MeshStandardMaterial,
  MeshLambertNodeMaterial,
  PlaneGeometry,
  RepeatWrapping,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  type Vector3,
  type BufferGeometry,
  type Texture,
} from 'three/webgpu';
import { color, mix, positionWorld, sin, texture, uniform } from 'three/tsl';
import type { Course, CoursePlace } from './course';
const point = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
const east = Math.cos(0.14);
const north = Math.sin(0.14);

/** Local street grid shared with sfhills_bay.py. Three uses Y up and -Z north. */
function city(point: { x: number; y: number; z: number }, x: number, y: number, height: number) {
  point.x = east * x - north * y;
  point.y = height;
  point.z = -(north * x + east * y);
}

const views = [
  // Course distance, look-ahead, offset right, eye height, aim at 14 m, following distance.
  [100, 31, -10.21, 2.51, 4.16, 9.01],
  [1380, 31, -2.64, 2.54, 1.67, 7.39],
  [2820, 28, -0.5, 1.19, 4.86, 8.25],
  [4220, 0, 0, 3.27, 4.27, 10.51],
  [6720, 14, -0.15, 3.97, 2.29, 8.31],
  [8360, 0, 0, 5.77, -0.69, 8.36],
] as const;

/** First four rows are laid out like the Blender sign panels. The final
 * two pairs go onto the cable car's destination board and end dash. */
function lettering() {
  const page = document.createElement('canvas');
  page.width = 1024;
  page.height = 1024;
  const c = page.getContext('2d')!;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const maroon = '#7e1f22';
  const gold = '#ffd372';
  const ivory = '#fff1d2';
  for (const [i, name] of [
    'FILBERT',
    'LOMBARD',
    '← 1100',
    '← 1000',
    'POWELL',
    'HYDE',
    'CROSS TRAFFIC',
    'STOP',
    'POWELL & HYDE Sts.',
    '28',
  ].entries()) {
    const x = (i % 2) * 512;
    const y = Math.floor(i / 2) * 128;
    c.fillStyle = i >= 8 ? maroon : i === 7 ? '#b83432' : i === 6 ? '#ffd447' : '#fdfbf5';
    c.fillRect(x, y, 512, 128);
    c.fillStyle = i >= 8 ? gold : i === 7 ? ivory : '#171d25';
    c.strokeStyle = c.fillStyle;
    c.lineWidth = 5;
    if (i !== 7) c.strokeRect(x + 6, y + 6, 500, 116);
    c.font = '900 ' + (i === 6 ? 52 : 98) + 'px Arial, sans-serif';
    c.fillText(name, x + 256, y + (i === 6 ? 37 : 69), 462);
    if (i === 6) c.fillText('DOES NOT STOP', x + 256, y + 94, 473);
  }
  const result = new CanvasTexture(page);
  result.colorSpace = SRGBColorSpace;
  result.flipY = false;
  result.anisotropy = 4;
  return result;
}

export class SanFranciscoHills {
  readonly root = new Group();
  readonly materials = {
    HillAsphalt: new MeshLambertNodeMaterial({ side: DoubleSide }),
    FilbertConcrete: new MeshLambertNodeMaterial({ side: DoubleSide }),
    LombardBrick: new MeshBasicMaterial({ side: DoubleSide }),
    RussianHillBays: new MeshBasicMaterial({ side: DoubleSide }),
    LombardFlowers: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.42 }),
    HillStreetSigns: new MeshBasicMaterial({ side: DoubleSide }),
    SFBay: new MeshBasicNodeMaterial({ side: DoubleSide, fog: false }),
  };
  private readonly paints = new Map<number, MeshStandardMaterial>();
  private readonly box = new BoxGeometry();
  private readonly ball = new SphereGeometry(1, 12, 8);
  private readonly wheelShape = new CylinderGeometry(1, 1, 1, 14);
  private readonly panel = new PlaneGeometry();
  private readonly trolley = new Group();
  private readonly streetCar = new Group();
  private readonly fog = new Group();
  private readonly ferry = new Group();
  private readonly flock = new Group();
  private readonly birds: { body: Group; left: Group; right: Group }[] = [];
  private readonly solid = new MeshStandardMaterial({ vertexColors: true });
  private readonly letters = lettering();
  private readonly extras: { dispose(): void }[] = [];
  private readonly wheels: Group[] = [];
  private readonly steering: Group[] = [];
  private readonly clock = uniform(0);
  private readonly dryFog: CanvasTexture;
  private readonly haze: MeshBasicMaterial;

  private readonly p = point();
  private readonly next = point();
  private readonly state = {
    cableCarWheel: null as number | null,
    steeringAngle: null as number | null,
    wingLift: null as number | null,
    ferryTravel: null as number | null,
    fogDrift: null as number | null,
  };
  static async load(course: Course) {
    const loader = new TextureLoader(),
      names = ['fishhill-tarmac', 'sfhills-bricks', 'sfhills-victorians', 'sfhills-hydrangeas'];
    const results = await Promise.allSettled(
      names.map((n) => loader.loadAsync('courses/' + n + '.webp')),
    );
    const maps = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const failure = results.find((r) => r.status === 'rejected');
    if (failure) {
      for (const m of maps) m.dispose();
      throw failure.reason;
    }
    return new SanFranciscoHills(course, maps);
  }
  private constructor(
    private readonly course: Course,
    private readonly maps: Texture[],
  ) {
    for (const m of maps) {
      m.colorSpace = SRGBColorSpace;
      m.flipY = false;
    }
    for (const t of maps.slice(0, 2)) {
      t.wrapS = t.wrapT = RepeatWrapping;
      t.anisotropy = 4;
    }
    const pavement = texture(maps[0]!, positionWorld.xz.div(4.2)).rgb;
    this.materials.HillAsphalt.colorNode = pavement;
    this.materials.FilbertConcrete.colorNode = mix(pavement, color(0x999892), 0.72);
    this.materials.LombardBrick.map = maps[1]!;
    this.materials.RussianHillBays.map = maps[2]!;
    this.materials.LombardFlowers.map = maps[3]!;
    this.materials.HillStreetSigns.map = this.letters;
    this.materials.SFBay.colorNode = mix(
      color(0x367e95),
      color(0x91c9cb),
      sin(
        positionWorld.z
          .mul(0.11)
          .add(sin(positionWorld.x.mul(0.087)))
          .add(this.clock.mul(0.88)),
      )
        .mul(0.044)
        .add(0.22),
    );
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 96;
    const ctx = canvas.getContext('2d')!;
    for (let i = 0; i < 32; i++) {
      const x = 18 + ((i * 107) % 230),
        y = 49 + 12 * Math.sin(i * 2.1),
        r = 16 + ((i * 19) % 28);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(223,229,224,0.38)');
      g.addColorStop(1, 'rgba(216,225,226,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    this.dryFog = new CanvasTexture(canvas);
    this.dryFog.colorSpace = SRGBColorSpace;
    this.haze = new MeshBasicMaterial({
      map: this.dryFog,
      side: DoubleSide,
      transparent: true,
      depthWrite: false,
      fog: false,
    });
    this.makeCableCar();
    this.makeMotorCar();
    this.makeBirds();
    this.makeFerry();
    for (let i = 0; i < 5; i++) {
      const sheet = new Mesh(this.panel, this.haze);
      city(sheet.position, (i - 2) * 430, 1620 + (i % 3) * 87, 35 + i * 7);
      sheet.scale.set(1100, 88 + i * 14, 1);
      sheet.rotation.y = 0.14;
      this.fog.add(sheet);
    }
    this.root.add(this.trolley, this.streetCar, this.ferry, this.flock, this.fog);
    this.update(0, 0);
  }
  private paint(c: number) {
    let m = this.paints.get(c);
    if (!m) {
      m = new MeshStandardMaterial({ color: c });
      this.paints.set(c, m);
    }
    return m;
  }
  private part(
    g: Group,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    geometry: BufferGeometry = this.box,
  ) {
    const m = new Mesh(geometry, this.paint(c));
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    g.add(m);
    return m;
  }

  private batch(group: Group, skip: Group[] = []) {
    mergeStaticGroup(group, this.extras, new Set(skip), this.solid);
  }
  private plate(
    g: Group,
    index: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    turn: number,
  ) {
    const geometry = this.panel.clone();
    const uv = geometry.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(
        i,
        (index % 2) * 0.5 + 0.002 + uv.getX(i) * 0.496,
        Math.floor(index / 2) * 0.125 + 0.002 + (1 - uv.getY(i)) * 0.121,
      );
    }
    this.extras.push(geometry);
    const board = new Mesh(geometry, this.materials.HillStreetSigns);
    board.position.set(x, y, z);
    board.rotation.y = turn;
    board.scale.set(w, h, 1);
    g.add(board);
  }

  /** No. 28's maroon dash and light-blue skirt, with a raised clerestory.
   * The open seats are separate from the glazed rear saloon. */
  private makeCableCar() {
    const g = this.trolley,
      maroon = 0x941f21,
      cream = 0xffebc5,
      timber = 0x995d36,
      gold = 0xe7b763,
      blue = 0x84b9d2,
      iron = 0x3e3732,
      glass = 0x426575;
    this.part(g, iron, 0, 0.362, 0, 1.21, 0.227, 6.67);
    this.part(g, iron, 0, 0.42, 0, 1.75, 0.27, 7.35);
    this.part(g, blue, 0, 0.745, 0, 2.24, 0.48, 7.72);
    this.part(g, timber, 0, 0.97, 0, 2.25, 0.1, 7.85);
    this.part(g, maroon, 0, 1.32, -1.99, 2.16, 0.72, 3.58);
    this.part(g, cream, 0, 2.06, -1.99, 2.14, 0.93, 3.58);
    this.part(g, maroon, 0, 2.67, 0, 2.56, 0.27, 8.32);
    this.part(g, cream, 0, 2.865, 0, 2.63, 0.17, 8.38);
    this.part(g, timber, 0, 3.059, 0, 1.31, 0.33, 6.86);
    this.part(g, cream, 0, 3.27, 0, 1.59, 0.15, 7.19);
    for (const sg of [-1, 1]) {
      this.plate(g, 8, sg * 1.284, 2.67, -1.48, 4.28, 0.24, (sg * Math.PI) / 2);
      this.part(g, maroon, 0, 1.29, sg * 3.87, 2.18, 0.69, 0.15);
      this.part(g, gold, 0, 1.624, sg * 3.875, 2.19, 0.044, 0.16);
      this.part(g, cream, 0, 2.13, sg * 3.835, 2.19, 0.96, 0.104);
      // The end dash bows forward at its vertical brass dividers.
      this.part(g, cream, 0, 2.658, sg * 3.892, 2.19, 0.21, 0.134);
      for (const h of [0.919, 1.582, 2.56]) {
        this.part(g, gold, 0, h, sg * 3.981, 2.19, 0.031, 0.054);
      }
      for (const side of [-1, 1]) {
        this.part(g, cream, side * 0.962, 1.241, sg * 3.978, 0.049, 0.603, 0.048);
        for (let j = 0; j < 4; j++) {
          this.part(g, gold, side * (0.397 + 0.136 * j), 1.241, sg * 3.964, 0.012, 0.543, 0.024);
        }
        this.part(g, iron, side * 0.797, 0.599, sg * 4.023, 0.18, 0.28, 0.158);
      }
      this.part(g, maroon, 0, 0.773, sg * 3.941, 2.19, 0.105, 0.119);
      this.part(g, cream, 0, 0.852, sg * 3.945, 2.19, 0.037, 0.137);
      this.part(g, cream, 0, 1.64, sg * 3.962, 2.215, 0.042, 0.154);
      this.part(g, iron, 0, 0.6, sg * 3.876, 2.35, 0.13, 0.28);
      this.part(g, gold, 0, 1.089, sg * 3.97, 0.224, 0.224, 0.128, this.ball);
      this.part(g, 0xfff2c5, 0, 1.089, sg * 4.067, 0.166, 0.166, 0.072, this.ball);
      this.plate(g, 9, 0, 1.451, sg * 3.951, 0.545, 0.263, sg === 1 ? 0 : Math.PI);
      this.plate(g, 8, 0, 2.667, sg * 4.169, 2.277, 0.234, sg === 1 ? 0 : Math.PI);
      for (const u of [-0.699, 0, 0.699]) {
        this.part(g, timber, u, 2.114, sg * 3.898, 0.663, 0.923, 0.046);
        this.part(g, glass, u, 2.113, sg * 3.926, 0.575, 0.813, 0.026);
        this.part(g, 0x77929a, u, 2.413, sg * 3.941, 0.542, 0.164, 0.018);
        this.part(g, cream, u, 2.336, sg * 3.954, 0.594, 0.024, 0.029);
      }
      for (let i = 0; i < 12; i++) {
        this.part(g, glass, sg * 0.66, 3.07, -3.02 + i * 0.546, 0.034, 0.172, 0.431);
      }
      for (let i = 0; i < 4; i++) {
        this.part(g, timber, sg * 1.093, 2.09, -3.348 + i * 0.899, 0.051, 0.88, 0.812);
        this.part(g, glass, sg * 1.126, 2.09, -3.348 + i * 0.899, 0.032, 0.793, 0.726);
        this.part(g, cream, sg * 1.144, 2.267, -3.348 + i * 0.899, 0.036, 0.02, 0.743);
      }
      for (let i = 0; i < 5; i++) {
        const z = 0.032 + 0.916 * i;
        this.part(g, timber, sg * 0.968, 1.77, z, 0.084, 1.58, 0.084);
        this.part(g, cream, sg * 1.043, 1.771, z, 0.035, 1.59, 0.035);
        this.part(g, gold, sg * 1.107, 1.618, z, 0.035, 0.58, 0.035);
      }
      this.part(g, timber, sg * 0.36, 1.17, 1.88, 0.641, 0.163, 3.36);
      this.part(g, maroon, sg * 0.057, 1.485, 1.88, 0.099, 0.731, 3.41);
      this.part(g, iron, sg * 1.105, 0.49, 1.8, 0.371, 0.09, 4.049);
      this.part(g, gold, sg * 1.301, 0.505, 1.8, 0.032, 0.047, 4.06);
      for (const z of [-2.28, 2.28]) {
        const wheel = new Group();
        wheel.position.set(sg * 0.535, 0.35, z);
        this.part(wheel, 0x352f2e, 0, 0, 0, 0.35, 0.126, 0.35, this.wheelShape).rotation.z =
          Math.PI / 2;
        this.part(wheel, 0xada394, sg * 0.068, 0, 0, 0.045, 0.067, 0.569);
        this.batch(wheel);
        this.wheels.push(wheel);
        g.add(wheel);
      }
    }
    for (const [i, c] of [0x435461, 0x386856, 0xc97152, 0x735d8a].entries()) {
      const sg = i % 2 === 0 ? 1 : -1;
      const z = 0.384 + i * 0.849;
      this.part(g, c, sg * 0.405, 1.61, z, 0.208, 0.357, 0.237, this.ball);
      this.part(
        g,
        i % 2 === 0 ? 0xc8916a : 0x986051,
        sg * 0.437,
        2.008,
        z,
        0.137,
        0.169,
        0.144,
        this.ball,
      );
      this.part(g, iron, sg * 0.41, 2.094, z, 0.146, 0.103, 0.149, this.ball);
      for (const dz of [-0.123, 0.123]) {
        this.part(g, 0x36445a, sg * 0.644, 1.329, z + dz, 0.507, 0.153, 0.142);
        this.part(g, 0x36445a, sg * 0.839, 1.17, z + dz, 0.135, 0.374, 0.134);
      }
    }
    this.batch(g, this.wheels);
    this.underbody(g, 2.55, 8.04);
  }

  private underbody(group: Group, w: number, d: number) {
    // Short, soft contact on the pavement shared by both moving vehicles.
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const c = canvas.getContext('2d')!;
    const shade = c.createRadialGradient(32, 32, 15, 32, 32, 32);
    shade.addColorStop(0, 'rgba(20,15,27,.77)');
    shade.addColorStop(1, 'rgba(20,15,27,0)');
    c.fillStyle = shade;
    c.fillRect(0, 0, 64, 64);
    const map = new CanvasTexture(canvas);
    const ink = new MeshBasicMaterial({ map, transparent: true, depthWrite: false });
    const contact = new Mesh(this.panel, ink);
    contact.scale.set(w * 1.35, d * 1.35, 1);
    contact.position.y = 0.041;
    contact.rotation.x = -Math.PI / 2;
    group.add(contact);
    this.extras.push(ink, map);
  }
  private makeMotorCar() {
    const g = this.streetCar;
    const blue = 0x256487,
      glass = 0x29384b;
    this.part(g, blue, 0, 0.578, 0, 1.73, 0.657, 3.88);
    this.part(g, glass, 0, 1.138, 0.21, 1.544, 0.577, 1.984);
    this.part(g, blue, 0, 1.478, 0.212, 1.57, 0.115, 1.988);
    this.part(g, 0xf9ebd1, 0, 0.544, 1.974, 0.455, 0.171, 0.092);
    this.part(g, 0x212730, 0, 0.369, 1.939, 1.698, 0.148, 0.104);
    this.part(g, 0x5f8792, 0, 1.293, 1.345, 1.422, 0.074, 0.044).rotation.x = -0.54;
    this.part(g, 0xb0bec4, 0, 0.791, 1.961, 0.85, 0.052, 0.063);
    this.part(g, 0xff4431, 0, 1.424, 1.226, 0.459, 0.037, 0.048);
    for (const side of [-1, 1]) {
      this.part(g, glass, 0, 1.121, 0.2 + side * 1.154, 1.52, 0.674, 0.137).rotation.x =
        -side * 0.547;
      this.part(g, blue, side * 0.793, 1.183, 0.062, 0.073, 0.572, 0.125);
      this.part(g, blue, side * 0.915, 0.987, -0.767, 0.183, 0.16, 0.237);
      this.part(g, 0xdd220e, side * 0.65, 0.731, 1.944, 0.382, 0.193, 0.062);
      this.part(g, 0xf1e2ac, side * 0.56, 0.651, -1.95, 0.34, 0.166, 0.071);
      for (const z of [-1.13, 1.16]) {
        const pivot = new Group();
        pivot.position.set(side * 0.77, 0.32, z);
        g.add(pivot);
        const tyre = this.part(pivot, 0x252328, 0, 0, 0, 0.32, 0.227, 0.32, this.wheelShape);
        tyre.rotation.z = Math.PI / 2;
        this.part(pivot, 0xbcc2c7, 0, 0, 0, 0.181, 0.234, 0.181, this.wheelShape).rotation.z =
          Math.PI / 2;
        if (z < 0) {
          this.steering.push(pivot);
          this.batch(pivot);
        }
      }
    }
    this.batch(g, this.steering);
    this.underbody(g, 1.89, 4.08);
  }

  /** A pair of pointed wings pivots at the shoulders. Their red leading
   * edges are only exposed when the lighter undersides roll into view. */
  private makeBirds() {
    const green = 0x649c27,
      back = 0x337939,
      red = 0xef3222,
      dark = 0x185143;
    const body = new Group();
    const left = new Group(),
      right = new Group();
    this.part(body, green, 0, 0, 0, 0.126, 0.103, 0.262, this.ball);
    this.part(body, back, -0.008, 0.046, 0.093, 0.111, 0.085, 0.222, this.ball);
    this.part(body, red, 0, 0.079, -0.193, 0.103, 0.104, 0.128, this.ball);
    this.part(body, 0xffdfaa, 0, 0.043, -0.291, 0.063, 0.063, 0.051, this.ball);
    this.part(body, 0xefe0bd, 0, 0.013, -0.315, 0.034, 0.048, 0.027, this.ball).rotation.x = -0.45;
    this.part(body, dark, 0, -0.017, 0.345, 0.046, 0.028, 0.282, this.ball).rotation.x = 0.151;
    for (const [i, wing] of [left, right].entries()) {
      const sign = i ? 1 : -1;
      this.part(body, 0xf2e4c8, sign * 0.095, 0.092, -0.219, 0.014, 0.026, 0.025, this.ball);
      this.part(body, 0x291916, sign * 0.109, 0.093, -0.219, 0.01, 0.015, 0.016, this.ball);
      this.part(wing, 0x94ba3a, sign * 0.15, 0, -0.011, 0.222, 0.035, 0.114, this.ball);
      this.part(wing, red, sign * 0.123, -0.02, -0.078, 0.163, 0.021, 0.042, this.ball);
      this.part(wing, back, sign * 0.146, 0.017, -0.024, 0.224, 0.032, 0.117, this.ball);
      for (let j = 0; j < 4; j++) {
        this.part(
          wing,
          j % 2 === 0 ? dark : back,
          sign * (0.374 - j * 0.024),
          0,
          0.046 + j * 0.033,
          0.225 - j * 0.026,
          0.021,
          0.048,
          this.ball,
        ).rotation.y = -sign * (0.51 + 0.103 * j);
      }
      this.batch(wing);
      wing.position.set(sign * 0.058, 0.027, -0.031);
    }
    this.batch(body);
    // Clone after batching so all nine birds share the same three buffers.
    for (let i = 0; i < 9; i++) {
      const b = body.clone(),
        l = left.clone(),
        r = right.clone();
      b.add(l, r);
      b.scale.setScalar(0.86 + (i % 4) * 0.068);
      this.flock.add(b);
      this.birds.push({ body: b, left: l, right: r });
    }
  }

  private makeFerry() {
    const g = this.ferry,
      red = 0xcf261b,
      white = 0xfff3e3,
      glass = 0x244053;
    this.part(g, 0x283442, -0.33, 0.561, 0, 29, 1.59, 8.6);
    this.part(g, red, 0.02, 1.329, 0, 30.25, 0.79, 8.84);
    this.part(g, white, 0, 1.984, 0, 30.31, 0.66, 8.91);
    // The raised bow and the wheelhouse face the direction of travel.
    this.part(g, red, 14.96, 1.402, 0, 3.73, 0.582, 4.367, this.ball);
    this.part(g, white, 14.96, 2.027, 0, 3.85, 0.366, 4.48, this.ball);
    for (const level of [2.26, 5.34]) {
      this.part(g, white, 0, level + 0.546, 0, 26.09, 1.219, 7.918);
      this.part(g, glass, 0, level + 1.96, 0, 24.93, 1.64, 7.614);
      this.part(g, white, 0, level + 2.817, 0, 27.74, 0.417, 8.43);
      this.part(g, red, 0, level + 3.012, 0, 27.82, 0.218, 8.52);
      for (const sign of [-1, 1]) {
        for (let i = 0; i <= 12; i++) {
          this.part(g, white, -12.32 + 2.06 * i, level + 1.909, 3.802 * sign, 0.214, 1.762, 0.239);
        }
        for (const h of [0, 0.71]) {
          this.part(g, white, 0, level + h + 3.37, sign * 4.15, 27.94, 0.123, 0.138);
        }
      }
    }
    this.part(g, glass, 6.842, 9.96, 0, 6.647, 2.73, 6.19);
    this.part(g, white, 6.842, 11.49, 0, 7.48, 0.461, 6.78);
    this.part(g, red, -4.038, 9.47, 0, 2.612, 2.384, 3.34);
    this.part(g, glass, -4.038, 10.809, 0, 2.693, 0.368, 3.43);
    this.part(g, white, 2.571, 13.09, 0, 0.208, 5, 0.171);
    this.part(g, white, 2.571, 14.206, 0, 3.32, 0.24, 0.38);
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 13; i++) {
        const foam = this.part(
          g,
          i % 3 === 0 ? white : 0xb3dcde,
          -11 - 4.1 * i,
          0.52,
          sign * (4.71 + 1.44 * i),
          4.57,
          0.34,
          0.88 + i * 0.117,
          this.ball,
        );
        foam.rotation.y = sign * 0.337;
      }
    }
    this.batch(g);
    // The boat is in front of the moving marine layer at the same depth
    // as the unfogged island. Keep its hull legible against the blue sea.
    const hull = this.solid.clone();
    hull.fog = false;
    for (const part of g.children) {
      if (part instanceof Mesh && part.material === this.solid) part.material = hull;
    }
    this.extras.push(hull);
    g.scale.setScalar(1.73);
    g.rotation.y = 0.14;
  }

  update(metres: number, seconds: number) {
    this.clock.value = seconds;
    this.state.cableCarWheel = this.state.steeringAngle = this.state.fogDrift = null;
    this.state.wingLift = this.state.ferryTravel = null;
    this.trolley.visible = Math.abs(metres - 1380) < 260;
    if (this.trolley.visible) {
      const d = 1480 - ((seconds * 3.15 + 94.75) % 280);
      const p = this.course.place(d, -2.8, this.p);
      this.trolley.position.set(p.x, p.y + 0.124, p.z);
      this.trolley.rotation.set(p.pitch, p.heading, 0, 'YXZ');
      for (const w of this.wheels) w.rotation.x = (seconds * 3.15) / 0.35;
      this.state.cableCarWheel = this.wheels[0]!.rotation.x;
    }
    this.streetCar.visible = metres > 6410 && metres < 7100;
    if (this.streetCar.visible) {
      const d = 6537 + ((seconds * 3.8 + 194) % 425);
      const p = this.course.place(d, 1.54, this.p),
        n = this.course.place(d + 4, 1.54, this.next);
      this.streetCar.position.set(p.x, p.y + 0.11, p.z);
      this.streetCar.rotation.set(p.pitch, p.heading, 0, 'YXZ');
      const delta = n.heading - p.heading;
      const turn = 0.51 * Math.tanh((2.3 * Math.atan2(Math.sin(delta), Math.cos(delta))) / 0.51);
      for (const axle of this.steering) axle.rotation.y = turn;
      this.state.steeringAngle = this.steering[0]!.rotation.y;
    }
    this.flock.visible = Math.abs(metres - 4220) < 165;
    if (this.flock.visible) {
      // A shallow bank across the hollow. Neighbours fly in staggered pairs
      // and flap at slightly different rates above the stepped roofs.
      const bearing = seconds * 0.362;
      for (const [i, { body, left, right }] of this.birds.entries()) {
        const a = bearing + i * 0.053 - 0.226;
        const h = i % 2;
        const x = 1835 + 39 * Math.sin(a) + 2 * h;
        const y = 935 - (24 - 4 * h) * Math.cos(a);
        city(body.position, x, y, 92.4 + 0.62 * h + 1.43 * Math.cos(a * 3 + i * 0.79));
        body.rotation.set(
          0.12,
          0.14 + Math.atan2(-39 * Math.cos(a), 24 * Math.sin(a)),
          0.24 * Math.cos(a),
          'YXZ',
        );
        const lift = 0.182 + 0.917 * Math.sin((24.46 + i * 0.46) * seconds + i * 2.28);
        left.rotation.z = -lift;
        right.rotation.z = lift;
      }
      this.state.wingLift = this.birds[0]!.right.rotation.z;
    }
    this.ferry.visible = this.fog.visible = Math.abs(metres - 8360) < 410;
    if (this.ferry.visible) {
      city(
        this.ferry.position,
        3432 + ((seconds * 7.96 + 640) % 1322),
        1245,
        0.129 * Math.sin(seconds * 0.934),
      );
      this.ferry.rotation.z = 0.011 * Math.sin(seconds * 1.27);
      city(
        this.fog.position,
        4050 + Math.sin(seconds * 0.032) * 84,
        Math.cos(seconds * 0.026) * 26,
        0,
      );
      this.state.ferryTravel = this.ferry.position.x;
      this.state.fogDrift = this.fog.position.x;
    }
  }

  frameView(
    metres: number,
    camera: Vector3,
    ahead: CoursePlace,
    reducedMotion: boolean,
    follow: number,
  ) {
    // The long sightline cuts across Lombard’s flower beds at each apex.
    // Normalise the chord under the bike and aim through the rider instead.
    // On Filbert use the slope already under the wheels so the camera
    // doesn't pitch upward before the foot of the climb.
    if ((metres > 2710 && metres < 2880) || (metres > 6515 && metres < 6990)) {
      const rider = this.course.place(metres, 0, this.p);
      const x = rider.x - camera.x,
        z = rider.z - camera.z;
      const span = Math.hypot(x, z);
      if (span > 0) {
        const grade = (rider.y - camera.y + 1.8) / span;
        camera.set(
          rider.x - (follow * x) / span,
          rider.y + 1.8 - follow * grade,
          rider.z - (follow * z) / span,
        );
        ahead.x = rider.x + (14 * x) / span;
        ahead.z = rider.z + (14 * z) / span;
        ahead.y = rider.y + 14 * grade;
      }
    }
    if (reducedMotion) return;
    const view = views.find((v) => Math.abs(v[0] - metres) < 66);
    if (!view) return;
    const [centre, look, offset, eye, aim, back] = view;
    const r = this.course.place(metres, 0, this.p);
    const target = this.course.place(metres + look, offset, this.next);
    // Use a moving target on the streets so the camera never turns back
    // towards a house or car after passing it. Only the two vistas hold.
    if (centre === 4220) city(target, 1827, 1062, 119);
    if (centre === 8360) city(target, 4061, 1354, 22);
    const exit = centre === 8360 ? Math.max(0, (8390 - metres) / 26) : 1;
    const u = Math.min(1, exit, (66 - Math.abs(centre - metres)) / 34);
    const blend = u * u * (3 - 2 * u);
    roadView(
      camera,
      ahead,
      r,
      target.x,
      target.z,
      blend,
      eye - 1.8,
      aim,
      back,
      centre === 4220 || centre === 8360 ? 'alongside' : 'forward',
    );
  }

  report() {
    return this.state;
  }
  dispose() {
    this.root.clear();
    for (const item of [
      this.panel,
      this.box,
      this.ball,
      this.wheelShape,
      this.haze,
      this.dryFog,
      this.solid,
      this.letters,
      ...this.extras,
      ...this.paints.values(),
      ...Object.values(this.materials),
      ...this.maps,
    ])
      item.dispose();
  }
}
