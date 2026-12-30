import { holdsSign, KwaremontSupporters } from './kwaremont-supporters';
import { roadView } from './road-view';
import { mix, positionWorld, texture, uv, vertexColor } from 'three/tsl';
import {
  DoubleSide,
  Group,
  InstancedMesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  MeshStandardNodeMaterial,
  RepeatWrapping,
  Object3D,
  PlaneGeometry,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import { canvasTexture } from './world-kit';
import type { Course, CoursePlace } from './course';

const position = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
// Scene centres are metres along the road. Positive lanes look to the rider's right.
const routeViews = [
  { station: 80, lane: -6.2, rise: 0.7 },
  { station: 12840, lane: 1.8, rise: 0.35 },
  { station: 13560, lane: 1.85, rise: 1.85 },
  { station: 14120, lane: -4.9, rise: 1.05 },
  { station: 14650, lane: 2.4, rise: 0.8 },
  { station: 15280, lane: -5.6, rise: 0.7 },
];

function supporterBanner() {
  return canvasTexture(384, 176, (ctx) => {
    ctx.fillStyle = '#26736a';
    ctx.fillRect(0, 0, 384, 176);
    ctx.fillStyle = '#ece2b7';
    ctx.fillRect(0, 19, 384, 7);
    ctx.fillRect(0, 149, 384, 7);
    ctx.font = 'bold 61px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('KWAREMONT', 192, 90, 363);
  });
}

/** Fabric deformation, a three-deep roadside crowd and the village materials belong to this course. */
export class KwaremontVillage {
  readonly root = new Group();
  private readonly setts = new MeshStandardNodeMaterial({
    side: DoubleSide,
    roughness: 0.43,
    metalness: 0.09,
  });
  private readonly gutters = new MeshBasicNodeMaterial({ side: DoubleSide });
  private readonly fields = new MeshBasicNodeMaterial({ side: DoubleSide });
  private readonly trees = new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.43 });
  private readonly front = new MeshBasicMaterial({ side: DoubleSide });
  private readonly bar = new MeshBasicMaterial({ side: DoubleSide });
  readonly materials = {
    KwaremontSetts: this.setts,
    KwaremontGutters: this.gutters,
    KwaremontFields: this.fields,
    KwaremontTrees: this.trees,
    KwaremontFronts: this.front,
    KwaremontBars: this.bar,
  };
  private readonly supporters: KwaremontSupporters;
  private readonly banner = supporterBanner();
  private readonly fanInk = new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.42 });
  private readonly crowd: InstancedMesh<PlaneGeometry, MeshBasicMaterial>[] = [];
  private readonly flags: InstancedMesh<PlaneGeometry, MeshBasicMaterial>[] = [];
  private readonly pose = new Object3D();
  private readonly sample = position();
  private readonly origin = position();
  private readonly drawn = {
    kwaremontLion: null as number | null,
    clubBanner: null as number | null,
    marqueeFan: null as number | null,
    signLift: null as number | null,
  };

  static async load(course: Course) {
    const keys = [
      'koppenberg-setts',
      'koppenberg-bank',
      'koppenberg-trees',
      'koppenberg-fans',
      'koppenberg-lion',
      'kwaremont-cafes',
      'kwaremont-bar',
    ];
    const loader = new TextureLoader();
    const results = await Promise.allSettled(
      keys.map((key) => loader.loadAsync('courses/' + key + '.webp')),
    );
    const images: Texture[] = [];
    for (const r of results) if (r.status === 'fulfilled') images.push(r.value);
    const failed = results.find((r) => r.status === 'rejected');
    if (failed) {
      images.forEach((image) => image.dispose());
      throw failed.reason;
    }
    return new KwaremontVillage(course, images);
  }

  private constructor(
    private readonly course: Course,
    private readonly images: Texture[],
  ) {
    this.supporters = new KwaremontSupporters(course);
    this.root.add(this.supporters.root);
    const [stones, grass, trees, fans, lion, front, bar] = images as [
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
    ];
    images.forEach((image) => {
      image.colorSpace = SRGBColorSpace;
    });
    for (const tile of [stones, grass]) {
      tile.wrapS = tile.wrapT = RepeatWrapping;
      tile.anisotropy = 4;
    }
    // Mesh UVs turn each row of granite with the road. Finer, world-space
    // variations keep the wheel tracks darker without repeating the wet patches.
    const stone = texture(stones, uv()).rgb;
    const grit = texture(stones, positionWorld.xz.mul(0.084)).r;
    const polished = vertexColor().g;
    this.setts.colorNode = stone.mul(polished.mul(1.22).add(0.52)).mul(grit.add(0.92));
    this.setts.roughnessNode = stone.r.mul(-0.44).add(grit.mul(0.61)).add(0.57).clamp(0.46, 0.8);
    this.gutters.colorNode = vertexColor()
      .rgb.mul(grit.mul(0.39).add(0.88))
      .mul(texture(stones, positionWorld.xz.mul(3.3)).r.mul(1.16).add(0.88));
    this.fields.colorNode = mix(
      texture(grass, positionWorld.xz.mul(0.3)).rgb.mul(vertexColor().rgb.mul(1.6).add(0.28)),
      vertexColor().rgb,
      0.54,
    );
    for (const image of [trees, front, bar]) image.flipY = false;
    this.front.map = front;
    this.bar.map = bar;
    this.trees.map = trees;
    this.fanInk.map = fans;
    for (let v = 0; v < 8; v++) {
      const geometry = new PlaneGeometry(1, 1);
      geometry.translate(0, 0.5, 0);
      const uv = geometry.getAttribute('uv');
      for (let i = 0; i < uv.count; i++)
        uv.setXY(i, ((v % 4) + uv.getX(i)) / 4, (Math.floor(v / 4) + uv.getY(i)) / 2);
      const mesh = new InstancedMesh(geometry, this.fanInk, 132);
      mesh.frustumCulled = false;
      this.root.add(mesh);
      this.crowd.push(mesh);
    }
    for (const [i, map] of [lion, this.banner].entries()) {
      const width = i === 0 ? 1.62 : 2.21;
      const geometry = new PlaneGeometry(width, 0.91, 12, 2);
      geometry.translate(width / 2, 0, 0);
      const mesh = new InstancedMesh(
        geometry,
        new MeshBasicMaterial({ map, side: DoubleSide }),
        24,
      );
      mesh.frustumCulled = false;
      this.root.add(mesh);
      this.flags.push(mesh);
    }
  }

  update(metres: number, time: number) {
    const first = Math.floor((metres - 18) / 2.6);
    this.drawn.signLift = this.supporters.update(metres, time);
    this.drawn.marqueeFan = null;
    for (const mesh of this.crowd) mesh.count = 0;
    for (let n = 0; n < 64; n++) {
      const index = first + n;
      const station = index * 2.6;
      if (station < 13270 || station > 14860) continue;
      const depth = station >= 13880 && station < 14760 ? 3 : 2;
      for (let side = -1; side <= 1; side += 2) {
        for (let row = 0; row < depth; row++) {
          // Draw from both rows of the atlas on each side of the climb.
          // Tie each choice to the seat, so it survives camera movement.
          const v = (3 * index + 2 * Math.floor(index / 6) + 2 * row + (side > 0 ? 5 : 0)) % 8;
          const mesh = this.crowd[v]!;
          const seat = station + 0.72 * row + 0.3 * Math.sin(index * 1.24 + row);
          if (row === 0 && holdsSign(seat, side)) continue;
          // Every third hall has only one floor. In the others a row of
          // supporters stands on the level balcony instead of the sloping verge.
          const hall = Math.round((seat - 13942) / 22);
          const centre = 13942 + hall * 22;
          const upstairs =
            side < 0 &&
            row === 2 &&
            hall >= 0 &&
            hall < 16 &&
            hall % 3 !== 1 &&
            Math.abs(seat - centre) < 9.35;
          const lane = upstairs ? -7.02 : side * (3.9 + row * 0.91 + 0.2 * Math.cos(index * 2.11));
          const p = this.course.place(seat, lane, this.sample);
          const lean =
            side * (0.09 + 0.061 * Math.sin(time * (1.8 + v * 0.14) + index * 0.82 + row * 1.4));
          const floor = upstairs ? this.course.place(centre, 0, this.origin).y + 4.35 : p.y - 0.26;
          this.pose.position.set(p.x, floor, p.z);
          this.pose.rotation.set(
            0,
            p.heading - 0.56 * side + 0.22 * Math.sin(index + row),
            lean,
            'YXZ',
          );
          const h = 1.85 + 0.16 * Math.sin(index * 1.51 + row * 2.87);
          this.pose.scale.set(h, h, 1);
          this.pose.updateMatrix();
          mesh.setMatrixAt(mesh.count++, this.pose.matrix);
          if (this.drawn.marqueeFan === null) this.drawn.marqueeFan = lean;
        }
      }
    }
    for (const mesh of this.crowd) mesh.instanceMatrix.needsUpdate = mesh.count > 0;
    for (let kind = 0; kind < this.flags.length; kind++) {
      const mesh = this.flags[kind]!;
      const pos = mesh.geometry.getAttribute('position'),
        uv = mesh.geometry.getAttribute('uv');
      for (let i = 0; i < pos.count; i++) {
        const u = uv.getX(i);
        pos.setZ(
          i,
          u *
            (0.19 * Math.sin(time * 3.35 + u * 7.7 + kind) + 0.072 * Math.sin(time * 5.2 - u * 11)),
        );
      }
      pos.needsUpdate = true;
      let count = 0;
      const firstPole = Math.floor((metres - 13266 - 18) / 17);
      for (let i = firstPole; i < firstPole + 13; i++) {
        const station = 13266 + i * 17;
        if (station < 13266 || station > 14870 || (i % 3 === 0 ? 1 : 0) !== kind) continue;
        const side = i % 2 ? 1 : -1;
        const p = this.course.place(station, side * 3.84, this.sample);
        this.pose.position.set(p.x, p.y + 2.85, p.z);
        this.pose.rotation.set(0, p.heading - side * 0.46, 0.05 * side);
        this.pose.scale.set(1, 1, 1);
        this.pose.updateMatrix();
        mesh.setMatrixAt(count++, this.pose.matrix);
      }
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
      const fold = count ? pos.getZ(pos.count - 1) : null;
      if (kind === 0) this.drawn.kwaremontLion = fold;
      else this.drawn.clubBanner = fold;
    }
  }

  sightline(metres: number, camera: Vector3, ahead: CoursePlace) {
    const view = routeViews.find((v) => Math.abs(v.station - metres) < 94);
    if (!view) return;
    const fade = Math.min(1, (94 - Math.abs(view.station - metres)) / 78);
    const rider = this.course.place(metres, 0, this.origin);
    // Track a point ahead of the front wheel. A fixed goal swung the camera
    // broadside as the rider passed the farm, the square and the pavilions.
    const goal = this.course.place(metres + 34, view.lane, this.sample);
    const grade = Math.tan(rider.pitch);
    roadView(
      camera,
      ahead,
      rider,
      goal.x,
      goal.z,
      fade * fade * (3 - 2 * fade),
      0.44 - 5.7 * grade,
      view.rise + 14 * grade,
      5.7,
    );
  }
  report() {
    return this.drawn;
  }
  dispose() {
    this.supporters.dispose();
    for (const flag of this.flags) {
      flag.material.dispose();
      flag.geometry.dispose();
      flag.dispose();
    }
    for (const crowd of this.crowd) {
      crowd.geometry.dispose();
      crowd.dispose();
    }
    for (const item of [...this.images, ...Object.values(this.materials), this.banner, this.fanInk])
      item.dispose();
    this.root.clear();
  }
}
