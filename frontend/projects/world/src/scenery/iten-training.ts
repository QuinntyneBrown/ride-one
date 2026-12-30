import { mix, positionWorld, texture, uniform, uv, vertexColor } from 'three/tsl';
import {
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  MeshLambertMaterial,
  Object3D,
  MirroredRepeatWrapping,
  PlaneGeometry,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
} from 'three/webgpu';
import type { Course } from './course';
import { ItenVerges } from './iten-verges';
import { canvasTexture } from './world-kit';

// Metres, easing range, pan in degrees, extra distance and lift in metres.
const VIEWS = [
  [80, 125, -10, 0.24, 0.08],
  [2840, 136, 2, 0.18, 0.04],
  [5610, 171, 13.6, 0.2, 0.06],
  [8720, 252, -48, 2.72, 1.51],
  [12810, 142, 3, 0.23, 0.08],
  [16940, 362, 51, 1.31, 0.58],
] as const;
const RUNNERS = 12;
const RUN_SPEED = 3.4;
const RUN_PHASE_RATE = 8.7;

/** Repeat road traffic every 204 m, recycling only between a point behind the
 * camera and one in the distant haze. At constant time each copy stays put. */
function nearRider(position: number, rider: number) {
  const interval = 204;
  return position + interval * Math.ceil((rider - 24 - position) / interval);
}
const CATTLE = 7;
const CLOTHING = [0xd4553e, 0x5f955a, 0x365c90, 0xe4b950, 0x964359];
const SKIN = [0x785742, 0x664437, 0x75503c, 0x6f4a38, 0x79523b];

function placard(text: string, width: number, base: string, ink = '#eee4c4') {
  const map = canvasTexture(1024, 160, (g) => {
    g.fillStyle = base;
    g.fillRect(0, 0, 1024, 160);
    g.strokeStyle = '#c5be9c';
    g.lineWidth = 6;
    g.strokeRect(9, 9, 1006, 142);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'bold 95px sans-serif';
    g.fillStyle = ink;
    g.fillText(text, 512, 86, 965);
  });
  return new Mesh(
    new PlaneGeometry(width, (width * 160) / 1024),
    new MeshBasicMaterial({ map, side: DoubleSide }),
  );
}

/** Roadside athletes and grazing stock use the same joint geometry at fixed, bounded instance counts. */
export class ItenTraining {
  readonly root = new Group();
  private readonly shape = new SphereGeometry(1, 10, 7);
  private readonly surface = new MeshLambertMaterial();
  private readonly athletes = new InstancedMesh(this.shape, this.surface, RUNNERS * 23);
  private readonly herd = new InstancedMesh(this.shape, this.surface, CATTLE * 23);
  private readonly joint = new Object3D();
  private readonly pose = new Group();
  private slot = 0;
  private readonly scratch = { x: 0, y: 0, z: 0, heading: 0, pitch: 0 };
  private readonly verges: ItenVerges;
  private readonly bike: Mesh;
  private readonly signs = [
    placard('KAMARINY STADIUM', 4.21, '#256454'),
    placard('ITEN • HOME OF CHAMPIONS', 9.15, '#1e644a'),
    placard('SLOW DOWN  •  RUNNERS', 2.31, '#f4f0e1', '#184f9a'),
  ];
  private readonly flora: MeshBasicMaterial;
  private readonly rim: MeshBasicNodeMaterial;
  private readonly approach = uniform(0);
  readonly murram = new MeshBasicNodeMaterial({ side: DoubleSide });
  private stride = 0;
  private head = 0;
  private motorcyclePosition = 0;
  static async load(course: Course) {
    const loader = new TextureLoader();
    const images = await Promise.allSettled([
      loader.loadAsync('courses/iten-trees.webp'),
      loader.loadAsync('courses/iten-kerio.webp'),
      loader.loadAsync('courses/iten-laterite.webp'),
    ]);
    const loaded: Texture[] = [];
    for (const result of images) if (result.status === 'fulfilled') loaded.push(result.value);
    const failure = images.find((result) => result.status === 'rejected');
    if (failure) {
      loaded.forEach((image) => image.dispose());
      throw failure.reason;
    }
    return new ItenTraining(course, loaded[0]!, loaded[1]!, loaded[2]!);
  }
  private constructor(
    private readonly course: Course,
    private readonly trees: Texture,
    private readonly valley: Texture,
    private readonly dirt: Texture,
  ) {
    for (const texture of [trees, valley]) {
      texture.flipY = false;
      texture.colorSpace = SRGBColorSpace;
    }
    this.flora = new MeshBasicMaterial({ map: trees, alphaTest: 0.48, side: DoubleSide });
    this.rim = new MeshBasicNodeMaterial({
      side: DoubleSide,
      fog: false,
      transparent: true,
      depthWrite: false,
    });
    const skyImage = texture(valley, uv());
    this.rim.colorNode = skyImage.rgb;
    const horizontal = uv().x.mul(uv().x.oneMinus()).mul(19).clamp(0, 1);
    const upper = uv().y.mul(5.8).clamp(0, 1);
    this.rim.opacityNode = this.approach.mul(horizontal).mul(upper);
    dirt.wrapS = dirt.wrapT = MirroredRepeatWrapping;
    dirt.colorSpace = SRGBColorSpace;
    dirt.anisotropy = 4;
    const aggregate = texture(dirt, positionWorld.xz.mul(0.21)).rgb;
    const grit = texture(dirt, positionWorld.zx.mul(0.71)).r;
    const relief = aggregate.r.mul(2.284).add(grit.mul(1.278)).clamp(0.53, 1.53);
    const local = vertexColor().rgb;
    this.murram.colorNode = mix(local.mul(relief), aggregate, 0.197);
    this.verges = new ItenVerges(course);
    this.root.add(this.verges.root);
    this.pose.add(this.joint);
    this.athletes.frustumCulled = false;
    this.herd.frustumCulled = false;
    this.bike = this.verges.motorbike();
    for (const [n, side, text, paint] of [
      [1, 1, 'DUKA', '#1d6457'],
      [2, 1, 'CHAI · CHAPATI', '#95422e'],
      [3, 1, 'MATUNDA', '#1d6789'],
      [2, -1, 'SOKO', '#9b3429'],
      [3, -1, 'MAZIWA', '#264f87'],
    ] as const) {
      const label = placard(text, 4.915, paint);
      const p = course.place(12804 + 8.248 * n, -side * (side > 0 ? 6.645 : 8.54));
      label.position.set(p.x, p.y + 3.088, p.z);
      label.rotation.y = p.heading + (side * Math.PI) / 2;
      this.signs.push(label);
    }
    this.root.add(this.athletes, this.herd, this.bike, ...this.signs);
    for (let i = 0; i < RUNNERS; i++) {
      const tone = SKIN[i % SKIN.length]!;
      const tones = [
        CLOTHING[i % CLOTHING.length]!,
        0x151c2b,
        tone,
        0x201a1a,
        0xfbefcf,
        0x704633,
        0x292d36,
      ];
      for (let side = 0; side < 2; side++)
        tones.push(tone, tone, i % 2 ? 0xffbc2c : 0x30bbb8, 0xf4eddb, tone, tone, tone, 0xeceadc);
      tones.forEach((tone, j) => this.athletes.setColorAt(i * 23 + j, new Color(tone)));
    }
    for (let i = 0; i < CATTLE; i++) {
      const coat = [0xf2e4c8, 0x813e22, 0xe4d19a, 0xab6641, 0xf2d794, 0xeadeca, 0x85553f][i]!;
      const patch = i % 2 ? 0xfff3d6 : 0x30241f;
      [
        coat,
        patch,
        patch,
        0x73594b,
        0xcbbb98,
        0xcbbb98,
        coat,
        coat,
        coat,
        coat,
        patch,
        patch,
        patch,
        0xf8eedf,
        0xf8eedf,
        0xf8eedf,
        0xf8eedf,
        0x403731,
        0x493727,
        0x493727,
        0x493727,
        0x493727,
        0x605632,
      ].forEach((t, j) => this.herd.setColorAt(i * 23 + j, new Color(t)));
    }
    for (const [mesh, metres, lane, lift] of [
      [this.signs[0]!, 8738, -6.5, 1.97],
      [this.signs[1]!, 12843, 0.0, 5.27],
      [this.signs[2]!, 2851, -5.07, 1.52],
    ] as const) {
      const p = course.place(metres, lane);
      mesh.position.set(p.x, p.y + lift, p.z);
      mesh.rotation.y = p.heading;
    }
  }
  get materials() {
    return { ItenFlora: this.flora, KerioRim: this.rim, Murram: this.murram };
  }
  private body(
    batch: InstancedMesh,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    angle = 0,
  ) {
    this.joint.position.set(x, y, z);
    this.joint.scale.set(w, h, d);
    this.joint.rotation.z = angle;
    this.joint.updateWorldMatrix(false, false);
    batch.setMatrixAt(this.slot++, this.joint.matrixWorld);
  }
  private anchor(holder: Object3D, metres: number, lane: number, lift = 0) {
    const p = this.course.place(metres, lane, this.scratch);
    holder.position.set(p.x, p.y + lift, p.z);
    holder.rotation.y = p.heading + Math.PI / 2;
  }
  /** The centre of each shoe travels backwards at road speed until toe-off.
   * Recover on a higher arc, then solve for a forward-bent knee between hip and ankle. */
  private leg(phase: number, side: number, hip: number) {
    const cycle = (2 * Math.PI) / RUN_PHASE_RATE,
      plant = 0.215;
    const t = ((phase + (side > 0 ? Math.PI : 0)) % (2 * Math.PI)) / RUN_PHASE_RATE;
    const swing = Math.max(0, (t - plant) / (cycle - plant));
    const a = Math.PI * swing;
    const ankle =
      t <= plant
        ? RUN_SPEED * (plant * 0.5 - t)
        : -RUN_SPEED *
          (plant * 0.5 * Math.cos(a) + ((cycle - plant) * Math.sin(2 * a)) / (2 * Math.PI));
    const height = 0.063 + 0.398 * Math.sin(a) ** 1.65 * (1 + 0.34 * Math.cos(a));
    const dy = hip - height;
    const bend = Math.sqrt(Math.max(0, 0.466 ** 2 / (ankle ** 2 + dy ** 2) - 0.25));
    const kx = 0.5 * ankle + dy * bend,
      ky = hip - 0.5 * dy + ankle * bend;
    const b = this.athletes,
      lane = 0.094 * side;
    this.body(b, 0.5 * kx, 0.5 * (hip + ky), lane, 0.084, 0.251, 0.086, Math.atan2(kx, hip - ky));
    const calf = Math.atan2(ankle - kx, ky - height);
    this.body(b, 0.5 * (kx + ankle), 0.5 * (ky + height), lane, 0.058, 0.235, 0.059, calf);
    const roll = -0.82 * Math.sin(a) * Math.max(0, Math.cos(a));
    this.body(b, ankle + 0.051, height, lane, 0.146, 0.057, 0.065, roll);
    this.body(
      b,
      ankle + 0.21 * (kx - ankle),
      height + 0.21 * (ky - height),
      lane,
      0.047,
      0.082,
      0.052,
      calf,
    );
    // Arm swing opposes the leg. Hands stay well forward of the elbow.
    const arm = -0.13 + side * 0.81 * Math.cos(phase + 0.26);
    const x = 0.06 + 0.27 * Math.sin(arm),
      y = hip + 0.42 - 0.27 * Math.cos(arm),
      z = side * 0.187;
    const fore = 1.76 + arm * 0.73;
    this.body(b, 0.5 * (x + 0.06), 0.5 * (hip + 0.42 + y), z, 0.056, 0.149, 0.054, arm);
    this.body(
      b,
      x + 0.119 * Math.sin(fore),
      y - 0.119 * Math.cos(fore),
      z,
      0.045,
      0.132,
      0.048,
      fore,
    );
    this.body(
      b,
      x + 0.252 * Math.sin(fore),
      y - 0.252 * Math.cos(fore),
      z,
      0.05,
      0.068,
      0.044,
      fore,
    );
    this.body(
      b,
      ankle + 0.055 + 0.038 * Math.sin(roll),
      height - 0.038 * Math.cos(roll),
      lane,
      0.147,
      0.021,
      0.066,
      roll,
    );
  }
  private trackRunner(i: number, time: number) {
    // Kamariny's two 86 m straights and two arcs share their centre with the baked oval.
    const centre = this.course.place(8760, -57, this.scratch);
    const radius = 34 + (i % 2) * 1.12,
      half = 86 + Math.PI * radius;
    const distance =
      (RUN_SPEED * time + (Math.floor(i / 4) * half * 2) / 3 + 2.6 * (i % 4) + 52) % (2 * half);
    const along = distance % half,
      sign = distance < half ? 1 : -1;
    const arc = Math.max(0, (along - 86) / radius);
    const u = sign * (Math.min(86, along) - 43 + radius * Math.sin(arc));
    const v = -sign * radius * Math.cos(arc);
    const h = centre.heading + Math.PI / 2,
      c = Math.cos(h),
      s = Math.sin(h);
    this.pose.position.set(centre.x + c * u - s * v, centre.y - 1.875, centre.z - s * u - c * v);
    this.pose.rotation.set(0, h + arc + (sign === 1 ? 0 : Math.PI), 0);
  }
  private run(metres: number, time: number) {
    this.slot = 0;
    for (let i = 0; i < RUNNERS; i++) {
      const phase = time * RUN_PHASE_RATE + i * 1.9;
      if (i === 0) this.stride = Math.sin(phase);
      if (metres > 7500) this.trackRunner(i, time);
      else {
        const start = 2742 + 51 * Math.floor(i / 3) + (i % 3) * 1.32;
        const distance = nearRider(start + RUN_SPEED * time, metres);
        const lane = 2.35 + 0.66 * (i % 2);
        this.anchor(this.pose, distance, lane, -0.01 - (0.06 * (lane - 2.06)) / 1.29);
        this.pose.rotation.z = this.scratch.pitch;
      }
      this.pose.updateMatrixWorld();
      const b = this.athletes;
      const hip = 0.846 - 0.031 * Math.cos(2 * (phase - 0.93));
      this.body(b, 0.038, hip + 0.253, 0, 0.134, 0.272, 0.181, -0.16);
      this.body(b, 0, hip + 0.012, 0, 0.142, 0.135, 0.17);
      this.body(b, 0.116, hip + 0.623, 0, 0.105, 0.139, 0.108, -0.12);
      this.body(b, 0.108, hip + 0.693, 0, 0.109, 0.088, 0.11, -0.15);
      this.body(b, 0.062, hip + 0.37, 0, 0.14, 0.054, 0.187, -0.16);
      this.body(b, -0.087, 0.014, -0.042, 0.54, 0.005, 0.194);
      this.body(b, 0, hip + 0.088, 0, 0.138, 0.031, 0.165);
      this.leg(phase, -1, hip);
      this.leg(phase, 1, hip);
    }
    this.athletes.instanceMatrix.needsUpdate = true;
  }
  private graze(time: number) {
    this.slot = 0;
    for (let i = 0; i < CATTLE; i++) {
      const goat = i > 3,
        scale = goat ? 0.55 : 1;
      const tilt = 0.23 + 0.21 * Math.sin(time * 0.83 + i);
      if (i === 0) this.head = tilt;
      this.anchor(this.pose, 5620.6 + i * 3.24, 5.43 + (i % 2) * 1.48, -0.303);
      this.pose.rotation.y += 0.87 + i * 1.61;
      this.pose.rotation.z = this.scratch.pitch * Math.cos(0.87 + i * 1.61);
      this.pose.scale.setScalar(scale);
      this.pose.updateMatrixWorld();
      const b = this.herd;
      this.body(b, 0, 0.99, 0, 0.94, 0.42, 0.34);
      this.body(b, 0.72, 0.69 + tilt * 0.67, 0, 0.475, 0.247, 0.259, -0.89 + tilt);
      this.body(b, 1.0, 0.315 + tilt, 0, 0.28, 0.225, 0.18, -0.82 + tilt);
      this.body(b, 1.157, 0.15 + tilt, 0, 0.12, 0.11, 0.16);
      for (const sign of [-1, 1])
        this.body(b, 0.93, 0.51 + tilt, 0.13 * sign, 0.064, 0.18, 0.047, -0.38);
      for (const x of [-0.62, 0.6])
        for (const side of [-1, 1]) this.body(b, x, 0.49, 0.19 * side, 0.087, 0.38, 0.075);
      this.body(b, -0.89, 0.65, 0.14, 0.045, 0.32, 0.043, -0.15);
      this.body(b, 0.46, 1.03, 0.005, 0.341, 0.369, 0.335);
      this.body(b, -0.475, 1.146, 0.04, 0.226, 0.266, 0.301);
      for (const x of [-0.62, 0.6])
        for (const side of [-1, 1]) this.body(b, x, 0.14, 0.19 * side, 0.069, 0.152, 0.067);
      this.body(b, 1.085, 0.387 + tilt, 0, 0.035, 0.04, 0.18);
      for (const x of [-0.62, 0.6])
        for (const side of [-1, 1])
          this.body(b, x + 0.008, 0.036, 0.19 * side, 0.081, 0.051, 0.075);
      this.body(b, -0.127, 0.016, -0.171, 1.073, 0.012, 0.594);
    }
    this.pose.scale.setScalar(1);
    this.herd.instanceMatrix.needsUpdate = true;
  }
  private readonly viewRider = { x: 0, y: 0, z: 0, heading: 0, pitch: 0 };
  /** A rotating road tangent never inverts as the rider passes a landmark.
   * The horizontal chase radius stays fixed throughout reduced motion. */
  sightline(
    metres: number,
    camera: { x: number; y: number; z: number },
    ahead: { x: number; y: number; z: number },
    reduced: boolean,
  ) {
    let yaw = 0,
      distance = 5.36,
      rise = 0;
    if (!reduced) {
      for (const [centre, range, pan, zoom, lift] of VIEWS) {
        const t = (metres - centre) / range;
        if (Math.abs(t) > 1) continue;
        const blend = Math.cos((t * Math.PI) / 2) ** 2;
        yaw = (pan * blend * Math.PI) / 180;
        distance += zoom * blend;
        rise = lift * blend;
        break;
      }
    }
    const p = this.course.place(metres, 0, this.viewRider);
    const dx = -Math.sin(p.heading - yaw),
      dz = -Math.cos(p.heading - yaw);
    const grade = Math.tan(p.pitch) * Math.cos(yaw);
    camera.x = p.x - distance * dx;
    camera.z = p.z - distance * dz;
    camera.y = p.y + 1.94 + rise - distance * grade;
    ahead.x = p.x + 14 * dx;
    ahead.z = p.z + 14 * dz;
    ahead.y = p.y + 0.11 + 14 * grade;
  }
  update(metres: number, time: number) {
    this.verges.update(metres, time);
    this.approach.value = Math.min(1, Math.max(0, (metres - 14800) / 1050));
    this.athletes.visible = Math.abs(metres - 2840) < 220 || Math.abs(metres - 8760) < 190;
    this.herd.visible = Math.abs(metres - 5632) < 210;
    this.bike.visible = Math.abs(metres - 12820) < 230;
    if (this.athletes.visible) this.run(metres, time);
    if (this.herd.visible) this.graze(time);
    if (this.bike.visible) {
      this.motorcyclePosition = nearRider(12816 + time * 6.8, metres);
      this.anchor(this.bike, this.motorcyclePosition, -2.46, -0.026);
      this.bike.rotation.z = this.scratch.pitch;
    }
  }
  report() {
    return {
      ...this.verges.report(),
      runnerStride: this.athletes.visible ? this.stride : null,
      grazingHead: this.herd.visible ? this.head : null,
      motorbikePosition: this.bike.visible ? this.motorcyclePosition : null,
    };
  }
  dispose() {
    this.root.removeFromParent();
    this.verges.dispose();
    this.athletes.dispose();
    this.herd.dispose();
    this.shape.dispose();
    this.surface.dispose();
    this.bike.geometry.dispose();
    for (const mesh of this.signs) {
      mesh.geometry.dispose();
      mesh.material.map?.dispose();
      mesh.material.dispose();
    }
    this.flora.dispose();
    this.rim.dispose();
    this.murram.dispose();
    this.trees.dispose();
    this.valley.dispose();
    this.dirt.dispose();
  }
}
