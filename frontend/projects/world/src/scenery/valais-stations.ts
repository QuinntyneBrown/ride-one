import { summerHerbs, villagePaint, destinationBoard } from './valais-paint';
import { aimAtLandmark } from './road-view';
import {
  BoxGeometry,
  Color,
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
} from 'three/webgpu';
import type { BufferGeometry, Texture, Vector3 } from 'three/webgpu';
import { mix, positionWorld, sin, texture, smoothstep, uv, vec3 } from 'three/tsl';
import type { Course, CoursePlace } from './course';
const place = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
const views = [
  [140, 174, 1, 2],
  [2350, 2375, 1, 3.25],
  [4650, 4684, 1, 9],
  [6730, 6748, 2.81, 2.1],
  [8920, 8952, 2.45, 5.6],
  [11760, 11787, 75, -1.4],
] as const;

export class ValaisStations {
  readonly root = new Group();
  readonly materials: Record<string, MeshBasicMaterial | MeshBasicNodeMaterial>;
  private readonly geometries: BufferGeometry[] = [];
  private readonly paints: MeshBasicMaterial[] = [];
  private readonly bus = new Group();
  private readonly wheels: Group[] = [];
  private arrival: number | null = null;
  private readonly cows: { head: Group; bell: Group }[] = [];
  private readonly point = place();
  private readonly target = place();
  private readonly poses = { busTravel: null as number | null, grazingAngle: 0, bellAngle: 0 };
  static async load(course: Course, low: boolean) {
    const loader = new TextureLoader();
    const result = await Promise.allSettled(
      [
        'horizon',
        'pasture',
        'houses',
        'conifers',
        'asphalt',
        'postauto',
        'bus-front',
        'cow-body',
        'cow-head',
        'calf',
        'cladding',
        'rhone',
      ].map((k) => loader.loadAsync('courses/valais-' + k + '.webp')),
    );
    const maps = result.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    try {
      const e = result.find((r) => r.status === 'rejected');
      if (e) throw e.reason;
      return new ValaisStations(course, maps, low);
    } catch (e) {
      for (const m of maps) m.dispose();
      throw e;
    }
  }
  private constructor(
    private readonly course: Course,
    private readonly maps: Texture[],
    low: boolean,
  ) {
    const [
      horizon,
      pasture,
      houses,
      trees,
      asphalt,
      bus,
      front,
      body,
      head,
      calf,
      cladding,
      rhone,
    ] = maps;
    for (const map of maps) {
      map.flipY = false;
      map.colorSpace = SRGBColorSpace;
      map.anisotropy = low ? 2 : 4;
    }
    for (const map of [asphalt!, pasture!, cladding!]) map.wrapS = map.wrapT = RepeatWrapping;
    const xz = positionWorld.xz;
    const grass = new MeshBasicNodeMaterial({ side: DoubleSide });
    grass.colorNode = mix(
      texture(pasture!, xz.mul(0.36)).rgb,
      texture(pasture!, xz.mul(0.059)).rgb,
      0.31,
    )
      .mul(
        sin(xz.x.mul(0.041).add(xz.y.mul(0.038)))
          .mul(0.18)
          .add(0.87),
      )
      .mul(vec3(0.62, 1.02, 0.81));
    const road = new MeshBasicNodeMaterial({ side: DoubleSide });
    const paint = smoothstep(0.07, 0.09, uv().x.abs().sub(2.995).abs());
    road.colorNode = mix(
      vec3(0.96, 0.94, 0.85),
      texture(asphalt!, xz.mul(0.42)).rgb.mul(vec3(0.64, 0.67, 0.72)),
      paint,
    );
    const sky = new MeshBasicNodeMaterial({ side: DoubleSide, fog: false });
    sky.colorNode = mix(
      vec3(0.012, 0.144, 0.424),
      texture(horizon!).rgb,
      smoothstep(0, 0.108, uv().y),
    );
    const flowers = summerHerbs();
    const signs = villagePaint(),
      board = destinationBoard();
    signs.anisotropy = 8;
    maps.push(flowers, signs, board);
    const cut = (map: Texture) => new MeshBasicMaterial({ map, side: DoubleSide, alphaTest: 0.46 });
    const waymarks = cut(signs);
    waymarks.toneMapped = false;
    this.materials = {
      RhoneValley: new MeshBasicMaterial({
        map: rhone,
        side: DoubleSide,
        transparent: true,
        depthWrite: false,
      }),
      MazotLogs: new MeshBasicMaterial({ map: cladding, side: DoubleSide }),
      StationRoad: road,
      AlpineMeadow: grass,
      ValaisTimber: cut(houses!),
      ValaisPines: cut(trees!),
      ValaisSigns: waymarks,
      ValaisRange: sky,
      AlpineFlowers: new MeshBasicMaterial({
        map: flowers,
        side: DoubleSide,
        alphaTest: 0.25,
        color: new Color(1.3, 1.3, 1.3),
      }),
    };
    const box = new BoxGeometry();
    this.geometries.push(box);
    const plain = (c: number) => {
      const m = new MeshBasicMaterial({ color: c });
      this.paints.push(m);
      return m;
    };
    const plate = (map: Texture, w: number, h: number) => {
      const geo = new PlaneGeometry(w, h);
      this.geometries.push(geo);
      const coords = geo.getAttribute('uv');
      for (let i = 0; i < coords.count; i++) coords.setY(i, 1 - coords.getY(i));
      const mat = cut(map);
      mat.toneMapped = false;
      this.paints.push(mat);
      return new Mesh(geo, mat);
    };
    // A compact two-axle PostAuto approaching the stop. The original vintage
    // coach paintings stay on the sides and grille of the narrower chassis.
    const yellow = plain(0xffd100),
      red = plain(0xba1e12),
      cream = plain(0xf4e5cd),
      rubber = plain(0x12171d),
      rim = plain(0xbfc1bf);
    const part = (
      x: number,
      y: number,
      z: number,
      w: number,
      height: number,
      length: number,
      mat: MeshBasicMaterial,
    ) => {
      const piece = new Mesh(box, mat);
      piece.scale.set(w, height, length);
      piece.position.set(x, y, z);
      this.bus.add(piece);
    };
    part(0, 1.04, 0, 2.5, 1.04, 10.54, yellow);
    part(0, 2.2, 0, 2.41, 1.36, 10.49, rubber);
    part(0, 2.99, 0, 2.32, 0.32, 10.24, cream);
    part(0, 1.55, 0, 2.53, 0.11, 10.53, red);
    part(0, 0.48, 5.31, 2.46, 0.14, 0.14, rim);
    part(0, 0.47, -5.42, 2.49, 0.13, 0.14, rim);
    const shade = new MeshBasicMaterial({
      transparent: true,
      opacity: 0.46,
      color: 0x110e22,
      depthWrite: false,
    });
    this.paints.push(shade);
    const foot = new PlaneGeometry(2.83, 11.2);
    this.geometries.push(foot);
    const shadow = new Mesh(foot, shade);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(-0.12, 0.012, 0);
    this.bus.add(shadow);
    const tyres = new CylinderGeometry(0.5, 0.5, 0.31, 18);
    const hubs = new CylinderGeometry(0.28, 0.28, 0.34, 14);
    this.geometries.push(tyres, hubs);
    for (const s of [-1, 1]) {
      const side = plate(bus!, 10.8, 3.06);
      side.position.set(s * 1.274, 1.62, 0);
      side.rotation.y = (s * Math.PI) / 2;
      side.scale.x = s;
      this.bus.add(side);
      part(s * 1.12, 1.02, 5.31, 0.18, 0.31, 0.13, red);
      part(s * 1.21, 2.56, -5.25, 0.54, 0.063, 0.11, rubber);
      part(s * 1.45, 2.35, -5.23, 0.18, 0.48, 0.12, rubber);
      for (const z of [-4.02, 2.35]) {
        const wheel = new Group();
        for (const [geo, mat] of [
          [tyres, rubber],
          [hubs, yellow],
        ] as const) {
          const disc = new Mesh(geo, mat);
          disc.rotation.z = Math.PI / 2;
          wheel.add(disc);
        }
        const nut = new Mesh(box, rim);
        nut.position.x = s * 0.184;
        nut.scale.set(0.04, 0.091, 0.32);
        wheel.add(nut);
        wheel.position.set(s * 1.122, 0.5, z);
        this.wheels.push(wheel);
        this.bus.add(wheel);
      }
    }
    const nose = plate(front!, 2.76, 3.12);
    nose.rotation.y = Math.PI;
    nose.position.set(0, 1.56, -5.404);
    // The lower apron projects in front of the painted grille.
    part(0, 1.02, -5.434, 2.46, 1.03, 0.04, yellow);
    part(0, 1.53, -5.475, 2.47, 0.048, 0.084, red);
    for (let i = 0; i < 5; i++) part(0, 0.64 + i * 0.065, -5.479, 1.13, 0.034, 0.059, rubber);
    const light = new CylinderGeometry(0.16, 0.17, 0.11, 12);
    this.geometries.push(light);
    for (const side of [-1, 1]) {
      const lamp = new Mesh(light, cream);
      lamp.rotation.x = Math.PI / 2;
      lamp.position.set(side * 0.925, 0.98, -5.493);
      this.bus.add(lamp);
      part(side * 0.91, 0.688, -5.49, 0.18, 0.092, 0.038, red);
    }
    part(0, 1.241, -5.477, 0.278, 0.28, 0.04, red);
    part(0, 1.241, -5.505, 0.17, 0.055, 0.045, cream);
    part(0, 1.241, -5.505, 0.056, 0.17, 0.045, cream);
    const display = plate(board, 2.09, 0.39);
    display.position.set(0, 2.77, -5.44);
    display.rotation.y = Math.PI;
    this.bus.add(nose, display);
    this.root.add(this.bus);
    const brass = plain(0xecaf38);
    const bellGeo = new CylinderGeometry(0.063, 0.15, 0.225, 12, 1, true);
    this.geometries.push(bellGeo);
    // The head turns around the printed neck and the brass bell swings from the collar.
    for (const [distance, lane, facing] of [
      [201, 6.2, 0.23],
      [6738.8, 5.68, -0.46],
      [6743, 10.5, -0.25],
    ] as const) {
      const p = course.place(distance, lane, this.point);
      const cow = new Group(),
        neck = new Group(),
        bell = new Group();
      const torso = plate(body!, 2.8, 1.68),
        face = plate(head!, 2.8, 1.68);
      torso.position.y = 0.84;
      neck.position.set(0.65, 0.83, 0.012);
      face.position.set(-0.65, 0.01, 0);
      neck.add(face);
      bell.position.set(0.08, -0.29, 0.036);
      const cup = new Mesh(bellGeo, brass);
      cup.position.y = -0.085;
      const clapper = new Mesh(box, brass);
      clapper.position.y = -0.219;
      clapper.scale.set(0.048, 0.118, 0.048);
      bell.add(cup, clapper);
      neck.add(bell);
      cow.add(torso, neck);
      cow.position.set(p.x, p.y - 0.59, p.z);
      cow.rotation.y = p.heading + facing;
      this.root.add(cow);
      this.cows.push({ head: neck, bell });
      const young = plate(calf!, 1.5, 1.03);
      const q = course.place(distance + 1.52, lane + 1.58, this.target);
      young.position.set(q.x, q.y - 0.061, q.z);
      young.rotation.y = p.heading - 0.41;
      this.root.add(young);
    }
    this.update(0, 0);
  }
  update(metres: number, t: number) {
    this.bus.visible = Math.abs(metres - 8920) < 420;
    if (!this.bus.visible) this.arrival = null;
    else {
      // Approach once and coast to a halt, with no reversal on a long ride.
      this.arrival ??= t;
      const approach = 1.83 * Math.exp(-Math.max(0, t - this.arrival) / 13);
      const p = this.course.place(8929.77 + approach, -1.812, this.point);
      for (const wheel of this.wheels) wheel.rotation.x = approach / 0.5;
      this.bus.position.set(p.x, p.y + 0.021, p.z);
      this.bus.rotation.set(-p.pitch, p.heading + Math.PI, 0, 'YXZ');
      this.poses.busTravel = this.bus.position.x + this.bus.position.z;
    }
    for (const [i, c] of this.cows.entries()) {
      c.head.rotation.z = 0.125 * Math.sin(t * 0.94 + i * 0.9) - 0.036;
      c.bell.rotation.z =
        0.38 * Math.sin(t * 1.88 + i * 0.83) + 0.14 * Math.sin(t * 0.94 + i * 0.9);
      if (i === 1) {
        this.poses.grazingAngle = c.head.rotation.z;
        this.poses.bellAngle = c.bell.rotation.z;
      }
    }
  }
  frameView(metres: number, camera: Vector3, ahead: CoursePlace) {
    for (const [at, to, lane, lift] of views) {
      const gap = Math.abs(at - metres);
      if (gap > 48) continue;
      const r = this.course.place(metres, 0, this.point),
        p = this.course.place(to, lane, this.target);
      const w = Math.min(1, (48 - gap) / 24);
      const height = at === 11760 ? 6.3 : 2.5;
      aimAtLandmark(camera, ahead, r, p, w, lift, height, 4.9, 18.9);
    }
  }
  report() {
    return this.poses;
  }
  dispose() {
    this.root.clear();
    for (const item of [
      ...this.maps,
      ...this.geometries,
      ...this.paints,
      ...Object.values(this.materials),
    ])
      item.dispose();
  }
}
