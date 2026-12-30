import { roadView } from './road-view';
import {
  DoubleSide,
  Group,
  InstancedMesh,
  Color,
  BoxGeometry,
  SphereGeometry,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  Object3D,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  Vector3,
} from 'three/webgpu';
import { mix, sin, smoothstep, texture, uniform, uv, vec3 } from 'three/tsl';
import type { Course, CoursePlace } from './course';

const LAP = 4225;
const ASSETS = [
  'asphalt',
  'flats',
  'rock',
  'pool',
  'palm',
  'families',
  'tablecloth',
  'spume',
  'lion',
  'table',
  'signal',
] as const;
// Station, reach, fixed view vector in the horizontal plane, eye height, rise at 14 m and following distance.
// Pan with the rider instead of swinging around a fixed point as a small subject passes.
const VIEWS = [
  [80, 77, 22, -20, 2.18, 0.31, 4.89],
  [690, 93, 16, -28, 7.41, -0.84, 8.63],
  [1090, 75, 31, -28, 5.6, -0.64, 8.36],
  [1130, 75, -3, -38, 8.84, -1.24, 9.82],
  [1400, 82, 31, -17, 2.12, 1.94, 5.94],
  [1558, 79, 14, -42, 11.78, -2.05, 12.72],
  [1750, 72, 18, -11, 2.44, -0.31, 5.2],
  [1940, 69, 42, -14, 2.71, 1.41, 5.68],
  [2300, 154, -173, 179, 4.05, 3.22, 8.41],
  [3020, 163, -529, 921, 3.16, 2.71, 7.0],
  [3645, 177, -1487, 1840, 3.1, 2.1, 6.92],
] as const;
const point = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
const painted = (cutout = false) =>
  new MeshBasicMaterial({ side: DoubleSide, alphaTest: cutout ? 0.45 : 0 });
export class SeaPointPromenade {
  readonly root = new Group();
  readonly materials = {
    LionsHead: painted(true),
    TableMountain: painted(true),
    SignalHill: painted(true),
    BeachRoad: painted(),
    SeaPointFlats: painted(),
    TidalRock: painted(),
    PavilionWater: new MeshBasicNodeMaterial({ side: DoubleSide }),
    CapePalms: painted(true),
    SeaPointFamilies: painted(true),
    CapeAtlantic: new MeshBasicNodeMaterial({ side: DoubleSide }),
  };
  private readonly clock = uniform(0);
  private readonly card = new PlaneGeometry(1, 1);
  private readonly paint = new MeshBasicMaterial();
  private readonly cube = new BoxGeometry();
  private readonly sphere = new SphereGeometry(0.5, 10, 6);
  private readonly bars = new InstancedMesh(this.cube, this.paint, 256);
  private readonly round = new InstancedMesh(this.sphere, this.paint, 192);
  private readonly color = new Color();
  private readonly up = new Vector3(0, 1, 0);
  private readonly delta = new Vector3();
  private readonly mistPaint = new MeshBasicMaterial({
    transparent: true,
    opacity: 0.63,
    depthWrite: false,
    side: DoubleSide,
  });
  private readonly foamPaint = new MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
  });
  private readonly breakers = new InstancedMesh(this.card, this.foamPaint, 84);
  private readonly cloth = new InstancedMesh(this.card, this.mistPaint, 14);
  private readonly matrix = new Object3D();
  private readonly station = point();
  private readonly target = point();
  private readonly reads = {
    seapointStation: 0,
    runnerStride: 0,
    breakerCrest: 0,
    swimmerStroke: 0,
    canopyBank: 0,
    dolphinHeight: 0,
    wheelAngle: 0,
  };
  static async load(course: Course) {
    const loader = new TextureLoader();
    const results = await Promise.allSettled(
      ASSETS.map((n) => loader.loadAsync('courses/seapoint-' + n + '.webp')),
    );
    const textures = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const failure = results.find((r) => r.status === 'rejected');
    if (failure) {
      for (const texture of textures) texture.dispose();
      throw failure.reason;
    }
    return new SeaPointPromenade(course, textures);
  }
  private constructor(
    private readonly course: Course,
    private readonly textures: Texture[],
  ) {
    const faces = [
      this.materials.BeachRoad,
      this.materials.SeaPointFlats,
      this.materials.TidalRock,
      this.materials.PavilionWater,
      this.materials.CapePalms,
      this.materials.SeaPointFamilies,
      this.mistPaint,
      this.foamPaint,
      this.materials.LionsHead,
      this.materials.TableMountain,
      this.materials.SignalHill,
    ];
    for (const [i, material] of faces.entries()) {
      const texture = textures[i]!;
      texture.colorSpace = SRGBColorSpace;
      texture.flipY = i >= 6 && i < 8;
      if (i >= 8) material.fog = false;
      if (i === 0) {
        texture.wrapS = texture.wrapT = RepeatWrapping;
        texture.anisotropy = 4;
      }
      material.map = texture;
    }
    this.materials.TidalRock.color.setRGB(0.65, 0.68, 0.72);
    // Filter the photographed rock pool into refracted pool light, keeping the T marks legible.
    const light = texture(textures[3]!).g;
    const wave = sin(
      uv()
        .y.mul(207)
        .add(this.clock.mul(1.7))
        .add(sin(uv().x.mul(73)).mul(2.4)),
    );
    this.materials.PavilionWater.colorNode = mix(
      vec3(0.011, 0.356, 0.536),
      vec3(0.233, 0.881, 0.837),
      light.mul(0.61).add(wave.mul(0.067)),
    );
    const offshore = uv().y.oneMinus().abs();
    const phase = offshore
      .mul(0.45)
      .add(sin(uv().x.mul(0.11)).mul(0.85))
      .sub(this.clock.mul(1.6));
    const ripple = sin(phase).mul(0.5).add(0.5);
    const surf = smoothstep(0.74, 0.991, ripple).mul(smoothstep(18, 48, offshore).oneMinus());
    const blue = mix(
      vec3(0.025, 0.393, 0.426),
      vec3(0.009, 0.122, 0.27),
      smoothstep(0, 84, offshore),
    );
    this.materials.CapeAtlantic.colorNode = mix(
      blue.mul(ripple.mul(0.14).add(0.86)),
      vec3(0.78, 0.89, 0.86),
      surf,
    );
    this.root.add(this.round, this.bars);
    this.round.frustumCulled = this.bars.frustumCulled = false;
    this.root.add(this.cloth, this.breakers);
    this.breakers.frustumCulled = false;
    this.cloth.frustumCulled = false;
    this.update(0, 0);
  }
  // Work in course coordinates with Y up. Each batch shares one geometry and one material.
  private part(
    batch: InstancedMesh,
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    roll = 0,
    yaw = 0,
    tilt = 0,
  ) {
    this.matrix.position.set(x, y, z);
    this.matrix.rotation.set(tilt, yaw, roll, 'YXZ');
    this.matrix.scale.set(w, h, d);
    this.append(batch, color);
  }
  private append(batch: InstancedMesh, color: number) {
    this.matrix.updateMatrix();
    batch.setMatrixAt(batch.count, this.matrix.matrix);
    batch.setColorAt(batch.count++, this.color.setHex(color));
  }
  private link(
    color: number,
    w: number,
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
  ) {
    this.matrix.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
    this.delta.set(bx - ax, by - ay, bz - az);
    this.matrix.scale.set(w, this.delta.length() + w * 0.22, w);
    this.matrix.quaternion.setFromUnitVectors(this.up, this.delta.normalize());
    this.append(this.bars, color);
  }

  private running(time: number) {
    // Keep the whole stride on the straight section of the promenade.
    const skin = [0x905131, 0xcc8357, 0x6e3929, 0xe1a77d];
    const shirts = [0xfd5127, 0xece8ce, 0x00a0ba, 0xf5c338];
    for (const [i, origin] of [
      92, 104, 109, 116, 251, 358, 479, 536, 867, 964, 1308, 1854,
    ].entries()) {
      if (Math.abs(this.station.x - origin) > 184) continue;
      const phase = time * 0.115 + i * 0.63;
      const dir = Math.cos(phase) > 0 ? 1 : -1;
      const x = origin + 17 * Math.sin(phase);
      const y = this.course.place(x, 0, this.target).y;
      const z = -18.44 - (i % 3) * 1.16;
      const stride = time * 8.85 + i * 1.73;
      const waist = y + 0.91 + 0.07 * Math.sin(stride) ** 2;
      const tan = skin[i % 4]!,
        jersey = shirts[i % 4]!;
      const navy = 0x1b263b;
      this.part(this.round, 0xa99d87, x, y + 0.012, z, 0.96, 0.018, 0.37);
      this.part(
        this.round,
        jersey,
        x + 0.065 * dir,
        waist + 0.28,
        z,
        0.317,
        0.633,
        0.47,
        -0.17 * dir,
      );
      this.part(this.round, tan, x + 0.14 * dir, waist + 0.702, z, 0.236, 0.308, 0.236);
      this.part(this.round, navy, x + 0.12 * dir, waist + 0.789, z, 0.254, 0.155, 0.256);
      this.part(this.bars, jersey, x + 0.24 * dir, waist + 0.774, z, 0.223, 0.032, 0.202);
      this.part(this.round, navy, x, waist, z, 0.32, 0.241, 0.384);
      for (const side of [-1, 1]) {
        const swing = Math.sin(stride) * side,
          kick = Math.cos(stride) * side;
        const hipZ = z + side * 0.112;
        const knee = 0.33 + swing * 0.56,
          foot = knee - 0.69 + 0.52 * kick;
        const kx = x + dir * 0.46 * Math.sin(knee),
          ky = waist - 0.46 * Math.cos(knee);
        const fx = kx + dir * 0.44 * Math.sin(foot),
          fy = Math.max(y + 0.058, ky - 0.44 * Math.cos(foot));
        this.link(navy, 0.15, x, waist, hipZ, kx, ky, hipZ);
        this.link(tan, 0.107, kx, ky, hipZ, fx, fy, hipZ);
        this.part(this.round, jersey, fx + 0.076 * dir, fy, hipZ, 0.29, 0.114, 0.12, 0.16 * kick);
        const shoulderZ = z + side * 0.213;
        const ex = x + dir * (-0.056 - 0.236 * swing),
          ey = waist + 0.257 + 0.073 * swing * swing;
        this.link(jersey, 0.115, x + 0.12 * dir, waist + 0.46, shoulderZ, ex, ey, shoulderZ);
        this.link(
          tan,
          0.086,
          ex,
          ey,
          shoulderZ,
          ex + dir * 0.275,
          ey + 0.088 - 0.18 * swing,
          shoulderZ,
        );
        if (!i && side === 1) this.reads.runnerStride = kx - x;
      }
      if (i === 1) {
        const dog = x + dir * 1.56;
        this.part(this.round, 0xa06026, dog, y + 0.47, z + 0.51, 0.84, 0.376, 0.31);
        this.part(this.round, 0x72391c, dog + 0.37 * dir, y + 0.72, z + 0.51, 0.36, 0.34, 0.31);
        this.link(
          0x885322,
          0.069,
          dog - 0.29 * dir,
          y + 0.54,
          z + 0.51,
          dog - 0.6 * dir,
          y + 0.76,
          z + 0.56,
        );
        for (const s of [-1, 1])
          for (const end of [-1, 1]) {
            const leg = dog + end * 0.24;
            this.link(
              0x995020,
              0.074,
              leg,
              y + 0.42,
              z + 0.51 + s * 0.106,
              leg + s * end * 0.21 * Math.sin(stride),
              y + 0.028,
              z + 0.51 + s * 0.106,
            );
          }
      }
    }
  }

  private freestyle(time: number) {
    for (let lane = 0; lane < 8; lane++) {
      const phase = time * 0.064 + lane * 1.5;
      const x = 1140 + 22.9 * Math.sin(phase),
        z = -38.75 - lane * 3.5;
      const dir = Math.cos(phase) > 0 ? 1 : -1;
      const stroke = time * 3.81 + lane * 0.94;
      const tan = lane % 2 ? 0x85472c : 0xc0784a;
      this.part(
        this.round,
        0xd5f9f2,
        x - dir * 0.83,
        3.142,
        z,
        2.64,
        0.049,
        0.47 + 0.04 * Math.sin(stroke),
      );
      this.part(
        this.round,
        0x194268,
        x,
        3.169,
        z,
        1.23,
        0.216,
        0.41,
        0,
        0,
        0.33 * Math.sin(stroke),
      );
      this.part(
        this.round,
        lane % 2 ? 0xffcf16 : 0xef513d,
        x + dir * 0.725,
        3.215,
        z,
        0.26,
        0.258,
        0.223,
      );
      for (const side of [-1, 1]) {
        const reach = side * Math.cos(stroke),
          rise = side * Math.sin(stroke);
        const ex = x + dir * (0.382 + 0.32 * reach),
          ey = 3.12 + 0.35 * rise;
        const ez = z + side * 0.294;
        this.link(tan, 0.112, x + dir * 0.41, 3.12, z + side * 0.18, ex, ey, ez);
        this.link(tan, 0.09, ex, ey, ez, x + dir * (0.54 + 0.623 * reach), 3.032 + 0.29 * rise, ez);
        this.link(
          tan,
          0.11,
          x - dir * 0.3,
          3.141,
          z + side * 0.092,
          x - dir * 1.16,
          3.125 + 0.102 * Math.sin(2 * stroke) * side,
          z + side * 0.109,
        );
        if (!lane && side === 1) this.reads.swimmerStroke = ey;
      }
    }
  }

  private flight(time: number) {
    // Ribbed parafoil, brake lines and two seated harnesses. Roll about the suspension point.
    const x = 1435 + 7 * Math.sin(time * 0.146),
      y = 11.28 + 1.58 * Math.sin(time * 0.27);
    const z = -19 + 3.3 * Math.sin(time * 0.16);
    const bank = 0.222 * Math.sin(time * 0.41);
    this.reads.canopyBank = bank;
    for (let i = -9; i <= 9; i++) {
      const t = i / 9,
        a = t * 1.137;
      const u = 6.6 * Math.sin(a),
        h = 4.8 + 5.07 * Math.cos(a);
      const topX = x + u * Math.cos(bank) - h * Math.sin(bank);
      const topY = y + u * Math.sin(bank) + h * Math.cos(bank);
      const topZ = z - 0.96 * t * t;
      const angle = bank - 0.8 * a;
      this.part(this.round, 0x1874aa, topX, topY, topZ, 1.07, 0.63, 3.62 - 0.85 * t * t, angle);
      this.part(this.round, 0xf7f0d0, topX, topY - 0.119, topZ + 0.6, 0.96, 0.59, 1.96, angle);
      this.part(this.round, 0xe83a21, topX, topY - 0.02, topZ + 1.35, 0.92, 0.57, 0.83, angle);
      if (i % 3 === 0)
        this.link(0x313945, 0.027, x + Math.sign(i) * 0.47, y + 0.27, z, topX, topY - 0.15, topZ);
    }
    for (let i = 0; i < 2; i++) {
      const v = z + i * 0.68,
        up = y - i * 0.39;
      this.part(this.round, 0x152b36, x, up - 0.46, v - 0.16, 0.72, 1.22, 0.66, 0, 0, -0.31);
      this.part(this.round, 0xb57848, x, up + 0.15, v, 0.35, 0.379, 0.36);
      this.part(this.round, i ? 0xfed02a : 0xed4a28, x, up + 0.25, v, 0.396, 0.29, 0.398);
      for (const s of [-1, 1]) {
        const thigh = x + s * 0.193;
        this.link(0x184d73, 0.207, thigh, up - 0.76, v, thigh, up - 0.74, v + 0.62);
        this.link(0x273450, 0.166, thigh, up - 0.74, v + 0.62, thigh, up - 1.2, v + 1.083);
        this.link(0x992f20, 0.135, thigh, up - 0.21, v, x + s * 0.43, up + 0.32, v + 0.096);
      }
    }
  }

  private pod(time: number) {
    for (let i = 0; i < 5; i++) {
      const phase = time * 1.97 + i * 0.85 + 2.02;
      const x = 1570 + 13 * Math.sin(time * 0.097) - 4 * i,
        z = -47 - i * 1.69;
      const y = -0.53 + 1.57 * Math.cos(phase);
      const angle = -0.78 * Math.sin(phase);
      const dir = Math.cos(time * 0.097) > 0 ? 1 : -1;
      const dx = Math.cos(angle) * dir,
        dy = Math.sin(angle);
      this.part(this.round, 0x45667c, x, y, z, 1.85, 0.49, 0.48, angle * dir);
      this.part(this.round, 0xdee4d8, x, y - 0.145, z, 1.52, 0.288, 0.405, angle * dir);
      this.part(
        this.round,
        0x293d56,
        x - 0.67 * dx,
        y - 0.67 * dy,
        z,
        0.93,
        0.263,
        0.316,
        angle * dir,
      );
      this.part(
        this.round,
        0x344858,
        x - 0.18 * dx,
        y + 0.288 - 0.18 * dy,
        z,
        0.18,
        0.581,
        0.095,
        (angle + 0.4) * dir,
      );
      this.part(
        this.round,
        0x324454,
        x - 1.11 * dx,
        y - 1.11 * dy,
        z,
        0.38,
        0.12,
        0.664,
        angle * dir,
      );
      const foam = 1 - Math.min(1, Math.abs(y + 0.15));
      this.part(this.round, 0xd3eae6, x, -0.122, z, 1.84 + foam, 0.07 + foam * 0.188, 0.61 + foam);
      if (!i) this.reads.dolphinHeight = y;
    }
  }

  private blueTrain(time: number) {
    // Racetrack centreline. The cab, coaches and their wheels follow the same arc length.
    const radius = 2.25,
      turn = Math.PI * radius;
    const distance = 16 + time * 1.96;
    const angle = distance / 0.199;
    const navy = 0x104483,
      black = 0x192332,
      brass = 0xf4b62f,
      cream = 0xf3f0dd;
    for (let car = 0; car < 5; car++) {
      const d = (distance - 3.33 * car) % (240 + turn * 2);
      const out = d < 120 + turn;
      const u = out ? d : d - 120 - turn;
      const turnAngle = Math.max(0, u - 120) / radius;
      const a = turnAngle + (out ? 0 : Math.PI);
      const x = (out ? 1700 + Math.min(u, 120) : 1820 - Math.min(u, 120)) + radius * Math.sin(a);
      const z = -11.75 + radius * Math.cos(a);
      const y = this.course.place(x, 0, this.target).y + 0.136;
      const c = Math.cos(a),
        s = Math.sin(a);
      const block = (
        color: number,
        dx: number,
        h: number,
        dz: number,
        w: number,
        b: number,
        l: number,
        round = false,
        roll = 0,
      ) => {
        this.part(
          round ? this.round : this.bars,
          color,
          x + dx * c + dz * s,
          y + h,
          z - dx * s + dz * c,
          w,
          b,
          l,
          roll,
          a,
        );
      };
      block(black, 0, 0.45, 0, 3.25, 0.157, 1.06);
      for (const dx of [-1.03, 0, 1.03])
        for (const side of [-1, 1]) {
          block(black, dx, 0.201, side * 0.35, 0.412, 0.407, 0.155, true);
          block(brass, dx, 0.201, side * 0.43, 0.328, 0.073, 0.054, false, -angle);
          block(cream, dx, 0.201, side * 0.43, 0.328, 0.06, 0.055, false, Math.PI / 2 - angle);
        }
      if (!car) {
        this.reads.wheelAngle = -angle;
        block(navy, 0.42, 0.986, 0, 2.21, 0.93, 0.916, true);
        for (const dx of [0, 0.44, 0.89]) block(cream, dx, 0.989, 0, 0.092, 0.951, 0.941, true);
        block(black, 1.244, 0.99, 0, 0.531, 0.95, 0.94, true);
        block(black, 1.144, 1.56, 0, 0.224, 0.682, 0.23);
        block(black, 1.144, 1.93, 0, 0.392, 0.166, 0.382);
        block(brass, 1.475, 1.35, 0, 0.25, 0.355, 0.345, true);
        block(navy, 0.15, 1.44, 0, 0.36, 0.46, 0.35, true);
        block(navy, -0.98, 0.839, 0, 1.27, 0.781, 1.07);
        block(navy, -0.51, 1.6, 0, 0.158, 1.07, 1.098);
        for (const side of [-1, 1]) {
          block(brass, -0.408, 1.757, 0.24 * side, 0.117, 0.427, 0.34, true);
          block(black, -0.382, 1.757, 0.24 * side, 0.109, 0.327, 0.25, true);
          block(brass, -1.055, 0.89, 0.539 * side, 0.864, 0.379, 0.034);
          block(navy, -1.055, 0.89, 0.564 * side, 0.789, 0.318, 0.048);
          block(navy, -1.49, 1.67, 0.441 * side, 0.116, 0.88, 0.118);
        }
        block(black, -1.018, 2.103, 0, 1.61, 0.177, 1.38);
      } else {
        block(navy, 0, 0.785, 0, 3.073, 0.49, 1.071);
        block(brass, 0, 0.897, 0, 3.075, 0.068, 1.118);
        block(0xabc3ce, 0, 1.884, 0, 3.18, 0.121, 1.302);
        for (const dx of [-1.46, 0, 1.46]) {
          for (const side of [-1, 1]) block(cream, dx, 1.377, 0.485 * side, 0.075, 0.98, 0.072);
        }
        for (const dx of [-0.91, 0.185, 0.89]) {
          block(car % 2 ? 0xc74e27 : 0x218c95, dx, 1.138, 0, 0.392, 0.52, 0.396, true);
          block(0x9e6144, dx, 1.46, 0, 0.304, 0.351, 0.34, true);
        }
      }
    }
  }
  update(metres: number, time: number) {
    this.clock.value = time;
    this.course.place(metres, 0, this.station);
    this.reads.seapointStation = metres;
    for (let i = 0; i < this.breakers.count; i++) {
      const x = 705 + (i - 30) * 24;
      const shore =
        x >= 1070 && x <= 1198
          ? 72
          : x >= 669 && x <= 765
            ? 39
            : x >= 1521 && x <= 1626
              ? 56
              : 34 + 3 * Math.sin(x / 53);
      const phase = time * 0.79 + i * 1.74;
      const crest = 0.48 + 0.45 * Math.sin(phase);
      this.matrix.position.set(x, crest, -(shore + 4.8 + 2.8 * Math.cos(phase) + (i % 3) * 3.1));
      this.matrix.rotation.set(-Math.PI / 2 + 0.16 * Math.sin(phase), 0, 0.07 * Math.cos(i * 1.19));
      this.matrix.scale.set(21 + (i % 5) * 1.2, 3.65 + 1.07 * Math.sin(phase), 1);
      this.matrix.updateMatrix();
      this.breakers.setMatrixAt(i, this.matrix.matrix);
      if (i === 30) this.reads.breakerCrest = this.matrix.position.y;
    }
    this.breakers.instanceMatrix.needsUpdate = true;
    this.round.count = this.bars.count = 0;
    this.running(time);
    const x = this.station.x;
    if (Math.abs(x - 1136) < 176) this.freestyle(time);
    if (Math.abs(x - 1429) < 196) this.flight(time);
    if (Math.abs(x - 1574) < 179) this.pod(time);
    if (Math.abs(x - 1760) < 190) this.blueTrain(time);
    for (const batch of [this.bars, this.round]) {
      batch.instanceMatrix.needsUpdate = true;
      if (batch.instanceColor) batch.instanceColor.needsUpdate = true;
    }
    for (let i = 0; i < this.cloth.count; i++) {
      this.matrix.position.set(
        -1640 + 99 * i + 16 * Math.sin(time * 0.023 + i * 0.4),
        663 + 15 * Math.sin(i * 0.9 + time * 0.04),
        1715 - (i % 3) * 17,
      );
      this.matrix.scale.set(260 + (i % 4) * 24, 57 + (i % 3) * 15, 1);
      this.matrix.rotation.set(0, 0, 0.09 * Math.sin(i));
      this.matrix.updateMatrix();
      this.cloth.setMatrixAt(i, this.matrix.matrix);
    }
    this.cloth.instanceMatrix.needsUpdate = true;
  }
  sightline(metres: number, camera: Vector3, ahead: CoursePlace) {
    const d = metres % LAP;
    const rider = this.course.place(metres, 0, this.station);
    for (const [station, span, dx, dz, eye, pitch, distance] of VIEWS) {
      const offset = Math.abs(d - station);
      if (offset >= span) continue;
      const t = Math.min(1, (span - offset) / (span * 0.78));
      roadView(
        camera,
        ahead,
        rider,
        rider.x + dx,
        rider.z + dz,
        t * t * (3 - 2 * t),
        eye - 1.8,
        pitch,
        distance,
        'alongside',
      );
    }
  }
  report() {
    return this.reads;
  }
  dispose() {
    this.root.clear();
    for (const item of [
      this.card,
      this.sphere,
      this.cube,
      this.bars,
      this.round,
      this.paint,
      this.cloth,
      this.breakers,
      this.foamPaint,
      this.mistPaint,
      ...Object.values(this.materials),
      ...this.textures,
    ])
      item.dispose();
  }
}
