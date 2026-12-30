import { LakefrontFleet } from './lakefront-fleet';
import { LakefrontSport } from './lakefront-sport';
import { roadView } from './road-view';
import { mix, positionWorld, texture, uniform, vec2, vec3, vertexColor } from 'three/tsl';
import {
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  MeshLambertMaterial,
  MirroredRepeatWrapping,
  Object3D,
  PlaneGeometry,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import { CourseCyclistKit, type RiderModel } from '../course-cyclist';
import type { RiderBody } from '../rider-body';
import type { Course, CoursePlace } from './course';
import { canvasTexture } from './world-kit';

const position = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
const mod = (x: number, d: number) => ((x % d) + d) % d;
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const beach = (d: number) =>
  Math.max(
    smooth(2800, 3290, d) * (1 - smooth(3910, 4460, d)),
    smooth(7130, 7470, d) * (1 - smooth(8100, 8650, d)),
  );
const shore = (d: number) => 13.6 + beach(d) * (46 + 7 * Math.cos(d / 142));
// Move the target with the rider. A fixed point only metres off the path can
// whip the view through a right angle when we ride past it.
const stops = [
  // centre, look-ahead, lane, eye lift, target lift, follow distance, extra lake framing
  [80, 40, -2.8, 0.29, 1.63, 5.85, 0],
  [1780, 37, -23, 4.75, -3.43, 10.6, 5.75],
  [3540, 41, -26, 1.55, 1.82, 8.05, 2.75],
  [5680, 35, -13, 5.95, -4.85, 11.83, 5.25],
  [7840, 36, -21, 1.32, 0.35, 7.86, 2.64],
  [9940, 52, -13.8, 0.38, 2.94, 7.2, 0.98],
] as const;

function sprayTexture() {
  return canvasTexture(256, 64, (g) => {
    for (let i = 0; i < 125; i++) {
      const x = (i * 61) % 256;
      const y = 39 + 6 * Math.sin(x * 0.035) + 9 * Math.sin(i * 17.2);
      const radius = 3.2 + 2 * Math.sin(i * 2.35);
      const a = Math.sin((x * Math.PI) / 256) ** 0.6;
      const grad = g.createRadialGradient(x, y, 0.4, x, y, radius);
      grad.addColorStop(0, 'rgba(236,249,239,' + 0.77 * a + ')');
      grad.addColorStop(1, 'rgba(215,243,233,0)');
      g.fillStyle = grad;
      g.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
  });
}

/** Bounded foreground traffic and shore motion in front of the fixed Chicago skyline. */
export class ChicagoLakefront {
  readonly root = new Group();
  private readonly park = new MeshBasicNodeMaterial({ side: DoubleSide });
  private readonly trail = new MeshBasicNodeMaterial({ side: DoubleSide });
  private readonly sandy = new MeshBasicNodeMaterial({ side: DoubleSide });
  private readonly lake = new MeshBasicNodeMaterial({ side: DoubleSide });
  private readonly trees = new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.42 });
  private readonly towers = new MeshBasicMaterial({
    side: DoubleSide,
    fog: false,
    color: 0xc9d5df,
  });
  readonly materials = {
    LincolnPark: this.park,
    LakefrontTrail: this.trail,
    LakeSand: this.sandy,
    LakefrontTrees: this.trees,
    MichiganTowers: this.towers,
    Sea: this.lake,
  };
  private readonly clock = uniform(0);
  private readonly sports: LakefrontSport;
  private readonly fleet: LakefrontFleet;
  private readonly spray = sprayTexture();
  private readonly foamInk = new MeshBasicMaterial({
    map: this.spray,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
  });
  private readonly foam = new InstancedMesh(new PlaneGeometry(1, 1), this.foamInk, 44);
  private readonly haze = canvasTexture(256, 64, (g) => {
    for (let i = 0; i < 6; i++) {
      const x = 25 + i * 42,
        y = 30 + 9 * Math.sin(i * 1.43);
      const grad = g.createRadialGradient(x, y, 1, x, y, 29);
      grad.addColorStop(0, 'rgba(220,235,234,.65)');
      grad.addColorStop(1, 'rgba(220,235,234,0)');
      g.fillStyle = grad;
      g.fillRect(x - 29, y - 29, 58, 58);
    }
  });
  private readonly fog = new Mesh(
    new PlaneGeometry(260, 28),
    new MeshBasicMaterial({
      map: this.haze,
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
    }),
  );
  private readonly plain = new MeshLambertMaterial({ vertexColors: true });
  private readonly kit: CourseCyclistKit;
  private readonly bikes: RiderModel[];
  private readonly pose = new Object3D();
  private readonly sample = position();
  private readonly origin = position();
  private readonly waterLevel: number;
  private readonly drawn = {
    divvyStation: null as number | null,
    lakeBreakerHeight: 0,
    sailboatRoll: null as number | null,
    sailingMetres: null as number | null,
    pierWheelTurn: null as number | null,
    skatePush: 0,
    runnerReach: 0,
    volleyballHeight: null as number | null,
  };

  static async load(course: Course, body: RiderBody) {
    const loader = new TextureLoader();
    const results = await Promise.allSettled(
      ['lakefront-trees', 'lakefront-towers', 'goldengate-lawn'].map((key) =>
        loader.loadAsync('courses/' + key + '.webp'),
      ),
    );
    const images: Texture[] = [];
    for (const r of results) if (r.status === 'fulfilled') images.push(r.value);
    const failure = results.find((r) => r.status === 'rejected');
    if (failure) {
      images.forEach((t) => t.dispose());
      throw failure.reason;
    }
    return new ChicagoLakefront(course, body, images);
  }
  private constructor(
    private readonly course: Course,
    body: RiderBody,
    private readonly images: Texture[],
  ) {
    let level = Infinity;
    for (let i = 1; i < course.file.points.length; i += 3)
      level = Math.min(level, course.file.points[i]!);
    this.waterLevel = level - 0.8;
    for (const img of images) img.colorSpace = SRGBColorSpace;
    const [trees, towers, lawn] = images as [Texture, Texture, Texture];
    trees.flipY = towers.flipY = false;
    this.trees.map = trees;
    this.towers.map = towers;
    lawn.wrapS = lawn.wrapT = MirroredRepeatWrapping;
    lawn.anisotropy = 4;
    const grass = texture(lawn, positionWorld.xz.mul(0.18)).rgb;
    this.park.colorNode = mix(grass.mul(vec3(0.36, 0.68, 0.21)), vertexColor().rgb, 0.2);
    const grit = texture(lawn, positionWorld.xz.mul(2.7)).r;
    this.trail.colorNode = vertexColor().rgb.mul(grit.mul(0.49).add(0.78));
    this.sandy.colorNode = vertexColor().rgb.mul(grit.mul(0.52).add(0.78));
    // Crossing wind and swell. Let the mip chain flatten distant waves instead
    // of aliasing an analytic sine into moving stripes out to the horizon.
    const drift = this.clock.mul(0.013);
    const swell = texture(
      lawn,
      positionWorld.xz.mul(vec2(0.008, 0.037)).add(vec2(drift.mul(0.35), drift.negate())),
    ).g;
    const chop = texture(
      lawn,
      vec2(
        positionWorld.x.sub(positionWorld.z.mul(0.24)).mul(0.021).sub(drift),
        positionWorld.z.add(positionWorld.x.mul(0.12)).mul(0.106).sub(drift.mul(3.7)),
      ),
    ).r;
    const peak = swell.mul(0.6).add(chop.mul(0.4));
    const water = vertexColor().rgb.mul(peak.mul(1.4).add(0.36));
    this.lake.colorNode = mix(water, vec3(0.82, 0.96, 0.99), peak.smoothstep(0.61, 0.86).mul(0.62));
    this.sports = new LakefrontSport(course);
    this.fleet = new LakefrontFleet(course, this.waterLevel);
    this.root.add(this.sports.root, this.fleet.root);
    this.kit = new CourseCyclistKit(this.plain, body, false, true);
    this.bikes = [0x619c85, 0xce8358].map((jersey, index) => {
      const rider = this.kit.make(new Color(jersey), 43 + index * 12, false, 0.56);
      rider.group.add(this.fleet.hireBike());
      this.root.add(rider.group);
      return rider;
    });
    this.foam.frustumCulled = false;
    this.root.add(this.foam, this.fog);
  }
  update(metres: number, time: number) {
    this.clock.value = time;
    const first = Math.floor((metres - 12) / 4.5);
    for (let n = 0; n < this.foam.count; n++) {
      const i = first + n;
      const station = i * 4.5;
      const phase = time * 1.54 + i * 1.76;
      const lane = -(shore(station) + 0.65 + 0.45 * Math.cos(phase));
      const p = this.course.place(station, lane, this.sample);
      const h = this.waterLevel + 0.32 + 0.26 * Math.sin(phase);
      this.pose.position.set(p.x, h, p.z);
      this.pose.rotation.set(-0.65, p.heading + Math.PI / 2, 0, 'YXZ');
      this.pose.scale.set(6.3, 1.4 + 0.91 * Math.sin(phase), 1);
      this.pose.updateMatrix();
      this.foam.setMatrixAt(n, this.pose.matrix);
      if (n === 9) this.drawn.lakeBreakerHeight = this.pose.position.y;
    }
    this.foam.instanceMatrix.needsUpdate = true;
    this.sports.update(metres, time);
    this.fleet.update(metres, time);
    this.drawn.skatePush = this.sports.skatePush;
    this.drawn.runnerReach = this.sports.runnerReach;
    this.drawn.volleyballHeight = this.sports.volleyballHeight;
    this.drawn.sailingMetres = this.fleet.sailingMetres;
    this.drawn.sailboatRoll = this.fleet.sailboatRoll;
    this.drawn.pierWheelTurn = this.fleet.pierWheelTurn;
    const base = Math.floor((metres - 5.7 * time - 47) / 62);
    this.drawn.divvyStation = null;
    for (let i = base; i < base + 2; i++) {
      const bike = this.bikes[mod(i, 2)]!,
        station = i * 62 + time * 5.7 + 47;
      bike.group.visible =
        station >= 0 && station < this.course.file.lengthMetres && station > metres - 18;
      if (!bike.group.visible) continue;
      const p = this.course.place(station, 1.06 + 0.16 * Math.sin(i * 1.92), this.sample);
      bike.group.position.set(p.x, p.y, p.z);
      bike.group.rotation.set(p.pitch, p.heading, 0, 'YXZ');
      bike.pose(time * 6.8 + i);
      if (this.drawn.divvyStation === null) this.drawn.divvyStation = station;
    }
    this.fog.visible = metres > 4970 && metres < 6420;
    if (this.fog.visible) {
      const p = this.course.place(metres + 172, -95, this.sample);
      this.fog.position.set(p.x, this.waterLevel + 10, p.z + 5 * Math.sin(time * 0.11));
      this.fog.rotation.y = p.heading + 0.36;
    }
  }
  sightline(metres: number, camera: Vector3, ahead: CoursePlace) {
    for (const [centre, span, lane, eye, pitch, back, across] of stops) {
      const gap = Math.abs(metres - centre);
      if (gap >= 97) continue;
      const share = 1 - smooth(11, 97, gap);
      const rider = this.course.place(metres, 0, this.origin);
      const goal = this.course.place(metres + span, lane, this.sample);
      roadView(camera, ahead, rider, goal.x, goal.z, share, eye, pitch, back);
      // Keep the bike on the path while revealing the far side of the lower tiers.
      ahead.x -= share * across * Math.cos(rider.heading);
      ahead.z += share * across * Math.sin(rider.heading);
      break;
    }
  }
  report() {
    return this.drawn;
  }
  dispose() {
    this.sports.dispose();
    this.fleet.dispose();
    for (const rider of this.bikes) for (const resource of rider.owned) resource.dispose();
    this.kit.dispose();
    for (const item of [
      ...this.images,
      ...Object.values(this.materials),
      this.spray,
      this.foamInk,
      this.foam.geometry,
      this.foam,
      this.haze,
      this.fog.geometry,
      this.fog.material,
      this.plain,
    ])
      item.dispose();
    this.root.clear();
  }
}
