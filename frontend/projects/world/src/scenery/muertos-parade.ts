import { roadView } from './road-view';
import { mix, positionWorld, sin, uniform, vec3, vertexColor } from 'three/tsl';
import {
  DoubleSide,
  Group,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import type { Course, CoursePlace } from './course';
import { Workshop } from './muertos-paper';
import { Drumline } from './muertos-band';
import { Catrinas } from './muertos-puppets';
import { Monarchs } from './muertos-monarchs';
import { Alebrije, lowrider } from './muertos-cart';
import { PapelPicado } from './muertos-picado';

const point = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
// Move the target with the rider. A stationary target made the chase camera
// try to look back through the rider at the instant the float went past.
const views = [
  { at: 80, advance: 23, side: 2.05, eye: 1.84, pitch: 2.961, back: 5.86 },
  { at: 1440, advance: 16, side: 1.45, eye: 1.98, pitch: 3.069, back: 6.13 },
  { at: 2680, advance: 17, side: -0.58, eye: 1.83, pitch: 1.43, back: 5.05 },
  { at: 3960, advance: 27, side: 2.11, eye: 2.004, pitch: 3.93, back: 6.998 },
  { at: 5520, advance: 20, side: 0.32, eye: 1.891, pitch: 2.799, back: 5.961 },
  { at: 7470, advance: 18, side: 2.06, eye: 1.76, pitch: 3.077, back: 5.72 },
] as const;

export class MuertosParade {
  readonly root = new Group();
  readonly night = uniform(0);
  readonly materials = {
    ReformaAsphalt: new MeshBasicNodeMaterial({ side: DoubleSide }),
    ReformaFronts: new MeshBasicMaterial({ side: DoubleSide, color: 0xd9b9c7 }),
    CalaveraCrowds: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.42 }),
    AngelDorado: new MeshBasicMaterial({ side: DoubleSide, vertexColors: true }),
    PapelPicado: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.44 }),
    ReformaTrees: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.43, color: 0xa8ab97 }),
  };
  private readonly p = point();
  private readonly t = point();
  private readonly work = new Workshop();
  private readonly opening = new Drumline(this.work, false);
  private readonly puppets = new Catrinas(this.work);
  private readonly dancers = new Monarchs(this.work);
  private readonly band = new Drumline(this.work, true);
  private readonly cart = new Alebrije(this.work);
  private readonly car = lowrider(this.work);
  private readonly secondCar = lowrider(this.work, true);
  private readonly flags = new PapelPicado(this.work);
  private readonly shown = {
    catrinaSway: null as number | null,
    wingTurn: null as number | null,
    floatTravel: null as number | null,
    malletLift: null as number | null,
    sleeveTurn: null as number | null,
    skirtLift: null as number | null,
    marchStep: null as number | null,
    cartRoll: null as number | null,
    paperSway: null as number | null,
  };

  static async load(course: Course) {
    const results = await Promise.allSettled(
      ['fronts', 'crowd', 'picado', 'plane'].map((name) =>
        new TextureLoader().loadAsync('courses/muertos-' + name + '.webp'),
      ),
    );
    const images = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const failed = results.find((r) => r.status === 'rejected');
    if (failed) {
      for (const image of images) image.dispose();
      throw failed.reason;
    }
    return new MuertosParade(course, images);
  }
  private constructor(
    private readonly course: Course,
    private readonly images: Texture[],
  ) {
    for (const image of images) {
      image.colorSpace = SRGBColorSpace;
      image.flipY = false;
    }
    const m = this.materials;
    m.ReformaFronts.map = images[0]!;
    m.CalaveraCrowds.map = images[1]!;
    m.PapelPicado.map = images[2]!;
    m.ReformaTrees.map = images[3]!;
    const grain = sin(positionWorld.x.mul(68).add(positionWorld.z.mul(79)))
      .mul(0.034)
      .add(0.968);
    // Broad pools of warm light alternate with cooler shade along the avenue.
    const lamps = sin(positionWorld.x.mul(Math.PI / 12))
      .mul(0.5)
      .add(0.5)
      .pow(5);
    const base = mix(vec3(0.963, 0.882, 0.965), vec3(0.264, 0.261, 0.545), this.night);
    m.ReformaAsphalt.colorNode = vertexColor()
      .rgb.mul(grain)
      .mul(base.add(lamps.mul(vec3(0.409, 0.227, 0.169))));
    this.root.add(
      this.opening.root,
      this.puppets.root,
      this.dancers.root,
      this.band.root,
      this.cart.root,
      this.car,
      this.secondCar,
      this.flags.root,
    );
    this.place(this.dancers.root, 2684.29, 0, 0);
    this.place(this.band.root, 3963.116, -4.561, 0.243);
    this.place(this.car, 5526.18, -4.738, 0.971);
    this.place(this.secondCar, 5535.24, -3.348, -0.208);
  }

  private place(root: Group, metres: number, lane: number, turn: number) {
    const at = this.course.place(metres, lane, this.p);
    root.position.set(at.x, at.y + 0.026, at.z);
    root.rotation.set(at.pitch, at.heading + turn, 0, 'YXZ');
  }

  update(metres: number, time: number) {
    this.night.value = Math.min(1, Math.max(0, (metres - 530) / 5780));
    const shown = this.shown;
    // Reuse the same sections for supporting groups between the six featured
    // views. Change their positions only outside the view of a chase camera.
    const drums = [82.22, 709, 1876, 3244, 4914, 6415, 7113].find(
      (d) => Math.abs(metres - d) < 154,
    );
    this.opening.root.visible = drums !== undefined;
    if (drums !== undefined) this.place(this.opening.root, drums, 3.05, -0.277);
    shown.malletLift = this.opening.root.visible ? this.opening.update(time).malletLift : null;

    const puppet = [1446.81, 2231, 4481, 6892].find((d) => Math.abs(metres - d) < 193);
    this.puppets.root.visible = puppet !== undefined;
    if (puppet !== undefined) this.place(this.puppets.root, puppet, 5.394, -0.271);
    const puppetPose = this.puppets.root.visible ? this.puppets.update(time) : null;
    shown.catrinaSway = puppetPose?.catrinaSway ?? null;
    shown.sleeveTurn = puppetPose?.sleeveTurn ?? null;

    this.dancers.root.visible = Math.abs(metres - 2683) < 184;
    const wingPose = this.dancers.root.visible ? this.dancers.update(time) : null;
    shown.wingTurn = wingPose?.wingTurn ?? null;
    shown.skirtLift = wingPose?.skirtLift ?? null;

    this.band.root.visible = Math.abs(metres - 3965) < 154;
    shown.marchStep = this.band.root.visible ? this.band.update(time).marchStep : null;

    this.secondCar.visible =
      this.car.visible =
      this.cart.root.visible =
        Math.abs(metres - 5526) < 177;
    if (this.cart.root.visible) {
      const travel = 2.349 * Math.sin(time * 0.41);
      this.place(this.cart.root, 5525.38 + travel, 4.32, 0);
      shown.floatTravel = 5525.38 + travel;
      shown.cartRoll = this.cart.update(travel, time);
    } else {
      shown.floatTravel = shown.cartRoll = null;
    }

    const wire = [
      85.376, 472, 1351, 1786, 2134, 2976, 3721, 4652, 5336, 6086, 7321, 7475.056, 7688, 7932,
    ].find((d) => Math.abs(metres - d) < 119);
    this.flags.root.visible = wire !== undefined;
    if (wire !== undefined) this.place(this.flags.root, wire, 0, 0);
    shown.paperSway = this.flags.root.visible ? this.flags.update(time) : null;
  }
  sightline(metres: number, camera: Vector3, ahead: CoursePlace) {
    const s = views.find((stop) => Math.abs(metres - stop.at) < 96);
    if (!s) return;
    const t = this.course.place(metres + s.advance, s.side, this.t);
    const rider = this.course.place(metres, 0, this.p);
    const strength = Math.min(1, (1 - Math.abs(metres - s.at) / 96) * 1.28);
    roadView(camera, ahead, rider, t.x, t.z, strength, s.eye - 1.8, s.pitch, s.back);
  }
  report() {
    return this.shown;
  }
  dispose() {
    this.root.clear();
    this.work.dispose();
    for (const item of [...Object.values(this.materials), ...this.images]) item.dispose();
  }
}
