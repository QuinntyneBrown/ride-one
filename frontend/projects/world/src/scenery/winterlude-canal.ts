import { roadView } from './road-view';
import {
  BoxGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  OctahedronGeometry,
  PlaneGeometry,
  SRGBColorSpace,
  TextureLoader,
  SphereGeometry,
  RepeatWrapping,
  MeshStandardMaterial,
} from 'three/webgpu';
import type { BufferGeometry, Texture, Vector3 } from 'three/webgpu';
import {
  cameraPosition,
  color,
  hash,
  instanceIndex,
  mix,
  normalFlat,
  positionLocal,
  positionViewDirection,
  positionWorld,
  reflector,
  screenUV,
  sin,
  texture,
  uniform,
  uv,
  vec2,
  vec3,
  vertexColor,
} from 'three/tsl';
import type { Course, CoursePlace } from './course';
const place = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });

// The lake turn follows the canal itself. On the return lane the gallery
// is beside the rider at 11.32 km, so show it on the approach.
const views = [
  [0, 24, 1.3, 0.68],
  [140, 290, 85, 1.85],
  [2260, 2292, 5, 1.6],
  [4120, 4155, 13, 0.7],
  [6320, 6352, 10, 0.9],
  [11294, 11320, 2, 0.65],
] as const;
export class WinterludeCanal {
  readonly root = new Group();
  readonly materials: Record<string, MeshBasicNodeMaterial | MeshBasicMaterial>;
  private readonly geometries: BufferGeometry[] = [];
  private readonly paint: (MeshBasicMaterial | MeshBasicNodeMaterial | MeshStandardMaterial)[] = [];

  private readonly layers: [InstancedMesh, InstancedMesh, InstancedMesh];
  private readonly matrix = new Matrix4();
  private readonly point = place();
  private readonly target = place();
  private readonly skaters: {
    body: Group;
    parts: Mesh<BufferGeometry, MeshStandardMaterial>[];
    blades: Mesh[];
    legs: Group[];
    arms: Group[];
    lane: number;
    offset: number;
  }[] = [];
  private readonly cloth = new PlaneGeometry(1.8, 0.86, 6, 2);
  private readonly uplight = uniform(0);
  private readonly seconds = uniform(0);
  private readonly flurries?: InstancedMesh;
  private readonly ice = new MeshBasicNodeMaterial({ side: DoubleSide });
  private readonly simpleIce: typeof this.ice.colorNode;
  private readonly polishedIce: typeof this.ice.colorNode;
  private readonly reflection?: ReturnType<typeof reflector>;
  private readonly poses = { skateAngle: 0, flagTip: 0, lightLevel: 0 };
  static async load(course: Course, low: boolean) {
    const loader = new TextureLoader();
    const result = await Promise.allSettled(
      ['ice', 'skyline', 'trees', 'sculptures', 'signs'].map((k) =>
        loader.loadAsync('courses/winterlude-' + k + '.webp'),
      ),
    );
    const maps = result.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    try {
      const e = result.find((r) => r.status === 'rejected');
      if (e) throw e.reason;
      return new WinterludeCanal(course, maps, low);
    } catch (e) {
      for (const m of maps) m.dispose();
      throw e;
    }
  }
  private constructor(
    private readonly course: Course,
    private readonly maps: Texture[],
    low: boolean,
  ) {
    const [ice, sky, trees, sculptures, signs] = maps;
    for (const m of maps) {
      m.flipY = false;
      m.colorSpace = SRGBColorSpace;
      m.anisotropy = low ? 2 : 4;
    }
    ice!.wrapS = ice!.wrapT = RepeatWrapping;
    const xz = positionWorld.xz;

    // Scratches stay fixed on the canal. At grazing angles polished ice picks up
    // the pink horizon and a streak of light along the bearing of the setting sun.
    const scratches = texture(ice!, xz.mul(0.092)).rgb;
    const view = positionWorld.sub(cameraPosition).normalize();
    const sun = vec3(...course.file.sun);
    const grazing = view.y.abs().oneMinus().pow(3);
    const sunPath = view.xz.normalize().dot(sun.xz.normalize()).max(0).pow(54);
    const glint = sunPath.mul(grazing).mul(color(0xff9a62)).mul(0.86);
    const pigment = scratches.mul(vec3(0.33, 0.49, 0.77));
    const sheen = mix(color(0x627da5), color(0xf0c1b7), grazing);
    const reflectance = grazing.mul(0.34).add(0.44);
    const surface = (reflection: typeof sheen) =>
      mix(pigment, reflection, reflectance).add(glint).mul(vertexColor().rgb);
    this.simpleIce = surface(sheen);
    this.polishedIce = this.simpleIce;
    if (!low) {
      // A single half-size planar reflection for all the ice chunks. Never
      // render the mirror recursively, or pay for a second scene pass on Low.
      const mirror = reflector({ resolutionScale: 0.5, bounces: false });
      mirror.target.position.y = course.pavedPlace(0, 0, this.point).y;
      mirror.target.rotation.x = -Math.PI / 2;
      this.root.add(mirror.target);
      this.reflection = mirror;
      const ripple = scratches.r.sub(0.45).mul(vec2(0.008, 0.037));
      mirror.uvNode = screenUV.flipX().add(ripple);
      this.polishedIce = surface(mix(sheen, mirror.rgb, 0.86));

      // Wrap a fixed field of flakes around the camera without streaming transforms.
      const flake = new OctahedronGeometry(0.012);
      const powder = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
      const drift = hash(instanceIndex).add(this.seconds.mul(0.008));
      const across = vec2(drift, hash(instanceIndex.add(2000)))
        .sub(cameraPosition.xz.div(36))
        .fract()
        .sub(0.5)
        .mul(36)
        .add(cameraPosition.xz);
      const fall = hash(instanceIndex.add(4000)).sub(this.seconds.mul(0.078)).fract();
      const level = fall.mul(9).add(mirror.target.position.y);
      powder.positionNode = positionLocal.add(vec3(across.x, level, across.y));
      powder.opacityNode = positionWorld.sub(cameraPosition).length().smoothstep(1, 4).mul(0.7);
      this.flurries = new InstancedMesh(flake, powder, 1800);
      this.flurries.frustumCulled = false;
      this.root.add(this.flurries);
      this.geometries.push(flake);
      this.paint.push(powder);
    }
    this.setLowDetail(low);

    // Keep the blue depths and frost from Blender. Each facet catches the
    // sky at glancing angles and transmits the cycling uplight from the plinth.
    const dragon = new MeshBasicNodeMaterial();
    const rim = normalFlat.dot(positionViewDirection).abs().oneMinus().pow(2);
    const height = positionWorld.y.sub(course.pavedPlace(0, 0, this.point).y);
    const lamp = mix(color(0x52ebff), color(0x9c76ff), this.uplight);
    const crystal = vertexColor().rgb.mul(vec3(0.26, 0.62, 1.22));
    dragon.colorNode = crystal
      .mul(normalFlat.y.mul(0.48).add(0.73))
      .add(rim.mul(vec3(0.58, 1.3, 1.65)))
      .add(lamp.mul(height.mul(-1.6).exp()).mul(2.8));
    const snow = new MeshBasicNodeMaterial({ side: DoubleSide });
    snow.colorNode = mix(
      color(0xcdd9e3),
      color(0xf0f3f0),
      sin(xz.x.mul(0.22).add(xz.y.mul(0.26)))
        .mul(0.18)
        .add(0.62),
    );
    const flat = (map: Texture, alphaTest = 0.48) =>
      new MeshBasicMaterial({ map, alphaTest, side: DoubleSide });
    const bulbs = new MeshBasicNodeMaterial();
    bulbs.colorNode = vertexColor().rgb.mul(2.65);
    this.materials = {
      Glow: bulbs,
      RideauIce: this.ice,
      RideauDragon: dragon,
      RideauSnow: snow,
      OttawaTrees: flat(trees!, 0.9),
      WinterCarvings: flat(sculptures!),
      RideauSigns: flat(signs!),
      OttawaSkyline: flat(sky!),
    };
    const ball = new SphereGeometry(1, 9, 7),
      block = new BoxGeometry();
    this.geometries.push(ball, block, this.cloth);
    const paint = (color: number) => {
      const m = new MeshStandardMaterial({ color, roughness: 0.92 });
      this.paint.push(m);
      return m;
    };
    const steel = paint(0xb3bdc5),
      boots = paint(0x353942),
      mitts = paint(0x454954),
      skin = [paint(0xd5aa88), paint(0xb08164), paint(0x89644e)],
      coats = [0xaa4847, 0x3c6b7a, 0xb5914e, 0x65557c, 0x38705e].map(paint);
    const shape = (
      g: Group,
      geom: BufferGeometry,
      mat: MeshStandardMaterial,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      l: number,
    ) => {
      const mesh = new Mesh(geom, mat);
      mesh.position.set(x, y, z);
      mesh.scale.set(w, h, l);
      g.add(mesh);
      return mesh;
    };
    const count = low ? 16 : 22;
    const patch = new PlaneGeometry(1.12, 2.9).rotateX(-Math.PI / 2).rotateY(0.67);
    const shade = new MeshBasicNodeMaterial({
      color: 0x243d58,
      transparent: true,
      depthWrite: false,
    });
    shade.opacityNode = uv().sub(0.5).length().smoothstep(0.05, 0.5).oneMinus().mul(0.42);
    this.geometries.push(patch);
    this.paint.push(shade);
    const fabric = paint(0xffffff);
    this.layers = [
      new InstancedMesh(ball, fabric, 14 * count),
      new InstancedMesh(block, fabric, 2 * count),
      new InstancedMesh(patch, shade, count),
    ];
    for (const layer of this.layers) {
      layer.frustumCulled = false;
      this.root.add(layer);
    }
    for (let j = 0; j < count; j++) {
      const g = new Group(),
        coat = coats[j % 5]!,
        hat = coats[(j + 2) % 5]!;
      shape(g, ball, coat, 0, 1.08, -0.064, 0.235, 0.34, 0.185);
      shape(g, ball, skin[j % 3]!, 0, 1.54, -0.14, 0.132, 0.161, 0.128);
      shape(g, ball, hat, 0, 1.64, -0.13, 0.141, 0.096, 0.143);
      shape(g, ball, hat, 0, 1.73, -0.13, 0.044, 0.054, 0.047);
      const legs: Group[] = [],
        arms: Group[] = [];
      for (const sign of [-1, 1]) {
        const leg = new Group();
        leg.position.set(sign * 0.115, 0.86, 0.02);
        shape(leg, ball, boots, 0, -0.18, -0.07, 0.092, 0.23, 0.102);
        shape(leg, ball, mitts, 0, -0.51, 0.005, 0.073, 0.22, 0.078);
        shape(leg, ball, boots, 0, -0.705, -0.05, 0.093, 0.093, 0.159);
        shape(leg, block, steel, 0, -0.8, -0.052, 0.018, 0.069, 0.32);
        g.add(leg);
        legs.push(leg);
        const arm = new Group();
        arm.position.set(sign * 0.2, 1.32, -0.06);
        shape(arm, ball, coat, 0.032 * sign, -0.17, -0.01, 0.075, 0.2, 0.075);
        shape(arm, ball, mitts, 0.048 * sign, -0.32, -0.095, 0.064, 0.095, 0.074);
        g.add(arm);
        arms.push(arm);
      }
      const size = (j % 5 === 4 ? 0.75 : 0.97) + (j % 3) * 0.025;
      g.scale.setScalar(size);
      // Keep the articulated rigs off scene. Only the three batches draw.
      const parts: Mesh<BufferGeometry, MeshStandardMaterial>[] = [];
      g.traverse((part) => {
        if (part instanceof Mesh) parts.push(part);
      });
      this.skaters.push({
        body: g,
        parts,
        blades: parts.filter((part) => part.geometry === block),
        legs,
        arms,
        lane: [-3.85, 3.5, 3.1, -3.25][j % 4]!,
        offset: 7 + j * 12.3,
      });
    }
    const flag = new Group(),
      f = course.place(4153, -14.7, this.point);
    flag.position.set(f.x, f.y, f.z);
    flag.rotation.y = f.heading;
    shape(flag, block, steel, 0, 2.6, 0, 0.078, 5.2, 0.078);
    this.cloth.translate(0.9, -0.43, 0);
    const flagMat = new MeshBasicMaterial({ color: 0xb8444f, side: DoubleSide });
    this.paint.push(flagMat);
    const sheet = new Mesh(this.cloth, flagMat);
    sheet.position.y = 5.1;
    flag.add(sheet);
    this.root.add(flag);
    this.update(0, 0);
  }
  update(metres: number, t: number) {
    this.seconds.value = t;
    const [clothing, steel, shadows] = this.layers;
    for (const layer of this.layers) layer.count = 0;
    for (const [i, s] of this.skaters.entries()) {
      const phase = t * 1.62 + i * 2.1,
        speed = i % 4 === 2 ? -3.9 : 3.3,
        cycle = this.skaters.length * 12.3;
      const absolute = s.offset + t * speed,
        d = absolute + cycle * Math.floor((metres - absolute + cycle / 2) / cycle);
      s.body.visible = d >= 0 && d < this.course.length && Math.abs(d - metres) < cycle / 2 - 5;
      if (!s.body.visible) continue;
      const q = this.course.pavedPlace(d, s.lane + 0.42 * Math.sin(phase * 0.5), this.point);
      s.body.position.set(q.x, q.y, q.z);
      s.body.rotation.set(
        -0.045,
        q.heading + (speed < 0 ? Math.PI : 0),
        0.08 * Math.sin(phase),
        'YXZ',
      );
      for (const [side, leg] of s.legs.entries()) {
        const push = Math.sin(phase + side * Math.PI);
        leg.rotation.set(
          0.31 * push,
          0.05 * push,
          (side ? 1 : -1) * (0.14 + 0.37 * Math.max(0, push)),
        );
        s.arms[side]!.rotation.x = -0.48 * push;
      }
      s.body.updateMatrixWorld(true);
      // Lowest corner of each rotated unit box, including the skater's scale.
      let bottom = Infinity;
      for (const blade of s.blades) {
        const e = blade.matrixWorld.elements;
        bottom = Math.min(bottom, e[13] - 0.5 * (Math.abs(e[1]) + Math.abs(e[5]) + Math.abs(e[9])));
      }
      for (const part of s.parts) {
        const layer = part.geometry === steel.geometry ? steel : clothing;
        this.matrix.copy(part.matrixWorld);
        this.matrix.elements[13] += q.y + 0.001 - bottom;
        layer.setColorAt(layer.count, part.material.color);
        layer.setMatrixAt(layer.count++, this.matrix);
      }
      const size = s.body.scale.x;
      this.matrix
        .makeScale(size, 1, size)
        .setPosition(q.x - 0.45 * size, q.y + 0.007, q.z - 0.57 * size);
      shadows.setMatrixAt(shadows.count++, this.matrix);
      this.poses.skateAngle = s.legs[0]!.rotation.z;
    }
    for (const layer of this.layers) {
      layer.instanceMatrix.needsUpdate = true;
      if (layer.instanceColor) layer.instanceColor.needsUpdate = true;
    }
    const pos = this.cloth.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      pos.setZ(i, x * 0.17 * Math.sin(4 * x - 4.3 * t + pos.getY(i) * 0.5));
    }
    pos.needsUpdate = true;
    this.poses.flagTip = pos.getZ(6);
    const wave = 0.5 + 0.5 * Math.sin(t * 0.83);
    this.uplight.value = wave;
    this.poses.lightLevel = wave;
  }
  setLowDetail(low: boolean) {
    if (this.flurries) this.flurries.visible = !low;
    const surface = low ? this.simpleIce : this.polishedIce;
    if (this.ice.colorNode === surface) return;
    this.ice.colorNode = surface;
    this.ice.needsUpdate = true;
  }
  frameView(metres: number, camera: Vector3, ahead: CoursePlace, reducedMotion: boolean) {
    // On the two 10 m-radius turns a long chord cuts across the ice. Use
    // the smoothed local heading so the rider stays centred on both lanes.
    const rider = this.course.place(metres, 0, this.point);
    const x = Math.sin(rider.heading),
      z = Math.cos(rider.heading);
    camera.set(rider.x + 4.6 * x, rider.y + 1.8, rider.z + 4.6 * z);
    ahead.x = rider.x - 14 * x;
    ahead.z = rider.z - 14 * z;
    ahead.y = rider.y;
    if (reducedMotion) return;
    for (const [at, to, lane, pitch] of views) {
      const gap = Math.abs(at - metres);
      if (gap >= 42) continue;
      const target = this.course.place(to, lane, this.target);
      const t = Math.min(1, (42 - gap) / 30);
      roadView(camera, ahead, rider, target.x, target.z, t * t * (3 - 2 * t), 0, pitch, 5.4);
      break;
    }
  }
  report() {
    return this.poses;
  }
  dispose() {
    this.root.clear();
    this.reflection?.dispose();
    this.flurries?.dispose();
    for (const m of [
      ...this.layers,
      ...this.maps,
      ...this.geometries,
      ...this.paint,
      ...Object.values(this.materials),
    ])
      m.dispose();
  }
}
