import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { roadView } from './road-view';
import {
  BoxGeometry,
  Color,
  Float32BufferAttribute,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  MeshLambertNodeMaterial,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
} from 'three/webgpu';
import type { BufferGeometry, Texture, Vector3 } from 'three/webgpu';
import {
  color,
  mix,
  positionWorld,
  sin,
  smoothstep,
  texture,
  uniform,
  uv,
  vertexColor,
} from 'three/tsl';
import type { Course, CoursePlace } from './course';
// Continuous bearings in the rider’s moving frame. For the wharves the eye
// clears the parapet so a rider can see both water and the sunken terraces.
// distance, look ahead, right, height above street, aim height, follow distance
const views = [
  [140, 16.8, -17.4, 4.78, 0.71, 8.8],
  [4250, 250, 0, 2.38, 4.3, 8.4],
  [8360, 20, 13, 2.8, 4.92, 9.44],
  [12320, 21, 5.4, 3.2, 2.8, 7.56],
  [16780, 17, -16.3, 4.6, 0.7, 8.7],
  [22320, 24, -17.4, 4.5, 2.72, 9.45],
] as const;
const place = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });

export class UtrechtWharves {
  readonly root = new Group();
  readonly materials: Record<
    string,
    MeshBasicMaterial | MeshBasicNodeMaterial | MeshLambertNodeMaterial
  >;
  private readonly cargo = new Group();
  private readonly boat = new Group();
  private readonly kayak = new Group();
  private readonly paddle = new Group();
  private readonly clock = uniform(0);
  private readonly evening = uniform(0);
  private readonly daylight: MeshBasicMaterial[] = [];
  private readonly geometries: BufferGeometry[] = [];
  private readonly paint: MeshBasicMaterial[] = [];
  private readonly point = place();
  private readonly target = place();
  private readonly poses = {
    cargoTravel: null as number | null,
    boatTravel: null as number | null,
    paddleAngle: null as number | null,
  };
  static async load(course: Course, low: boolean) {
    const loader = new TextureLoader();
    const results = await Promise.allSettled(
      [
        'facades',
        'wharves',
        'tower',
        'bikes',
        'boat',
        'trees',
        'sky',
        'asphalt',
        'station-sign',
      ].map((n) => loader.loadAsync('courses/utrecht-' + n + '.webp')),
    );
    const maps = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    try {
      const e = results.find((r) => r.status === 'rejected');
      if (e) throw e.reason;
      return new UtrechtWharves(course, maps, low);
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
    const [homes, cellars, tower, bikes, craft, trees, sky, asphalt, stationSign] = maps;
    for (const m of maps) {
      m.flipY = false;
      m.colorSpace = SRGBColorSpace;
      m.anisotropy = low ? 2 : 4;
    }
    asphalt!.wrapS = asphalt!.wrapT = RepeatWrapping;
    const xz = positionWorld.xz;
    const aggregate = texture(asphalt!, xz.mul(0.45)).rgb;
    const red = new MeshBasicNodeMaterial({ side: DoubleSide });
    const patches = sin(xz.x.mul(0.084).add(sin(xz.y.mul(0.14))))
      .mul(0.5)
      .add(0.5);
    red.colorNode = mix(
      color(0x944b41),
      color(0xb76753),
      patches.mul(0.31).add(aggregate.r.mul(1.1)),
    );
    const kerb = uv().y.sub(0.5).abs();
    const paint = smoothstep(0.463, 0.468, kerb).sub(smoothstep(0.48, 0.485, kerb));
    const verge = smoothstep(0.489, 0.5, kerb);
    const distance = uv().x;
    // Broad canopy shadows and a short pool of shade inside the vault.
    const under = (at: number, radius: number) =>
      smoothstep(radius, radius + 4, distance.sub(at).abs()).oneMinus();
    const leaf = sin(xz.x.mul(1.1))
      .add(sin(xz.y.mul(1.76)))
      .add(aggregate.r.mul(6));
    const dapple = smoothstep(0.2, 2.3, leaf).mul(under(16805, 55));
    const shade = dapple
      .mul(0.31)
      .add(under(4500, 8.5).mul(0.58))
      .add(under(8386, 22).mul(0.24))
      .add(under(22330, 63).mul(0.19));
    red.colorNode = mix(red.colorNode, color(0xf6ddb3), paint.mul(0.89))
      .mul(verge.mul(-0.6).add(1))
      .mul(shade.oneMinus());
    const paving = new MeshBasicNodeMaterial({ side: DoubleSide });
    const brick = xz.y.mul(4.3).fract();
    const courseLine = xz.x.mul(2.0).add(xz.y.mul(4.3).floor().mul(0.5)).fract();
    const mortar = smoothstep(0.03, 0.1, brick).mul(smoothstep(0.025, 0.07, courseLine));
    paving.colorNode = mix(
      color(0x8e827b),
      mix(color(0x7b6055), color(0xa48d7c), aggregate.r.add(patches.mul(0.35))),
      mortar,
    );
    const water = new MeshBasicNodeMaterial({ side: DoubleSide });
    const ripple = sin(xz.x.mul(0.74).add(xz.y.mul(1.5)).add(this.clock.mul(1.12))).add(
      sin(xz.y.mul(0.87).sub(this.clock.mul(0.75))),
    );
    water.colorNode = mix(color(0x133938), color(0x4e8370), ripple.mul(0.13).add(0.48)).add(
      color(0xafbab3)
        .mul(smoothstep(1.88, 1.995, ripple))
        .mul(0.27),
    );
    // glTF flips V. Restore the lateral metre so light sits below each arch.
    const along = uv().x.add(ripple.mul(0.31));
    const across = uv().y.oneMinus().add(ripple.mul(0.18));
    const shadow = smoothstep(1, 6.8, along.sub(16808).abs()).mul(0.52).add(0.48);
    const belowBridge = smoothstep(0, 17, along.sub(22344).abs()).oneMinus();
    const twin = smoothstep(1.2, 3.4, across.sub(18.1).abs().sub(3.63).abs()).oneMinus();
    const glint = sin(across.mul(3.4).add(ripple)).mul(0.29).add(0.63);
    const edge = smoothstep(2.2, 7, across.sub(18).abs());
    const chop = sin(along.mul(2.7).add(ripple.mul(2)).add(across.mul(12)));
    const reflected = sin(along.mul(0.91).add(chop.mul(0.57)).add(ripple));
    const shine = smoothstep(0.65, 1, reflected).mul(smoothstep(0, 1, chop));
    const wet = water.colorNode.mul(shadow).mul(edge.mul(-0.59).add(1));
    const glimmer = mix(color(0xbcd3b0), color(0xffad2e), this.evening);
    water.colorNode = mix(
      wet.add(glimmer.mul(shine).mul(edge).mul(this.evening.mul(0.64).add(0.18))),
      color(0x185cff),
      belowBridge.mul(twin).mul(glint),
    );
    const flat = (map: Texture) => new MeshBasicMaterial({ map, side: DoubleSide });
    const cut = (map: Texture) => new MeshBasicMaterial({ map, side: DoubleSide, alphaTest: 0.58 });
    const clouds = new MeshBasicNodeMaterial({ side: DoubleSide, fog: false });
    const cloud = texture(sky!, uv().add(sin(this.clock.mul(0.007)).mul(0.005))).rgb;
    const sunset = mix(color(0xf2a16e), color(0x5d679b), smoothstep(0.05, 0.72, uv().y.oneMinus()));
    clouds.colorNode = mix(cloud, cloud.mul(sunset).add(color(0x3d3559)), this.evening);
    // The backs of the thin arch ribs and canopy rims are visible from below.
    // Keep the vertex paint and a light grain, with diffuse daylight through
    // pale roof panels and warm light from the café bulbs at the finish.
    const street = new MeshLambertNodeMaterial({ flatShading: true, side: DoubleSide });
    const tint = vertexColor().rgb;
    const pale = smoothstep(0.55, 0.9, tint.g).mul(smoothstep(0.5, 0.78, tint.b));
    const lamp = smoothstep(0.62, 0.78, tint.g)
      .mul(smoothstep(0.22, 0.56, tint.b).oneMinus())
      .mul(this.evening);
    street.colorNode = tint.mul(aggregate.r.mul(0.42).add(0.88));
    street.emissiveNode = tint.mul(pale.mul(0.68).add(lamp.mul(1.5)).add(0.2));
    const cellarStone = new MeshBasicNodeMaterial({ side: DoubleSide });
    const cellar = texture(cellars!, uv()).rgb;
    const windowLight = smoothstep(0.22, 0.47, cellar.r.sub(cellar.b)).mul(this.evening);
    cellarStone.colorNode = cellar
      .mul(this.evening.mul(-0.39).add(1))
      .add(color(0xffad45).mul(windowLight));
    const towerStone = flat(tower!);
    towerStone.color.setHex(0xb49880);
    const fronts = cut(homes!);
    const foliage = cut(trees!);
    this.daylight.push(fronts, foliage);
    this.materials = {
      Land: street,
      Fietspad: red,
      WharfPaving: paving,
      OudegrachtWater: water,
      WerfCellars: cellarStone,
      UtrechtGables: fronts,
      WharfElms: foliage,
      WharfBikes: cut(bikes!),
      Domtoren: towerStone,
      StationspleinSign: flat(stationSign!),
      UtrechtSky: clouds,
    };
    // Build the moving silhouettes once. One painted batch per body keeps
    // the double racks and water traffic cheap on the tablet.
    const shapes = new Map<Group, BufferGeometry[]>();
    const solid = (
      group: Group,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      l: number,
      col: number,
      angle = 0,
      roll = 0,
    ) => {
      const shape = new BoxGeometry(w, h, l);
      shape.rotateY(angle).rotateZ(roll).translate(x, y, z);
      const rgb = new Color(col);
      const count = shape.getAttribute('position').count;
      const colors = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) rgb.toArray(colors, i * 3);
      shape.setAttribute('color', new Float32BufferAttribute(colors, 3));
      const parts = shapes.get(group) ?? [];
      parts.push(shape);
      shapes.set(group, parts);
    };
    const profiles = (
      g: Group,
      map: Texture,
      index: number,
      count: number,
      l: number,
      h: number,
      width: number,
    ) => {
      const m = cut(map);
      this.paint.push(m);
      const geo = new PlaneGeometry(l, h);
      this.geometries.push(geo);
      const coords = geo.getAttribute('uv');
      for (let i = 0; i < coords.count; i++) {
        coords.setX(i, (index + 0.002 + 0.996 * coords.getX(i)) / count);
        coords.setY(i, 1 - coords.getY(i));
      }
      for (const dir of [-1, 1]) {
        const mesh = new Mesh(geo, m);
        mesh.position.set((dir * width) / 2, h / 2, 0);
        mesh.rotation.y = (dir * Math.PI) / 2;
        g.add(mesh);
      }
    };
    profiles(this.cargo, bikes!, 1, 3, 2.85, 1.84, 0.43);
    solid(this.cargo, 0, 0.65, -0.48, 0.52, 0.39, 0.91, 0x995636);
    solid(this.cargo, 0, 0.84, -0.48, 0.56, 0.06, 0.97, 0xcc9a65);
    profiles(this.boat, craft!, 0, 2, 8.4, 2.15, 1.77);
    solid(this.boat, 0, 0.4, 0, 1.72, 0.49, 7.85, 0x213e3c);
    solid(this.boat, 0, 0.67, 0, 1.82, 0.12, 7.89, 0xf7e9c7);
    solid(this.boat, 0, 0.17, 0, 1.78, 0.12, 7.82, 0xb3322b);
    for (let i = 0; i < 4; i++) {
      const z = -1.95 + i * 1.36;
      solid(this.boat, 0, 0.79, z, 1.53, 0.16, 0.36, 0x805a46);
      for (const side of [-1, 1]) {
        solid(this.boat, side * 0.88, 1.26, z, 0.052, 1.04, 0.062, 0xfdedca);
        solid(this.boat, side * 0.96, 0.53, z, 0.13, 0.44, 0.14, 0xffba35);
      }
    }
    solid(this.boat, 0, 1.91, 0, 1.02, 0.075, 4.42, 0xeae6d6);
    for (const side of [-1, 1]) {
      solid(this.boat, side * 0.71, 1.83, 0, 0.48, 0.079, 4.42, 0x91b8c1, 0, -side * 0.36);
      solid(this.boat, side * 1.18, 0.084, 3.6, 0.079, 0.029, 4, 0x91c7be, side * 0.19);
    }
    this.paddle.position.set(0, 0.68, 0.1);
    profiles(this.kayak, craft!, 1, 2, 4.15, 1.09, 0.4);
    solid(this.kayak, 0, 0.16, 0, 0.48, 0.19, 3.88, 0xf24a20);
    solid(this.kayak, 0, 0.27, 1.14, 0.43, 0.1, 1.33, 0xffba12);
    solid(this.paddle, 0, 0, 0, 2.11, 0.055, 0.07, 0x75563c);
    for (const dir of [-1, 1]) {
      solid(this.paddle, dir * 1.02, 0, 0, 0.45, 0.14, 0.11, 0xc94d30);
      solid(this.kayak, dir * 0.41, 0.041, 1.66, 0.047, 0.023, 2.12, 0x8cc4b6, dir * 0.16);
    }
    const paintwork = new MeshBasicMaterial({ vertexColors: true });
    this.paint.push(paintwork);
    for (const [group, parts] of shapes) {
      const geometry = mergeGeometries(parts);
      for (const part of parts) part.dispose();
      this.geometries.push(geometry);
      group.add(new Mesh(geometry, paintwork));
    }
    this.kayak.add(this.paddle);
    this.root.add(this.cargo, this.boat, this.kayak);
    this.update(0, 0);
  }
  update(metres: number, t: number) {
    this.clock.value = t;
    const last = Math.max(0, Math.min(1, (metres - 21850) / 380));
    const dusk = last * last * (3 - 2 * last);
    if (dusk !== this.evening.value) {
      this.evening.value = dusk;
      for (const m of this.daylight)
        m.color.setRGB(1 - dusk * 0.46, 1 - dusk * 0.57, 1 - dusk * 0.41);
    }
    this.cargo.visible = Math.abs(metres - 12320) < 390;
    if (this.cargo.visible) {
      const p = this.course.place(12337.6, 5.3 + 0.68 * Math.sin(t * 0.34), this.point);
      this.cargo.position.set(p.x, p.y + 0.05, p.z);
      this.cargo.rotation.set(0, p.heading + Math.PI / 2 + 0.07 * Math.sin(t * 0.1), 0);
      this.poses.cargoTravel = p.x;
    }
    const opening = metres < 500;
    this.boat.visible = opening || Math.abs(metres - 16780) < 480;
    this.kayak.visible = Math.abs(metres - 16780) < 470;
    if (this.boat.visible) {
      const p = this.course.place(
        (opening ? 156 : 16794) + 7.5 * Math.sin(t * 0.108),
        -19.9,
        this.point,
      );
      this.boat.position.set(p.x, p.y - 3.43 + 0.045 * Math.sin(t * 0.8), p.z);
      this.boat.rotation.set(0, p.heading, Math.sin(t * 0.73) * 0.021);
      this.poses.boatTravel = this.boat.position.x + this.boat.position.z;
    }
    if (this.kayak.visible) {
      const p = this.course.place(16790 + 6.8 * Math.sin(t * 0.12), -15.1, this.point);
      this.kayak.position.set(p.x, p.y - 3.38, p.z);
      this.kayak.rotation.y = p.heading;
      this.paddle.rotation.z = Math.sin(t * 1.87) * 0.51;
      this.poses.paddleAngle = this.paddle.rotation.z;
    }
  }
  frameView(metres: number, camera: Vector3, ahead: CoursePlace) {
    for (const [at, forward, lane, height, aim, distance] of views) {
      const gap = Math.abs(at - metres);
      if (gap >= 65) continue;
      const r = this.course.place(metres, 0, this.point);
      const p = this.course.place(metres + forward, lane, this.target);
      const t = Math.min(1, (65 - gap) / 52);
      const weight = t * t * (3 - 2 * t);
      roadView(camera, ahead, r, p.x, p.z, weight, height - 1.8, aim, distance);
      break;
    }
  }
  report() {
    return this.poses;
  }
  dispose() {
    this.root.clear();
    for (const a of [
      ...this.maps,
      ...this.geometries,
      ...this.paint,
      ...Object.values(this.materials),
    ])
      a.dispose();
  }
}
