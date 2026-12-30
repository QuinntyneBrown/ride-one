import { KyotoGarden } from './kyoto-garden';
import { KyotoCrossing } from './kyoto-crossing';
import { KyotoApproach } from './kyoto-approach';
import { roadView } from './road-view';
import { mix, positionWorld, texture, uniform, uv, vec2, vec3, vertexColor } from 'three/tsl';
import {
  CircleGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  MirroredRepeatWrapping,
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
const VIEWS = [
  { station: 80, lane: 7.2, rise: 2.46, lift: 0.36, distance: 6.16 },
  { station: 1540, lane: -9.75, rise: -1.82, lift: 2.02, distance: 5.996 },
  { station: 3280, lane: -2.26, rise: -1.02, lift: 1.07, distance: 5.43 },
  { station: 5420, lane: 1.94, rise: 1.06, lift: 0.36, distance: 5.24 },
  { station: 7460, lane: 6.721, rise: 1.973, lift: 0.327, distance: 5.98 },
  { station: 10040, lane: 9.679, rise: 1.306, lift: 1.381, distance: 6.902 },
];
const mod = (value: number, divisor: number) => ((value % divisor) + divisor) % divisor;
const phases = Float32Array.from({ length: 509 }, (_, i) =>
  mod(Math.sin(i * 78.233 + 4.53) * 43758.5453, 1),
);
const seed = (n: number) => phases[mod(n, phases.length)]!;

/** One transparent spray shared by the branch tips. Paint from the shade
 * upwards so the lighter five-petal flowers catch the light on top. */
function cherrySpray() {
  return canvasTexture(512, 512, (ctx) => {
    const colours = [
      '#b35f78',
      '#db90a9',
      '#f6b6c9',
      '#f6cace',
      '#ffd7de',
      '#fff1e9',
      '#ffefee',
      '#fff6ee',
    ];
    for (let j = 0; j < 34; j++) {
      const a = j * 2.4;
      const r = Math.sqrt((j + 0.5) / 34);
      const x = 256 + Math.cos(a) * 164 * r;
      const y = 249 + Math.sin(a) * 144 * r;
      for (let i = 0; i < 29; i++) {
        const n = i + j * 29;
        const angle = i * 2.41;
        const spread = 0.17 + seed(n + 44) * 0.95;
        const u = x + Math.cos(angle) * spread * 61;
        const v = y + Math.sin(angle) * spread * 70;
        const size = 5.4 + seed(n) * 8;
        const choice = Math.min(7, Math.floor(3.9 * seed(n + 9) + 0.77 + 3 * (v < y ? 1 : 0.24)));
        ctx.fillStyle = colours[choice]!;
        ctx.beginPath();
        for (let petal = 0; petal < 5; petal++) {
          const theta = angle + petal * Math.PI * 0.4;
          const px = u + 0.51 * size * Math.cos(theta),
            py = v + 0.51 * size * Math.sin(theta);
          ctx.moveTo(px, py);
          ctx.ellipse(px, py, size * 0.65, size * 0.414, theta, 0, Math.PI * 2);
        }
        ctx.fill();
        ctx.fillStyle = i % 3 === 0 ? '#ffc882' : '#ca6f8a';
        ctx.beginPath();
        ctx.arc(u, v, size * 0.167, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
}

/** Foliage shadows wrap in both directions. A second, wider sample breaks
 * up the repeat across the paving, water and opposite bank. */
function shadeTile() {
  const result = canvasTexture(512, 512, (ctx) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 512, 512);
    for (let j = 0; j < 26; j++) {
      const x = seed(92 + j) * 512;
      const y = seed(57 + j) * 512;
      for (let i = 0; i < 33; i++) {
        const n = i + j * 33;
        const a = seed(n + 166) * 6.28;
        const u = x + Math.cos(a) * seed(n) * 81;
        const v = y + Math.sin(a) * seed(n) * 94;
        const radius = seed(n + 83) * 25 + 6;
        for (let dx = -512; dx <= 512; dx += 512) {
          for (let dy = -512; dy <= 512; dy += 512) {
            const cx = u + dx,
              cy = v + dy;
            if (cx + radius < 0 || cx - radius > 512 || cy + radius < 0 || cy - radius > 512)
              continue;
            const shade = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
            shade.addColorStop(0, 'rgba(49,42,61,.45)');
            shade.addColorStop(0.6, 'rgba(50,42,65,.28)');
            shade.addColorStop(1, 'rgba(51,42,66,0)');
            ctx.fillStyle = shade;
            ctx.fillRect(cx - radius, cy - radius, 2 * radius, 2 * radius);
          }
        }
      }
    }
  });
  result.wrapS = result.wrapT = MirroredRepeatWrapping;
  return result;
}

export class KyotoHanami {
  readonly root = new Group();
  private readonly garden: KyotoGarden;
  private readonly crossing: KyotoCrossing;
  private readonly approach: KyotoApproach;
  private readonly shade = shadeTile();
  private readonly blooms: Texture;
  private readonly gardens = new MeshBasicNodeMaterial({ side: DoubleSide });
  private readonly path = new MeshBasicNodeMaterial({ side: DoubleSide });
  private readonly coping = new MeshBasicNodeMaterial({ side: DoubleSide });
  private readonly flow = new MeshBasicNodeMaterial({ side: DoubleSide });
  private readonly clock = uniform(0);
  private readonly sakura = new MeshBasicMaterial({ alphaTest: 0.32, side: DoubleSide });
  private readonly shops = new MeshBasicMaterial({ side: DoubleSide });
  private readonly walls = new MeshBasicMaterial({ side: DoubleSide });
  private readonly hills = new MeshBasicNodeMaterial({
    side: DoubleSide,
    fog: false,
    transparent: true,
    depthWrite: false,
  });
  readonly materials = {
    KyotoSakura: this.sakura,
    KyotoShops: this.shops,
    KyotoCanal: this.walls,
    KyotoWater: this.flow,
    KyotoGravel: this.path,
    KyotoGardens: this.gardens,
    CanalCoping: this.coping,
    Higashiyama: this.hills,
  };
  private readonly petalShape = new CircleGeometry(1, 7).scale(0.0355, 0.02, 1);
  private readonly petalInk = new MeshBasicMaterial({ color: 0xf3cbd5, side: DoubleSide });
  private readonly airborne = new InstancedMesh(this.petalShape, this.petalInk, 160);
  private readonly stream = new InstancedMesh(this.petalShape, this.petalInk, 104);
  private readonly visitorInk = new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.44 });
  private readonly groups: InstancedMesh<PlaneGeometry, MeshBasicMaterial>[] = [];
  private readonly transform = new Object3D();
  private readonly sample = position();
  private readonly origin = position();
  private readonly inscription = canvasTexture(160, 480, (ctx) => {
    ctx.fillStyle = '#97968a';
    ctx.fillRect(0, 0, 160, 480);
    ctx.fillStyle = '#343933';
    ctx.font = 'bold 80px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    Array.from('哲学の道').forEach((glyph, i) => ctx.fillText(glyph, 80, 67 + i * 111));
  });
  private readonly marker = new Mesh(
    new PlaneGeometry(0.47, 1.42),
    new MeshBasicMaterial({ map: this.inscription, side: DoubleSide }),
  );
  private readonly drawn = {
    blossomHeight: 0,
    canalPetalStation: 0,
    hanamiStation: null as number | null,
  };

  static async load(course: Course) {
    const loader = new TextureLoader();
    const results = await Promise.allSettled(
      ['sakura', 'shops', 'granite', 'hills', 'hanami', 'reflections'].map((key) =>
        loader.loadAsync('courses/kyoto-' + key + '.webp'),
      ),
    );
    const images: Texture[] = [];
    for (const result of results) if (result.status === 'fulfilled') images.push(result.value);
    const failed = results.find((result) => result.status === 'rejected');
    if (failed) {
      for (const image of images) image.dispose();
      throw failed.reason;
    }
    return new KyotoHanami(course, images);
  }

  private constructor(
    private readonly course: Course,
    private readonly images: Texture[],
  ) {
    this.garden = new KyotoGarden(course);
    this.root.add(this.garden.root);
    this.crossing = new KyotoCrossing(course);
    this.root.add(this.crossing.root);
    this.approach = new KyotoApproach(course);
    this.root.add(this.approach.root);
    const [sakura, shops, stone, hills, people, water] = images as [
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
    ];
    for (const image of images) image.colorSpace = SRGBColorSpace;
    for (const image of [sakura, shops, stone, hills]) image.flipY = false;
    // The left half contains the full distant trees. Near limbs use the spray on the right.
    const petals = cherrySpray();
    this.blooms = canvasTexture(2048, 1024, (ctx) => {
      ctx.drawImage(sakura.image as HTMLImageElement, 0, 0, 1024, 1024);
      ctx.drawImage(petals.image, 1024, 0, 1024, 1024);
    });
    petals.dispose();
    this.blooms.flipY = false;
    this.sakura.map = this.blooms;
    this.shops.map = shops;
    this.walls.map = stone;
    this.hills.colorNode = texture(hills, uv()).rgb;
    const border = uv().x.mul(uv().x.oneMinus()).mul(16).clamp(0, 1);
    const top = uv().y.oneMinus().mul(uv().y).mul(5.4).clamp(0, 1);
    this.hills.opacityNode = border.mul(top).mul(0.58);
    for (const image of [stone, water]) {
      image.wrapS = image.wrapT = MirroredRepeatWrapping;
      image.anisotropy = 4;
    }
    const aggregate = texture(stone, positionWorld.xz.mul(2.45)).r;
    const leaf = texture(this.shade, positionWorld.xz.mul(0.123)).r;
    const canopy = leaf.mul(0.58).add(texture(this.shade, positionWorld.zx.mul(0.062)).r.mul(0.42));
    const dapples = canopy.mul(0.56).add(0.49);
    this.path.colorNode = vertexColor().rgb.mul(aggregate.mul(0.48).add(0.93)).mul(dapples);
    this.coping.colorNode = vertexColor().rgb.mul(aggregate.mul(0.4).add(0.91)).mul(dapples);
    const hillslope = texture(stone, positionWorld.xz.mul(0.081)).r;
    this.gardens.colorNode = vertexColor().rgb.mul(hillslope.mul(0.87).add(0.72)).mul(dapples);
    const drift = vec2(this.clock.mul(0.012), this.clock.mul(0.002));
    const ripples = texture(water, positionWorld.xz.mul(vec2(0.118, 0.26)).add(drift)).rgb;
    const green = vec3(0.044, 0.18, 0.148);
    const wet = mix(green, ripples, 0.38);
    const shimmer = texture(water, positionWorld.zx.mul(vec2(0.7, 0.29)).sub(drift)).r;
    const edge = uv().y.mul(uv().y.oneMinus()).mul(4).clamp(0, 1);
    const sky = mix(vec3(0.313, 0.536, 0.642), vec3(1, 0.723, 0.789), shimmer.mul(1.8).clamp(0, 1));
    const reflection = mix(wet, sky, leaf.mul(0.37).mul(shimmer.mul(0.99).add(0.56)));
    this.flow.colorNode = reflection.mul(edge.mul(0.73).add(0.42));
    // Canal faces are opaque. The pond uses a lower vertex opacity to
    // reveal a reflected copy of the architecture under its wavelets.
    this.flow.transparent = true;
    this.flow.opacityNode = vertexColor().r;
    this.visitorInk.map = people;
    this.airborne.frustumCulled = this.stream.frustumCulled = false;
    this.root.add(this.airborne, this.stream, this.marker);
    const p = course.place(7462, 2.705, this.sample);
    this.marker.position.set(p.x, p.y + 0.77, p.z);
    this.marker.rotation.y = p.heading;
    for (let v = 0; v < 8; v++) {
      const geom = new PlaneGeometry(1, 1);
      geom.translate(0, 0.5, 0);
      const uv = geom.getAttribute('uv');
      for (let i = 0; i < uv.count; i++)
        uv.setXY(i, (uv.getX(i) + (v % 4)) / 4, (uv.getY(i) + Math.floor(v / 4)) / 2);
      const group = new InstancedMesh(geom, this.visitorInk, 14);
      group.frustumCulled = false;
      this.root.add(group);
      this.groups.push(group);
    }
  }

  update(metres: number, time: number) {
    this.garden.update(metres, time);
    this.crossing.update(metres, time);
    this.approach.update(metres, time);
    this.clock.value = time;
    const start = Math.floor((metres - 8) / 0.64);
    for (let n = 0; n < this.airborne.count; n++) {
      const i = start + n;
      const t = mod(time * (0.14 + seed(i) * 0.095) + seed(i + 5), 1);
      const station = i * 0.64 + Math.sin(time * 0.68 + i) * 0.72;
      const lane = -5.6 + seed(i + 13) * 9 + 0.52 * Math.sin(t * 5.9 + i);
      const p = this.course.place(station, lane, this.sample);
      const height = 0.18 + (1 - t) * (3.2 + seed(i + 12) * 1.8);
      this.transform.position.set(p.x, p.y + height, p.z);
      this.transform.rotation.set(time * 1.9 + i, time * 1.15 + i, t * 3.5 + i);
      const size = Math.min(1, t * 13, (1 - t) * 12) * (0.78 + seed(i + 9) * 0.62);
      this.transform.scale.setScalar(size);
      this.transform.updateMatrix();
      this.airborne.setMatrixAt(n, this.transform.matrix);
      if (n === 19) this.drawn.blossomHeight = this.transform.position.y;
    }
    this.airborne.instanceMatrix.needsUpdate = true;
    const from = Math.floor((metres - 10 - time * 0.31) / 1.01);
    for (let n = 0; n < this.stream.count; n++) {
      const i = from + n,
        station = i * 1.01 + time * 0.31;
      const lane = -3.21 - seed(i) * 3.65 + 0.11 * Math.sin(i + time * 0.35);
      const p = this.course.place(station, lane, this.sample);
      this.transform.position.set(p.x, p.y - 1.4, p.z);
      this.transform.rotation.set(-Math.PI / 2, 0, time * 0.08 + i);
      this.transform.scale.setScalar(1.04 + seed(i + 3) * 0.79);
      this.transform.updateMatrix();
      this.stream.setMatrixAt(n, this.transform.matrix);
      if (n === 24) this.drawn.canalPetalStation = station;
    }
    this.stream.instanceMatrix.needsUpdate = true;
    this.drawn.hanamiStation = null;
    const block = Math.floor((metres - 22) / 8);
    for (let v = 0; v < this.groups.length; v++) {
      const group = this.groups[v]!;
      let count = 0;
      for (let n = 0; n < 19; n++) {
        const i = block + n;
        if (mod(i, 8) !== v) continue;
        const base = i * 8,
          busy = base > 5080 && base < 5780;
        if (!busy && i % 3 !== 0) continue;
        if ((base > 59 && base < 124) || (base > 7440 && base < 7498)) continue;
        if ((base > 5414 && base < 5434) || (base > 3270 && base < 3296)) continue;
        if (base > 10012 && base < 10091) continue;
        const adjoining = i % 4 !== 0;
        const lane = adjoining ? (v % 3 === 0 ? 2.24 : -2.08) : -8.43;
        const station = base + 1.9 * Math.sin(time * 0.28 + seed(i) * 6.28);
        const p = this.course.place(station, lane, this.sample);
        this.transform.position.set(
          p.x,
          p.y + (adjoining ? 0.019 : -0.123) + 0.017 * Math.sin(time * 3.9 + i),
          p.z,
        );
        this.transform.rotation.set(
          0,
          p.heading + (i % 2 ? 0.54 : -0.36),
          0.016 * Math.sin(time * 2.5 + i),
        );
        const h = 1.76 + 0.17 * seed(i + 7);
        this.transform.scale.set(h, h, 1);
        this.transform.updateMatrix();
        group.setMatrixAt(count++, this.transform.matrix);
        if (this.drawn.hanamiStation === null) this.drawn.hanamiStation = station;
      }
      group.count = count;
      group.instanceMatrix.needsUpdate = true;
    }
  }

  sightline(metres: number, camera: Vector3, ahead: CoursePlace) {
    // Keep the look-ahead in front of the bicycle even when the rider passes
    // the subject. An absolute target swung backwards at the nearest bridges.
    for (const view of VIEWS) {
      const gap = Math.abs(metres - view.station);
      if (gap >= 74) continue;
      const f = Math.min(1, (74 - gap) / 61);
      const blend = f * f * (3 - 2 * f);
      const rider = this.course.place(metres, 0, this.origin);
      const goal = this.course.place(metres + 28, view.lane, this.sample);
      const grade = Math.tan(rider.pitch);
      roadView(
        camera,
        ahead,
        rider,
        goal.x,
        goal.z,
        blend,
        view.lift - view.distance * grade,
        view.rise + 14 * grade,
        view.distance,
      );
      break;
    }
  }
  report() {
    return Object.assign(this.drawn, this.approach.pose, this.crossing.pose, this.garden.pose);
  }
  dispose() {
    this.garden.dispose();
    this.crossing.dispose();
    this.approach.dispose();
    for (const mesh of this.groups) {
      mesh.geometry.dispose();
      mesh.dispose();
    }
    for (const item of [
      ...this.images,
      ...Object.values(this.materials),
      this.airborne,
      this.stream,
      this.shade,
      this.blooms,
      this.petalShape,
      this.petalInk,
      this.visitorInk,
      this.inscription,
      this.marker.material,
      this.marker.geometry,
    ])
      item.dispose();
    this.root.clear();
  }
}
