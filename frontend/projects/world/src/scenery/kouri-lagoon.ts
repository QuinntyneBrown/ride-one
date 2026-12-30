import { bridgeLaunch, glassBoat, hentona, nobori, paddleWheel, trike } from './okinawa-landmarks';
import { roadView } from './road-view';
import {
  BufferGeometry,
  CanvasTexture,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  MeshLambertMaterial,
  MirroredRepeatWrapping,
  PlaneGeometry,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import {
  cameraPosition,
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
const point = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
// Metres, turn radius, target lane 42 m ahead, lift, pitch, camera distance.
// Keep the bearing ahead while passing. Fixed targets spun the camera round
// as they crossed behind the rider, particularly beside the Hentona stop.
const stops = [
  [80, 78, -4.15, 0.49, 1.34, 5.89],
  [2760, 115, 29.8, 0.68, 1.34, 6.18],
  [4935, 95, -8.4, 0.51, 1.02, 6.46],
  [5470, 181, -22.8, 3.35, -0.58, 8.63],
  [6910, 115, -18.4, 1.55, 1.15, 7.58],
  [8910, 125, -58.2, 4.17, -1.9, 9.33],
  [11830, 150, -56.4, 8.51, -1.59, 12.69],
  [16190, 141, -61.62, 5.67, -1.42, 9.83],
] as const;
/** One local atlas keeps all six stops in the signs draw. Coordinates
 * in the Blender model use cells numbered from the upper left. */
function noticeBoards(existing: Texture) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(existing.image as HTMLImageElement, 0, 0, 512, 512);
  // The original route rectangle gives way to a shield. Reuse its corner
  // for the bridge balusters to avoid thousands of separate uprights.
  ctx.clearRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 8) {
    ctx.fillStyle = '#95a8ae';
    ctx.fillRect(x, 0, 3, 256);
    ctx.fillStyle = '#fffef6';
    ctx.fillRect(x + 1, 0, 2, 256);
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  function label(text: string, x: number, y: number, h: number, w: number, c: string) {
    ctx.fillStyle = c;
    ctx.font = 'bold ' + h + 'px "Yu Gothic", sans-serif';
    ctx.fillText(text, x, y, w);
  }
  const white = '#fffff2',
    navy = '#153768',
    blue = '#034398';
  ctx.fillStyle = blue;
  ctx.strokeStyle = white;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(633, 242);
  ctx.bezierCurveTo(599, 234, 526, 96, 527, 51);
  ctx.quadraticCurveTo(527, 14, 582, 15);
  ctx.lineTo(697, 15);
  ctx.quadraticCurveTo(754, 14, 752, 50);
  ctx.bezierCurveTo(751, 94, 676, 244, 643, 242);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  label('国道', 640, 49, 35, 101, white);
  label('58', 640, 122, 104, 158, white);
  label('ROUTE', 640, 178, 22, 87, white);
  const disc = (x: number, y: number, r: number, c: string) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  disc(896, 128, 123, '#eb302b');
  disc(896, 128, 100, white);
  label('50', 896, 132, 131, 163, blue);
  disc(640, 384, 125, '#ffce04');
  disc(640, 384, 101, white);
  label('バス停', 640, 363, 53, 159, navy);
  label('BUS', 640, 422, 55, 134, navy);
  ctx.fillStyle = white;
  ctx.fillRect(768, 256, 256, 256);
  label('67', 896, 374, 198, 218, blue);
  ctx.fillStyle = '#fff0c7';
  ctx.fillRect(0, 512, 1024, 256);
  label('共同売店', 506, 608, 126, 729, navy);
  label('MARKET', 510, 713, 59, 579, '#cb4348');
  for (const x of [78, 944])
    for (const i of [-1, 0, 1])
      disc(x, 640 + i * 62, 25, i > 0 ? '#08a996' : i < 0 ? '#f74020' : '#ff9f0e');
  ctx.fillStyle = '#3d5054';
  ctx.fillRect(0, 768, 512, 256);
  label('こうりおおはし', 256, 893, 116, 451, white);
  for (const [i, text] of ['沖縄そば', '冷たい氷', 'おにぎり'].entries()) {
    const x = 512 + i * 128;
    ctx.fillStyle = ['#e91835', '#f7ae07', '#00868c'][i]!;
    ctx.fillRect(x, 768, 128, 256);
    for (const [j, letter] of [...text].entries())
      label(letter, x + 63, 809 + j * 56, 55, 96, white);
  }
  ctx.fillStyle = '#111d32';
  ctx.fillRect(896, 768, 128, 256);
  ctx.save();
  ctx.translate(960, 895);
  ctx.scale(1, 4.29);
  label('辺土名', 0, 0, 49, 119, '#ffe571');
  ctx.restore();
  return new CanvasTexture(canvas);
}

function cloudEdge(existing: Texture) {
  const c = document.createElement('canvas');
  const img = existing.image as HTMLImageElement;
  c.width = img.width;
  c.height = img.height;
  const ctx = c.getContext('2d')!;
  ctx.drawImage(img, 0, 0);
  const fade = ctx.createLinearGradient(0, 0, c.width, 0);
  fade.addColorStop(0, 'transparent');
  fade.addColorStop(0.14, 'black');
  fade.addColorStop(0.86, 'black');
  fade.addColorStop(1, 'transparent');
  ctx.globalCompositeOperation = 'destination-in';
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, c.width, c.height);
  return new CanvasTexture(c);
}
function wash() {
  const geo = new BufferGeometry(),
    positions: number[] = [],
    indices: number[] = [];
  for (let i = 0; i <= 30; i++) {
    const t = i / 30,
      w = 0.16 + 0.68 * Math.sin(Math.PI * t) ** 0.65,
      x = 0.73 * Math.sin(t * 14) + 0.29 * Math.cos(t * 29);
    positions.push(x, 0, (t - 0.5) * 11, x + w, 0.026, (t - 0.5) * 11);
    if (i) {
      const k = i * 2;
      indices.push(k - 2, k - 1, k, k, k - 1, k + 1);
    }
  }
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
export class KouriLagoon {
  readonly root = new Group();
  readonly materials = {
    OkinawaAsphalt: new MeshBasicNodeMaterial({ side: DoubleSide }),
    OkinawaLagoon: new MeshBasicNodeMaterial({ side: DoubleSide }),
    RyukyuPlants: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.42 }),
    CoralBlocks: new MeshBasicMaterial({ side: DoubleSide }),
    RyukyuHouses: new MeshBasicMaterial({ side: DoubleSide }),
    ShisaGuardians: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.42 }),
    OkinawaSigns: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.42 }),
    KouriCumulus: new MeshBasicMaterial({ side: DoubleSide, transparent: true, depthWrite: false }),
  };
  private readonly p = point();
  private readonly t = point();
  private readonly cycad = new Group();
  private readonly swimmer = new Group();
  private readonly foam = new Group();
  private readonly arms = [new Group(), new Group()];
  private readonly globe = new SphereGeometry(1, 12, 8);
  private readonly leaves = new PlaneGeometry(2.76, 2.1);
  private readonly leavesPaint = new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.42 });
  private readonly spray = wash();
  private readonly white = new MeshBasicMaterial({
    color: 0xeff9e8,
    side: DoubleSide,
    transparent: true,
    opacity: 0.77,
    depthWrite: false,
  });
  private readonly colours = new Map<number, MeshLambertMaterial>();
  private readonly tide = uniform(0);
  private readonly shapes = new Set<BufferGeometry>();
  private readonly paint = new MeshBasicMaterial({ side: DoubleSide, vertexColors: true });
  private readonly bus = this.moving(hentona());
  private readonly nobori = this.moving(nobori());
  private readonly trike = this.moving(trike());
  private readonly paddles = this.moving(paddleWheel());
  private readonly skiff = this.moving(bridgeLaunch());
  private readonly glassBoat = this.moving(glassBoat());
  private readonly shown = {
    busTravel: null as number | null,
    bannerFold: null as number | null,
    pedalTurn: null as number | null,
    skiffTravel: null as number | null,
    glassBoatTravel: null as number | null,
    cycadSway: null as number | null,
    swimmerStroke: null as number | null,
    foamTravel: null as number | null,
  };
  static async load(course: Course) {
    const res = await Promise.allSettled(
      ['lagoon', 'plants', 'walls', 'houses', 'shisa', 'signs', 'clouds'].map((key) =>
        new TextureLoader().loadAsync('courses/okinawa-' + key + '.webp'),
      ),
    );
    const imgs = res.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : [])),
      fail = res.find((r) => r.status === 'rejected');
    if (fail) {
      for (const img of imgs) img.dispose();
      throw fail.reason;
    }
    return new KouriLagoon(course, imgs);
  }
  private moving(geometry: BufferGeometry) {
    this.shapes.add(geometry);
    const item = new Mesh(geometry, this.paint);
    this.root.add(item);
    return item;
  }

  private float(
    boat: Mesh,
    metres: number,
    station: number,
    offshore: number,
    radius: number,
    speed: number,
    time: number,
  ) {
    boat.visible = Math.abs(metres - station) < 194;
    if (!boat.visible) return null;
    // Elliptical track keeps the launch between shore and reef. Its bow
    // follows the tangent even when the boat turns around at either end.
    const phase = (time - 30) * speed;
    const d = station + radius * Math.sin(phase);
    const p = this.course.place(d, -offshore + 4 * Math.cos(phase), this.p);
    boat.position.set(p.x, 0.06 + 0.05 * Math.sin(time * 1.06), p.z);
    boat.rotation.set(
      0.019 * Math.sin(time * 0.97),
      p.heading + Math.atan2(-4 * Math.sin(phase), -radius * Math.cos(phase)),
      0.023 * Math.cos(time * 1.29),
      'YXZ',
    );
    return d;
  }

  private oval(
    group: Group,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
  ) {
    let paint = this.colours.get(c);
    if (!paint) {
      paint = new MeshLambertMaterial({ color: c });
      this.colours.set(c, paint);
    }
    const m = new Mesh(this.globe, paint);
    m.position.set(x, y, z);
    m.scale.set(w, h, l);
    group.add(m);
    return m;
  }
  private constructor(
    private readonly course: Course,
    private readonly textures: Texture[],
  ) {
    const [water, plants, walls, houses, shisa, signs, clouds] = textures;
    const atlas = noticeBoards(signs!),
      softClouds = cloudEdge(clouds!);
    textures.push(atlas, softClouds);
    for (const map of textures) {
      map.flipY = false;
      map.colorSpace = SRGBColorSpace;
    }
    water!.wrapS = water!.wrapT = MirroredRepeatWrapping;
    const swell = sin(
      positionWorld.x.mul(0.4).add(positionWorld.z.mul(0.14)).sub(this.tide.mul(0.77)),
    );
    const chop = sin(
      positionWorld.x
        .mul(0.91)
        .sub(positionWorld.z.mul(0.34))
        .add(swell.mul(3))
        .add(this.tide.mul(1.2)),
    );
    const shine = sin(
      positionWorld.z
        .mul(3.11)
        .add(positionWorld.x.mul(0.87))
        .sub(chop.mul(4.11))
        .sub(this.tide.mul(2.13)),
    );
    // Preserve the colour of the reef. Fade small reflections at grazing angles.
    const near = smoothstep(35, 185, positionWorld.distance(cameraPosition)).oneMinus();
    const surface = texture(water!, uv().add(swell.mul(0.009)).sub(chop.mul(0.005))).rgb;
    // Stationary shoals underneath shorter moving crests. Interrupt the
    // broad bands of colour without making them follow the chase camera.
    const bed = sin(positionWorld.x.mul(0.213).sub(positionWorld.z.mul(0.055)));
    const sand = sin(positionWorld.x.mul(0.317).add(positionWorld.z.mul(0.65)).add(bed.mul(5.73)));
    const coral = sin(
      positionWorld.z.mul(0.931).add(positionWorld.x.mul(0.757)).sub(sand.mul(2.9)),
    );
    const shelf = smoothstep(0.73, 1.34, bed.add(coral.mul(0.176)).add(sand.mul(0.367)));
    this.materials.OkinawaLagoon.colorNode = mix(
      vertexColor().rgb,
      surface,
      near.mul(0.183).add(0.04),
    )
      .mul(shelf.mul(0.44).mul(near).oneMinus())
      .add(shine.mul(0.027).add(chop.mul(0.015)).mul(near));
    this.materials.OkinawaSigns.map = atlas;
    const placard = (width: number, height: number, left: number, top: number, span: number) => {
      const panel = new PlaneGeometry(width, height);
      this.shapes.add(panel);
      const tex = panel.attributes['uv']!;
      for (let i = 0; i < 4; i++)
        tex.setXY(
          i,
          left + 0.004 + (span - 0.008) * tex.getX(i),
          top + 0.246 - 0.242 * tex.getY(i),
        );
      return new Mesh(panel, this.materials.OkinawaSigns);
    };
    const number = placard(0.55, 0.346, 0.75, 0.25, 0.25);
    number.position.set(-0.81, 2.27, 4.71);
    const destination = placard(1.23, 0.315, 0.875, 0.75, 0.125);
    destination.position.set(0, 2.69, 4.712);
    this.bus.add(number, destination);
    const fabric = placard(0.826, 2.31, 0.5, 0.75, 0.125);
    fabric.position.z = 0.413;
    fabric.rotation.y = -Math.PI / 2;
    this.nobori.add(fabric);
    for (const hull of [this.skiff, this.glassBoat]) {
      for (const side of [-1, 1]) {
        const wake = new Mesh(this.spray, this.white);
        wake.position.set(3.2 * side, 0.058, -6.91);
        wake.rotation.y = -0.293 * side;
        wake.scale.set(0.87, 1, 1.32);
        hull.add(wake);
      }
    }
    this.trike.add(this.paddles);
    this.paddles.position.y = 0.42;
    this.materials.RyukyuPlants.map = plants!;
    this.materials.CoralBlocks.map = walls!;
    this.materials.RyukyuHouses.map = houses!;
    this.materials.ShisaGuardians.map = shisa!;
    this.materials.KouriCumulus.map = softClouds;
    this.materials.OkinawaAsphalt.colorNode = vertexColor().rgb.mul(
      sin(positionWorld.x.mul(78).add(positionWorld.z.mul(67)))
        .mul(0.043)
        .add(0.96),
    );
    this.leavesPaint.map = plants!;
    const leavesUV = this.leaves.attributes['uv']!;
    for (let i = 0; i < leavesUV.count; i++)
      leavesUV.setXY(i, (2 + leavesUV.getX(i)) / 3, 1 - leavesUV.getY(i));
    for (let i = 0; i < 3; i++) {
      const m = new Mesh(this.leaves, this.leavesPaint);
      m.position.set(0.52 * i, 1.03, -i * 0.28);
      m.rotation.y = 0.35 + i * 0.94;
      this.cycad.add(m);
    }
    const palm = course.place(2765, 6.09, this.p);
    this.cycad.position.set(palm.x, palm.y, palm.z);
    this.oval(this.swimmer, 0x49777c, 0, 0.03, 0, 0.21, 0.13, 0.47);
    this.oval(this.swimmer, 0xad7e5c, 0, 0.16, -0.46, 0.14, 0.15, 0.15);
    this.oval(this.swimmer, 0xdfa54a, 0, 0.23, -0.47, 0.145, 0.103, 0.14);
    for (const [i, g] of this.arms.entries()) {
      const side = i === 0 ? -1 : 1;
      g.position.set(side * 0.22, 0.1, -0.23);
      this.swimmer.add(g);
      this.oval(g, 0xb68662, side * 0.1, 0, -0.12, 0.083, 0.087, 0.2);
      this.oval(g, 0xad7e5c, side * 0.18, -0.02, -0.37, 0.071, 0.074, 0.18);
    }
    const island = course.place(16223, -49, this.p);
    this.foam.position.set(island.x, 0.14, island.z);
    this.foam.rotation.y = island.heading;
    for (let i = 0; i < 6; i++) {
      const m = new Mesh(this.spray, this.white);
      m.rotation.y = i * 0.47;
      m.position.set((i - 3) * 1.35, 0, (i - 3) * 2.6);
      this.foam.add(m);
    }
    this.root.add(this.cycad, this.swimmer, this.foam);
  }
  update(metres: number, time: number) {
    this.tide.value = time;
    this.bus.visible = Math.abs(metres - 106) < 220 && time < 72;
    this.shown.busTravel = null;
    if (this.bus.visible) {
      // A single oncoming service. Its route starts beyond the first bend.
      const at = 212 - time * 3.6;
      const p = this.course.pavedPlace(at, 1.947, this.p);
      this.bus.position.set(p.x, p.y, p.z);
      this.bus.rotation.set(p.pitch, p.heading, 0, 'YXZ');
      this.shown.busTravel = at;
    }
    this.nobori.visible = Math.abs(metres - 2780.44) < 128;
    this.shown.bannerFold = null;
    if (this.nobori.visible) {
      const p = this.course.place(2780.44, 5.75, this.p);
      this.nobori.position.set(p.x, p.y + 1.98, p.z);
      this.nobori.rotation.y =
        p.heading + 0.91 + 0.16 * Math.sin(time * 2.8) + 0.07 * Math.sin(time * 4.76);
      this.shown.bannerFold = this.nobori.rotation.y;
    }
    this.shown.skiffTravel = this.float(this.skiff, metres, 5504, 38, 31, 0.095, time);
    this.shown.glassBoatTravel = this.float(this.glassBoat, metres, 16223, 71, 17, 0.125, time);
    this.float(this.trike, metres, 11869, 68, 8, 0.112, time);
    this.shown.pedalTurn = null;
    if (this.trike.visible) {
      // Slow the paddles as the trike rounds either end of the loop.
      const phase = (time - 30) * 0.112;
      this.paddles.rotation.x = phase * 10.8 + 1.75 * Math.sin(phase * 2);
      this.shown.pedalTurn = this.paddles.rotation.x;
    }
    this.cycad.visible = Math.abs(metres - 2778) < 155;
    this.shown.cycadSway = null;
    if (this.cycad.visible) {
      this.cycad.rotation.z = 0.058 * Math.sin(time * 1.34);
      this.shown.cycadSway = this.cycad.rotation.z;
    }
    this.swimmer.visible = Math.abs(metres - 11848) < 160;
    this.shown.swimmerStroke = null;
    if (this.swimmer.visible) {
      const p = this.course.place(11859 + 1.7 * Math.sin(time * 0.33), -53, this.p);
      this.swimmer.position.set(p.x, 0.12 + 0.036 * Math.sin(time * 2.45), p.z);
      this.swimmer.rotation.y = p.heading + 0.67;
      for (const [i, g] of this.arms.entries())
        g.rotation.x = 1.35 * Math.sin(time * 2.45 + i * Math.PI);
      this.shown.swimmerStroke = this.arms[0]!.rotation.x;
    }
    this.foam.visible = Math.abs(metres - 16245) < 190;
    this.shown.foamTravel = null;
    if (this.foam.visible) {
      for (const [i, w] of this.foam.children.entries()) {
        const phase = time * 0.77 + i * 0.68;
        w.position.x = (i - 3) * 1.35 + 1.35 * Math.sin(phase);
        w.scale.x = 0.8 + 0.19 * Math.cos(phase);
      }
      this.shown.foamTravel = this.foam.children[0]!.position.x;
    }
  }
  sightline(metres: number, camera: Vector3, ahead: CoursePlace) {
    for (const [station, radius, lane, lift, pitch, distance] of stops) {
      const gap = Math.abs(metres - station);
      if (gap >= radius) continue;
      const f = 1 - gap / radius;
      const p = this.course.place(metres, -2.1, this.p);
      const t = this.course.place(metres + 42, lane, this.t);
      roadView(camera, ahead, p, t.x, t.z, f * f * (3 - 2 * f), lift, pitch, distance);
      break;
    }
  }
  report() {
    return this.shown;
  }
  dispose() {
    this.root.clear();
    for (const actor of [this.nobori, this.bus, this.trike, this.skiff, this.glassBoat])
      actor.clear();
    this.cycad.clear();
    this.swimmer.clear();
    this.foam.clear();
    for (const item of [
      ...this.shapes,
      this.paint,
      this.globe,
      this.leaves,
      this.leavesPaint,
      this.spray,
      this.white,
      ...this.colours.values(),
      ...Object.values(this.materials),
      ...this.textures,
    ])
      item.dispose();
    this.shapes.clear();
    this.colours.clear();
  }
}
