import { MaunaKeaLandmarks } from './maunakea-landmarks';
import { roadView } from './road-view';
import { mix, positionWorld, smoothstep, texture, vec2, vertexColor } from 'three/tsl';
import {
  CanvasTexture,
  DoubleSide,
  Group,
  InstancedMesh,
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
import type { Course, CoursePlace } from './course';
import { SummitEquipment } from './summit-equipment';

const point = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
// Metres, lateral aim 36 m ahead, rise over 14 m, eye lift.
const stops = [
  [80, 3.5, 1.04, 0.26],
  [4420, -5.5, 1.62, 0.12],
  [8980, 7.84, 1.48, 0.37],
  [14740, 5.2, 1.48, 0.42],
  [21960, 1.72, 2.66, 0.22],
  [25240, 7.34, 2.62, 0.12],
] as const;

function cloudBrush() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  // Keep the upper edge irregular. Blue shade under the rim separates
  // the cloud deck from the high streaks already painted into the sky.
  for (let i = 0; i < 26; i++) {
    const x = 27 + i * 8.1,
      y = 48 + 8.21 * Math.sin(i * 2.37) + 7 * Math.cos(i * 1.14),
      radius = 16 + 14 * Math.sin(i * 0.72) ** 2;
    const glow = ctx.createRadialGradient(x, y - 7, 1, x, y, radius);
    glow.addColorStop(0, 'rgba(255,246,218,.88)');
    glow.addColorStop(0.57, 'rgba(228,231,242,.65)');
    glow.addColorStop(1, 'rgba(163,192,219,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  const shadow = ctx.createLinearGradient(0, 36, 0, 72);
  shadow.addColorStop(0, 'rgba(115,159,199,0)');
  shadow.addColorStop(1, 'rgba(87,144,193,.94)');
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = shadow;
  ctx.fillRect(0, 36, 256, 60);
  return new CanvasTexture(canvas);
}

export class MaunaKeaSummit {
  readonly root = new Group();
  private readonly roadside: MaunaKeaLandmarks;
  private readonly equipment = new SummitEquipment();
  private readonly brush = cloudBrush();
  private readonly cloudPaint = new MeshBasicMaterial({
    map: this.brush,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    fog: false,
  });
  private readonly billboards = new PlaneGeometry(1, 1);
  private readonly clouds = new InstancedMesh(this.billboards, this.cloudPaint, 40);
  private readonly brushPose = new Object3D();
  readonly materials = {
    VisitorMasonry: new MeshBasicMaterial({ side: DoubleSide }),
    VisitorGable: new MeshBasicMaterial({ side: DoubleSide }),
    DomePanels: new MeshBasicNodeMaterial({ side: DoubleSide }),
    ObservatoryBase: new MeshBasicNodeMaterial({ side: DoubleSide }),
    Peaks: new MeshBasicNodeMaterial({ side: DoubleSide, fog: false }),
    SummitRoad: new MeshBasicNodeMaterial({ side: DoubleSide }),
    CinderSlope: new MeshBasicNodeMaterial({ side: DoubleSide }),
    MamaneTrees: new MeshBasicMaterial({ alphaTest: 0.47, side: DoubleSide }),
    MaunaSigns: new MeshBasicMaterial({ side: DoubleSide }),
  };
  private readonly p = point();
  private readonly origin = point();
  private readonly drawn = {
    cloudDrift: null as number | null,
    serviceStation: null as number | null,
    enclosureAngle: null as number | null,
  };
  static async load(course: Course) {
    const loader = new TextureLoader();
    const results = await Promise.allSettled(
      [
        'basalt',
        'scoria',
        'gravel',
        'grass',
        'mamane',
        'signs',
        'station',
        'gable',
        'aluminium',
        'cladding',
      ].map((n) => loader.loadAsync('courses/maunakea-' + n + '.webp')),
    );
    const images = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const failure = results.find((r) => r.status === 'rejected');
    if (failure) {
      for (const image of images) image.dispose();
      throw failure.reason;
    }
    return new MaunaKeaSummit(course, images);
  }
  private constructor(
    private readonly course: Course,
    private readonly images: Texture[],
  ) {
    this.roadside = new MaunaKeaLandmarks(course);
    this.root.add(this.roadside.root);
    const [basalt, scoria, gravel, grass, plants, signs, station, gable, aluminium, cladding] =
      images as [
        Texture,
        Texture,
        Texture,
        Texture,
        Texture,
        Texture,
        Texture,
        Texture,
        Texture,
        Texture,
      ];
    for (const image of images) image.colorSpace = SRGBColorSpace;
    for (const image of [basalt, scoria, gravel, grass, aluminium, cladding]) {
      image.wrapS = image.wrapT = MirroredRepeatWrapping;
      image.anisotropy = 4;
    }
    signs.flipY = plants.flipY = station.flipY = gable.flipY = false;
    this.materials.VisitorMasonry.map = station;
    this.materials.VisitorGable.map = gable;
    const metalUv = vec2(positionWorld.x.add(positionWorld.z.mul(0.73)), positionWorld.y).mul(
      0.125,
    );
    this.materials.DomePanels.colorNode = texture(aluminium, metalUv).rgb.mul(
      vertexColor().rgb.mul(1.16).add(0.073),
    );
    this.materials.ObservatoryBase.colorNode = texture(cladding, metalUv.mul(0.72)).rgb.mul(
      vertexColor().rgb.mul(1.14).add(0.036),
    );
    this.equipment.clad(aluminium);

    this.materials.MamaneTrees.map = plants;
    this.materials.MaunaSigns.map = signs;
    const uv = positionWorld.xz.mul(0.18),
      color = vertexColor().rgb;
    const low = mix(texture(basalt, uv).rgb, texture(grass, uv.mul(0.38)).rgb, 0.23);
    const rocky = texture(scoria, positionWorld.xz.mul(0.014).add(positionWorld.y.mul(0.008))).rgb;
    this.materials.Peaks.colorNode = color.mul(rocky.mul(1.53).add(0.56));
    this.materials.CinderSlope.colorNode = mix(
      low,
      texture(scoria, uv.mul(0.72)).rgb,
      smoothstep(2770, 2840, positionWorld.y),
    )
      .mul(1.96)
      .add(0.17)
      .mul(color.mul(1.31).add(0.097));
    this.materials.SummitRoad.colorNode = color.mul(
      texture(gravel, uv.mul(3)).rgb.mul(0.82).add(0.67),
    );
    this.root.add(this.clouds, this.equipment.truck, this.equipment.dome);
    const summit = course.place(25315, 39, this.p);
    this.equipment.dome.position.set(summit.x, summit.y + 6.62, summit.z);
    this.clouds.frustumCulled = false;
  }
  update(metres: number, time: number) {
    this.roadside.update(metres, time);
    const center = this.course.place(metres, 0, this.origin);
    this.clouds.visible = metres > 1800;
    this.drawn.cloudDrift = null;
    if (this.clouds.visible) {
      const drift = Math.sin(time * 0.034) * 24;
      const sunset = Math.min(1, Math.max(0, (metres - 20000) / 5300));
      this.cloudPaint.color.setRGB(1 + sunset * 0.31, 1 - sunset * 0.11, 1 - sunset * 0.28);
      this.drawn.cloudDrift = drift;
      for (let i = 0; i < this.clouds.count; i++) {
        const a = i * 2.39996,
          r = 242 + (i % 5) * 87;
        const pose = this.brushPose;
        pose.position.set(
          center.x + r * Math.cos(a) + drift,
          center.y -
            8 -
            Math.min(15, Math.max(0, (center.y - 2800) * 0.024)) +
            11 * Math.sin(i * 3.3),
          center.z + r * Math.sin(a),
        );
        pose.rotation.y = Math.PI / 2 - a;
        pose.scale.set(278 + (i % 4) * 85, 113 + (i % 5) * 16, 1);
        pose.updateMatrix();
        this.clouds.setMatrixAt(i, pose.matrix);
      }
      this.clouds.instanceMatrix.needsUpdate = true;
    }
    const truck = this.equipment.truck;
    truck.visible = Math.abs(metres - 14740) < 500;
    this.drawn.serviceStation = null;
    if (truck.visible) {
      // The uphill-facing pickup backs down to the work site, then pulls forward.
      // Reversing avoids a teleport or a sudden lane change on the bend.
      const station = 14787 + 17 * Math.sin(time * 0.18);
      const p = this.course.place(station, 1.88, this.p);
      truck.position.set(p.x, p.y + 0.012, p.z);
      truck.rotation.set(-p.pitch, p.heading + Math.PI, 0, 'YXZ');
      this.drawn.serviceStation = station;
    }
    const dome = this.equipment.dome;
    dome.visible = Math.abs(metres - 25315) < 1700;
    this.drawn.enclosureAngle = null;
    if (dome.visible) {
      dome.rotation.y = 0.23 + 0.625 * Math.sin(time * 0.09);
      this.drawn.enclosureAngle = dome.rotation.y;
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
    for (const [at, lane, rise, lift] of stops) {
      const gap = Math.abs(at - metres);
      if (gap >= 124) continue;
      const t = Math.min(1, (124 - gap) / 109);
      const q = this.course.place(metres + 36, lane, this.p);
      const distance = 5.91 + 0.75 * rise + 1.2 * lift;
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
    return Object.assign(this.drawn, this.roadside.drawn);
  }
  dispose() {
    this.root.clear();
    this.roadside.dispose();
    this.equipment.dispose();
    this.clouds.dispose();
    for (const item of [
      this.brush,
      this.billboards,
      this.cloudPaint,
      ...Object.values(this.materials),
      ...this.images,
    ])
      item.dispose();
  }
}
