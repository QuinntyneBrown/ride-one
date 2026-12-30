import { aimAtLandmark, roadView } from './road-view';
import {
  BoxGeometry,
  PlaneGeometry,
  Color,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  MeshLambertMaterial,
  RepeatWrapping,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  TextureLoader,
  TorusGeometry,
  type BufferGeometry,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import { color, mix, positionWorld, sin, smoothstep, texture, uv } from 'three/tsl';
import type { Course, CoursePlace } from './course';
import type { CourseCyclistKit, RiderModel } from '../course-cyclist';
import type { RiderBatch } from './rider-batch';
import { canvasTexture, mergeStaticGroup } from './world-kit';
const views = [
  [100, 126, -0.22, 3.65],
  [1570, 1584, -1.15, 1.5],
  [5210, 5225, -1.42, 1.8],
  [6730, 6764, 1.7, 4.9],
  [8050, 8086, -3.6, 7],
] as const;
const scratch = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
export class StelvioHairpins {
  readonly root = new Group();
  readonly materials = {
    TornanteRoad: new MeshBasicNodeMaterial({ side: DoubleSide }),
    TrafoiScree: new MeshBasicNodeMaterial({ side: DoubleSide }),
    TornanteMasonry: new MeshBasicMaterial({ side: DoubleSide }),
    TrafoiLarches: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.43 }),
    RiderWriting: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.42 }),
    TornantePlaques: new MeshBasicMaterial({ side: DoubleSide }),
    OrtlerMassif: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.35, fog: false }),
    PassHuts: new MeshBasicMaterial({ side: DoubleSide }),
  };
  private readonly box = new BoxGeometry();
  private readonly ball = new SphereGeometry(1, 12, 8);
  private readonly ring = new TorusGeometry(1, 0.21, 7, 18);
  private readonly paints = new Map<number, MeshLambertMaterial>();
  private readonly motor = new Group();
  private readonly cloudMaterial = new SpriteMaterial({
    transparent: true,
    depthWrite: false,
    opacity: 0.69,
  });
  private readonly clouds: Sprite[] = [];
  private readonly camper = new Group();
  // One atlas for all 48 plates. The course order is the climbing order.
  private readonly numbers = canvasTexture(768, 1024, (g) => {
    g.fillStyle = '#1c2632';
    g.fillRect(0, 0, 768, 1024);
    g.textAlign = 'center';
    for (let i = 0; i < 48; i++) {
      const x = (i % 6) * 128,
        y = Math.floor(i / 6) * 128;
      g.fillStyle = '#fffdf3';
      g.fillRect(x + 5, y + 5, 118, 118);
      g.fillStyle = '#131e26';
      g.font = 'bold 70px sans-serif';
      g.fillText(String(48 - i) + '°', x + 64, y + 65, 104);
      g.font = 'bold 23px sans-serif';
      g.fillText('Kehre', x + 64, y + 91);
      g.fillText('tornante', x + 64, y + 115);
    }
  });
  private readonly cableGrade = -0.2;
  private readonly lift = new Group();
  private readonly car = new Group();
  private readonly merged: { dispose(): void }[] = [];
  private readonly flagMap = canvasTexture(96, 64, (g) => {
    for (const [i, tint] of ['#008749', '#fff9eb', '#e22a35'].entries()) {
      g.fillStyle = tint;
      g.fillRect(i * 32, 0, 32, 64);
    }
  });
  private readonly flagMaterial = new MeshLambertMaterial({ map: this.flagMap, side: DoubleSide });
  private readonly flags: { pole: Group; fabric: Mesh<PlaneGeometry>; distance: number }[] = [];
  private readonly wheels: Group[] = [];
  private readonly riders: RiderModel[] = [];
  private readonly point = scratch();
  private readonly target = scratch();
  private readonly poses = {
    climberCrank: null as number | null,
    motorbikeLean: null as number | null,
    camperWheel: null as number | null,
    trafoiFlag: null as number | null,
    giroTricolore: null as number | null,
    trinceroneCabin: null as number | null,
    tornanteNumber: null as number | null,
  };
  static async load(course: Course) {
    const loader = new TextureLoader();
    const result = await Promise.allSettled(
      [
        'stelvio-wall',
        'sellaronda-meadow',
        'stelvio-huts',
        'stelvio-writing',
        'stelvio-ortler',
        'gardena-larches',
        'galibier-scree',
        'galibier-tarmac',
        'galibier-cloud',
      ].map((n) => loader.loadAsync('courses/' + n + '.webp')),
    );
    const maps = result.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const err = result.find((r) => r.status === 'rejected');
    if (err) {
      for (const m of maps) m.dispose();
      throw err.reason;
    }
    return new StelvioHairpins(course, maps);
  }
  private constructor(
    private readonly course: Course,
    private readonly maps: Texture[],
  ) {
    for (const m of maps) {
      m.colorSpace = SRGBColorSpace;
      m.flipY = false;
    }
    const [stone, meadow, huts, writing, ridge, larch, scree, road] = maps as [
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
    ];
    stone.wrapS =
      stone.wrapT =
      road.wrapS =
      road.wrapT =
      scree.wrapS =
      scree.wrapT =
        RepeatWrapping;
    this.materials.TornanteMasonry.map = stone;
    meadow.wrapS = meadow.wrapT = RepeatWrapping;
    this.numbers.flipY = false;
    this.materials.TornantePlaques.map = this.numbers;
    this.materials.PassHuts.map = huts;
    this.materials.RiderWriting.map = writing;
    this.materials.OrtlerMassif.map = ridge;
    this.materials.TrafoiLarches.map = larch;
    const across = uv().x;
    const gutter = smoothstep(0.01, 0.19, across).mul(smoothstep(0.01, 0.19, across.oneMinus()));
    const worn = texture(road, positionWorld.xz.mul(0.325)).rgb;
    this.materials.TornanteRoad.colorNode = mix(worn, color(0x515660), 0.27).mul(
      gutter.mul(0.32).add(0.68),
    );
    const earth = texture(scree, positionWorld.xz.mul(0.096)).rgb;
    const low = positionWorld.y.sub(2520).mul(-0.0045).add(0.34);
    const grass = smoothstep(
      0.09,
      0.84,
      sin(positionWorld.x.mul(0.084).add(positionWorld.z.mul(0.046)))
        .mul(0.36)
        .add(sin(positionWorld.z.mul(0.16).sub(positionWorld.x.mul(0.17))).mul(0.21))
        .add(low),
    );
    const field = texture(meadow, positionWorld.xz.mul(0.19)).rgb;
    const sunlight = sin(positionWorld.x.mul(0.045).add(sin(positionWorld.z.mul(0.054)).mul(3)))
      .mul(0.22)
      .add(1.18);
    this.materials.TrafoiScree.colorNode = mix(earth.mul(color(0xbac0cb)), field, grass).mul(
      sunlight,
    );
    this.cloudMaterial.map = maps[8]!;
    for (const [i, distance] of [3810, 5320, 6740, 7550].entries()) {
      const cloud = new Sprite(this.cloudMaterial);
      const place = course.place(distance, 0, this.point);
      cloud.position.set(place.x + 310 * Math.sin(i * 2), place.y + 48, place.z - 460);
      cloud.scale.set(420 + 35 * i, 85, 1);
      cloud.userData['originX'] = cloud.position.x;
      this.clouds.push(cloud);
      this.root.add(cloud);
    }
    this.root.add(this.motor, this.camper);
    this.motorcycle();
    this.motorhome();
    this.tricolore(111, -4.55, 0.15);
    this.tricolore(5221, 4.01, Math.PI - 0.16);
    this.tricolore(6741, 4.02, Math.PI - 0.27);
    this.tramway();
    mergeStaticGroup(this.lift, this.merged, new Set([this.car]));
    mergeStaticGroup(this.car, this.merged);
    mergeStaticGroup(this.motor, this.merged);
    mergeStaticGroup(this.camper, this.merged, new Set(this.wheels));
    for (const wheel of this.wheels) mergeStaticGroup(wheel, this.merged);
    this.update(0, 0);
  }
  addClimbers(kit: CourseCyclistKit, batch: RiderBatch) {
    for (const [i, tint] of [0xc03e35, 0x3d7790, 0xdbb348].entries()) {
      const rider = kit.make(new Color(tint), 22 + i, true, 0.52);
      this.riders.push(rider);
      this.root.add(rider.group);
      batch.add(rider);
    }
  }
  private part(
    g: Group,
    geo: BufferGeometry,
    tint: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    let mat = this.paints.get(tint);
    if (!mat) {
      mat = new MeshLambertMaterial({ color: tint });
      this.paints.set(tint, mat);
    }
    const mesh = new Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    g.add(mesh);
    return mesh;
  }
  private wheel(g: Group, x: number, z: number, r: number) {
    const wheel = new Group();
    wheel.position.set(x, r, z);
    g.add(wheel);
    const tire = this.part(wheel, this.ring, 0x272a2d, 0, 0, 0, r * 0.83, r * 0.83, r * 0.75);
    tire.rotation.y = Math.PI / 2;
    for (let j = 0; j < 5; j++)
      this.part(wheel, this.box, 0xacafb0, 0, 0, 0, 0.07, 0.035, r * 1.39).rotation.x =
        (j * Math.PI) / 5;
    return wheel;
  }
  private tricolore(distance: number, lane: number, drape: number) {
    const pole = new Group();
    const p = this.course.place(distance, lane, this.point);
    pole.position.set(p.x, p.y, p.z);
    pole.rotation.y = p.heading + drape;
    this.part(pole, this.box, 0xbec4c7, 0, 0.91, 0, 0.085, 5.75, 0.085);
    this.part(pole, this.ball, 0xf0c882, 0, 3.82, 0, 0.075, 0.075, 0.075);
    const fabric = new Mesh(new PlaneGeometry(2.08, 1.35, 12, 3), this.flagMaterial);
    fabric.position.y = 3;
    pole.add(fabric);
    this.flags.push({ pole, distance, fabric });
    this.root.add(pole);
  }

  private wave(metres: number, time: number) {
    this.poses.trafoiFlag = null;
    this.poses.giroTricolore = null;
    for (const { pole, distance, fabric } of this.flags) {
      pole.visible = Math.abs(distance - metres) < 250;
      if (!pole.visible) continue;
      // The hoist stays on the staff. The fly trails behind each travelling fold.
      const geometry = fabric.geometry;
      const uv = geometry.getAttribute('uv'),
        pos = geometry.getAttribute('position');
      const phase = time * 4 + distance * 0.13;
      for (let i = 0; i < pos.count; i++) {
        const u = uv.getX(i),
          v = uv.getY(i);
        const bend = phase - u * 6 + v * 0.8;
        pos.setXYZ(
          i,
          u * (1.88 + 0.09 * Math.cos(bend)),
          (v - 0.5) * 1.35 + u * (0.13 * Math.cos(bend) - 0.11),
          u * (0.32 * Math.sin(bend) + 0.07 * Math.sin(2 * bend)),
        );
      }
      pos.needsUpdate = true;
      geometry.computeVertexNormals();
      const fold = pos.getZ(12);
      if (distance < 200) this.poses.trafoiFlag = fold;
      else this.poses.giroTricolore = fold;
    }
  }

  private tramway() {
    // A common inclined line for the ropes and the running gear. Only the
    // carriage follows the incline; the cabin hangs level underneath.
    const p = this.course.place(8084, 0, this.point);
    this.lift.position.set(p.x, p.y + 17, p.z);
    this.lift.rotation.y = p.heading + 0.36;
    this.lift.add(this.car);
    this.root.add(this.lift);
    const pitch = Math.atan(this.cableGrade);
    const steel = 0xa1adb1,
      green = 0x27393b;
    for (const z of [-0.52, 0.52])
      this.part(this.lift, this.box, 0x333e46, 0, 0, z, 190, 0.072, 0.068).rotation.z = pitch;
    for (const x of [-93, 93]) {
      const top = x * this.cableGrade;
      this.part(this.lift, this.box, steel, x, top - 0.26, 0, 3, 0.54, 5);
      for (const z of [-1, 1]) {
        this.part(
          this.lift,
          this.box,
          steel,
          x,
          top - 17.7,
          z * 2.96,
          0.56,
          35.2,
          0.46,
        ).rotation.x = -z * 0.068;
        for (let i = 0; i < 5; i++)
          this.part(
            this.lift,
            this.box,
            steel,
            x,
            top - 2.47 - 5.7 * i,
            0,
            0.32,
            6.25,
            0.24,
          ).rotation.x = z * 0.69;
      }
    }
    this.part(this.car, this.box, steel, 0, 0.05, 0, 4.5, 0.34, 1.27).rotation.z = pitch;
    for (const side of [-1, 1]) {
      this.part(this.car, this.box, steel, 0.84 * side, -1.22, 0, 0.18, 2.78, 0.27).rotation.z =
        side * 0.22;
      this.part(this.car, this.box, 0x304c61, 0, -4.09, side * 1.62, 5.26, 2.18, 0.045);
      this.part(this.car, this.box, 0x9dc7ce, 0, -3.22, side * 1.65, 5.19, 0.13, 0.045);
      for (const x of [-2.56, -1.22, 0, 1.22, 2.56])
        this.part(this.car, this.box, green, x, -4.05, side * 1.68, 0.11, 2.27, 0.09);
      this.part(this.car, this.box, 0x5f8291, side * 2.64, -4.06, 0, 0.04, 2.18, 3.2);
    }
    for (const y of [-0.77, -1.48, -2.23])
      this.part(this.car, this.box, steel, 0, y, 0, 1.3 - y * 0.44, 0.15, 0.18);
    this.part(this.car, this.box, green, 0, -4.04, 0, 5.24, 2.92, 3.2);
    for (const y of [-2.64, -5.38])
      this.part(this.car, this.box, 0x435356, 0, y, 0, 5.55, 0.25, 3.46);
    for (const x of [-2.55, -1.28, 0, 1.28, 2.55])
      this.part(this.car, this.box, steel, x, -5.55, 0, 0.11, 0.1, 3.4);
  }
  private motorcycle() {
    const m = this.motor;
    for (const z of [-0.78, 0.79]) this.wheel(m, 0, z, 0.32);
    this.part(m, this.ball, 0x98382e, 0, 0.72, -0.22, 0.23, 0.22, 0.47);
    this.part(m, this.box, 0x33383b, 0, 0.59, 0.22, 0.36, 0.25, 0.77);
    this.part(m, this.box, 0x40484a, 0, 0.83, 0.36, 0.37, 0.14, 0.61);
    this.part(m, this.ball, 0x343c44, 0, 1.17, 0.12, 0.25, 0.39, 0.2).rotation.x = -0.39;
    this.part(m, this.ball, 0xd6d6d0, 0, 1.58, -0.12, 0.17, 0.19, 0.18);
    this.part(m, this.box, 0x3f525c, 0, 1.59, -0.27, 0.25, 0.092, 0.052);
    for (const side of [-1, 1]) {
      this.part(m, this.box, 0xa8a9a5, side * 0.13, 0.52, -0.68, 0.052, 0.62, 0.052).rotation.x =
        0.21;
      this.part(m, this.box, 0x30383b, side * 0.22, 1.11, -0.19, 0.11, 0.12, 0.52).rotation.x =
        -0.2;
      this.part(m, this.box, 0x393c3e, side * 0.19, 0.71, 0.17, 0.14, 0.54, 0.18).rotation.x = 0.45;
    }
    this.part(m, this.box, 0xffe3aa, 0, 0.91, -0.59, 0.23, 0.15, 0.14);
    this.part(m, this.box, 0xb62c1e, 0, 0.87, 0.73, 0.3, 0.095, 0.12);
    this.part(m, this.box, 0xc1d8d9, 0, 1.17, -0.59, 0.43, 0.35, 0.044).rotation.x = -0.29;
    for (const side of [-1, 1]) {
      this.part(m, this.box, 0xdab334, 0.34 * side, 0.66, 0.49, 0.23, 0.4, 0.61);
      this.part(m, this.box, 0x30383b, 0.34 * side, 0.88, 0.49, 0.25, 0.06, 0.64);
      this.part(m, this.ball, 0x30383b, 0.36 * side, 1.22, -0.48, 0.108, 0.076, 0.062);
      this.part(m, this.box, 0x30383b, 0.27 * side, 1.13, -0.48, 0.05, 0.31, 0.052).rotation.z =
        -side * 0.83;
      this.part(m, this.box, 0x30383b, 0.25 * side, 0.49, 0.22, 0.14, 0.41, 0.16).rotation.x =
        -0.32;
      this.part(m, this.box, 0x30383b, 0.25 * side, 0.32, 0.16, 0.15, 0.12, 0.29);
    }
  }
  private motorhome() {
    const g = this.camper;
    this.part(g, this.box, 0xe1dfcb, 0, 1.55, 0.15, 1.98, 1.92, 4.6);
    this.part(g, this.box, 0xd7d5c3, 0, 1.26, -2.28, 1.87, 1.31, 1.17);
    this.part(g, this.box, 0xe5dfc8, 0, 2.32, -2.06, 1.99, 0.56, 1.95);
    this.part(g, this.box, 0x667b83, 0, 1.57, -2.88, 1.63, 0.65, 0.06);
    for (const side of [-1, 1]) {
      for (const z of [-1.72, 1.58]) this.wheels.push(this.wheel(g, side * 0.97, z, 0.39));
      for (const z of [-0.93, 0.82])
        this.part(g, this.box, 0x667b81, side * 0.998, 1.83, z, 0.035, 0.59, 0.95);
      this.part(g, this.box, 0x738e91, side * 0.998, 1.04, 0.1, 0.035, 0.17, 4.43);
    }
    // Two opening windows and the tubular bike carrier frame the back of
    // the camper, the face the climbing rider spends most time looking at.
    const chrome = 0xa4abad,
      trim = 0x353b43,
      wine = 0x903336;
    this.part(g, this.box, trim, 0, 0.58, 2.49, 2.04, 0.21, 0.23);
    this.part(g, this.box, wine, 0, 1.34, 2.466, 1.97, 0.085, 0.035);
    for (const z of [1.55, -0.45]) this.part(g, this.box, 0xfffdf1, 0, 2.56, z, 0.86, 0.11, 0.56);
    for (const side of [-1, 1]) {
      this.part(g, this.box, wine, side, 1.34, 0, 0.05, 0.085, 4.57);
      this.part(g, this.box, trim, 0.47 * side, 1.88, 2.474, 0.76, 0.62, 0.04);
      this.part(g, this.box, 0x557080, 0.47 * side, 1.88, 2.5, 0.68, 0.54, 0.03);
      this.part(g, this.box, 0x98b4b7, 0.47 * side, 2.05, 2.52, 0.68, 0.06, 0.018);
      this.part(g, this.box, chrome, 0.52 * side, 1.27, 2.55, 0.045, 0.74, 0.05);
      this.part(g, this.box, chrome, 0.52 * side, 0.93, 2.75, 0.05, 0.055, 0.45);
      this.part(g, this.box, 0xf29430, 0.85 * side, 1.04, 2.479, 0.15, 0.1, 0.064);
      this.part(g, this.box, 0xc43225, 0.85 * side, 2.32, 2.473, 0.13, 0.07, 0.04);
    }
    this.part(g, this.box, chrome, 0, 1.62, 2.55, 1.1, 0.05, 0.05);
    for (const z of [2.65, 2.93]) this.part(g, this.box, chrome, 0, 0.97, z, 1.45, 0.05, 0.08);
    for (const side of [-1, 1])
      this.part(g, this.box, 0xb54332, side * 0.85, 0.86, 2.475, 0.15, 0.24, 0.06);
    this.part(g, this.box, 0xe9dcab, 0, 0.75, 2.478, 0.42, 0.13, 0.045);
    this.part(g, this.box, 0x6e7879, 0, 0.69, -2.89, 1.96, 0.19, 0.11);
  }
  private locate(g: Group, d: number, lane: number) {
    const p = this.course.place(d, lane, this.point);
    g.position.set(p.x, p.y + 0.018, p.z);
    g.rotation.set(p.pitch, p.heading, 0, 'YXZ');
  }
  update(metres: number, time: number) {
    this.wave(metres, time);
    this.lift.visible = metres > 7490;
    const travel = 78 * Math.sin(time * 0.105);
    this.car.position.set(travel, travel * this.cableGrade, 0);
    this.poses.trinceroneCabin = this.lift.visible ? this.car.position.x : null;
    for (const [i, cloud] of this.clouds.entries())
      cloud.position.x = cloud.userData['originX'] + 90 * Math.sin(time * 0.004 + i);
    const turns = this.course.file.tornantiMetres ?? [];
    let turn = 0;
    while (turn < turns.length - 1 && metres > (turns[turn]! + turns[turn + 1]!) * 0.5) turn++;
    this.poses.tornanteNumber = turns.length ? turns.length - turn : null;
    const crank = time * 8.19;
    for (const [i, rider] of this.riders.entries()) {
      const d = metres + 12 + i * 6.1 + 2.35 * Math.sin(time * 0.27 + i);
      rider.group.visible = d < this.course.end;
      if (!rider.group.visible) continue;
      this.locate(rider.group, d, 1.02 + 0.39 * Math.sin(i * 1.52 + time * 0.19));
      rider.pose(crank + i * 1.71, 0.18 + 0.12 * Math.sin(time * 0.52 + i));
    }
    this.poses.climberCrank = this.riders[0]?.group.visible ? crank : null;
    this.motor.visible = Math.abs(metres - 1570) < 130;
    this.camper.visible = Math.abs(metres - 5210) < 125;
    if (this.motor.visible) {
      this.locate(this.motor, 1583 + 5.4 * Math.sin(time * 0.23), -1.27);
      this.motor.rotation.z = 0.16 + 0.19 * Math.sin(time * 0.5);
    }
    if (this.camper.visible) {
      this.locate(this.camper, 5221 + 4 * Math.sin(time * 0.15), -1.47);
      for (const wheel of this.wheels) wheel.rotation.x = -15.4 * Math.sin(time * 0.15);
    }
    this.poses.motorbikeLean = this.motor.visible ? this.motor.rotation.z : null;
    this.poses.camperWheel = this.camper.visible ? this.wheels[0]!.rotation.x : null;
  }
  frameView(metres: number, camera: Vector3, ahead: CoursePlace) {
    // Lift out of the 26th hairpin to see the actual traverses on the same
    // hillside. This bearing stays uphill through the return, avoiding a
    // reverse pan as the bike crosses the apex.
    const d = metres;
    const reveal = Math.max(0, 1 - Math.abs(d - 3830) / 100);
    if (reveal > 0) {
      const rider = this.course.place(metres, 0, this.point);
      const w = reveal * reveal * (3 - 2 * reveal);
      roadView(camera, ahead, rider, rider.x - 158, rider.z - 220, w, 21, 6, 31, 'panorama');
      return;
    }
    for (const [at, to, lane, lift] of views) {
      const gap = Math.abs(at - d);
      if (gap > 49) continue;
      const r = this.course.place(metres, 0, this.point),
        p = this.course.place(to, lane, this.target);
      // Ease back into the climb before the bike draws level with the
      // subject. A side bearing can flip in a few frames when passing it.
      const t = Math.min(1, 1 - gap / 49, (to - d - 4) / (to - at - 4));
      if (t <= 0) continue;
      const w = t * t * (3 - 2 * t);
      aimAtLandmark(
        camera,
        ahead,
        r,
        p,
        w,
        lift,
        at === 5210 ? 3.77 : 2.35,
        4.8,
        18.8,
        'alongside',
      );
    }
  }
  report() {
    return this.poses;
  }
  dispose() {
    this.root.clear();
    for (const rider of this.riders) for (const item of rider.owned) item.dispose();
    this.riders.length = 0;
    for (const { fabric } of this.flags) fabric.geometry.dispose();
    this.flags.length = 0;
    for (const resource of [
      this.numbers,
      this.flagMap,
      this.flagMaterial,
      ...this.merged,
      this.cloudMaterial,
      this.box,
      this.ball,
      this.ring,
      ...this.maps,
      ...this.paints.values(),
      ...Object.values(this.materials),
    ])
      resource.dispose();
    this.paints.clear();
    this.merged.length = 0;
  }
}
