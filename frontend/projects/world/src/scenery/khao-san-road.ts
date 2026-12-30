import { canvasTexture, mergeStaticGroup } from './world-kit';
import { streetSigns } from './khao-san-signs';
import { aimAtLandmark } from './road-view';
import {
  AdditiveBlending,
  Color,
  MeshStandardMaterial,
  BackSide,
  PlaneGeometry,
  BoxGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  Object3D,
  RepeatWrapping,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  TubeGeometry,
  Vector3,
  type BufferGeometry,
  type Texture,
} from 'three/webgpu';
import { color, mix, positionWorld, sin, texture, uniform, uv, vec2 } from 'three/tsl';
import type { Course, CoursePlace } from './course';

const lap = 2937.5;
const scratch = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
const views = [
  [100, 112, -0.55, 3.35],
  [480, 488, -2.2, 2.1],
  [497.5, 510, 1.1, 3.35],
  [960, 969, 8.14, 1.88],
  [1420, 1429, -4.81, 1.67],
  [2340, 2358, 11, 6.65],
] as const;

export class KhaoSanRoad {
  readonly root = new Group();
  readonly materials = {
    KhaoSanShops: new MeshBasicMaterial({ side: DoubleSide }),
    KhaoSanSigns: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.39 }),
    BangkokCarts: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.43 }),
    ThaiTemple: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.38 }),
    FestivalCrowds: new MeshBasicNodeMaterial({ side: DoubleSide, alphaTest: 0.46 }),
    SongkranRoad: new MeshBasicNodeMaterial({ side: DoubleSide }),
  };
  private readonly banner = new Group();
  private readonly effects = new Group();
  private readonly steam = new Group();
  private readonly sheet = new PlaneGeometry();
  private readonly haze = canvasTexture(96, 96, (g) => {
    const fade = g.createRadialGradient(48, 48, 0, 48, 48, 48);
    fade.addColorStop(0, '#ffffffff');
    fade.addColorStop(0.28, '#ffffff72');
    fade.addColorStop(1, '#ffffff00');
    g.fillStyle = fade;
    g.fillRect(0, 0, 96, 96);
  });
  private readonly vapor = new MeshBasicMaterial({
    map: this.haze,
    transparent: true,
    opacity: 0.77,
    depthWrite: false,
    color: 0xfff9df,
  });
  private readonly bulbs = new MeshBasicMaterial({
    map: this.haze,
    transparent: true,
    depthWrite: false,
    opacity: 0.61,
    blending: AdditiveBlending,
  });
  private readonly halos = new InstancedMesh(this.sheet, this.bulbs, 63);
  private readonly glow = new Color();
  private readonly signAtlas = streetSigns();
  private readonly sealed: { dispose(): void }[] = [];
  private readonly box = new BoxGeometry();
  private readonly round = new SphereGeometry(1, 9, 6);
  private readonly cylinder = new CylinderGeometry(1, 1, 1, 18);
  private readonly bucketShape = new CylinderGeometry(0.25, 0.19, 0.4, 16, 1, true);
  private readonly paints = new Map<number, MeshStandardMaterial>();
  private readonly parked = new Group();
  private readonly vehicle = new Group();
  private readonly wheels: Group[] = [];
  private readonly play = new Group();
  private readonly bucket = new Group();
  private readonly jet = new Group();
  private readonly curtain = new Group();
  private readonly stream = new Group();
  private readonly hose = new TubeGeometry(
    new CatmullRomCurve3([
      new Vector3(0, 0, 0),
      new Vector3(1.1, 0.65, 0),
      new Vector3(2.25, 0.52, 0),
      new Vector3(3.4, -1.25, 0),
    ]),
    16,
    0.034,
    5,
    false,
  );
  private readonly water = new MeshBasicMaterial({
    color: 0xd2f6ff,
    transparent: true,
    opacity: 0.7,
    depthWrite: false,
  });
  private readonly drops = new InstancedMesh(this.round, this.water, 320);
  private readonly dummy = new Object3D();
  private readonly eveningSky = new Mesh(
    new SphereGeometry(780, 16, 8),
    new MeshBasicMaterial({
      side: BackSide,
      color: 0x18213f,
      transparent: true,
      depthWrite: false,
      fog: false,
    }),
  );
  private readonly portraits: Mesh<PlaneGeometry, MeshBasicMaterial>[] = [];
  private readonly portraitGeo = new PlaneGeometry(1.1, 1.86);
  private readonly portraitMaterials: MeshBasicMaterial[] = [];
  private readonly dusk = uniform(0);
  private readonly actor = scratch();
  private readonly target = scratch();
  private readonly poses = {
    bannerSwing: null as number | null,
    lightChase: null as number | null,
    steamRise: null as number | null,
    bucketTilt: null as number | null,
    jetReach: null as number | null,
    taxiWheel: null as number | null,
  };
  static async load(course: Course) {
    const loader = new TextureLoader();
    const result = await Promise.allSettled(
      [
        'songkran-shops',
        'songkran-signs',
        'songkran-revellers',
        'songkran-food',
        'songkran-wat',
        'songkran-wet',
      ].map((n) => loader.loadAsync('courses/' + n + '.webp')),
    );
    const maps = result.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const fail = result.find((r) => r.status === 'rejected');
    if (fail) {
      for (const t of maps) t.dispose();
      throw fail.reason;
    }
    return new KhaoSanRoad(course, maps);
  }
  private constructor(
    private readonly course: Course,
    private readonly maps: Texture[],
  ) {
    for (const m of maps) {
      m.flipY = false;
      m.colorSpace = SRGBColorSpace;
    }
    const [shop, sign, people, food, temple, road] = maps as [
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
    ];
    this.materials.KhaoSanShops.map = shop;
    this.materials.KhaoSanSigns.map = this.signAtlas;
    this.materials.BangkokCarts.map = food;
    this.materials.ThaiTemple.map = temple;
    const crowd = texture(people);
    this.materials.FestivalCrowds.colorNode = crowd.rgb.mul(
      mix(color(0xffffff), color(0xe5aff4), this.dusk.mul(0.46)),
    );
    this.materials.FestivalCrowds.opacityNode = crowd.a;
    road.wrapS = road.wrapT = sign.wrapS = sign.wrapT = RepeatWrapping;
    road.anisotropy = 4;
    // The road mesh repeats every four metres. Use its transverse UV for the
    // two 30 cm gutters and let the stone joints follow the road around bends.
    const coords = positionWorld.xz;
    const across = uv().x.sub(0.5).mul(9.5);
    const lateral = across.abs();
    const tile = vec2(across.mul(2.5), uv().y.mul(10));
    const joints = tile.fract().sub(0.5).abs();
    const mortar = joints.x
      .max(joints.y)
      .smoothstep(0.464, 0.501)
      .mul(tile.fwidth().y.smoothstep(0.16, 0.6).oneMinus());
    const granite = texture(road, coords.div(6.9)).rgb;
    const gravel = granite.r.add(granite.g).mul(0.5);
    const stone = granite
      .mul(0.46)
      .add(color(0x42454a))
      .mul(mix(color(0xfff7ea), color(0x736886), this.dusk))
      .mul(mortar.mul(0.29).oneMinus());
    const ripple = sin(coords.x.add(coords.y).mul(91)).mul(0.012).add(gravel.mul(1.03));
    const skew = across.add(ripple);
    const lamps = texture(
      sign,
      vec2(skew.mul(0.17), coords.x.add(coords.y).mul(0.034).add(ripple)),
      3,
    ).rgb;
    const band = sin(skew.mul(4.2).add(coords.x.add(coords.y).mul(0.42))).abs();
    const glints = band.pow(10).add(band.mul(0.39)).mul(gravel.mul(3.7).add(0.52));
    const edge = lateral.smoothstep(0.56, 4.72);
    const neon = mix(color(0x40defb), color(0xff5189), sin(skew.mul(2.2)).mul(0.5).add(0.5));
    const radiance = mix(color(0xffdda7), neon, this.dusk)
      .mul(glints)
      .mul(edge)
      .mul(this.dusk.mul(0.25).add(0.13))
      .add(lamps.mul(0.17));
    const puddle = texture(road, coords.div(13).add(0.41)).r.smoothstep(0.045, 0.26);
    const film = mix(color(0x95b8c7), color(0x454374), this.dusk).add(radiance);
    const glare = puddle.mul(0.34).add(0.12).add(edge.mul(0.16));
    const grate = uv().y.mul(50).fract().smoothstep(0.7, 0.95);
    const steel = mix(color(0x202b32), color(0x899399), grate);
    this.materials.SongkranRoad.colorNode = mix(
      mix(stone, film, glare).add(radiance.mul(0.29)).mul(mortar.mul(0.26).oneMinus()),
      steel,
      lateral.smoothstep(4.445, 4.46),
    );
    this.eveningSky.renderOrder = -0.5;
    this.root.add(this.eveningSky);
    for (let i = 0; i < 8; i++) {
      const sprite = people.clone();
      sprite.repeat.set(0.25, 0.5);
      sprite.offset.set((i % 4) * 0.25, (1 - Math.floor(i / 4)) * 0.5);
      sprite.flipY = true;
      sprite.needsUpdate = true;
      const mat = new MeshBasicMaterial({ map: sprite, alphaTest: 0.44, side: DoubleSide });
      this.portraitMaterials.push(mat);
      const dancer = new Mesh(this.portraitGeo, mat);
      const p = course.place(485 + i * 2.55, i % 2 ? 4.25 : -4.15),
        from = course.place(472);
      dancer.position.set(p.x, p.y + 1.03, p.z);
      dancer.rotation.y = Math.atan2(from.x - p.x, from.z - p.z);
      this.root.add(dancer);
      this.portraits.push(dancer);
    }
    this.makeFestival();
    this.makeTaxi();
    const bucketMouth = new Mesh(this.bucketShape, this.tint(0x24a9b8));
    this.bucket.add(bucketMouth);
    const handle = new Mesh(
      new TubeGeometry(
        new CatmullRomCurve3([
          new Vector3(-0.23, 0.16, 0),
          new Vector3(-0.14, 0.36, 0),
          new Vector3(0.14, 0.36, 0),
          new Vector3(0.23, 0.16, 0),
        ]),
        9,
        0.018,
        5,
        false,
      ),
      this.tint(0xbac4c1),
    );
    this.handle = handle.geometry;
    this.bucket.add(handle);
    this.bucket.position.set(0.31, 1.51, -0.2);
    this.stream.add(new Mesh(this.hose, this.water));
    this.stream.position.set(0.44, 1.62, -0.2);
    this.jet.add(new Mesh(this.hose, this.water));
    this.jet.position.set(8.27, 1.22, -2.55);
    this.curtain.add(new Mesh(this.hose, this.water));
    this.curtain.position.set(8.29, 1.25, -17.85);
    this.drops.frustumCulled = false;
    this.play.add(this.bucket, this.stream, this.jet, this.curtain, this.drops);
    this.place(this.play, 485, -4.15);
    this.root.add(this.vehicle, this.play, this.parked);
  }
  private readonly handle: TubeGeometry;
  private tint(c: number) {
    let m = this.paints.get(c);
    if (!m) {
      m = new MeshStandardMaterial({ color: c, side: DoubleSide });
      this.paints.set(c, m);
    }
    return m;
  }
  private part(
    g: Group,
    shape: BufferGeometry,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    col: number,
  ) {
    const mesh = new Mesh(shape, this.tint(col));
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    g.add(mesh);
    return mesh;
  }
  private makeFestival() {
    this.place(this.banner, 112, 0);
    this.banner.position.y += 6.55;
    // Mounted by their top seams on the entrance truss.
    for (const side of [-1, 1]) {
      const cloth = this.part(
        this.banner,
        this.box,
        side * 4.02,
        -1.13,
        0.07,
        0.93,
        2.25,
        0.034,
        0xf05c3c,
      );
      cloth.rotation.z = 0.032 * side;
      for (const y of [-0.13, -1.93, -2.07]) {
        this.part(this.banner, this.box, side * 4.02, y, 0.102, 0.87, 0.056, 0.03, 0xffc441);
      }
      for (let p = 0; p < 8; p++) {
        const a = (p * Math.PI) / 4;
        const petal = this.part(
          this.banner,
          this.round,
          side * 4.02 + Math.sin(a) * 0.2,
          -0.84 + Math.cos(a) * 0.2,
          0.105,
          0.053,
          0.19,
          0.035,
          0xfff6d0,
        );
        petal.rotation.z = -a;
      }
    }
    mergeStaticGroup(this.banner, this.sealed);
    this.place(this.effects, 510, 0);
    this.effects.add(this.halos);
    this.halos.frustumCulled = false;
    this.place(this.steam, 962.7, 4.36);
    for (let i = 0; i < 7; i++) {
      this.steam.add(new Mesh(this.sheet, this.vapor));
    }
    this.root.add(this.steam, this.banner, this.effects);
  }

  private animateFestival(d: number, time: number, evening: number) {
    this.banner.visible = Math.abs(d - 112) < 115;
    this.banner.rotation.x = 0.13 + 0.14 * Math.sin(2.26 * time);
    this.poses.bannerSwing = this.banner.visible ? this.banner.rotation.x : null;
    this.steam.visible = Math.abs(d - 962.7) < 68;
    this.poses.steamRise = null;
    if (this.steam.visible) {
      for (let i = 0; i < this.steam.children.length; i++) {
        const t = (time * 0.67 + i / this.steam.children.length) % 1;
        const puff = this.steam.children[i]!;
        puff.position.set(
          -t * (0.78 + 0.17 * Math.sin(i + 4 * t)),
          1.28 + t * 1.32,
          0.07 + t * 0.31,
        );
        puff.scale.set(0.43 + 0.81 * t, 0.44 + 0.93 * t, 1);
      }
      this.poses.steamRise = this.steam.children[0]!.position.y;
    }
    this.effects.visible = evening > 0 && Math.abs(d - 510) < 115;
    this.poses.lightChase = null;
    if (this.effects.visible) {
      for (let i = 0; i < this.halos.count; i++) {
        const j = i % 21,
          band = Math.floor(i / 21);
        const pulse = 0.5 + 0.5 * Math.cos(time * 4 - j * 0.71 + band);
        const size = 0.31 + 0.39 * pulse;
        this.dummy.position.set(
          (j - 10) * 0.49,
          band === 0 ? 4.58 : band === 1 ? 6.76 : 5 + 0.012 * (j - 10) ** 2,
          band === 2 ? 7.8 : 0.36,
        );
        this.dummy.scale.set(size, size, 1);
        this.dummy.updateMatrix();
        this.halos.setMatrixAt(i, this.dummy.matrix);
        this.glow.setHex(band === 2 ? 0xffda8e : (j + band) % 2 ? 0xfe52ca : 0x43eaff);
        this.halos.setColorAt(i, this.glow.multiplyScalar(evening * (0.25 + 0.9 * pulse)));
        if (!i) this.poses.lightChase = size;
      }
      this.halos.instanceMatrix.needsUpdate = true;
      this.halos.instanceColor!.needsUpdate = true;
    }
  }
  private makeTaxi() {
    const g = this.vehicle;
    const chrome = 0xc9d7de,
      rim = 0x878e9a,
      rubber = 0x1f212d,
      blue = 0x135dda,
      red = 0xe32b3a,
      ivory = 0xfff2c7;
    const box = (x: number, y: number, z: number, w: number, h: number, d: number, c: number) =>
      this.part(g, this.box, x, y, z, w, h, d, c);
    const round = (x: number, y: number, z: number, w: number, h: number, d: number, c: number) =>
      this.part(g, this.round, x, y, z, w, h, d, c);
    const bar = (x: number, y: number, z: number, h: number, c: number) =>
      this.part(g, this.cylinder, x, y, z, 0.027, h, 0.027, c);
    const shade = new MeshBasicMaterial({
      map: this.haze,
      color: 0x171128,
      transparent: true,
      opacity: 0.93,
      depthWrite: false,
    });
    const foot = new Mesh(this.sheet, shade);
    foot.rotation.x = -Math.PI * 0.5;
    foot.scale.set(3.9, 5.6, 1);
    foot.position.y = 0.039;
    g.add(foot);
    this.sealed.push(shade);
    const solid = new MeshStandardMaterial({ vertexColors: true, side: DoubleSide });
    const glass = new MeshBasicMaterial({
      transparent: true,
      opacity: 0.18,
      color: 0x87cbe3,
      depthWrite: false,
    });
    this.sealed.push(solid, glass);
    // Textured badges share the same art and geometry across the rank.
    const badge = (
      s: string,
      ink: string,
      bg: string,
      y: number,
      z: number,
      w: number,
      h: number,
    ) => {
      const plate = canvasTexture(256, 64, (c) => {
        c.fillStyle = bg;
        c.fillRect(0, 0, 256, 64);
        c.textAlign = 'center';
        c.fillStyle = ink;
        c.font = 'bold 54px Tahoma, sans-serif';
        c.fillText(s, 128, 51, 244);
      });
      const mat = new MeshBasicMaterial({ map: plate });
      this.sealed.push(plate, mat);
      const tag = new Mesh(this.sheet, mat);
      tag.position.set(0, y, z);
      tag.scale.set(w, h, 1);
      if (z < 0) tag.rotation.y = Math.PI;
      g.add(tag);
    };
    box(0, 0.39, 0.1, 1.4, 0.14, 2.71, rubber);
    box(0, 0.51, -0.2, 1.4, 0.1, 2.03, blue);
    box(0, 0.76, 0.83, 1.44, 0.48, 1.2, blue);
    box(0, 0.95, 0.79, 1.35, 0.19, 0.74, red);
    box(0, 1.17, 1.14, 1.34, 0.44, 0.18, red);
    for (const x of [-0.41, 0, 0.41]) {
      box(x, 1.17, 1.14, 0.21, 0.45, 0.2, ivory);
      box(x, 1.17, 1.14, 0.044, 0.46, 0.21, blue);
    }
    box(0, 0.73, 1.45, 1.46, 0.27, 0.05, red);
    badge('THAILAND', '#fffde9', '#c8292c', 0.74, 1.482, 0.97, 0.22);
    box(0, 0.45, 1.44, 1.55, 0.091, 0.104, chrome);
    // Front body, sun visor, raked glass and single fender between three lamps.
    box(0, 0.84, -1.16, 1.17, 0.69, 0.25, blue);
    box(0, 1.19, -1.26, 1.17, 0.085, 0.08, ivory);
    const windscreen = new Mesh(this.box, glass);
    windscreen.scale.set(1.07, 0.65, 0.038);
    windscreen.position.set(0, 1.52, -1.13);
    windscreen.rotation.x = 0.23;
    g.add(windscreen);
    round(0, 0.71, -1.38, 0.32, 0.083, 0.42, blue);
    box(0, 1.88, -1.2, 1.35, 0.052, 0.29, rubber);
    box(0, 2.095, -1.09, 0.54, 0.17, 0.13, ivory);
    badge('TAXI', '#152b54', '#fff6c9', 2.095, -1.16, 0.5, 0.143);
    for (const x of [-0.48, 0, 0.48]) {
      const radius = x === 0 ? 0.148 : 0.099;
      const lamp = this.part(g, this.cylinder, x, 1, -1.35, radius, 0.19, radius, chrome);
      lamp.rotation.x = Math.PI / 2;
      round(x, 1, -1.45, radius * 0.81, radius * 0.81, 0.023, 0xffe6a7);
    }
    // Open-sided cabin with a ribbed canvas roof, stainless uprights and rails.
    for (let i = -4; i <= 4; i++) {
      const y = 2.03 - 0.012 * i * i;
      box(i * 0.177, y, 0.16, 0.195, 0.077, 2.72, rubber).rotation.z = -i * 0.136;
      for (const z of [-1.12, 0, 1.49]) {
        box(i * 0.177, y + 0.022, z, 0.194, 0.053, 0.035, rim).rotation.z = -i * 0.136;
      }
    }
    box(0, 0.79, -0.48, 0.61, 0.14, 0.49, rubber);
    box(0, 0.64, -0.49, 0.42, 0.29, 0.42, rubber);
    box(0, 1.02, -0.25, 0.53, 0.39, 0.1, rubber);
    bar(0, 0.99, -0.93, 0.71, chrome).rotation.x = 0.35;
    box(0, 1.29, -0.78, 0.53, 0.07, 0.08, rubber);
    // A driver is present only in the vehicle leaving the rank.
    const driver = new Group();
    g.add(driver);
    this.part(driver, this.round, 0, 1.11, -0.5, 0.23, 0.34, 0.145, 0x3c926b);
    this.part(driver, this.round, 0, 1.51, -0.5, 0.12, 0.153, 0.13, 0xb77448);
    this.part(driver, this.round, 0, 1.595, -0.485, 0.128, 0.096, 0.13, 0x241d20);
    for (const s of [-1, 1]) {
      this.part(
        driver,
        this.cylinder,
        s * 0.18,
        1.245,
        -0.662,
        0.047,
        0.34,
        0.047,
        0xb77448,
      ).rotation.x = Math.PI / 2;
      this.part(
        driver,
        this.cylinder,
        s * 0.13,
        0.789,
        -0.66,
        0.078,
        0.32,
        0.078,
        0x303647,
      ).rotation.x = Math.PI / 2;
      this.part(driver, this.cylinder, s * 0.13, 0.665, -0.78, 0.061, 0.22, 0.06, 0x303647);
      bar(s * 0.56, 1.51, -1.13, 0.72, red).rotation.x = 0.23;
      for (const z of [-0.9, 0.26, 1.39]) bar(0.705 * s, 1.23, z, 1.28, chrome);
      box(s * 0.788, 0.395, -0.09, 0.18, 0.051, 0.78, chrome);
      for (const y of [1.03, 1.16, 1.3]) box(0.719 * s, y, 0.825, 0.039, 0.032, 1.17, chrome);
      for (const slope of [-1, 1])
        box(s * 0.728, 1.17, 0.825, 0.02, 0.023, 0.59, chrome).rotation.x = 0.413 * slope;
      round(s * 0.636, 0.8, 1.487, 0.079, 0.063, 0.028, 0xff8c15);
      round(s * 0.636, 0.665, 1.487, 0.079, 0.063, 0.028, 0xff3737);
    }
    for (const [x, z] of [
      [0, -1.31],
      [-0.68, 0.93],
      [0.68, 0.93],
    ] as const) {
      const wheel = new Group();
      wheel.position.set(x, 0.32, z);
      g.add(wheel);
      this.wheels.push(wheel);
      this.part(wheel, this.cylinder, 0, 0, 0, 0.32, 0.18, 0.32, rubber).rotation.z = Math.PI / 2;
      for (const side of [-1, 1]) {
        this.part(wheel, this.cylinder, side * 0.092, 0, 0, 0.21, 0.016, 0.21, rim).rotation.z =
          Math.PI / 2;
        for (let j = 0; j < 4; j++)
          this.part(wheel, this.box, side * 0.109, 0, 0, 0.018, 0.03, 0.368, chrome).rotation.x =
            (j * Math.PI) / 4;
      }
      mergeStaticGroup(wheel, this.sealed, undefined, solid);
    }
    g.remove(driver);
    for (const [d, side, angle, paint] of [
      [1411, 4.41, Math.PI, blue],
      [1422, 4.63, Math.PI - 0.33, 0x189664],
      [1426.6, 4.55, Math.PI - 0.41, 0x204bb1],
      [1431, 4.8, Math.PI - 0.26, 0xbb2870],
      [1419.48, -4.04, Math.PI - 0.09, 0x125ce7],
      [1425.5, -4.64, 0.31, 0x227c66],
      [1436, -5.26, 0.25, 0x1ea665],
    ] as const) {
      const car = g.clone(true);
      car.traverse((o) => {
        if (o instanceof Mesh && o.material === this.tint(blue)) o.material = this.tint(paint);
      });
      this.place(car, d, side);
      car.rotation.y += angle;
      this.parked.add(car);
    }
    mergeStaticGroup(this.parked, this.sealed, undefined, solid);
    g.add(driver);
    mergeStaticGroup(g, this.sealed, new Set(this.wheels), solid);
  }
  private place(g: Group, d: number, lane: number) {
    const p = this.course.place(d, lane, this.actor);
    g.position.set(p.x, p.y, p.z);
    g.rotation.y = p.heading;
  }
  update(metres: number, time: number, evening: number) {
    const d = metres % lap;
    const here = this.course.place(metres, 0, this.actor);
    this.eveningSky.position.set(here.x, here.y, here.z);
    this.eveningSky.material.opacity = evening * 0.94;
    this.eveningSky.visible = evening > 0.001;
    for (let i = 0; i < this.portraits.length; i++) {
      this.portraits[i]!.rotation.z = 0.045 * Math.sin(time * 2.7 + i * 1.95);
    }
    this.dusk.value = evening;
    this.animateFestival(d, time, evening);
    this.materials.KhaoSanShops.color.setRGB(
      1 - 0.46 * evening,
      1 - 0.57 * evening,
      1 - 0.4 * evening,
    );
    this.materials.KhaoSanSigns.color.setRGB(
      1 + 0.65 * evening,
      1 + 0.22 * evening,
      1 + 0.42 * evening,
    );
    this.play.visible = Math.abs(d - 490) < 145;
    this.poses.bucketTilt = this.poses.jetReach = null;
    if (this.play.visible) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 2.6);
      this.bucket.rotation.z = -0.49 - 1.07 * pulse;
      this.stream.scale.set(0.86 + 0.64 * pulse, 1.29, 1.4);
      this.jet.scale.set(-1.42 - 0.26 * Math.sin(time * 3.14), 0.97, 1.21);
      this.curtain.scale.set(-1.63 - 0.32 * Math.cos(time * 3.1), 1, 1.5);
      this.water.color.setRGB(0.64 + 0.21 * evening, 0.92 - 0.23 * evening, 1);
      for (let i = 0; i < this.drops.count; i++) {
        const f = (time * (0.83 + (i % 5) * 0.06) + i * 0.618) % 1;
        const source = i % 3 === 0 ? this.jet : i % 3 === 1 ? this.stream : this.curtain;
        const fan = 0.28 + Math.sin(i * 0.72) * 0.48;
        const rise = source.scale.y * (0.76 + 0.28 * Math.cos(i * 1.71));
        this.dummy.position.set(
          source.position.x + f * source.scale.x * (3.18 + fan),
          source.position.y * (1 - f * f) + rise * 4 * f * (1 - f),
          source.position.z + Math.sin(i * 5.72) * (0.04 + 0.61 * f),
        );
        const spread = 0.017 + 0.027 * (0.5 + 0.5 * Math.sin(i * 18));
        this.dummy.scale.set(spread, spread * (0.63 + 1.83 * f), spread);
        this.dummy.updateMatrix();
        this.drops.setMatrixAt(i, this.dummy.matrix);
      }
      this.drops.instanceMatrix.needsUpdate = true;
      this.poses.bucketTilt = this.bucket.rotation.z;
      this.poses.jetReach = this.jet.scale.x;
    }
    this.parked.visible = Math.abs(d - 1440) < 180;
    this.vehicle.visible = Math.abs(d - 1420) < 155;
    this.place(this.vehicle, 1425.65 + 1.57 * Math.sin(time * 0.26), -2.54);
    for (const wheel of this.wheels) wheel.rotation.x = -4.91 * Math.sin(time * 0.26);
    this.poses.taxiWheel = this.vehicle.visible ? this.wheels[0]!.rotation.x : null;
  }
  frameView(metres: number, camera: Vector3, ahead: CoursePlace) {
    const d = metres % lap;
    for (const [at, to, lane, lift] of views) {
      const gap = Math.abs(at - d);
      // Follow the moving rider through a side view. A fixed point would
      // whip the camera around as the rider passed the wok or the taxi.
      const marketOrRank = at === 960 || at === 1420;
      const leave = marketOrRank ? 20 : to - at - 2;
      const t = Math.min(1, (49 - gap) / 30, 1 - (d - at) / leave);
      if (t <= 0 || (at === 497.5 && d < 487)) continue;
      const r = this.course.place(metres, 0, this.actor),
        p = this.course.place(to + (marketOrRank ? Math.max(0, d - at) : 0), lane, this.target);
      const enter = at === 497.5 ? Math.min(t, (d - 487) / 10.5) : t;
      const w = enter * enter * (3 - 2 * enter);
      aimAtLandmark(camera, ahead, r, p, w, lift, 2.35, 4.8, 18.8, 'alongside');
    }
  }
  get sideLandmark() {
    return this.play.position;
  }
  report() {
    return this.poses;
  }
  dispose() {
    this.root.clear();
    this.halos.dispose();
    for (const item of [
      this.sheet,
      this.signAtlas,
      this.haze,
      this.vapor,
      this.bulbs,
      ...this.sealed,
    ])
      item.dispose();
    this.sealed.length = 0;
    this.wheels.length = 0;
    this.play.clear();
    this.vehicle.clear();
    this.parked.clear();
    this.drops.dispose();
    this.eveningSky.geometry.dispose();
    this.eveningSky.material.dispose();
    this.portraitGeo.dispose();
    for (const mat of this.portraitMaterials) {
      mat.map?.dispose();
      mat.dispose();
    }
    this.portraits.length = 0;
    this.portraitMaterials.length = 0;
    for (const a of [
      this.handle,
      this.hose,
      this.box,
      this.round,
      this.cylinder,
      this.bucketShape,
      this.water,
      ...this.paints.values(),
      ...this.maps,
      ...Object.values(this.materials),
    ])
      a.dispose();
    this.paints.clear();
  }
}
