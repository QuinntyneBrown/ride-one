import { aimAtLandmark, roadView } from './road-view';
import {
  BufferGeometry,
  Float32BufferAttribute,
  Color,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  PlaneGeometry,
  RepeatWrapping,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import {
  color,
  mix,
  positionWorld,
  sin,
  smoothstep,
  texture,
  uniform,
  uv,
  vec2,
  vec4,
  vertexColor,
} from 'three/tsl';
import type { Course, CoursePlace } from './course';
const views = [
  [120, 166, -1, 2.24],
  [2230, 2480, -14, 49],
  [4420, 4434, 50, 3.14],
  [6630, 6635, 14, 3.5],
  [9050, 9054, 12, 2.92],
  [12880, 12891, -10, 2.65],
] as const;
// Rec. 2020 yellow (1, 0.72, 0) in linear sRGB. The wider gamut keeps
// the rescue panels and tram livery distinct from cream under AgX.
const signalYellow = new Color(1.237, 0.691, -0.091);
const flagSites = [
  [4450, 25, 3.53],
  [9043.5, 11.6, 4.58],
  [9065, 11.6, 4.58],
] as const;
const scratch = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
export class GoldCoast {
  readonly root = new Group();
  readonly materials = {
    GoldBalconies: new MeshBasicMaterial({ side: DoubleSide }),
    ForeshorePalms: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.42 }),
    PacificRim: new MeshBasicMaterial({ side: DoubleSide, fog: false }),
    CavillArch: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.42 }),
    GoldWash: new MeshBasicNodeMaterial({ side: DoubleSide }),
    PatrolNotice: new MeshBasicNodeMaterial({ side: DoubleSide }),
    GoldSand: new MeshBasicNodeMaterial({ side: DoubleSide }),
    PacificSwell: new MeshBasicNodeMaterial({ side: DoubleSide }),
    EsplanadeRoad: new MeshBasicNodeMaterial({ side: DoubleSide }),
  };
  private readonly trainBody = new BufferGeometry();
  private readonly trainPaint = new MeshBasicNodeMaterial({
    side: DoubleSide,
    vertexColors: true,
  });
  private readonly sphere = new SphereGeometry(1, 10, 7);
  private readonly panel = new PlaneGeometry(1, 1);
  private readonly side = new MeshBasicNodeMaterial({ side: DoubleSide });
  private readonly paints = new Map<number, MeshBasicMaterial>();
  private readonly cloth = [
    new MeshBasicMaterial({ color: 0xff2223, side: DoubleSide }),
    new MeshBasicMaterial({ color: signalYellow, side: DoubleSide }),
  ];
  private readonly flags: Mesh<PlaneGeometry, MeshBasicMaterial>[] = [];
  private readonly train = new Group();
  private readonly surfers: Group[] = [];
  private readonly time = uniform(0);
  private readonly point = scratch();
  private readonly target = scratch();
  private readonly poses = {
    breakerTravel: null as number | null,
    patrolFold: null as number | null,
    tramTravel: null as number | null,
  };
  static async load(course: Course) {
    const loader = new TextureLoader(),
      r = await Promise.allSettled(
        [
          'surfers-balconies',
          'surfers-palms',
          'surfers-pacific',
          'surfers-arch',
          'surfers-sand',
          'galibier-tarmac',
          'surfers-tram',
          'surfers-shore',
          'surfers-patrol',
        ].map((n) => loader.loadAsync('courses/' + n + '.webp')),
      );
    const maps = r.flatMap((x) => (x.status === 'fulfilled' ? [x.value] : [])),
      error = r.find((x) => x.status === 'rejected');
    if (error) {
      for (const m of maps) m.dispose();
      throw error.reason;
    }
    return new GoldCoast(course, maps);
  }
  private constructor(
    private readonly course: Course,
    private readonly maps: Texture[],
  ) {
    for (const m of maps) {
      m.colorSpace = SRGBColorSpace;
      m.flipY = false;
    }
    const [towers, palms, sky, arch, sand, road, tram] = maps as [
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
    ];
    const shore = maps[7]!;
    shore.wrapS = RepeatWrapping;
    // The placard occupies the unit square. The spare UV range carries
    // solid enamel colours for backlit panels and Q1's white spandrels.
    let sign = texture(maps[8]!).rgb;
    for (const [i, tint] of [
      0xff5534, 0xfff7de, 0x00b4cb, 0xffbd0e, 0x0072f8, 0xff6014, 0x12223c, 0xffde0f, 0xff2026,
    ].entries())
      sign = mix(
        sign,
        tint === 0xffde0f ? color(signalYellow) : color(tint),
        smoothstep(1.25 + i, 1.75 + i, uv().x),
      );
    // Preserve wide-gamut signal paint until the display transform.
    this.materials.PatrolNotice.fragmentNode = vec4(sign, 1);
    const waveUV = uv().add(vec2(0, sin(this.time.add(uv().x.mul(0.43))).mul(0.033)));
    const foam = texture(shore, waveUV).rgb;
    // Bring the pale wash all the way to the dark edge of the wet sand.
    this.materials.GoldWash.colorNode = mix(
      foam,
      color(0xfffdf4),
      smoothstep(0.18, 0.57, foam.g).mul(0.97),
    );
    this.materials.GoldBalconies.map = towers;
    this.materials.ForeshorePalms.map = palms;
    this.materials.PacificRim.map = sky;
    this.materials.CavillArch.map = arch;
    sand.wrapS = sand.wrapT = road.wrapS = road.wrapT = RepeatWrapping;
    this.materials.EsplanadeRoad.colorNode = mix(
      texture(road, positionWorld.xz.mul(0.24)).rgb,
      color(0x56616b),
      0.48,
    );
    const sandgrain = texture(sand, positionWorld.xz.mul(0.54)).rgb;
    this.materials.GoldSand.colorNode = mix(
      sandgrain,
      color(0xb6aaa0),
      smoothstep(1.2, 3.85, positionWorld.y.negate().add(2)).mul(0.48),
    );
    // V decreases offshore in the glTF. Adding elapsed time to the
    // seaward distance sends each crest towards the beach on the ride clock.
    const distance = uv().y.oneMinus().mul(8);
    const x = uv().x;
    const phase = distance
      .mul(0.47)
      .add(this.time)
      .add(sin(x.mul(1.43)).mul(1.95))
      .add(sin(x.mul(5.76).add(this.time.mul(0.37))).mul(0.69));
    const surge = sin(phase).mul(0.5).add(0.5);
    const lace = sin(x.mul(28).add(phase.mul(4.1)))
      .mul(0.23)
      .add(sin(x.mul(7.21).sub(this.time)).mul(0.35));
    const deep = smoothstep(97, 178, distance);
    const face = mix(color(0x08b4c9), color(0x3af5e3), surge);
    const crest = smoothstep(0.8, 0.97, surge.add(lace.mul(0.61)));
    const current = texture(shore, vec2(x.mul(0.28), surge.mul(0.36))).rgb;
    const shallow = mix(mix(face, current, 0.41), color(0xffffff), crest);
    this.materials.PacificSwell.colorNode = mix(shallow, color(0x175788), deep.mul(0.96));
    for (const [j, [d, offset, height]] of flagSites.entries()) {
      const p = course.place(d, offset, this.point);
      for (let i = 0; i < 2; i++) {
        const g = new PlaneGeometry(2.14, 0.654, 7, 1);
        g.translate(1.07, 0, 0);
        const strip = new Mesh(g, this.cloth[i]!);
        strip.position.set(p.x, p.y + height - 0.36 - i * 0.654, p.z);
        strip.rotation.y = p.heading - 1.32 + j * 0.07;
        this.flags.push(strip);
        this.root.add(strip);
      }
    }
    for (let i = 0; i < 6; i++) {
      const person = new Group();
      const paddling = i > 3;
      this.shape(person, 0, 0, 0, 0.41, 0.09, 1.44, i % 2 ? 0xffc437 : 0xf05f40);
      if (paddling) {
        this.shape(person, 0, 0.23, 0, 0.19, 0.13, 0.94, 0x172839);
        this.shape(person, 0, 0.46, -0.83, 0.14, 0.16, 0.13, 0xab7353);
      } else {
        for (const v of [-1, 1]) {
          this.shape(person, v * 0.12, 0.34, v * 0.32, 0.095, 0.31, 0.1, 0x152638).rotation.x =
            0.54 * v;
          this.shape(person, v * 0.12, 0.71, v * 0.26, 0.12, 0.32, 0.13, 0x152638).rotation.x =
            -0.78 * v;
        }
        this.shape(person, 0, 1.13, 0.02, 0.224, 0.38, 0.15, 0x008ffe).rotation.z = 0.23;
        this.shape(person, -0.07, 1.58, 0, 0.137, 0.16, 0.132, 0xc78454);
      }
      for (const v of [-1, 1]) {
        const m = this.shape(
          person,
          v * 0.4,
          paddling ? 0.22 : 1.32,
          paddling ? -0.46 : 0.04,
          0.36,
          0.077,
          0.079,
          0xc48b5c,
        );
        m.rotation.z = v * (paddling ? -0.48 : 0.21);
      }
      this.surfers.push(person);
      this.root.add(person);
    }
    this.buildTram(tram);
    this.root.add(this.train);
    this.update(0, 0);
  }

  /** Seven short sections share one moving, vertex-coloured shell. The
   * doors on either side reuse the original course texture. */
  private buildTram(tram: Texture) {
    tram.flipY = true;
    const panel = texture(tram).rgb;
    const livery = smoothstep(0.35, 0.72, panel.r)
      .mul(smoothstep(0.15, 0.37, panel.g))
      .mul(smoothstep(0.1, 0.36, panel.b).oneMinus());
    this.side.fragmentNode = vec4(mix(panel, color(signalYellow), livery), 1);
    this.trainPaint.fragmentNode = vertexColor();
    type Pt = [number, number, number];
    const vertices: number[] = [],
      colours: number[] = [];
    const paint = new Color();
    const yellow = 0xffd413,
      navy = 0x122866,
      glass = 0x112d54,
      steel = 0xa1aab4;
    const quad = (tint: number, a: Pt, b: Pt, c: Pt, d: Pt) => {
      if (tint === yellow) paint.copy(signalYellow);
      else paint.setHex(tint);
      for (const p of [a, b, c, a, c, d]) {
        vertices.push(...p);
        colours.push(paint.r, paint.g, paint.b);
      }
    };
    const slab = (
      tint: number,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
    ) => {
      const l = x - w / 2,
        r = x + w / 2,
        b = y + h,
        f = z + d / 2,
        g = z - d / 2;
      for (const u of [l, r]) quad(tint, [u, y, g], [u, y, f], [u, b, f], [u, b, g]);
      for (const v of [g, f]) quad(tint, [l, y, v], [l, b, v], [r, b, v], [r, y, v]);
      for (const t of [y, b]) quad(tint, [l, t, g], [r, t, g], [r, t, f], [l, t, f]);
    };
    for (let i = -3; i <= 3; i++) {
      const z = i * 5.83;
      slab(navy, 0, 0.12, z, 2.61, 0.55, 5.48);
      slab(yellow, 0, 0.52, z, 2.62, 2.48, 5.46);
      slab(steel, 0, 3, z, 2.41, 0.19, 5.34);
      slab(0x637281, 0, 3.19, z, 1.68, 0.18, 3.36);
      for (const sign of [-1, 1]) {
        const face = new Mesh(this.panel, this.side);
        face.scale.set(5.39, 2.29, 1);
        face.position.set(sign * 1.324, 1.54, z);
        face.rotation.y = (sign * Math.PI) / 2;
        this.train.add(face);
        slab(yellow, sign * 1.308, 2.54, z, 0.058, 0.43, 5.42);
        slab(navy, sign * 1.304, 0.12, z, 0.068, 0.35, 5.42);
      }
      if (i < 3) {
        slab(0x212638, 0, 0.21, z + 2.915, 2.51, 2.84, 0.38);
        for (let k = -1; k <= 1; k++)
          slab(0x525768, 0, 0.26, z + 2.915 + k * 0.117, 2.57, 2.76, 0.039);
      }
    }
    // Rounded corners, a sloping windscreen and a narrow destination LED.
    for (const sign of [-1, 1]) {
      const profile = [
        [0.18, 21.54, 0.99, yellow],
        [0.37, 21.724, 1.09, navy],
        [0.95, 21.69, 1.13, glass],
        [2.47, 21.06, 1.07, navy],
        [2.93, 20.83, 0.98, navy],
        [3.11, 20.56, 0.89, navy],
      ] as const;
      for (let i = 1; i < profile.length; i++) {
        const [y, z, w, colour] = profile[i - 1]!,
          [b, f, r] = profile[i]!;
        quad(colour, [-w, y, z * sign], [w, y, z * sign], [r, b, f * sign], [-r, b, f * sign]);
        for (const s of [-1, 1]) {
          quad(
            yellow,
            [s * w, y, z * sign],
            [s * r, b, f * sign],
            [s * 1.303, b, (f - 0.21) * sign],
            [s * 1.303, y, (z - 0.21) * sign],
          );
          quad(
            i === 3 ? glass : colour,
            [s * 1.303, y, (z - 0.21) * sign],
            [s * 1.303, b, (f - 0.21) * sign],
            [s * 1.303, b, 20.19 * sign],
            [s * 1.303, y, 20.19 * sign],
          );
        }
      }
      quad(
        steel,
        [-0.89, 3.11, sign * 20.56],
        [0.89, 3.11, sign * 20.56],
        [1.13, 3.16, sign * 20.17],
        [-1.13, 3.16, sign * 20.17],
      );
      quad(
        0x3d6382,
        [-0.98, 1.11, 21.65 * sign],
        [-0.71, 1.11, 21.65 * sign],
        [0.08, 2.36, 21.14 * sign],
        [-0.49, 2.36, 21.14 * sign],
      );
      slab(0x091124, 0, 2.53, 21.02 * sign, 1.54, 0.29, 0.105);
      for (let j = -8; j <= 8; j++)
        slab(0xffaa26, j * 0.068, 2.64, 21.08 * sign, 0.043, 0.068 + 0.021 * (j % 3), 0.03);
      for (const x of [-0.887, 0.887]) {
        slab(0xfff9d0, x, 0.73, 21.704 * sign, 0.252, 0.105, 0.052);
        slab(0xf45d48, x, 0.56, 21.726 * sign, 0.174, 0.065, 0.038);
      }
    }
    // Contact strip rides beneath the twin overhead wires.
    for (const side of [-0.46, 0.46]) {
      const arm = (a: number, b: number, c: number, d: number) =>
        quad(0x26313e, [side, a, b], [side, a, b + 0.15], [side, c, d + 0.15], [side, c, d]);
      arm(3.34, 7.25, 4.67, 5.61);
      arm(4.67, 5.61, 5.57, 7.67);
    }
    slab(0x333643, 0, 5.56, 7.67, 1.68, 0.076, 0.25);
    this.trainBody.setAttribute('position', new Float32BufferAttribute(vertices, 3));
    this.trainBody.setAttribute('color', new Float32BufferAttribute(colours, 3));
    this.train.add(new Mesh(this.trainBody, this.trainPaint));
  }
  private shape(
    parent: Group,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
  ) {
    let mat = this.paints.get(c);
    if (!mat) {
      mat = new MeshBasicMaterial({ color: c });
      this.paints.set(c, mat);
    }
    const m = new Mesh(this.sphere, mat);
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    parent.add(m);
    return m;
  }
  update(metres: number, t: number) {
    this.time.value = t * 1.17;
    this.poses.breakerTravel = metres > 3900 && metres < 4900 ? this.time.value : null;
    for (const [i, p] of this.surfers.entries()) {
      p.visible = Math.abs(metres - 4420) < 200;
      if (!p.visible) continue;
      const phase = t * 1.17 + i * 0.88,
        place = this.course.place(
          4416 + i * 6.6,
          53 + i * 2.9 - 1.48 * Math.sin(phase),
          this.point,
        );
      p.position.set(place.x, place.y - 3.63 + 0.22 * Math.sin(phase), place.z);
      p.rotation.set(0, place.heading + 0.92, 0.12 * Math.sin(phase));
    }
    this.poses.patrolFold = null;
    for (const [j, strip] of this.flags.entries()) {
      strip.visible = Math.abs(metres - flagSites[Math.floor(j / 2)]![0]) < 170;
      if (!strip.visible) continue;
      const pos = strip.geometry.attributes['position']!;
      for (let v = 0; v < pos.count; v++) {
        const x = pos.getX(v);
        pos.setZ(v, x * 0.24 * Math.sin(t * 2.7 + x * 4.1 + Math.floor(j / 2)));
      }
      pos.needsUpdate = true;
      if (j % 2 === 0) this.poses.patrolFold = pos.getZ(7);
    }
    this.train.visible = Math.abs(metres - 12880) < 235;
    this.poses.tramTravel = null;
    if (this.train.visible) {
      const p = this.course.place(12900 + 3 * Math.sin(t * 0.21), -7.31, this.point);
      this.train.position.set(p.x, p.y + 0.24, p.z);
      this.train.rotation.set(p.pitch, p.heading, 0, 'YXZ');
      this.poses.tramTravel = p.x;
    }
  }
  frameView(metres: number, camera: Vector3, ahead: CoursePlace) {
    for (const [at, to, lane, lift] of views) {
      const gap = Math.abs(at - metres);
      if (gap >= 68) continue;
      const r = this.course.place(metres, 0, this.point),
        p = this.course.place(to + metres - at, lane, this.target);
      const u = 1 - gap / 68;
      const w = u * u * (3 - 2 * u);
      if (at === 4420) {
        roadView(camera, ahead, r, p.x, p.z, w, 4.4, lift, 12.5, 'alongside');
      } else {
        aimAtLandmark(
          camera,
          ahead,
          r,
          p,
          w,
          lift,
          2.35,
          4.8,
          18.8,
          at === 6630 || at === 9050 ? 'alongside' : 'forward',
        );
      }
    }
  }
  report() {
    return this.poses;
  }
  dispose() {
    this.root.clear();
    for (const f of this.flags) f.geometry.dispose();
    for (const m of [
      this.trainBody,
      this.trainPaint,
      this.sphere,
      this.panel,
      this.side,
      ...this.paints.values(),
      ...this.cloth,
      ...this.maps,
      ...Object.values(this.materials),
    ])
      m.dispose();
    this.paints.clear();
  }
}
