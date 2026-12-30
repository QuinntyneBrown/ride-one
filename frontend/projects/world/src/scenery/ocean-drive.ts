import { OceanDriveWheel } from './ocean-drive-wheel';
import { OceanParts } from './ocean-drive-model';
import { roadView } from './road-view';
import { OceanDriveNightlife } from './ocean-drive-nightlife';
import {
  cos,
  positionWorld,
  sin,
  smoothstep,
  texture,
  uniform,
  uv,
  vec3,
  vertexColor,
} from 'three/tsl';
import {
  BufferGeometry,
  Float32BufferAttribute,
  CanvasTexture,
  AdditiveBlending,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  PlaneGeometry,
  TorusGeometry,
  SRGBColorSpace,
  MirroredRepeatWrapping,
  TextureLoader,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import type { Course, CoursePlace } from './course';
import { OceanDriveConvertible } from './ocean-drive-convertible';
const point = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
// Station, yaw relative to the rider (+left), eye lift, height at the
// 14 m chase sightline, and distance behind the rider. All lengths in m.
const stops = [
  [80, -18, 0.25, 3.37, 8.25],
  [1440, -18, 0.16, 3.12, 7.72],
  [2880, -8.5, 0.43, 1.49, 5.87],
  [4360, 51, 0.47, 2.61, 6.64],
  [6040, -21, 0.34, 3.74, 7.69],
  [8060, 53, 0.67, 3.05, 7.5],
] as const;
function steamImage() {
  const el = document.createElement('canvas');
  el.width = el.height = 128;
  const c = el.getContext('2d')!;
  for (let i = 0; i < 13; i++) {
    const x = 50 + 22 * Math.sin(i * 2.3),
      y = 15 + i * 7,
      r = 12 + i * 0.93,
      g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(214,190,224,.38)');
    g.addColorStop(1, 'rgba(171,146,194,0)');
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  return new CanvasTexture(el);
}
function terraceFan() {
  const b = new OceanParts();
  b.oval(0, 0, 0.09, 0.113, 0.113, 0.077, 0xf5cb8a);
  for (let i = 0; i < 5; i++) {
    const a = (Math.PI * 2 * i) / 5;
    b.oval(0.302 * Math.cos(a), 0.302 * Math.sin(a), 0, 0.135, 0.126, 0.046, 0x834c50);
    b.bar(0, 0, 0, 0.46 * Math.cos(a), 0.46 * Math.sin(a), 0.021, 0.046, 0xc5915f);
    b.bar(
      0.21 * Math.cos(a),
      0.21 * Math.sin(a),
      0.013,
      0.487 * Math.cos(a + 0.27),
      0.487 * Math.sin(a + 0.27),
      0.021,
      0.085,
      0xffd1ae,
    );
  }
  return b.finish();
}

export class OceanDrive {
  readonly root = new Group();
  private readonly p = point();
  private readonly wheel: OceanDriveWheel;
  private readonly fan = new Mesh(terraceFan(), new MeshBasicMaterial({ vertexColors: true }));
  private readonly cage = new Mesh(
    new TorusGeometry(0.593, 0.032, 6, 32),
    new MeshBasicMaterial({ color: 0xc19576 }),
  );
  private readonly nightlife: OceanDriveNightlife;
  private readonly phase = uniform(0);
  readonly materials = {
    DecoBlades: new MeshBasicMaterial({ side: DoubleSide, fog: false }),
    DecoFronts: new MeshBasicMaterial({ side: DoubleSide, fog: false }),
    LummusPalms: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.45, fog: false }),
    OceanDrive: new MeshBasicNodeMaterial({ side: DoubleSide }),
    AtlanticSurf: new MeshBasicNodeMaterial({ side: DoubleSide, fog: false }),
    NeonTubes: new MeshBasicNodeMaterial({ side: DoubleSide, fog: false }),
    Biscayne: new MeshBasicNodeMaterial({ side: DoubleSide, fog: false }),
    BayRipples: new MeshBasicNodeMaterial({ side: DoubleSide, fog: false }),
    BeachGlow: new MeshBasicNodeMaterial({ side: DoubleSide, fog: false }),
    WetNeon: new MeshBasicNodeMaterial({
      side: DoubleSide,
      transparent: true,
      depthWrite: false,
      opacity: 0.74,
      blending: AdditiveBlending,
    }),
  };
  private readonly flagGeometry = new BufferGeometry();
  private readonly flagPaint = new MeshBasicMaterial({ color: 0xff3e54, side: DoubleSide });
  private readonly flag = new Mesh(this.flagGeometry, this.flagPaint);
  private readonly car = new OceanDriveConvertible();
  private readonly mist = steamImage();
  private readonly steamPaint = new MeshBasicMaterial({
    map: this.mist,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    opacity: 0.55,
  });
  private readonly skylinePaint = new MeshBasicMaterial({
    side: DoubleSide,
    alphaTest: 0.25,
    fog: false,
  });
  private readonly plane = new PlaneGeometry(1, 1);
  private readonly skyline = new Mesh(this.plane, this.skylinePaint);
  private readonly steam = new Mesh(this.plane, this.steamPaint);
  private readonly drawn = {
    doorAngle: null as number | null,
    stride: null as number | null,
    cruiserStation: null as number | null,
    wheelRoll: null as number | null,
    flagTurn: null as number | null,
    surfPhase: null as number | null,
    fanTurn: null as number | null,
    wheelAngle: null as number | null,
    steamRise: null as number | null,
  };
  static async load(course: Course) {
    const loader = new TextureLoader(),
      results = await Promise.allSettled(
        ['deco', 'nightlife', 'brickell', 'asphalt', 'blades'].map((n) =>
          loader.loadAsync('courses/miami-' + n + '.webp'),
        ),
      );
    const images = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : [])),
      fail = results.find((r) => r.status === 'rejected');
    if (fail) {
      for (const image of images) image.dispose();
      throw fail.reason;
    }
    return new OceanDrive(course, images);
  }
  private constructor(
    private readonly course: Course,
    private readonly images: Texture[],
  ) {
    const [deco, people, brickell, asphalt, blades] = images as [
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
    ];
    for (const i of images) i.colorSpace = SRGBColorSpace;
    deco.flipY = people.flipY = blades.flipY = false;
    this.materials.DecoBlades.map = blades;
    asphalt.wrapS = asphalt.wrapT = MirroredRepeatWrapping;
    asphalt.anisotropy = 4;
    this.materials.DecoFronts.map = deco;
    this.materials.LummusPalms.map = people;
    this.materials.LummusPalms.color.setHex(0xb1a0b5);
    this.skylinePaint.map = brickell;
    const pos = positionWorld,
      base = vertexColor().rgb,
      grit = sin(pos.x.mul(137).add(pos.z.mul(91)))
        .mul(0.1)
        .add(0.86);
    this.materials.OceanDrive.colorNode = base
      .mul(grit.mul(0.76).add(texture(asphalt, uv().mul(0.31)).r.mul(3.8)))
      .mul(0.79);
    this.materials.NeonTubes.colorNode = base.mul(2.0);
    this.materials.BeachGlow.colorNode = base.mul(2.1);
    const noise = sin(pos.z.mul(57.72).add(pos.x.mul(15.32))).mul(4.55);
    const broken = sin(pos.x.mul(89).add(pos.z.mul(26)).add(noise))
      .mul(0.265)
      .add(0.621);
    const reflection = uv();
    const feather = sin(reflection.x.mul(Math.PI))
      .max(0)
      .mul(sin(reflection.y.mul(Math.PI)).max(0));
    const ripples = texture(asphalt, pos.xz.mul(0.19)).r.mul(13.16).sub(0.14).clamp(0.11, 1.35);
    this.materials.WetNeon.opacityNode = feather.mul(broken).mul(ripples).clamp(0, 0.88);
    this.materials.WetNeon.colorNode = base.mul(4.33);
    const wave = sin(pos.z.mul(0.49).add(pos.x.mul(0.045)).sub(this.phase)).add(
      cos(pos.z.mul(0.18).add(pos.x.mul(0.13))).mul(0.42),
    );
    const glint = smoothstep(0.85, 1.39, wave);
    this.materials.AtlanticSurf.colorNode = base
      .mul(0.87)
      .add(vec3(0.19, 0.23, 0.31).mul(glint).mul(base.r.mul(9).add(0.15)));
    this.materials.Biscayne.colorNode = base.mul(1.85);
    // Use the same ride clock on both sides of the headland. The inlet
    // catches long falling reflections broken up by short transverse chop.
    const bands = sin(pos.z.mul(7.64).add(pos.x.mul(3.52)).sub(this.phase.mul(2.74)).add(noise));
    const water = vec3(0.011, 0.019, 0.047);
    this.materials.BayRipples.colorNode = water.add(
      base.mul(bands.mul(0.47).add(0.55)).mul(wave.mul(0.35).add(0.76)),
    );
    // Fold the pennant over two shallow creases before pivoting it on
    // the mast at the centre of the round deck.
    this.flagGeometry.setAttribute(
      'position',
      new Float32BufferAttribute(
        [
          0, 0, 0, 0, 1.07, 0, 0.73, 0.17, -0.18, 0.73, 0.88, -0.18, 1.48, 0.29, 0.16, 1.48, 0.72,
          0.16, 2.51, 0.69, -0.13,
        ],
        3,
      ),
    );
    this.flagGeometry.setIndex([0, 2, 1, 2, 3, 1, 2, 4, 3, 4, 5, 3, 4, 6, 5]);
    const mast = course.place(4371, -19.81, this.p);
    this.flag.position.set(mast.x, mast.y + 8.25, mast.z);
    this.root.add(this.flag);
    this.nightlife = new OceanDriveNightlife(course);
    this.root.add(this.nightlife.root, this.car.root, this.steam, this.skyline);
    const pedestal = course.place(6061, 8.23, this.p);
    this.cage.position.set(pedestal.x, pedestal.y + 2.36, pedestal.z);
    this.cage.rotation.y = pedestal.heading - Math.PI / 2 + 0.54;
    this.cage.add(this.fan);
    this.wheel = new OceanDriveWheel(course);
    this.root.add(this.cage, this.wheel.root);
    const p = course.place(8200, -218, this.p);
    this.skyline.position.set(p.x, p.y + 41.19, p.z);
    this.skyline.rotation.y = p.heading + 0.998;
    this.skyline.scale.set(416, 83.97, 1);
  }
  update(metres: number, time: number) {
    this.drawn.doorAngle = this.nightlife.doors(metres, time);
    this.drawn.stride = this.nightlife.walkers(metres, time);
    this.phase.value = time * 0.91;

    this.flag.visible = Math.abs(metres - 4371) < 302;
    this.drawn.surfPhase = this.flag.visible ? this.phase.value : null;
    this.drawn.flagTurn = null;
    if (this.flag.visible) {
      this.flag.rotation.y = -0.43 + 0.35 * Math.sin(time * 2.8) + 0.19 * Math.sin(time * 5.53);
      this.drawn.flagTurn = this.flag.rotation.y;
    }

    const car = this.car.root;
    car.visible = metres > 2800 && metres < 3034;
    this.drawn.cruiserStation = this.drawn.wheelRoll = null;
    if (car.visible) {
      // Enter behind the chase camera, pass in the outer lane then draw
      // away towards the next bend. Roll by travel, including the lead.
      const station = metres + 5.78 + 0.79 * (metres - 2880) + (11 * time) / (time + 520);
      const p = this.course.place(station, 3.014, this.p);
      car.position.set(p.x, p.y, p.z);
      car.rotation.set(-p.pitch, p.heading + Math.PI, 0, 'YXZ');
      this.drawn.cruiserStation = station;
      this.drawn.wheelRoll = this.car.roll(station);
    }
    this.drawn.wheelAngle = this.wheel.update(metres, time);
    this.cage.visible = Math.abs(metres - 6061) < 201;
    this.drawn.fanTurn = null;
    if (this.cage.visible) {
      this.fan.rotation.z = -time * 3.84;
      this.drawn.fanTurn = this.fan.rotation.z;
    }
    this.steam.visible = Math.abs(metres - 6040) < 300;
    this.drawn.steamRise = null;
    if (this.steam.visible) {
      const p = this.course.place(6058.72, 8.17, this.p),
        rise = (time * 0.3 + 0.375) % 1;
      this.steam.position.set(
        p.x + 0.32 * rise * Math.sin(time * 0.6),
        p.y + 1.499 + rise * 1.239,
        p.z,
      );
      this.steam.rotation.y = p.heading - 1.04;
      this.steam.scale.set(1.22 + rise * 1.24, 1.41 + rise * 1.1, 1);
      this.steamPaint.opacity = 0.739 * Math.sin(Math.PI * rise);
      this.drawn.steamRise = rise;
    }
  }
  sightline(metres: number, camera: Vector3, ahead: CoursePlace) {
    // Stay relative to the heading all the way past a hotel. Pointing at
    // the same fixed kerb position whipped the camera around the rider.
    const stop = stops.find(([at]) => Math.abs(at - metres) < 83);
    if (!stop) return;
    const [at, turn, lift, rise, back] = stop;
    const blend = 1 - Math.abs(at - metres) / 83;
    const rider = this.course.place(metres, 0, this.p);
    const angle = (turn * Math.PI) / 180;
    const h = rider.heading + angle;
    const grade = Math.tan(rider.pitch) * Math.cos(angle);
    roadView(
      camera,
      ahead,
      rider,
      rider.x - 16 * Math.sin(h),
      rider.z - 16 * Math.cos(h),
      blend * blend * (3 - 2 * blend),
      lift - back * grade,
      rise + 14 * grade,
      back,
    );
  }
  report() {
    return this.drawn;
  }
  dispose() {
    this.root.clear();
    this.nightlife.dispose();
    this.car.dispose();
    this.wheel.dispose();
    this.fan.geometry.dispose();
    this.cage.geometry.dispose();
    this.fan.material.dispose();
    this.cage.material.dispose();
    for (const item of [
      this.flagPaint,
      this.flagGeometry,
      this.plane,
      this.mist,
      this.steamPaint,
      this.skylinePaint,
      ...Object.values(this.materials),
      ...this.images,
    ])
      item.dispose();
  }
}
