import { roadView } from './road-view';
import {
  pigeonKeyExpress,
  fred,
  launch,
  pelicanBody,
  pelicanWing,
  rod,
  shade,
} from './overseas-landmarks';
import {
  type BufferGeometry,
  CanvasTexture,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  MirroredRepeatWrapping,
  PlaneGeometry,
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
const railway = 39;
const deck = 6.24;
// Station, radius of the eased turn, lateral target 42 m ahead, lift, pitch and following distance.
// The last row looks across the road to the Atlantic. All other landmarks are on the Gulf side.
const views = [
  [80, 74, 5.9, 0.26, 1.29, 6.14],
  [1510, 180, 30.8, 2.27, 1.12, 8.29],
  [2870, 169, 23.9, 5.28, -1.02, 10.48],
  [4420, 151, 49.1, 6.71, -2.46, 11.88],
  [6310, 146, 32.2, 2.95, 0.79, 9.45],
  [7156, 105, 31.8, 2.62, 1.19, 8.94],
  [8020, 112, -15.3, 0.74, 1.17, 6.64],
] as const;

function wayfinding(signs: Texture) {
  // Keep the local route signs. Add the bridge name, speed plate, key and
  // three differently numbered mile markers to the same draw.
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 800;
  const context = canvas.getContext('2d')!;
  context.drawImage(signs.image as HTMLImageElement, 0, 0, 900, 400);
  const green = '#00604e';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  const faces = [
    ['SEVEN MILE', 'BRIDGE'],
    ['SPEED', 'LIMIT', '55', 'MINIMUM 40'],
    ['LITTLE', 'DUCK', 'KEY'],
    ['MILE', '4', '6'],
    ['MILE', '4', '3'],
    ['MILE', '4', '2'],
  ];
  for (const [i, rows] of faces.entries()) {
    const x = 300 * (i % 3),
      y = i < 3 ? 400 : 600;
    const fg = i === 1 ? '#162027' : '#fffef2';
    context.fillStyle = i === 1 ? '#fffef2' : green;
    context.fillRect(x, y, 300, 200);
    context.lineWidth = i < 3 ? 5 : 8;
    context.strokeStyle = fg;
    context.beginPath();
    context.roundRect(x + 9, y + 6, 282, 188, 13);
    context.stroke();
    context.fillStyle = fg;
    for (const [j, label] of rows.entries()) {
      const font = i > 2 ? (j === 0 ? 48 : 91) : i === 1 ? (j === 2 ? 58 : 34) : 51;
      context.font = 'bold ' + font + 'px sans-serif';
      context.fillText(label, x + 150, y + 16 + (168 * (j + 0.5)) / rows.length, 242);
    }
  }
  return new CanvasTexture(canvas);
}

function featherCloud(edges: Texture) {
  const canvas = document.createElement('canvas');
  const img = edges.image as HTMLImageElement;
  canvas.width = img.width;
  canvas.height = img.height;
  const context = canvas.getContext('2d')!;
  context.drawImage(img, 0, 0);
  const fade = context.createLinearGradient(0, 0, img.width, 0);
  fade.addColorStop(0, 'transparent');
  fade.addColorStop(0.16, 'black');
  fade.addColorStop(0.84, 'black');
  fade.addColorStop(1, 'transparent');
  context.globalCompositeOperation = 'destination-in';
  context.fillStyle = fade;
  context.fillRect(0, 0, img.width, img.height);
  return new CanvasTexture(canvas);
}

function diverFlag() {
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 128;
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#e52229';
  context.fillRect(0, 0, 192, 128);
  context.strokeStyle = '#fffbec';
  context.lineWidth = 22;
  context.beginPath();
  context.moveTo(0, 0);
  context.lineTo(192, 128);
  context.stroke();
  return new CanvasTexture(canvas);
}

export class SevenMileChannel {
  readonly root = new Group();
  readonly materials = {
    KeysPavement: new MeshBasicNodeMaterial({ side: DoubleSide }),
    KeysFlats: new MeshBasicNodeMaterial({ side: DoubleSide }),
    KeysMangroves: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.38 }),
    PigeonCottages: new MeshBasicMaterial({ side: DoubleSide }),
    KeysMarkers: new MeshBasicMaterial({ side: DoubleSide }),
    StraitsCumulus: new MeshBasicMaterial({
      side: DoubleSide,
      transparent: true,
      depthWrite: false,
      opacity: 0.64,
      fog: false,
    }),
  };
  private readonly shapes = new Set<BufferGeometry>();
  private readonly colours = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
  private readonly steel = new MeshBasicMaterial({ color: 0x9aaeb3 });
  private readonly flag = new MeshBasicMaterial({ side: DoubleSide });
  private readonly tram = this.moving(pigeonKeyExpress());
  private readonly pine = this.moving(fred());
  private readonly sapling = this.moving(this.pine.geometry);
  private readonly rod = this.moving(rod());
  private readonly shade = this.moving(shade());
  private readonly cloth = new PlaneGeometry(3.24, 2.16, 16, 2);
  private readonly island = new Group();
  private readonly beach = new Group();
  private readonly boats: Mesh[] = [];
  private readonly birds: { body: Mesh; left: Mesh; right: Mesh }[] = [];
  private readonly palm = new Group();
  private readonly wave = uniform(0);
  private readonly p = point();
  private readonly q = point();
  private readonly readings = {
    palmSway: null as number | null,
    tramTravel: null as number | null,
    flagFold: null as number | null,
    boatTravel: null as number | null,
    pelicanWing: null as number | null,
    fredSway: null as number | null,
    rodTilt: null as number | null,
    sunshadeFold: null as number | null,
  };

  static async load(course: Course) {
    const results = await Promise.allSettled(
      ['flats', 'mangroves', 'cottages', 'markers', 'clouds'].map((id) =>
        new TextureLoader().loadAsync('courses/overseas-' + id + '.webp'),
      ),
    );
    const images = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const error = results.find((r) => r.status === 'rejected');
    if (error) {
      for (const image of images) image.dispose();
      throw error.reason;
    }
    return new SevenMileChannel(course, images);
  }

  private moving(shape: BufferGeometry, parent: Group | Mesh = this.root, paint = this.colours) {
    this.shapes.add(shape);
    const m = new Mesh(shape, paint);
    parent.add(m);
    return m;
  }

  private place(
    item: Mesh | Group,
    station: number,
    lane: number,
    height: number,
    aboveRoad = false,
  ) {
    const p = this.course.place(station, lane, this.p);
    item.position.set(p.x, height + (aboveRoad ? p.y : 0), p.z);
    item.rotation.y = p.heading;
  }

  private constructor(
    private readonly course: Course,
    private readonly textures: Texture[],
  ) {
    const [water, trees, cottages, signs, clouds] = textures;
    const boards = wayfinding(signs!),
      banner = diverFlag(),
      bank = featherCloud(clouds!);
    textures.push(boards, banner, bank);
    for (const t of textures) {
      t.flipY = t === banner;
      t.colorSpace = SRGBColorSpace;
    }
    this.materials.KeysMangroves.map = trees!;
    this.materials.PigeonCottages.map = cottages!;
    this.materials.KeysMarkers.map = boards;
    this.materials.StraitsCumulus.map = bank;
    water!.wrapS = water!.wrapT = MirroredRepeatWrapping;
    // At shallow grazing angles the same short waves would alias all the
    // way to the horizon. Leave only the long sandbars beyond the girders.
    const near = smoothstep(28, 131, positionWorld.distance(cameraPosition)).oneMinus();
    const swell = sin(
      positionWorld.x.mul(0.29).sub(positionWorld.z.mul(0.19)).add(this.wave.mul(0.69)),
    );
    const chop = sin(
      positionWorld.z
        .mul(0.85)
        .add(positionWorld.x.mul(0.39))
        .add(this.wave.mul(1.46))
        .add(swell.mul(3.1)),
    );
    const wind = sin(
      positionWorld.x
        .mul(3.7)
        .sub(positionWorld.z.mul(0.94))
        .sub(this.wave.mul(1.73))
        .add(chop.mul(4.72)),
    );
    const ripples = texture(
      water!,
      uv().add(swell.mul(0.011)).add(chop.mul(0.004)).add(wind.mul(0.0023)),
    ).rgb;
    this.materials.KeysFlats.colorNode = mix(
      vertexColor().rgb,
      ripples,
      near.mul(0.25).add(0.12),
    ).add(wind.mul(0.018).add(chop.mul(0.008)).mul(near));
    this.materials.KeysPavement.colorNode = vertexColor().rgb.mul(
      sin(positionWorld.z.mul(52).add(positionWorld.x.mul(79)))
        .mul(0.038)
        .add(0.976),
    );
    const crown = new PlaneGeometry(11.9, 14.35);
    crown.translate(3.48, 7.16, 0);
    const coord = crown.attributes['uv']!;
    for (let i = 0; i < coord.count; i++) {
      coord.setX(i, coord.getX(i) * 0.497);
      coord.setY(i, 1 - coord.getY(i));
    }
    this.moving(crown, this.palm, this.materials.KeysMangroves).rotation.y = Math.PI - 0.36;
    this.place(this.palm, 112, 11.13, -0.63, true);
    this.root.add(this.palm, this.beach, this.island);

    this.flag.map = banner;
    this.moving(new CylinderGeometry(0.061, 0.08, 9.38, 8), this.island, this.steel).position.y =
      4.69;
    this.cloth.translate(1.62, 8.06, 0);
    this.moving(this.cloth, this.island, this.flag).rotation.y = 0.76;
    this.place(this.island, 2927, 20.77, 1.21);

    // Both pines grow from the former road above adjacent piers. The
    // fishing deck is narrower and starts beyond the last missing arch.
    this.place(this.pine, 5802 + 41 * 13.1, railway, deck);
    this.place(this.sapling, 5802 + 42 * 13.1, railway, deck);
    this.sapling.scale.setScalar(0.46);
    this.sapling.rotation.y -= 0.82;
    this.place(this.rod, 7195, railway - 1.79, 7.62);
    this.rod.rotation.y += Math.PI;
    this.moving(new CylinderGeometry(0.047, 0.061, 3.14, 8), this.beach, this.steel).position.y =
      1.57;
    this.shade.position.y = 2.38;
    this.beach.add(this.shade);
    this.place(this.beach, 8037, -16.31, -0.21, true);

    const hull = launch();
    for (const scale of [1.68, 1.23]) {
      const boat = this.moving(hull);
      boat.scale.setScalar(scale);
      this.boats.push(boat);
    }
    const bird = pelicanBody(),
      wing = pelicanWing();
    for (let i = 0; i < 6; i++) {
      const body = this.moving(bird);
      const left = this.moving(wing, body),
        right = this.moving(wing, body);
      left.scale.x = -1;
      body.scale.setScalar(i % 3 === 0 ? 1.63 : 1.12);
      this.birds.push({ body, left, right });
    }
  }

  update(metres: number, time: number) {
    this.wave.value = time;
    this.palm.visible = metres < 310;
    this.palm.rotation.z = 0.055 + 0.035 * Math.sin(time * 1.35);
    this.readings.palmSway = this.palm.visible ? this.palm.rotation.z : null;

    // One visible service at a time. Switch to the following service only
    // while both are well outside the camera's range.
    const first = 1625 - 2.7 * time;
    const station = first + 1152 * Math.round((metres - first) / 1152);
    this.tram.visible = station > 445 && station < 2980 && Math.abs(metres - station) < 380;
    if (this.tram.visible) this.place(this.tram, station, railway - 0.51, deck + 0.015);
    this.readings.tramTravel = this.tram.visible ? this.tram.position.x : null;

    this.island.visible = Math.abs(metres - 2927) < 383;
    if (this.island.visible) {
      const position = this.cloth.attributes['position']!,
        coord = this.cloth.attributes['uv']!;
      for (let i = 0; i < position.count; i++) {
        const x = coord.getX(i);
        position.setZ(
          i,
          x *
            (0.38 * Math.sin(x * 7 - time * 3.72) +
              0.14 * Math.sin(x * 10 + coord.getY(i) * 2 - time * 5.13)),
        );
      }
      position.needsUpdate = true;
      this.readings.flagFold = position.getZ(16);
    } else this.readings.flagFold = null;

    this.readings.boatTravel = null;
    for (const [i, boat] of this.boats.entries()) {
      boat.visible = Math.abs(metres - 4482) < 516;
      if (!boat.visible) continue;
      // The old draw opening and the timber fenders leave a clear run on both tracks.
      const phase = (time - 30) * 0.038 + i * 2.42;
      const along = 4482 - 16 * Math.cos(phase);
      const lane = 62 + 117 * Math.sin(phase);
      const p = this.course.place(along, lane, this.p);
      boat.position.set(p.x, 0.11 + 0.036 * Math.sin(time * 1.3 + i), p.z);
      boat.rotation.set(
        0,
        p.heading - Math.atan2(117 * Math.cos(phase), 16 * Math.sin(phase)),
        0.012 * Math.sin(time + i),
        'YXZ',
      );
      if (i === 0) this.readings.boatTravel = boat.position.z;
    }
    this.readings.pelicanWing = null;
    for (const [i, b] of this.birds.entries()) {
      const base = i < 3 ? 6337 : 4451;
      b.body.visible = Math.abs(metres - base) < 286;
      if (!b.body.visible) continue;
      const phase = time * 0.18 + i * 0.66 + 0.22;
      const p = this.course.place(base + 16 * Math.sin(phase), 22 + 8 * Math.cos(phase), this.p);
      b.body.position.set(p.x, 7.86 + i * 0.39 + 1.09 * Math.sin(phase), p.z);
      b.body.rotation.y = p.heading + Math.atan2(8 * Math.sin(phase), 16 * Math.cos(phase));
      b.left.rotation.z = -0.07 + 0.35 * Math.sin(time * 3.41 + i);
      b.right.rotation.z = -b.left.rotation.z;
      if (i === 0) this.readings.pelicanWing = b.left.rotation.z;
    }

    this.pine.visible = this.sapling.visible = Math.abs(metres - 6340) < 685;
    this.pine.rotation.x = 0.056 * Math.sin(time * 1.17) + 0.013 * Math.cos(2.48 * time);
    this.sapling.rotation.x = 0.074 * Math.sin(time * 1.14 - 0.34);
    this.readings.fredSway = this.pine.visible ? this.pine.rotation.x : null;

    this.rod.visible = Math.abs(metres - 7195) < 288;
    this.rod.rotation.z = -0.13 + 0.15 * Math.sin(time * 1.71);
    this.readings.rodTilt = this.rod.visible ? this.rod.rotation.z : null;
    this.beach.visible = Math.abs(metres - 8037) < 284;
    this.shade.rotation.x = 0.045 * Math.sin(time * 1.9);
    this.readings.sunshadeFold = this.beach.visible ? this.shade.rotation.x : null;
  }

  sightline(metres: number, camera: Vector3, ahead: CoursePlace) {
    // A fixed target used to whip the camera round as the rider passed it.
    // Keep the bearing ahead of the bicycle during the entire turn.
    for (const [centre, radius, lane, lift, pitch, back] of views) {
      const gap = Math.abs(metres - centre);
      if (gap >= radius) continue;
      const f = 1 - gap / radius;
      const rider = this.course.place(metres, 2.65, this.p);
      const target = this.course.place(metres + 42, lane, this.q);
      roadView(camera, ahead, rider, target.x, target.z, f * f * (3 - 2 * f), lift, pitch, back);
      return;
    }
  }
  report() {
    return this.readings;
  }
  dispose() {
    this.root.clear();
    for (const item of [
      ...this.shapes,
      this.colours,
      this.flag,
      this.steel,
      ...Object.values(this.materials),
      ...this.textures,
    ])
      item.dispose();
  }
}
