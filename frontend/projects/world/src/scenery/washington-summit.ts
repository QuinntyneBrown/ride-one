import { roadView } from './road-view';
import {
  cogEngine,
  uphillCoach,
  wheelset,
  commonRaven,
  spout,
  blades,
  bunting,
  cowbell,
} from './mountwashington-landmarks';
import { positionWorld, sin, texture, vec2, vertexColor } from 'three/tsl';
import {
  type BufferGeometry,
  CanvasTexture,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import type { Course, CoursePlace } from './course';
const point = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
// Station, lateral aim 36 m up the road, lift above grade, extra eye height.
const stops = [
  [80, 1, 2.65, 0.14],
  [3620, 1, 1.62, 0.085],
  [6370, -32, 1.44, 0.19],
  [8490, -34, 2.23, 0.18],
  [10320, -5, 2.15, 0.08],
  [12310, 4, 2.51, 0.07],
] as const;
function cloud() {
  const c = document.createElement('canvas');
  c.width = 192;
  c.height = 96;
  const g = c.getContext('2d')!;
  for (let i = 0; i < 18; i++) {
    const x = 29 + (i % 7) * 20 + Math.sin(i * 3.7) * 7,
      y = 49 + Math.sin(i * 1.7) * 14,
      r = 19 + 8 * Math.cos(i * 0.9);
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, 'rgba(239,242,239,.34)');
    grad.addColorStop(1, 'rgba(228,234,233,0)');
    g.fillStyle = grad;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  return new CanvasTexture(c);
}
export class WashingtonSummit {
  readonly root = new Group();
  private readonly p = point();
  private readonly t = point();
  readonly lane = 1.52;
  private readonly train = new Group();
  private readonly alignment = new Group();
  private readonly cloudGroup = new Group();
  private readonly finish = new Group();
  private readonly spring = new Group();
  private readonly gust = new Group();
  private readonly updraught = new Group();
  private readonly paint = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
  private readonly kit = new Set<BufferGeometry>();
  private readonly bell = this.rigid(cowbell());
  private readonly wheels = this.rigid(wheelset());
  private readonly rearWheels = this.wheels.clone();
  private readonly pennants = this.rigid(bunting());
  private readonly water = this.rigid(spout());
  private readonly bird = this.rigid(commonRaven());
  private readonly propeller = this.rigid(blades());
  readonly materials = {
    AutoPavement: new MeshBasicNodeMaterial({ side: DoubleSide }),
    AutoForest: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.44 }),
    PresidentialRange: new MeshBasicMaterial({
      side: DoubleSide,
      alphaTest: 0.14,
    }),
    AutoSigns: new MeshBasicMaterial({ side: DoubleSide }),
    SummitWalls: new MeshBasicMaterial({ side: DoubleSide }),
    AlpineTalus: new MeshBasicNodeMaterial({ side: DoubleSide }),
  };
  private readonly quad = new PlaneGeometry(1, 1);
  private readonly haze = cloud();
  private readonly mist = new MeshBasicMaterial({
    map: this.haze,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    opacity: 0.59,
  });
  private readonly steam = new MeshBasicMaterial({
    map: this.haze,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    opacity: 0.88,
  });
  private readonly smoke = new MeshBasicMaterial({
    map: this.haze,
    color: 0x716f6a,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    opacity: 0.81,
  });
  private readonly puffs: Mesh[] = [];
  private readonly vapour: Mesh[] = [];
  private readonly shown = {
    pennantLift: null as number | null,
    dropHeight: null as number | null,
    ravenBank: null as number | null,
    tenderTurn: null as number | null,
    propellerTurn: null as number | null,
    trainTravel: null as number | null,
    cloudTravel: null as number | null,
    bellSwing: null as number | null,
  };
  static async load(course: Course) {
    const results = await Promise.allSettled(
      ['forest', 'range', 'signs', 'walls', 'talus'].map((n) =>
        new TextureLoader().loadAsync('courses/mountwashington-' + n + '.webp'),
      ),
    );
    const imgs = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : [])),
      fail = results.find((r) => r.status === 'rejected');
    if (fail) {
      for (const img of imgs) img.dispose();
      throw fail.reason;
    }
    return new WashingtonSummit(course, imgs);
  }
  private rigid(geometry: BufferGeometry) {
    this.kit.add(geometry);
    return new Mesh(geometry, this.paint);
  }

  private place(group: Group | Mesh, at: number, lane: number, up: number, yaw = 0) {
    const p = this.course.place(at, lane, this.p);
    group.position.set(p.x, p.y + up, p.z);
    group.rotation.y = p.heading + yaw;
    this.root.add(group);
  }
  private constructor(
    private readonly course: Course,
    private readonly images: Texture[],
  ) {
    const [forest, range, signs, walls, talus] = images as [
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
    this.materials.AutoForest.map = forest;
    this.materials.PresidentialRange.map = range;
    this.materials.AutoSigns.map = signs;
    this.materials.SummitWalls.map = walls;
    talus.wrapS = talus.wrapT = RepeatWrapping;
    talus.anisotropy = 4;
    // Two spatial scales soften the repeated scree on distant slopes.
    const uv = vec2(positionWorld.x, positionWorld.z);
    this.materials.AlpineTalus.colorNode = texture(talus, uv.mul(0.094))
      .rgb.mul(0.52)
      .add(texture(talus, uv.mul(0.022)).rgb.mul(0.33))
      .mul(vertexColor().rgb);
    this.materials.AutoPavement.colorNode = vertexColor().rgb.mul(
      sin(positionWorld.x.mul(61).add(positionWorld.z.mul(87)))
        .mul(0.038)
        .add(0.97),
    );
    this.place(this.pennants, 96, 5.8, 1.85);
    this.place(this.spring, 3636, 6.85, 0, 0.91);
    this.spring.add(this.water);
    this.place(this.updraught, 6376, -8.4, 3.88);
    this.updraught.add(this.bird);

    // Match the 8504 m tangent and running surface of the baked trestle.
    this.place(this.alignment, 8504, -19, 1.97);
    this.alignment.rotation.set(Math.atan(0.17), this.alignment.rotation.y, 0, 'YXZ');
    this.alignment.add(this.train);
    this.wheels.position.set(0, 0.46, 4.24);
    this.rearWheels.position.set(0, 0.46, 5.82);
    this.train.add(
      this.rigid(cogEngine()),
      this.rigid(uphillCoach()),
      this.wheels,
      this.rearWheels,
    );
    for (let i = 0; i < 12; i++) {
      const puff = new Mesh(this.quad, i % 2 ? this.steam : this.smoke);
      puff.rotation.y = 0.87;
      this.train.add(puff);
      this.puffs.push(puff);
    }

    this.place(this.gust, 10336, 6.7, 5.65, 0.17);
    this.gust.add(this.propeller);
    this.propeller.position.z = 0.67;
    this.place(this.cloudGroup, 10364, 0, 1.03);
    for (let i = 0; i < 7; i++) {
      const m = new Mesh(this.quad, this.mist);
      m.scale.set(74 + i * 3, 9 + i * 0.68, 1);
      m.position.z = -7 * i;
      m.position.y = 4.46 + i * 0.93;
      m.rotation.y = -0.16;
      this.cloudGroup.add(m);
      this.vapour.push(m);
    }
    this.place(this.finish, 12324, 4.83, 1.8);
    this.finish.add(this.bell);
  }

  update(metres: number, time: number) {
    const s = this.shown;
    this.pennants.visible = metres < 280;
    this.pennants.rotation.z = 0.28 + 0.36 * Math.sin(time * 3.81);
    s.pennantLift = this.pennants.visible ? this.pennants.rotation.z : null;
    this.spring.visible = Math.abs(metres - 3636) < 260;
    this.water.position.y = 1.61 - 0.62 * ((time * 1.88) % 1) ** 2;
    s.dropHeight = this.spring.visible ? this.water.position.y : null;
    this.updraught.visible = Math.abs(metres - 6380) < 280;
    const phase = 0.39 * time + 0.94;
    this.bird.position.set(
      3.4 * Math.cos(phase),
      1.14 * Math.sin(phase * 1.48),
      -4.5 * Math.sin(phase),
    );
    this.bird.rotation.set(
      0.04 * Math.cos(phase),
      phase,
      0.54 + 0.23 * Math.sin(time * 0.61),
      'YXZ',
    );
    s.ravenBank = this.updraught.visible ? this.bird.rotation.z : null;

    this.alignment.visible = Math.abs(metres - 8504) < 360;
    this.train.position.z = 22 * Math.sin(time * 0.097);
    this.wheels.rotation.x = this.rearWheels.rotation.x = this.train.position.z / 0.46;
    s.trainTravel = this.alignment.visible ? this.train.position.z : null;
    s.tenderTurn = this.alignment.visible ? this.wheels.rotation.x : null;
    if (this.alignment.visible) {
      for (let i = 0; i < this.puffs.length; i++) {
        const puff = this.puffs[i]!;
        const white = i % 2;
        const f = (time * (white ? 0.77 : 0.35) + i / 12) % 1;
        const spread = white ? 1.76 : 4.95;
        puff.position.set(
          -f * spread * 0.57,
          (white ? 3.57 : 4.6) + spread * f,
          (white ? -0.6 : -2.87) + spread * 1.31 * f,
        );
        const size = (white ? 0.85 : 1.39) + spread * f;
        puff.scale.set(1.22 * size, size, 1);
      }
    }

    this.gust.visible = Math.abs(metres - 10340) < 290;
    this.propeller.rotation.z = time * 4.88;
    s.propellerTurn = this.gust.visible ? this.propeller.rotation.z : null;
    this.cloudGroup.visible = Math.abs(metres - 10364) < 430;
    if (this.cloudGroup.visible) {
      for (let i = 0; i < this.vapour.length; i++)
        this.vapour[i]!.position.x = 17 * Math.sin(time * 0.129 + i * 1.55) - 5;
    }
    s.cloudTravel = this.cloudGroup.visible ? this.vapour[0]!.position.x : null;
    this.finish.visible = Math.abs(metres - 12324) < 280;
    this.bell.rotation.z = 0.55 * Math.sin(time * 6.1);
    s.bellSwing = this.finish.visible ? this.bell.rotation.z : null;
  }

  frameView(metres: number, camera: Vector3, ahead: CoursePlace, reducedMotion: boolean) {
    const p = this.course.place(metres, this.lane, this.p);
    const grade = Math.tan(p.pitch),
      x = Math.sin(p.heading),
      z = Math.cos(p.heading);
    camera.set(p.x + 5.42 * x, p.y + 1.91 - 5.42 * grade, p.z + 5.42 * z);
    ahead.x = p.x - 14 * x;
    ahead.z = p.z - 14 * z;
    ahead.y = p.y + 14 * grade + 1.45;
    if (reducedMotion) return;
    // Advance the aim along the bend. A fixed target crosses behind the eye.
    for (const [at, lane, rise, lift] of stops) {
      const gap = Math.abs(at - metres);
      if (gap >= 124) continue;
      const t = Math.min(1, (124 - gap) / 109);
      const q = this.course.place(metres + 36, lane, this.t);
      const distance = 5.04 + 0.44 * rise + lift;
      roadView(
        camera,
        ahead,
        p,
        q.x,
        q.z,
        t * t * (3 - 2 * t),
        lift - distance * grade,
        rise + 14 * grade,
        distance,
      );
      break;
    }
  }

  report() {
    return this.shown;
  }

  dispose() {
    this.root.clear();
    for (const item of this.kit) item.dispose();
    this.kit.clear();
    for (const item of [
      this.quad,
      this.haze,
      this.mist,
      this.steam,
      this.smoke,
      this.paint,
      ...Object.values(this.materials),
      ...this.images,
    ])
      item.dispose();
  }
}
