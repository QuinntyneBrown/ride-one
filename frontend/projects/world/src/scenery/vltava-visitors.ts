import { PragueModel } from './prague-model';
import { praguePlates } from './prague-plates';
import { procession, excursionBoat, riverSwan, gull, millWheel, tatra } from './prague-actors';
import { roadView } from './road-view';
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
import { positionWorld, sin, texture, uniform, uv, vec2, vec3, vertexColor } from 'three/tsl';
import type { Course, CoursePlace } from './course';
const point = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
// Station, falloff, forward/right components of a travelling sightline, eye, rise and follow.
const views = [
  [80, 61, 25, 4.1, 2.29, 5.55, 9.64],
  [3640, 94, 29, -4.6, 2.81, 4.23, 8.58],
  [6120, 61, 26, -8.5, 2.72, 4.21, 8.32],
  [10514, 47, 18, -0.84, 2.58, 4.95, 8.73],
  [10740, 49, 18, -12, 5.6, 1.42, 8.92],
  [10840, 51, 22, 14, 8.25, 1.15, 10.67],
  [10948, 51, 25, 17, 5.7, 2.03, 9.6],
  [11075, 68, 16, -13, 8.57, -0.56, 9.57],
  [14290, 87, 23, 5.72, 2.48, 2.33, 6.82],
  [16480, 63, 18, -7.81, 2.35, 4.63, 8.21],
  [21180, 93, 29, -12, 2.71, 4.67, 9.96],
] as const;
export class VltavaVisitors {
  readonly root = new Group();
  readonly materials = {
    PragueSetts: new MeshBasicNodeMaterial({ side: DoubleSide }),
    VltavaWater: new MeshBasicNodeMaterial({ side: DoubleSide }),
    BohemianHouses: new MeshBasicMaterial({ side: DoubleSide }),
    SquareArcades: new MeshBasicMaterial({ side: DoubleSide }),
    BohemianStone: new MeshBasicMaterial({ side: DoubleSide }),
    BridgeSaints: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.43 }),
    PragueVisitors: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.42 }),
    GothicBelfry: new MeshBasicMaterial({ side: DoubleSide }),
    GothicTracery: new MeshBasicMaterial({ side: DoubleSide }),
    OldTownHall: new MeshBasicMaterial({ side: DoubleSide }),
    HradcanyRoofs: new MeshBasicNodeMaterial({
      side: DoubleSide,
      transparent: true,
      depthWrite: false,
      fog: false,
    }),
    OrlojFace: new MeshBasicMaterial({ side: DoubleSide }),
  };
  private readonly phase = uniform(0);
  private readonly bubbles = new Group();
  private readonly sphere = new SphereGeometry(1, 14, 10);
  private readonly boat = excursionBoat();
  private readonly swans = Array.from({ length: 5 }, () => riverSwan());
  private readonly gull = new PragueModel(12, 2);
  private readonly apostles = new PragueModel(80, 72, 24);
  private readonly wheel = millWheel();
  private readonly tram = tatra();
  private readonly actors = [
    this.boat,
    ...this.swans,
    this.gull,
    this.apostles,
    this.wheel,
    this.tram,
  ];
  private readonly film = new MeshBasicMaterial({
    color: 0x9bd6ec,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
  });
  private readonly glint = new MeshBasicMaterial({
    color: 0xf4e4df,
    transparent: true,
    opacity: 0.75,
    depthWrite: false,
  });
  private readonly readings = {
    bubbleRise: null as number | null,
    boatTravel: null as number | null,
    swanGlide: null as number | null,
    apostleTurn: null as number | null,
    gullBank: null as number | null,
    millAngle: null as number | null,
    tramTravel: null as number | null,
    pragueStation: 0,
  };
  private readonly p = point();

  static async load(course: Course) {
    const loader = new TextureLoader(),
      rs = await Promise.allSettled(
        [
          'houses',
          'arcades',
          'setts',
          'stone',
          'saints',
          'visitors',
          'orloj',
          'belfry',
          'tracery',
          'hall',
          'roofscape',
        ].map((n) => loader.loadAsync('courses/prague-' + n + '.webp')),
      );
    const textures = rs.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const failed = rs.find((r) => r.status === 'rejected');
    if (failed) {
      for (const t of textures) t.dispose();
      throw failed.reason;
    }
    return new VltavaVisitors(course, textures);
  }
  private constructor(
    private readonly course: Course,
    private readonly textures: Texture[],
  ) {
    for (const t of textures) {
      t.flipY = false;
      t.colorSpace = SRGBColorSpace;
    }
    const [houses, arcades, setts, stone, saints, visitors, clock, belfry, tracery, hall, roofs] =
      textures;
    setts!.wrapS = setts!.wrapT = stone!.wrapS = stone!.wrapT = MirroredRepeatWrapping;
    this.materials.BohemianHouses.map = houses!;
    this.materials.SquareArcades.map = arcades!;
    this.materials.BohemianStone.map = stone!;
    this.materials.BridgeSaints.map = saints!;
    this.materials.PragueVisitors.map = visitors!;
    const plates = praguePlates(clock!);
    this.textures.push(plates);
    this.materials.OrlojFace.map = plates;
    this.materials.GothicBelfry.map = belfry!;
    this.materials.GothicTracery.map = tracery!;
    this.materials.OldTownHall.map = hall!;
    // The distant skyline and the soft shadows on the paving share
    // Prague’s alpha-blended layer. UVs for the radial patch start at U=2.
    const sky = texture(roofs!, uv());
    const isPatch = uv().x.greaterThan(1.5);
    const delta = uv().sub(vec2(2.5, 0.5));
    this.materials.HradcanyRoofs.colorNode = isPatch.select(vec3(0.025, 0.016, 0.031), sky.rgb);
    this.materials.HradcanyRoofs.opacityNode = isPatch.select(
      delta.length().smoothstep(0.11, 0.5).oneMinus().mul(0.71),
      sky.a,
    );
    this.materials.PragueSetts.colorNode = texture(setts!, uv()).rgb.mul(
      vertexColor().rgb.mul(0.51).add(0.58),
    );
    // Distort broad reflections with two slower cross currents before
    // picking out individual glints. Everything stops on the ride clock.
    const x = positionWorld.x,
      z = positionWorld.z;
    const flow = sin(x.mul(0.073).add(z.mul(0.113)).add(this.phase.mul(0.39)));
    const bend = sin(x.mul(0.339).sub(z.mul(0.192)).sub(this.phase.mul(0.247)).add(flow.mul(2.4)));
    const swell = sin(
      x
        .mul(0.219)
        .sub(z.mul(0.78))
        .add(this.phase.mul(1.1))
        .add(bend.mul(3.14))
        .add(flow.mul(2.76)),
    );
    const ripple = sin(
      positionWorld.x
        .mul(1.147)
        .add(positionWorld.z.mul(3.04))
        .add(swell.mul(2.39))
        .sub(this.phase.mul(1.47)),
    );
    const crossing = sin(
      positionWorld.x
        .mul(4.33)
        .sub(positionWorld.z.mul(1.641))
        .add(ripple.mul(1.37))
        .add(this.phase.mul(0.57)),
    );
    const flecks = sin(
      positionWorld.z.mul(10.763).add(positionWorld.x.mul(9.323)).sub(crossing.mul(4.29)),
    );
    const glimmer = ripple
      .add(swell.mul(0.4))
      .add(crossing.mul(0.54))
      .add(flecks.mul(0.47))
      .smoothstep(1.49, 2.36);
    this.materials.VltavaWater.colorNode = vertexColor()
      .rgb.mul(bend.mul(0.118).add(0.914).add(ripple.mul(0.079)).add(swell.mul(0.085)))
      .add(glimmer.mul(0.196));
    const p = this.course.place(3657, 5.3, this.p);
    this.bubbles.position.set(p.x, p.y, p.z);
    for (let i = 0; i < 17; i++) {
      const bubble = new Group(),
        shell = new Mesh(this.sphere, this.film),
        rim = new Mesh(this.sphere, this.glint);
      rim.position.set(-0.37, 0.52, 0.55);
      rim.scale.set(0.18, 0.085, 0.1);
      bubble.add(shell, rim);
      this.bubbles.add(bubble);
    }
    this.root.add(this.bubbles, ...this.actors);
    this.apostles.place(course, 6143, -10.58, 9.99);
    this.apostles.rotation.y -= Math.PI / 2;
    this.wheel.place(course, 11089.74, -39);
    this.wheel.position.y = 185.54;
    this.wheel.rotation.y -= Math.PI / 2;
    this.gull.scale.setScalar(1.46);
  }
  update(metres: number, time: number) {
    const r = this.readings;
    r.pragueStation = metres;
    this.phase.value = time;
    this.bubbles.visible = Math.abs(metres - 3657) < 165;
    this.apostles.visible = Math.abs(metres - 6143) < 145;
    this.wheel.visible = Math.abs(metres - 11089) < 290;
    this.tram.visible = Math.abs(metres - 14290) < 211;
    this.boat.visible = this.gull.visible = Math.abs(metres - 10840) < 375;
    for (const s of this.swans) s.visible = this.boat.visible;
    r.bubbleRise = r.boatTravel = r.swanGlide = r.gullBank = r.millAngle = r.tramTravel = null;
    r.apostleTurn = this.apostles.visible ? procession(this.apostles, time) : null;
    if (this.tram.visible) {
      const d = 14275 + 97 * Math.sin(0.051 * (time - 30) + Math.PI - 0.318);
      this.tram.place(this.course, d, 7.56, 0.041, true);
      r.tramTravel = d;
    }
    if (this.wheel.visible) {
      this.wheel.rotation.z = time * 0.301;
      r.millAngle = this.wheel.rotation.z;
    }
    if (this.bubbles.visible) {
      for (const [i, b] of this.bubbles.children.entries()) {
        const t = (time * 0.18 + i / 17) % 1;
        b.position.set(
          t * 3.46 + Math.sin(i + t * 5) * 0.71,
          0.91 + t * 4.86,
          i * 0.22 + Math.sin(i + t * 4) * 0.46,
        );
        b.scale.setScalar(0.138 + 0.284 * t);
      }
      this.readings.bubbleRise = this.bubbles.children[0]!.position.y;
    }
    if (this.boat.visible) {
      const a = (time - 30) * 0.052;
      const d = 10887 + 28 * Math.sin(a),
        lane = 72 - 20 * Math.cos(a);
      this.boat.place(this.course, d, lane);
      this.boat.position.y = 182.086 + 0.048 * Math.sin(time * 0.91);
      this.boat.rotation.y -= Math.atan2(20 * Math.sin(a), 28 * Math.cos(a));
      this.boat.rotation.x = 0.024 * Math.sin(time * 0.83);
      r.boatTravel = d;
      for (const [i, m] of this.swans.entries()) {
        const b = (time - 30) * 0.082 + i * 0.52;
        m.place(
          this.course,
          10869 + i * 3.58 + 3.7 * Math.sin(b),
          34.51 + (i % 2) * 1.79 - 3.19 * Math.cos(b),
        );
        m.position.y = 182.063 + 0.031 * Math.sin(time * 1.2 + i);
        m.rotation.y -= Math.atan2(3.19 * Math.sin(b), 3.7 * Math.cos(b));
      }
      r.swanGlide = this.swans[0]!.position.z;
      const t = (time - 30) * 0.33;
      this.gull.place(
        this.course,
        10870 + 15 * Math.sin(t),
        33 - 13 * Math.cos(t),
        3.67 + 1.84 * Math.sin(t * 2),
      );
      this.gull.rotation.y -= Math.atan2(13 * Math.sin(t), 15 * Math.cos(t));
      gull(this.gull, time);
      r.gullBank = this.gull.rotation.x;
    }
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
    for (const resource of [
      this.sphere,
      this.film,
      this.glint,
      ...this.actors,
      ...this.textures,
      ...Object.values(this.materials),
    ])
      resource.dispose();
  }
}
