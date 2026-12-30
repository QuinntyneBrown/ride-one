import {
  BoxGeometry,
  DoubleSide,
  Group,
  Float32BufferAttribute,
  InstancedMesh,
  Matrix4,
  Vector3,
  Color,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  TextureLoader,
  CylinderGeometry,
  AdditiveBlending,
} from 'three/webgpu';
import type { BufferGeometry, Texture } from 'three/webgpu';
import {
  cameraPosition,
  color,
  mix,
  positionWorld,
  sin,
  smoothstep,
  texture,
  uniform,
  uv,
  vec2,
  vertexColor,
} from 'three/tsl';
import type { Course, CoursePlace } from './course';
import { gradeView, roadView } from './road-view';
const place = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
const views = [
  [90, 177, 13, 21],
  [1720, 1754, -56, 3.8],
  [3380, 3413, -1, 2.1],
  [5160, 5222, -43, 6.5],
  [7180, 7670, -531, 108],
] as const;
export class VictoriaWaterfront {
  readonly root = new Group();
  readonly materials: Record<string, MeshBasicMaterial | MeshBasicNodeMaterial>;
  private readonly geometries: BufferGeometry[] = [];
  private readonly paint: (MeshBasicMaterial | MeshBasicNodeMaterial)[] = [];
  private readonly time = uniform(0);
  private readonly ferry = new Group();
  private readonly junk = new Group();
  private readonly freighter = new Group();
  private readonly tug = new Group();
  private readonly beams: Group[] = [];
  private readonly point = place();
  private readonly target = place();
  private readonly poses = {
    ferryTravel: null as number | null,
    freighterTravel: null as number | null,
    junkTravel: null as number | null,
    beamAngle: null as number | null,
  };
  static async load(course: Course, low: boolean) {
    const loader = new TextureLoader();
    const result = await Promise.allSettled(
      ['skyline', 'windows', 'fronts', 'plaques', 'visitors', 'ferry', 'junk'].map((k) =>
        loader.loadAsync('courses/victoria-' + k + '.webp'),
      ),
    );
    const maps = result.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    try {
      const e = result.find((r) => r.status === 'rejected');
      if (e) throw e.reason;
      return new VictoriaWaterfront(course, maps, low);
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
    const [sky, windows, fronts, plaques, visitors, ferry, junk] = maps;
    for (const m of maps) {
      m.flipY = false;
      m.colorSpace = SRGBColorSpace;
      m.anisotropy = low ? 2 : 4;
    }
    const xz = positionWorld.xz;
    const tiles = new MeshBasicNodeMaterial({ side: DoubleSide });
    const u = xz.x.mul(0.82).fract(),
      v = xz.y.mul(1.65).add(xz.x.mul(0.82).floor().mod(2).mul(0.5)).fract();
    const joint = smoothstep(0.005, 0.026, u.min(v));
    const stone = sin(xz.x.mul(0.82).floor().mul(7.51).add(xz.y.mul(1.65).floor().mul(3.19)));

    tiles.colorNode = mix(
      color(0x58596b),
      mix(
        color(0x787782),
        color(0x9d9291),
        sin(xz.x.mul(0.17).add(xz.y.mul(0.12)))
          .mul(0.5)
          .add(0.5),
      ),
      joint,
    )
      .mul(vertexColor().rgb)
      .mul(stone.mul(0.061).add(0.975));
    const water = new MeshBasicNodeMaterial({ side: DoubleSide });
    // Break up the original skyline's reflected band with short crossing wavelets.
    // One atlas lookup, with no mirror camera and no extra pass over the harbour.
    const ray = xz.sub(cameraPosition.xz);
    const bearing = ray.normalize();
    const chop = sin(xz.x.mul(0.51).add(xz.y.mul(1.2)).sub(this.time));
    const ripple = sin(xz.x.mul(0.31).add(this.time.mul(0.63)).add(xz.y.mul(1.9)).add(chop));
    const cross = sin(
      xz.y.mul(2.68).sub(xz.x.mul(0.18)).sub(this.time.mul(1.05)).add(ripple.mul(1.53)),
    );
    const crest = sin(xz.y.mul(5.41).add(xz.x.mul(1.16)).add(cross.mul(2.1)).add(this.time));
    const facets = cross.add(crest).add(ripple).mul(0.33);
    const glints = smoothstep(-0.12, 0.73, facets);
    const shore = texture(
      sky!,
      vec2(
        bearing.x.negate().mul(0.86).add(0.99).add(facets.mul(0.027)).add(ripple.mul(0.014)).abs(),
        cross.mul(0.067).add(0.898),
      ),
    ).rgb;
    // Boat lights spread towards the eye, narrowing where they meet each hull.
    const trail = (boat: Group, width: number, tint: number) => {
      const centre = uniform(boat.position).xz.sub(cameraPosition.xz);
      const forward = centre.dot(bearing).sub(ray.length());
      const across = bearing.x
        .mul(centre.y)
        .sub(bearing.y.mul(centre.x))
        .add(cross.mul(1.64))
        .abs();
      const reach = smoothstep(-3, 2, forward).mul(smoothstep(3, 46, forward).oneMinus());
      const light = smoothstep(width * 0.52, width + 1.8, across)
        .oneMinus()
        .mul(reach);
      const wash = smoothstep(0.2, 1.8, forward.abs())
        .oneMinus()
        .mul(smoothstep(width, width + 4, across).oneMinus());
      return color(tint)
        .rgb.mul(light.mul(glints.mul(3.1).add(0.21)))
        .add(color(0xc3deee).rgb.mul(wash.mul(glints)));
    };
    water.colorNode = color(0x09162e)
      .rgb.add(shore.mul(glints.mul(1.72).add(0.028)))
      .add(trail(this.ferry, 17, 0xffb852))
      .add(trail(this.junk, 14, 0xff1708));
    // Keep the Peak and low office blocks behind the towers. Sampling the
    // complete atlas here would duplicate each landmark on the horizon.
    const peak = new MeshBasicNodeMaterial({ side: DoubleSide, fog: false });
    const panorama = uv();
    const district = panorama.x.mul(3.6).mod(2).sub(1).abs().mul(0.28).add(0.31);
    peak.colorNode = texture(sky!, vec2(district, panorama.y.mul(1.12).sub(0.105))).rgb;
    const flat = (map: Texture) => new MeshBasicMaterial({ map, side: DoubleSide });
    this.materials = {
      KowloonTiles: tiles,
      HarbourGround: new MeshBasicMaterial({ color: 0x46424a, side: DoubleSide }),
      VictoriaWater: water,
      KowloonFronts: flat(fronts!),
      CentralWindows: new MeshBasicMaterial({
        map: windows,
        vertexColors: true,
        side: DoubleSide,
        fog: false,
      }),
      Glow: new MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false }),
      StarPlaques: new MeshBasicMaterial({ map: plaques, side: DoubleSide, alphaTest: 0.5 }),
      HarbourVisitors: new MeshBasicMaterial({ map: visitors, alphaTest: 0.52, side: DoubleSide }),
      VictoriaPeak: peak,
    };
    const block = new BoxGeometry();
    this.geometries.push(block);
    // Each hull moves as a rigid body. Set its local transforms and colours once.
    const hullPaint = new MeshBasicMaterial();
    this.paint.push(hullPaint);
    const matrix = new Matrix4();
    const tint = new Color();
    const hullParts = (group: Group, count: number) => {
      const mesh = new InstancedMesh(block, hullPaint, count);
      mesh.count = 0;
      group.add(mesh);
      return mesh;
    };
    const ferryBody = hullParts(this.ferry, 10);
    const junkBody = hullParts(this.junk, 4);
    const cargoBody = hullParts(this.freighter, 16);
    const tugBody = hullParts(this.tug, 2);
    const cream = 0xd9ceb0,
      green = 0x3b6455,
      hull = 0x302f32;
    const bar = (
      mesh: InstancedMesh,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      l: number,
      colour: number,
    ) => {
      matrix.makeScale(w, h, l).setPosition(x, y, z);
      mesh.setMatrixAt(mesh.count, matrix);
      mesh.setColorAt(mesh.count, tint.setHex(colour));
      mesh.count++;
    };
    const skin = (g: Group, map: Texture, length: number, height: number, width: number) => {
      const geo = new PlaneGeometry(length, height);
      const uv = geo.getAttribute('uv');
      for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
      this.geometries.push(geo);
      const paint = new MeshBasicMaterial({ map, side: DoubleSide, alphaTest: 0.48 });
      this.paint.push(paint);
      // Only the Kowloon side faces this ride. Keep a single set of sails.
      const sheet = new Mesh(geo, paint);
      sheet.position.set(0, height / 2, width / 2);
      g.add(sheet);
    };
    bar(ferryBody, 0, 1.08, 0, 29, 2.15, 8.02, green);
    bar(ferryBody, 0, 4.04, 0, 33.4, 0.27, 8.21, cream);
    bar(ferryBody, 0, 7.31, 0, 32.6, 0.25, 8.19, cream);
    bar(ferryBody, 0, 8.53, 0, 2.34, 2.01, 2.31, hull);
    for (const sign of [-1, 1]) {
      bar(ferryBody, sign * 15.5, 1.31, 0, 2.2, 1.71, 6.24, green);
      bar(ferryBody, sign * 17.1, 1.56, 0, 1.2, 1.27, 4.55, green);
      bar(ferryBody, sign * 15.7, 5.87, 0, 0.23, 2.52, 6.68, 0xffd37a);
    }
    skin(this.ferry, ferry!, 36.3, 11.7, 8.6);
    bar(junkBody, 0, 0.71, 0, 20.2, 1.4, 4.2, hull);
    bar(junkBody, -2.5, 2.28, 0, 17.5, 2.04, 4.9, 0x402226);
    bar(junkBody, -5.1, 4.81, 0, 12.6, 0.32, 4.95, 0x774127);
    bar(junkBody, 9.4, 2, 0, 3.68, 1.62, 2.74, hull);
    skin(this.junk, junk!, 27.83, 18.6, 5.14);
    bar(cargoBody, 0, 1.84, 0, 77, 3.6, 12, hull);
    bar(cargoBody, -28, 6.03, 0, 9.6, 7.3, 10.7, cream);
    for (let i = 0; i < 7; i++)
      for (let j = 0; j < 2; j++) {
        const tone = [0x7d584d, 0x586c72, 0x71645a][(i + j) % 3]!;
        bar(cargoBody, -18 + i * 7, 4.7 + j * 2.5, 0, 6.72, 2.38, 9.4, tone);
      }
    bar(tugBody, 0, 0.61, 0, 11.6, 1.1, 4.1, hull);
    bar(tugBody, -0.8, 1.85, 0, 4, 2.36, 3.3, cream);
    this.root.add(this.ferry, this.junk, this.freighter, this.tug);
    // The light fans share one draw per roof, fading along each beam.
    const lights = new MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.86,
      toneMapped: false,
      fog: false,
      blending: AdditiveBlending,
      depthWrite: false,
      side: DoubleSide,
      forceSinglePass: true,
    });
    this.paint.push(lights);
    const pointsScale = new Vector3();
    const fan = (d: number, lane: number, height: number, laser: boolean, colour: number) => {
      const p = course.place(d, lane, this.point);
      const shaft = new CylinderGeometry(laser ? 2.82 : 7.4, laser ? 4.28 : 1.7, 1, 6, 5, true);
      shaft.translate(0, 0.5, 0);
      const points = shaft.getAttribute('position');
      const rgb = [];
      for (let i = 0; i < points.count; i++) {
        const power = (1 - points.getY(i)) * (laser ? 1.35 : 0.163);
        rgb.push(power, power, power);
      }
      shaft.setAttribute('color', new Float32BufferAttribute(rgb, 3));
      this.geometries.push(shaft);
      const rays = new InstancedMesh(shaft, lights, 9);
      const emitter = new Group();
      emitter.position.set(p.x, p.y + height, p.z);
      for (let i = -4; i <= 4; i++) {
        matrix
          .makeRotationZ(i * (laser ? 0.29 : 0.165))
          .scale(pointsScale.set(1, laser ? 492 : 371, 1));
        rays.setMatrixAt(i + 4, matrix);
        rays.setColorAt(i + 4, tint.setHex(colour));
      }
      emitter.add(rays);
      this.root.add(emitter);
      this.beams.push(emitter);
    };
    fan(8000, -1320, 296, true, 0x04ff39);
    fan(8500, -1200, 154, false, 0xf8b9ff);
    fan(8900, -1370, 315, false, 0xadcfff);
    fan(9400, -1320, 411, true, 0x06ff48);
    this.update(0, 0);
  }
  update(metres: number, t: number) {
    this.time.value = t;
    const boat = (g: Group, d: number, side: number, yaw: number) => {
      const p = this.course.place(d, -side, this.point);
      g.position.set(p.x, p.y - 3.24 + 0.11 * Math.sin(t * 0.8 + d * 0.01), p.z);
      g.rotation.set(
        0.012 * Math.cos(t * 0.63),
        p.heading + Math.PI / 2 + yaw,
        0.012 * Math.sin(t * 0.75),
        'YXZ',
      );
    };
    boat(this.ferry, 1767 + 14 * Math.sin(t * 0.043), 46 + 4 * Math.sin(t * 0.039), -0.58);
    boat(this.junk, 5184 + 14 * Math.sin(t * 0.049), 43 + 3 * Math.cos(t * 0.055), -0.63);
    boat(this.freighter, 7280 + 110 * Math.sin(t * 0.012), 168 + 12 * Math.sin(t * 0.015), 0.03);
    boat(this.tug, 5310 + 36 * Math.cos(t * 0.073), 80, -0.18);
    this.poses.freighterTravel = this.freighter.position.x;
    this.poses.ferryTravel = this.ferry.position.x;
    this.poses.junkTravel = this.junk.position.x;
    for (const [i, emitter] of this.beams.entries()) {
      emitter.rotation.z = 0.15 * Math.sin(t * 0.28 + i * 1.36);
      emitter.rotation.x = 0.24 * Math.cos(t * 0.23 + i);
    }
    this.poses.beamAngle = this.beams[3]!.rotation.z;
  }
  frameView(metres: number, camera: Vector3, ahead: CoursePlace, reducedMotion: boolean) {
    gradeView(this.course, metres, camera, ahead, reducedMotion, views, this.point, this.target);
    const gap = Math.abs(metres - 9180);
    if (reducedMotion || gap >= 60) return;
    // The finish opens onto the same island from the flank of the rider.
    const p = this.course.place(9070, -1200, this.target);
    const weight = Math.min(1, (60 - gap) / 40);
    roadView(
      camera,
      ahead,
      this.point,
      p.x,
      p.z,
      weight * weight * (3 - 2 * weight),
      0.24,
      0.98,
      5.4,
      'panorama',
    );
  }
  report() {
    return this.poses;
  }
  dispose() {
    this.root.traverse((part) => {
      if (part instanceof InstancedMesh) part.dispose();
    });
    this.root.clear();
    for (const m of [
      ...this.maps,
      ...this.geometries,
      ...this.paint,
      ...Object.values(this.materials),
    ])
      m.dispose();
  }
}
