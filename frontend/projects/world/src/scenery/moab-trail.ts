import { ColoradoKayak } from './moab-kayak';
import { landmarkView } from './road-view';
import {
  mix,
  positionWorld,
  cameraPosition,
  sin,
  smoothstep,
  texture,
  uniform,
  vec2,
  vec3,
  vertexColor,
} from 'three/tsl';
import {
  CanvasTexture,
  Color,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  MeshLambertMaterial,
  MirroredRepeatWrapping,
  PlaneGeometry,
  SRGBColorSpace,
  TextureLoader,
  TorusGeometry,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import type { Course, CoursePlace } from './course';
import { CourseCyclistKit, type RiderModel } from '../course-cyclist';
import type { RiderBody } from '../rider-body';
const point = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
const stops = [
  // Rider, target, lane, aim height, eye lift and approach / release distances.
  [80, 134, -46, 1.87, 2.4, 96, 81],
  [956, 982, -20, 1.87, 0.69, 91, 50],
  [2180, 2197, 11.3, 2.43, 1.39, 111, 72],
  [3520, 3592, -54, 4.32, 0.43, 138, 103],
  [4320, 4372, 35, 5.02, 0.48, 103, 72],
  [6520, 6580, -76, 3.14, 0.92, 139, 108],
  [8787, 8805, 17.2, 1.77, 0.55, 92, 71],
  [9240, 9288, 37, 3.71, 1.26, 104, 74],
  [12280, 12440, -19, 2.31, 0.86, 129, 139],
] as const;

// These match the baked path through Sand Flats in tools/blender/moab.py.
function lane(d: number) {
  return 10.8 + 1.28 * Math.sin((d - 2180) * 0.069);
}
function crown(d: number) {
  const x = (d - 2184) * 0.055;
  return 1.13 + 0.82 * Math.sin(x) + 0.38 * Math.cos(2 * x);
}
function contactShadow() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 1, 32, 32, 32);
  grad.addColorStop(0, 'rgba(43,20,20,.77)');
  grad.addColorStop(0.6, 'rgba(63,30,32,.49)');
  grad.addColorStop(1, 'rgba(76,33,31,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  return new CanvasTexture(canvas);
}

/** Ride on the same crown and meandering centre line baked into the sandstone. */
export function trailSurface(course: Course, d: number, out: CoursePlace) {
  course.place(d, lane(d), out);
  out.y += crown(d);
  return out;
}

function dustTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  for (let i = 0; i < 9; i++) {
    const x = 46 + 15 * Math.cos(i * 3.1),
      y = 45 + 16 * Math.sin(i * 1.8),
      r = 17 + i;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(202,159,115,.5)');
    g.addColorStop(1, 'rgba(214,174,141,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  return new CanvasTexture(canvas);
}
export class MoabTrail {
  readonly root = new Group();
  readonly materials = {
    Peaks: new MeshBasicMaterial({ side: DoubleSide, vertexColors: true, fog: false }),
    CanyonRoad: new MeshBasicNodeMaterial({ side: DoubleSide }),
    ColoradoRiver: new MeshBasicNodeMaterial({ side: DoubleSide }),
    DesertSoil: new MeshBasicNodeMaterial({ side: DoubleSide, fog: false }),
    Slickrock: new MeshBasicNodeMaterial({ side: DoubleSide }),
    Entrada: new MeshBasicNodeMaterial({ side: DoubleSide }),
    Wingate: new MeshBasicNodeMaterial({ side: DoubleSide, fog: false }),
    Juniper: new MeshBasicMaterial({ alphaTest: 0.45, side: DoubleSide }),
  };
  private readonly p = point();
  private readonly kayak = new ColoradoKayak();
  private readonly front = point();
  private readonly origin = point();
  private readonly phase = uniform(0);
  private readonly mountainPaint = new MeshBasicMaterial({
    fog: false,
    side: DoubleSide,
    alphaTest: 0.22,
  });
  private readonly plane = new PlaneGeometry(1, 1);
  private readonly rubber = new MeshLambertMaterial({ color: 0x37302a });
  private readonly tire = new TorusGeometry(0.326, 0.039, 6, 24);
  private readonly plain = new MeshLambertMaterial({ vertexColors: true });
  private readonly kit: CourseCyclistKit;
  private readonly riders: RiderModel[];
  private readonly shadeMap = contactShadow();
  private readonly shadePaint = new MeshBasicMaterial({
    map: this.shadeMap,
    transparent: true,
    depthWrite: false,
  });
  private readonly dustMap = dustTexture();
  private readonly dustPaint = new MeshBasicMaterial({
    map: this.dustMap,
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
    opacity: 0.61,
  });
  private readonly dust = new Mesh(this.plane, this.dustPaint);
  private readonly drawn = {
    riverPhase: null as number | null,
    kayakStation: null as number | null,
    paddleAngle: null as number | null,
    wheelTurn: null as number | null,
    trailStation: null as number | null,
    dustRise: null as number | null,
  };
  static async load(course: Course, body: RiderBody) {
    const loader = new TextureLoader(),
      results = await Promise.allSettled(
        ['wingate', 'slickrock', 'entrada', 'soil', 'juniper', 'lasal'].map((n) =>
          loader.loadAsync('courses/moab-' + n + '.webp'),
        ),
      );
    const images = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : [])),
      fail = results.find((r) => r.status === 'rejected');
    if (fail) {
      for (const image of images) image.dispose();
      throw fail.reason;
    }
    return new MoabTrail(course, body, images);
  }
  private constructor(
    private readonly course: Course,
    body: RiderBody,
    private readonly images: Texture[],
  ) {
    const [wall, rock, arch, soil, leaves, skyline] = images as [
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
    ];
    for (const t of images) t.colorSpace = SRGBColorSpace;
    for (const t of [wall, rock, arch, soil]) {
      t.wrapS = t.wrapT = MirroredRepeatWrapping;
      t.anisotropy = 4;
    }
    leaves.flipY = false;
    this.materials.Juniper.map = leaves;
    this.mountainPaint.map = skyline;
    this.materials.Juniper.color.setHex(0xb5cdb0);
    const pos = positionWorld,
      col = vertexColor().rgb;
    // The vertical face near the road blends into broad, sloping bedding planes.
    const seam = sin(pos.x.mul(0.041))
      .add(sin(pos.z.mul(0.061)))
      .mul(0.42);
    const vertical = vec2(pos.x.add(pos.z.mul(0.73)), pos.y.add(seam));
    const joint = pos.x.mul(0.15).add(pos.z.mul(0.17));
    const stain = smoothstep(0.56, 1.51, sin(joint).add(sin(joint.mul(3.15)).mul(0.62)));
    const cliff = texture(wall, vertical.mul(0.031)).rgb;
    // The far mesas share the warm colours of the foothills above them.
    const haze = smoothstep(69, 695, pos.sub(cameraPosition).length());
    const dust = vec3(0.356, 0.202, 0.194);
    const cliffColour = cliff
      .mul(col)
      .mul(vec3(1.26, 1.16, 1.18))
      .mul(mix(vec3(1), vec3(0.63, 0.67, 0.8), stain));
    this.materials.Wingate.colorNode = mix(cliffColour, dust, haze.mul(0.84));
    // Two offset grain directions avoid mirror-symmetric markings over the eyes.
    const crossing = vec2(pos.z.sub(pos.x.mul(0.64)).add(seam), pos.y.add(sin(joint).mul(0.24)));
    const red = texture(arch, vertical.mul(vec2(0.054, 0.091))).rgb;
    const layers = texture(arch, crossing.mul(vec2(0.103, 0.167))).rgb;
    this.materials.Entrada.colorNode = mix(mix(red, layers, 0.48), cliff, 0.26)
      .mul(col)
      .mul(vec3(1.53, 1.19, 1.08));
    const dune = texture(rock, pos.xz.add(pos.y.mul(0.28)).mul(0.082)).rgb;
    this.materials.Slickrock.colorNode = dune.mul(col).mul(vec3(1.24, 1.21, 1.21));
    const grains = texture(soil, pos.xz.mul(0.18)).rgb;
    const fine = texture(soil, pos.xz.mul(0.72)).rgb;
    const earth = mix(grains, fine, 0.37).mul(
      col
        .mul(1.44)
        .add(vec3(0.155, 0.117, 0.085))
        .mul(
          mix(
            0.83,
            1.16,
            smoothstep(
              -1.41,
              1.26,
              sin(pos.x.mul(0.27))
                .add(sin(pos.z.mul(0.78)))
                .add(sin(joint.mul(0.69))),
            ),
          ),
        ),
    );
    this.materials.DesertSoil.colorNode = mix(earth, dust, haze.mul(0.74));
    this.materials.CanyonRoad.colorNode = col.mul(
      texture(soil, pos.xz.mul(1.42)).r.mul(0.24).add(0.92),
    );
    // Break up the reflected cliff bands with travelling ripples and a finer chop.
    const drift = sin(pos.z.mul(0.63).add(pos.x.mul(0.19))).mul(1.7);
    const flow = pos.x.mul(0.89).sub(this.phase).add(pos.z.mul(1.2)).add(drift);
    const chop = sin(
      pos.z
        .mul(4.5)
        .add(flow.mul(1.47))
        .add(sin(pos.x.mul(2.87))),
    ).mul(0.62);
    const ripple = sin(flow.add(chop).add(sin(pos.z.mul(2.33))));
    const reflection = texture(
      wall,
      vec2(pos.x.add(pos.z.mul(0.42)).add(ripple.mul(0.56)), pos.z.mul(0.51).add(chop)).mul(0.046),
    ).rgb;
    const water = mix(
      col.mul(vec3(0.75, 1.08, 1.17)),
      reflection.mul(vec3(0.66, 0.83, 1.1)),
      ripple.mul(0.15).add(0.29),
    );
    const glint = smoothstep(1.34, 1.61, ripple.add(chop));
    this.materials.ColoradoRiver.colorNode = mix(water, vec3(0.85, 0.92, 0.91), glint.mul(0.33));
    const ridge = new Mesh(this.plane, this.mountainPaint);
    this.root.add(this.kayak, ridge, this.dust);
    const summit = course.place(course.file.lengthMetres, -40, this.p);
    ridge.position.set(summit.x + 3400, summit.y + 570, summit.z - 230);
    ridge.rotation.y = -Math.PI / 2;
    ridge.scale.set(6840, 1140, 1);
    this.mountainPaint.color.setHex(0xe2e5f6);
    // The range continues round to the south behind the sculpted violet ridges.
    const southern = new Mesh(this.plane, this.mountainPaint);
    const bowl = course.place(9288, 37, this.origin);
    const approach = course.place(9240, 0, this.p);
    const bearing = Math.atan2(bowl.z - approach.z, bowl.x - approach.x);
    southern.position.set(
      bowl.x + 4060 * Math.cos(bearing),
      bowl.y + 283,
      bowl.z + 4060 * Math.sin(bearing),
    );
    southern.rotation.y = -Math.PI / 2 - bearing;
    southern.scale.set(-3970, 659, 1);
    this.root.add(southern);
    this.kit = new CourseCyclistKit(this.plain, body, false, true);
    this.riders = [0x18c1cd, 0xfa4514].map((t, i) => {
      const rider = this.kit.make(new Color(t), 41 + i * 8, false, 0.6);
      for (const z of [-0.5, 0.5]) {
        const wheel = new Mesh(this.tire, this.rubber);
        wheel.position.set(0, 0.34, z);
        wheel.rotation.y = Math.PI / 2;
        rider.group.add(wheel);
      }
      const shade = new Mesh(this.plane, this.shadePaint);
      shade.rotation.x = -Math.PI / 2;
      shade.position.set(0.09, 0.017, -0.11);
      shade.scale.set(0.92, 2.68, 1);
      rider.group.add(shade);
      this.root.add(rider.group);
      return rider;
    });
  }
  update(metres: number, time: number) {
    this.phase.value = time * 0.93;
    this.drawn.riverPhase = metres < 1930 ? this.phase.value : null;
    this.kayak.update(this.course, metres, time);
    this.drawn.kayakStation = this.kayak.station;
    this.drawn.paddleAngle = this.kayak.paddleAngle;
    const active = metres >= 1930 && metres < 2410;
    this.drawn.trailStation = this.drawn.wheelTurn = this.drawn.dustRise = null;
    this.dust.visible = active;
    for (const rider of this.riders) rider.group.visible = active;
    if (!active) return;
    // Positive progression along the marked trail even at a fixed camera station.
    // A bounded time offset avoids a teleport back to the start of the outcrop.
    const d = 2197 + 0.65 * (metres - 2180) + 5.8 * Math.atan((time - 30) / 91);
    this.kit.roll(d - 2010);
    this.drawn.trailStation = d;
    this.drawn.wheelTurn = this.kit.wheelRadians;
    for (let i = 0; i < this.riders.length; i++) {
      const rider = this.riders[i]!;
      const station = d + i * 5.65;
      const at = trailSurface(this.course, station, this.p);
      const rear = trailSurface(this.course, station - 0.5, this.origin);
      const front = trailSurface(this.course, station + 0.5, this.front);
      const dx = front.x - rear.x,
        dz = front.z - rear.z;
      const height = front.y - rear.y;
      const pitch = Math.atan2(height, Math.hypot(dx, dz));
      rider.group.position.set(at.x, at.y + 0.026, at.z);
      rider.group.rotation.set(
        pitch,
        Math.atan2(-dx, -dz),
        Math.sin(time * 1.7 + i) * 0.032,
        'YXZ',
      );
      rider.pose(time * 5.9 + i, Math.min(0.8, 0.26 + Math.max(0, pitch) * 4));
    }
    const rise = (time * 0.42) % 1;
    this.drawn.dustRise = rise;
    const back = d - 1.11 - rise * 2.6;
    const trail = trailSurface(this.course, back, this.p);
    this.dust.position.set(trail.x, trail.y + 0.34 + rise * 0.63, trail.z);
    this.dust.rotation.y = trail.heading;
    this.dust.scale.set(1 + rise * 1.45, 0.61 + rise, 1);
    this.dustPaint.opacity = 0.59 * Math.sin(Math.PI * rise);
  }

  sightline(metres: number, camera: Vector3, ahead: CoursePlace) {
    for (const [at, to, offset, rise, lift, before, after] of stops) {
      const delta = metres - at;
      if (delta <= -before || delta >= after) continue;
      const t = Math.min(1, (1 - Math.abs(delta) / (delta < 0 ? before : after)) * 1.21);
      const rider = this.course.place(metres, 0, this.origin);
      // Keep looking along the moving pair and ease past close subjects
      // before their bearing would turn the camera back up the road.
      const advance = at === 8787 || at === 956 ? 0.84 : 0.56;
      const follow = at === 2180 ? 0.65 * delta : Math.max(0, delta) * advance;
      const target = this.course.place(to + follow, offset, this.p);
      landmarkView(
        camera,
        ahead,
        rider,
        target,
        t * t * (3 - 2 * t),
        rise,
        lift,
        true,
        Math.abs(offset) > 30 ? 'alongside' : 'forward',
      );
      break;
    }
  }
  report() {
    return this.drawn;
  }
  dispose() {
    this.root.clear();
    for (const rider of this.riders) for (const r of rider.owned) r.dispose();
    this.kit.dispose();
    this.kayak.release();
    for (const item of [
      this.tire,
      this.rubber,
      this.plain,
      this.shadeMap,
      this.shadePaint,
      this.dustMap,
      this.dustPaint,
      this.mountainPaint,
      this.plane,
      ...Object.values(this.materials),
      ...this.images,
    ])
      item.dispose();
  }
}
