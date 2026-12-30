import { texture, positionWorld } from 'three/tsl';
import {
  MeshBasicNodeMaterial,
  MirroredRepeatWrapping,
  BoxGeometry,
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Object3D,
  PlaneGeometry,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
} from 'three/webgpu';
import type { Course, CoursePlace } from './course';
import { canvasTexture } from './world-kit';

const PIGMENTS = [0xff2873, 0xffbe14, 0x29b970, 0x198acf];
const CLOTH = [0xad4860, 0xf6d69a, 0x3e9290, 0xe09a40, 0x846496, 0x5584ae];
const WALKERS = 30;
const GROUPS = 16;
const VISITORS = 5;
const PEOPLE = WALKERS + GROUPS * 3 + VISITORS;
const PARTS_PER_SPECTATOR = 27;
const WISPS_PER_THROW = 3;
const TAU = 2 * Math.PI;
const PERIOD = 2.16;

/** Local coordinates in metres, measured from the dancer's stance. */
function stance(phase: number, dancing: boolean) {
  const lift = 0.5 + 0.5 * Math.cos(phase);
  const lean = (dancing ? 0.067 : 0.017) * Math.sin(phase);
  const shoulderY = 1.327 + (dancing ? 0.049 * lift : 0);
  return { lift, lean, shoulderY, phase, dancing };
}

function arm(s: number, pose: ReturnType<typeof stance>) {
  const { lift, lean, shoulderY, phase, dancing } = pose;
  const reach = s === -1 ? lift : 0.45 + 0.4 * Math.cos(phase + 0.88);
  const upper = dancing ? -1.04 + 2.3 * reach : -1.39;
  const lower = dancing ? 0.29 + 1.27 * reach : -1.26 + 0.18 * Math.sin(phase);
  const shoulderX = lean + s * 0.197;
  const elbowX = shoulderX + s * 0.3 * Math.cos(upper);
  const elbowY = shoulderY + 0.3 * Math.sin(upper);
  const handX = elbowX + s * 0.27 * Math.cos(lower);
  const handY = elbowY + 0.27 * Math.sin(lower);
  return { upper, lower, shoulderX, elbowX, elbowY, handX, handY };
}

// The cloud begins where the leading hand is at the top of the throw. It
// continues to rise as that hand lowers to gather the next handful of gulal.
const RELEASE = arm(-1, stance(0, true));
const place = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });

/** A fixed roadside object re-enters ahead only after it has passed behind the camera. */
function visibleStation(metres: number, offset: number, repeat: number) {
  return offset + repeat * Math.ceil((metres - 20 - offset) / repeat);
}

export class JaipurFestival {
  readonly group = new Group();
  private readonly joint = new Object3D();
  private readonly point = place();
  readonly tarmac = new MeshBasicNodeMaterial({ side: DoubleSide });

  private readonly form = new SphereGeometry(1, 8, 6);
  private readonly block = new BoxGeometry();
  private readonly cloth = new MeshLambertMaterial();
  private readonly people = new InstancedMesh(this.form, this.cloth, PEOPLE * PARTS_PER_SPECTATOR);
  private readonly street = new InstancedMesh(this.block, this.cloth, 324);
  private readonly wheels = new InstancedMesh(this.form, this.cloth, 384);
  private readonly plane = new PlaneGeometry();
  private readonly dustMap = canvasTexture(128, 128, (g) => {
    let seed = 2143;
    const rand = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
    for (let i = 0; i < 168; i++) {
      const a = rand() * Math.PI * 2,
        r = Math.sqrt(rand()) * 44;
      const x = 64 + Math.cos(a) * r,
        y = 64 + Math.sin(a) * r,
        rad = 7 + rand() * 14;
      const glow = g.createRadialGradient(x, y, 0, x, y, rad);
      glow.addColorStop(0, 'rgba(255,255,255,.26)');
      glow.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = glow;
      g.fillRect(x - rad, y - rad, 2 * rad, 2 * rad);
    }
  });
  private readonly powderMaterial = new MeshBasicMaterial({
    map: this.dustMap,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
  });
  private readonly wisps = new InstancedMesh(
    this.plane,
    this.powderMaterial,
    GROUPS * WISPS_PER_THROW,
  );
  private readonly floor = new PlaneGeometry().rotateX(-Math.PI / 2);
  private readonly shadeMap = canvasTexture(64, 64, (g) => {
    const shade = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    shade.addColorStop(0, 'rgba(29,16,27,.82)');
    shade.addColorStop(0.49, 'rgba(38,21,31,.55)');
    shade.addColorStop(1, 'rgba(42,25,34,0)');
    g.fillStyle = shade;
    g.fillRect(0, 0, 64, 64);
  });
  private readonly shade = new MeshBasicMaterial({
    map: this.shadeMap,
    transparent: true,
    depthWrite: false,
  });
  private readonly footprints = new InstancedMesh(this.floor, this.shade, PEOPLE + 12);
  private floorSlot = 0;
  private dustSlot = 0;
  private readonly signs: InstancedMesh;
  private readonly signMaterial: MeshBasicMaterial;
  private readonly colour = new Color();
  private roadCell = NaN;
  private skinSlot = 0;
  private boxSlot = 0;
  private wheelSlot = 0;
  throwHeight = 0;
  powderRise = 0;
  rickshawPosition = 0;

  static async load(course: Course) {
    const atlas = await new TextureLoader().loadAsync('courses/jaipur-bazaar.webp');
    atlas.colorSpace = SRGBColorSpace;
    try {
      const asphalt = await new TextureLoader().loadAsync('courses/jaipur-asphalt.webp');
      return new JaipurFestival(course, atlas, asphalt);
    } catch (error) {
      atlas.dispose();
      throw error;
    }
  }

  private constructor(
    private readonly course: Course,
    private readonly atlas: Texture,
    private readonly asphalt: Texture,
  ) {
    asphalt.colorSpace = SRGBColorSpace;
    asphalt.wrapS = asphalt.wrapT = MirroredRepeatWrapping;
    this.tarmac.colorNode = texture(asphalt, positionWorld.xz.mul(0.115)).rgb;
    for (const batch of [this.people, this.street, this.wheels, this.footprints, this.wisps])
      batch.setColorAt(0, this.colour);
    this.signMaterial = new MeshBasicMaterial({ map: atlas, side: DoubleSide, color: 0xc1b2aa });
    this.signs = new InstancedMesh(this.plane, this.signMaterial, 22);
    for (const p of [
      this.people,
      this.street,
      this.wheels,
      this.footprints,
      this.wisps,
      this.signs,
    ]) {
      p.frustumCulled = false;
      this.group.add(p);
    }
  }

  private part(
    batch: InstancedMesh,
    slot: number,
    p: CoursePlace,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tint: number,
    roll = 0,
    yaw = 0,
  ) {
    const a = p.heading + Math.PI / 2;
    this.joint.position.set(
      p.x + x * Math.cos(a) + z * Math.sin(a),
      p.y + y + x * Math.sin(p.pitch),
      p.z - x * Math.sin(a) + z * Math.cos(a),
    );
    this.joint.rotation.set(0, a + yaw, roll + p.pitch, 'YXZ');
    this.joint.scale.set(w, h, d);
    this.joint.updateMatrix();
    batch.setMatrixAt(slot, this.joint.matrix);
    batch.setColorAt(slot, this.colour.setHex(tint));
  }

  private shadow(p: CoursePlace, length: number, width: number) {
    this.part(this.footprints, this.floorSlot++, p, 0, 0.037, 0, length, 1, width, 0xffffff);
  }

  /** Forward is local +X. Reflect the whole vehicle, including its driver, in the oncoming lane. */
  private traffic(p: CoursePlace, direction: number, auto: boolean, paint: number, parked = false) {
    const box = (
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      c: number,
      r = 0,
    ) => this.part(this.street, this.boxSlot++, p, x * direction, y, z, w, h, d, c, r * direction);
    const oval = (
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      c: number,
      r = 0,
    ) =>
      this.part(this.wheels, this.wheelSlot++, p, x * direction, y, z, w, h, d, c, r * direction);
    const tyre = 0x231d28,
      steel = 0xb3b4aa,
      seat = 0x322328,
      cream = 0xffdf84,
      sun = 0xffb010;
    const cover = paint === 0x087253 ? sun : 0xe0d1b3;
    this.shadow(p, auto ? 4.12 : 2.45, auto ? 2.4 : 1.08);
    const wheel = (x: number, z: number, r: number) => {
      oval(x, r, z, r, r, 0.095, tyre);
      oval(x, r, z, r * 0.58, r * 0.58, 0.101, steel);
      oval(x, r, z, r * 0.28, r * 0.28, 0.115, seat);
    };
    if (auto) {
      for (const s of [-1, 1]) wheel(-0.86, s * 0.58, 0.292);
      wheel(1.02, 0, 0.286);
      // Front forks run down from the headlamp, around the mudguard and to the axle.
      for (const s of [-1, 1]) {
        box(1.005, 0.536, s * 0.123, 0.061, 0.528, 0.047, steel, 0.13);
      }
      oval(1.025, 0.61, 0, 0.338, 0.103, 0.17, paint);
      box(-0.24, 0.45, 0, 2.02, 0.18, 1.26, tyre);
      box(-0.36, 0.68, 0, 1.84, 0.4, 1.32, paint);
      box(-1.18, 0.93, 0, 0.2, 0.72, 1.35, paint);
      box(-0.97, 1.17, 0, 0.3, 0.52, 1.16, seat);
      box(-0.85, 0.93, 0, 0.51, 0.18, 1.18, seat);
      box(-1.23, 1.49, 0, 0.11, 0.48, 1.31, 0x263735);
      box(-1.25, 1.35, 0, 0.17, 0.11, 1.34, cover);
      box(-1.31, 0.516, 0, 0.11, 0.075, 1.39, steel);
      box(-1.31, 0.735, 0, 0.04, 0.135, 0.38, sun);
      for (const s of [-1, 1]) {
        // Open rear bench, canvas roof posts and a step below the opening.
        box(-0.52, 0.48, s * 0.7, 1.03, 0.09, 0.18, steel);
        box(-0.28, 0.83, s * 0.67, 1.92, 0.053, 0.04, sun);
        box(-1.12, 1.35, s * 0.637, 0.145, 1.12, 0.085, cover);
        box(0.034, 1.39, s * 0.62, 0.064, 1.08, 0.07, seat);
        box(0.98, 1.416, s * 0.56, 0.082, 0.86, 0.071, cover, 0.19);
        box(-1.29, 0.87, s * 0.556, 0.068, 0.18, 0.12, 0xef3823);
        box(-1.293, 1.01, s * 0.556, 0.071, 0.1, 0.12, 0xffb211);
        oval(1.09, 1.35, s * 0.71, 0.063, 0.102, 0.071, tyre);
        box(1.02, 1.28, s * 0.639, 0.055, 0.041, 0.19, steel);
      }
      box(0.89, 0.96, 0, 0.5, 0.49, 1.15, paint);
      box(1.098, 1.14, 0, 0.18, 0.19, 1.14, cover);
      box(1.015, 1.48, 0, 0.066, 0.49, 1.07, 0x244454, 0.19);
      box(1.075, 1.32, 0, 0.08, 0.066, 1.06, 0x70a0a0, 0.19);
      box(1.034, 1.552, -0.15, 0.065, 0.112, 0.68, 0x52818a, 0.19);
      box(1.151, 0.91, 0, 0.024, 0.034, 1.14, cover);
      box(1.165, 1.066, 0, 0.032, 0.115, 0.49, sun);
      box(0.675, 1.19, 0, 0.117, 0.072, 0.63, tyre);
      oval(1.168, 0.865, 0, 0.082, 0.158, 0.159, tyre);
      oval(1.21, 0.865, 0, 0.078, 0.124, 0.125, cream);
      box(0.19, 0.99, 0, 0.38, 0.24, 0.78, seat);
      box(-0.14, 1.8, 0, 2.36, 0.21, 1.48, cover);
      oval(-0.17, 1.91, 0, 1.18, 0.168, 0.74, cover);
      box(-0.12, 1.69, 0, 2.34, 0.045, 1.48, seat);
    } else {
      wheel(-0.61, 0, 0.239);
      wheel(0.68, 0, 0.239);
      box(-0.1, 0.32, 0, 1.35, 0.103, 0.364, tyre);
      if (parked) {
        for (const s of [-1, 1]) box(-0.14, 0.14, s * 0.184, 0.056, 0.288, 0.045, tyre, 0.25);
      }
      oval(0.68, 0.484, 0, 0.296, 0.073, 0.147, paint);
      oval(-0.41, 0.55, 0, 0.55, 0.289, 0.284, paint);
      box(-0.38, 0.818, 0, 0.98, 0.111, 0.478, seat);
      box(0.516, 0.665, 0, 0.225, 0.837, 0.431, paint, 0.14);
      box(0.476, 1.096, 0, 0.108, 0.075, 0.789, tyre);
      box(-0.871, 0.683, 0, 0.074, 0.088, 0.381, 0xe53528);
      oval(0.584, 1.054, 0, 0.089, 0.115, 0.148, cream);
      for (const s of [-1, 1]) {
        box(0.48, 1.19, s * 0.31, 0.03, 0.25, 0.03, steel);
        oval(0.48, 1.31, s * 0.33, 0.038, 0.052, 0.091, 0x15191f);
      }
    }
    if (parked) return;
    const x = auto ? 0.35 : -0.185,
      y = auto ? 1.299 : 1.148;
    oval(x, y, 0, 0.215, 0.301, 0.216, auto ? 0xe5dbbf : 0x397294, -0.14);
    oval(x + 0.058, y + 0.351, 0, 0.139, 0.162, 0.141, 0x985137);
    oval(x + 0.035, y + 0.444, 0, 0.163, 0.113, 0.166, auto ? tyre : paint);
    for (const s of [-1, 1]) {
      oval(x + 0.22, y + 0.06, s * 0.212, 0.237, 0.074, 0.058, 0x985137, -0.43);
      oval(x + 0.125, y - 0.237, s * 0.115, 0.204, 0.098, 0.082, 0x32394c);
    }
  }

  private cattle(p: CoursePlace, hide: number) {
    const cow = (
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      c: number,
      r = 0,
    ) => this.part(this.wheels, this.wheelSlot++, p, -x, y, z, w, h, d, c, -r);
    this.shadow(p, 3.22, 1.59);
    const dark = 0x43322b;
    cow(-0.06, 0.98, 0, 0.83, 0.405, 0.33, hide);
    cow(0.34, 1.243, 0, 0.28, 0.26, 0.25, hide);
    cow(0.62, 1.18, 0, 0.31, 0.286, 0.204, hide, 0.22);
    cow(0.863, 1.19, 0, 0.32, 0.2, 0.16, hide, -0.48);
    cow(1.077, 1.051, 0, 0.157, 0.122, 0.164, dark);
    cow(-0.871, 0.86, 0.043, 0.041, 0.393, 0.043, hide);
    cow(-0.896, 0.52, 0.051, 0.066, 0.16, 0.067, dark);
    for (const s of [-1, 1]) {
      cow(0.793, 1.296, s * 0.17, 0.072, 0.062, 0.146, hide);
      cow(0.76, 1.47, s * 0.135, 0.041, 0.16, 0.042, dark, 0.385);
      cow(0.927, 1.288, s * 0.137, 0.035, 0.037, 0.022, dark);
      cow(1.204, 1.086, s * 0.053, 0.035, 0.026, 0.03, 0x1d1517);
      for (const x of [-0.576, 0.428]) {
        cow(x, 0.475, s * 0.18, 0.077, 0.402, 0.079, hide);
        cow(x + 0.027, 0.08, s * 0.18, 0.088, 0.08, 0.085, dark);
      }
    }
  }

  /** Feet stay on the road. The waist and shoulders carry the weight from side to side. */
  private spectator(
    p: CoursePlace,
    side: number,
    index: number,
    phase: number,
    dancing: boolean,
    dye: number,
    lead = false,
  ) {
    const body = (
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      c: number,
      roll = 0,
    ) => this.part(this.people, this.skinSlot++, p, x, y, z, w, h, d, c, roll);
    const pose = stance(phase, dancing);
    const { lean, shoulderY } = pose;
    const skin = [0x955838, 0xb47052, 0x864630, 0xbf815d][index % 4]!;
    const tunic = dancing && index % 3 !== 2 ? 0xfff3d9 : CLOTH[index % CLOTH.length]!;
    const hair = index % 4 === 2 ? 0x4d2f2c : 0x322229;
    const trousers = index % 2 ? 0x384665 : 0x5f484d;
    this.shadow(p, 1.21, 0.83);
    for (const s of [-1, 1]) {
      const foot = s * 0.176;
      const knee = s * 0.151 + lean * 0.39;
      const hip = s * 0.116 + lean * 0.61;
      body(foot, 0.061, -side * 0.044, 0.084, 0.061, 0.147, 0x36282b);
      body(
        (foot + knee) / 2,
        0.248,
        0,
        0.075,
        0.196,
        0.087,
        trousers,
        Math.atan2(foot - knee, 0.343),
      );
      body(
        (knee + hip) / 2,
        0.591,
        0,
        0.094,
        0.214,
        0.103,
        trousers,
        Math.atan2(knee - hip, 0.343),
      );
    }
    body(lean * 0.62, 0.828, 0, 0.227, 0.187, 0.171, tunic);
    body(lean * 0.83, shoulderY - 0.24, 0, 0.244, 0.347, 0.162, tunic, -lean);
    body(lean, shoulderY + 0.081, 0, 0.084, 0.117, 0.084, skin);
    const head = shoulderY + 0.24;
    body(lean, head, 0, 0.143, 0.167, 0.137, skin);
    body(lean, head + 0.104, side * 0.018, 0.162, 0.097, 0.153, hair);
    body(lean, head - 0.019, -side * 0.137, 0.036, 0.043, 0.034, skin);
    for (const s of [-1, 1]) {
      body(lean + s * 0.064, head + 0.019, -side * 0.122, 0.018, 0.015, 0.019, hair);
    }
    if (index % 4 === 0) {
      body(lean, head + 0.155, 0, 0.184, 0.113, 0.177, dye, 0.2);
      body(lean, head + 0.109, -side * 0.048, 0.179, 0.049, 0.155, 0xf7ad38, -0.27);
    }
    if (dancing) {
      // Cloth keeps the colour of the previous throw.
      body(lean, head - 0.037, -side * 0.119, 0.127, 0.038, 0.022, dye, 0.07);
      body(lean, shoulderY - 0.186, -side * 0.15, 0.098, 0.083, 0.028, dye, -0.41);
      body(lean, 0.943, -side * 0.122, 0.224, 0.048, 0.074, dye, 0.19);
    }
    for (const s of [-1, 1]) {
      // The two joints turn at different rates. Place the palm at the end of
      // the forearm and keep the sleeve attached to the shoulder.
      const { upper, lower, shoulderX, elbowX, elbowY, handX, handY } = arm(s, pose);
      const z = -side * 0.063;
      body(
        (shoulderX + elbowX) / 2,
        (shoulderY + elbowY) / 2,
        z,
        0.198,
        0.093,
        0.095,
        tunic,
        s * upper,
      );
      body((elbowX + handX) / 2, (elbowY + handY) / 2, z, 0.168, 0.066, 0.065, skin, s * lower);
      body(handX, handY, z, 0.068, 0.088, 0.061, dancing ? dye : skin, s * (lower - Math.PI / 2));
      if (dancing) {
        body(
          handX * 0.75 + elbowX * 0.25,
          handY * 0.75 + elbowY * 0.25,
          z,
          0.027,
          0.071,
          0.07,
          0xffc165,
          s * lower,
        );
      }
      if (lead && s === -1) this.throwHeight = handY;
    }
  }

  private powder(p: CoursePlace, side: number, group: number, age: number, tint: number) {
    const { handX, handY } = RELEASE;
    const swell = Math.sin(age * Math.PI);
    // The main throw rises into a breeze. Lighter fragments pull off to
    // either side, then shrink to zero before that same dancer throws again.
    const y = handY + age * (6.6 - age * 4.3);
    const z = -side * (0.063 + 1.14 * age);
    const x = handX + age * (0.64 + Math.cos(group) * 0.36);
    const size = Math.max(0.01, 3.91 * swell ** 0.67);
    this.part(
      this.wisps,
      this.dustSlot++,
      p,
      x,
      y,
      z,
      size,
      size * 0.92,
      1,
      tint,
      0.3 * side,
      Math.PI / 2,
    );
    for (const s of [-1, 1]) {
      this.part(
        this.wisps,
        this.dustSlot++,
        p,
        x - s * 0.6 * swell,
        y + s * 0.83 * swell,
        z - 0.68 * s * swell,
        size * 0.52,
        size * 0.55,
        1,
        tint,
        -s * age,
        Math.PI / 2 + s * 0.15,
      );
    }
    if (group === 0) this.powderRise = y;
  }

  private crowd(metres: number, time: number) {
    this.throwHeight = this.powderRise = this.dustSlot = 0;
    for (let i = 0; i < WALKERS; i++) {
      const side = i % 2 ? 1 : -1;
      const d = visibleStation(metres, (i * 41) % 155, 155);
      if ((d >= 4230 && d <= 4900) || Math.abs(d - 151) < 3 || Math.abs(d - 8184) < 3) continue;
      const p = this.course.place(d, side * (8.1 + (i % 4) * 0.57), this.point);
      p.y += 0.11;
      this.spectator(p, side, i, time * 1.6 + i * 1.87, false, PIGMENTS[i % 4]!);
    }
    if (metres > 2790 && metres < 3000) {
      for (let i = 0; i < VISITORS; i++) {
        const p = this.course.place(2943 + i * 4.97, -13.5 - (i % 2) * 0.57, this.point);
        p.y += 0.126;
        this.spectator(p, -1, i + 19, time * 1.4 + i * 0.89, false, PIGMENTS[i % 4]!);
      }
    }
    // Choose by pavement station. A rider crossing the festival boundary
    // must not move a person sideways from the terrace into the road.
    for (let group = 0; group < GROUPS; group++) {
      const side = group % 2 ? 1 : -1;
      const d = visibleStation(
        metres,
        4589 + Math.floor(group / 2) * 12 + (side > 0 ? 1.12 : 0),
        96,
      );
      if (d < 4230 || d > 4900) continue;
      const age = (time / PERIOD + 0.058 + group * 0.618) % 1;
      const tint = PIGMENTS[group % PIGMENTS.length]!;
      const p = this.course.place(d, side * 5.44, this.point);
      this.spectator(p, side, group * 3, age * TAU, true, tint, group === 0);
      this.powder(p, side, group, age, tint);
      for (const s of [-1, 1]) {
        const q = this.course.place(d + s * 1.31, side * (6.59 + s * 0.15), this.point);
        const i = group * 3 + (s > 0 ? 1 : 2);
        this.spectator(q, side, i, age * TAU + s * 1.73, true, PIGMENTS[i % 4]!);
      }
    }
    this.wisps.count = this.dustSlot;
    this.wisps.visible = this.dustSlot > 0;
  }

  update(metres: number, time: number) {
    const cell = Math.floor(metres / 24);
    if (cell !== this.roadCell) {
      this.roadCell = cell;
      let slot = 0;
      for (let i = -1; i <= 9; i++)
        for (const side of [-1, 1]) {
          const station = (cell + i) * 24;
          if (
            (side < 0 && station > 2900 && station < 3020) ||
            Math.abs(station - 151) < 14 ||
            Math.abs(station - 8184) < 14
          )
            continue;
          const p = this.course.place(station, side * 13.75, this.point);
          this.joint.position.set(p.x, p.y + 1.72, p.z);
          this.joint.rotation.set(0, p.heading + (side < 0 ? Math.PI / 2 : -Math.PI / 2), 0);
          this.joint.scale.set(22.75, 2.92, 1);
          this.joint.updateMatrix();
          this.signs.setMatrixAt(slot++, this.joint.matrix);
        }
      this.signs.count = slot;
      this.signs.instanceMatrix.needsUpdate = true;
    }
    this.skinSlot = this.boxSlot = this.wheelSlot = this.floorSlot = 0;
    this.crowd(metres, time);
    // Separate oncoming and overtaking lanes. A constant headway prevents one auto
    // catching another while a stationary rider watches from the market.
    for (let i = 0; i < 4; i++) {
      const direction = i % 2 ? 1 : -1;
      const d = visibleStation(
        metres,
        6210 + (direction === 1 ? 14 : 31) + (i > 1 ? 116 : 0) + time * 2.56 * direction,
        232,
      );
      const nearCrowd = Math.max(0, Math.min(1, (d - 4070) / 90, (5090 - d) / 90));
      const p = this.course.place(d, -direction * (4.98 - nearCrowd * 1.5), this.point);
      if (i === 1) this.rickshawPosition = p.x;
      this.traffic(p, direction, i !== 3, i === 0 ? 0x196499 : 0x087253);
    }
    for (let i = 0; i < 6; i++) {
      const side = i % 2 ? 1 : -1;
      const d = visibleStation(metres, 6210 + 9 + (i % 3) * 2.32 + (side === 1 ? 23 : 0), 139);
      if ((d > 4190 && d < 4980) || Math.abs(d - 151) < 5 || Math.abs(d - 8184) < 5) continue;
      // Parked scooters sit on the shoulder below the raised footway.
      const p = this.course.place(d, side * 6.61, this.point);
      this.traffic(p, -side, false, [0xb63726, 0x21506d, 0xddddcb][i % 3]!, true);
    }
    for (let i = 0; i < 2; i++) {
      const d = visibleStation(metres, 6210 + 11 + i * 94, 188);
      if ((d > 4190 && d < 4980) || Math.abs(d - 151) < 6 || Math.abs(d - 8184) < 6) continue;
      // Leave a full vehicle length at both ends of each parking bay.
      const bay = (((d - 6242) % 139) + 139) % 139;
      if (bay < 8 || bay > 136) continue;
      const p = this.course.place(d, 6.38, this.point);
      this.cattle(p, i % 2 ? 0xb9825d : 0xe2cdaa);
    }
    this.people.count = this.skinSlot;
    this.street.count = this.boxSlot;
    this.wheels.count = this.wheelSlot;
    this.footprints.count = this.floorSlot;
    for (const b of [this.people, this.street, this.wheels, this.footprints, this.wisps]) {
      b.instanceMatrix.needsUpdate = true;
      if (b.instanceColor) b.instanceColor.needsUpdate = true;
    }
  }
  dispose() {
    for (const batch of [
      this.people,
      this.street,
      this.wheels,
      this.footprints,
      this.wisps,
      this.signs,
    ])
      batch.dispose();
    for (const geom of [this.form, this.block, this.plane, this.floor]) geom.dispose();
    for (const m of [this.cloth, this.signMaterial, this.powderMaterial, this.shade]) m.dispose();
    this.dustMap.dispose();
    this.shadeMap.dispose();
    this.atlas.dispose();
    this.asphalt.dispose();
    this.tarmac.dispose();
    this.group.clear();
  }
}
