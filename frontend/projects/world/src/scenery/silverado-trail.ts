import { roadView } from './road-view';
import { balloon, redTail, roadster, windWheel, wineryBell } from './napa-landmarks';
import {
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MirroredRepeatWrapping,
  Color,
  MeshLambertMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import type { Course, CoursePlace } from './course';
import { CourseCyclistKit, type RiderModel } from '../course-cyclist';
import type { RiderBody } from '../rider-body';

const point = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
// Aim at the moving road tangent, so the camera keeps looking forward as it
// passes a driveway. Each row sets station, lateral aim at 42 m, rise and lift.
const stops = [
  [80, -5.2, 1.62, 0.41],
  [1460, -10, 2.39, 0.77],
  [3120, 29, 2.24, 0.81],
  [4630, -15.8, 2.36, 0.57],
  [6180, 15, 2.64, 0.86],
  [7840, 25, 2.74, 0.83],
] as const;

export class SilveradoTrail {
  readonly root = new Group();
  readonly materials = {
    SilveradoTarmac: new MeshBasicMaterial({ side: DoubleSide, vertexColors: true }),
    TrellisedVines: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.38 }),
    ValleyOaks: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.43 }),
    NapaFlowers: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.29 }),
    WineryStone: new MeshBasicMaterial({ side: DoubleSide }),
    NapaRange: new MeshBasicMaterial({ side: DoubleSide, vertexColors: true }),
    WinerySigns: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.42 }),
  };
  private readonly p = point();
  private readonly t = point();

  readonly lane = 4.46;
  private readonly paint = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
  private readonly car = new Mesh(roadster(), this.paint);
  private readonly pump = new Group();
  private readonly wheel = new Mesh(windWheel(), this.paint);
  private readonly bell = new Mesh(wineryBell(), this.paint);
  private readonly thermal = new Group();
  private readonly hawk = new Mesh(redTail(), this.paint);
  private readonly field = new Group();
  private readonly fieldHeight: number;
  private readonly basket = new Mesh(balloon(), this.paint);
  private readonly flowers = new Group();
  private readonly kit: CourseCyclistKit;
  private readonly cyclist: RiderModel;
  private readonly plain = new MeshLambertMaterial({ vertexColors: true });
  private readonly blade = new PlaneGeometry(2.85, 0.82);
  private readonly foliage = new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.43 });
  private readonly shown = {
    carTravel: null as number | null,
    flowerSway: null as number | null,
    cyclistPedal: null as number | null,
    hawkBank: null as number | null,
    sailAngle: null as number | null,
    basketHeight: null as number | null,
    bellSwing: null as number | null,
  };
  static async load(course: Course, body: RiderBody) {
    const res = await Promise.allSettled(
      ['tarmac', 'vines', 'oaks', 'flowers', 'stone', 'signs', 'range'].map((n) =>
        new TextureLoader().loadAsync('courses/napa-' + n + '.webp'),
      ),
    );
    const imgs = res.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : [])),
      fail = res.find((r) => r.status === 'rejected');
    if (fail) {
      for (const img of imgs) img.dispose();
      throw fail.reason;
    }
    return new SilveradoTrail(course, imgs, body);
  }

  private constructor(
    private readonly course: Course,
    private readonly images: Texture[],
    body: RiderBody,
  ) {
    for (const img of images) {
      img.colorSpace = SRGBColorSpace;
      img.flipY = false;
    }
    const [road, vines, oaks, flowers, stone, signs, range] = images;
    road!.wrapS = road!.wrapT = MirroredRepeatWrapping;
    range!.wrapS = MirroredRepeatWrapping;
    this.materials.SilveradoTarmac.map = road!;
    this.materials.TrellisedVines.map = vines!;
    this.materials.ValleyOaks.map = oaks!;
    this.materials.NapaFlowers.map = flowers!;
    this.materials.NapaFlowers.color.setRGB(1.48, 1.19, 0.42);
    this.materials.NapaRange.map = range!;
    this.materials.WineryStone.map = stone!;
    this.materials.WinerySigns.map = signs!;
    this.kit = new CourseCyclistKit(this.plain, body, false, true);
    this.cyclist = this.kit.make(new Color(0x327683), 37, false, 0.65);

    this.foliage.map = flowers!;
    this.foliage.color.copy(this.materials.NapaFlowers.color);
    const uv = this.blade.attributes['uv']!;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i), 1 - uv.getY(i));
    }

    this.seat(this.flowers, 1475, -8.1, -0.19);
    for (let i = 0; i < 4; i++) {
      const flower = new Mesh(this.blade, this.foliage);
      flower.position.set(0, 0.4, -i * 1.32);
      flower.rotation.y = 1.1 + 0.33 * i;
      this.flowers.add(flower);
    }
    this.seat(this.thermal, 1472, -2.2, 7.7);
    this.thermal.add(this.hawk);
    this.hawk.scale.setScalar(1.19);
    this.seat(this.pump, 4664, -21.2, 9.7);
    this.pump.rotation.y += 0.31;
    this.wheel.position.z = 0.84;
    this.pump.add(this.wheel);
    this.wheel.scale.set(1.22, 1.22, 1);
    this.seat(this.field, 6310, 53, 0);
    this.fieldHeight = this.field.position.y;
    this.field.add(this.basket);
    const far = this.basket.clone();
    far.position.set(105, 32, -119);
    far.rotation.y = 1.1;
    this.field.add(far);
    far.scale.setScalar(0.72);
    this.seat(this.bell, 7872, 16, 11.7);
    this.bell.rotation.order = 'YXZ';
    this.bell.rotation.y -= 0.41;
    const parked = this.car.clone();
    this.seat(parked, 3166, 12.75, 0.105);
    parked.rotation.y += 0.97;
    this.root.add(this.car, this.cyclist.group);
  }

  private seat(item: Group | Mesh, d: number, lane: number, height: number) {
    const p = this.course.place(d, lane, this.p);
    item.position.set(p.x, p.y + height, p.z);
    item.rotation.y = p.heading;
    this.root.add(item);
  }

  update(metres: number, time: number, reducedMotion: boolean) {
    // Let traffic come into view at a distance, pace the rider briefly and
    // draw away. The extra lead grows toward a limit so neither rolls
    // backwards when the player coasts to a stop.
    const where = metres < 7000 ? 6180 : 7840;
    const gap = metres - where;
    this.car.visible = Math.abs(gap) < 440;
    this.shown.carTravel = null;
    if (this.car.visible) {
      const d = reducedMotion
        ? where + 19
        : metres + 3 + Math.hypot(15, gap * 0.83) + 8 * Math.atan(time / 650);
      const p = this.course.pavedPlace(d, 1.74, this.p);
      this.car.position.set(p.x, p.y + 0.004, p.z);
      this.car.rotation.set(p.pitch, p.heading, 0, 'YXZ');
      this.shown.carTravel = d;
    }
    const rider = this.cyclist.group;
    const centre = metres < 3000 ? 80 : where;
    const from = metres - centre;
    rider.visible = Math.abs(from) < 355;
    this.shown.cyclistPedal = null;
    if (rider.visible) {
      const d = reducedMotion
        ? centre + 12
        : metres + Math.hypot(12.2, from * 0.74) + 3 * Math.atan(time / 530);
      // Leave room to pass the stationary rider when motion is reduced.
      const p = this.course.pavedPlace(d, reducedMotion ? 5.27 : 4.39, this.p);
      rider.position.set(p.x, p.y + 0.005, p.z);
      rider.rotation.set(p.pitch, p.heading, 0, 'YXZ');
      const angle = time * 8.1;
      this.cyclist.pose(angle, 0.06);
      this.shown.cyclistPedal = angle;
    }

    this.flowers.visible = this.thermal.visible = Math.abs(metres - 1480) < 235;
    const turn = time * 0.57;
    this.hawk.position.set(
      3.8 * Math.cos(turn),
      0.82 * Math.sin(0.47 * turn),
      -3.8 * Math.sin(turn),
    );
    this.hawk.rotation.set(
      0.025 * Math.cos(turn),
      turn,
      0.35 + 0.28 * Math.sin(0.73 * turn),
      'YXZ',
    );
    this.flowers.rotation.z = 0.088 * Math.sin(time * 1.77);
    this.shown.hawkBank = this.thermal.visible ? this.hawk.rotation.z : null;
    this.shown.flowerSway = this.flowers.visible ? this.flowers.rotation.z : null;

    this.pump.visible = Math.abs(metres - 4664) < 380;
    this.wheel.rotation.z = time * 1.18;
    this.shown.sailAngle = this.pump.visible ? this.wheel.rotation.z : null;

    this.field.visible = Math.abs(metres - 6310) < 800;
    this.field.position.y = this.fieldHeight + 1.7 * Math.sin(time * 0.024);
    this.basket.position.set(
      19 * Math.sin(time * 0.041),
      14.5 + 4.6 * Math.sin(time * 0.075),
      -6.2 * Math.cos(time * 0.042),
    );
    this.basket.rotation.z = 0.024 * Math.sin(0.36 * time);
    this.shown.basketHeight = this.field.visible
      ? this.basket.position.y + this.field.position.y
      : null;

    this.bell.visible = Math.abs(metres - 7872) < 350;
    this.bell.rotation.z = 0.295 * Math.sin(time * 3.15);
    this.shown.bellSwing = this.bell.visible ? this.bell.rotation.z : null;
  }

  sightline(metres: number, camera: Vector3, ahead: CoursePlace) {
    for (const [at, lane, rise, lift] of stops) {
      const gap = Math.abs(metres - at);
      if (gap >= 110) continue;
      const t = Math.min(1, (110 - gap) / 94);
      const p = this.course.place(metres, this.lane, this.p);
      const q = this.course.place(metres + 42, lane, this.t);
      const grade = Math.tan(p.pitch);
      roadView(
        camera,
        ahead,
        p,
        q.x,
        q.z,
        t * t * (3 - 2 * t),
        lift - 5 * grade,
        rise + 14 * grade,
        5.2 + lift + 0.52 * rise,
      );
      break;
    }
  }
  report() {
    return this.shown;
  }
  dispose() {
    this.root.clear();
    this.flowers.clear();
    for (const item of this.cyclist.owned) item.dispose();
    this.kit.dispose();
    this.plain.dispose();
    for (const model of [this.basket, this.wheel, this.hawk, this.bell, this.car])
      model.geometry.dispose();
    this.paint.dispose();
    for (const item of [this.blade, this.foliage, ...this.images, ...Object.values(this.materials)])
      item.dispose();
  }
}
