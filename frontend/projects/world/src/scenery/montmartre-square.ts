import { positionWorld, texture, vec2 } from 'three/tsl';
import {
  DoubleSide,
  Group,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import type { Course, CoursePlace } from './course';
import { roadView } from './road-view';
import { Workshop } from './montmartre-figures';
import { Waiter } from './montmartre-waiter';
import { Accordion, Picker, Portraitist } from './montmartre-artists';
import { Funicular, Tricolour, Wallace } from './montmartre-funicular';

const place = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
const views = [
  { at: 80, lane: 3.24, rise: 1.22 },
  { at: 1580, lane: 3.174, rise: 1.17 },
  { at: 2910, lane: -2.71, rise: 1.36 },
  { at: 4380, lane: 3.026, rise: 0.781 },
  { at: 6020, lane: 2.866, rise: 1.19 },
  { at: 7910, lane: -3.88, rise: 1.72 },
] as const;

export class MontmartreSquare {
  readonly root = new Group();
  private readonly p = place();
  private readonly t = place();
  private readonly shop = new Workshop();
  private readonly waiter = new Waiter(this.shop);
  private readonly waiterSite = new Group();
  private readonly musician = new Accordion(this.shop);
  private readonly picker = new Picker(this.shop);
  private readonly painters = Array.from({ length: 3 }, (_, n) => new Portraitist(this.shop, n));
  private readonly funicular = new Funicular(this.shop);
  private readonly fountain = new Wallace(this.shop);
  private readonly flag = new Tricolour(this.shop);
  private readonly shown = {
    waiterStep: null as number | null,
    bellowsWidth: null as number | null,
    pailLift: null as number | null,
    brushAngle: null as number | null,
    westCarHeight: null as number | null,
    eastCarHeight: null as number | null,
    waterPhase: null as number | null,
    flagTurn: null as number | null,
  };
  readonly materials = {
    MetroSign: new MeshBasicMaterial({ side: DoubleSide }),
    ParisFronts: new MeshBasicMaterial({ side: DoubleSide }),
    PlaneTrees: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.45 }),
    BasilicaFront: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.4 }),
    ButtePaint: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.3 }),
    ParisPaves: new MeshBasicNodeMaterial({ side: DoubleSide }),
  };
  static async load(course: Course) {
    const results = await Promise.allSettled(
      ['fronts', 'tree', 'basilica', 'paint', 'paves', 'metro'].map((name) =>
        new TextureLoader().loadAsync('courses/montmartre-' + name + '.webp'),
      ),
    );
    const imgs = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const fail = results.find((r) => r.status === 'rejected');
    if (fail) {
      for (const i of imgs) i.dispose();
      throw fail.reason;
    }
    return new MontmartreSquare(course, imgs);
  }
  private constructor(
    private readonly course: Course,
    private readonly images: Texture[],
  ) {
    const [fronts, tree, basilica, paint, paves, metro] = images as [
      Texture,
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
    this.materials.MetroSign.map = metro;
    this.materials.ParisFronts.map = fronts;
    this.materials.PlaneTrees.map = tree;
    this.materials.BasilicaFront.map = basilica;
    this.materials.ButtePaint.map = paint;
    paves.wrapS = paves.wrapT = RepeatWrapping;
    paves.anisotropy = 4;

    const uv = vec2(positionWorld.x, positionWorld.z);
    const tile = texture(paves, uv.mul(0.445)).rgb;
    const weather = texture(paves, uv.mul(0.052)).r;
    this.materials.ParisPaves.colorNode = tile.mul(weather.mul(0.649).add(0.324));

    this.waiterSite.add(this.waiter.root);
    this.root.add(this.waiterSite);
    this.anchor(this.musician.root, 1586.6, 5.716, -0.381);
    this.anchor(this.picker.root, 2916.3, 5.81, -0.586);
    this.painters.forEach((p, i) =>
      this.anchor(p.root, 4386.56 + i * 4.52, 5.86 + i * 0.13, -0.218 - i * 0.153),
    );
    this.anchor(this.funicular.root, 6036, 12.88, -0.39, 0);
    this.anchor(this.fountain.root, 6023.51, -5.336, 0.213);
    this.anchor(this.flag.root, 7918.57, 5.032, 0.191);
  }

  private place(root: Group, d: number, lane: number, turn = 0, rise = 0.15) {
    const p = this.course.place(d, lane, this.p);
    root.position.set(p.x, p.y + rise, p.z);
    root.rotation.y = p.heading + turn;
  }
  private anchor(root: Group, d: number, lane: number, turn: number, rise = 0.15) {
    this.place(root, d, lane, turn, rise);
    this.root.add(root);
  }

  update(metres: number, time: number) {
    const s = this.shown;
    this.waiterSite.visible = Math.abs(metres - 87) < 136;
    if (this.waiterSite.visible) {
      const step = this.waiter.update(time);
      this.place(this.waiterSite, 87.7 - step, 5.701);
      s.waiterStep = step;
    } else s.waiterStep = null;

    this.musician.root.visible = Math.abs(metres - 1586) < 132;
    s.bellowsWidth = this.musician.root.visible ? this.musician.update(time) : null;
    this.picker.root.visible = Math.abs(metres - 2916) < 135;
    s.pailLift = this.picker.root.visible ? this.picker.update(time) : null;
    const market = Math.abs(metres - 4391) < 151;
    for (const [i, painter] of this.painters.entries()) {
      painter.root.visible = market;
      const angle = market ? painter.update(1.72 * time + i * 1.1) : null;
      if (i === 0) s.brushAngle = angle;
    }

    this.funicular.root.visible = Math.abs(metres - 6070) < 237;
    if (this.funicular.root.visible) this.funicular.update(time);
    s.westCarHeight = this.funicular.root.visible ? this.funicular.westCarHeight : null;
    s.eastCarHeight = this.funicular.root.visible ? this.funicular.eastCarHeight : null;
    this.fountain.root.visible = Math.abs(metres - 6027) < 139;
    s.waterPhase = this.fountain.root.visible ? this.fountain.update(time) : null;
    this.flag.root.visible = Math.abs(metres - 7919) < 173;
    s.flagTurn = this.flag.root.visible ? this.flag.update(time) : null;
  }
  sightline(metres: number, camera: Vector3, ahead: CoursePlace) {
    const view = views.find((v) => Math.abs(metres - v.at) < 81);
    if (!view) return;
    const rider = this.course.place(metres, 0, this.p);
    // Follow a point ahead on the moving lane. Looking at a fixed doorway
    // had turned the camera eleven degrees in half a metre as it went by.
    const u = Math.min(1, (81 - Math.abs(metres - view.at)) / 56);
    const weight = u * u * (3 - 2 * u);
    const t = this.course.place(metres + 18, view.lane, this.t);
    const grade = Math.tan(rider.pitch);
    roadView(
      camera,
      ahead,
      rider,
      t.x,
      t.z,
      weight,
      -0.145 - 4.93 * grade,
      14 * grade + view.rise,
      5.33,
    );
  }
  report() {
    return this.shown;
  }
  dispose() {
    this.root.clear();
    this.shop.dispose();
    for (const resource of [...this.images, ...Object.values(this.materials)]) resource.dispose();
  }
}
