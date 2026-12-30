import { skyeStock } from './skye-stock';
import { roadView } from './road-view';
import {
  CanvasTexture,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  MeshLambertMaterial,
  MeshLambertNodeMaterial,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  type Vector3,
  type PerspectiveCamera,
} from 'three/webgpu';
import {
  color,
  mix,
  positionView,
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

const scratch = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
function roadsideSigns(diamond: Texture) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1280;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(diamond.image as CanvasImageSource, 0, 0, 512, 256);
  // Rows correspond to plaque() in skye.py, with space inside each cell for mip filtering.
  const labels = [
    ['T A L I S K E R', '', '#ecece6', '#232728'],
    ['The Old Inn', 'C A R B O S T', '#442e21', '#f8eccc'],
    ['C O F F E E', '', '#2e3436', '#f8f4e9'],
    ['Fairy Pools', 'Glumagan na Sìthichean', '#f4f3e9', '#20252b'],
    ['GLENBRITTLE', 'C A M P S I T E', '#2c4636', '#ede7cb'],
    ['TELEPHONE', '', '#fff3ce', '#271d1b'],
    ['Youth Hostel', 'G L E N B R I T T L E', '#296145', '#ffffff'],
    ['10', 'M P H', '#faf7ea', '#c42a23'],
    ['Glenbrittle', 'C A F É', '#f0ebd7', '#235340'],
  ] as const;
  labels.forEach(([title, sub, bg, fg], i) => {
    const x = ((i + 1) % 2) * 512,
      y = Math.floor((i + 1) / 2) * 256;
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, 512, 256);
    ctx.strokeStyle = ctx.fillStyle = fg;
    ctx.lineWidth = 6;
    if (i !== 0 && i !== 2) ctx.strokeRect(x + 13, y + 13, 486, 230);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = i === 1 ? 'bold 83px Georgia' : 'bold 150px Arial';
    ctx.fillText(title, x + 256, y + (sub ? 101 : 138), 449);
    if (sub) {
      ctx.font = 'bold 57px Arial';
      ctx.fillText(sub, x + 256, y + 193, 433);
    }
  });
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.flipY = false;
  map.anisotropy = 8;
  return map;
}
function saltire() {
  const canvas = document.createElement('canvas');
  canvas.width = 300;
  canvas.height = 180;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#005cae';
  ctx.fillRect(0, 0, 300, 180);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 37;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(300, 180);
  ctx.moveTo(300, 0);
  ctx.lineTo(0, 180);
  ctx.stroke();
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  return new Mesh(
    new PlaneGeometry(3.65, 2.19, 16, 4).translate(1.825, 0, 0),
    new MeshBasicMaterial({ map, side: DoubleSide }),
  );
}

// Distance, radius of the approach, turn towards the left, eye lift, rise at 14 m.
const views = [
  [100, 41, -0.332, 0.51, 1.03],
  [174, 33, 0.17, 0.49, 0.64],
  [1780, 112, 0.74, 1.4, -1.05],
  [3980, 89, -0.414, 0.42, 1.66],
  [8840, 152, 1.14, 0.38, 1.68],
  [10512, 72, 0.238, 0.71, 0.53],
  [12140, 91, -0.12, 1.46, -0.72],
  [12340, 105, -0.76, 1.47, 0.11],
] as const;
function ease(t: number) {
  const w = Math.min(1, Math.max(0, t));
  return w * w * (3 - 2 * w);
}
export class SkyeGlen {
  readonly root = new Group();
  readonly materials = {
    SkyeRoad: new MeshLambertNodeMaterial({ side: DoubleSide }),
    SkyeHeather: new MeshBasicMaterial({ alphaTest: 0.47, side: DoubleSide }),
    SkyeMoor: new MeshLambertNodeMaterial({ side: DoubleSide }),
    HarportRelief: new MeshBasicNodeMaterial({ alphaTest: 0.43, side: DoubleSide, fog: false }),
    BlackCuillin: new MeshBasicNodeMaterial({ alphaTest: 0.41, side: DoubleSide, fog: false }),
    RedCuillin: new MeshBasicNodeMaterial({ alphaTest: 0.41, side: DoubleSide, fog: false }),
    FairyPools: new MeshBasicNodeMaterial({ alphaTest: 0.45, side: DoubleSide }),
    SeaLochs: new MeshLambertNodeMaterial({ side: DoubleSide }),
    PassingPlaces: new MeshBasicMaterial({ side: DoubleSide }),
  };
  private readonly flag = saltire();
  private readonly signs: CanvasTexture;
  private readonly animals = skyeStock();
  private readonly shade = new MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
  });
  private readonly footprint = new PlaneGeometry(1, 1).rotateX(-Math.PI * 0.5);
  private readonly fleece = new MeshLambertMaterial({ vertexColors: true });
  private readonly pelt = new MeshLambertMaterial({ vertexColors: true });
  private readonly heads: Mesh[] = [];
  private readonly flow = uniform(0);
  private readonly fog = new Group();
  private readonly stock = new Group();
  private readonly panel = new PlaneGeometry(1, 1, 22, 9);

  private readonly mist: CanvasTexture;
  private readonly fogMaterial: MeshBasicMaterial;
  private readonly state = {
    pierFlag: null as number | null,
    grazingAngle: null as number | null,
    waterPhase: null as number | null,
    fogPosition: null as number | null,
  };
  private readonly rider = scratch();
  private readonly target = scratch();
  static async load(course: Course) {
    const loader = new TextureLoader();
    const names = [
      'fishhill-tarmac',
      'skye-heather',
      'skye-blackcuillin',
      'skye-redcuillin',
      'skye-fairypools',
      'skye-diamond',
      'skye-highland',
      'skye-harport',
      'skye-turf',
    ];
    const results = await Promise.allSettled(
      names.map((n) => loader.loadAsync('courses/' + n + '.webp')),
    );
    const maps = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const error = results.find((r) => r.status === 'rejected');
    if (error) {
      maps.forEach((t) => t.dispose());
      throw error.reason;
    }
    return new SkyeGlen(course, maps);
  }
  private constructor(
    private readonly course: Course,
    private readonly maps: Texture[],
  ) {
    for (const t of maps) {
      t.colorSpace = SRGBColorSpace;
      t.flipY = false;
    }
    const [road, heather, black, red, pool, sign, cattle] = maps as [
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
    ];
    road.wrapS = road.wrapT = RepeatWrapping;
    road.anisotropy = 4;
    // Signed distance from the centre stays in metres as a passing place widens.
    const offset = uv().x.abs();
    const tyre = offset.sub(0.855).abs();
    const track = smoothstep(0.16, 0.55, tyre);
    const verge = smoothstep(1.72, 2.38, offset);
    const asphalt = texture(road, positionWorld.xz.div(3.15)).rgb;
    const light = sin(positionWorld.x.mul(0.17).add(positionWorld.z.mul(0.09))).mul(0.047);
    const paved = mix(asphalt, color(0x888d8e), 0.29).mul(track.mul(0.22).add(0.852).add(light));
    this.materials.SkyeRoad.colorNode = mix(
      paved,
      asphalt.mul(vec3(1.34, 1.23, 1.05)),
      verge.mul(0.55),
    );
    // Low cloud obscures the feet of the hills first. Fade the most distant
    // spurs into the same haze as the moor before they leave the visible valley.
    const range = positionView.length();
    const lowMist = smoothstep(130, 410, positionWorld.y).oneMinus();
    const valleyMist = smoothstep(510, 1970, range);
    const hillMist = smoothstep(920, 2680, range);
    const veil = mix(hillMist, valleyMist, lowMist);
    for (const [surface, image] of [
      [this.materials.HarportRelief, maps[7]!],
      [this.materials.BlackCuillin, black],
      [this.materials.RedCuillin, red],
    ] as const) {
      const rock = texture(image);
      surface.colorNode = mix(rock.rgb, color(0xbdc1ba), veil);
      surface.opacityNode = rock.a;
    }
    const turf = maps[8]!;
    turf.wrapS = turf.wrapT = RepeatWrapping;
    turf.anisotropy = 4;
    const nearGrass = texture(turf, positionWorld.xz.div(4.8)).rgb;
    const broadGrass = texture(turf, positionWorld.xz.div(37)).rgb;
    const grass = mix(nearGrass, broadGrass, 0.27)
      .mul(uv().x)
      .mul(vec3(1.15, 1.52, 1.28));
    const wetSand = mix(asphalt.mul(0.33), color(0x39383a), 0.43);
    this.materials.SkyeMoor.colorNode = mix(grass, wetSand, uv().y.oneMinus());
    this.materials.SkyeHeather.map = heather;
    this.signs = roadsideSigns(sign);
    this.materials.PassingPlaces.map = this.signs;
    const mast = course.place(1825, -70);
    // Four metres aft of midships, at the main truck (26 m above the 7.4 m tide).
    this.flag.position.set(
      mast.x + 4 * Math.sin(mast.heading),
      32.16,
      mast.z + 4 * Math.cos(mast.heading),
    );
    this.flag.rotation.y = mast.heading - 1.16;
    this.root.add(this.flag);
    // Refract only the lower pool and falls; the moss and rock lip stay fixed.
    const water = smoothstep(0.17, 0.51, uv().x)
      .mul(smoothstep(0.9, 0.57, uv().x))
      .mul(smoothstep(0.17, 0.63, uv().y));
    const drift = sin(uv().y.mul(46).sub(this.flow.mul(4)))
      .mul(0.006)
      .mul(water);
    const burn = texture(pool, uv().add(vec2(drift.mul(0.52), drift)));
    this.materials.FairyPools.colorNode = burn.rgb;
    this.materials.FairyPools.opacityNode = burn.a;
    const ripple = sin(
      positionWorld.x
        .mul(2.5)
        .add(this.flow.mul(0.76))
        .add(sin(positionWorld.z.mul(1.52)).mul(1.57)),
    );
    const swell = sin(
      positionWorld.z
        .mul(0.61)
        .add(sin(positionWorld.x.mul(0.062)).mul(6.13))
        .add(ripple.mul(0.82))
        .add(this.flow.mul(0.32)),
    )
      .mul(0.051)
      .add(0.28);
    const sparkle = smoothstep(0.71, 0.99, ripple)
      .mul(sin(positionWorld.z.mul(9.8)).add(1))
      .mul(0.135);
    this.materials.SeaLochs.colorNode = mix(color(0x45697a), color(0xc4cecb), swell.add(sparkle));
    this.shade.colorNode = color(0x21190f);
    this.shade.opacityNode = smoothstep(0.1, 0.5, uv().sub(0.5).length()).oneMinus().mul(0.54);
    const shadow = (place: CoursePlace, w: number, l: number, turn: number) => {
      const m = new Mesh(this.footprint, this.shade);
      m.scale.set(w, 1, l);
      m.position.set(place.x, place.y - 0.064, place.z);
      m.rotation.order = 'YXZ';
      m.rotation.y = place.heading;
      m.rotation.x = place.pitch;
      m.rotateY(turn);
      this.stock.add(m);
    };
    this.pelt.map = cattle;
    cattle.anisotropy = 4;
    const { barrel, poll, ewe } = this.animals;
    for (const [d, lane, scale, turn] of [
      [3988, -5.08, 1.07, 1.06],
      [4006, -9, 0.87, 0.47],
      [4022, -11, 1.02, 2.3],
    ] as const) {
      const p = course.place(d, lane);
      const highland = new Mesh(barrel, this.pelt);
      const head = new Mesh(poll, this.fleece);
      head.position.set(0, 1.074, 0.76);
      highland.add(head);
      highland.position.set(p.x, p.y - 0.14, p.z);
      highland.rotation.y = p.heading + turn;
      highland.scale.setScalar(scale);
      this.heads.push(head);
      this.stock.add(highland);
      shadow(p, 1.6 * scale, 3.74 * scale, turn);
    }
    for (const [metres, side, turn] of [
      [1844, -5.6, 0.6],
      [3940, 4.5, -0.9],
      [8811, 3.91, -0.56],
      [8835, 3.99, 0.81],
      [8851, -4.13, 1.1],
      [8855, -5.6, 0.65],
      [8861, -6.36, -0.6],
      [8875, -4.8, 1.54],
      [8891, -5.5, 1.7],
      [8894, -4.25, -0.9],
      [12085, 5, -0.75],
    ] as const) {
      const p = course.place(metres, side);
      const animal = new Mesh(ewe, this.fleece);
      animal.position.set(p.x, p.y - 0.13, p.z);
      animal.rotation.y = p.heading + turn;
      animal.scale.setScalar(0.99 + 0.13 * Math.sin(metres));
      this.stock.add(animal);
      shadow(p, 1.14, 1.81, turn);
    }
    const canvas = document.createElement('canvas');
    canvas.width = 384;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    for (let i = 0; i < 45; i++) {
      const x = 51 + ((i * 107) % 282),
        y = 61 + 13 * Math.sin(i * 1.16),
        r = 14 + ((i * 19) % 29);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(207,212,210,.46)');
      g.addColorStop(1, 'rgba(207,212,210,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    this.mist = new CanvasTexture(canvas);
    this.mist.colorSpace = SRGBColorSpace;
    this.fogMaterial = new MeshBasicMaterial({
      map: this.mist,
      side: DoubleSide,
      transparent: true,
      depthWrite: false,
      fog: false,
      opacity: 0.57,
    });
    // Low, broken cloud across the ridge. At road level leave a corridor for
    // the rider and the opening of each passing place.
    for (let i = 0; i < 33; i++) {
      const d = 3290 + i * 262;
      const side = i < 10 ? 1 : -1;
      const p = course.place(d, side * (350 + 109 * Math.cos(i * 1.35)));
      const sheet = new Mesh(this.panel, this.fogMaterial);
      sheet.position.set(p.x, p.y + 127 + 84 * Math.cos(i * 1.91), p.z);
      sheet.scale.set(670 + (i % 3) * 83, 129 + (i % 3) * 81, 1);
      sheet.userData['height'] = sheet.scale.y;
      this.fog.add(sheet);
    }
    for (let i = 0; i < 13; i++) {
      const p = course.place(8210 + i * 126, 33 * Math.cos(i));
      const sheet = new Mesh(this.panel, this.fogMaterial);
      sheet.position.set(p.x, p.y + 14 + (i % 4) * 8, p.z);
      sheet.scale.set(267, 39 + (i % 3) * 12, 1);
      sheet.userData['height'] = sheet.scale.y;
      this.fog.add(sheet);
    }
    this.root.add(this.fog, this.stock);
  }
  update(metres: number, seconds: number) {
    this.flag.visible = Math.abs(metres - 1825) < 495;
    if (this.flag.visible) {
      const cloth = this.flag.geometry.getAttribute('position');
      const tex = this.flag.geometry.getAttribute('uv');
      for (let i = 0; i < cloth.count; i++) {
        const x = tex.getX(i),
          y = tex.getY(i);
        const wave = seconds * 3.52 - 7.2 * x + y * 0.82;
        cloth.setY(i, (y - 0.5) * 2.19 + x * (0.13 * Math.cos(wave) - 0.41));
        cloth.setZ(i, x * (0.46 * Math.sin(wave) + 0.095 * Math.sin(wave * 2.4)));
      }
      cloth.needsUpdate = true;
      this.state.pierFlag = cloth.getZ(16);
    } else this.state.pierFlag = null;
    const angle = 0.444 + 0.213 * Math.sin(seconds * 0.84) + 0.026 * Math.cos(seconds * 2.6);
    for (let i = 0; i < this.heads.length; i++) {
      this.heads[i]!.rotation.x =
        i === 0 ? angle : 0.34 + 0.23 * Math.sin(seconds * 0.61 + i * 1.74);
    }
    this.flow.value = seconds;
    this.fog.position.z = 23 * Math.sin(seconds * 0.092);
    this.fog.position.x = 11 * Math.cos(seconds * 0.13);
    this.fogMaterial.opacity = 0.32 + 0.148 * Math.sin(seconds * 0.19);
    this.fog.visible = metres > 1540;
    this.fogMaterial.opacity *= ease((metres - 1540) / 750);
    this.course.place(metres, 0, this.rider);
    for (const sheet of this.fog.children) {
      const dx = this.rider.x - sheet.position.x - this.fog.position.x;
      const dz = this.rider.z - sheet.position.z - this.fog.position.z;
      const distance = Math.hypot(dx, dz);
      sheet.visible = distance < 1700 && distance > 32;
      if (sheet.visible) {
        sheet.rotation.y = Math.atan2(dx, dz);
        sheet.scale.y =
          sheet.userData['height'] * ease((distance - 32) / 82) * ease((1700 - distance) / 230);
      }
    }
    this.state.grazingAngle = Math.abs(metres - 3980) < 150 ? angle : null;
    this.state.waterPhase = Math.abs(metres - 6320) < 160 ? this.flow.value : null;
    this.state.fogPosition = this.fog.visible ? this.fog.position.z : null;
  }
  frameView(metres: number, camera: Vector3, ahead: CoursePlace) {
    const r = this.course.place(metres, 0, this.rider);
    const grade = Math.tan(r.pitch);
    if (metres >= 6298 && metres <= 6391) {
      // Turn across the burn, hold the pool to the right of the jersey, then
      // ease out without tracking it backwards through the rock face.
      this.course.place(6331, 9.7, this.target);
      const arc = ease((metres - 6298) / 44) * ease((6391 - metres) / 49);
      const blend = ease((metres - 6298) / 16) * ease((6391 - metres) / 33);
      const h = r.heading - 1.474 * arc;
      roadView(
        camera,
        ahead,
        r,
        r.x - 14 * Math.sin(h),
        r.z - 14 * Math.cos(h),
        blend,
        1.45,
        0.08,
        6.52,
        'panorama',
      );
      return;
    }
    for (const [at, radius, angle, lift, rise] of views) {
      const gap = Math.abs(at - metres);
      if (gap >= radius) continue;
      const h = r.heading + angle;
      roadView(
        camera,
        ahead,
        r,
        r.x - 14 * Math.sin(h),
        r.z - 14 * Math.cos(h),
        ease(1 - gap / radius),
        lift - 5.45 * grade,
        rise + 14 * grade,
        5.45,
        'panorama',
      );
      break;
    }
  }
  /** Fraction of the pinned view occupied by the water, including foreshortening. */
  projectedArea(mesh: Mesh, camera: PerspectiveCamera, point: Vector3) {
    const { index, attributes } = mesh.geometry;
    const positions = attributes['position']!;
    const count = index?.count ?? positions.count;
    let area = 0;
    for (let i = 0; i < count; i += 3) {
      let x = 0,
        y = 0,
        dx = 0,
        dy = 0;
      for (let j = 0; j < 3; j++) {
        point
          .fromBufferAttribute(positions, index?.getX(i + j) ?? i + j)
          .applyMatrix4(mesh.matrixWorld)
          .project(camera);
        if (Math.abs(point.z) > 1) break;
        if (j === 0) {
          x = point.x;
          y = point.y;
        } else if (j === 1) {
          dx = point.x - x;
          dy = point.y - y;
        }
        // The normalised viewport spans two units in each dimension.
        else area += Math.abs(dx * (point.y - y) - dy * (point.x - x)) / 8;
      }
    }
    return area;
  }
  get sideLandmark() {
    return this.target;
  }
  report() {
    return this.state;
  }
  dispose() {
    this.root.clear();
    this.stock.clear();
    this.heads.length = 0;
    this.fog.clear();
    for (const asset of [
      this.panel,
      this.signs,
      this.flag.geometry,
      this.flag.material,
      this.flag.material.map!,
      this.shade,
      this.footprint,
      this.fleece,
      this.pelt,
      ...Object.values(this.animals),
      this.fogMaterial,
      this.mist,
      ...this.maps,
      ...Object.values(this.materials),
    ])
      asset.dispose();
  }
}
