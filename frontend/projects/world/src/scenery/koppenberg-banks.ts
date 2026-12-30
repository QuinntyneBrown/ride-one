import { roadView } from './road-view';
import { mix, positionWorld, texture, uv, vertexColor } from 'three/tsl';
import {
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  MeshStandardNodeMaterial,
  MirroredRepeatWrapping,
  Object3D,
  PlaneGeometry,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import { SteengatLandmarks } from './koppenberg-landmarks';
import { canvasTexture } from './world-kit';
import type { Course, CoursePlace } from './course';

const position = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
const views = [
  [80, -1.17, 1.284, 0.093],
  [1060, -0.691, 1.18, 0.042],
  [2390, -0.465, 1.013, -0.256],
  [3740, 0.38, 1.43, -0.122],
  [4900, 0.823, 1.59, -0.114],
  [5320, -0.592, 1.25, 0.355],
] as const;
const CROWDS = [
  [985, 1145],
  [2230, 2455],
  [3490, 3940],
  [4810, 4873],
  [4944, 5010],
] as const;
const FLAGS = [
  1015, 1075, 1100, 2245, 2295, 2340, 2399, 2410, 2433, 3515, 3573, 3628, 3695, 3749, 3754, 3762,
  3774, 3781, 3800, 3835, 3880, 4825, 4870, 4958,
];
const inCrowd = (station: number) =>
  CROWDS.some(([start, end]) => station >= start && station <= end);
const tints = [0xfff6ef, 0xc1d6b1, 0xbad9fa, 0xfbdbb1, 0xe4fff9, 0xead7ff].map(
  (rgb) => new Color(rgb),
);
const smooth = (value: number) => {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
};
const bank = (metres: number, lane: number) => {
  const height = smooth((Math.abs(lane) - 1.57) / (5 - 1.57)) * (2 + 0.74 * Math.sin(metres / 35));
  return -0.17 + height * smooth((metres - 930) / 170) * smooth((5170 - metres) / 200);
};

/** All waving fabric shares one deforming mesh. Spectators have eight silhouettes in eight draw calls. */
export class KoppenbergBanks {
  readonly root = new Group();
  private readonly landmarks: SteengatLandmarks;
  private readonly stones = new MeshStandardNodeMaterial({
    side: DoubleSide,
    roughness: 0.38,
    metalness: 0.11,
  });
  private readonly trees = new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.4 });
  private readonly field = new MeshBasicNodeMaterial({ side: DoubleSide });
  private readonly lanes = new MeshBasicNodeMaterial({ side: DoubleSide });
  readonly materials = {
    KoppenbergSetts: this.stones,
    KoppenbergTrees: this.trees,
    MeldenFields: this.field,
    ConcreteLanes: this.lanes,
  };
  private readonly flagCloth = new PlaneGeometry(1.342, 1, 10, 2);
  private readonly flagInk = new MeshBasicMaterial({ side: DoubleSide });
  private readonly flags = new InstancedMesh(this.flagCloth, this.flagInk, FLAGS.length);
  private readonly fanInk = new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.43 });
  private readonly fans: InstancedMesh<PlaneGeometry, MeshBasicMaterial>[] = [];
  private readonly mistMap = canvasTexture(256, 64, (ctx) => {
    for (let i = 0; i < 7; i++) {
      const x = 25 + i * 33,
        y = 34 + 6 * Math.sin(i * 2);
      const g = ctx.createRadialGradient(x, y, 1, x, y, 28);
      g.addColorStop(0, 'rgba(222,227,221,.67)');
      g.addColorStop(1, 'rgba(222,227,221,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - 29, y - 29, 58, 58);
    }
  });
  private readonly vapor = new MeshBasicMaterial({
    map: this.mistMap,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    opacity: 0.44,
  });
  private readonly veil = new PlaneGeometry(320, 38);
  private readonly banks = Array.from({ length: 3 }, () => new Mesh(this.veil, this.vapor));
  private readonly sample = position();
  private readonly origin = position();
  private readonly pose = new Object3D();
  private readonly drawn = {
    lionFold: null as number | null,
    spectatorLean: null as number | null,
    valleyMistOffset: 0,
  };
  static async load(course: Course) {
    const loader = new TextureLoader();
    const results = await Promise.allSettled(
      ['setts', 'trees', 'lion', 'fans', 'bank'].map((name) =>
        loader.loadAsync('courses/koppenberg-' + name + '.webp'),
      ),
    );
    const images: Texture[] = [];
    for (const res of results) if (res.status === 'fulfilled') images.push(res.value);
    const failure = results.find((r) => r.status === 'rejected');
    if (failure) {
      for (const image of images) image.dispose();
      throw failure.reason;
    }
    return new KoppenbergBanks(course, images);
  }
  private constructor(
    private readonly course: Course,
    private readonly images: Texture[],
  ) {
    this.landmarks = new SteengatLandmarks(course, bank);
    this.root.add(this.landmarks.root);
    const [setts, trees, lion, fans, verge] = images as [
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
    ];
    for (const t of images) t.colorSpace = SRGBColorSpace;
    setts.wrapS = setts.wrapT = MirroredRepeatWrapping;
    setts.anisotropy = 6;
    verge.wrapS = verge.wrapT = MirroredRepeatWrapping;
    verge.anisotropy = 4;
    const fieldDetail = texture(verge, positionWorld.xz.mul(0.34)).rgb;
    this.field.colorNode = mix(
      fieldDetail.mul(vertexColor().rgb.mul(1.1).add(0.42)),
      vertexColor().rgb,
      0.32,
    );
    const aggregate = texture(setts, positionWorld.xz.mul(4.5)).r;
    this.lanes.colorNode = vertexColor().rgb.mul(aggregate.mul(0.85).add(0.77));
    // Follow the curves in the Blender UVs. The same stones run lengthwise
    // in the gutters. Warmer, rougher edges frame a wet crown.
    const stone = texture(setts, uv()).rgb;
    const wash = vertexColor().rgb;
    this.stones.colorNode = stone.mul(wash.mul(1.11).add(0.36));
    this.stones.roughnessNode = stone.r.mul(-0.31).add(0.595).sub(wash.b.mul(0.472));
    trees.flipY = false;
    this.trees.map = trees;
    this.trees.color.setHex(0xbed596);
    this.flagInk.map = lion;
    // Pivot at the hoist. The free edge hangs towards the road.
    this.flagCloth.translate(0.671, 0, 0);
    this.fanInk.map = fans;
    this.flags.frustumCulled = false;
    this.root.add(this.flags, ...this.banks);
    for (let variant = 0; variant < 8; variant++) {
      const geometry = new PlaneGeometry(1, 1);
      geometry.translate(0, 0.5, 0);
      const uv = geometry.getAttribute('uv');
      for (let i = 0; i < uv.count; i++)
        uv.setXY(i, ((variant % 4) + uv.getX(i)) / 4, (Math.floor(variant / 4) + uv.getY(i)) / 2);
      const crowd = new InstancedMesh(geometry, this.fanInk, 64);
      crowd.frustumCulled = false;
      crowd.setColorAt(0, tints[0]!);
      this.fans.push(crowd);
      this.root.add(crowd);
    }
  }
  update(metres: number, time: number) {
    this.landmarks.update(metres, time);
    const pos = this.flagCloth.getAttribute('position');
    const uv = this.flagCloth.getAttribute('uv');
    for (let i = 0; i < pos.count; i++) {
      const u = uv.getX(i);
      pos.setZ(i, u * (0.17 * Math.sin(time * 3.1 + u * 7) + 0.08 * Math.sin(time * 5.2 + u * 13)));
    }
    pos.needsUpdate = true;
    let count = 0;
    for (let i = 0; i < FLAGS.length; i++) {
      const station = FLAGS[i]!;
      if (station < metres - 20 || station > metres + 170) continue;
      const side = i % 2 ? 1 : -1,
        lane = side * 3.0;
      const p = this.course.place(station, lane, this.sample);
      this.pose.position.set(p.x, p.y + bank(station, lane) + 2.65, p.z);
      this.pose.rotation.set(
        0,
        p.heading + (side > 0 ? Math.PI : 0) + 0.38 * Math.sin(i * 4.55),
        0.075,
        'YXZ',
      );
      this.pose.scale.set(1, 1, 1);
      this.pose.updateMatrix();
      this.flags.setMatrixAt(count++, this.pose.matrix);
    }
    this.flags.count = count;
    this.flags.instanceMatrix.needsUpdate = true;
    this.drawn.lionFold = count ? pos.getZ(pos.count - 1) : null;
    this.drawn.spectatorLean = null;
    const spacing = 1.64;
    const start = Math.floor((metres - 17) / spacing);
    for (let variant = 0; variant < 8; variant++) {
      const crowd = this.fans[variant]!;
      let shown = 0;
      // Permute a block of eight visitors at once. Swap sides for the
      // second row, so the people behind the front pair have different
      // silhouettes. At most 13 blocks per side and row fit in view.
      for (const side of [-1, 1]) {
        for (let row = 0; row < 2; row++) {
          for (let block = Math.floor(start / 8); block < Math.floor(start / 8) + 13; block++) {
            const turn = 5 * block + side * 2 + row * 4;
            const column = (((variant + turn) % 8) + 8) % 8;
            const index = block * 8 + column;
            const seed = index * 2.39 + side * 1.4 + row;
            const station = (index + row * 0.45) * spacing + 0.284 * Math.sin(seed);
            if (!inCrowd(station) || (row && (station < 2220 || station > 3960))) continue;
            if (
              (side > 0 && Math.abs(station - 1077) < 20) ||
              (side < 0 && (Math.abs(station - 1068) < 2.5 || Math.abs(station - 2395) < 1.44)) ||
              (side > 0 && Math.abs(station - 3745) < 1.67)
            )
              continue;
            const lane = side * (3.11 + row * 1.17 + 0.293 * Math.sin(index * 0.73 + side));
            const p = this.course.place(station, lane, this.sample);
            const lean = 0.072 + 0.036 * Math.sin(time * 2.27 + index * 0.94);
            this.pose.position.set(p.x, p.y + bank(station, lane) - 0.175, p.z);
            // All eight photos look toward the right. Face the race from
            // the opposite bank by turning the double-sided mesh around.
            this.pose.rotation.set(
              0,
              p.heading - side * 0.367 + (side > 0 ? Math.PI : 0),
              -lean,
              'YXZ',
            );
            const size = 1.856 + 0.114 * Math.sin(index * 1.77 + variant);
            this.pose.scale.set(size, size, 1);
            this.pose.updateMatrix();
            crowd.setColorAt(
              shown,
              tints[Math.abs(Math.round(47 * Math.sin(seed))) % tints.length]!,
            );
            crowd.setMatrixAt(shown++, this.pose.matrix);
            if (this.drawn.spectatorLean === null) this.drawn.spectatorLean = -lean;
          }
        }
      }
      crowd.instanceColor!.needsUpdate = true;
      crowd.count = shown;
      crowd.instanceMatrix.needsUpdate = true;
    }
    for (let i = 0; i < this.banks.length; i++) {
      const veil = this.banks[i]!;
      const d = metres + 200 + i * 220;
      const p = this.course.place(d, -50 - i * 35, this.sample);
      veil.position.set(p.x, p.y + 7 + i * 4, p.z + 8 * Math.sin(time * 0.11 + i));
      veil.rotation.y = p.heading;
    }
    this.drawn.valleyMistOffset = this.banks[0]!.position.z;
  }
  frameView(metres: number, camera: Vector3, ahead: CoursePlace, reducedMotion: boolean) {
    const p = this.course.place(metres, 0, this.origin);
    const grade = Math.tan(p.pitch),
      x = Math.sin(p.heading),
      z = Math.cos(p.heading);
    // Carry the actual pitch under the wheels through the 22% section.
    camera.set(p.x + 6.18 * x, p.y + 1.739 - 6.18 * grade, p.z + 6.18 * z);
    ahead.x = p.x - 14 * x;
    ahead.y = p.y + 14 * grade + 1.065;
    ahead.z = p.z - 14 * z;
    if (reducedMotion) return;
    // Aim a few metres either side of the line. A church fixed in world
    // space would pull the camera through the crowd as we pass it.
    for (const [station, lane, rise, lift] of views) {
      const gap = Math.abs(metres - station);
      if (gap >= 121) continue;
      const target = this.course.place(metres + 18, lane, this.sample);
      const distance = 5.704 + 0.633 * rise + 0.915 * lift;
      roadView(
        camera,
        ahead,
        p,
        target.x,
        target.z,
        smooth((121 - gap) / 107),
        lift - distance * grade,
        rise + 14 * grade,
        distance,
      );
      break;
    }
  }
  report() {
    return Object.assign(this.drawn, this.landmarks.drawn);
  }
  dispose() {
    this.landmarks.dispose();
    for (const crowd of this.fans) {
      crowd.geometry.dispose();
      crowd.dispose();
    }
    for (const resource of [
      ...this.images,
      this.stones,
      this.field,
      this.lanes,
      this.trees,
      this.flags,
      this.flagCloth,
      this.flagInk,
      this.fanInk,
      this.veil,
      this.vapor,
      this.mistMap,
    ])
      resource.dispose();
    this.root.clear();
  }
}
