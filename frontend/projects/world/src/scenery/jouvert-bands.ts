import { roadView } from './road-view';
import { texture, positionWorld, uniform, uv, vec2, vec3, smoothstep } from 'three/tsl';
import type { Vector3 } from 'three/webgpu';
import {
  BoxGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  MeshLambertMaterial,
  MirroredRepeatWrapping,
  Object3D,
  PlaneGeometry,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  TorusGeometry,
  type BufferGeometry,
  type Material,
  type Texture,
} from 'three/webgpu';
import type { Course, CoursePlace } from './course';
import { canvasTexture } from './world-kit';

const COUNT = 60;
const COATS = [0x9c4635, 0x683229, 0xbd6840, 0xb45c36, 0x824037, 0xcc784c, 0x70302d];
const SHIRTS = [0xff902a, 0xb863fa, 0xffe67c, 0x00d8b5, 0xffedd3, 0xff3250];
const pose = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
interface Batch {
  mesh: InstancedMesh;
  used: number;
}

export class JouvertBands {
  readonly group = new Group();
  readonly road = new MeshBasicNodeMaterial({ side: DoubleSide });
  readonly horizon: Mesh<SphereGeometry, MeshBasicNodeMaterial>;
  private readonly morning = uniform(0.46);
  private readonly scratch = pose();
  private readonly rider = pose();
  private readonly target = pose();
  private readonly joint = new Object3D();
  private readonly colour = new Color();
  private readonly coat = new MeshLambertMaterial({ emissive: 0x1b0d14 });
  private readonly rods = this.batch(new CylinderGeometry(0.83, 1, 1, 7), 820);
  private readonly boxes = this.batch(new BoxGeometry(), 624);
  private readonly bodies = this.batch(new SphereGeometry(1, 8, 6), COUNT * 20 + 780);
  private readonly rings = this.batch(new TorusGeometry(1, 0.15, 5, 15), 390);
  private readonly horns = this.batch(new ConeGeometry(1, 1, 7), 120);
  private readonly pans = this.batch(new CylinderGeometry(0.94, 0.76, 1, 15), 28);
  private readonly lamps = new MeshBasicMaterial();
  private readonly chrome = new MeshLambertMaterial({ side: DoubleSide, emissive: 0x24303f });
  private readonly led = this.batch(new BoxGeometry(), 72, this.lamps);
  private readonly cylinders = this.batch(new CylinderGeometry(1, 1, 1, 20), 32);
  private readonly sleeves = this.batch(
    new CylinderGeometry(1, 1, 1, 20, 1, true),
    12,
    this.chrome,
  );
  private readonly bowls = this.batch(
    new SphereGeometry(1, 20, 5, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    12,
    this.chrome,
  );
  private readonly mist = new MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
  });
  private readonly puffs = this.batch(new PlaneGeometry(), 72, this.mist);
  private readonly batches = [
    this.boxes,
    this.rods,
    this.led,
    this.cylinders,
    this.sleeves,
    this.bowls,
    this.bodies,
    this.rings,
    this.horns,
    this.pans,
    this.puffs,
  ];
  private readonly dirt = canvasTexture(512, 512, (g) => {
    let seed = 2145;
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    g.fillStyle = '#433b41';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 15000; i++) {
      g.fillStyle = i % 2 ? 'rgba(24,23,29,.28)' : 'rgba(191,161,137,.23)';
      g.fillRect(rand() * 512, rand() * 512, rand() * 2.4 + 0.5, rand() * 1.8 + 0.5);
    }
    for (let i = 0; i < 38; i++) {
      const x = rand() * 512,
        y = rand() * 512,
        scale = 1 + rand() * 9;
      g.fillStyle = ['#745457', '#5d6964', '#705977', '#7d6e54', '#51453e'][i % 5]!;
      for (let j = 0; j < 23; j++) {
        const a = rand() * Math.PI * 2,
          r = rand() * scale * 1.8;
        g.beginPath();
        g.ellipse(
          x + r * Math.cos(a),
          y + r * Math.sin(a),
          rand() * scale * 0.5 + 0.35,
          rand() * scale * 0.3 + 0.24,
          a,
          0,
          Math.PI * 2,
        );
        g.fill();
      }
    }
  });
  private readonly flagPrint = canvasTexture(500, 300, (g) => {
    g.fillStyle = '#dc1025';
    g.fillRect(0, 0, 500, 300);
    // A straight diagonal and white borders, each a quarter of the black band.
    for (const width of [90, 60]) {
      g.strokeStyle = width === 90 ? '#fffcf9' : '#11111e';
      g.lineWidth = width;
      g.beginPath();
      g.moveTo(-50, -30);
      g.lineTo(550, 330);
      g.stroke();
    }
  });
  private readonly banner = new Mesh(
    new PlaneGeometry(1, 1, 24, 10),
    new MeshBasicMaterial({ map: this.flagPrint, side: DoubleSide }),
  );
  private readonly dust = canvasTexture(96, 96, (g) => {
    const fade = g.createRadialGradient(48, 48, 2, 48, 48, 46);
    fade.addColorStop(0, 'rgba(255,255,255,.58)');
    fade.addColorStop(0.37, 'rgba(255,255,255,.34)');
    fade.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = fade;
    g.fillRect(0, 0, 96, 96);
  });
  private readonly details: Record<string, number | null> = {};
  report() {
    return this.details;
  }
  speakerTruck = 0;
  chainSwing = 0;
  panMallet = 0;
  crowdClearance = 0;
  static async load(course: Course) {
    const hills = await new TextureLoader().loadAsync('courses/jouvert-hills.webp');
    return new JouvertBands(course, hills);
  }
  private constructor(
    private readonly course: Course,
    private readonly hills: Texture,
  ) {
    hills.colorSpace = SRGBColorSpace;
    hills.wrapS = MirroredRepeatWrapping;
    const sky = new MeshBasicNodeMaterial({
      side: DoubleSide,
      depthWrite: false,
      fog: false,
    });
    this.banner.frustumCulled = false;
    this.group.add(this.banner);
    // Light the sky just above the dark Northern Range first.
    const skyPlate = texture(
      hills,
      vec2(uv().x.mul(5), uv().y.sub(0.5).mul(5.5).add(0.26).clamp(0.01, 0.99)),
    ).rgb;
    const haze = uv().y.sub(0.541).abs().mul(6.44).oneMinus().clamp(0, 1);
    const sunrise = smoothstep(1.01, 1.71, this.morning)
      .mul(haze.mul(haze))
      .mul(smoothstep(0.038, 0.164, skyPlate.b));
    sky.colorNode = skyPlate.mul(this.morning).add(vec3(1.35, 0.473, 0.215).mul(sunrise));
    this.horizon = new Mesh(new SphereGeometry(9600, 80, 30), sky);
    const mid = course.place(course.length / 2);
    this.horizon.position.set(mid.x, mid.y, mid.z);
    this.horizon.renderOrder = -0.5;
    this.dirt.wrapS = this.dirt.wrapT = MirroredRepeatWrapping;
    this.road.colorNode = texture(this.dirt, positionWorld.xz.mul(0.135)).rgb.mul(
      this.morning.mul(0.8).add(0.48),
    );
    this.mist.map = this.dust;
    for (const b of this.batches) {
      b.mesh.frustumCulled = false;
      b.mesh.setColorAt(0, this.colour);
      this.group.add(b.mesh);
    }
  }
  private batch(geometry: BufferGeometry, capacity: number, material: Material = this.coat): Batch {
    return { mesh: new InstancedMesh(geometry, material, capacity), used: 0 };
  }
  private shape(
    batch: Batch,
    p: CoursePlace,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    roll = 0,
    yaw = 0,
    pitch = 0,
  ) {
    const a = p.heading + Math.PI / 2,
      cs = Math.cos(a),
      sn = Math.sin(a);
    this.joint.position.set(p.x + x * cs + z * sn, p.y + y, p.z - x * sn + z * cs);
    this.joint.rotation.set(pitch, a + yaw, roll, 'YXZ');
    this.joint.scale.set(w, h, d);
    this.joint.updateMatrix();
    batch.mesh.setMatrixAt(batch.used, this.joint.matrix);
    batch.mesh.setColorAt(batch.used++, this.colour.setHex(c));
  }
  /** Span a limb or brace from joint to joint in the actor's own coordinates. */
  private link(
    p: CoursePlace,
    x: number,
    y: number,
    z: number,
    u: number,
    v: number,
    w: number,
    r: number,
    c: number,
  ) {
    const dx = u - x,
      dy = v - y,
      dz = w - z;
    this.shape(
      this.rods,
      p,
      (x + u) * 0.5,
      (y + v) * 0.5,
      (z + w) * 0.5,
      r,
      Math.hypot(dx, dy, dz),
      r,
      c,
      -Math.atan2(dx, Math.hypot(dy, dz)),
      0,
      Math.atan2(dz, dy),
    );
  }
  private face(
    p: CoursePlace,
    x: number,
    y: number,
    z: number,
    skin: number,
    band: number,
    id: number,
    devil: boolean,
  ) {
    const hair = devil ? 0x111c45 : [0x2b1e28, 0x281620, 0x512734][id % 3]!;
    this.shape(this.bodies, p, x, y, z, 0.124, 0.155, 0.121, skin);
    this.shape(this.bodies, p, x, y + 0.08, z - 0.023, 0.14, 0.119, 0.144, hair);
    this.shape(this.bodies, p, x, y + 0.09, z, 0.144, 0.041, 0.149, band);
    if (!devil && id % 3 !== 0) {
      for (let i = -1; i <= 1; i++)
        this.shape(
          this.bodies,
          p,
          x + i * 0.077,
          y + 0.164 - Math.abs(i) * 0.045,
          z - 0.048,
          0.088,
          0.09,
          0.105,
          hair,
        );
      if (id % 3 === 2) this.shape(this.bodies, p, x, y + 0.24, z - 0.04, 0.105, 0.114, 0.11, hair);
    }
    for (const s of [-1, 1]) {
      const ear = x + s * 0.121;
      this.shape(this.bodies, p, ear, y - 0.005, z, 0.023, 0.043, 0.024, skin);
      this.shape(this.bodies, p, ear, y - 0.041, z + 0.007, 0.014, 0.018, 0.014, 0xffce73);
      if (!devil && id % 4 === 0) {
        this.shape(
          this.bodies,
          p,
          x + s * 0.053,
          y + 0.025,
          z + 0.109,
          0.054,
          0.041,
          0.02,
          0x140f28,
        );
        this.shape(
          this.bodies,
          p,
          x + s * 0.045,
          y + 0.038,
          z + 0.129,
          0.03,
          0.005,
          0.005,
          0x74dcff,
          -0.37,
        );
      } else {
        this.shape(
          this.bodies,
          p,
          x + s * 0.049,
          y + 0.024,
          z + 0.11,
          0.025,
          0.011,
          0.008,
          devil ? 0xffdf71 : 0xffffdf,
        );
        this.shape(
          this.bodies,
          p,
          x + s * 0.048,
          y + 0.023,
          z + 0.119,
          0.011,
          0.013,
          0.007,
          0x161325,
        );
      }
      this.shape(
        this.bodies,
        p,
        x + s * 0.053,
        y + 0.054,
        z + 0.105,
        0.043,
        0.008,
        0.012,
        hair,
        s * (devil ? 0.38 : 0.08),
      );
      this.shape(
        this.bodies,
        p,
        x + s * 0.072,
        y - 0.016,
        z + 0.094,
        0.036,
        0.014,
        0.012,
        band,
        s * 0.43,
      );
      if (devil) {
        this.link(
          p,
          x + s * 0.09,
          y + 0.13,
          z,
          x + s * 0.186,
          y + 0.268,
          z - 0.069,
          0.049,
          0xf59644,
        );
        this.shape(
          this.horns,
          p,
          x + s * 0.165,
          y + 0.35,
          z - 0.055,
          0.047,
          0.223,
          0.048,
          0xffe5a7,
          s * 0.2,
          0,
          0.23,
        );
      }
    }
    this.shape(this.bodies, p, x, y - 0.01, z + 0.118, 0.022, 0.033, 0.035, skin);
    this.shape(this.bodies, p, x, y - 0.068, z + 0.103, 0.047, 0.021, 0.013, 0x591930);
    this.shape(this.bodies, p, x, y - 0.062, z + 0.114, 0.037, 0.009, 0.009, 0xffefe1);
  }
  private revellers(metres: number, time: number) {
    const st =
      this.course.file.stages.find((s) => metres < s.to) ?? this.course.file.stages.at(-1)!;
    const open =
      st.level >= 24 ? Math.max(0, Math.min(1, (metres - st.from) / 16, (st.to - metres) / 16)) : 0;
    this.crowdClearance = Infinity;
    this.details['biscuitStick'] = null;
    let firstChain = true;
    const first = Math.floor((metres - 10) / 2.6);
    for (let i = 0; i < COUNT; i++) {
      const id = first + i,
        k = Math.abs(id),
        side = id % 2 ? 1 : -1;
      const d = id * 2.6;
      const phase = time * (2.9 + (k % 5) * 0.14) + id * 0.83,
        wave = Math.sin(phase);
      const drum = id === 551,
        devil = d > 1280 && d < 1570 && id % 3 !== 0 && !drum;
      // Keep both mobile ensembles and their turning wheels free of dancers.
      if ((side > 0 && d > 2678 && d < 2701) || (side < 0 && d > 3667 && d < 3691)) continue;
      // Keep the outside of each camera arc clear of foreground arms.
      if ((side > 0 && d > 4720 && d < 4870) || (side < 0 && d > 5830 && d < 5980)) continue;
      const lane = side * (2.04 + open * 1.02 + (k % 5) * 0.34 + 0.063 * wave);
      if (d >= metres && d < metres + 40)
        this.crowdClearance = Math.min(this.crowdClearance, Math.abs(lane));
      const p = this.course.place(d, lane, this.scratch);
      p.heading += (side > 0 ? Math.PI + 0.72 : -0.72) + 0.19 * wave;
      const skin = devil ? 0x2372e5 : COATS[k % COATS.length]!;
      const cloth = devil ? 0x1447c1 : SHIRTS[k % SHIRTS.length]!;
      const band = devil ? 0xff8524 : [0xffcf23, 0x38f4d8, 0xef347a, 0xfc7748, 0xa77aff][k % 5]!;
      const pants = devil ? 0x101537 : 0x2d2541;
      const close = d - metres < 34;
      const lean = (devil ? 0.095 : 0.052) * wave;
      const hip = 0.823 + 0.036 * Math.cos(2 * phase) - (devil ? 0.073 : 0);
      const chest = hip + 0.426,
        head = chest + 0.323,
        front = devil ? 0.108 : 0.038;
      this.shape(this.bodies, p, 0, hip, 0, 0.187, 0.157, 0.137, pants);
      this.shape(
        this.bodies,
        p,
        lean * 0.5,
        hip + 0.23,
        front * 0.5,
        0.186,
        0.296,
        0.132,
        cloth,
        -lean,
      );
      this.shape(this.bodies, p, lean, chest, front, 0.222, 0.167, 0.153, cloth);
      this.shape(this.bodies, p, lean, head - 0.161, front, 0.079, 0.103, 0.078, skin);
      if (close) {
        this.face(p, lean, head, front + 0.025, skin, band, k, devil);
        this.shape(this.bodies, p, 0, hip + 0.077, 0, 0.192, 0.036, 0.144, band, 0.062 * wave);
        for (let j = 0; j < 4; j++) {
          this.shape(
            this.bodies,
            p,
            lean + 0.045 * (j - 2),
            chest - 0.085 + 0.075 * Math.sin(j + k),
            front + 0.132,
            0.035,
            0.049,
            0.016,
            j % 3 ? band : 0xfff2be,
            0.76 + j * 0.17,
          );
        }
        this.shape(this.puffs, p, 0, 0.02, 0, 1.37, 0.85, 1, 0x070417, 0, 0, -Math.PI / 2);
      } else this.shape(this.bodies, p, lean, head, front, 0.131, 0.173, 0.133, skin);
      for (const s of [-1, 1]) {
        const step = Math.max(0, s * wave),
          foot = s * (devil ? 0.249 : 0.186),
          knee = s * 0.175 + 0.043 * wave;
        const kneeZ = 0.088 + 0.097 * step + (devil ? 0.077 : 0);
        const heelY = 0.111 + 0.084 * step,
          heelZ = 0.094 * s + 0.061 * step;
        this.link(p, s * 0.093, hip, 0, knee, 0.47, kneeZ, 0.105, pants);
        this.link(p, knee, 0.47, kneeZ, foot, heelY, heelZ, 0.064, skin);
        this.shape(this.bodies, p, knee, 0.47, kneeZ, 0.097, 0.1, 0.092, pants);
        this.shape(
          this.bodies,
          p,
          foot,
          heelY - 0.032,
          heelZ + 0.053,
          0.082,
          0.075,
          0.15,
          0x201d36,
          0,
          0,
          0.22 * step,
        );
        if (close)
          this.shape(this.bodies, p, foot, heelY - 0.053, heelZ + 0.061, 0.087, 0.028, 0.157, band);
        const up = drum
          ? 0.16 + Math.cos(time * 8.1 + s) * 0.13
          : devil
            ? 0.079 * wave
            : 0.15 + 0.36 * Math.sin(phase + s * 0.82);
        const sx = lean + s * 0.183,
          ex = lean + s * (drum ? 0.286 : 0.341);
        const ey = chest - 0.18 + up * 0.5;
        const hx = lean + s * (drum ? 0.137 : 0.444),
          hy = chest + (drum ? up - 0.093 : up),
          hz = front + (drum ? 0.354 : 0.232);
        this.link(p, sx, chest, front, ex, ey, front + 0.119, 0.082, cloth);
        this.shape(this.bodies, p, ex, ey, front + 0.119, 0.076, 0.079, 0.074, skin);
        this.link(p, ex, ey, front + 0.119, hx, hy, hz, 0.061, skin);
        this.shape(this.bodies, p, hx, hy, hz, 0.071, 0.082, 0.066, skin);
        if (drum) {
          const strike = chest - 0.11 + 0.15 * (1 + Math.cos(time * 8.1 + s));
          this.link(p, hx, hy, hz - 0.062, hx * 0.78, strike, hz + 0.147, 0.016, 0xffdda0);
          this.shape(this.bodies, p, hx * 0.78, strike, hz + 0.147, 0.031, 0.03, 0.03, band);
          if (s > 0) this.details['biscuitStick'] = strike;
        } else if (devil && s > 0) {
          const swing = Math.sin(phase + 0.43);
          for (let j = 0; j < 8; j++) {
            this.shape(
              this.rings,
              p,
              hx + 0.037 * j * swing,
              hy - 0.05 - 0.104 * j,
              hz,
              0.047,
              0.068,
              0.051,
              0xcad7ee,
              0.34 * swing,
              (j % 2) * 1.15,
            );
          }
          if (firstChain) {
            this.chainSwing = swing;
            firstChain = false;
          }
        }
      }
      if (drum) {
        this.shape(this.pans, p, 0, chest - 0.288, 0.496, 0.272, 0.319, 0.272, 0xd94238);
        this.shape(this.pans, p, 0, chest - 0.122, 0.496, 0.273, 0.018, 0.273, 0xffedba);
        for (const h of [-0.423, -0.203, -0.146])
          this.shape(
            this.rings,
            p,
            0,
            chest + h,
            0.496,
            0.24,
            0.24,
            0.112,
            0xe9bf61,
            0,
            0,
            Math.PI / 2,
          );
        for (const s of [-1, 1])
          this.link(
            p,
            lean + s * 0.16,
            chest + 0.07,
            front,
            s * 0.224,
            chest - 0.176,
            0.45,
            0.019,
            pants,
          );
      }
    }
  }
  private valance(metres: number, time: number) {
    this.details['frederickHem'] = null;
    if (Math.abs(metres - 91) > 130) return;
    const p = this.course.place(91, -6.16, this.scratch);
    for (let i = 0; i < 18; i++) {
      const x = (i - 8.5) * 0.44;
      const colour = i % 2 ? 0xfff3c6 : 0xff485f;
      this.shape(this.boxes, p, x, 3.12, -0.858, 0.444, 0.05, 1.84, colour, 0, 0, 0.203);
      const angle = 0.28 + 0.27 * Math.sin(time * 2.11 + i * 0.39);
      const tip = 2.94 - 0.345 * Math.cos(angle);
      this.shape(
        this.boxes,
        p,
        x,
        (tip + 2.94) * 0.5,
        0.173 * Math.sin(angle),
        0.444,
        0.355,
        0.026,
        colour,
        0,
        0,
        -angle,
      );
      this.shape(this.bodies, p, x, tip, 0.345 * Math.sin(angle), 0.224, 0.119, 0.024, colour);
      if (i === 4) this.details['frederickHem'] = tip;
    }
  }
  /** Six rear drivers and eight per side share the same basket and guard. */
  private driver(p: CoursePlace, x: number, y: number, z: number, side: number, time: number) {
    const angle = side === 0 ? -Math.PI / 2 : side > 0 ? 0 : Math.PI;
    const dx = Math.sin(angle),
      dz = Math.cos(angle);
    const excursion = 0.022 * Math.sin(time * 14.4);
    this.shape(this.boxes, p, x, y, z, 1.06, 1.01, 0.164, 0x282134, 0, angle);
    this.shape(
      this.rings,
      p,
      x + dx * 0.099,
      y,
      z + dz * 0.099,
      0.386,
      0.386,
      0.36,
      0x524969,
      0,
      angle,
    );
    this.shape(
      this.bodies,
      p,
      x + dx * 0.106,
      y,
      z + dz * 0.106,
      0.349,
      0.349,
      0.044,
      0x100c24,
      0,
      angle,
    );
    this.shape(
      this.bodies,
      p,
      x + dx * (0.155 + excursion),
      y,
      z + dz * (0.155 + excursion),
      0.157,
      0.157,
      0.063,
      0x5b5672,
      0,
      angle,
    );
    this.shape(
      this.rings,
      p,
      x + dx * 0.152,
      y,
      z + dz * 0.152,
      0.33,
      0.33,
      0.051,
      0xbfbbc0,
      0,
      angle,
    );
    for (let j = -1; j <= 1; j++) {
      this.shape(
        this.boxes,
        p,
        x + 0.22 * j * dz + dx * 0.23,
        y,
        z - 0.22 * j * dx + dz * 0.23,
        0.021,
        0.911,
        0.031,
        0x5c566a,
        0.3,
        angle,
      );
    }
  }

  private truck(metres: number, time: number) {
    this.details['socaHub'] = null;
    const travel = 2.17 * Math.sin(time * 0.109);
    const station = 2690.5 + travel;
    if (Math.abs(metres - station) > 200) return;
    const p = this.course.place(station, 2.97, this.scratch);
    this.shape(this.puffs, p, 0, 0.063, 0, 15.26, 4.88, 1, 0x0c0b15, 0, 0, -Math.PI / 2);
    const box = (x: number, y: number, z: number, w: number, h: number, l: number, c: number) =>
      this.shape(this.boxes, p, x, y, z, w, h, l, c);
    const lit = (x: number, y: number, z: number, w: number, h: number, l: number, c: number) =>
      this.shape(this.led, p, x, y, z, w, h, l, c);
    const steel = 0xc8d1df,
      teal = 0x0caca8,
      black = 0x22192a,
      cab = 0xffefc7;
    box(0, 0.852, 0, 9.28, 0.392, 2.34, black);
    box(-1.18, 1.183, 0, 6.96, 0.284, 2.46, teal);
    box(3.453, 1.31, 0, 2.349, 0.74, 2.31, cab);
    box(3.51, 2.15, 0, 2.181, 1.017, 2.28, 0x26304a);
    box(3.45, 2.73, 0, 2.44, 0.182, 2.41, cab);
    box(2.44, 2.16, 0, 0.415, 1.22, 2.32, cab);
    box(4.602, 0.81, 0, 0.145, 0.245, 2.379, steel);
    for (let j = 0; j < 4; j++) box(4.62, 1.057 + 0.141 * j, 0, 0.086, 0.075, 1.232, black);
    for (const side of [-1, 1]) {
      const z = side * 1.143;
      box(4.58, 2.116, z, 0.11, 1.19, 0.138, cab);
      box(3.08, 2.116, z, 0.086, 1.19, 0.128, cab);
      box(3.45, 1.44, z, 2.36, 0.17, 0.09, teal);
      box(3.08, 1.594, z, 0.23, 0.049, 0.108, black);
      box(4.245, 2.334, z * 1.1, 0.09, 0.061, 0.39, steel);
      box(4.245, 2.186, z * 1.24, 0.116, 0.33, 0.187, black);
      lit(4.642, 1.18, side * 0.93, 0.114, 0.22, 0.39, 0xffefd1);
      lit(4.648, 2.748, side * 0.94, 0.13, 0.094, 0.248, 0xff6b00);
      for (const x of [-3.64, -2.38, 3.819]) {
        this.shape(this.cylinders, p, x, 0.545, z, 0.541, 0.35, 0.541, black, 0, 0, Math.PI / 2);
        const hub = z + side * 0.177;
        this.shape(this.rings, p, x, 0.545, hub, 0.402, 0.402, 0.292, 0x3a3541);
        this.shape(this.cylinders, p, x, 0.545, hub, 0.309, 0.048, 0.309, steel, 0, 0, Math.PI / 2);
        for (let j = 0; j < 6; j++) {
          const a = (Math.PI * j) / 3 - travel / 0.545;
          const height = 0.545 + 0.19 * Math.sin(a);
          this.shape(
            this.bodies,
            p,
            x + 0.19 * Math.cos(a),
            height,
            hub + side * 0.036,
            0.051,
            0.051,
            0.03,
            black,
          );
          if (x < -3 && side < 0 && !j) this.details['socaHub'] = height;
        }
      }
      for (let col = 0; col < 5; col++) {
        const x = -3.779 + col * 1.123;
        for (let j = 0; j < 2; j++) this.driver(p, x, 1.908 + 1.048 * j, side * 1.088, side, time);
        lit(x, 3.607, side * 1.149, 0.919, 0.099, 0.102, col % 2 ? 0xff4082 : 0x33ffff);
        this.link(p, x - 0.52, 3.718, side, x - 0.52, 4.51, side, 0.034, steel);
        this.link(p, x - 0.52, 3.718, side, x + 0.52, 4.51, side, 0.029, steel);
      }
      for (const h of [3.83, 4.16, 4.502]) box(-1.377, h, side, 5.91, 0.055, 0.067, steel);
      for (const x of [-4.378, -1.608, 1.548]) {
        this.link(p, x, 3.36, side * 1.167, x, 5.219, side * 1.167, 0.045, teal);
      }
      for (let i = 0; i < 4; i++)
        lit(
          -4.63,
          0.918 + i * 0.121,
          0.954 * side,
          0.079,
          0.067,
          0.314,
          i === 3 ? 0xff970a : 0xf61c45,
        );
    }
    box(-1.398, 3.56, 0, 6.13, 0.146, 2.413, black);
    box(-1.398, 5.219, 0, 6.16, 0.103, 2.42, 0x6a2e76);
    for (let i = 0; i < 3; i++) {
      for (const s of [-1, 1]) this.driver(p, -4.419, 1.884 + i * 1.052, s * 0.559, 0, time);
      box(-4.447, 1.352 + 1.053 * i, 0, 0.347, 0.055, 2.352, teal);
    }
    for (const h of [4.507, 5.171]) box(-4.409, h, 0, 0.09, 0.086, 2.487, steel);
    for (let i = 0; i < 8; i++) {
      const z = (i - 4) * 0.304;
      this.link(p, -4.459, 4.516, z, -4.459, 5.148, z + 0.297, 0.027, steel);
      lit(-4.564, 4.825, z + 0.139, 0.12, 0.181, 0.19, i % 2 ? 0xff6682 : 0x71fffe);
    }
    box(-4.7, 0.546, 0, 0.186, 0.138, 2.374, steel);
    for (const s of [-1, 1]) lit(-4.68, 2.92, s * 1.173, 0.048, 3.23, 0.062, 0xff9a21);
    this.speakerTruck = p.x;
  }
  /** A mobile pan rack. The playing surface sinks towards the middle,
   * while the lip and the outer ring of notes stay above the skirt. */
  private steelband(metres: number, time: number) {
    this.details['tenorStrike'] = null;
    const travel = 1.941 * Math.sin(time * 0.135);
    const d = 3680.42 + travel;
    if (Math.abs(metres - d) > 180) return;
    const p = this.course.place(d, -2.938, this.scratch);
    this.shape(this.puffs, p, 0, 0.042, 0, 12.35, 3.73, 1, 0x0c0b15, 0, 0, -Math.PI / 2);
    const steel = 0xcdedff,
      yellow = 0xffc528,
      teal = 0x05bdb1,
      ink = 0x2c2744;
    const box = (x: number, y: number, z: number, w: number, h: number, l: number, c: number) =>
      this.shape(this.boxes, p, x, y, z, w, h, l, c);
    box(0, 0.384, 0, 6.983, 0.102, 2.014, ink);
    box(0, 0.5, 0, 6.981, 0.143, 2.041, teal);
    box(-3.478, 1.021, 0, 0.052, 0.068, 2.07, teal);
    for (const s of [-1, 1]) {
      const z = s * 0.99;
      for (const x of [-2.81, 2.81]) {
        this.shape(this.cylinders, p, x, 0.247, z, 0.245, 0.154, 0.245, ink, 0, 0, Math.PI / 2);
        this.shape(this.rings, p, x, 0.247, z + s * 0.081, 0.175, 0.175, 0.26, steel);
        this.shape(
          this.boxes,
          p,
          x,
          0.247,
          z + s * 0.097,
          0.33,
          0.061,
          0.026,
          teal,
          -travel / 0.247,
        );
      }
      for (const x of [-3.419, -0.09, 3.419]) {
        this.link(p, x, 0.481, z, x, 2.611, z, 0.038, teal);
        this.link(p, x, 2.55, z, x, 2.944, 0, 0.041, steel);
      }
      for (const h of [0.72, 1.081]) box(0, h, z, 6.901, 0.037, 0.045, steel);
      for (let j = 0; j < 24; j++) {
        const x = (j - 11.5) * 0.294;
        const c = j % 2 ? yellow : 0xf23947;
        this.shape(this.boxes, p, x, 2.747, z * 0.573, 0.297, 0.065, 1.235, c, 0, 0, s * 0.338);
        this.shape(this.bodies, p, x, 2.51, z * 1.155, 0.148, 0.134, 0.043, c);
      }
      box(0, 2.566, z * 1.15, 7.07, 0.114, 0.07, teal);
    }
    for (let row = 0; row < 5; row++) {
      const x = (row - 2) * 1.341;
      const playerZ = -0.39,
        drumZ = 0.177,
        rim = 1.639;
      const skim = row > 2 ? 0.63 : 0.248;
      const skin = COATS[(3 * row + 1) % COATS.length]!;
      const beat = time * 8.4 + row;
      const lean = 0.044 * Math.sin(beat * 0.5);
      for (const z of [playerZ - 0.08, drumZ]) box(x, 1.21, z, 0.063, 0.082, 0.471, teal);
      this.shape(this.bodies, p, x, 1.432, playerZ, 0.195, 0.221, 0.159, ink);
      this.shape(this.bodies, p, x + lean, 1.719, playerZ, 0.219, 0.315, 0.15, yellow, -lean * 0.8);
      this.shape(this.bodies, p, x + lean, 1.973, playerZ, 0.091, 0.115, 0.094, skin);
      this.face(p, x + lean, 2.12, playerZ + 0.059, skin, teal, row + 1, false);
      for (const s of [-1, 1]) {
        const panX = x + s * 0.315;
        this.shape(this.sleeves, p, panX, rim - skim * 0.5, drumZ, 0.301, skim, 0.301, 0x7284a1);
        this.shape(this.bowls, p, panX, rim + 0.004, drumZ, 0.307, 0.138, 0.307, 0x719ebc);
        this.shape(
          this.rings,
          p,
          panX,
          rim,
          drumZ,
          0.305,
          0.305,
          0.125,
          0xf5ffff,
          0,
          0,
          Math.PI / 2,
        );
        this.shape(
          this.rings,
          p,
          panX,
          rim - skim,
          drumZ,
          0.281,
          0.281,
          0.1,
          0xa5b4c3,
          0,
          0,
          Math.PI / 2,
        );
        for (let j = 0; j < 18; j++) {
          const a = (j * Math.PI) / (j < 12 ? 6 : 3),
            r = j < 12 ? 0.222 : 0.112;
          this.shape(
            this.bodies,
            p,
            panX + Math.cos(a) * r,
            rim - 0.136 * Math.sqrt(1 - (r / 0.306) ** 2),
            drumZ + Math.sin(a) * r,
            0.053,
            0.018,
            0.046,
            j % 3 === 0 ? 0xd4edff : 0xadd0ed,
            0,
            -a,
          );
        }
        for (const z of [drumZ - 0.289, drumZ + 0.289]) {
          box(panX, 1.079, z, 0.037, 0.586, 0.037, teal);
          this.link(p, panX, 1.655, z, panX, 1.683, z + 0.048, 0.016, steel);
        }
        this.link(p, x + s * 0.098, 1.352, playerZ, x + s * 0.138, 0.685, playerZ, 0.094, ink);
        this.shape(
          this.bodies,
          p,
          x + s * 0.138,
          0.635,
          playerZ + 0.063,
          0.081,
          0.072,
          0.146,
          0xfde8d4,
        );
        const lift = 0.125 * (1 + Math.sin(beat + s * 1.25));
        const tip = rim - 0.056 + lift;
        const noteX = panX + s * (0.041 * Math.cos(beat * 0.5));
        const handX = x + s * 0.246 + lean,
          handY = 1.669 + lift * 0.52;
        this.link(
          p,
          x + lean + s * 0.176,
          1.921,
          playerZ,
          x + s * 0.285,
          1.643,
          playerZ + 0.039,
          0.079,
          yellow,
        );
        this.link(p, x + s * 0.285, 1.643, playerZ + 0.039, handX, handY, -0.207, 0.063, skin);
        this.shape(this.bodies, p, handX, handY, -0.207, 0.074, 0.074, 0.073, skin);
        this.link(p, handX, handY, -0.207, noteX, tip, -0.041, 0.012, 0xffddaa);
        this.shape(this.bodies, p, noteX, tip, -0.041, 0.026, 0.031, 0.026, 0xff5258);
        if (row === 0) {
          if (s === 1) this.panMallet = tip;
          else this.details['tenorStrike'] = tip;
        }
      }
    }
  }
  private square(metres: number, time: number) {
    this.banner.visible = Math.abs(metres - 4844) < 206;
    this.details['parliamentTip'] = null;
    if (!this.banner.visible) return;
    const mast = this.course.place(4846, -11.98, this.scratch);
    this.link(mast, 0, 0, 0, 0, 11.4, 0, 0.078, 0xd2e2ec);
    this.shape(this.bodies, mast, 0, 11.5, 0, 0.156, 0.184, 0.156, 0xffce7c);
    this.shape(this.cylinders, mast, 0, 0.6, 0, 0.325, 1.25, 0.325, 0x8f3331);
    this.banner.position.set(mast.x, mast.y + 11.21, mast.z);
    this.banner.rotation.y = mast.heading + 0.474;
    const geom = this.banner.geometry;
    const pos = geom.getAttribute('position'),
      tex = geom.getAttribute('uv');
    for (let i = 0; i < pos.count; i++) {
      const u = tex.getX(i),
        v = tex.getY(i);
      const wind = 5.14 * time - 9 * u + v * 0.59;
      const y = (v - 1) * 2.76 + u * (0.195 * Math.sin(wind) - 0.325);
      pos.setXYZ(i, u * 4.6, y, u * (0.41 * Math.sin(wind) + 0.084 * Math.cos(4 * wind)));
      if (u === 1 && v === 1) this.details['parliamentTip'] = y;
    }
    pos.needsUpdate = true;
  }
  private birds(metres: number, time: number) {
    this.details['dawnWing'] = null;
    if (Math.abs(metres - 5960) > 200) return;
    for (let i = 0; i < 12; i++) {
      const phase = (time * 0.037 + 0.407 + i * 0.013) % 1;
      const lane = (phase - 0.49) * 163;
      const p = this.course.place(5968 + Math.sin(i * 1.89) * 7, lane, this.scratch);
      p.heading -= Math.PI / 2;
      const y = 14.96 + Math.cos(i * 1.674) * 1.75 + 0.52 * Math.sin(time * 1.5 + i);
      const wing =
        0.35 * Math.sin(5.18 * time + i * 1.37) * Math.max(0.12, Math.cos(1.17 * time + i));
      this.shape(this.bodies, p, 0, y, 0, 0.38, 0.081, 0.102, 0x36233d);
      for (const side of [-1, 1]) {
        this.shape(
          this.bodies,
          p,
          0,
          y + wing * 0.5,
          side * 0.299,
          0.157,
          0.041,
          0.366,
          0x27182f,
          0,
          0,
          -side * wing * 1.45,
        );
        this.shape(
          this.bodies,
          p,
          -0.107,
          y + wing - 0.072,
          side * 0.858,
          0.118,
          0.023,
          0.305,
          0x47364b,
          0,
          side * 0.329,
          side * 0.38,
        );
      }
      if (!i) this.details['dawnWing'] = y + wing;
    }
  }
  update(metres: number, time: number) {
    for (const b of this.batches) b.used = 0;
    this.morning.value = 0.44 + 1.3 * Math.min(1, metres / this.course.length);
    this.square(metres, time);
    this.birds(metres, time);
    this.revellers(metres, time);
    this.valance(metres, time);
    this.truck(metres, time);
    this.steelband(metres, time);
    if ((metres > 1250 && metres < 1600) || (metres > 2490 && metres < 2875)) {
      for (let i = 0; i < 17; i++) {
        const offset = i * 7.5,
          span = 150;
        const d = offset + span * Math.ceil((metres - 15 - offset) / span),
          phase = (time * 0.28 + i * 0.17) % 1;
        const p = this.course.place(d, (i % 2 ? 1 : -1) * (2.95 + 0.84 * phase), this.scratch);
        const size = Math.sin(Math.PI * phase) * 3.8;
        const pigment = [0xff2c85, 0xffc524, 0x22eeff][i % 3]!;
        for (let grain = 0; grain < 9; grain++) {
          const theta = grain * 2.41;
          const particle = size * (0.005 + grain * 0.0016);
          this.shape(
            this.bodies,
            p,
            size * 0.18 * Math.cos(theta),
            1.6 + phase * (2.8 + Math.sin(theta)) + 0.22 * Math.sin(theta) - phase * phase * 0.62,
            size * 0.163 * Math.sin(theta),
            particle,
            particle * 1.44,
            particle,
            pigment,
          );
        }
        this.shape(
          this.puffs,
          p,
          0,
          1.7 + phase * 2.2,
          0,
          size,
          size,
          1,
          [0xf43479, 0xffbc38, 0x08dfff][i % 3]!,
          0,
          Math.PI / 2,
        );
      }
    }
    for (const b of this.batches) {
      b.mesh.count = b.used;
      b.mesh.visible = b.used > 0;
      b.mesh.instanceMatrix.needsUpdate = true;
      if (b.mesh.instanceColor) b.mesh.instanceColor.needsUpdate = true;
    }
  }
  aim(metres: number, camera: Vector3, ahead: CoursePlace) {
    const gap = Math.min(Math.abs(metres - 2680), Math.abs(metres - 3670));
    if (gap < 60) {
      const at = this.course.place(metres, 0, this.rider),
        t = this.course.place(metres + 22, 0, this.target);
      const n = Math.min(1, (60 - gap) / 27);
      roadView(
        camera,
        ahead,
        at,
        t.x,
        t.z,
        n * n * (3 - 2 * n),
        0.27,
        1.45 + 14 * Math.tan(at.pitch),
        5.34,
      );
      return;
    }
    const square = metres < 5500;
    const distance = metres - (square ? 4820 : 5930);
    if (distance < -83 || distance > 44) return;
    const at = this.course.place(metres, 0, this.rider);
    const target = this.course.place(square ? 4875 : 5979, square ? -41 : 37, this.target);
    const blend = Math.min(1, (distance + 83) / 56, (44 - distance) / 42);
    roadView(
      camera,
      ahead,
      at,
      target.x,
      target.z,
      blend * blend * (3 - 2 * blend),
      0.32,
      (square ? 2.36 : 2.94) + 14 * Math.tan(at.pitch),
      6.29,
    );
  }
  dispose() {
    for (const b of this.batches) {
      b.mesh.geometry.dispose();
      b.mesh.dispose();
    }
    this.flagPrint.dispose();
    this.banner.geometry.dispose();
    this.banner.material.dispose();
    this.lamps.dispose();
    this.chrome.dispose();
    this.coat.dispose();
    this.mist.dispose();
    this.dust.dispose();
    this.road.dispose();
    this.dirt.dispose();
    this.horizon.geometry.dispose();
    this.horizon.material.dispose();
    this.hills.dispose();
    this.group.clear();
  }
}
