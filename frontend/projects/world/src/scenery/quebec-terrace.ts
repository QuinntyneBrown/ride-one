import { aimAtLandmark } from './road-view';
import { ferryWake, funicularCabin, levisFerry, signBracket, signFrame } from './quebec-vehicles';
import {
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
import { positionWorld, sin, vertexColor } from 'three/tsl';
import type { Course, CoursePlace } from './course';

const lapLength = 6612.5;
const views = [
  [80, 115, 14.7, 6.04],
  [1080, 1112, -10.44, 7.88],
  [2260, 2450, -57, 63],
  [3390, 3420, -1.3, 7.9],
  [4630, 4644, -7.31, 4.4],
  [5557.5, 5580, 1.15, 7.4],
] as const;
const point = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
const surface = () => new MeshBasicMaterial({ side: DoubleSide });
// One leg per unit phase. Independent departures let the cars pass at different
// points on successive trips. Clamp only at the doors for a short boarding stop.
function rise(phase: number) {
  const progress = Math.min(1, Math.max(0, Math.abs((phase % 2) - 1) * 1.04 - 0.02));
  return 5.7 + 15.7 * progress * progress * (3 - 2 * progress);
}

export class QuebecTerrace {
  readonly root = new Group();
  readonly materials = {
    QuebecHouses: surface(),
    RoyalePaving: surface(),
    FrontenacElevation: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.46 }),
    QuebecMaples: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.44 }),
    RampartStone: surface(),
    ChateauCopper: surface(),
    DufferinPlanks: surface(),
    QuebecSetts: surface(),
    SaintLawrence: new MeshBasicNodeMaterial({ side: DoubleSide, fog: false }),
    LevisShore: new MeshBasicMaterial({ side: DoubleSide, vertexColors: true, fog: false }),
  };
  private readonly sign = new Group();
  private readonly flag = new Group();
  private readonly ferry = new Group();
  private readonly incline = new Group();
  private readonly paint = new MeshBasicMaterial({ vertexColors: true });
  private readonly riverPaint = new MeshBasicMaterial({ vertexColors: true, fog: false });
  private readonly carriage = funicularCabin();
  private readonly first = new Mesh(this.carriage, this.paint);
  private readonly second = new Mesh(this.carriage, this.paint);
  private readonly vessel = new Mesh(levisFerry(), this.riverPaint);
  private readonly wake = new Mesh(ferryWake(), this.riverPaint);
  private readonly bracket = new Mesh(signBracket(), this.paint);
  private readonly surround = new Mesh(signFrame(), this.paint);
  private readonly shop = new PlaneGeometry(1.82, 0.91);
  private readonly cloth = new PlaneGeometry(2.15, 1.07, 9, 3);
  private readonly signPaint = surface();
  private readonly flagPaint = surface();
  private readonly p = point();
  private readonly q = point();
  private readonly readings = {
    quebecStation: 0,
    shopSignSwing: null as number | null,
    funicularRise: null as number | null,
    funicularReturn: null as number | null,
    flagFold: null as number | null,
    ferryTravel: null as number | null,
  };
  static async load(course: Course) {
    const loader = new TextureLoader(),
      result = await Promise.allSettled(
        ['walls', 'maples', 'limestone', 'copper', 'planks', 'setts', 'shop', 'flag', 'hotel'].map(
          (k) => loader.loadAsync('courses/quebec-' + k + '.webp'),
        ),
      );
    const textures = result.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const failure = result.find((r) => r.status === 'rejected');
    if (failure) {
      for (const t of textures) t.dispose();
      throw failure.reason;
    }
    return new QuebecTerrace(course, textures);
  }
  private constructor(
    private readonly course: Course,
    private readonly textures: Texture[],
  ) {
    for (const [i, t] of textures.entries()) {
      t.colorSpace = SRGBColorSpace;
      // Blender carries its own UV convention. The sign and flag are made
      // here with Three.js planes and read the artwork from the other edge.
      t.flipY = i === 6 || i === 7;
      if (i >= 2 && i <= 5) {
        t.wrapS = t.wrapT = RepeatWrapping;
        t.anisotropy = 4;
      }
    }
    const m = this.materials;
    [
      m.QuebecHouses,
      m.QuebecMaples,
      m.RampartStone,
      m.ChateauCopper,
      m.DufferinPlanks,
      m.QuebecSetts,
      this.signPaint,
      this.flagPaint,
    ].forEach((material, i) => (material.map = textures[i]!));
    m.FrontenacElevation.map = textures[8]!;
    m.RoyalePaving.map = textures[5]!;
    const waves = sin(positionWorld.x.mul(0.63).add(sin(positionWorld.z.mul(0.39)).mul(2.1)))
      .add(sin(positionWorld.z.mul(0.2).add(positionWorld.x.mul(0.87))))
      .smoothstep(0.33, 1.68);
    m.SaintLawrence.colorNode = vertexColor().rgb.mul(waves.mul(0.23).add(0.88));
    const p = this.course.place(1087, -7.58, this.p);
    const frame = new Group();
    frame.position.set(p.x, p.y + 4.15, p.z);
    frame.rotation.y = p.heading;
    const placard = new Mesh(this.shop, this.signPaint);
    placard.position.set(0, -0.707, 0.076);
    this.sign.position.x = 1.09;
    this.sign.add(this.surround, placard);
    frame.add(this.bracket, this.sign);
    this.root.add(frame);
    // The two guideways in quebec_streets.station are 3.74 m apart.
    // Positive local Z faces down the incline. Neither car tilts as it climbs.
    const lower = this.course.place(1112, -17, this.p);
    this.incline.position.set(lower.x, lower.y + 0.14, lower.z);
    this.incline.rotation.y = lower.heading + 0.56;
    this.incline.add(this.first, this.second);
    this.root.add(this.incline);
    const flagpole = this.course.place(4644, -7.31, this.p);
    this.flag.position.set(flagpole.x, flagpole.y + 7.58, flagpole.z);
    this.flag.rotation.y = flagpole.heading + 0.15;
    this.cloth.translate(1.075, -0.46, 0);
    const fabric = new Mesh(this.cloth, this.flagPaint);
    this.flag.add(fabric);
    this.root.add(this.flag);
    this.ferry.add(this.vessel, this.wake);
    this.root.add(this.ferry);
  }
  update(metres: number, time: number) {
    const d = ((metres % lapLength) + lapLength) % lapLength;
    this.readings.quebecStation = metres;
    this.readings.shopSignSwing = this.readings.flagFold = this.readings.ferryTravel = null;
    this.incline.visible = Math.abs(d - 1112) < 170;
    if (this.incline.visible) {
      const up = rise(time / 15.2 + 0.45),
        down = rise(time / 16.7 + 1.82);
      this.first.position.set(-1.87, up + 0.18, -up);
      this.second.position.set(1.87, down + 0.18, -down);
      this.readings.funicularRise = this.first.position.y;
      this.readings.funicularReturn = this.second.position.y;
    } else {
      this.readings.funicularRise = this.readings.funicularReturn = null;
    }
    this.sign.visible = Math.abs(d - 1087) < 140;
    if (this.sign.visible) {
      this.sign.rotation.x = 0.19 * Math.sin(time * 1.54);
      this.readings.shopSignSwing = this.sign.rotation.x;
    }
    this.flag.visible = Math.abs(d - 4660) < 191;
    if (this.flag.visible) {
      const vertices = this.cloth.getAttribute('position');
      for (let i = 0; i < vertices.count; i++) {
        const x = vertices.getX(i);
        vertices.setZ(
          i,
          x * (0.16 * Math.sin(x * 4.4 - time * 2.64) + 0.046 * Math.sin(x * 8.12 - time * 3.72)),
        );
      }
      vertices.needsUpdate = true;
      this.readings.flagFold = vertices.getZ(9);
    }
    this.ferry.visible = Math.abs(d - 4630) < 345;
    if (this.ferry.visible) {
      // The double-ended ferry reverses with the wake on its trailing end.
      const phase = time * 0.024;
      const along = Math.sin(phase);
      const speed = Math.cos(phase);
      this.ferry.position.set(1368 + 59 * along, 5.07, 115 - 87 * along);
      this.ferry.rotation.y = -0.596;
      this.vessel.position.y = 0.071 * Math.sin(time * 0.91);
      this.wake.position.z = speed > 0 ? 30 : -30;
      this.wake.scale.z = speed;
      this.wake.visible = Math.abs(speed) > 0.07;
      this.readings.ferryTravel = this.ferry.position.z;
    }
  }
  sightline(metres: number, camera: Vector3, ahead: CoursePlace) {
    const d = ((metres % lapLength) + lapLength) % lapLength;
    const view = views.find((v) => Math.abs(d - v[0]) < 65);
    if (!view) return;
    // Ease out along the approach, before the sightline can point behind
    // the rider or the chase camera can cross a shopfront at the turn.
    const terrace = view[0] === 4630;
    const span = d < view[0] ? 52 : terrace ? 43 : Math.min(48, view[1] - view[0] - 7);
    const progress = Math.max(0, 1 - Math.abs(d - view[0]) / span);
    const f = progress * progress * (3 - 2 * progress);
    if (f === 0) return;
    const r = this.course.place(metres, 0, this.p),
      t = this.course.place(view[1], view[2], this.q);
    const eye = terrace ? 5.8 : 2.26;
    if (terrace) {
      t.x = 1280;
      t.z = 289;
      t.y = 5;
    }
    aimAtLandmark(camera, ahead, r, t, f, view[3], eye, 5, 18);
  }
  report() {
    return this.readings;
  }
  dispose() {
    this.root.clear();
    for (const item of [
      this.shop,
      this.cloth,
      this.carriage,
      this.vessel.geometry,
      this.wake.geometry,
      this.bracket.geometry,
      this.surround.geometry,
      this.paint,
      this.riverPaint,
      this.signPaint,
      this.flagPaint,
      ...Object.values(this.materials),
      ...this.textures,
    ])
      item.dispose();
  }
}
