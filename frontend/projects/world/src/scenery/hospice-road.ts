import { saintBernard } from './saint-bernard';
import { aimAtLandmark } from './road-view';
import {
  CanvasTexture,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import {
  color,
  cos,
  mix,
  positionLocal,
  positionWorld,
  sin,
  smoothstep,
  texture,
  uniform,
  uv,
  vec2,
  vec3,
} from 'three/tsl';
import type { Course, CoursePlace } from './course';
const views = [
  [120, 151, 4.2, 2.8],
  [4120, 4155, 0, 2.55],
  [8240, 8273, -2.1, 3.0],
  [12750, 12798, 50, 0.8],
  [15510, 15543, 3.15, 3.12],
  [17090, 17120, 3.7, 3.74],
] as const;
const scratch = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });

export class HospiceRoad {
  readonly root = new Group();
  readonly materials = {
    HospiceRoad: new MeshBasicNodeMaterial({ side: DoubleSide }),
    PassScree: new MeshBasicNodeMaterial({ side: DoubleSide }),
    HospiceStone: new MeshBasicNodeMaterial({ side: DoubleSide }),
    SnowCut: new MeshBasicMaterial({ side: DoubleSide }),
    ColLake: new MeshBasicNodeMaterial({ side: DoubleSide }),
    PassPeaks: new MeshBasicNodeMaterial({ side: DoubleSide, alphaTest: 0.36, fog: false }),
  };
  private readonly lake = uniform(0);
  private readonly animal = saintBernard();
  private readonly head = new Group();
  private readonly pole = new CylinderGeometry(0.048, 0.075, 5.8, 9);
  private readonly metal = new MeshBasicMaterial({ color: 0x8a969d });
  private readonly wind = uniform(0);
  private readonly dog = new Group();
  private readonly border = new Group();
  private readonly court = new Group();
  private readonly gallery = new Group();
  private readonly sheet = new PlaneGeometry(1, 1, 24, 14);
  private readonly board = new PlaneGeometry(1, 1);
  private readonly coat = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
  private readonly flags: MeshBasicNodeMaterial[] = [];
  private readonly signs: MeshBasicMaterial[] = [];
  private readonly paint: CanvasTexture[] = [];
  private readonly point = scratch();
  private readonly target = scratch();
  private readonly poses = {
    lakeRipple: null as number | null,
    dogHead: null as number | null,
    flagFold: null as number | null,
    hospiceFlag: null as number | null,
  };
  static async load(course: Course) {
    const loader = new TextureLoader();
    const result = await Promise.allSettled(
      [
        'stbernard-hospice',
        'stbernard-snow',
        'stbernard-ridges',
        'galibier-tarmac',
        'furka-scree',
        'stbernard-dog',
      ].map((n) => loader.loadAsync('courses/' + n + '.webp')),
    );
    const maps = result.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const error = result.find((r) => r.status === 'rejected');
    if (error) {
      for (const m of maps) m.dispose();
      throw error.reason;
    }
    return new HospiceRoad(course, maps);
  }
  private constructor(
    private readonly course: Course,
    private readonly maps: Texture[],
  ) {
    for (const t of maps) {
      t.flipY = false;
      t.colorSpace = SRGBColorSpace;
    }
    const [stone, snow, peaks, road, scree, dog] = maps as [
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
    ];
    // The second UV tile carries sunlight and relative height. Sample the
    // joints in world space to avoid shearing a photo across pointed peaks.
    const exposed = smoothstep(0.999, 1.001, uv().x);
    const layers = texture(
      scree,
      vec2(
        positionWorld.x.add(positionWorld.z.mul(0.53)),
        positionWorld.y.add(positionWorld.z.mul(0.12)),
      ).mul(0.084),
    ).rgb;
    const cracks = texture(
      scree,
      vec2(
        positionWorld.z.sub(positionWorld.x.mul(0.29)),
        positionWorld.y.mul(1.7).sub(positionWorld.x.mul(0.15)),
      ).mul(0.24),
    ).rgb;
    const slope = uv().x.sub(1).mul(0.95).add(0.05).add(uv().y.oneMinus().mul(0.31));
    const granite = layers.mul(cracks.add(0.52)).mul(slope).mul(color(0xc3ccd3));
    this.materials.HospiceStone.colorNode = mix(texture(stone).rgb, granite, exposed);
    stone.anisotropy = 8;
    peaks.anisotropy = 4;
    this.materials.SnowCut.map = snow;
    // Join the three arcs at the same saddle. The end of each arc is
    // taller than the start, so scale the incoming height before blending.
    const blend = smoothstep(0.704, 0.774, uv().x);
    const incoming = vec2(uv().x.sub(0.59), uv().y.oneMinus().mul(1.29).oneMinus());
    const panorama = mix(texture(peaks), texture(peaks, incoming), blend);
    this.materials.PassPeaks.colorNode = panorama.rgb;
    this.materials.PassPeaks.opacityNode = panorama.a;
    road.wrapS = road.wrapT = scree.wrapS = scree.wrapT = RepeatWrapping;
    road.anisotropy = 4;
    scree.anisotropy = 4;
    // Road UVs store lateral position and the covered distance in seven-metre bays.
    // Recesses on the right admit diagonal shafts of light across the tarmac.
    const lane = uv().x,
      bay = uv().y.oneMinus();
    const covered = smoothstep(0.005, 0.025, bay);
    const light = smoothstep(-0.75, -0.52, sin(bay.mul(6.283185).add(lane.mul(2.1))));
    const shade = mix(1, lane.oneMinus().mul(0.68).add(0.1).mul(light).add(0.23), covered);
    const edge = smoothstep(0.36, 0.5, lane.sub(0.5).abs());
    const macadam = texture(road, positionWorld.xz.mul(0.16)).rgb;
    this.materials.HospiceRoad.colorNode = macadam
      .mul(color(0xdddfea))
      .mul(shade)
      .mul(edge.mul(0.22).add(0.86));

    const ground = texture(scree, positionWorld.xz.mul(0.055)).rgb;
    const strata = texture(scree, positionWorld.xz.mul(0.009)).rgb;
    const turf = smoothstep(
      -0.46,
      0.6,
      sin(positionWorld.x.mul(0.021).add(positionWorld.z.mul(0.008)))
        .mul(0.51)
        .add(cos(positionWorld.z.mul(0.038)).mul(0.32))
        .add(strata.g.sub(0.24).mul(2.3))
        .add(ground.r.mul(0.39))
        .sub(smoothstep(2020, 2370, positionWorld.y).mul(0.7)),
    );
    const rock = ground.mul(color(0xbac1d2)).mul(strata.r.add(0.62));
    this.materials.PassScree.colorNode = mix(rock, ground.mul(color(0x97bd42)), turf);

    // The still image in the lake follows the opposite bank. Only wave
    // distortion advances with time, leaving the mountain and ice fixed.
    const along = uv().x;
    const across = uv().y;
    const ripples = sin(
      positionWorld.z
        .mul(3.8)
        .add(this.lake)
        .add(sin(positionWorld.x.mul(0.68)).mul(1.45)),
    );
    const chop = cos(
      positionWorld.x
        .mul(2.8)
        .sub(this.lake.mul(1.34))
        .add(sin(positionWorld.z.mul(1.7))),
    );
    const wave = ripples.mul(0.6).add(chop.mul(0.4));
    const ridge = texture(
      peaks,
      vec2(
        along.mul(0.81).add(0.11).add(chop.mul(0.004)),
        across.mul(-1.08).add(0.99).add(wave.mul(0.047)),
      ),
    );
    const water = mix(color(0x102e42), color(0x267581), across);
    const sky = mix(color(0x799fb7), ridge.rgb.mul(color(0x72aab7)), ridge.a);
    const glints = smoothstep(0.913, 1, wave).mul(0.12);
    this.materials.ColLake.colorNode = mix(water, sky, across.oneMinus().mul(0.46).add(0.18))
      .mul(wave.mul(0.18).add(0.92))
      .add(vec3(glints));
    this.dog.add(new Mesh(this.animal.body, this.coat), this.head);
    this.head.add(new Mesh(this.animal.head, this.coat));
    this.head.position.set(0, 0.79, 0.4);
    this.locate(this.dog, 15520.34, 4.68);
    this.dog.rotation.y -= 1.03;
    this.dog.position.y += 0.102;
    const companion = new Group();
    const resting = new Mesh(this.animal.head, this.coat);
    resting.position.set(0, 0.79, 0.4);
    resting.rotation.y = 0.3;
    companion.add(new Mesh(this.animal.body, this.coat), resting);
    this.locate(companion, 15525.5, 7.09);
    companion.position.y += 0.05;
    companion.scale.setScalar(0.93);
    companion.rotation.y -= 1.59;
    this.court.add(companion);
    // Reuse the original portrait on the visitor sign.
    dog.flipY = true;
    this.panel(
      this.court,
      15526.6,
      5.26,
      1.56,
      1.72,
      1.1,
      this.artwork((ctx) => {
        ctx.fillStyle = '#782d21';
        ctx.fillRect(0, 0, 256, 160);
        if (dog.image instanceof HTMLImageElement) ctx.drawImage(dog.image, 54, 4, 148, 98);
        ctx.fillStyle = '#fff5dc';
        ctx.font = 'bold 26px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('MUSÉE · CHENIL', 128, 135);
      }),
      -0.35,
    );
    this.root.add(this.dog, this.border, this.court);
    this.flag(true, 15525, -5.25, this.court);
    this.flag(true, 17094, -5.65);
    this.flag(false, 17096.75, 5.61);
    this.wayfinding();
    this.update(0, 0);
  }
  private artwork(draw: (ctx: CanvasRenderingContext2D) => void) {
    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 480;
    const ctx = canvas.getContext('2d')!;
    ctx.scale(3, 3);
    draw(ctx);
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 4;
    this.paint.push(map);
    return map;
  }
  private locate(g: Group, d: number, lane: number) {
    const p = this.course.place(d, lane, this.point);
    g.position.set(p.x, p.y, p.z);
    g.rotation.y = p.heading;
  }
  private flag(swiss: boolean, d: number, lane: number, parent = this.border) {
    const map = this.artwork((ctx) => {
      if (swiss) {
        // A square Swiss flag uses equal arms, each 7/6 as long as it is wide.
        ctx.scale(256 / 32, 160 / 32);
        ctx.fillStyle = '#d5202c';
        ctx.fillRect(0, 0, 32, 32);
        ctx.fillStyle = '#fffdf3';
        ctx.fillRect(13, 6, 6, 20);
        ctx.fillRect(6, 13, 20, 6);
      } else {
        for (const [j, c] of ['#387a57', '#f1eee2', '#b83d3c'].entries()) {
          ctx.fillStyle = c;
          ctx.fillRect((j * 256) / 3, 0, 86, 160);
        }
      }
    });
    const mat = new MeshBasicNodeMaterial({ side: DoubleSide, map });
    const end = uv().x,
      phase = this.wind.add(end.mul(6.9)).add(parent === this.court ? 1.8 : swiss ? 0 : 1);
    mat.positionNode = positionLocal.add(
      vec3(0, cos(phase).mul(end).mul(0.065), sin(phase).mul(end).mul(0.218)),
    );
    this.flags.push(mat);
    const staff = new Mesh(this.pole, this.metal);
    staff.position.y = 2.65;
    const flag = new Mesh(this.sheet, mat),
      g = new Group();
    g.add(flag, staff);
    parent.add(g);
    this.locate(g, d, lane);
    g.rotation.y += 0.32;
    const w = swiss ? 1.44 : 2.16;
    flag.scale.set(w, 1.44, 1);
    flag.position.set(w * 0.5, 4.61, 0);
  }
  private wayfinding() {
    const signs = this.gallery;
    this.root.add(signs);
    const col = this.artwork((ctx) => {
      ctx.fillStyle = '#084b8a';
      ctx.fillRect(0, 0, 256, 160);
      ctx.strokeStyle = '#fcf8ea';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(5, 5, 246, 150, 9);
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 31px sans-serif';
      ctx.fillText('Col du', 128, 42);
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText('Gᵈ St Bernard', 128, 83);
      ctx.font = 'bold 23px sans-serif';
      ctx.fillText('alt. 2473 m', 128, 132);
    });
    this.panel(this.border, 17099.8, -4.95, 1.95, 2.36, 1.47, col, 0.17);
    this.panel(
      this.border,
      17106,
      4.68,
      1.65,
      1.96,
      1.14,
      this.artwork((ctx) => {
        ctx.fillStyle = '#135182';
        ctx.fillRect(0, 0, 256, 160);
        ctx.strokeStyle = '#e4e8e4';
        ctx.lineWidth = 6;
        ctx.strokeRect(6, 6, 244, 148);
        ctx.font = 'bold 54px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fff';
        ctx.fillText('ITALIA', 128, 111);
        for (const [j, c] of ['#168055', '#faf6e7', '#d53638'].entries()) {
          ctx.fillStyle = c;
          ctx.fillRect(84 + j * 30, 23, 30, 31);
        }
      }),
      -0.25,
    );
    this.panel(
      this.court,
      15543.91,
      0,
      5.76,
      7.38,
      1.17,
      this.artwork((ctx) => {
        ctx.fillStyle = '#743d29';
        ctx.fillRect(0, 0, 256, 160);
        ctx.strokeStyle = '#fffbe0';
        ctx.lineWidth = 3;
        ctx.strokeRect(2, 4, 252, 152);
        ctx.fillStyle = '#fff8de';
        ctx.textAlign = 'center';
        ctx.scale(1, 3.7);
        ctx.font = 'bold 24px sans-serif';
        ctx.fillText('BIENVENUE', 128, 30);
      }),
    );
    this.panel(
      this.border,
      17102.186,
      4.07,
      1.06,
      0.69,
      0.52,
      this.artwork((ctx) => {
        ctx.fillStyle = '#B7B4A4';
        ctx.fillRect(0, 0, 256, 160);
        ctx.fillStyle = '#3f4243';
        ctx.textAlign = 'center';
        ctx.font = 'bold 51px serif';
        ctx.fillText('ITALIA', 128, 58);
        ctx.font = 'bold 75px serif';
        ctx.fillText('9', 128, 138);
      }),
    );
    this.panel(
      this.court,
      15522.28,
      -9.98,
      4.27,
      4.39,
      0.87,
      this.artwork((ctx) => {
        ctx.fillStyle = '#674427';
        ctx.fillRect(0, 0, 256, 160);
        ctx.strokeStyle = '#f5ebd3';
        ctx.strokeRect(5, 5, 246, 150);
        ctx.fillStyle = '#fff8de';
        ctx.scale(1, 3);
        ctx.font = 'bold 31px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('HOSPICE', 128, 39);
      }),
    );
    const distance = this.artwork((ctx) => {
      ctx.fillStyle = '#0c4887';
      ctx.fillRect(0, 0, 256, 160);
      ctx.strokeStyle = '#f8f7fa';
      ctx.lineWidth = 4;
      ctx.strokeRect(3, 3, 250, 154);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 19px sans-serif';
      ctx.fillText('Gᵈ St Bernard', 16, 25);
      ctx.font = 'bold 20px sans-serif';
      for (const [i, [city, km]] of (
        [
          ['Aosta', '36'],
          ['Torino', '146'],
          ['Milano', '206'],
          ['Genova', '274'],
          ['Nice', '323'],
        ] as const
      ).entries()) {
        ctx.textAlign = 'left';
        ctx.fillText(city, 20, 49 + i * 24);
        ctx.textAlign = 'right';
        ctx.fillText(km, 236, 49 + i * 24);
      }
    });
    this.panel(signs, 154.8, -4.14, 3.76, 2.44, 1.86, distance, 0.18);
    this.panel(
      signs,
      154.75,
      -4.14,
      2.45,
      2.44,
      0.58,
      this.artwork((ctx) => {
        ctx.fillStyle = '#0c4887';
        ctx.fillRect(0, 0, 256, 160);
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 5;
        ctx.strokeRect(3, 3, 250, 154);
        ctx.fillStyle = '#fff';
        ctx.scale(1, 2.2);
        ctx.font = 'bold 48px sans-serif';
        ctx.fillText('Col   ↗', 48, 54);
      }),
      0.18,
    );
    this.panel(
      signs,
      133.17,
      3.68,
      1.87,
      0.63,
      0.85,
      this.artwork((ctx) => {
        ctx.fillStyle = '#f1f1e7';
        ctx.fillRect(0, 0, 256, 160);
        ctx.fillStyle = '#c1262b';
        ctx.fillRect(12, 9, 232, 76);
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.scale(1.8, 1);
        ctx.font = 'bold 69px sans-serif';
        ctx.fillText('21', 71, 71);
        ctx.fillStyle = '#222831';
        ctx.fillText('37', 71, 147);
      }),
      0.16,
    );
  }
  private panel(
    parent: Group,
    d: number,
    lane: number,
    y: number,
    w: number,
    h: number,
    map: Texture,
    angle = 0,
  ) {
    const mat = new MeshBasicMaterial({ side: DoubleSide, map });
    this.signs.push(mat);
    const sign = new Mesh(this.board, mat),
      g = new Group();
    g.add(sign);
    parent.add(g);
    this.locate(g, d, lane);
    sign.scale.set(w, h, 1);
    sign.position.y = y;
    g.rotation.y += angle;
  }
  update(metres: number, time: number) {
    this.lake.value = time * 0.84;
    this.wind.value = time * 2.46;
    this.dog.visible = Math.abs(metres - 15523) < 152;
    this.gallery.visible = metres < 410;
    this.court.visible = Math.abs(metres - 15525) < 280;
    this.poses.hospiceFlag = this.court.visible ? Math.sin(this.wind.value + 8.7) * 0.218 : null;
    this.border.visible = Math.abs(metres - 17102) < 259;
    this.head.rotation.y = 0.41 + 0.44 * Math.sin(time * 0.93) + 0.095 * Math.sin(time * 1.69);
    this.head.rotation.x = 0.075 * Math.sin(time * 1.27);
    this.poses.dogHead = this.dog.visible ? this.head.rotation.y : null;
    this.poses.lakeRipple = Math.abs(metres - 12750) < 240 ? this.lake.value : null;
    this.poses.flagFold = this.border.visible ? Math.sin(this.wind.value + 6.9) * 0.218 : null;
  }
  frameView(metres: number, camera: Vector3, ahead: CoursePlace) {
    const d = metres;
    for (const [at, to, lane, lift] of views) {
      const gap = Math.abs(at - d);
      if (gap > 64) continue;
      const r = this.course.place(metres, 0, this.point),
        p = this.course.place(to, lane, this.target);
      // Finish returning to the chase before passing the focal point.
      const span = metres <= at ? 64 : Math.min(57, to - at - 3);
      const t = 1 - Math.min(1, gap / span);
      const w = t * t * (3 - 2 * t);
      const eye = at === 12750 ? 3.21 : at === 4120 ? 3.18 : 2.13;
      aimAtLandmark(camera, ahead, r, p, w, lift, eye, 4.8, 18.8);
    }
  }
  report() {
    return this.poses;
  }
  dispose() {
    this.root.clear();
    for (const resource of [
      this.sheet,
      this.board,
      this.coat,
      this.animal.body,
      this.animal.head,
      this.pole,
      this.metal,
      ...this.flags,
      ...this.signs,
      ...this.paint,
      ...this.maps,
      ...Object.values(this.materials),
    ])
      resource.dispose();
  }
}
