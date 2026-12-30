import { BeachWalk } from './south-beach-walk';
import { landmarkView } from './road-view';
import {
  DataTexture,
  Float32BufferAttribute,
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
  cameraPosition,
  mix,
  positionWorld,
  smoothstep,
  texture,
  vec2,
  vec3,
  vertexColor,
} from 'three/tsl';
import type { Course, CoursePlace } from './course';

// Distance, lateral offset 20 m ahead, sightline rise and camera lift.
const views = [
  [100, -3.76, 3.45, 0.4],
  [1340, -10.3, 3.4, 0.45],
  [2640, -3.8, 4.62, 0.32],
  [4010, 20.6, 1.92, 0.23],
  [5150, 23.7, 2.42, 0.31],
  [6820, 0, 3.28, 0.52],
] as const;
const place = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });

/** Falloff for the light cast on the flutes and the two projecting signs. */
function falloff() {
  const size = 32;
  const pixels = new Uint8Array(size * size * 4).fill(255);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const r = Math.hypot((2 * x + 1) / size - 1, (2 * y + 1) / size - 1);
      pixels[4 * (y * size + x) + 3] = Math.round(255 * Math.max(0, 1 - r) ** 1.33);
    }
  }
  const map = new DataTexture(pixels, size, size);
  map.needsUpdate = true;
  return map;
}

function neon(color: number, map: DataTexture) {
  return new MeshBasicMaterial({
    color,
    map,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
  });
}

export class SouthBeachDrive {
  readonly root = new Group();
  readonly materials = {
    OceanDrive: new MeshBasicNodeMaterial({ side: DoubleSide }),
    DecoHotels: new MeshBasicMaterial({ side: DoubleSide }),
    RoyalPalms: new MeshBasicNodeMaterial({ side: DoubleSide, alphaTest: 0.39 }),
    LifeguardTowers: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.4 }),
    SprintPaint: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.35 }),
    AtlanticDawn: new MeshBasicNodeMaterial({
      side: DoubleSide,
      transparent: true,
      depthWrite: false,
      fog: false,
    }),
  };
  private readonly walk: BeachWalk;
  private readonly colony = new Group();
  private readonly carlyle = new Group();
  private readonly breakwater = new Group();
  private readonly pennant = new Group();
  private readonly cloth = new PlaneGeometry(1, 1, 10, 4);
  private readonly fabric = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
  private readonly glow = new PlaneGeometry();
  private readonly halo = falloff();
  private readonly blue = neon(0x479bff, this.halo);
  private readonly mint = neon(0x48ffdc, this.halo);
  private readonly cyan = neon(0x58eeff, this.halo);
  private readonly point = place();
  private readonly target = place();
  private readonly poses = {
    colonyLight: null as number | null,
    carlyleLight: null as number | null,
    pennantTip: null as number | null,
    neonGlow: null as number | null,
  };

  static async load(course: Course) {
    const loader = new TextureLoader();
    const loaded = await Promise.allSettled(
      [
        'fishhill-tarmac',
        'southbeach-hotels',
        'southbeach-royals',
        'southbeach-stands',
        'southbeach-paint',
        'southbeach-atlantic',
      ].map((name) => loader.loadAsync('courses/' + name + '.webp')),
    );
    const maps = loaded.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const error = loaded.find((r) => r.status === 'rejected');
    if (error) {
      for (const m of maps) m.dispose();
      throw error.reason;
    }
    return new SouthBeachDrive(course, maps);
  }
  private constructor(
    private readonly course: Course,
    private readonly maps: Texture[],
  ) {
    for (const m of maps) {
      m.colorSpace = SRGBColorSpace;
      m.flipY = false;
    }
    const [road, hotel, palm, tower, paint, sky] = maps as [
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
    ];
    road.wrapS = road.wrapT = RepeatWrapping;
    const asphalt = texture(road, positionWorld.xz.mul(0.44))
      .rgb.mul(0.54)
      .add(vec3(0.067, 0.042, 0.048));
    this.materials.DecoHotels.map = hotel;
    this.materials.OceanDrive.colorNode = asphalt;
    // Both upright leaves and their projections use the same frond mask. Only the latter
    // carry black vertices, so they darken the tarmac without losing its grain.
    const frond = texture(palm);
    this.materials.RoyalPalms.colorNode = mix(
      asphalt.mul(vec3(0.48, 0.48, 0.59)),
      frond.rgb,
      vertexColor().r,
    );
    this.materials.RoyalPalms.opacityNode = frond.a;
    this.materials.LifeguardTowers.map = tower;
    this.materials.SprintPaint.map = paint;
    // Project the 3:1 dawn image onto an east-facing plane at infinity. The disc stays round
    // and follows a fixed compass bearing through all six camera movements.
    const ray = positionWorld.sub(cameraPosition);
    const east = ray.z.max(0.001);
    const sample = vec2(ray.x.div(east).mul(0.39).add(0.5), ray.y.div(east).mul(-1.17).add(0.684));
    this.materials.AtlanticDawn.colorNode = texture(sky, sample).rgb;
    this.materials.AtlanticDawn.opacityNode = smoothstep(0, 0.32, sample.y)
      .mul(smoothstep(0, 0.2, sample.x))
      .mul(smoothstep(0, 0.2, sample.x.oneMinus()));
    this.walk = new BeachWalk(course);
    this.root.add(this.walk.root, this.colony, this.carlyle, this.breakwater, this.pennant);
    // Use the same origins as the Blender hotel blocks. Local +x is along the road,
    // local +z is east towards the kerb.
    this.illuminate(this.colony, 120, this.blue, 4.24, 14.4, 1.25, 2.52);
    this.illuminate(this.breakwater, 2660, this.cyan, 5.18, 18.25, 1.13, 2.34);
    this.locate(this.carlyle, 1358, -11.72);
    this.carlyle.rotation.y += Math.PI / 2;
    for (const x of [-4.55, 0, 4.55]) {
      this.light(this.carlyle, this.mint, x, 7.14, 0.61, 2.52, 8.3);
      this.light(this.carlyle, this.mint, x, 6.23, 0.616, 0.53, 4);
    }

    // Anchor the hoist to the post on the near corner of the station deck.
    this.locate(this.pennant, 5164, 26);
    this.pennant.rotation.y += Math.PI / 2;
    const cloth = new Mesh(this.cloth, this.fabric);
    cloth.position.set(-2.36, 6.36, -1.82);
    this.pennant.add(cloth);
    const stripes = [];
    for (let row = 0; row <= 4; row++) {
      for (let col = 0; col <= 10; col++) {
        if (row < 2) stripes.push(1, 0.056, 0.105);
        else stripes.push(1, 0.68, 0.02);
      }
    }
    this.cloth.setAttribute('color', new Float32BufferAttribute(stripes, 3));
    this.flutter(0);
    this.update(0, 0);
  }

  private light(
    parent: Group,
    material: MeshBasicMaterial,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    yaw = 0,
  ) {
    const patch = new Mesh(this.glow, material);
    patch.scale.set(w, h, 1);
    patch.position.set(x, y, z);
    patch.rotation.y = yaw;
    parent.add(patch);
  }

  private illuminate(
    parent: Group,
    metres: number,
    material: MeshBasicMaterial,
    base: number,
    top: number,
    half: number,
    tip: number,
  ) {
    this.locate(parent, metres, -11.72);
    parent.rotation.y += Math.PI / 2;
    const angle = Math.atan2(tip - 0.9, half);
    for (const side of [-1, 1]) {
      for (const offset of [0.065, 0.935]) {
        const x = side * half * offset;
        const z = tip - (tip - 0.9) * offset + 0.058;
        // A narrow luminous core and its softer cast on both angled panels.
        this.light(parent, material, x, (base + top) / 2, z, 1.27, top - base + 3, side * angle);
        this.light(
          parent,
          material,
          x,
          (base + top) / 2,
          z + 0.014,
          0.204,
          top - base + 5,
          side * angle,
        );
      }
    }
  }

  private flutter(time: number) {
    const points = this.cloth.getAttribute('position');
    for (let col = 0; col <= 10; col++) {
      const t = col / 10;
      const wave = 4.32 * time - 8.7 * t;
      for (let row = 0; row <= 4; row++) {
        const y = (0.5 - row / 4) * (1.15 - 0.43 * t) + t * 0.107 * Math.cos(wave);
        points.setXYZ(
          row * 11 + col,
          t * (0.93 + 0.256 * Math.sin(wave + row * 0.14)),
          y,
          -1.84 * t,
        );
      }
    }
    points.needsUpdate = true;
    return points.getX(32);
  }
  private locate(g: Group, d: number, lane: number) {
    const p = this.course.place(d, lane, this.point);
    g.position.set(p.x, p.y, p.z);
    g.rotation.y = p.heading;
  }
  update(metres: number, time: number) {
    this.walk.update(metres, time);
    this.colony.visible = Math.abs(metres - 120) < 205;
    this.carlyle.visible = Math.abs(metres - 1358) < 205;
    this.breakwater.visible = Math.abs(metres - 2660) < 205;
    this.pennant.visible = Math.abs(metres - 5164) < 175;
    const dawn = Math.max(0.05, 1 - metres / 5950);
    this.blue.opacity = dawn * (0.82 + 0.155 * Math.cos(time * 0.88));
    this.mint.opacity = dawn * (0.88 + 0.11 * Math.sin(time * 0.96));
    this.cyan.opacity = dawn * (0.86 + 0.13 * Math.cos(time * 0.81));
    this.poses.colonyLight = this.colony.visible ? this.blue.opacity : null;
    this.poses.carlyleLight = this.carlyle.visible ? this.mint.opacity : null;
    this.poses.neonGlow = this.breakwater.visible ? this.cyan.opacity : null;
    this.poses.pennantTip = this.pennant.visible ? this.flutter(time) : null;
  }
  frameView(metres: number, camera: Vector3, ahead: CoursePlace) {
    // Keep moving forward through each view. A fixed roadside target can snap behind the
    // rider just before it leaves the frame, especially at the cafe.
    for (const [at, lane, rise, lift] of views) {
      const gap = Math.abs(at - metres);
      if (gap >= 62) continue;
      const rider = this.course.place(metres, 0, this.point);
      const target = this.course.place(metres + 20, lane, this.target);
      const t = 1 - gap / 62;
      landmarkView(camera, ahead, rider, target, t * t * (3 - 2 * t), rise, lift, false);
      break;
    }
  }
  report() {
    return Object.assign(this.poses, this.walk.poses);
  }
  dispose() {
    this.root.clear();
    this.walk.dispose();
    for (const resource of [
      this.blue,
      this.mint,
      this.cyan,
      this.glow,
      this.halo,
      this.cloth,
      this.fabric,
      ...this.maps,
      ...Object.values(this.materials),
    ])
      resource.dispose();
  }
}
