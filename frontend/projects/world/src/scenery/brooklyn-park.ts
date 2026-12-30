import { aimAtLandmark } from './road-view';
import {
  BufferAttribute,
  type BufferGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  RepeatWrapping,
  SphereGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mix, positionWorld, sin, texture, uniform, uv, vec2, vec3, vertexColor } from 'three/tsl';
import type { Course, CoursePlace } from './course';

const lap = 6200;
const views = [
  [80, 107, 0, 1.4, 2.08],
  [1240, 1254, -17, 1.3, 2.03],
  [2860, 2904, -25, 10.99, 2.37],
  [4060, 4073, -17, 1.58, 2.09],
  [5130, 5165, -50, 0.4, 3.7],
  [5720, 5746, -40, 1.2, 4.14],
] as const;
const point = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
interface ParkRiderView {
  subject: Mesh<PlaneGeometry, MeshBasicMaterial>;
  index: number;
  station: number;
  lane: number;
  height: number;
  phase: number;
}

// Build each independently moving mesh once. Vertices belonging to one rigid
// part share a colour buffer, a material and a draw call.
function model(parts: [shape: BufferGeometry, tint: number][]) {
  const geometries = parts.map(([shape, tint]) => {
    const count = shape.getAttribute('position').count;
    const c = new Color(tint);
    const paint = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) c.toArray(paint, i * 3);
    return shape.setAttribute('color', new BufferAttribute(paint, 3));
  });
  const joined = mergeGeometries(geometries);
  for (const part of geometries) part.dispose();
  return joined;
}

function pedalBoat() {
  const parts: [BufferGeometry, number][] = [];
  const oval = (x: number, y: number, z: number, w: number, h: number, l: number, c: number) => {
    parts.push([new SphereGeometry(1, 12, 8).scale(w, h, l).translate(x, y, z), c]);
  };
  // Two rounded pontoons, recessed seats, orange life vests and a white deck.
  for (const side of [-1, 1]) {
    oval(side * 0.76, 0.12, 0, 0.37, 0.32, 1.86, 0x479dc2);
    oval(side * 0.82, 0.23, 0, 0.35, 0.18, 1.84, 0x75cff6);
    oval(side * 0.48, 0.44, 0.42, 0.35, 0.55, 0.24, 0x2973ac);
    oval(side * 0.48, 0.73, 0.18, 0.26, 0.43, 0.18, side === 1 ? 0xfc682e : 0x263850);
    oval(side * 0.48, 1.19, 0.14, 0.167, 0.211, 0.176, 0xca8654);
    oval(side * 0.48, 1.32, 0.16, 0.18, 0.13, 0.18, 0x33241f);
    for (const arm of [-1, 1]) {
      oval(side * 0.48 + arm * 0.237, 0.69, 0.024, 0.078, 0.11, 0.23, 0xca8654);
      oval(side * 0.48 + arm * 0.12, 0.48, -0.2, 0.111, 0.13, 0.28, 0x2b3042);
    }
  }
  oval(0, 0.19, 0, 1.06, 0.13, 1.68, 0xddddca);
  oval(0, 0.31, -0.97, 0.96, 0.19, 0.63, 0x5cc4ff);
  return model(parts);
}

function scalePan() {
  const parts: [BufferGeometry, number][] = [
    [new CylinderGeometry(0.39, 0.26, 0.115, 16).translate(0, -0.68, 0), 0xd7bd84],
    [
      new CylinderGeometry(0.203, 0.203, 0.12, 16).rotateX(Math.PI / 2).translate(0, 0.18, 0),
      0xc53325,
    ],
    [
      new CylinderGeometry(0.154, 0.154, 0.14, 16).rotateX(Math.PI / 2).translate(0, 0.18, 0),
      0xf3edd2,
    ],
  ];
  for (const sign of [-1, 1]) {
    parts.push([
      new CylinderGeometry(0.019, 0.019, 0.77, 6)
        .rotateZ(sign * 0.48)
        .translate(sign * 0.175, -0.325, 0),
      0x43342d,
    ]);
    parts.push([new SphereGeometry(0.123, 10, 6).translate(sign * 0.131, -0.546, 0.02), 0xdc4a28]);
  }
  return model(parts);
}

export class BrooklynPark {
  readonly root = new Group();
  readonly materials = {
    BrooklynSigns: new MeshBasicMaterial({ side: DoubleSide }),
    Lullwater: new MeshBasicNodeMaterial({ side: DoubleSide }),
    BrooklynCanopy: new MeshBasicMaterial({
      side: DoubleSide,
      vertexColors: true,
      alphaTest: 0.42,
    }),
    AudubonFacade: new MeshBasicNodeMaterial({ side: DoubleSide, alphaTest: 0.41 }),
    BrooklynLawn: new MeshBasicNodeMaterial({ side: DoubleSide }),
    BrooklynDrive: new MeshBasicNodeMaterial({ side: DoubleSide }),
  };
  private readonly seconds = uniform(0);
  private readonly prop = new MeshBasicMaterial({ vertexColors: true });
  private readonly boat = new Mesh(pedalBoat(), this.prop);
  private readonly pan = new Mesh(scalePan(), this.prop);
  private readonly disc = new Mesh(
    model([[new CylinderGeometry(0.24, 0.21, 0.059, 24), 0xfff9ed]]),
    this.prop,
  );
  private readonly paint = new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.46 });
  private readonly down = new MeshBasicMaterial({
    color: 0xaea69d,
    side: DoubleSide,
    alphaTest: 0.46,
  });
  private readonly actors: ParkRiderView[] = [];
  private readonly tiles: PlaneGeometry[] = [];
  private readonly rider = point();
  private readonly target = point();
  private readonly readings = {
    prospectStation: 0,
    marketTilt: null as number | null,
    discFlight: null as number | null,
    cygnetTravel: null as number | null,
    pedalBoatTravel: null as number | null,
    runnerTravel: null as number | null,
    dogTravel: null as number | null,
    swanTravel: null as number | null,
  };

  static async load(course: Course) {
    const loader = new TextureLoader();
    const results = await Promise.allSettled(
      [
        'prospect-canopy',
        'prospect-boathouse',
        'prospect-actors',
        'prospect-signs',
        'serpentine-grass',
      ].map((key) => loader.loadAsync('courses/' + key + '.webp')),
    );
    const textures = results.flatMap((result) =>
      result.status === 'fulfilled' ? [result.value] : [],
    );
    const error = results.find((result) => result.status === 'rejected');
    if (error) {
      for (const texture of textures) texture.dispose();
      throw error.reason;
    }
    return new BrooklynPark(course, textures);
  }
  private constructor(
    private readonly course: Course,
    private readonly textures: Texture[],
  ) {
    for (const texture of textures) {
      texture.flipY = false;
      texture.colorSpace = SRGBColorSpace;
    }
    this.materials.BrooklynCanopy.map = textures[0]!;
    this.down.map = this.paint.map = textures[2]!;
    this.materials.BrooklynSigns.map = textures[3]!;
    const verge = textures[4]!;
    verge.wrapS = verge.wrapT = RepeatWrapping;
    verge.anisotropy = 4;
    // Project the existing tree mask onto the road and lawn at two scales.
    // The leaf gaps stay anchored to the park as the camera turns.
    const crown = textures[0]!;
    const floor = positionWorld.xz;
    const canopyShadow = texture(crown, floor.mul(0.019).fract()).a;
    const holes = texture(crown, floor.mul(0.063).add(0.47).fract()).a;
    const shade = canopyShadow.mul(holes.mul(0.26).add(0.38)).oneMinus();
    const blades = texture(verge, floor.mul(0.22)).g.mul(2.76).add(0.42);
    this.materials.BrooklynDrive.colorNode = vertexColor().rgb.mul(shade.mul(0.82).add(0.18));
    this.materials.BrooklynLawn.colorNode = vertexColor().rgb.mul(blades).mul(shade);
    const swell = sin(positionWorld.z.mul(0.39).add(this.seconds.mul(0.82)));
    const crests = sin(positionWorld.x.mul(7.1).add(swell.mul(3)).add(this.seconds.mul(1.52)));
    const chop = sin(
      positionWorld.x.mul(12.7).add(positionWorld.z.mul(2.6)).sub(this.seconds.mul(0.69)),
    );
    const ripples = crests.mul(0.59).add(chop.mul(0.41));
    const glint = ripples.smoothstep(0.71, 1).mul(0.39);
    this.materials.Lullwater.colorNode = vertexColor()
      .rgb.mul(ripples.mul(0.16).add(0.84))
      .add(glint);
    // One local facade atlas, used on the building and a tapered plane just
    // above the water. Only the reflected copy picks up the moving ripples.
    const below = positionWorld.y.smoothstep(22.29, 22.87).oneMinus();
    const shift = below.mul(ripples);
    const panel = texture(textures[1]!, uv().add(vec2(shift.mul(0.012), shift.mul(0.032))));
    this.materials.AudubonFacade.colorNode = mix(
      panel.rgb,
      panel.rgb
        .mul(0.47)
        .add(vec3(0.046, 0.103, 0.088))
        .add(glint.mul(0.7)),
      below,
    );
    this.materials.AudubonFacade.opacityNode = panel.a;
    const hook = course.place(4074, -10.48, this.target);
    this.pan.position.set(hook.x, hook.y + 2.22, hook.z);
    this.pan.rotation.y = hook.heading + Math.PI / 2;
    this.root.add(this.boat, this.pan, this.disc);
    for (let id = 0; id < 6; id++) {
      const tile = new PlaneGeometry(1, 1),
        uv = tile.getAttribute('uv');
      for (let n = 0; n < uv.count; n++)
        uv.setXY(n, ((id % 3) + uv.getX(n)) / 3, (Math.floor(id / 3) + 1 - uv.getY(n)) / 2);
      this.tiles.push(tile);
    }
    this.add(0, 107, -4.1, 1.86, 0.48);
    this.add(0, 1256, -4.06, 1.83, 0);
    this.add(1, 1254, -13, 1.38, -0.15);
    this.add(2, 5729, -24.5, 2.21, 0.4);
    this.add(6, 5727, -24.4, 1.31, 0.4);
    this.add(6, 5725.4, -24.5, 1.22, 0.4);
    this.add(2, 5738, -21.6, 1.93, 1.6);
    this.add(2, 5167, -26, 1.92, 0.7);
    this.add(5, 4085, -4.3, 1.89, 0.8);
    for (const station of [104, 880, 1910, 3130, 4010, 5490]) {
      for (let j = 0; j < 4; j++)
        this.add(3 + (j % 2), station + j * 3.68, 1.49 + (j % 2) * 0.83, 1.68, station * 0.01);
    }
  }
  private add(index: number, station: number, lane: number, height: number, phase: number) {
    const subject = new Mesh(
      this.tiles[index === 6 ? 2 : index]!,
      index === 6 ? this.down : this.paint,
    );
    subject.scale.setScalar(height);
    this.actors.push({ subject, index, station, lane, height, phase });
    this.root.add(subject);
  }
  update(metres: number, time: number) {
    const d = ((metres % lap) + lap) % lap;
    this.readings.prospectStation = metres;
    this.readings.runnerTravel = this.readings.dogTravel = this.readings.swanTravel = null;
    // The clock also drives the water shader. It freezes with the actual ride,
    // including the fixed time supplied for reduced motion.
    this.seconds.value = time;
    this.pan.visible = Math.abs(d - 4074) < 130;
    if (this.pan.visible) this.pan.rotation.z = 0.23 * Math.sin(time * 2.4);
    this.readings.marketTilt = this.pan.visible ? this.pan.rotation.z : null;
    this.boat.visible = Math.abs(d - 5160) < 170;
    if (this.boat.visible) {
      const phase = time * 0.096;
      const p = this.course.place(
        5149 + 9 * Math.sin(phase),
        -28 + 6 * Math.cos(phase),
        this.target,
      );
      this.boat.position.set(p.x, 22.1 + 0.03 * Math.sin(time * 1.4), p.z);
      this.boat.rotation.y = p.heading + Math.atan2(6 * Math.sin(phase), 9 * Math.cos(phase));
    }
    this.readings.pedalBoatTravel = this.boat.visible ? this.boat.position.z : null;
    this.disc.visible = Math.abs(d - 1254) < 110;
    if (this.disc.visible) {
      const s = time * 0.59;
      const p = this.course.place(
        1254 + 5 * Math.sin(s) + 1.32,
        -12.5 - 1.7 * Math.cos(s),
        this.target,
      );
      this.disc.position.set(p.x, p.y + 0.77 + 1.34 * Math.cos(s) ** 2, p.z);
      this.disc.rotation.z = 0.22 * Math.sin(s);
    }
    this.readings.discFlight = this.disc.visible ? this.disc.position.z : null;
    this.readings.cygnetTravel = null;
    const rider = this.course.place(metres, 0, this.rider);
    for (const a of this.actors) {
      const gap = Math.abs(d - a.station);
      a.subject.visible = Math.min(gap, lap - gap) < 210;
      if (!a.subject.visible) continue;
      const water = a.index === 2 || a.index === 6;
      const pace = a.index === 1 ? 0.59 : water ? 0.073 : a.index === 5 ? 0.09 : 0.18;
      const phase = time * pace + a.phase;
      const travel = (water ? 4 : a.index >= 3 ? 11 : 5) * Math.sin(phase);
      const p = this.course.place(
        a.station + travel,
        a.index === 1 ? a.lane - 1.7 * Math.cos(phase) : a.lane,
        this.target,
      );
      const foot = water ? 22.1 : p.y + (a.index === 1 ? -0.15 : 0.056);
      const bob = a.index <= 1 ? 0.055 * Math.abs(Math.sin(time * 7 + a.phase)) : 0;
      a.subject.position.set(p.x, foot + (water ? 0.19 : 0.48) * a.height + bob, p.z);
      a.subject.rotation.y = Math.atan2(rider.x - p.x, rider.z - p.z);
      if (a.index === 0) this.readings.runnerTravel = a.subject.position.x;
      if (a.index === 1) this.readings.dogTravel = a.subject.position.x;
      if (a.index === 2) this.readings.swanTravel = a.subject.position.x;
      if (a.index === 6) this.readings.cygnetTravel = a.subject.position.x;
    }
  }
  sightline(metres: number, camera: Vector3, ahead: CoursePlace) {
    const d = ((metres % lap) + lap) % lap;
    for (const [at, to, lane, height, eye] of views) {
      const gap = d - at;
      if (gap <= -72 || gap >= 44) continue;
      const s = Math.min(1, (72 + gap) / 56, (44 - gap) / 44);
      const blend = s * s * (3 - 2 * s);
      // Aim along the approach as the rider passes the subject. A fixed point
      // close to the verge would otherwise swing the camera behind the bike.
      const r = this.course.place(metres, 0, this.rider);
      const t = this.course.place(metres + to - at, lane, this.target);
      aimAtLandmark(camera, ahead, r, t, blend, height, eye, 5, 15);
      return;
    }
  }
  report() {
    return this.readings;
  }
  dispose() {
    this.root.clear();
    for (const item of [
      ...this.tiles,
      this.prop,
      this.boat.geometry,
      this.disc.geometry,
      this.pan.geometry,
      this.paint,
      this.down,
      ...Object.values(this.materials),
      ...this.textures,
    ])
      item.dispose();
  }
}
