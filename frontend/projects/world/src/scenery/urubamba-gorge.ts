import { roadView } from './road-view';
import { UrubambaLandmarks } from './urubamba-landmarks';
import {
  cameraPosition,
  mix,
  normalWorld,
  positionWorld,
  texture,
  uniform,
  vec2,
  vec3,
  vertexColor,
} from 'three/tsl';
import {
  CanvasTexture,
  DoubleSide,
  Group,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  MeshLambertMaterial,
  RepeatWrapping,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import type { Course, CoursePlace } from './course';
import { makeShuttle } from './urubamba-shuttle';

function valleyMist() {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 144;
  const brush = canvas.getContext('2d')!;
  for (let i = 0; i < 45; i++) {
    const x = 51 + i * 6.4,
      y = 73 + 13 * Math.sin(i * 1.7) + 7 * Math.sin(i * 0.399),
      r = 18 + 32 * Math.sin(i * 0.72) ** 2;
    const g = brush.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(230,243,238,.21)');
    g.addColorStop(1, 'rgba(221,229,226,0)');
    brush.fillStyle = g;
    brush.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  return new CanvasTexture(canvas);
}
const place = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
// Station, sight distance, lane, rise above the road horizon, extra eye height.
const stops = [
  [80, 22, 0, 1.61, 0.44],
  [1740, 38, -46, -0.47, 5.56],
  [3880, 30, 0, 1.15, 0.19],
  [6220, 28, -2.2, 2.08, 0.26],
  [8400, 44, -15, 2.05, 3.14],
  [10370, 44, -24, 1.79, 2.47],
] as const;

export class UrubambaGorge {
  readonly root = new Group();
  private readonly landmarks: UrubambaLandmarks;
  private readonly details = new MeshBasicNodeMaterial({ side: DoubleSide });
  private readonly asphalt = new MeshBasicNodeMaterial({ side: DoubleSide });
  private readonly masonry = new MeshBasicNodeMaterial({ side: DoubleSide });
  private readonly earth = new MeshBasicNodeMaterial({ side: DoubleSide });
  private readonly water = new MeshBasicNodeMaterial({ side: DoubleSide });
  private readonly leaves = new MeshBasicMaterial({
    side: DoubleSide,
    alphaTest: 0.37,
    color: 0xcbffc9,
  });
  private readonly mountain = new MeshBasicMaterial({
    side: DoubleSide,
    alphaTest: 0.45,
    fog: false,
  });
  private readonly ridges = new MeshBasicNodeMaterial({ side: DoubleSide, fog: false });
  readonly materials = {
    Land: this.details,
    Peaks: this.ridges,
    HuaynaPicchu: this.mountain,
    HiramRoad: this.asphalt,
    IncaAshlar: this.masonry,
    VilcanotaForest: this.earth,
    Sea: this.water,
    YungasPlants: this.leaves,
  };
  private readonly phase = uniform(0);
  private readonly shuttles = [false, true].map((green) =>
    makeShuttle(green, new MeshLambertMaterial({ vertexColors: true, transparent: true })),
  );
  private readonly vapor = valleyMist();
  private readonly mist = new SpriteMaterial({
    map: this.vapor,
    transparent: true,
    depthWrite: false,
    opacity: 0.71,
  });
  private readonly clouds = Array.from({ length: 5 }, () => new Sprite(this.mist));
  private readonly origin = place();
  private readonly target = place();
  private readonly drawn = {
    shuttleStation: null as null | number,
    riverPhase: null as null | number,
    cloudPosition: null as null | number,
  };
  static async load(course: Course) {
    const loader = new TextureLoader();
    const loaded = await Promise.allSettled(
      ['road', 'ashlar', 'forest', 'granite', 'plants', 'huayna'].map((n) =>
        loader.loadAsync('courses/machupicchu-' + n + '.webp'),
      ),
    );
    const images: Texture[] = [];
    for (const result of loaded) if (result.status === 'fulfilled') images.push(result.value);
    const error = loaded.find((r) => r.status === 'rejected');
    if (error) {
      for (const image of images) image.dispose();
      throw error.reason;
    }
    return new UrubambaGorge(course, images);
  }
  private constructor(
    private readonly course: Course,
    private readonly images: Texture[],
  ) {
    const [road, ashlar, forest, granite, plants] = images as [
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
    ];
    for (const image of images) image.colorSpace = SRGBColorSpace;
    for (const t of [road, ashlar, forest, granite]) {
      t.wrapS = t.wrapT = RepeatWrapping;
      t.anisotropy = 4;
    }
    this.mountain.map = images[5]!;
    this.mountain.map.flipY = false;
    plants.flipY = false;
    this.leaves.map = plants;
    const paint = vertexColor().rgb;
    // The stone-paved switchback carries a much lighter vertex tint than the
    // dirt road. Keep both surfaces flush with the same authored grade.
    const grit = texture(road, positionWorld.xz.mul(0.367)).r;
    const paving = texture(ashlar, positionWorld.xz.mul(0.675)).rgb;
    this.asphalt.colorNode = mix(
      paint.mul(grit.mul(1.35).add(0.646)),
      paving.mul(1.38).add(paint.mul(0.224)),
      paint.r.smoothstep(0.59, 0.84),
    );
    const stoneUV = vec2(positionWorld.x.mul(0.42), positionWorld.y.mul(0.46));
    const otherUV = vec2(positionWorld.z.mul(0.42), positionWorld.y.mul(0.46));
    const blocks = mix(
      texture(ashlar, stoneUV).rgb,
      texture(ashlar, otherUV).rgb,
      normalWorld.x.abs().smoothstep(0.37, 0.78),
    );
    const side = normalWorld.dot(vec3(0.35, 0.85, 0.172)).abs();
    const sunlight = side.mul(0.62).add(0.67);
    this.masonry.colorNode = blocks
      .mul(0.959)
      .add(0.049)
      .mul(paint.mul(1.42).add(0.27))
      .mul(sunlight);
    const cliff = vec2(positionWorld.x.add(positionWorld.z.mul(0.53)), positionWorld.y);
    const ridgeRock = texture(granite, cliff.mul(0.012)).g;
    const lichen = texture(forest, cliff.mul(0.007)).g;
    const cold = vec3(0.21, 0.428, 0.487);
    const perspective = positionWorld.distance(cameraPosition).smoothstep(110, 1600);
    this.ridges.colorNode = mix(
      paint.mul(ridgeRock.mul(4.15).add(lichen.mul(4.37)).add(0.26)).mul(sunlight),
      cold,
      perspective.mul(0.694).add(0.096),
    );
    const cliffRock = texture(
      granite,
      positionWorld.xz.add(positionWorld.y.mul(0.341)).mul(0.326),
    ).g;
    // Sample new vertical faces in elevation. Blending the textures keeps
    // the road bank free of streaks where the two projections meet.
    const groundUV = positionWorld.xz.add(positionWorld.y.mul(0.15));
    const vertical = normalWorld.y.abs().oneMinus().smoothstep(0.37, 0.74);
    const forestFloor = mix(
      texture(forest, groundUV.mul(0.25)).rgb,
      mix(
        texture(forest, stoneUV.mul(0.46)).rgb,
        texture(forest, otherUV.mul(0.46)).rgb,
        normalWorld.x.abs().smoothstep(0.37, 0.78),
      ),
      vertical,
    );
    this.details.colorNode = paint.mul(grit.mul(0.817).add(0.686)).mul(sunlight);
    const brush = texture(forest, groundUV.mul(0.028)).g;
    this.earth.colorNode = paint.mul(
      mix(
        forestFloor.mul(4.33).add(0.311).mul(brush.mul(5.3).add(0.64)),
        vec3(cliffRock.mul(2.91).add(0.226)),
        paint.r.sub(paint.g).smoothstep(-0.051, 0.013),
      ),
    );
    // Compose small white crests on a longer current to break up the repeat.
    const river = positionWorld.xz;
    const wave = texture(forest, river.mul(0.0816).add(vec2(this.phase.mul(0.053), 0.415))).g;
    const eddy = texture(granite, river.mul(0.174).add(vec2(this.phase.mul(0.083), 0))).g;
    const rapids = wave.mul(0.97).add(eddy.mul(1.173)).smoothstep(0.18, 0.41);
    this.water.colorNode = mix(paint, vec3(0.797, 0.889, 0.925), rapids.mul(0.78));
    this.landmarks = new UrubambaLandmarks(course);
    this.root.add(this.landmarks.root, ...this.shuttles, ...this.clouds);
  }
  update(metres: number, time: number) {
    this.landmarks.update(metres, time);
    this.phase.value = time * 1.65;
    this.drawn.riverPhase = metres < 2550 ? this.phase.value : null;
    this.drawn.shuttleStation = null;
    for (let i = 0; i < this.shuttles.length; i++) {
      const bus = this.shuttles[i]!,
        offset = i === 0 ? -5.4 - 4.15 * time : 245 + 3.85 * time;
      const station = Math.ceil((metres - 32 - offset) / 336) * 336 + offset;
      // Ease out before the shuttle passes between a side view and the bike.
      // Each lane has its own material, so the other bus can remain visible.
      const gap = station - metres;
      const opacity = Math.max(0, Math.min(1, (gap - 7.5) / 9, (168 - gap) / 20));
      bus.visible = station >= 140 && station < 5800 && opacity > 0;
      if (!bus.visible) continue;
      bus.material.opacity = opacity * opacity * (3 - 2 * opacity);
      const p = this.course.place(station, i === 0 ? -1.67 : 1.67, this.target);
      bus.position.set(p.x, p.y + 0.03, p.z);
      bus.rotation.set(i === 0 ? -p.pitch : p.pitch, p.heading + (i === 0 ? Math.PI : 0), 0, 'YXZ');
      this.drawn.shuttleStation = station;
    }
    this.drawn.cloudPosition = null;
    for (let i = 0; i < this.clouds.length; i++) {
      const cloud = this.clouds[i]!,
        station = (Math.floor(metres / 370) + i - 1) * 370;
      const p = this.course.place(station, -150 - (i % 3) * 53, this.target);
      cloud.visible = station >= 0 && station <= this.course.file.lengthMetres;
      cloud.scale.set(137 + (i % 3) * 38, 62 + (i % 2) * 17, 1);
      cloud.position.set(
        p.x + 27 * Math.sin(time * 0.029 + station * 0.023),
        p.y + 9 + (i % 3) * 16,
        p.z,
      );
      if (i === 1 && cloud.visible) this.drawn.cloudPosition = cloud.position.x;
    }
  }
  frameView(metres: number, camera: Vector3, ahead: CoursePlace, reducedMotion: boolean) {
    const p = this.course.place(metres, 0, this.origin);
    const grade = Math.tan(p.pitch),
      x = Math.sin(p.heading),
      z = Math.cos(p.heading);
    camera.set(p.x + 6.24 * x, p.y + 1.78 - 6.24 * grade, p.z + 6.24 * z);
    ahead.x = p.x - 14 * x;
    ahead.z = p.z - 14 * z;
    ahead.y = p.y + 14 * grade + 1.021;
    if (reducedMotion) return;
    // Advance the aim along the bend. A fixed target crosses behind the eye.
    for (const [at, lookAhead, lane, rise, lift] of stops) {
      const gap = Math.abs(at - metres);
      if (gap >= 124) continue;
      const t = Math.min(1, (124 - gap) / 109);
      const q = this.course.place(metres + lookAhead, lane, this.target);
      const distance = 5.13 + 0.64 * rise + 1.16 * lift;
      roadView(
        camera,
        ahead,
        p,
        q.x,
        q.z,
        t * t * (3 - 2 * t),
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
    this.root.clear();
    this.landmarks.dispose();
    for (const bus of this.shuttles) {
      bus.geometry.dispose();
      bus.material.dispose();
    }
    for (const item of [...this.images, ...Object.values(this.materials), this.vapor, this.mist])
      item.dispose();
  }
}
