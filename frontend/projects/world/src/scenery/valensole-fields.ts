import { contactShade, dryGrass, fieldMargin } from './valensole-ground';
import { roadView } from './road-view';
import { FieldLife } from './valensole-life';
import { LavenderHarvest } from './valensole-harvest';
import { villageSigns } from './valensole-signs';
import {
  DoubleSide,
  Group,
  InstancedMesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  Object3D,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import { positionWorld, sin, vertexColor } from 'three/tsl';
import type { Course, CoursePlace } from './course';

// Station, falloff, forward/right components of a travelling sightline, eye, rise and follow.
const views = [
  [80, 76, 22, -10, 2.95, 1.39, 6.81],
  [3310, 71, 22, -14, 3.04, 1.42, 6.71],
  [4904, 64, 26, 16, 2.63, 1.46, 6.14],
  [6440, 84, 11, -15, 2.85, 0.77, 5.46],
  [9630, 100, 16, -14, 3.41, 1.03, 6.56],
  [10987, 118, 28, 21, 2.94, 2.01, 7.12],
  [13720, 84, 20, -16, 2.61, 2.01, 6.91],
  [17960, 125, 23, -10, 2.93, 2.65, 7.88],
] as const;
const point = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
const surface = () => new MeshBasicMaterial({ side: DoubleSide });
export class ValensoleFields {
  readonly root = new Group();
  readonly materials = {
    PlateauShade: new MeshBasicMaterial({ side: DoubleSide, depthWrite: false, transparent: true }),
    Peaks: new MeshBasicMaterial({ side: DoubleSide, vertexColors: true, fog: false }),
    Garrigue: surface(),
    Marl: surface(),
    Lavandin: surface(),
    DeepLavender: surface(),
    GoldWheat: surface(),
    Sunflowers: surface(),
    MasFacades: surface(),
    PlateauSigns: surface(),
    ValensolePlants: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.45 }),
    PlateauRoad: new MeshBasicNodeMaterial({ side: DoubleSide }),
  };

  private readonly life = new FieldLife();
  private readonly harvest = new LavenderHarvest(this.materials.DeepLavender);
  private readonly shade = contactShade();
  private readonly grasses = dryGrass();
  private readonly straw = new InstancedMesh(
    new PlaneGeometry(1.51, 0.63).translate(0, 0.315, 0),
    new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.36, map: this.grasses }),
    484,
  );
  private readonly verge = fieldMargin(true);
  private readonly gravel = fieldMargin(false);
  private readonly violet = surface();
  private readonly sprig = new PlaneGeometry(0.89, 0.67);
  private readonly flowers: InstancedMesh;
  private readonly signs = villageSigns();
  private readonly transform = new Object3D();
  private readonly p = point();
  private readonly readings = {
    provenceStation: 0,
    flowerLean: null as number | null,
    beeFlight: null as number | null,
    reelAngle: null as number | null,
    cutEdge: null as number | null,
    tractorAngle: null as number | null,
    harrierBank: null as number | null,
    frameHeight: null as number | null,
    balloonHeight: null as number | null,
    waterHeight: null as number | null,
  };
  static async load(course: Course) {
    const loader = new TextureLoader();
    const results = await Promise.allSettled(
      ['lavandin', 'violet', 'wheat', 'sunflowers', 'plants', 'walls'].map((s) =>
        loader.loadAsync('courses/provence-' + s + '.webp'),
      ),
    );
    const textures = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const failure = results.find((r) => r.status === 'rejected');
    if (failure) {
      for (const texture of textures) texture.dispose();
      throw failure.reason;
    }
    return new ValensoleFields(course, textures);
  }
  private constructor(
    private readonly course: Course,
    private readonly textures: Texture[],
  ) {
    for (const [i, t] of textures.entries()) {
      t.colorSpace = SRGBColorSpace;
      t.flipY = false;
      if (i < 4) {
        t.wrapS = t.wrapT = RepeatWrapping;
        t.anisotropy = 4;
      }
    }
    const fields = [
      this.materials.Lavandin,
      this.materials.DeepLavender,
      this.materials.GoldWheat,
      this.materials.Sunflowers,
      this.materials.ValensolePlants,
      this.materials.MasFacades,
    ];
    for (const [i, m] of fields.entries()) m.map = textures[i]!;
    this.materials.PlateauShade.map = this.shade;
    this.materials.Garrigue.map = this.verge;
    this.materials.Marl.map = this.gravel;
    this.materials.Lavandin.color.setHex(0xd5aaff);
    this.materials.DeepLavender.color.setHex(0xebc0ff);
    this.materials.GoldWheat.color.setHex(0xffe7b1);
    this.materials.PlateauRoad.colorNode = vertexColor().rgb.mul(
      sin(positionWorld.x.mul(79).add(positionWorld.z.mul(51)))
        .mul(0.036)
        .add(0.96),
    );
    const uv = this.sprig.getAttribute('uv');
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, (0.01 + 0.98 * uv.getX(i)) / 3, (2 - 0.01 - 0.98 * uv.getY(i)) / 2);
    this.sprig.translate(0, 0.335, 0);
    this.violet.color.setHex(0x9765e0);
    this.violet.alphaTest = 0.46;
    this.violet.map = this.materials.ValensolePlants.map;
    this.flowers = new InstancedMesh(this.sprig, this.violet, 968);
    this.flowers.frustumCulled = false;
    this.straw.frustumCulled = false;
    this.root.add(this.flowers, this.straw);

    this.materials.PlateauSigns.map = this.signs;
    this.root.add(this.life, this.harvest);
  }
  update(metres: number, time: number) {
    this.readings.provenceStation = metres;
    this.readings.flowerLean = null;
    // Two slanted faces share the same root. At a head-on approach one stays
    // visible even when the other is edge-on. Thin them out in the paved square.
    const first = Math.floor(metres / 0.89) - 21;
    let count = 0;
    for (let row = 0; row < 121; row++) {
      const j = first + row;
      for (let i = 0; i < 4; i++) {
        const side = i % 2 ? 1 : -1;
        const seed = j * 5.77 + i * 16.63;
        const d = j * 0.89 + 0.331 * Math.sin(seed * 1.0991);
        if ((d > 13657 && d < 13850) || (d > 3327 && d < 3341 && side < 0)) continue;
        const lane = side * (5.39 + (i >> 1) * 1.091 + 0.44 * Math.sin(seed));
        const p = this.course.place(d, lane, this.p);
        const lean = 0.143 * Math.sin(time * 2.25 + j * 0.37);
        this.transform.position.set(p.x, p.y - 0.078, p.z);
        const scale = 0.81 + 0.27 * Math.sin(seed * 1.63) + 0.21 * Math.cos(d * 0.237);
        this.transform.scale.setScalar(scale);
        for (const angle of [-0.68, 0.78]) {
          this.transform.rotation.set(0, p.heading + angle + 0.59 * Math.sin(seed * 1.86), lean);
          this.transform.updateMatrix();
          this.flowers.setMatrixAt(count++, this.transform.matrix);
        }
        this.transform.rotation.set(
          0,
          p.heading - 0.82 + 0.46 * Math.cos(seed * 0.38),
          -lean * 0.5,
        );
        this.transform.position.set(
          p.x - 0.32 * Math.sin(p.heading),
          p.y - 0.096,
          p.z - 0.32 * Math.cos(p.heading),
        );
        this.transform.scale.setScalar((0.92 + 0.31 * Math.sin(seed)) * (i < 2 ? 0.68 : 0.94));
        this.transform.updateMatrix();
        this.straw.setMatrixAt(count / 2 - 1, this.transform.matrix);
        if (!i && row === 21) this.readings.flowerLean = lean;
      }
    }
    this.flowers.count = count;
    this.straw.count = count / 2;
    this.straw.instanceMatrix.needsUpdate = true;
    this.flowers.instanceMatrix.needsUpdate = true;

    const active = Math.abs(metres - 6455) < 118;
    const life = this.life;
    const r = this.readings;
    life.harrier.visible = metres < 262;
    r.harrierBank = life.harrier.visible ? life.gliding(this.course, time) : null;
    life.keeper.visible = active;
    r.frameHeight = active ? life.inspection(this.course, time) : null;
    life.springs.visible = Math.abs(metres - 13734) < 151;
    r.waterHeight = life.springs.visible ? life.water(this.course, time) : null;
    life.balloon.visible = Math.abs(metres - 18044) < 590;
    r.balloonHeight = life.balloon.visible ? life.basket(this.course, time) : null;
    this.harvest.update(this.course, metres, time);
    r.cutEdge = this.harvest.visible ? this.harvest.cutEdge : null;
    r.reelAngle = this.harvest.visible ? this.harvest.reelAngle : null;
    r.tractorAngle = this.harvest.visible ? this.harvest.tractorAngle : null;
    life.bees.visible = active;
    r.beeFlight = active ? life.colony(this.course, time) : null;
  }
  sightline(metres: number, camera: Vector3, ahead: CoursePlace) {
    for (const [station, span, forward, right, eye, rise, follow] of views) {
      const delta = Math.abs(metres - station);
      if (delta >= span) continue;
      const p = this.course.place(metres, 0, this.p);
      const s = Math.sin(p.heading),
        c = Math.cos(p.heading);
      const t = Math.min(1, (span - delta) / (0.8 * span));
      roadView(
        camera,
        ahead,
        p,
        p.x - forward * s + right * c,
        p.z - forward * c - right * s,
        t * t * (3 - 2 * t),
        eye - 1.8,
        rise + 14 * Math.sin(p.pitch),
        follow,
        'alongside',
      );
    }
  }

  report() {
    return this.readings;
  }
  dispose() {
    this.root.clear();
    for (const item of [
      this.life,
      this.harvest,
      this.flowers,
      this.straw,
      this.straw.geometry,
      this.straw.material,
      this.grasses,
      this.violet,
      this.shade,
      this.verge,
      this.gravel,
      this.sprig,
      this.signs,
      ...Object.values(this.materials),
      ...this.textures,
    ])
      item.dispose();
  }
}
