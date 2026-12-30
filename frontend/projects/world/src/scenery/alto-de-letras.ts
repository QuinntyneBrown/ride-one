import { roadView } from './road-view';
import { cameraPosition, mix, positionWorld, texture, uniform, vec3, vertexColor } from 'three/tsl';
import {
  Color,
  DoubleSide,
  Fog,
  Group,
  InstancedMesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  MeshLambertMaterial,
  MirroredRepeatWrapping,
  Object3D,
  PlaneGeometry,
  SRGBColorSpace,
  TextureLoader,
  type DirectionalLight,
  type FogExp2,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import { CourseCyclistKit, type RiderModel } from '../course-cyclist';
import type { Course, CoursePlace } from './course';
import { LetrasHarvest } from './letras-harvest';
import { LetrasTraffic } from './letras-traffic';
import type { RiderBody } from '../rider-body';
import { canvasTexture } from './world-kit';

const point = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
// Station, sightline across the road, camera height and height of the look-ahead over the grade.
const stops = [
  [80, 5, 2.09, 1.24],
  [3620, -2.1, 2.05, 2.2],
  [7680, -13, 2.32, 2.68],
  [11840, -1.8, 2.18, 2.27],
  [16920, -6.2, 2.58, 1.88],
  [21490, 5.2, 2.07, 1.64],
] as const;
export class AltoDeLetras {
  readonly root = new Group();
  private readonly skyline = new MeshBasicNodeMaterial({
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
    fog: false,
    color: 0xd3dcd0,
  });
  private readonly leaves = new MeshBasicMaterial({
    side: DoubleSide,
    alphaTest: 0.46,
    color: 0xccd69b,
  });
  private readonly canopy = new MeshBasicMaterial({
    color: 0xaccaaa,
    side: DoubleSide,
    alphaTest: 0.45,
  });
  private readonly soil = new MeshBasicNodeMaterial({ side: DoubleSide });
  private readonly disc = new MeshBasicMaterial({ side: DoubleSide, fog: false, color: 0xffefca });
  private readonly walls = new MeshBasicMaterial({ side: DoubleSide });
  private readonly tarmac = new MeshBasicNodeMaterial({ side: DoubleSide });
  private readonly overcast = uniform(0);
  private readonly sky = new MeshBasicNodeMaterial({
    vertexColors: true,
    fog: false,
    depthWrite: false,
    side: DoubleSide,
    toneMapped: false,
  });
  readonly materials = {
    Cordillera: this.skyline,
    CloudForest: this.canopy,
    AndesBank: this.soil,
    Sun: this.disc,
    LetrasFlora: this.leaves,
    FresnoWalls: this.walls,
    Ruta50: this.tarmac,
    Sky: this.sky,
  };
  private readonly mistMap = canvasTexture(256, 96, (g) => {
    // A broad bank with scalloped edges, fading to zero inside the plane.
    g.scale(2.4, 1);
    for (let i = 0; i < 35; i++) {
      const x = 32 + ((i * 43) % 42),
        y = 33 + ((i * 19) % 25),
        r = 19 + ((i * 7) % 11);
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, 'rgba(225,233,227,.081)');
      grad.addColorStop(1, 'rgba(224,231,224,0)');
      g.fillStyle = grad;
      g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
  });
  private readonly haze = new MeshBasicMaterial({
    map: this.mistMap,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    fog: false,
  });
  private readonly clouds = new InstancedMesh(new PlaneGeometry(1, 1), this.haze, 16);
  private readonly kit: CourseCyclistKit;
  private readonly riders: RiderModel[];
  private readonly plain = new MeshLambertMaterial({ vertexColors: true });
  private readonly harvest: LetrasHarvest;
  private readonly vehicles: LetrasTraffic[];
  private readonly vehicleMap: Texture;
  private readonly pose = new Object3D();
  private readonly p = point();
  private readonly rider = point();
  private readonly dusk = new Color(0xb8c4c5);
  private readonly drawn = {
    chivaStation: null as number | null,
    lorryStation: null as number | null,
    localCyclist: null as number | null,
    cloudDrift: null as number | null,
    pickingHeight: null as number | null,
    wingAngle: null as number | null,
    tyreAngle: null as number | null,
    vehicleLane: null as number | null,
    nearestCyclistLane: null as number | null,
  };
  static async load(course: Course, body: RiderBody) {
    const loader = new TextureLoader();
    const names = [
      'letras-cordillera',
      'letras-flora',
      'letras-paint',
      'goldengate-lawn',
      'letras-canopy',
      'letras-loam',
      'letras-tussocks',
    ];
    const result = await Promise.allSettled(
      names.map((n) => loader.loadAsync('courses/' + n + '.webp')),
    );
    const images: Texture[] = [];
    for (const r of result) if (r.status === 'fulfilled') images.push(r.value);
    const error = result.find((r) => r.status === 'rejected');
    if (error) {
      for (const img of images) img.dispose();
      throw error.reason;
    }
    return new AltoDeLetras(course, body, images);
  }
  private constructor(
    private readonly course: Course,
    body: RiderBody,
    private readonly images: Texture[],
  ) {
    const [ridge, plants, facades, grain, trees, loam, tussocks] = images as [
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
    ];
    for (const img of images) img.colorSpace = SRGBColorSpace;
    ridge.flipY = plants.flipY = facades.flipY = false;
    trees.flipY = false;
    this.canopy.map = trees;
    for (const surface of [loam, tussocks]) {
      surface.wrapS = surface.wrapT = MirroredRepeatWrapping;
      surface.anisotropy = 4;
    }
    const groundUv = positionWorld.xz.mul(0.18);
    const underfoot = mix(
      texture(loam, groundUv).rgb,
      texture(tussocks, groundUv).rgb,
      positionWorld.y.sub(3280).div(255).clamp(0, 1),
    );
    this.soil.colorNode = vertexColor().rgb.mul(underfoot.mul(2.64).add(0.43));
    this.sky.colorNode = mix(vertexColor().rgb, vec3(0.64, 0.68, 0.68), this.overcast);
    this.skyline.map = ridge;
    // Fade the blue upper edge of the panorama into the changing weather above.
    this.skyline.opacityNode = positionWorld.y.mul(-1).add(5830).div(1880).clamp(0, 1);
    this.leaves.map = plants;
    this.walls.map = facades;
    this.vehicleMap = facades.clone();
    this.vehicleMap.flipY = true;
    this.vehicleMap.needsUpdate = true;
    this.vehicles = [
      new LetrasTraffic(this.vehicleMap, true),
      new LetrasTraffic(this.vehicleMap, false),
    ];
    for (const vehicle of this.vehicles) this.root.add(vehicle.body);
    grain.wrapS = grain.wrapT = MirroredRepeatWrapping;
    grain.anisotropy = 4;
    const grit = texture(grain, positionWorld.xz.mul(2.9)).r;
    const patches = texture(grain, positionWorld.xz.mul(0.137)).r;
    const glaze = positionWorld.sub(cameraPosition).normalize().y.abs().oneMinus().pow(8);
    this.tarmac.colorNode = vertexColor()
      .rgb.mul(grit.mul(0.51).add(patches.mul(0.5)).add(0.55))
      .add(vec3(0.043, 0.06, 0.079).mul(glaze).mul(this.overcast).mul(patches));
    this.kit = new CourseCyclistKit(this.plain, body, false, true);
    this.riders = [0xf2bd32, 0x3485ad, 0xd94e44].map((color, i) =>
      this.kit.make(new Color(color), 21 + i * 13, false, 0.58),
    );
    for (const rider of this.riders) this.root.add(rider.group);
    this.harvest = new LetrasHarvest(course);
    this.root.add(this.harvest.group);
    this.clouds.frustumCulled = false;
    this.root.add(this.clouds);
  }
  update(metres: number, time: number, sun: DirectionalLight, fog: Fog | FogExp2 | null) {
    const cold = Math.min(1, Math.max(0, (metres - 8800) / 11300));
    this.overcast.value = 0.88 * cold;
    this.skyline.color.setRGB(0.91 - 0.27 * cold, 0.91 - 0.18 * cold, 0.8 - 0.02 * cold);
    sun.intensity = 1.7 - 0.57 * cold;
    sun.color.setRGB(0.99 - 0.14 * cold, 0.89, 0.67 + 0.26 * cold);
    if (fog instanceof Fog) {
      fog.color.set(0xc5d3c1).lerp(this.dusk, cold);
      fog.far = 1450 - 1080 * cold;
    }
    const drawn = this.drawn;
    drawn.pickingHeight = drawn.wingAngle = null;
    this.harvest.update(metres, time, drawn);
    drawn.vehicleLane = drawn.tyreAngle = drawn.chivaStation = drawn.lorryStation = null;
    for (let i = 0; i < this.vehicles.length; i++) {
      const vehicle = this.vehicles[i]!;
      // The bus and lorry climb at 12 km/h. A new vehicle comes into view up the road
      // after the last has passed well behind the camera. Neither reverses on the climb.
      const anchor = i === 0 ? 3629 : 11851;
      const interval = i === 0 ? 206 : 219;
      const travel = time * (10 / 3);
      const first = anchor + travel;
      const station = first + interval * Math.ceil((metres - 22 - first) / interval);
      vehicle.body.visible = Math.abs(station - anchor) < 295;
      if (!vehicle.body.visible) continue;
      const lane = 2.17;
      const p = this.course.pavedPlace(station, lane, this.p);
      vehicle.body.position.set(p.x, p.y, p.z);
      vehicle.body.rotation.set(p.pitch, p.heading, 0, 'YXZ');
      drawn.tyreAngle = vehicle.roll(travel);
      drawn.vehicleLane = lane;
      if (i === 0) drawn.chivaStation = station;
      else drawn.lorryStation = station;
    }
    drawn.nearestCyclistLane = drawn.localCyclist = null;
    for (let i = 0; i < this.riders.length; i++) {
      const model = this.riders[i]!;
      const offset = 7686 + time * 4.225 + i * 4.1;
      const station = Math.ceil((metres - 14 - offset) / 161) * 161 + offset;
      model.group.visible = station >= 0 && station < this.course.file.lengthMetres;
      if (!model.group.visible) continue;
      const lane = -1.28 - (i % 2) * 0.97 - i * 0.11;
      const p = this.course.pavedPlace(station, lane, this.p);
      model.group.position.set(p.x, p.y, p.z);
      model.group.rotation.set(p.pitch, p.heading, 0.027 * Math.sin(time * 7.5 + i), 'YXZ');
      model.pose(time * (7.3 + i * 0.18) + i);
      if (drawn.localCyclist === null) drawn.localCyclist = station;
      drawn.nearestCyclistLane = Math.max(drawn.nearestCyclistLane ?? -Infinity, lane);
    }
    this.drawn.cloudDrift = null;
    this.clouds.visible = metres > 8750;
    if (this.clouds.visible) {
      const first = Math.floor(metres / 37) - 1;
      for (let i = 0; i < 16; i++) {
        const j = first + i,
          station = j * 37;
        const drift = 20 * Math.sin(time * 0.12 + j);
        const across = j % 4 === 0 ? drift : -55 + drift - (j % 4) * 13;
        const p = this.course.place(station, across, this.p);
        this.pose.position.set(
          p.x,
          p.y + (j % 4 === 0 ? 4.9 : -9.3) + 1.4 * Math.sin(j + time * 0.12),
          p.z,
        );
        this.pose.rotation.set(0, p.heading + 0.19 * Math.sin(j), 0);
        // Let the rider emerge before the next cloud. A plane at the near
        // clip would otherwise form a straight line across the foreground.
        const far = Math.min(1, Math.max(0, (station - metres - 14) / 34));
        this.pose.scale.set(
          j % 4 === 0 ? 101 * far : 184,
          j % 4 === 0 ? 32 * far : 49 + 9 * (j % 3),
          1,
        );
        this.pose.updateMatrix();
        this.clouds.setMatrixAt(i, this.pose.matrix);
        if (i === 2) this.drawn.cloudDrift = this.pose.position.x;
      }
      this.clouds.instanceMatrix.needsUpdate = true;
      this.haze.opacity = 0.58 + 0.33 * cold;
    }
  }
  sightline(metres: number, camera: Vector3, ahead: CoursePlace) {
    // A moving target stays ahead as the rider passes the landmark. The old fixed
    // point could swing through a right angle in the last metres before a turn.
    for (const [at, offset, height, rise] of stops) {
      const gap = metres - at;
      const u = 1 - Math.abs(gap) / (gap < 0 ? 96 : 72);
      if (u <= 0) continue;
      const rider = this.course.place(metres, 0, this.rider);
      const target = this.course.place(metres + 34, offset, this.p);
      const grade = Math.tan(rider.pitch);
      const follow = 6.4;
      roadView(
        camera,
        ahead,
        rider,
        target.x,
        target.z,
        u * u * (3 - 2 * u),
        height - 1.8 - follow * grade,
        rise + 14 * grade,
        follow,
      );
      break;
    }
  }
  report() {
    return this.drawn;
  }
  dispose() {
    this.root.clear();
    this.harvest.dispose();
    for (const v of this.vehicles) v.dispose();
    for (const rider of this.riders) for (const item of rider.owned) item.dispose();
    this.kit.dispose();
    for (const item of [
      ...this.images,
      ...Object.values(this.materials),
      this.vehicleMap,
      this.mistMap,
      this.haze,
      this.clouds.geometry,
      this.clouds,
      this.plain,
    ])
      item.dispose();
  }
}
