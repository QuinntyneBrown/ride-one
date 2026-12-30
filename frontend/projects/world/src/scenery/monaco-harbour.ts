import {
  dial,
  hand,
  marshalFlag,
  solarBus,
  sternColours,
  varnishedLaunch,
} from './monaco-movement';
import { roadView } from './road-view';
import { mix, positionWorld, sin, smoothstep, uniform, vec3, vertexColor } from 'three/tsl';
import {
  BufferGeometry,
  CanvasTexture,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import type { Course, CoursePlace } from './course';
import { HarbourEquipment } from './harbour-equipment';
const point = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
// The ferry and launch travel on the two level reaches of the quay.
const quayWater = 4.36;
const palaceWater = 3.28;
// Metres, lateral aim 36 m along the course, rise over 14 m, eye lift.
const stops = [
  [80, -21, 1.83, 1.11],
  [1620, 14, 2.63, 0.12],
  [3220, 22, 3.76, 0.08],
  [4860, -13, 1.37, 0.36],
  [6540, -9, 2.44, 0.05],
  [9320, -21, 3.31, 0.4],
] as const;

function fenceImage() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const c = canvas.getContext('2d')!;
  c.strokeStyle = 'rgba(114,128,136,.94)';
  c.lineWidth = 1.7;
  for (let j = -256; j < 850; j += 17)
    for (const direction of [-1, 1]) {
      c.beginPath();
      c.moveTo(j, 0);
      c.lineTo(j + direction * 212, 256);
      c.stroke();
    }
  return new CanvasTexture(canvas);
}
export class MonacoHarbour {
  readonly root = new Group();
  private readonly equipment = new HarbourEquipment();
  private readonly p = point();
  private readonly origin = point();
  private readonly phase = uniform(0);
  private readonly meshFence = fenceImage();
  readonly materials = {
    RaceTarmac: new MeshBasicNodeMaterial({ side: DoubleSide }),
    HerculeWater: new MeshBasicNodeMaterial({ side: DoubleSide }),
    CircuitFronts: new MeshBasicMaterial({ side: DoubleSide }),
    CasinoFront: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.4 }),
    RivieraPalms: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.43 }),
    PalaceRock: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.35, fog: false }),
    CircuitBoards: new MeshBasicMaterial({ side: DoubleSide }),
    TrackWords: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.25 }),
    DebrisFence: new MeshBasicMaterial({ side: DoubleSide, map: this.meshFence, alphaTest: 0.38 }),
    TunnelLamps: new MeshBasicNodeMaterial({ side: DoubleSide, fog: false }),
  };
  private readonly fountain = new Group();
  private readonly stone = new MeshBasicMaterial({ color: 0xbcb7a4 });
  private readonly water = new MeshBasicMaterial({ color: 0x66abb1 });
  private readonly jets = new LineBasicMaterial({
    color: 0xdaf3f4,
    transparent: true,
    opacity: 0.79,
  });
  private readonly base = new CylinderGeometry(3.45, 3.53, 0.42, 32);
  private readonly pool = new CylinderGeometry(3.23, 3.23, 0.07, 32);
  private readonly drops = new BufferGeometry();
  private readonly coords = new Float32BufferAttribute(new Float32Array(18 * 12 * 6), 3);
  private readonly colour = new MeshBasicMaterial({ side: DoubleSide, vertexColors: true });
  private readonly meshes: BufferGeometry[] = [];
  private readonly ferryRoute = new Group();
  private readonly skiffRoute = new Group();
  private readonly flagStaff = new Group();
  private readonly clock = new Group();
  private readonly ferry = this.rigid(solarBus());
  private readonly launch = this.rigid(varnishedLaunch());
  private readonly flag = this.rigid(marshalFlag());
  private readonly pennant = this.rigid(sternColours());
  private readonly hours = this.rigid(hand(0.84, 0x223042));
  private readonly minutes = this.rigid(hand(1.18, 0x0e1722));
  private readonly seconds = this.rigid(hand(1.336, 0xcf1930));
  private readonly timer = document.createElement('canvas');
  private readonly digits = new CanvasTexture(this.timer);
  private readonly screen = new MeshBasicMaterial({ map: this.digits });
  private readonly board = new Mesh(new PlaneGeometry(4.33, 1.49), this.screen);
  private rigid(shape: BufferGeometry) {
    this.meshes.push(shape);
    return new Mesh(shape, this.colour);
  }
  private place(item: Mesh | Group, d: number, offset: number, up: number, yaw = 0) {
    const p = this.course.place(d, offset, this.p);
    this.root.add(item);
    item.position.set(p.x, p.y + up, p.z);
    item.rotation.y = p.heading + yaw;
  }
  private readonly drawn = {
    busTravel: null as number | null,
    flagArc: null as number | null,
    clockHand: null as number | null,
    skiffTravel: null as number | null,
    gantryTime: null as number | null,
    sternFlag: null as number | null,
    yachtRoll: null as number | null,
    fountainPhase: null as number | null,
    safetyStation: null as number | null,
  };
  static async load(course: Course) {
    const loader = new TextureLoader(),
      res = await Promise.allSettled(
        ['circuit', 'casino', 'palm', 'palace', 'road-paint', 'boards'].map((n) =>
          loader.loadAsync('courses/monaco-' + n + '.webp'),
        ),
      );
    const images = res.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : [])),
      fail = res.find((r) => r.status === 'rejected');
    if (fail) {
      for (const image of images) image.dispose();
      throw fail.reason;
    }
    return new MonacoHarbour(course, images);
  }
  private constructor(
    private readonly course: Course,
    private readonly images: Texture[],
  ) {
    const [circuit, casino, palm, palace, words, boards] = images as [
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
    ];
    for (const img of images) {
      img.colorSpace = SRGBColorSpace;
      img.flipY = false;
    }
    this.materials.CircuitFronts.map = circuit;
    this.materials.CasinoFront.map = casino;
    this.materials.RivieraPalms.map = palm;
    this.materials.PalaceRock.map = palace;
    this.materials.TrackWords.map = words;
    this.materials.CircuitBoards.map = boards;
    const pos = positionWorld,
      tint = vertexColor().rgb;
    this.materials.RaceTarmac.colorNode = tint.mul(
      sin(pos.x.mul(63).add(pos.z.mul(92)))
        .mul(0.035)
        .add(0.94),
    );
    // Crossing wave trains break the white reflections into short flecks.
    const swell = sin(
      pos.x
        .mul(1.51)
        .add(sin(pos.z.mul(1.67)))
        .add(this.phase),
    );
    const ripple = sin(pos.z.mul(4.02).add(swell.mul(2.82)).sub(this.phase.mul(1.15)));
    const chop = sin(pos.x.mul(7.71).add(pos.z.mul(2.37)).add(this.phase.mul(1.89)));
    const glitter = smoothstep(1.85, 2.89, swell.add(ripple).add(chop));
    this.materials.HerculeWater.colorNode = mix(
      tint.mul(vec3(0.74, 0.94, 1.22)).mul(ripple.mul(0.097).add(1)),
      vec3(0.57, 0.79, 0.93),
      glitter.mul(0.56),
    );
    this.materials.TunnelLamps.colorNode = tint.mul(1.8);
    this.root.add(this.equipment.yacht, this.equipment.safety, this.fountain);
    this.place(this.ferryRoute, 100, -24, 0);
    this.place(this.skiffRoute, 4873, -18.5, 0);
    this.skiffRoute.position.y = this.ferryRoute.position.y = quayWater;
    this.ferryRoute.add(this.ferry);
    this.skiffRoute.add(this.launch);
    // Local coordinates match the dais, clock recess and transom in the bake.
    this.place(this.flagStaff, 1632, 6.45, 3.06, -0.42);
    this.flagStaff.add(this.flag);
    this.place(this.clock, 3260, 25, 16.06, -Math.PI / 2 + 0.69);
    this.hours.position.z = 0.314;
    this.minutes.position.z = 0.349;
    this.seconds.position.z = 0.407;
    this.clock.add(this.rigid(dial()), this.hours, this.minutes, this.seconds);
    this.clock.translateZ(0.41);
    this.place(this.pennant, 9336, -14.4, 0, -0.26);
    this.pennant.position.y = palaceWater + 7.52;
    this.timer.width = 420;
    this.timer.height = 142;
    this.digits.colorSpace = SRGBColorSpace;
    this.place(this.board, 6560, 3.49, 6.43);
    this.board.translateZ(0.68);
    const y = course.place(144, -34, this.p);
    this.equipment.yacht.position.set(y.x, quayWater, y.z);
    this.equipment.yacht.rotation.y = y.heading - Math.PI / 2;
    const f = course.place(3248, 13.5, this.p);
    this.fountain.position.set(f.x, f.y + 0.33, f.z);
    const bowl = new Mesh(this.base, this.stone),
      surface = new Mesh(this.pool, this.water);
    surface.position.y = 0.21;
    this.drops.setAttribute('position', this.coords);
    const lines = new LineSegments(this.drops, this.jets);
    lines.frustumCulled = false;
    this.fountain.add(bowl, surface, lines);
  }
  update(metres: number, time: number) {
    this.phase.value = time * 0.81;
    this.landmarks(metres, time);
    const yacht = this.equipment.yacht;
    yacht.visible = metres < 500;
    this.drawn.yachtRoll = null;
    if (yacht.visible) {
      yacht.rotation.z = 0.018 * Math.sin(time * 0.79);
      yacht.position.y = quayWater + 0.085 * Math.sin(time * 0.9);
      this.drawn.yachtRoll = yacht.rotation.z;
    }
    this.fountain.visible = Math.abs(metres - 3248) < 210;
    this.drawn.fountainPhase = null;
    if (this.fountain.visible) {
      const phase = time * 1.62;
      this.drawn.fountainPhase = phase;
      for (let j = 0; j < 18; j++) {
        const a = (j * Math.PI) / 9,
          r = 2.12 + 0.13 * Math.sin(phase + j),
          high = 2.81 + 0.36 * Math.sin(phase + j * 0.92);
        for (let i = 0; i < 12; i++) {
          for (let n = 0; n < 2; n++) {
            const u = (i + n) / 12,
              rad = r * (1 - u) + u * 0.22;
            this.coords.setXYZ(
              (j * 12 + i) * 2 + n,
              rad * Math.cos(a),
              0.27 + 4 * high * u * (1 - u),
              rad * Math.sin(a),
            );
          }
        }
      }
      this.coords.needsUpdate = true;
    }
    const safety = this.equipment.safety;
    safety.visible = Math.abs(metres - 6540) < 240;
    this.drawn.safetyStation = null;
    if (safety.visible) {
      const station = 6573 + 18 * Math.sin(time * 0.17),
        p = this.course.place(station, -2.72, this.p);
      safety.position.set(p.x, p.y + 0.015, p.z);
      safety.rotation.set(-p.pitch, p.heading, 0, 'YXZ');
      this.equipment.beacon.color.setRGB(1, 0.44 + 0.31 * Math.sin(time * 9), 0.055);
      this.drawn.safetyStation = station;
    }
  }
  // Both boats follow closed ovals out in the water. Take yaw from the
  // tangent so they return under power without a jump or a reverse crossing.
  private sail(boat: Mesh, turn: number, width: number, length: number) {
    const x = Math.cos(turn),
      z = Math.sin(turn);
    boat.position.set(width * x, 0.071 * Math.sin(turn * 7), -length * z);
    boat.rotation.set(
      0.011 * Math.cos(turn * 5),
      Math.atan2(width * z, length * x),
      0.014 * Math.sin(turn * 5),
      'YXZ',
    );
  }
  private landmarks(metres: number, time: number) {
    const view = this.drawn;
    this.ferryRoute.visible = metres < 392;
    if (this.ferryRoute.visible) this.sail(this.ferry, time * 0.123 - 3.23, 6, 13.7);
    view.busTravel = this.ferryRoute.visible ? this.ferry.position.z : null;
    this.flagStaff.visible = Math.abs(metres - 1632) < 260;
    this.flag.rotation.z = 0.54 + 0.48 * Math.sin(time * 3.69);
    view.flagArc = this.flagStaff.visible ? this.flag.rotation.z : null;
    this.clock.visible = Math.abs(metres - 3260) < 360;
    // 10:10 at the start of the ride.
    const turn = (-Math.PI * time) / 30;
    this.hours.rotation.z = (11 * Math.PI) / 36 + turn / 720;
    this.minutes.rotation.z = -Math.PI / 3 + turn / 60;
    this.seconds.rotation.z = turn;
    view.clockHand = this.clock.visible ? this.seconds.rotation.z : null;
    this.skiffRoute.visible = Math.abs(metres - 4873) < 268;
    if (this.skiffRoute.visible) this.sail(this.launch, time * 0.237 - 5.87, 5.84, 14.45);
    view.skiffTravel = this.skiffRoute.visible ? this.launch.position.z : null;
    this.board.visible = Math.abs(metres - 6560) < 320;
    const elapsed = Math.floor(time);
    if (this.board.visible && elapsed !== view.gantryTime) {
      const c = this.timer.getContext('2d')!;
      c.fillStyle = '#090e1a';
      c.fillRect(0, 0, this.timer.width, this.timer.height);
      c.fillStyle = '#ffb311';
      c.font = 'bold 120px monospace';
      c.textAlign = 'center';
      c.fillText(
        String(Math.floor(elapsed / 60)).padStart(2, '0') +
          ':' +
          String(elapsed % 60).padStart(2, '0'),
        210,
        113,
        403,
      );
      this.digits.needsUpdate = true;
    }
    view.gantryTime = this.board.visible ? elapsed : null;
    this.pennant.visible = Math.abs(metres - 9336) < 330;
    view.sternFlag = null;
    if (this.pennant.visible) {
      const cloth = this.pennant.geometry.getAttribute('position');
      for (let i = 0; i < cloth.count; i++) {
        const x = cloth.getX(i);
        cloth.setZ(i, 0.124 * x * Math.sin(x * 3.047 - 4.6 * time));
      }
      cloth.needsUpdate = true;
      view.sternFlag = cloth.getZ(cloth.count - 2);
    }
  }
  frameView(metres: number, camera: Vector3, ahead: CoursePlace, reducedMotion: boolean) {
    const p = this.course.place(metres, 0, this.origin);
    const grade = Math.tan(p.pitch),
      x = Math.sin(p.heading),
      z = Math.cos(p.heading);
    camera.set(p.x + 5.42 * x, p.y + 1.91 - 5.42 * grade, p.z + 5.42 * z);
    ahead.x = p.x - 14 * x;
    ahead.z = p.z - 14 * z;
    ahead.y = p.y + 14 * grade + 1.45;
    if (reducedMotion) return;
    // Advance the aim along the bend. A fixed target crosses behind the eye.
    for (const [at, lane, rise, lift] of stops) {
      const gap = Math.abs(at - metres);
      if (gap >= 124) continue;
      const t = Math.min(1, (124 - gap) / 109);
      const q = this.course.place(metres + 36, lane, this.p);
      const distance = 5.36 + 0.42 * rise + 1.2 * lift;
      roadView(
        camera,
        ahead,
        p,
        q.x,
        q.z,
        t * t * (3 - 2 * t),
        lift - distance * grade,
        rise + 14 * grade,
        distance,
      );
      break;
    }
  }

  report() {
    return this.drawn;
  }
  dispose() {
    this.root.clear();
    this.fountain.clear();
    this.equipment.dispose();
    for (const item of [
      this.digits,
      this.screen,
      this.board.geometry,
      this.colour,
      ...this.meshes,
      this.meshFence,
      this.base,
      this.pool,
      this.drops,
      this.water,
      this.stone,
      this.jets,
      ...Object.values(this.materials),
      ...this.images,
    ])
      item.dispose();
  }
}
