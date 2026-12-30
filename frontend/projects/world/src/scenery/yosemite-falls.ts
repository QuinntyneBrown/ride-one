import { YosemiteLight } from './yosemite-light';
import { parkBoards, shuttleRear } from './yosemite-shuttle';
import { roadView } from './road-view';
import {
  BoxGeometry,
  Color,
  CircleGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  TextureLoader,
  InstancedMesh,
  Matrix4,
  Quaternion,
  Vector3,
  RepeatWrapping,
} from 'three/webgpu';
import type { BufferGeometry, DataTexture, Node, Texture } from 'three/webgpu';
import {
  color,
  cameraPosition,
  mix,
  vec2,
  vec4,
  positionWorld,
  sin,
  texture,
  uniform,
  vertexColor,
  uv,
  smoothstep,
} from 'three/tsl';
import type { Course, CoursePlace } from './course';
const place = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });

const wheelRadius = 0.613;
const views = [
  [140, 168, 0, 0],
  [2900, 3290, -1100, 3.5],
  [4820, 4860, 206, 3.3],
  [6910, 6916, 44, -0.65],
  [9640, 9700, -201, 3.7],
  [12740, 12950, -1300, 3.4],
] as const;
export class YosemiteFalls {
  readonly root = new Group();
  readonly materials: Record<string, MeshBasicNodeMaterial | MeshBasicMaterial>;
  private readonly geometries: BufferGeometry[] = [];
  private readonly paint: (MeshBasicMaterial | MeshBasicNodeMaterial)[] = [];
  private readonly point = place();
  private readonly target = place();
  private readonly sunlight: Node<'vec3'>;
  private readonly water = new MeshBasicNodeMaterial({ side: DoubleSide });
  private readonly current = uniform(0);
  private readonly road = new MeshBasicNodeMaterial({ side: DoubleSide });
  private readonly time = uniform(0);
  private readonly shuttle = new Group();
  private readonly light: YosemiteLight;
  private readonly tyres: Mesh[] = [];
  private readonly ribbons: {
    geometry: PlaneGeometry;
    local: Float32Array;
    bridal: boolean;
    span: number;
  }[] = [];
  private readonly blooms: InstancedMesh;
  private readonly tint = new Color();
  private patch = NaN;
  private readonly mist: InstancedMesh;
  private readonly matrix = new Matrix4();
  private readonly v = new Vector3();
  private readonly q = new Quaternion();
  private readonly size = new Vector3();
  private readonly poses = {
    shuttleTravel: 0,
    wheelTurn: 0,
    veilBend: 0,
    waterTravel: 0,
    riverDrift: 0,
  };
  static async load(course: Course, low: boolean) {
    const loader = new TextureLoader();
    const result = await Promise.allSettled(
      [
        'yosemite-granite',
        'yosemite-trees',
        'yosemite-shuttle',
        'yosemite-signs',
        'yosemite-visitors',
        'sellaronda-meadow',
        'napa-flowers',
      ].map((k) => loader.loadAsync('courses/' + k + '.webp')),
    );
    const maps = result.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    try {
      const e = result.find((r) => r.status === 'rejected');
      if (e) throw e.reason;
      return new YosemiteFalls(course, maps, low);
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
    const [granite, trees, shuttle, signs, visitors, meadowMap, flowers] = maps;
    for (const m of maps) {
      m.flipY = false;
      m.colorSpace = SRGBColorSpace;
      m.anisotropy = low ? 2 : 4;
    }
    granite!.wrapS = granite!.wrapT = RepeatWrapping;
    const xz = positionWorld.xz;
    // Project two overlapping tree silhouettes from the sun-facing bank.
    // The road and its shoulder share station and offset even round bends.
    const along = uv().x,
      left = uv().y;
    const canopy = vertexColor().g;
    const projected = along.add(left.mul(0.81)).add(sin(along.mul(0.31)).mul(0.7));
    const needles = texture(
      trees!,
      vec2(
        projected.div(10).fract().mul(0.25).add(0.25),
        left.add(10).div(22).oneMinus().clamp(0.005, 0.995),
      ),
    ).a;
    const oak = texture(
      trees!,
      vec2(
        projected.add(4.3).div(16).fract().mul(0.25).add(0.5),
        left.add(9).div(16).oneMinus().clamp(0.005, 0.995),
      ),
    ).a;
    const branches = smoothstep(0.18, 0.81, needles.max(oak.mul(0.91)));
    const shadeTint = mix(
      color(0xfff4db),
      color(0x879bca),
      canopy.mul(branches.mul(0.82).add(0.18)),
    );
    const meadow = new MeshBasicNodeMaterial({ side: DoubleSide });
    meadowMap!.wrapS = meadowMap!.wrapT = RepeatWrapping;
    const grass = texture(meadowMap!, xz.mul(0.31)).rgb;
    const drift = texture(meadowMap!, xz.yx.mul(0.018)).g;
    const swath = smoothstep(0.014, 0.28, drift.add(sin(xz.x.mul(0.33)).mul(0.016)));
    const turf = mix(color(0x405e20), color(0xcba445), swath)
      .mul(grass.g.mul(4.3).add(0.55))
      .mul(vertexColor().r);
    const gravel = texture(granite!, xz.mul(0.57)).rgb.mul(color(0xaa956b));
    const roadside = smoothstep(3.95, 5.12, left.abs().add(grass.g.mul(3)));
    meadow.colorNode = mix(gravel, turf, roadside)
      .mul(shadeTint)
      .mul(mix(color(0xffffff), color(0x687476), canopy.mul(smoothstep(5, 21, left.abs()))));
    this.sunlight = shadeTint;
    const cliff = new MeshBasicNodeMaterial({ side: DoubleSide });
    const east = smoothstep(10800, 12100, xz.x);
    // Green stores baked sun exposure on granite. The blue ranges beyond
    // the walls carry their own colours, including aerial perspective.
    const rim = vertexColor().rgb;
    const high = smoothstep(1230, 1530, positionWorld.y);
    const frost = texture(granite!, uv().yx.mul(vec2(0.73, 0.49))).g;
    const seams = uv()
      .add(frost.mul(0.017))
      .add(sin(uv().y.mul(4)).mul(0.021));
    const fractures = texture(granite!, seams.mul(vec2(3.73, 2.8))).rgb;
    const rockGrain = mix(texture(granite!, seams).rgb, fractures, 0.33);
    const exposure = smoothstep(0.03, 0.97, rim.g.add(frost.sub(0.37).mul(0.46)));
    const sunlit = mix(color(0xffdb9e), color(0xff974d), east).mul(2.48);
    const bounce = mix(color(0x314971), color(0x798bb6), high);
    const stone = rockGrain.mul(mix(bounce, sunlit, high.mul(exposure)));
    cliff.colorNode = mix(
      rim.mul(rockGrain.mul(0.72).add(0.68)),
      stone,
      smoothstep(0.79, 0.99, rim.r),
    );
    const flat = (map: Texture, alphaTest = 0.45) =>
      new MeshBasicMaterial({ map, alphaTest, side: DoubleSide });
    const grove = flat(trees!);
    grove.vertexColors = true;
    grove.color.setHex(0xa5c6b5);
    const boards = parkBoards(signs!);
    this.maps.push(boards);
    this.materials = {
      NorthsideAsphalt: this.road,
      ValleyMeadow: meadow,
      SierraGranite: cliff,
      YosemiteTrees: grove,
      ParkSigns: flat(boards),
      ParkVisitors: flat(visitors!, 0.9),
      MercedWater: this.water,
    };
    // Reuse the local California flower strip. Each patch has its own
    // bearing, height and colour. Sink the roots below the graded shoulder.
    const wildflowers = new MeshBasicNodeMaterial({ side: DoubleSide, alphaTest: 0.39 });
    const bloom = texture(flowers!);
    const petals = smoothstep(0.17, 0.38, bloom.r.sub(bloom.g));
    const blades = bloom.rgb
      .mul(color(0xacc789))
      .mul(smoothstep(0, 0.72, uv().y).mul(0.78).add(0.22));
    wildflowers.colorNode = vec4(mix(blades, color(0xff7710).mul(1.43), petals), bloom.a);
    flowers!.flipY = true;
    const stems = new PlaneGeometry().translate(0, 0.5, 0);
    this.paint.push(wildflowers);
    this.geometries.push(stems);
    this.blooms = new InstancedMesh(stems, wildflowers, 216);
    this.blooms.frustumCulled = false;
    this.root.add(this.blooms);
    const cube = new BoxGeometry();
    this.geometries.push(cube);
    const paint = (hex: number) => {
      const m = new MeshBasicMaterial({ color: hex });
      this.paint.push(m);
      return m;
    };
    const cream = paint(0xe7e5cf),
      green = paint(0x42735c),
      glass = paint(0x546366),
      light = paint(0xffe7b2);
    const box = (
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      l: number,
      m: MeshBasicMaterial,
    ) => {
      const b = new Mesh(cube, m);
      b.position.set(x, y, z);
      b.scale.set(w, h, l);
      this.shuttle.add(b);
    };
    box(0, 0.87, 0, 2.49, 0.96, 10.9, green);
    box(0, 1.71, 0, 2.48, 0.75, 10.85, cream);
    box(0, 2.38, 0, 2.4, 0.96, 10.85, glass);
    box(0, 2.92, 0, 2.42, 0.21, 10.7, cream);
    for (const sign of [-1, 1]) box(sign * 0.87, 0.97, -5.48, 0.36, 0.18, 0.08, light);
    const side = new PlaneGeometry(11.7, 3.73);
    const tex = side.getAttribute('uv');
    for (let j = 0; j < tex.count; j++) tex.setY(j, 1 - tex.getY(j));
    this.geometries.push(side);
    const shell = flat(shuttle!);
    // The same bus flank faces both directions. Reverse just the decal
    // on the driver side so the destination stays legible during a pass.
    const driver = new MeshBasicNodeMaterial({ side: DoubleSide, alphaTest: 0.45 });
    const decal = smoothstep(0.036, 0.041, uv().y.sub(0.602).abs())
      .oneMinus()
      .mul(smoothstep(0.195, 0.201, uv().x.sub(0.507).abs()).oneMinus());
    driver.colorNode = mix(
      texture(shuttle!),
      texture(shuttle!, vec2(uv().x.negate().add(1.014), uv().y)),
      decal,
    );
    this.paint.push(shell, driver);
    for (const sign of [-1, 1]) {
      const m = new Mesh(side, sign < 0 ? driver : shell);
      // The grille is at the right edge of both side panels.
      m.rotation.y = Math.PI / 2;
      m.position.set(sign * 1.26, 1.86, -0.31);
      this.shuttle.add(m);
    }
    const panel = shuttleRear();
    this.maps.push(panel);
    const back = new PlaneGeometry(2.48, 2.69);
    const livery = flat(panel);
    const dark = paint(0x17191b);
    const tyre = new CylinderGeometry(wheelRadius, wheelRadius, 0.39, 18).rotateZ(Math.PI / 2);
    const wheelRim = new CircleGeometry(wheelRadius, 20).rotateY(Math.PI / 2);
    // Register the hub in the side atlas to the axle, then turn the face
    // with the tyre rather than sliding the painted wheel along the road.
    const coords = wheelRim.getAttribute('uv');
    for (let i = 0; i < coords.count; i++)
      coords.setXY(
        i,
        0.217 + (coords.getX(i) - 0.5) * 0.105,
        0.833 - (coords.getY(i) - 0.5) * 0.329,
      );
    this.geometries.push(tyre, wheelRim, back);
    this.paint.push(livery);
    const rear = new Mesh(back, livery);
    rear.position.set(0, 1.665, 5.47);
    this.shuttle.add(rear);
    for (const x of [-1.07, 1.07]) {
      for (const z of [-3.3, 3.0]) {
        const wheel = new Mesh(tyre, dark);
        wheel.position.set(x, wheelRadius, z);
        const hub = new Mesh(wheelRim, shell);
        hub.position.x = Math.sign(x) * 0.204;
        wheel.add(hub);
        this.shuttle.add(wheel);
        this.tyres.push(wheel);
      }
    }
    const shade = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
    shade.colorNode = color(0x030918);
    const margin = uv().sub(0.5).abs();
    shade.opacityNode = smoothstep(0.28, 0.5, margin.x.max(margin.y)).oneMinus().mul(0.8);
    this.paint.push(shade);
    const contact = new PlaneGeometry(4.3, 14.4).rotateX(-Math.PI / 2);
    this.geometries.push(contact);
    const shadow = new Mesh(contact, shade);
    shadow.position.set(-0.2, 0.023, 0.1);
    this.shuttle.add(shadow);
    this.root.add(this.shuttle);
    const sheet = new MeshBasicNodeMaterial({
      transparent: true,
      side: DoubleSide,
      depthWrite: false,
    });
    const u = uv().x,
      v = uv().y;
    // Accelerating water gathers into separate streams, then fans out and
    // atomises. Advect the grain, rather than sliding a stripe down the cliff.
    const drop = v.oneMinus();
    const phase = v.pow(1.6).mul(1.65).add(this.time.mul(0.51));
    const wind = sin(drop.mul(12).sub(this.time.mul(2)))
      .mul(0.038)
      .mul(drop);
    const grain = texture(granite!, vec2(u.add(wind).mul(1.4), phase)).r;
    const froth = texture(granite!, vec2(u.mul(3.2), phase.mul(2.6))).g;
    const edge = u.sub(0.5).abs().add(froth.mul(0.085)).add(grain.mul(0.09));
    const fan = drop
      .mul(0.07)
      .add(0.31)
      .add(sin(drop.mul(3.14)).mul(0.085));
    const broken = smoothstep(0.25, 0.67, grain.add(froth.mul(0.56)));
    sheet.colorNode = mix(color(0x8eb9ce), color(0xf6fbff), broken).mul(1.48);
    sheet.opacityNode = smoothstep(fan.sub(0.18), fan, edge)
      .oneMinus()
      .mul(broken.mul(0.42).add(0.56))
      .mul(drop.mul(-0.12).add(1));
    this.paint.push(sheet);
    // Signed offsets from the drive follow the ledges in yosemite.py.
    for (const [d, lane, end, top, bottom, width] of [
      [4860, 221, 176, 146, -1, 32],
      [9700, -307, -270, 209, 102, 41],
      [9700, -270, -208, 102, 60, 38],
      [9700, -208, -181, 60, -1, 36],
    ] as const) {
      const geom = new PlaneGeometry(width, top - bottom, 4, 24),
        mesh = new Mesh(geom, sheet),
        p = course.place(d, lane, this.point);
      mesh.frustumCulled = false;
      mesh.position.set(p.x, p.y + (top + bottom) * 0.5, p.z);
      mesh.rotation.y = Math.PI / 2 + p.heading;
      this.geometries.push(geom);
      this.root.add(mesh);
      this.ribbons.push({
        geometry: geom,
        local: new Float32Array(geom.getAttribute('position').array),
        bridal: d === 4860,
        span: end - lane,
      });
    }
    const geo = new PlaneGeometry(1, 1);
    this.geometries.push(geo);
    const fog = new MeshBasicNodeMaterial({
      transparent: true,
      side: DoubleSide,
      depthWrite: false,
    });
    const noise = texture(granite!, uv().mul(0.78).add(this.time.mul(0.032))).g;
    const radius = uv().sub(0.5).length().add(noise.mul(0.09));
    fog.opacityNode = smoothstep(0.04, 0.49, radius).oneMinus().pow(2).mul(0.58);
    fog.colorNode = color(0xdaefff).mul(1.7);
    this.paint.push(fog);
    this.mist = new InstancedMesh(geo, fog, 33);
    this.mist.frustumCulled = false;
    this.root.add(this.mist);
    this.light = new YosemiteLight(course);
    this.root.add(this.light.root);
    this.update(0, 0);
  }
  /** Project the wooded bank onto the current. Only the water pixels pay
   * for the reflected canopy, with no render target or second scene pass. */
  river(detail: DataTexture) {
    const d = uv().x;
    const across = uv().y;
    const drift = uv().add(vec2(this.current, 0));
    const swell = texture(detail, drift.mul(vec2(0.029, 0.19)));
    const chop = texture(
      detail,
      uv()
        .mul(vec2(0.19, 0.51))
        .sub(vec2(this.current.mul(0.18), 0)),
    );
    const ripple = swell.g.add(chop.g.mul(0.43)).add(chop.r.mul(0.36)).sub(0.895);
    const ray = positionWorld.sub(cameraPosition).normalize();
    const distance = across.oneMinus().add(57);
    const horizon = ray.y.abs().div(ray.z.abs().max(0.14));
    const height = distance.mul(horizon).add(ripple.mul(3.2));
    const reflection = d.add(distance.mul(ray.x).div(ray.z.abs().max(0.24))).add(ripple.mul(2.6));
    const needles = texture(
      this.maps[1]!,
      vec2(
        reflection.div(13).fract().mul(0.25).add(0.25),
        height.div(20).oneMinus().clamp(0.005, 0.995),
      ),
    );
    const foliage = mix(color(0x061f24), needles.rgb.mul(0.53), smoothstep(0.12, 0.89, needles.a));
    const open = smoothstep(1, 15, height).mul(needles.a.oneMinus());
    const shallows = across.min(distance);
    const pool = mix(color(0x135a46), color(0x118b7b), smoothstep(0, 18, shallows));
    const light = mix(foliage, color(0x96cce4), open);
    const under = d.sub(6931).add(ripple.mul(0.7)).abs();
    const shadow = smoothstep(1.68, 2.34, under).mul(0.72).add(0.28);
    const fresnel = ray.y.abs().oneMinus().pow(3).mul(0.86);
    const jade = mix(pool, light, fresnel).mul(ripple.mul(0.66).add(0.88)).mul(shadow);
    const streak = smoothstep(0.29, 0.47, ripple).mul(swell.r.add(0.36));
    const foam = smoothstep(3, 7, shallows).oneMinus().mul(chop.r).mul(0.45);
    this.water.colorNode = jade.add(color(0xd6f8ff).mul(streak.add(foam)).mul(shadow));
  }

  /** Metres along and across the actual bend. Paint and grit share one
   * surface so the lines cannot hover, flicker or detach on a grade. */
  pave(detail: DataTexture) {
    const station = uv().x;
    const across = uv().y.abs();
    const fine = texture(detail, positionWorld.xz.mul(0.56));
    const patch = texture(detail, positionWorld.xz.mul(0.094));
    const worn = smoothstep(0.14, 0.46, patch.r.mul(0.46).add(fine.r.mul(0.54)));
    const edge = across.add(fine.r.mul(0.022)).add(patch.g.mul(0.028));
    const lines = smoothstep(0.06, 0.075, edge.sub(0.154).abs()).oneMinus();
    const border = smoothstep(0.043, 0.06, edge.sub(3.54).abs()).oneMinus();
    const tyre = smoothstep(0.04, 0.46, across.sub(1.83).abs().sub(0.78).abs()).oneMinus();
    const roadGrit = fine.r
      .mul(0.47)
      .add(patch.g.mul(0.26))
      .add(0.52)
      .sub(patch.b.mul(0.47))
      .sub(tyre.mul(0.11))
      .add(fine.a.mul(0.85));
    const shoulder = smoothstep(3.49, 3.99, edge.add(fine.r.mul(0.16)));
    const tar = mix(color(0x505257), color(0x97866c), shoulder).mul(roadGrit);
    const gold = mix(color(0xdd902a), color(0xffc03d), sin(station.mul(0.39)).mul(0.22).add(0.51));
    const paint = mix(gold, color(0xfff4d9), border);
    const light = this.sunlight;
    this.road.colorNode = mix(
      tar.mul(light),
      paint.mul(light.mul(0.47).add(0.38)),
      lines.max(border).mul(worn).mul(patch.b.oneMinus()),
    );
  }

  private verge(metres: number) {
    const patch = Math.floor(metres / 6);
    if (patch === this.patch) return;
    this.patch = patch;
    let count = 0;
    for (let i = patch - 4; i < patch + 23; i++) {
      const d = i * 6;
      for (let n = 0; n < 8; n++) {
        const side = n % 2 ? 1 : -1;
        const phase = Math.sin(i * 7.813 + n * 22.8);
        const row = Math.floor(n / 2);
        const span = 4.6 + phase * 1.8;
        let distance = d + row * 1.58 + phase;
        // Group the poppies just beyond the opening in the El Capitan rail.
        // Stagger the rows along the trail so adjacent patches never coincide.
        if (Math.abs(distance - 2894) < 4) distance += 9 + row * 0.68;
        if (
          side > 0 &&
          distance > 5450 &&
          distance < 7990 &&
          (row > 0 || Math.abs(distance - 6920) < 65)
        )
          continue;
        // Keep flowers off the trail aprons, the shuttle stop and the bike path.
        if (
          Math.abs(distance - 164) < 4 ||
          Math.abs(distance - 9651) < 4 ||
          Math.abs(distance - 12727) < 4 ||
          (side < 0 && ((distance > 9642 && distance < 9665) || distance > 12996))
        )
          continue;
        const offset = 4.67 + row * 0.74 + 0.32 * phase;
        const p = this.course.place(distance, side * offset, this.point);
        const angle = p.heading + Math.PI / 2 + phase * (0.15 + row * 0.26);
        const meadow = Math.max(0, 1 - Math.abs(distance - 2903) / 20);
        const height = 0.69 + phase * 0.24 + row * 0.14 + meadow * 0.21;
        const m = this.matrix.makeRotationY(angle);
        m.scale(this.size.set(span, height, 1)).setPosition(p.x, p.y - 0.25, p.z);
        this.blooms.setMatrixAt(count, m);
        this.blooms.setColorAt(
          count++,
          this.tint.setRGB(0.85 + phase * 0.32, 0.94 + phase * 0.28, 0.71),
        );
      }
    }
    this.blooms.count = count;
    this.blooms.instanceMatrix.needsUpdate = true;
    this.blooms.instanceColor!.needsUpdate = true;
  }

  update(metres: number, t: number) {
    this.verge(metres);
    this.light.update(metres, t);
    this.time.value = t;
    this.current.value = t * 0.74;
    this.poses.riverDrift = this.current.value;
    const d = 149 + t * 3.3;
    const p = this.course.place(d, 2.12, this.point);
    this.shuttle.position.set(p.x, p.y + 0.055, p.z);
    this.shuttle.rotation.set(p.pitch, p.heading, 0, 'YXZ');
    this.shuttle.visible = d < this.course.length && Math.abs(d - metres) < 300;
    this.poses.shuttleTravel = d;
    for (const wheel of this.tyres) wheel.rotation.x = -d / wheelRadius;
    this.poses.wheelTurn = this.tyres[0]!.rotation.x;
    for (const r of this.ribbons) {
      const p = r.geometry.getAttribute('position'),
        height = r.geometry.parameters.height;
      for (let i = 0; i < p.count; i++) {
        const x = r.local[i * 3]!,
          y = r.local[i * 3 + 1]!,
          fall = 0.5 - y / height;
        const arc = Math.sin(fall * Math.PI);
        const drift = r.bridal
          ? 12 * fall * Math.sin(t * 0.61 + fall * 2.4)
          : 2.6 * arc * Math.sin(fall * 7 + t * 0.82);
        p.setX(i, x + drift + 0.63 * arc * Math.sin(t * 3 + fall * 19 + x * 0.065));
        p.setZ(i, fall * r.span + arc * Math.sign(r.span) * 4);
      }
      p.needsUpdate = true;
      if (r.bridal) this.poses.veilBend = p.getX(p.count - 1);
    }
    for (let i = 0; i < this.mist.count; i++) {
      const bridal = i < 12,
        shelf = i >= 24;
      const age = (t * 0.19 + i * 0.157) % 1;
      const anchor = this.course.place(
        bridal ? 4860 : 9700,
        bridal ? 174 : shelf ? -243 : -179,
        this.point,
      );
      const spread = shelf ? 17 : 20;
      const scale = Math.sin(age * Math.PI);
      const bend = bridal ? 10 * Math.sin(t * 0.61 + 2.4) : 0;
      this.v.set(
        anchor.x + Math.sin(i * 2.64) * spread * age + bend,
        anchor.y + (shelf ? 91 : 0) + age * spread,
        anchor.z + Math.cos(i * 1.83) * 7,
      );
      this.size.set(scale * spread * 2.1, scale * spread * 1.4, 1);
      this.mist.setMatrixAt(i, this.matrix.compose(this.v, this.q, this.size));
    }
    this.mist.instanceMatrix.needsUpdate = true;
    this.poses.waterTravel = this.time.value;
  }
  frameView(metres: number, camera: Vector3, ahead: CoursePlace) {
    for (const [at, to, lane, lift] of views) {
      const gap = Math.abs(at - metres);
      if (gap > 48) continue;
      const r = this.course.place(metres, 0, this.point),
        p = this.course.place(to, lane, this.target);
      const t = Math.min(1, (48 - gap) / 24);
      // Stay inside the 3.5 m verge on the side views. Lower the eye as it
      // turns so that the granite can rise above the rider without hiding the wheels.
      const side = lane !== 0;
      roadView(
        camera,
        ahead,
        r,
        p.x,
        p.z,
        t * t * (3 - 2 * t),
        at === 6910 ? 0.05 : side ? -0.92 : 0,
        lift,
        at === 6910 ? 3.49 : side ? 3.4 : 4.45,
        lane < 0 ? 'left' : side ? 'right' : 'forward',
      );
    }
  }
  get sideLandmark() {
    return this.course.place(9700, -201, this.target);
  }
  report() {
    return Object.assign(this.poses, this.light.poses);
  }
  dispose() {
    this.root.clear();
    this.mist.dispose();
    this.blooms.dispose();
    this.light.dispose();
    for (const m of [
      ...this.maps,
      ...this.geometries,
      ...this.paint,
      ...Object.values(this.materials),
    ])
      m.dispose();
  }
}
