import { roadView } from './road-view';
import { desertScrub, lasseterSigns, undercarriage } from './lasseter-signs';
import { OutbackModel } from './lasseter-model';
import { eagle, emu, fan, roo } from './lasseter-wildlife';
import { StockTrain } from './lasseter-truck';
import {
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  MirroredRepeatWrapping,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import { cameraPosition, mix, positionWorld, sin, uniform, vec3, vertexColor } from 'three/tsl';
import type { Course, CoursePlace } from './course';
const point = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
// Station, half length, forward and right bearing, camera height, aim and distance.
// Rotate about the rider, keeping the look direction travelling along the road.
const views = [
  [80, 49, 11, -13, 2.14, 2.08, 5.68],
  [1710, 61, 16, 0.87, 1.81, 2.21, 5.49],
  [3620, 61, 12.6, 14, 2.21, 2.03, 5.8],
  [5410, 115, 218, -796, 2.04, 3.33, 5.87],
  [7880, 183, 190, -814, 2.07, 3.33, 6.04],
  [10210, 235, 178, 739, 2.08, 3.27, 5.93],
] as const;

export class LasseterRoadTrain {
  readonly root = new Group();
  readonly materials = {
    LasseterSeal: new MeshBasicNodeMaterial({ side: DoubleSide }),
    RedSand: new MeshBasicMaterial({ side: DoubleSide, vertexColors: true }),
    DesertScrub: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.32 }),
    LasseterSigns: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.47 }),
    RedCentreRock: new MeshBasicMaterial({ side: DoubleSide, vertexColors: true, fog: false }),
  };

  private readonly p = point();
  private readonly train: StockTrain;
  private readonly bird = new OutbackModel(24, 68);
  private readonly pen = new OutbackModel(16, 43);
  private readonly roadkill = new OutbackModel(12, 7);
  private readonly blades = new OutbackModel(5, 1);
  private readonly dust = new Group();
  private readonly puffs: Mesh<SphereGeometry, MeshBasicMaterial>[] = [];
  private readonly puff = new SphereGeometry(1, 8, 5);
  private readonly readings = {
    emuNod: null as number | null,
    truckTravel: null as number | null,
    wheelTurn: null as number | null,
    dustDrift: null as number | null,
    shedFan: null as number | null,
    eagleTrack: null as number | null,
    eagleBank: null as number | null,
  };
  private gust = 0;
  private readonly mirageTime = uniform(0);
  private readonly daylight = uniform(1);
  private encounter: { time: number; distance: number } | undefined;
  static async load(course: Course) {
    const result = await Promise.allSettled(
      ['rock', 'sand'].map((k) => new TextureLoader().loadAsync('courses/outback-' + k + '.webp')),
    );
    const images = result.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const fail = result.find((r) => r.status === 'rejected');
    if (fail) {
      for (const image of images) image.dispose();
      throw fail.reason;
    }
    return new LasseterRoadTrain(course, images);
  }

  private constructor(
    private readonly course: Course,
    private readonly textures: Texture[],
  ) {
    const [rock, sand] = textures;
    for (const t of textures) {
      t.flipY = false;
      t.colorSpace = SRGBColorSpace;
      t.wrapS = t.wrapT = MirroredRepeatWrapping;
    }
    const signs = lasseterSigns(),
      scrub = desertScrub(),
      shade = undercarriage();
    textures.push(signs, scrub, shade);
    this.materials.DesertScrub.map = scrub;
    this.materials.LasseterSigns.map = signs;
    this.materials.RedCentreRock.map = rock!;
    this.materials.RedSand.map = sand!;
    const asphalt = vertexColor().rgb.mul(
      sin(positionWorld.x.mul(83).add(positionWorld.z.mul(57)))
        .mul(0.024)
        .add(0.965),
    );
    const distance = positionWorld.distance(cameraPosition);
    const ripple = sin(
      distance.mul(0.32).add(this.mirageTime.mul(2.8)).add(positionWorld.x.mul(0.42)),
    );
    const reflection = distance
      .smoothstep(65, 210)
      .mul(ripple.mul(0.5).add(0.5))
      .mul(this.daylight)
      .mul(0.21);
    this.materials.LasseterSeal.colorNode = mix(asphalt, vec3(0.55, 0.65, 0.72), reflection);

    this.train = new StockTrain(signs, shade);
    for (let j = 0; j < 12; j++) {
      const m = new Mesh(
        this.puff,
        new MeshBasicMaterial({
          color: j % 2 ? 0xb57341 : 0xcf9161,
          transparent: true,
          depthWrite: false,
        }),
      );
      this.puffs.push(m);
      this.dust.add(m);
    }
    this.pen.place(course, 85.5, -9.65, -0.056);
    this.pen.rotateY(0.38);
    this.blades.place(course, 3622, 18, 3.07);
    fan(this.blades);
    eagle(this.bird);
    this.roadkill.place(course, 5420, -5.34, -0.107);
    roo(this.roadkill);
    this.root.add(this.train, this.dust, this.pen, this.bird, this.roadkill, this.blades);
  }

  private traffic(metres: number, time: number) {
    // Seed an encounter outside the sightline. A stopped rider can let the
    // whole train pass. A seek or clock reset starts a fresh approach.
    const speed = 12.3;
    const spacing = 1130,
      axis = 1841 - speed * time;
    let d = axis + Math.round((metres - axis) / spacing) * spacing;
    if (metres >= 1410 && metres < 2010) {
      if (!this.encounter || time < this.encounter.time) {
        this.encounter = { time, distance: 1724.5 + (Math.max(0, 1710 - metres) * speed) / 8.33 };
      }
      d = this.encounter.distance - speed * (time - this.encounter.time);
    } else this.encounter = undefined;
    this.train.visible = this.dust.visible =
      d > 5 && d + 47 < this.course.length && d > metres - 94 && d < metres + 402;
    this.readings.truckTravel = this.readings.wheelTurn = this.readings.dustDrift = null;
    this.gust = 0;
    if (!this.train.visible) return;
    this.readings.truckTravel = d;
    this.readings.wheelTurn = this.train.drive(this.course, d);
    const tail = this.course.place(d + 45.3, 2.91, this.p);
    this.dust.position.set(tail.x, tail.y, tail.z);
    this.dust.rotation.y = tail.heading;
    for (let i = 0; i < this.puffs.length; i++) {
      const m = this.puffs[i]!;
      const age = (time * 0.58 + i / this.puffs.length) % 1;
      m.position.set(0.36 + age * (2.7 + 0.45 * Math.sin(i)), 0.18 + age * 1.56, -age * 21);
      m.scale.set(0.32 + age * 1.62, 0.19 + age * 1.03, 0.98 + age * 3.3);
      m.material.opacity = Math.sin(age * Math.PI) * 0.148;
    }
    this.readings.dustDrift = this.puffs[0]!.position.z;
    const near = Math.max(0, 1 - Math.abs(d + 21 - metres) / 34);
    this.gust = 0.067 * near * Math.sin(time * 8.4);
  }

  update(metres: number, time: number) {
    this.traffic(metres, time);
    this.pen.visible = metres < 150;
    this.readings.emuNod = this.pen.visible ? emu(this.pen, time) : null;
    this.blades.visible = Math.abs(metres - 3622) < 115;
    if (this.blades.visible)
      this.blades.rotation.y = this.course.place(3622, 0, this.p).heading + time * 2.51;
    this.readings.shedFan = this.blades.visible ? this.blades.rotation.y : null;
    this.roadkill.visible = this.bird.visible = Math.abs(metres - 5415) < 187;
    this.readings.eagleTrack = this.readings.eagleBank = null;
    if (this.bird.visible) {
      // Tangent to the ellipse, banking into the tighter part of the turn.
      const phase = time * 0.305;
      const u = Math.sin(phase),
        v = Math.cos(phase);
      this.bird.place(
        this.course,
        5415 + 13 * u,
        -18 - 8 * v,
        7.83 + 0.65 * Math.cos(phase * 0.81),
      );
      this.bird.rotateY(Math.atan2(-8 * u, 13 * v));
      this.bird.rotateX(0.125 + 0.31 * u * u);
      this.readings.eagleTrack = this.bird.position.z;
      this.readings.eagleBank = this.bird.rotation.x;
    }
    const dusk = Math.min(1, Math.max(0, (metres - 5600) / 4200));
    this.mirageTime.value = time;
    this.daylight.value = 1 - dusk;
    this.materials.RedSand.color.setRGB(0.96 - 0.37 * dusk, 0.88 - 0.56 * dusk, 0.78 - 0.4 * dusk);
    this.materials.DesertScrub.color.setRGB(
      0.81 - 0.41 * dusk,
      0.72 - 0.5 * dusk,
      0.63 - 0.41 * dusk,
    );
    this.materials.RedCentreRock.color.setRGB(
      1 + 0.29 * dusk,
      0.86 - 0.33 * dusk,
      0.72 - 0.49 * dusk,
    );
  }
  sightline(metres: number, camera: Vector3, ahead: CoursePlace) {
    for (const [station, span, forward, right, eye, rise, follow] of views) {
      const delta = Math.abs(metres - station);
      if (delta >= span) continue;
      const p = this.course.place(metres, -1.45, this.p);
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
    camera.x += this.gust;
  }

  report() {
    return this.readings;
  }
  dispose() {
    this.root.clear();
    for (const m of this.puffs) m.material.dispose();
    for (const item of [
      this.train,
      this.pen,
      this.blades,
      this.bird,
      this.roadkill,
      this.puff,
      ...Object.values(this.materials),
      ...this.textures,
    ])
      item.dispose();
  }
}
