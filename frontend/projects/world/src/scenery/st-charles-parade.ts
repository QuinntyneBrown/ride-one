import { StCharlesPlayers } from './st-charles-players';
import { kreweFloat } from './st-charles-float';
import { normalWorld, positionWorld, uniform, uv, vec3, vertexColor } from 'three/tsl';
import {
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshBasicNodeMaterial,
  Object3D,
  PlaneGeometry,
  SRGBColorSpace,
  TextureLoader,
  TorusGeometry,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import type { Course, CoursePlace } from './course';
import { perleyThomas } from './perley-thomas';

function quarter(column: number, row: number) {
  const g = new PlaneGeometry(1, 1);
  g.translate(0, 0.5, 0);
  const uv = g.getAttribute('uv');
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, (column + 0.006 + uv.getX(i) * 0.988) / 2, (row + 0.006 + uv.getY(i) * 0.988) / 2);
  return g;
}
const place = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });

// [chainage, yaw in degrees to the right, eye, look-ahead rise, follow distance].
// Give the viewer time to see each subject approach, then return to the road
// without ever wrapping the bearing when the rider draws level.
const stops = [
  [30, 0, 1.8, 0, 5],
  [80, 12, 2.1, 1.63, 6],
  [95, 47, 2.15, 1.74, 6.4],
  [131, 0, 1.8, 0, 5],
  [1492, 0, 1.8, 0, 5],
  [1560, -39, 2.32, 4.49, 7.91],
  [1576, -57, 2.25, 4.63, 7.95],
  [1628, 0, 1.8, 0, 5],
  [3128, 0, 1.8, 0, 5],
  [3180, -14, 1.9, 1.1, 5.4],
  [3196, -54, 2.25, 1.18, 6.14],
  [3239, 0, 1.8, 0, 5],
  [4687, 0, 1.8, 0, 5],
  [4740, -8, 2.08, 2.48, 6.67],
  [4757, -49, 2.04, 2.32, 6.37],
  [4798, 0, 1.8, 0, 5],
  [6184, 0, 1.8, 0, 5],
  [6240, -15, 1.96, 1.17, 5.53],
  [6255, -50, 2.22, 1.61, 6.14],
  [6295, 0, 1.8, 0, 5],
  [6650, 0, 1.8, 0, 5],
  [6707, 13, 2.36, 2.71, 7.14],
  [6781, 0, 1.8, 0, 5],
  [6947, 0, 1.8, 0, 5],
  [7018, 48, 2.26, 4.74, 8.18],
  [7046, 63, 2.2, 5.28, 8.29],
  [7106, 0, 1.8, 0, 5],
  [7396, 0, 1.8, 0, 5],
  [7470, -38, 2.21, 4.23, 7.7],
  [7496, -57, 2.36, 4.8, 8.06],
  [7547, 0, 1.8, 0, 5],
  [7908, 0, 1.8, 0, 5],
  [7960, -8, 2.13, 2.68, 6.7],
  [7977, -49, 2.08, 2.38, 6.39],
  [8022, 0, 1.8, 0, 5],
] as const;

export class StCharlesParade {
  readonly root = new Group();
  private readonly facades = new MeshBasicMaterial({ side: DoubleSide });
  private readonly oakCrowd = new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.43 });
  private readonly streetSurface = new MeshBasicNodeMaterial({ side: DoubleSide });
  private readonly tramAt = uniform(-1000);
  private readonly kreweAt = uniform(-1000);
  private readonly warmth = uniform(0);
  private readonly deckVisible = uniform(0);
  readonly materials = {
    Civic: new MeshBasicNodeMaterial({ side: DoubleSide }),
    ParadeAvenue: this.streetSurface,
    GardenDistrict: this.facades,
    KreweCrowd: this.oakCrowd,
  };
  private readonly vehiclePaint = new MeshLambertMaterial({
    vertexColors: true,
    color: new Color(1.49, 1.32, 1.24),
  });
  private readonly car = perleyThomas(this.vehiclePaint);
  private readonly players = new StCharlesPlayers();
  private readonly enamel = new MeshBasicMaterial();
  private readonly paper = new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.36 });
  private readonly figures = [quarter(0, 1), quarter(1, 1), quarter(0, 0), quarter(1, 0)];
  private readonly floats = [false, true].map((bird) =>
    kreweFloat(bird, this.vehiclePaint, this.paper, this.figures),
  );
  private readonly beadRing = new TorusGeometry(0.11, 0.027, 5, 13);
  private readonly beads = new InstancedMesh(this.beadRing, this.enamel, 12);
  private readonly pose = new Object3D();
  private readonly p = place();
  private readonly origin = place();
  private readonly drawn = {
    streetcarStation: null as number | null,
    floatStation: null as number | null,
    beadHeight: null as number | null,
  };
  static async load(course: Course) {
    const loader = new TextureLoader();
    const loaded = await Promise.allSettled(
      ['avenue', 'krewe'].map((n) => loader.loadAsync('courses/mardigras-' + n + '.webp')),
    );
    const images: Texture[] = [];
    for (const r of loaded) if (r.status === 'fulfilled') images.push(r.value);
    const failed = loaded.find((r) => r.status === 'rejected');
    if (failed) {
      for (const i of images) i.dispose();
      throw failed.reason;
    }
    return new StCharlesParade(course, images);
  }
  private constructor(
    private readonly course: Course,
    private readonly images: Texture[],
  ) {
    for (const image of images) image.colorSpace = SRGBColorSpace;
    const [street, krewe] = images as [Texture, Texture];
    // A warm key picks out the galleries and column fluting. Keep the
    // windows and street lamps bright on the shaded side of the avenue.
    const light = normalWorld
      .dot(vec3(-0.47, 0.721, 0.51))
      .mul(0.31)
      .add(0.72);
    this.materials.Civic.colorNode = vertexColor()
      .rgb.mul(light)
      .mul(vec3(1, 0.92, 0.945));
    // The GLB stores chainage / 32 and left offset / 16 in UV0.
    // Recover the original upward V after glTF's texture-space flip.
    const d = uv().x.mul(32);
    const left = uv().y.oneMinus().mul(16);
    const grit = positionWorld.x
      .mul(39.17)
      .add(positionWorld.z.mul(18.73))
      .sin()
      .mul(1473.53)
      .fract();
    const rain = positionWorld.x
      .mul(27.6)
      .add(positionWorld.z.mul(82.151))
      .sin()
      .mul(7215.28)
      .fract();
    const patina = grit.mul(0.123).add(rain.mul(0.079)).add(0.785);
    const reflection = rain.mul(0.6).add(grit.mul(0.23)).add(0.5);
    const dx = uv().x.add(0.5).fract().sub(0.5).mul(32);
    const edge = left.abs().sub(9.8);
    const pool = dx.mul(dx).mul(0.011).add(edge.mul(edge).mul(0.013)).oneMinus().max(0);
    const glint = dx.abs().mul(0.137).add(edge.abs().mul(0.16)).oneMinus().max(0);
    // Paint soft contact patches and light on the ground under the moving
    // landmarks. Uniforms change on seek, including when the ride is paused.
    const tram = d.sub(this.tramAt);
    const track = left.add(6.6);
    const shade = tram
      .abs()
      .sub(6.9)
      .max(0)
      .mul(0.65)
      .add(track.abs().sub(1.06).max(0).mul(1.45))
      .oneMinus()
      .max(0);
    const beam = tram.add(10.4);
    const headlamp = beam.mul(beam).mul(0.041).add(track.mul(track).mul(0.31)).oneMinus().max(0);
    const gap = d.sub(this.kreweAt);
    const parade = left.sub(5.73);
    const skirt = gap.abs().sub(3.46).max(0).add(parade.abs().sub(1.15).max(0)).oneMinus().max(0);
    const glow = gap.mul(gap).mul(0.017).add(parade.mul(parade).mul(0.059)).oneMinus().max(0);
    const contact = shade.add(skirt.mul(this.deckVisible));
    // A faint oil stain and dark joints follow the curvature of the avenue.
    const onRoad = left.sub(1.93).abs().sub(5.21).mul(8).oneMinus().clamp(0, 1);
    const stain = left.mul(1.59).add(d.mul(0.36).sin().mul(0.22)).sin();
    const joint = d.div(5.35).fract().sub(0.5).abs().mul(180).oneMinus().max(0);
    const asphalt = stain.mul(0.07).add(joint.mul(-0.28)).mul(onRoad);
    const ground = vertexColor().rgb.mul(patina.add(asphalt)).mul(contact.mul(0.78).oneMinus());
    const warm = pool
      .mul(pool)
      .mul(0.195)
      .add(glint.mul(0.129))
      .add(headlamp.mul(0.53))
      .add(glow.mul(this.warmth));
    this.streetSurface.colorNode = ground.add(vec3(1, 0.448, 0.161).mul(warm).mul(reflection));
    street.flipY = false;
    this.facades.map = this.oakCrowd.map = street;
    this.paper.map = krewe;
    this.beads.frustumCulled = false;
    this.root.add(this.car, this.players, this.beads, ...this.floats.map((float) => float.group));
    for (let i = 0; i < 12; i++)
      this.beads.setColorAt(i, new Color([0x8143af, 0x6ac25d, 0xffcb47][i % 3]));
  }
  update(metres: number, time: number) {
    // Stagger service on the opening approach. The car passes the
    // rider before yielding to the next one. No live traffic in the parade.
    const offset = 124 - time;
    const carStation = Math.ceil((metres - 19 - offset) / 480) * 480 + offset;
    const car = this.car;
    car.visible = carStation >= -34 && carStation < 2530;
    if (car.visible) {
      const p = this.course.place(carStation, 6.6, this.p);
      car.position.set(p.x, p.y + 0.11, p.z);
      car.rotation.set(p.pitch, p.heading, 0, 'YXZ');
    }
    this.drawn.streetcarStation = car.visible ? carStation : null;
    this.tramAt.value = this.drawn.streetcarStation ?? -1000;
    this.players.update(this.course, metres, time);
    const flame = this.players.drawn.flameHeight;
    this.kreweAt.value = flame === null ? -1000 : 6250.3 - Math.sin(time * 0.34) * 2.18;
    this.warmth.value = flame === null ? 0 : 1.16 * flame;
    this.drawn.floatStation = null;
    this.deckVisible.value = 0;
    this.drawn.beadHeight = null;
    this.beads.count = 0;
    for (let i = 0; i < 2; i++) {
      const float = this.floats[i]!.group,
        stage = i === 0 ? 4740 : 7960;
      float.visible = Math.abs(metres - stage) < 310;
      if (!float.visible) continue;
      const station = stage + 13 + 2.4 * Math.sin(time * 0.24);
      this.drawn.floatStation = station;
      this.kreweAt.value = station;
      this.warmth.value = 0.21;
      this.deckVisible.value = 1;
      const q = this.course.place(station, -5.73, this.p);
      float.position.set(q.x, q.y, q.z);
      float.rotation.set(q.pitch, q.heading, 0, 'YXZ');
      this.beads.count = 12;
      for (let j = 0; j < 12; j++) {
        // A 1.7 s parabolic throw from the upper deck to a hand by the rail.
        const flight = (time / 1.7 + j / 12) % 1;
        const arc = 3.23 - 1.85 * flight + 14.18 * flight * (1 - flight);
        this.pose.position.set(-0.84 - 2.91 * flight, arc, -2.91 + (j % 4) * 0.64 + 0.9 * flight);
        this.pose.position.applyQuaternion(float.quaternion).add(float.position);
        this.pose.rotation.set(flight * 4.9, j + flight * 2.1, 0);
        this.pose.scale.set(0.92, 1.62, 1);
        this.pose.updateMatrix();
        this.beads.setMatrixAt(j, this.pose.matrix);
        if (j === 0) this.drawn.beadHeight = this.pose.position.y;
      }
      this.beads.instanceMatrix.needsUpdate = true;
    }
  }
  sightline(metres: number, camera: Vector3, ahead: CoursePlace) {
    for (let i = 1; i < stops.length; i++) {
      const start = stops[i - 1]!,
        end = stops[i]!;
      if (metres < start[0] || metres > end[0] || (!start[1] && !end[1])) continue;
      const t = (metres - start[0]) / (end[0] - start[0]);
      const blend = t * t * (3 - 2 * t);
      const yaw = ((start[1] + (end[1] - start[1]) * blend) * Math.PI) / 180;
      const eye = start[2] + (end[2] - start[2]) * blend;
      const rise = start[3] + (end[3] - start[3]) * blend;
      const rider = this.course.place(metres, 0, this.origin);
      // At either end keep the caller's exact chase position, even while
      // the camera is still easing back from the start line.
      const mix = !start[1] ? blend : !end[1] ? 1 - blend : 1;
      const initial = Math.hypot(camera.x - rider.x, camera.z - rider.z);
      const radius = start[4] + (end[4] - start[4]) * blend;
      const back = initial + mix * (radius - initial);
      const x = Math.sin(rider.heading - yaw),
        z = Math.cos(rider.heading - yaw);
      const grade = Math.cos(yaw) * Math.tan(rider.pitch);
      camera.x += mix * (rider.x + back * x - camera.x);
      camera.y += mix * (rider.y + eye - back * grade - camera.y);
      camera.z += mix * (rider.z + back * z - camera.z);
      ahead.x += mix * (rider.x - 14 * x - ahead.x);
      ahead.y += mix * (rider.y + rise + 14 * grade - ahead.y);
      ahead.z += mix * (rider.z - 14 * z - ahead.z);
      break;
    }
  }
  report() {
    return Object.assign(this.drawn, this.players.drawn);
  }
  dispose() {
    this.root.clear();
    this.car.geometry.dispose();
    this.players.release();
    for (const float of this.floats) float.geometry.dispose();
    for (const item of [
      ...this.images,
      ...Object.values(this.materials),
      ...this.figures,
      this.beads,
      this.beadRing,
      this.enamel,
      this.paper,
      this.vehiclePaint,
    ])
      item.dispose();
  }
}
