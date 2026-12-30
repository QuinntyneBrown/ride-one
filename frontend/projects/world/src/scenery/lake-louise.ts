import { LouiseLandmarks } from './louise-landmarks';
import { roadView } from './road-view';
import {
  cameraPosition,
  mix,
  normalWorld,
  positionWorld,
  texture,
  uniform,
  vec2,
  vec3,
  vertexColor,
} from 'three/tsl';
import {
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  MeshLambertMaterial,
  MirroredRepeatWrapping,
  Object3D,
  PlaneGeometry,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import { CourseCyclistKit, type RiderModel } from '../course-cyclist';
import type { Course, CoursePlace } from './course';
import type { RiderBody } from '../rider-body';

const place = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
// Centre, lead distance, target lane, rise at 14 m and eye lift.
const stops = [
  [80, 59, 32, 4.47, 0.43],
  [1220, 20, -23, -1.061, 3.824],
  [2680, 37, -16, 2.463, 2.557],
  [4140, 24, -6.64, 0.437, 2.939],
  [5860, 24, -25, 0.248, 2.972],
  [7520, 48, -3, 2.317, 0.78],
] as const;

export class LakeLouise {
  readonly root = new Group();
  private readonly ice = new MeshBasicMaterial({
    side: DoubleSide,
    alphaTest: 0.45,
    fog: false,
    color: 0xe8eef0,
  });
  private readonly trees = new MeshBasicMaterial({
    side: DoubleSide,
    alphaTest: 0.44,
    color: 0xc5d1bd,
  });
  private readonly lodge = new MeshBasicMaterial({ side: DoubleSide });
  private readonly rock = new MeshBasicNodeMaterial({ side: DoubleSide, fog: false });
  private readonly gravel = new MeshBasicNodeMaterial({ side: DoubleSide });
  private readonly water = new MeshBasicNodeMaterial({ side: DoubleSide });
  readonly materials = {
    VictoriaGlacier: this.ice,
    FairviewRock: this.rock,
    ChateauWalls: this.lodge,
    LouiseSpruce: this.trees,
    LouiseGravel: this.gravel,
    Sea: this.water,
  };
  private readonly clock = uniform(0);
  private readonly landmarks: LouiseLandmarks;
  private readonly hikers = new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.46 });
  private readonly plain = new MeshLambertMaterial({ vertexColors: true });
  private readonly kit: CourseCyclistKit;
  private readonly bike: RiderModel;
  private readonly walkers: InstancedMesh<PlaneGeometry, MeshBasicMaterial>[] = [];
  private readonly sample = place();
  private readonly origin = place();
  private readonly pose = new Object3D();
  private readonly drawn = {
    hikerStride: null as number | null,
    valleyCyclist: null as number | null,
  };

  static async load(course: Course, body: RiderBody) {
    const loader = new TextureLoader();
    const results = await Promise.allSettled(
      [
        'lakelouise-glacier',
        'dolomites-conifers',
        'lakelouise-hikers',
        'goldengate-lawn',
        'lakelouise-lodge',
        'lakelouise-rock',
      ].map((n) => loader.loadAsync('courses/' + n + '.webp')),
    );
    const images: Texture[] = [];
    for (const r of results) if (r.status === 'fulfilled') images.push(r.value);
    const failure = results.find((r) => r.status === 'rejected');
    if (failure) {
      for (const image of images) image.dispose();
      throw failure.reason;
    }
    return new LakeLouise(course, body, images);
  }
  private constructor(
    private readonly course: Course,
    body: RiderBody,
    private readonly images: Texture[],
  ) {
    let low = Infinity;
    for (let i = 1; i < course.file.points.length; i += 3)
      low = Math.min(low, course.file.points[i]!);
    this.landmarks = new LouiseLandmarks(course, low - 1.15);
    this.root.add(this.landmarks.root);
    const [ice, pines, visitors, grain, lodge, stone] = images as [
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
    ];
    for (const image of images) image.colorSpace = SRGBColorSpace;
    ice.flipY = pines.flipY = lodge.flipY = false;
    this.lodge.map = lodge;
    stone.wrapS = stone.wrapT = MirroredRepeatWrapping;
    // Project the granite onto steep faces and flatter shelves separately,
    // so the seams stay sharp even at the foot of a snow chute.
    const faces = mix(
      texture(stone, positionWorld.xy.mul(0.0047)).rgb,
      texture(stone, positionWorld.zy.mul(0.0047)).rgb,
      normalWorld.x.abs().smoothstep(0.366, 0.811),
    );
    const cliffs = mix(
      faces,
      texture(stone, positionWorld.xz.mul(0.0047)).rgb,
      normalWorld.y.abs().smoothstep(0.62, 0.873),
    );
    const side = normalWorld.dot(vec3(0.35, 0.85, 0.17)).abs();
    this.rock.colorNode = vertexColor()
      .rgb.mul(cliffs.mul(1.836).add(0.326))
      .mul(side.mul(0.73).add(0.552));
    this.ice.map = ice;
    this.trees.map = pines;
    this.hikers.map = visitors;
    grain.wrapS = grain.wrapT = MirroredRepeatWrapping;
    const grit = texture(grain, positionWorld.xz.mul(3.5)).r;
    this.gravel.colorNode = vertexColor().rgb.mul(grit.mul(0.6).add(0.72));
    const view = positionWorld.sub(cameraPosition).normalize();
    const ripple = positionWorld.z
      .mul(1.9)
      .add(positionWorld.x.mul(0.47))
      .add(this.clock.mul(0.72))
      .sin();
    // The circular skyline has its centre beside the lake (Blender Y is -Z).
    // Intersect the horizontal ray with it before reflecting the rise.
    const delta = vec2(2450, -523).sub(cameraPosition.xz);
    const forward = view.xz.normalize();
    const along = delta.dot(forward);
    const span = along.add(
      along
        .mul(along)
        .sub(delta.dot(delta))
        .add(8800 * 8800)
        .sqrt(),
    );
    const bearing = forward.mul(span).sub(delta).y.div(8800).clamp(-1, 1).asin();
    const altitude = view.y
      .negate()
      .mul(span)
      .add(low - 1.15 + 32)
      .sub(cameraPosition.y)
      .div(3140);
    const glint = texture(
      ice,
      vec2(
        bearing.add(0.994).div(1.569).abs().add(ripple.mul(0.0017)),
        altitude.oneMinus().add(ripple.mul(0.008)),
      ).clamp(0, 1),
    );
    this.water.colorNode = mix(
      vertexColor().rgb,
      glint.rgb,
      glint.a.mul(0.316).mul(altitude.smoothstep(0.82, 1).oneMinus()),
    ).mul(ripple.mul(0.026).add(1));
    for (let i = 0; i < 8; i++) {
      const g = new PlaneGeometry(1, 1);
      g.translate(0, 0.5, 0);
      const uv = g.getAttribute('uv');
      for (let j = 0; j < uv.count; j++)
        uv.setXY(j, ((i % 4) + uv.getX(j)) / 4, (Math.floor(i / 4) + uv.getY(j)) / 2);
      const batch = new InstancedMesh(g, this.hikers, 4);
      batch.frustumCulled = false;
      this.walkers.push(batch);
      this.root.add(batch);
    }
    this.kit = new CourseCyclistKit(this.plain, body, false, true);
    this.bike = this.kit.make(new Color(0x799b9c), 37, false, 0.47);
    this.root.add(this.bike.group);
  }
  update(metres: number, time: number) {
    this.clock.value = time;
    this.landmarks.update(metres, time);
    this.drawn.hikerStride = null;
    for (let v = 0; v < 8; v++) {
      const batch = this.walkers[v]!;
      const speed = v % 2 === 0 ? 1.2 : -1.1;
      const offset = v * 18.8 + speed * time;
      const first = Math.floor((metres - 18 - offset) / 150);
      let count = 0;
      for (let i = first; i < first + 3; i++) {
        const d = i * 150 + offset;
        if (
          (d > 3300 && d < 5270) ||
          d > 6460 ||
          d < Math.max(0, metres - 1.873) ||
          d > Math.min(this.course.file.lengthMetres, metres + 171)
        )
          continue;
        const p = this.course.place(d, v % 3 === 0 ? 2.675 : -2.695, this.sample);
        const stride = Math.sin(time * 4.2 + i + v);
        this.pose.position.set(p.x, p.y + 0.026 * (1 + stride), p.z);
        this.pose.rotation.set(0, p.heading + 0.28 * Math.sin(i + v), stride * 0.02, 'YXZ');
        this.pose.scale.set(1.57, 1.69, 1);
        this.pose.updateMatrix();
        batch.setMatrixAt(count++, this.pose.matrix);
        if (this.drawn.hikerStride === null) this.drawn.hikerStride = this.pose.rotation.z;
      }
      batch.count = count;
      batch.instanceMatrix.needsUpdate = true;
    }
    const gap = 104;
    const station = Math.ceil((metres - 12 - time * 5.1) / gap) * gap + time * 5.1;
    this.bike.group.visible = station >= 0 && station < this.course.file.lengthMetres;
    this.drawn.valleyCyclist = null;
    if (this.bike.group.visible) {
      const p = this.course.place(station, 1.05, this.sample);
      this.bike.group.position.set(p.x, p.y, p.z);
      this.bike.group.rotation.set(p.pitch, p.heading, 0, 'YXZ');
      this.bike.pose(time * 6.5);
      this.drawn.valleyCyclist = station;
    }
  }
  frameView(metres: number, camera: Vector3, ahead: CoursePlace, reducedMotion: boolean) {
    const p = this.course.place(metres, 0, this.origin);
    const grade = Math.tan(p.pitch),
      x = Math.sin(p.heading),
      z = Math.cos(p.heading);
    camera.set(p.x + 6.24 * x, p.y + 1.78 - 6.24 * grade, p.z + 6.24 * z);
    ahead.x = p.x - 14 * x;
    ahead.z = p.z - 14 * z;
    ahead.y = p.y + 14 * grade + 1.021;
    if (reducedMotion) return;
    // Advance the aim along the bend. A fixed target crosses behind the eye.
    for (const [at, lookAhead, lane, rise, lift] of stops) {
      const gap = Math.abs(at - metres);
      if (gap >= 124) continue;
      const t = Math.min(1, (124 - gap) / 109);
      const q = this.course.place(metres + lookAhead, lane, this.sample);
      const distance = 5.36 + 0.67 * Math.max(0, rise) + 1.18 * lift;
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
    return Object.assign(this.drawn, this.landmarks.drawn);
  }
  dispose() {
    this.root.clear();
    this.landmarks.dispose();
    for (const mesh of this.walkers) {
      mesh.geometry.dispose();
      mesh.dispose();
    }
    for (const item of this.bike.owned) item.dispose();
    this.kit.dispose();
    for (const item of [...this.images, ...Object.values(this.materials), this.hikers, this.plain])
      item.dispose();
  }
}
