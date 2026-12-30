import { squarePlayers } from './jemaa-square-players';
import { whiteStork } from './jemaa-square-stork';
import { buildCart, cartSpeed, hitchCart } from './jemaa-square-cart';
import { medinaLamps } from './jemaa-square-lamps';
import { roadView } from './road-view';
import { positionWorld, vertexColor } from 'three/tsl';
import {
  CanvasTexture,
  DoubleSide,
  Group,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  MeshLambertMaterial,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import type { Course, CoursePlace } from './course';
import { medinaCounter } from './jemaa-square-stalls';
import { medinaScooter } from './medina-scooter';

const place = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
// Station, turn to the left, camera lift, pitch at 14 m and follow distance.
const views = [
  [80, 14, 0.38, 2.15, 7.0],
  [2160, 36, 0.18, 1.25, 5.22],
  [4320, -2.45, 0.126, 1.44, 6.16],
  [6680, -3, 0.053, 1.48, 5.98],
  [9240, 46, 0.232, 1.02, 5.29],
  [12240, 2, 0.07, 3.094, 7.05],
] as const;
function risingSmoke() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const b = canvas.getContext('2d')!;
  for (let n = 0; n < 18; n++) {
    const x = 65 + 18 * Math.sin(n * 1.48),
      y = 108 - n * 4.7,
      r = 13 + n * 0.86;
    const g = b.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(221,205,187,.32)');
    g.addColorStop(1, 'rgba(222,204,185,0)');
    b.fillStyle = g;
    b.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  return new CanvasTexture(canvas);
}
export class JemaaSquare {
  readonly root = new Group();
  private readonly sellers = new MeshBasicMaterial({ side: DoubleSide });
  private readonly buildings = new MeshBasicMaterial({ side: DoubleSide });
  private readonly lanterns = new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.42 });
  private readonly people = new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.42 });
  private readonly paving = new MeshBasicNodeMaterial({ side: DoubleSide });
  private readonly plaza = new MeshBasicNodeMaterial({ side: DoubleSide });
  private readonly bulbs = new MeshBasicMaterial({
    side: DoubleSide,
    toneMapped: false,
    vertexColors: true,
    fog: false,
  });
  readonly materials = {
    MedinaBulbs: this.bulbs,
    SoukGoods: this.sellers,
    MedinaFacades: this.buildings,
    SoukLanterns: this.lanterns,
    SquareFamilies: this.people,
    MedinaPaving: this.paving,
    JemaaSquare: this.plaza,
  };
  private readonly vapour = risingSmoke();
  private readonly smokeInk = new SpriteMaterial({
    map: this.vapour,
    transparent: true,
    opacity: 0.61,
    depthWrite: false,
  });
  private readonly plumes = Array.from({ length: 24 }, () => new Sprite(this.smokeInk));
  private readonly vehiclePaint = new MeshLambertMaterial({ vertexColors: true });
  private readonly tea = medinaCounter(this.vehiclePaint, true);
  private readonly grill = medinaCounter(this.vehiclePaint, false);
  private readonly scooter = medinaScooter(this.vehiclePaint);
  private readonly scooters = [this.scooter, this.scooter.clone(), this.scooter.clone()];
  private readonly parts = buildCart();
  private readonly cart = hitchCart(this.parts, this.vehiclePaint);
  private readonly procession = [this.cart, hitchCart(this.parts, this.vehiclePaint)];
  private readonly lamps = medinaLamps(this.bulbs);
  private readonly players = squarePlayers(this.vehiclePaint);
  private readonly stork = whiteStork(this.vehiclePaint);
  private readonly p = place();
  private readonly origin = place();
  private readonly drawn = {
    teaLift: null as number | null,
    fanSweep: null as number | null,
    smokeHeight: null as number | null,
    donkeyStride: null as number | null,
    cartWheel: null as number | null,
    lampSwing: null as number | null,
    scooterStation: null as number | null,
    drumBeat: null as number | null,
    storkWing: null as number | null,
    musicianTilt: null as number | null,
  };
  static async load(course: Course) {
    const loader = new TextureLoader();
    const results = await Promise.allSettled(
      ['stalls', 'medina', 'performers'].map((n) =>
        loader.loadAsync('courses/marrakech-' + n + '.webp'),
      ),
    );
    const images: Texture[] = [];
    for (const r of results) if (r.status === 'fulfilled') images.push(r.value);
    const error = results.find((r) => r.status === 'rejected');
    if (error) {
      for (const i of images) i.dispose();
      throw error.reason;
    }
    return new JemaaSquare(course, images);
  }
  private constructor(
    private readonly course: Course,
    private readonly images: Texture[],
  ) {
    for (const image of images) {
      image.colorSpace = SRGBColorSpace;
      image.flipY = false;
    }
    const [goods, medina, artists] = images as [Texture, Texture, Texture];
    this.sellers.map = goods;
    this.buildings.map = this.lanterns.map = medina;
    this.people.map = artists;
    const grain = positionWorld.z
      .mul(46.17)
      .add(positionWorld.x.mul(33.1))
      .sin()
      .mul(3826.7)
      .fract();
    // Stagger the stone joints and vary the sandstone tint by block.
    const row = positionWorld.z.mul(3.36);
    const block = positionWorld.x.mul(1.86).add(row.floor().mul(0.5));
    const tint = block.floor().mul(16.49).add(row.floor().mul(35.22)).sin().mul(918.2).fract();
    const joint = block.fract().smoothstep(0.004, 0.032).mul(row.fract().smoothstep(0.003, 0.051));
    // Filtered light between the reed slats fades at each end of the covered lane.
    // This course advances east, so X remains monotone through the bends.
    const start = course.place(5540, 0, this.p).x;
    const end = course.place(7940, 0, this.p).x;
    const lane = positionWorld.x;
    const roof = lane.smoothstep(start, start + 4).sub(lane.smoothstep(end - 4, end));
    const gap = lane.add(positionWorld.z.mul(0.081)).fract().sub(0.47).abs();
    const reed = gap.smoothstep(0.164, 0.237).mul(0.31).add(0.782);
    this.paving.colorNode = vertexColor().rgb.mul(
      joint
        .mul(0.205)
        .add(tint.mul(0.14))
        .add(grain.mul(0.067))
        .add(0.4)
        .mul(roof.mul(reed.sub(1)).add(1)),
    );
    this.plaza.colorNode = vertexColor().rgb.mul(
      joint.mul(0.19).add(tint.mul(0.11)).add(grain.mul(0.051)).add(0.42),
    );
    for (const [stall, station, lane, turn] of [
      [this.tea, 86.25, 5.86, -0.88],
      [this.grill, 2160.8, -5.27, 0.79],
    ] as const) {
      const p = course.place(station, lane, this.p);
      stall.root.position.set(p.x, p.y - 0.155, p.z);
      stall.root.rotation.y = p.heading + turn;
      this.root.add(stall.root);
    }
    const hook = course.place(6682.33, 3.393, this.p);
    this.lamps.position.set(hook.x, hook.y + 4.132, hook.z);
    this.lamps.rotation.y = hook.heading - 0.29;
    for (const rig of this.procession) this.root.add(rig.root);
    const carpet = course.place(9240.47, -6.22, this.p);
    this.players.root.position.set(carpet.x, carpet.y - 0.084, carpet.z);
    this.players.root.rotation.y = carpet.heading + 0.729;
    const nest = course.place(12248.6, -7.3, this.p);
    this.stork.root.position.set(nest.x, nest.y + 6.528, nest.z);
    this.stork.root.rotation.y = nest.heading + 0.911;
    this.root.add(...this.plumes, ...this.scooters, this.lamps, this.players.root, this.stork.root);
  }
  update(metres: number, time: number) {
    this.tea.root.visible = Math.abs(metres - 86.25) < 175;
    this.grill.root.visible = Math.abs(metres - 2160.8) < 175;
    this.tea.hand.rotation.x = -0.16 + 0.55 * Math.sin(time * 1.85);
    this.grill.hand.rotation.x = -0.18 + 0.29 * Math.sin(time * 7.8);
    this.drawn.teaLift = this.tea.root.visible ? this.tea.hand.rotation.x : null;
    this.drawn.fanSweep = this.grill.root.visible ? this.grill.hand.rotation.x : null;
    this.drawn.smokeHeight = null;
    const row = Math.floor(metres / 24);
    for (let n = 0; n < this.plumes.length; n++) {
      const sprite = this.plumes[n]!;
      const index = row - 2 + Math.floor(n / 2);
      const near = n % 2 === 0;
      const d = index === 90 ? 2160 : index * 24 + 3;
      sprite.visible = (d >= 0 && d < 2690) || (d >= 9080 && d < 10030);
      if (!sprite.visible) continue;
      const phase = (time * 0.15 + index * 0.365 + (near ? 0 : 0.38) + 1) % 1;
      const lane = near ? (index === 90 ? -5.27 - phase * 1.93 : -9.2) : 11.7;
      const p = this.course.place(d, lane, this.p);
      // Seed by stall rather than sprite index to keep every plume continuous.
      sprite.position.set(
        p.x,
        p.y + 0.94 + phase * 4.05,
        p.z + 0.64 * phase + 0.36 * Math.sin(phase * 4 + index),
      );
      const scale = Math.sin(Math.PI * phase);
      sprite.scale.set(3.15 * scale, 4.9 * scale, 1);
      if (this.drawn.smokeHeight === null && d >= metres)
        this.drawn.smokeHeight = sprite.position.y;
    }
    this.lamps.visible = Math.abs(metres - 6682.33) < 132;
    this.lamps.rotation.z = 0.146 * Math.sin(2.03 * time);
    this.drawn.lampSwing = this.lamps.visible ? this.lamps.rotation.z : null;
    // Recycle a vehicle only after it passes behind the chase camera.
    // The next one is already on its way. Travel and pose share one clock.
    this.drawn.scooterStation = null;
    const offset = 6778 - time * 3.17;
    const first = Math.ceil((metres - 13 - offset) / 88) * 88 + offset;
    for (let i = 0; i < this.scooters.length; i++) {
      const bike = this.scooters[i]!;
      const station = first + i * 88;
      bike.visible = station > 5250 && station < 8210;
      if (!bike.visible) continue;
      const p = this.course.place(station, -2.79, this.p);
      bike.position.set(p.x, p.y + 0.005, p.z);
      bike.rotation.set(-p.pitch, p.heading + Math.PI, 0.013 * Math.sin(time * 0.6), 'YXZ');
      if (station >= metres && this.drawn.scooterStation === null)
        this.drawn.scooterStation = station;
    }
    this.drawn.donkeyStride = this.drawn.cartWheel = null;
    const travel = cartSpeed * time;
    const lead = 4356 - travel;
    const next = Math.ceil((metres - 15 - lead) / 136) * 136 + lead;
    for (let i = 0; i < this.procession.length; i++) {
      const cart = this.procession[i]!;
      const station = next + 136 * i;
      cart.root.visible = station >= 4150 && station <= 4490;
      if (!cart.root.visible) continue;
      const p = this.course.place(station, -4.27, this.p);
      cart.root.position.set(p.x, p.y - 0.16, p.z);
      cart.root.rotation.set(p.pitch, p.heading, 0, 'YXZ');
      const stride = cart.roll(travel);
      if (station >= metres && this.drawn.donkeyStride === null) {
        this.drawn.donkeyStride = stride;
        this.drawn.cartWheel = cart.axle.rotation.x;
      }
    }
    const here = Math.abs(metres - 9240) < 190;
    this.players.root.visible = here;
    this.players.player.rotation.z = 0.103 * Math.sin(2.75 * time);
    this.players.beat.rotation.y = -0.406 + 0.419 * Math.cos(time * 12.566);
    this.drawn.musicianTilt = here ? this.players.player.rotation.z : null;
    this.drawn.drumBeat = here ? this.players.beat.rotation.y : null;
    this.stork.root.visible = Math.abs(metres - 12248.6) < 145;
    this.drawn.storkWing = this.stork.root.visible ? this.stork.stretch(time) : null;
  }
  sightline(metres: number, camera: Vector3, ahead: CoursePlace) {
    // An offset from the moving road tangent cannot turn behind the bike.
    // A fixed close target used to swing the camera abruptly at 6712 m.
    for (const [station, turn, lift, rise, back] of views) {
      const weight = 1 - Math.abs(metres - station) / 73;
      if (weight <= 0) continue;
      const rider = this.course.place(metres, 0, this.origin);
      const angle = (turn * Math.PI) / 180,
        h = rider.heading + angle;
      const grade = Math.tan(rider.pitch) * Math.cos(angle);
      roadView(
        camera,
        ahead,
        rider,
        rider.x - 16 * Math.sin(h),
        rider.z - 16 * Math.cos(h),
        weight * weight * (3 - 2 * weight),
        lift - back * grade,
        rise + 14 * grade,
        back,
      );
      break;
    }
  }
  report() {
    return this.drawn;
  }
  dispose() {
    this.root.clear();
    for (const item of [
      ...this.images,
      ...Object.values(this.materials),
      this.players.base.geometry,
      this.players.player.geometry,
      this.players.beat.geometry,
      this.stork.base.geometry,
      ...this.stork.shoulders.map((part) => part.geometry),
      ...this.stork.wrists.map((part) => part.geometry),
      this.tea.base.geometry,
      this.tea.hand.geometry,
      this.grill.base.geometry,
      this.grill.hand.geometry,
      this.vehiclePaint,
      this.scooter.geometry,
      this.lamps.geometry,
      ...Object.values(this.parts),
      this.vapour,
      this.smokeInk,
    ])
      item.dispose();
  }
}
