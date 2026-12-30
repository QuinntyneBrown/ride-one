import { roadView } from './road-view';
import {
  BoxGeometry,
  BufferGeometry,
  DoubleSide,
  DynamicDrawUsage,
  InstancedMesh,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshLambertNodeMaterial,
  PlaneGeometry,
  RepeatWrapping,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
  type Texture,
} from 'three/webgpu';
import { attribute, color, mix, positionWorld, sin, texture, uniform, vec2 } from 'three/tsl';
import type { Course, CoursePlace } from './course';

const point = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
const bump = (x: number, center: number, width: number) => Math.exp(-(((x - center) / width) ** 2));
const base = (x: number) =>
  92 +
  0.13 * x +
  26 * Math.sin(x / 328) +
  16 * Math.sin(x / 171) -
  182 * bump(x, 105, 250) -
  176 * bump(x, 2530, 215) -
  141 * bump(x, 5420, 200);
const lip = (x: number) => {
  // The breaker strip only covers the ramp and the beach at Birling Gap.
  const b = base(x);
  const spur = bump(x, 5450, 49);
  const edge =
    b -
    (48 + 23 * Math.sin(((x - 1733) * Math.PI) / 325) + 4 * Math.sin(x / 27)) * (1 - spur) -
    8.8 * spur;
  const blend = ease((x - 5456) / 38) * (1 - ease((x - 5560) / 270));
  return Math.min(
    b - 8.7,
    edge + (653 + 0.074 * (x - 5494) + 6 * Math.sin((x - 5494) / 29) - edge) * blend,
  );
};
function ease(value: number) {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
}
// Centre, half-length, turn towards the left, extra camera height and
// vertical rise at 14 metres. Keep the eye on an arc around the rider.
const views = [
  [100, 74, 0.126, 0.89, 1.23],
  [164, 40, -0.35, 0.8, 0.42],
  [930, 97, 0.92, 3.63, -3.75],
  [954, 65, 1.48, 3.87, -4.11],
  [2550, 106, -0.6, 2.18, -2.48],
  [5426, 72, 0.08, 1.4, -0.11],
  [5456, 46, -0.59, 3.25, -2.81],
  [5495, 44, -1.04, 2.26, -2.11],
  [6290, 76, -0.149, 0.29, 0.99],
  [6386, 83, -1.14, 6.01, -7.88],
  [7852, 82, -0.36, 0.65, 0.41],
  [9622, 95, -0.473, 0.86, 0.24],
  [10514, 97, -0.48, 1.07, -0.23],
  [11939, 160, -0.61, 1.19, 0.44],
] as const;
export class SevenSistersDowns {
  readonly root = new Group();
  readonly materials = {
    DownlandRoad: new MeshLambertNodeMaterial({ side: DoubleSide }),
    DownsTurf: new MeshLambertNodeMaterial({ side: DoubleSide }),
    CuckmereScarps: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.4, fog: false }),
    ChalkScarps: new MeshBasicMaterial({ side: DoubleSide }),
    FlintShingle: new MeshBasicMaterial({ side: DoubleSide }),
    ChannelWater: new MeshLambertNodeMaterial({ side: DoubleSide }),
    CuckmereRiver: new MeshLambertNodeMaterial({ side: DoubleSide }),
    DownlandGorse: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.46 }),
    CoastguardWhitewash: new MeshBasicMaterial({ side: DoubleSide }),
    FlintRoofs: new MeshBasicMaterial({ side: DoubleSide }),
    SussexFlint: new MeshBasicMaterial({ side: DoubleSide }),
    BelleToutGlass: new MeshBasicMaterial({ side: DoubleSide }),
    DownsWaymarks: new MeshBasicMaterial({ side: DoubleSide }),
  };
  private readonly second = uniform(0);
  private readonly actors: Group[] = [];
  private readonly batches: {
    mesh: InstancedMesh;
    parts: { owner: Group; part: Mesh<BufferGeometry, MeshLambertMaterial> }[];
  }[] = [];
  private readonly ball = new SphereGeometry(1, 12, 8);
  private readonly box = new BoxGeometry();
  private readonly feathers = new BufferGeometry();
  private readonly paints = new Map<number, MeshLambertMaterial>();
  private readonly sheep: { group: Group; neck: Group; station: number }[] = [];
  private readonly gulls: { group: Group; wings: Group[]; station: number }[] = [];
  private readonly surf: { mesh: Mesh<PlaneGeometry, MeshBasicMaterial>; x: number }[] = [];
  private readonly foam = new MeshBasicMaterial({
    color: 0xe1e7d9,
    side: DoubleSide,
    transparent: true,
    opacity: 0.81,
    depthWrite: false,
  });
  private readonly p = point();
  private readonly shoulder = new Vector3();
  private readonly elbow = new Vector3();
  private readonly hand = new Vector3();
  private readonly direction = new Vector3();
  private readonly axis = new Vector3(0, 0, 1);
  private readonly paddlers: {
    boat: Group;
    torso: Group;
    paddle: Group;
    arms: { side: number; upper: Mesh; lower: Mesh }[];
  }[] = [];
  private readonly state = {
    paddleStroke: null as number | null,
    sheepNeck: null as number | null,
    gullWing: null as number | null,
    surfCrest: null as number | null,
  };
  static async load(course: Course) {
    const loader = new TextureLoader();
    const names = [
      'fishhill-tarmac',
      'sevensisters-turf',
      'sevensisters-chalk',
      'sevensisters-shingle',
      'sevensisters-gorse',
      'sevensisters-whitewash',
      'sevensisters-slates',
      'sevensisters-flint',
      'sevensisters-lantern',
      'sevensisters-waymarks',
      'isleofman-sea',
      'sevensisters-headlands',
    ];
    const results = await Promise.allSettled(
      names.map((n) => loader.loadAsync('courses/' + n + '.webp')),
    );
    const maps = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const failure = results.find((r) => r.status === 'rejected');
    if (failure) {
      for (const m of maps) m.dispose();
      throw failure.reason;
    }
    return new SevenSistersDowns(course, maps);
  }
  private constructor(
    private readonly course: Course,
    private readonly maps: Texture[],
  ) {
    for (const m of maps) {
      m.colorSpace = SRGBColorSpace;
      m.flipY = false;
    }
    for (const i of [0, 1, 2, 3, 6, 7, 10]) {
      const t = maps[i]!;
      t.wrapS = t.wrapT = RepeatWrapping;
      t.anisotropy = 4;
    }
    this.materials.DownlandRoad.colorNode = texture(maps[0]!, positionWorld.xz.div(4)).rgb;
    this.materials.DownsTurf.colorNode = attribute('color', 'vec3').mul(
      texture(maps[1]!, positionWorld.xz.div(4.8)).rgb.mul(1.35).add(0.58),
    );
    const surfaces = [
      this.materials.ChalkScarps,
      this.materials.FlintShingle,
      this.materials.DownlandGorse,
      this.materials.CoastguardWhitewash,
      this.materials.FlintRoofs,
      this.materials.SussexFlint,
      this.materials.BelleToutGlass,
      this.materials.DownsWaymarks,
    ];
    surfaces.forEach((m, i) => {
      m.map = maps[i + 2]!;
    });
    this.materials.CuckmereScarps.map = maps[11]!;
    const wind = sin(
      positionWorld.x.mul(0.33).add(positionWorld.z.mul(0.45)).add(this.second.mul(0.73)),
    );
    const ripples = vec2(wind.mul(0.008), this.second.mul(0.0008));
    // Two non-aligned swells break up texture repeats at the horizon.
    const swell = vec2(
      positionWorld.x.add(positionWorld.z.mul(0.67)),
      positionWorld.z.sub(positionWorld.x.mul(0.29)),
    );
    const wave = texture(maps[10]!, positionWorld.xz.div(vec2(27, 37)).add(ripples)).rgb.mul(
      texture(maps[10]!, swell.div(vec2(43, 21)).sub(ripples)).rgb,
    );
    this.materials.ChannelWater.colorNode = mix(color(0x438a9b), wave, 0.48);
    this.materials.CuckmereRiver.colorNode = mix(color(0x4a8187), wave, 0.43);
    this.feathers.setAttribute(
      'position',
      new Float32BufferAttribute(
        [
          0, 0, -0.12, 0.28, 0.09, -0.13, 0.76, 0.045, 0.09, 0, 0, -0.12, 0.76, 0.045, 0.09, 0.25,
          0.015, 0.15, 0, 0, -0.12, 0.25, 0.015, 0.15, 0, 0, 0.12,
        ],
        3,
      ),
    );
    this.feathers.computeVertexNormals();
    for (let i = 0; i < 16; i++) this.makeSheep(i);
    for (let i = 0; i < 11; i++) this.makeGull(i);
    for (let i = 0; i < 26; i++) this.makeBreaker(5359 + i * 8.1);
    for (let i = 0; i < 3; i++) this.makeKayak(i);
    this.batchActors(this.actors);
    this.update(0, 0);
  }
  private paint(c: number) {
    let m = this.paints.get(c);
    if (!m) {
      m = new MeshLambertMaterial({ color: c, side: DoubleSide });
      this.paints.set(c, m);
    }
    return m;
  }
  private shape(
    g: Group,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    geometry: BufferGeometry = this.ball,
  ) {
    const m = new Mesh(geometry, this.paint(c));
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    g.add(m);
    return m;
  }
  // Keep the position hierarchy (including the articulated arms) off the
  // scene graph. One instance buffer per shape draws all visible animals
  // and paddlers, instead of submitting a mesh for every joint.
  private batchActors(actors: Group[]) {
    const pieces = new Map<
      BufferGeometry,
      { owner: Group; part: Mesh<BufferGeometry, MeshLambertMaterial> }[]
    >();
    for (const owner of actors) {
      owner.traverse((part) => {
        if (!(part instanceof Mesh) || !(part.material instanceof MeshLambertMaterial)) return;
        const group = pieces.get(part.geometry) ?? [];
        group.push({ owner, part });
        pieces.set(part.geometry, group);
      });
    }
    for (const [geometry, parts] of pieces) {
      const mesh = new InstancedMesh(geometry, this.paint(0xffffff), parts.length);
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.setColorAt(0, parts[0]!.part.material.color);
      mesh.instanceColor!.setUsage(DynamicDrawUsage);
      this.batches.push({ mesh, parts });
      this.root.add(mesh);
    }
  }
  private poseActors() {
    for (const owner of this.actors) if (owner.visible) owner.updateMatrixWorld();
    for (const { mesh, parts } of this.batches) {
      let count = 0;
      for (const { owner, part } of parts) {
        if (!owner.visible) continue;
        mesh.setMatrixAt(count, part.matrixWorld);
        mesh.setColorAt(count++, part.material.color);
      }
      mesh.count = count;
      mesh.visible = count > 0;
      if (!count) continue;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor!.needsUpdate = true;
    }
  }
  private makeKayak(index: number) {
    const deck = [0xe87723, 0xe5c62f, 0x7e3568][index]!;
    const blade = [0x1d292d, 0xe8431b, 0xe9bd2c][index]!;
    const boat = new Group();
    const torso = new Group();
    const paddle = new Group();
    const navy = 0x192934;
    const skin = [0xb66d47, 0xebbd96, 0x8e5944][index]!;
    this.shape(boat, deck, 0, 0.07, 0, 0.397, 0.218, 1.58);
    for (const end of [-1, 1]) {
      const bow = this.shape(boat, deck, 0, 0.133, end * 1.06, 0.265, 0.134, 0.679);
      bow.rotation.x = -end * 0.218;
    }
    this.shape(boat, navy, 0, 0.236, 0.03, 0.265, 0.085, 0.585);
    this.shape(boat, navy, 0, 0.282, -0.269, 0.19, 0.081, 0.37);
    boat.add(torso);
    torso.position.set(0, 0.247, 0.1);
    this.shape(torso, navy, 0, 0.213, 0, 0.197, 0.312, 0.15);
    this.shape(torso, index === 0 ? 0xe1311a : 0x1f5c9b, 0, 0.26, 0, 0.242, 0.251, 0.186);
    this.shape(torso, skin, 0, 0.635, -0.021, 0.123, 0.144, 0.115);
    this.shape(torso, 0xf5f0d6, 0, 0.716, -0.029, 0.142, 0.097, 0.146);
    paddle.position.set(0, 0.326, -0.368);
    torso.add(paddle);
    this.shape(paddle, 0xb0bbc0, 0, 0, 0, 1.92, 0.029, 0.029, this.box);
    for (const s of [-1, 1]) {
      // The two short ripples run aft from the waterline.
      this.shape(boat, 0x97c5bf, s * 0.62, 0.043, 1.63, 0.047, 0.012, 1.47).rotation.y = s * 0.285;
      this.shape(boat, 0x82ada6, s * 0.87, 0.047, 2.92, 0.035, 0.014, 0.76).rotation.y = s * 0.38;
      this.shape(paddle, navy, s * 0.353, 0, 0, 0.27, 0.038, 0.038, this.box);
      this.shape(paddle, blade, s * 0.99, 0, 0, 0.244, 0.021, 0.09).rotation.x = 0.66;
      this.shape(paddle, skin, s * 0.356, 0, 0, 0.047, 0.049, 0.044);
    }
    const arms = [-1, 1].map((s) => ({
      side: s,
      upper: this.shape(torso, navy, 0, 0, 0, 0.064, 0.064, 0.179),
      lower: this.shape(torso, skin, 0, 0, 0, 0.048, 0.048, 0.187),
    }));
    this.actors.push(boat);
    this.paddlers.push({ boat, torso, paddle, arms });
  }
  private paddleBoats(metres: number, time: number) {
    this.state.paddleStroke = null;
    this.paddlers.forEach(({ boat, torso, paddle, arms }, i) => {
      boat.visible = Math.abs(metres - 949) < 212;
      if (!boat.visible) return;
      // Follow a circulating group on the meander, below the bridge rail.
      // Tangents on the winding centreline include the downstream drift.
      const a = time * 0.116 + (i * Math.PI * 2) / 3;
      const y = 234 + 8.6 * Math.cos(a);
      const x =
        949 - 11 * Math.sin((y - 211) / 24) + 17 * Math.sin((y - 211) / 54) + 6.9 * Math.sin(a);
      const dy = -8.6 * Math.sin(a);
      const dx =
        dy * ((-11 / 24) * Math.cos((y - 211) / 24) + (17 / 54) * Math.cos((y - 211) / 54)) +
        6.9 * Math.cos(a);
      const stroke = time * 2.76 + i * 2.19;
      boat.position.set(x, 5.684 + 0.021 * Math.sin(stroke), -y);
      boat.rotation.y = -Math.atan2(dx, dy);
      boat.rotation.z = 0.036 * Math.sin(stroke);
      torso.rotation.y = 0.38 * Math.cos(stroke);
      const angle = 0.591 * Math.sin(stroke);
      paddle.rotation.z = angle;
      // Pin the hands to the shaft. Flex each elbow outward as the blade
      // is drawn back, sharing the same endpoints between both bones.
      for (const { side, upper, lower } of arms) {
        this.hand
          .set(side * 0.356 * Math.cos(angle), side * 0.356 * Math.sin(angle), 0)
          .add(paddle.position);
        this.shoulder.set(0.181 * side, 0.41, 0);
        this.elbow.lerpVectors(this.hand, this.shoulder, 0.48);
        this.elbow.x += side * 0.12;
        this.elbow.y -= 0.098;
        this.armBetween(upper, this.shoulder, this.elbow);
        this.armBetween(lower, this.elbow, this.hand);
      }
      if (i === 0) this.state.paddleStroke = paddle.rotation.z;
    });
  }
  private armBetween(bone: Mesh, start: Vector3, end: Vector3) {
    bone.position.lerpVectors(start, end, 0.5);
    bone.scale.z = start.distanceTo(end) * 0.59;
    bone.quaternion.setFromUnitVectors(
      this.axis,
      this.direction.subVectors(end, start).normalize(),
    );
  }
  private makeSheep(i: number) {
    const home = i < 7 ? 930 : i < 11 ? 2550 : 9610;
    const station = home + (home === 930 ? 78 : 7) + (i % 6) * 3.6;
    const p = this.course.place(station, -6.8 - (i % 4) * 0.93, this.p);
    const group = new Group(),
      neck = new Group();
    group.position.set(p.x, p.y - 0.246, p.z);
    group.rotation.y = p.heading + (i * 0.76 + 0.7);
    const wool = [0xe0dbc5, 0xf1ead6, 0xd5cbb2][i % 3]!;
    this.shape(group, wool, 0, 0.73, 0, 0.29, 0.31, 0.58);
    this.shape(group, wool, 0, 0.81, 0.35, 0.26, 0.25, 0.27);
    for (const x of [-0.15, 0.15])
      for (const z of [-0.26, 0.3]) {
        this.shape(group, 0xaca58c, x, 0.31, z, 0.064, 0.24, 0.07);
        this.shape(group, 0x514f45, x, 0.105, z, 0.065, 0.07, 0.08);
      }
    neck.position.set(0, 0.79, -0.39);
    group.add(neck);
    this.shape(neck, 0xb6a890, 0, -0.12, -0.16, 0.17, 0.2, 0.23);
    this.shape(neck, 0x605d50, 0, -0.18, -0.34, 0.116, 0.13, 0.14);
    for (const x of [-0.165, 0.165])
      this.shape(neck, 0xb9ac93, x, -0.04, -0.22, 0.113, 0.044, 0.055);
    this.actors.push(group);
    this.sheep.push({ group, neck, station });
  }
  private makeGull(i: number) {
    const station = i < 6 ? 2550 : 5450;
    const group = new Group(),
      wings: Group[] = [];
    this.shape(group, 0xf1f1e7, 0, 0, 0, 0.077, 0.09, 0.22);
    this.shape(group, 0xe7e9df, 0, 0.054, -0.17, 0.065, 0.069, 0.09);
    this.shape(group, 0xe4b32b, 0, 0.044, -0.26, 0.036, 0.026, 0.057);
    for (const side of [-1, 1]) {
      const wing = new Group();
      // Reflect along two axes to keep a positive determinant on the
      // instanced wing. Both halves have a slightly swept leading edge.
      wing.scale.set(side, 1, side);
      group.add(wing);
      wings.push(wing);
      this.shape(wing, 0xdde0de, 0, 0, 0, 1, 1, 1, this.feathers);
      this.shape(wing, 0x1b2024, 0.59, 0.05, 0.042, 0.25, 0.55, 0.28, this.feathers);
    }
    group.scale.setScalar(1.3);
    this.actors.push(group);
    this.gulls.push({ group, wings, station });
  }
  private makeBreaker(x: number) {
    const mesh = new Mesh(new PlaneGeometry(16, 1.4, 12, 1), this.foam);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.26, -lip(x) + 22);
    this.root.add(mesh);
    this.surf.push({ mesh, x });
  }
  update(metres: number, time: number) {
    this.second.value = time;
    this.paddleBoats(metres, time);
    this.state.sheepNeck = this.state.gullWing = this.state.surfCrest = null;
    this.sheep.forEach(({ group, neck, station }, i) => {
      group.visible = Math.abs(metres - station) < 190;
      if (!group.visible) return;
      neck.rotation.x = -0.69 + 0.49 * Math.sin(time * 0.83 + i * 1.44);
      if (this.state.sheepNeck === null) this.state.sheepNeck = neck.rotation.x;
    });
    this.gulls.forEach(({ group, wings, station }, i) => {
      group.visible = Math.abs(station - metres) < 270;
      if (!group.visible) return;
      const phase = time * (0.23 + i * 0.009) + i * 0.93;
      const x = station + 13 + (i % 5) * 5 + 15 * Math.sin(phase);
      const p = this.course.place(x, 9 + (i % 4) * 3 + 4.2 * Math.cos(phase), this.p);
      group.position.set(p.x, p.y + 3 + (i % 3) * 1.3 + 0.73 * Math.sin(phase), p.z);
      group.rotation.y = p.heading - Math.atan2(-4.2 * Math.sin(phase), 15 * Math.cos(phase));
      group.rotation.z = 0.25 * Math.sin(phase);
      wings.forEach((w, j) => {
        w.rotation.z =
          (j ? 1 : -1) *
          (0.12 +
            (0.11 + 0.43 * ease(0.82 * Math.sin(phase * 2.1) + 0.2)) *
              Math.sin(time * (3.8 + i * 0.1) + i));
      });
      if (this.state.gullWing === null) this.state.gullWing = wings[0]!.rotation.z;
    });
    this.poseActors();
    this.surf.forEach(({ mesh, x }, i) => {
      mesh.visible = Math.abs(metres - 5450) < 350;
      if (!mesh.visible) return;
      const wave = Math.sin(time * 1.13 + i * 0.39);
      mesh.position.z = -lip(x) + 31 + 3.1 * wave;
      const vertices = mesh.geometry.getAttribute('position');
      for (let j = 0; j < vertices.count; j++) {
        const u = vertices.getX(j);
        vertices.setZ(j, 0.18 + 0.23 * wave + 0.14 * Math.sin(u * 0.57 + time * 1.13 + i));
      }
      vertices.needsUpdate = true;
      if (this.state.surfCrest === null) this.state.surfCrest = vertices.getZ(0);
    });
  }
  frameView(metres: number, camera: Vector3, ahead: CoursePlace) {
    const rider = this.course.place(metres, 0, this.p);
    let turn = 0,
      lift = 0,
      rise = 0,
      blend = 0;
    for (const [centre, radius, angle, height, pitch] of views) {
      const gap = Math.abs(centre - metres);
      if (gap >= radius) continue;
      const weight = ease(1 - gap / radius);
      turn += angle * weight;
      lift += height * weight;
      rise += pitch * weight;
      blend += weight;
    }
    if (!blend) return;
    const grade = Math.tan(rider.pitch);
    const h = rider.heading + turn / blend;
    roadView(
      camera,
      ahead,
      rider,
      rider.x - 14 * Math.sin(h),
      rider.z - 14 * Math.cos(h),
      Math.min(1, blend),
      lift / blend - 5.45 * grade,
      rise / blend + 14 * grade,
      5.45,
      'panorama',
    );
  }
  report() {
    return this.state;
  }
  dispose() {
    this.root.clear();
    for (const { mesh } of this.batches) mesh.dispose();
    for (const { mesh } of this.surf) mesh.geometry.dispose();
    for (const m of [
      this.ball,
      this.box,
      this.feathers,
      this.foam,
      ...this.paints.values(),
      ...Object.values(this.materials),
      ...this.maps,
    ])
      m.dispose();
  }
}
