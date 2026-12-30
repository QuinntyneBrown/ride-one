import { roadView } from './road-view';
import {
  positionWorld,
  sin,
  uniform,
  vertexColor,
  vec3,
  fract,
  floor,
  smoothstep,
} from 'three/tsl';
import {
  DoubleSide,
  Group,
  type Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import type { Course, CoursePlace } from './course';
import { Paint, Workshop, red, gold, ink, type Halo } from './merce-figures';
import { Dancer, Dragon, troupe } from './merce-procession';
import { Castell, Sardana, Fountain } from './merce-squares';
import { MerceSparks } from './merce-sparks';

const point = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });

// Angle around the bicycle, height of the sightline, chase distance and lead in metres.
const stations = [2248.3, 2256.8, 2248.6, 2254.1] as const;
const views = [
  [80, 0.018, 3.14, 6.32, 87],
  [2240, -0.032, 2.5, 6.21, 65],
  [4580, 0.323, 2.8, 6.12, 78],
  [6760, 0.117, 3.82, 6.97, 87],
  [9320, -0.412, 4.61, 7.64, 91],
  [12260, 0.327, 4.84, 7.68, 124],
] as const;

function senyera(shop: Workshop, group: Group) {
  const pole = new Paint(),
    cloth = new Paint();
  pole.rod(ink, [0, 0, 0], [0, 6.37, 0], 0.095, 0.047);
  pole.bead(0, 6.39, 0, 0.114, 0.144, 0.114, gold);
  shop.add(group, pole);
  const node = (i: number, j: number): [number, number, number] => [
    i * 0.281,
    -0.217 * j - 0.019 * i + 0.08 * Math.cos(i * 0.56),
    0.232 * Math.sin(i * 0.684),
  ];
  for (let j = 0; j < 9; j++) {
    for (let i = 0; i < 12; i++)
      cloth.face(
        j % 2 ? red : gold,
        node(i, j),
        node(i + 1, j),
        node(i + 1, j + 1),
        node(i, j + 1),
      );
  }
  return shop.add(group, cloth, 0, 6.25, 0, true);
}

// Each district shares a mesh for its lamps and one for their halos.
// The course runs along +X. A quarter turn sets horizontal spans along Z
// and presents every halo to approaching riders.
function streetLights(course: Course, shop: Workshop, d: number, posts: number[], wires: number[]) {
  const root = new Group(),
    paint = new Paint(),
    halos: Halo[] = [];
  root.rotation.y = -Math.PI / 2;
  const p = point();
  function bulb(at: number, lane: number, height: number, r: number, tint: number) {
    course.place(at, lane, p);
    const x = p.z,
      y = p.y + height,
      z = -p.x;
    paint.bead(x, y, z, r, r * 1.16, r, tint);
    halos.push(
      [x, y, z + 0.09, 5.56 * r, 5.17 * r, tint, 0.437],
      [x, y, z + 0.103, r * 2.62, r * 2.41, 0xffffc9, 0.468],
    );
  }
  // Match the twenty-two lights along the curved support in merce.py.
  for (const at of wires) {
    for (let i = -11; i < 11; i++) {
      bulb(
        at,
        (i * 12.7) / 11,
        8.74 - 1.48 * Math.cos((i * 1.55) / 11),
        0.094,
        i % 3 ? 0xffe7ac : 0xffbe66,
      );
    }
  }
  for (const at of posts) {
    const offset = at > 9300 ? 7.42 : at > 6700 ? 18.2 : at > 4520 ? 15.52 : 10.35;
    if (at !== 86) bulb(at, 2.36 - offset, 5.71, 0.185, 0xffe7ac);
    if (at !== 4587 && at < 9300) bulb(at, offset - 2.36, 5.71, 0.185, 0xffe7ac);
  }
  shop.add(root, paint, 0, 0, 0, true);
  shop.halos(root, halos);
  return { d, root };
}

export class MerceFestival {
  readonly root = new Group();
  private readonly fixtures: { d: number; root: Group }[];
  private readonly p = point();
  private readonly shop = new Workshop();
  private readonly mast = new Group();
  private readonly banner: Mesh;
  private readonly procession = new Group();
  private readonly dancers = [
    new Dancer(this.shop, false, false),
    new Dancer(this.shop, false, true),
    new Dancer(this.shop, true, true),
    new Dancer(this.shop, true, false),
  ];
  private readonly dragon = new Dragon(this.shop);
  private readonly devils = troupe(this.shop);
  private readonly castell = new Castell(this.shop);
  private readonly sardana = new Sardana(this.shop);
  private readonly fountain = new Fountain(this.shop);
  private readonly sparks = new MerceSparks(false);
  private readonly fireworks = new MerceSparks(true);
  private readonly phase = uniform(0);
  private readonly drawn = {
    bannerTurn: null as number | null,
    giantTurn: null as number | null,
    maskStep: null as number | null,
    innerEdge: null as number | null,
    jawAngle: null as number | null,
    sparkPhase: null as number | null,
    salute: null as number | null,
    handHeight: null as number | null,
    burstRadius: null as number | null,
    jetHeight: null as number | null,
  };
  readonly materials = {
    GothicFront: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.36, fog: false }),
    LaietanaStone: new MeshBasicMaterial({ side: DoubleSide, fog: false }),
    FestivalAudience: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.43, fog: false }),
    CatalanRoad: new MeshBasicNodeMaterial({ side: DoubleSide }),
  };
  static async load(course: Course) {
    const loader = new TextureLoader();
    const results = await Promise.allSettled(
      ['stone', 'castellers', 'cathedral'].map((n) =>
        loader.loadAsync('courses/merce-' + n + '.webp'),
      ),
    );
    const images = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const failure = results.find((r) => r.status === 'rejected');
    if (failure) {
      for (const image of images) image.dispose();
      throw failure.reason;
    }
    return new MerceFestival(course, images);
  }
  private constructor(
    private readonly course: Course,
    private readonly images: Texture[],
  ) {
    const [stone, people, cathedral] = images as [Texture, Texture, Texture];
    for (const t of images) t.colorSpace = SRGBColorSpace;
    stone.flipY = people.flipY = cathedral.flipY = false;
    this.materials.GothicFront.map = cathedral;
    this.materials.LaietanaStone.map = stone;
    this.materials.FestivalAudience.map = people;

    // Setts receive the warmer paver tint in the Gothic Quarter and civic squares.
    // Vary the bond across rows and keep joints subtle on the riding surface.
    const x = positionWorld.x,
      z = positionWorld.z;
    const row = z.mul(1.64);
    const v = fract(row);
    const u = fract(x.mul(1.07).add(floor(row).mul(0.5)));
    const joint = smoothstep(0, 0.036, u).mul(smoothstep(0, 0.051, v));
    const paver = smoothstep(0.131, 0.194, vertexColor().r);
    const grain = sin(x.mul(118).add(z.mul(71)))
      .mul(sin(z.mul(51.3).sub(x.mul(311))))
      .mul(0.068);
    const texture = joint.sub(1).mul(paver).mul(0.31).add(0.974).add(grain);
    const sodium = sin(x.mul(0.146)).mul(0.5).add(0.5).pow(3);
    const road = vertexColor()
      .rgb.mul(texture)
      .mul(vec3(0.34, 0.31, 0.44).add(vec3(0.72, 0.41, 0.131).mul(sodium)));
    const pool = (distance: number, lane: number, falloff: number) => {
      const lamp = course.place(distance, lane, this.p);
      const dx = x.sub(lamp.x),
        dz = z.sub(lamp.z);
      return dx.mul(dx).add(dz.mul(dz)).mul(-falloff).exp();
    };
    const spot = pool(87, 8, 0.031)
      .add(pool(2249, -10, 0.034))
      .add(pool(2249, 9, 0.034))
      .add(pool(6773, 12, 0.017))
      .add(pool(9325, -7, 0.023));
    this.materials.CatalanRoad.colorNode = road
      .add(vec3(0.177, 0.073, 0.027).mul(spot))
      .add(
        vec3(0.263, 0.093, 0.009)
          .mul(pool(4586, 7, 0.028))
          .mul(this.phase),
      )
      .add(vec3(0.021, 0.125, 0.312).mul(pool(12289, 18, 0.005)))
      .add(vec3(0.208, 0.013, 0.151).mul(pool(12275, 3, 0.015)));

    const lamps = (d: number, posts: number[], wires: number[] = []) =>
      streetLights(course, this.shop, d, posts, wires);
    this.fixtures = [
      lamps(97, [52, 86, 128, 173], [5, 28, 51, 74, 97, 120, 143, 166, 189]),
      lamps(2240, [2222, 2269], [2259]),
      lamps(4580, [4533, 4563, 4587, 4612, 4643], [4605]),
      lamps(6760, [6731, 6810]),
      lamps(9320, [9310, 9359, 9384]),
    ];
    for (const { root } of this.fixtures) this.root.add(root);

    this.banner = senyera(this.shop, this.mast);
    this.site(this.mast, 86.7, -8.7, 0);
    for (const dancer of this.dancers) this.procession.add(dancer.root);
    this.site(this.devils, 4591.12, -11.391, 0.404);
    this.site(this.castell.root, 6774, 12.4, -0.57);
    this.site(this.sardana.root, 9325.8, -7.51, 0.27);
    this.site(this.fountain.root, 12305, 28, -0.57, 0);
    this.dragon.snout.add(this.sparks.mesh);
    this.fountain.root.add(this.fireworks.mesh);
    this.root.add(
      this.mast,
      this.procession,
      this.dragon.root,
      this.devils,
      this.castell.root,
      this.sardana.root,
      this.fountain.root,
    );
  }

  // Three.js uses positive lanes on the right. Blender's offsets are positive on the left.
  private site(group: Group, metres: number, lane: number, angle: number, up = 0.12) {
    const p = this.course.place(metres, lane, this.p);
    group.position.set(p.x, p.y + up, p.z);
    group.rotation.y = p.heading + angle;
  }
  private clearance(group: Group, at: number, radius: number) {
    const middle = this.course.place(at, 0, this.p);
    const offset = Math.hypot(group.position.x - middle.x, group.position.z - middle.z);
    const nearest = offset - radius;
    this.drawn.innerEdge = Math.min(this.drawn.innerEdge ?? nearest, nearest);
  }

  update(metres: number, time: number) {
    const pose = this.drawn;
    for (const { d, root } of this.fixtures) root.visible = Math.abs(d - metres) < 241;
    pose.bannerTurn = null;
    this.mast.visible = metres < 207;
    if (this.mast.visible) {
      this.banner.rotation.y = 0.14 + 0.246 * Math.sin(1.711 * time);
      pose.bannerTurn = this.banner.rotation.y;
    }

    pose.innerEdge = pose.giantTurn = pose.maskStep = null;
    this.procession.visible = Math.abs(metres - 2240) < 224;
    if (this.procession.visible) {
      for (let i = 0; i < this.dancers.length; i++) {
        const dancer = this.dancers[i]!;
        const cycle = 0.732 * time + i * 0.343;
        const turnAngle = Math.sin(time * 0.71 + i * 0.84) * 0.484;
        const progress = stations[i]!;
        this.site(dancer.root, progress, i < 2 ? -10.06 : 9.51, i < 2 ? 0.641 : -0.72);
        const step = dancer.at(cycle, turnAngle);
        if (i === 0) pose.giantTurn = dancer.angle;
        if (i === 2) pose.maskStep = step;
        this.clearance(dancer.root, progress, dancer.radius);
      }
    }
    pose.jawAngle = pose.sparkPhase = null;
    this.phase.value = 0;
    this.dragon.root.visible = this.devils.visible = Math.abs(metres - 4580) < 226;
    if (this.dragon.root.visible) {
      this.site(this.dragon.root, 4584.64, 11.793, -1.681 + 0.122 * Math.sin(time * 1.83));
      this.clearance(this.dragon.root, 4584.64, this.dragon.radius);
      this.dragon.jaw.rotation.x = 0.247 + 0.16 * Math.sin(time * 3.6);
      pose.jawAngle = this.dragon.jaw.rotation.x;
      pose.sparkPhase = this.sparks.at(time);
      this.phase.value = 0.706 + 0.256 * Math.sin(time * 8.2);
    }
    pose.salute = null;
    this.castell.root.visible = Math.abs(metres - 6760) < 233;
    if (this.castell.root.visible) {
      this.castell.arm.rotation.z = 0.579 + 0.478 * Math.sin(2.25 * time);
      pose.salute = this.castell.arm.rotation.z;
    }
    pose.handHeight = null;
    this.sardana.root.visible = Math.abs(metres - 9320) < 207;
    if (this.sardana.root.visible) pose.handHeight = this.sardana.at(time);

    pose.burstRadius = pose.jetHeight = null;
    this.fountain.root.visible = metres > 11835 && metres < 12630;
    if (this.fountain.root.visible) {
      pose.jetHeight = this.fountain.at(time);
      pose.burstRadius = this.fireworks.at(time);
      this.materials.LaietanaStone.color.setRGB(
        0.749 + 0.218 * Math.sin(time * 0.64),
        0.677 + 0.173 * Math.cos(time * 0.73),
        0.894 + 0.104 * Math.sin(time * 0.81),
      );
    } else this.materials.LaietanaStone.color.setRGB(0.45, 0.417, 0.52);
  }

  sightline(metres: number, camera: Vector3, ahead: CoursePlace) {
    // Use the local tangent rather than aiming at a point that can pass behind the camera.
    for (const [station, angle, pitch, distance, lead] of views) {
      const delta = metres - station;
      if (delta <= -lead || delta >= 44) continue;
      const t = Math.min(1, 1 + delta / lead, 1 - delta / 44);
      const p = this.course.place(metres, 0, this.p);
      const bearing = p.heading - angle;
      roadView(
        camera,
        ahead,
        p,
        p.x - 24 * Math.sin(bearing),
        p.z - 24 * Math.cos(bearing),
        t * t * (3 - 2 * t),
        0.26,
        pitch,
        distance,
      );
      break;
    }
  }
  report() {
    return this.drawn;
  }
  dispose() {
    this.root.clear();
    this.shop.dispose();
    this.sparks.dispose();
    this.fireworks.dispose();
    for (const item of [...Object.values(this.materials), ...this.images]) item.dispose();
  }
}
