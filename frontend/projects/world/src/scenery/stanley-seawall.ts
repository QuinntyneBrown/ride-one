import { gradeView } from './road-view';
import { makeVessels } from './stanley-vessels';
import {
  DoubleSide,
  Group,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  MeshLambertNodeMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import {
  cameraPosition,
  color,
  mix,
  normalFlat,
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
// Aim beyond subjects on the water so the chase arc stays over the path.
const views = [
  [100, 135, 2.6, 0.8],
  [1090, 1114, -7.6, 3.6],
  [2040, 2068, 3, 4.5],
  [3220, 3300, 26, 2.2],
  [4480, 4554, 25, 8.8],
  [5910, 6005, 42, 22],
] as const;
const scratch = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
export class StanleySeawall {
  readonly root = new Group();
  readonly materials = {
    Leaves: new MeshLambertNodeMaterial({ side: DoubleSide, flatShading: true }),
    Glow: new MeshBasicNodeMaterial(),
    SeawallPath: new MeshBasicNodeMaterial({ side: DoubleSide }),
    BurrardWater: new MeshBasicNodeMaterial({ side: DoubleSide }),
    ParkCedars: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.45 }),
    BrocktonPoles: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.4 }),
    NorthShoreRidges: new MeshBasicNodeMaterial({ side: DoubleSide, alphaTest: 0.4, fog: false }),
    StanleyCliffs: new MeshBasicNodeMaterial({ side: DoubleSide }),
    SiwashBasalt: new MeshBasicNodeMaterial({ side: DoubleSide }),
    SeawallPaint: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.36 }),
  };
  private readonly ship = new Group();
  private readonly boat = new Group();
  private readonly boom = new Group();
  private readonly vessels = makeVessels(this.boat, this.boom, this.ship);
  private readonly reflection: ReturnType<typeof reflector>;
  private readonly simpleWater: typeof this.materials.BurrardWater.colorNode;
  private readonly reflectedWater: typeof this.materials.BurrardWater.colorNode;
  private readonly wash = uniform(0);
  private readonly tide = uniform(0);
  private readonly point = scratch();
  private readonly target = scratch();
  private readonly poses = {
    boomAngle: null as number | null,
    shipTravel: null as number | null,
    washHeight: null as number | null,
  };
  static async load(course: Course, low: boolean) {
    const loader = new TextureLoader();
    const result = await Promise.allSettled(
      [
        'stanleypark-cedars',
        'stanleypark-poles',
        'stanleypark-mountains',
        'stanleypark-paint',
        'fishhill-tarmac',
        'stanleypark-water',
        'hoover-volcanic-rock',
        'fuji-moss',
      ].map((n) => loader.loadAsync('courses/' + n + '.webp')),
    );
    const maps = result.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const err = result.find((r) => r.status === 'rejected');
    if (err) {
      for (const m of maps) m.dispose();
      throw err.reason;
    }
    return new StanleySeawall(course, maps, low);
  }
  private constructor(
    private readonly course: Course,
    private readonly maps: Texture[],
    low: boolean,
  ) {
    for (const m of maps) {
      m.flipY = false;
      m.colorSpace = SRGBColorSpace;
    }
    const [cedar, poles, ridge, paint, path, water, basalt, forest] = maps as [
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
    ];
    const coast = positionWorld.xz;
    const sun = vec3(...course.file.sun);
    const view = positionWorld.sub(cameraPosition).normalize();
    this.materials.Glow.colorNode = vertexColor().rgb.mul(3);
    this.materials.ParkCedars.map = cedar;
    this.materials.ParkCedars.color.setHex(0x87bb9a);
    this.materials.BrocktonPoles.map = poles;
    this.materials.SeawallPaint.map = paint;

    // The cliff and sea stack use the same rock, darker and mossy under
    // the forest, with brighter salt-streaked faces on the exposed sea stack.
    basalt.wrapS = basalt.wrapT = RepeatWrapping;
    const rock = texture(basalt).rgb;
    const ledges = sin(positionWorld.y.mul(2.4).add(coast.x.mul(0.4)))
      .mul(0.12)
      .add(0.88);
    const facet = normalFlat.y.mul(0.5).add(0.8);
    this.materials.StanleyCliffs.colorNode = rock.mul(vec3(0.55, 0.8, 0.75)).mul(ledges);
    this.materials.SiwashBasalt.colorNode = rock
      .mul(facet)
      .mul(ledges)
      .mul(vec3(1.2, 1.32, 1.46));
    const peaks = texture(ridge);
    const haze = positionWorld.y.smoothstep(0, 590).oneMinus().mul(0.27).add(0.05);
    this.materials.NorthShoreRidges.colorNode = mix(
      peaks.rgb.mul(vec3(0.64, 0.91, 1.32)),
      color(0xf4b99b),
      haze,
    );
    this.materials.NorthShoreRidges.opacityNode = peaks.a;

    // A second grain scale breaks up the short asphalt repeat. Project cedar
    // silhouettes from the inland verge, fading them out across the path.
    path.wrapS = path.wrapT = RepeatWrapping;
    path.anisotropy = low ? 2 : 4;
    const asphalt = mix(
      texture(path, coast.mul(0.48)).rgb,
      texture(path, coast.mul(0.116)).rgb,
      0.29,
    );
    const canopy = texture(
      cedar,
      vec2(
        coast.x.mul(0.046).add(coast.y.mul(0.11)),
        coast.y.mul(0.057).sub(coast.x.mul(0.14)),
      ).fract(),
    ).a;
    // Project leaf litter across the whole bank so adjacent sections share
    // their texture coordinates. Shear the projection up the cedar bark.
    forest.wrapS = forest.wrapT = RepeatWrapping;
    const cover = texture(forest, coast.mul(0.38).add(positionWorld.y.mul(0.18)));
    this.materials.Leaves.colorNode = vertexColor()
      .rgb.mul(cover.g.mul(7).add(0.28))
      .mul(canopy.mul(0.48).oneMinus());
    const shade = canopy.mul(uv().x.smoothstep(0.06, 0.95)).mul(0.63);
    const forward = view.xz.normalize().dot(sun.xz.normalize()).max(0);
    const sheen = forward.pow(26).mul(view.y.abs().oneMinus().pow(4));
    this.materials.SeawallPath.colorNode = asphalt
      .mul(vec3(0.67, 0.76, 0.9))
      .add(color(0xffb06c).mul(sheen).mul(0.28))
      .mul(shade.oneMinus());

    // Opposing swells move on the race clock. Use the same distorted
    // highlight and foam on Low without drawing the scene a second time.
    water.wrapS = water.wrapT = RepeatWrapping;
    water.anisotropy = 4;
    const drift = vec2(this.tide.mul(0.006), this.tide.mul(0.0025));
    const near = texture(water, coast.mul(0.049).add(drift)).rgb;
    const far = texture(water, vec2(coast.y, coast.x.negate()).mul(0.019).sub(drift)).rgb;
    const ripples = near.g.add(far.g).sub(0.32);
    const ocean = mix(near, far, 0.35).mul(vec3(0.09, 0.85, 1.15));
    const grazing = view.y.abs().oneMinus().pow(4);
    const light = forward.pow(68).mul(ripples.smoothstep(-0.03, 0.22).mul(3.3).add(0.2));
    const stack = course.place(4504, 19);
    const ring = coast
      .sub(vec2(stack.x, stack.z))
      .length()
      .sub(this.wash.mul(3.4))
      .add(ripples.mul(4));
    const foam = ring.sub(6.4).abs().smoothstep(0.2, 1.65).oneMinus().mul(near.b);
    const sky = mix(color(0x196c86), color(0xffcd9f), grazing.mul(0.74));
    const surface = (reflection: typeof sky) =>
      mix(ocean, reflection, grazing.mul(0.43).add(0.2)).add(color(0xffb762).mul(light)).add(foam);
    this.simpleWater = surface(sky);
    // Three allocates the render target when the mirror first renders.
    // Keep the node ready for an upgrade from Low, outside Low's shader.
    // Burrard Inlet sits at −1 m throughout the graded course.
    const mirror = reflector({ resolutionScale: 0.5, bounces: false });
    mirror.target.position.y = -1;
    mirror.target.rotation.x = -Math.PI / 2;
    this.root.add(mirror.target);
    mirror.uvNode = screenUV.flipX().add(vec2(near.g.sub(far.g).mul(0.037), ripples.mul(0.12)));
    this.reflection = mirror;
    this.reflectedWater = surface(mix(sky, mirror.rgb, 0.86));
    this.setLowDetail(low);
    this.root.add(this.boat, this.ship);
    this.update(0, 0);
  }
  setLowDetail(low: boolean) {
    const ocean = this.materials.BurrardWater;
    const surface = low ? this.simpleWater : this.reflectedWater;
    if (ocean.colorNode === surface) return;
    ocean.colorNode = surface;
    ocean.needsUpdate = true;
  }
  private locate(g: Group, d: number, lane: number) {
    const p = this.course.place(d, lane, this.point);
    g.position.set(p.x, -1, p.z);
    g.rotation.y = p.heading;
  }
  update(metres: number, time: number) {
    this.tide.value = time * 0.82;
    this.boat.visible = Math.abs(metres - 2040) < 350;
    this.ship.visible = Math.abs(metres - 3220) < 440;

    if (this.boat.visible) {
      this.locate(this.boat, 2061 + 5 * Math.sin(time * 0.13), 19);
      this.boat.rotation.y += 0.98;
      this.boat.rotation.z = 0.042 * Math.sin(time * 1.31);
      this.boom.rotation.y = 0.42 + 0.19 * Math.sin(time * 0.82);
    }
    if (this.ship.visible) {
      this.locate(this.ship, 3274 + 21 * Math.sin(time * 0.051), 61);
      this.ship.rotation.y += 0.37;
    }
    this.wash.value = 0.03 + 0.145 * (1 + Math.sin(time * 1.23));
    this.poses.boomAngle = this.boat.visible ? this.boom.rotation.y : null;
    this.poses.shipTravel = this.ship.visible ? this.ship.position.x : null;
    this.poses.washHeight = Math.abs(metres - 4480) < 200 ? -1 + this.wash.value : null;
  }
  frameView(metres: number, camera: Vector3, ahead: CoursePlace) {
    gradeView(this.course, metres, camera, ahead, false, views, this.point, this.target);
  }
  report() {
    return this.poses;
  }
  dispose() {
    this.root.clear();
    this.reflection.dispose();
    this.vessels.dispose();
    for (const resource of [...this.maps, ...Object.values(this.materials)]) resource.dispose();
  }
}
