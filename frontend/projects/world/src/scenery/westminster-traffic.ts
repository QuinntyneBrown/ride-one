import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { gradeView } from './road-view';
import {
  BoxGeometry,
  Float32BufferAttribute,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  RepeatWrapping,
  TextureLoader,
  CylinderGeometry,
  TorusGeometry,
  SphereGeometry,
  InstancedMesh,
  Matrix4,
  Quaternion,
  Vector3,
} from 'three/webgpu';
import type { BufferGeometry, Texture } from 'three/webgpu';
import {
  color,
  mix,
  positionWorld,
  sin,
  smoothstep,
  uniform,
  texture,
  uv as surfaceUV,
} from 'three/tsl';
import type { Course, CoursePlace } from './course';
const place = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });

// Show the clock and the Eye from their approaches. At the west landing
// the clock is overhead and at County Hall the Eye has passed behind us.
const views = [
  [140, 456, -25, 40],
  [315, 456, -25, 51],
  [1210, 1255, -10, 3],
  [2380, 2440, 0, 2],
  [4340, 4584, 95, 60],
  [6120, 6230, -47, 17],
] as const;
export class WestminsterTraffic {
  readonly root = new Group();
  readonly materials: Record<string, MeshBasicMaterial | MeshBasicNodeMaterial>;
  private readonly geometries: BufferGeometry[] = [];
  private readonly paint: (MeshBasicMaterial | MeshBasicNodeMaterial)[] = [];
  private readonly time = uniform(0);
  private readonly point = place();
  private readonly target = place();
  private readonly batches: InstancedMesh[] = [];
  private readonly vehicle = new Group();
  private readonly traffic: {
    layers: InstancedMesh[];
    lane: number;
    speed: number;
    offset: number;
    bus: boolean;
  }[] = [];
  private readonly eye = new Group();
  private readonly spokes: InstancedMesh;
  private readonly capsules: InstancedMesh;
  private readonly capsuleMatrix = new Matrix4();
  private readonly translation = new Vector3();
  private readonly upright = new Quaternion();
  private readonly capsuleSize = new Vector3(4.2, 2.15, 2.65);
  private readonly poses = { busTravel: 0, cabTravel: 0, wheelAngle: 0 };
  static async load(course: Course, low: boolean) {
    const loader = new TextureLoader();
    const result = await Promise.allSettled([
      ...['palace', 'county', 'clock', 'people', 'traffic'].map((k) =>
        loader.loadAsync('courses/westminster-' + k + '.webp'),
      ),
      loader.loadAsync('courses/brickyard-asphalt.webp'),
    ]);
    const maps = result.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    try {
      const e = result.find((r) => r.status === 'rejected');
      if (e) throw e.reason;
      return new WestminsterTraffic(course, maps, low);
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
    const [palace, county, clock, people, traffic, asphalt] = maps;
    for (const m of maps) {
      m.flipY = false;
      m.colorSpace = SRGBColorSpace;
      m.anisotropy = low ? 2 : 4;
    }
    const flat = (map: Texture) =>
      new MeshBasicMaterial({ map, alphaTest: 0.49, side: DoubleSide });
    const xz = positionWorld.xz;
    asphalt!.wrapS = asphalt!.wrapT = RepeatWrapping;
    const aggregate = texture(asphalt!, xz.mul(0.22)).g.mul(2.6).clamp();
    // Lantern pairs start at -34 m and repeat every 32 m around the bends.
    const road = surfaceUV();
    const pool = road.x
      .add(34)
      .mul(Math.PI / 16)
      .cos()
      .mul(0.5)
      .add(0.5)
      .pow(3);
    const side = road.y.abs().mul(0.074).add(0.27);
    const surface = (base: number, lit: number) => {
      const m = new MeshBasicNodeMaterial({ side: DoubleSide });
      const glint = sin(xz.x.mul(0.25).add(sin(xz.y.mul(0.88))))
        .mul(0.5)
        .add(0.5)
        .pow(9)
        .mul(
          sin(xz.y.mul(1.27).add(xz.x.mul(0.73)))
            .mul(0.5)
            .add(0.5),
        );
      // Thin broken reflections follow the projected lamp columns along the kerbs.
      const edge = road.y.abs().sub(3.2).add(glint.mul(0.77)).abs();
      const streak = smoothstep(0.07, 0.68, edge).oneMinus().mul(pool).mul(aggregate);
      const wet = color(base).mul(aggregate.mul(0.34).add(0.78));
      const diffuse = mix(wet, color(lit), glint.mul(0.61));
      m.colorNode = mix(
        diffuse,
        color(0xffb568),
        pool.mul(side).mul(aggregate.mul(0.45).add(0.16)).add(streak.mul(0.56)).clamp(),
      );
      return m;
    };
    const paving = new MeshBasicNodeMaterial({ side: DoubleSide });
    const tile = xz.mul(1.35).fract();
    paving.colorNode = mix(
      color(0x686369),
      color(0xaaa49e),
      smoothstep(0.015, 0.045, tile.x.min(tile.y)),
    );
    const water = new MeshBasicNodeMaterial({ side: DoubleSide });
    const ripple = sin(
      xz.y
        .mul(1.2)
        .add(this.time.mul(0.58))
        .add(sin(xz.x.mul(0.41))),
    )
      .mul(0.5)
      .add(0.5);
    water.colorNode = mix(
      color(0x233c59),
      color(0xebb875),
      ripple.pow(6).mul(sin(xz.x.mul(0.062)).mul(0.5).add(0.5).pow(4)),
    );
    this.materials = {
      LondonAsphalt: surface(0x30374a, 0x707999),
      LondonBusLane: surface(0x87323f, 0xa86268),
      LondonPaving: paving,
      LondonBanks: new MeshBasicMaterial({ color: 0x646579, side: DoubleSide }),
      WestminsterStone: flat(palace!),
      CountyHall: flat(county!),
      BigBenFace: flat(clock!),
      LondonTourists: flat(people!),
      ThamesWater: water,
    };
    const material = (color: number) => {
      const m = new MeshBasicMaterial({ color });
      this.paint.push(m);
      return m;
    };
    const block = new BoxGeometry(),
      wheel = new CylinderGeometry(1, 1, 1, 10);
    const pearl = material(0xd3c6bd),
      rubber = material(0x19181e),
      red = material(0xc92428),
      black = material(0x151721),
      glass = material(0x303d52),
      amber = material(0xffca62),
      tail = material(0xff2917),
      headlamp = material(0xfff9d8),
      cabin = material(0xffbb51),
      chrome = material(0xa1acbe);
    this.geometries.push(block, wheel);
    const box = (
      g: Group,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      l: number,
      m: MeshBasicMaterial,
    ) => {
      const mesh = new Mesh(block, m);
      mesh.position.set(x, y, z);
      mesh.scale.set(w, h, l);
      g.add(mesh);
    };
    const skin = flat(traffic!);
    this.paint.push(skin);
    const body = new MeshBasicMaterial({ vertexColors: true });
    const shade = new MeshBasicNodeMaterial({
      color: 0x191622,
      transparent: true,
      depthWrite: false,
    });
    const edge = surfaceUV().sub(0.5).abs();
    shade.opacityNode = edge.x.max(edge.y).smoothstep(0.28, 0.5).oneMinus().mul(0.72);
    this.paint.push(body, shade);
    // Each of the four painted variants has a rigid shell, two printed
    // flanks and a soft contact patch. Bake part transforms once.
    const variants: InstancedMesh[][] = [];
    for (let v = 0; v < 4; v++) {
      const bus = v < 2;
      const g = new Group(),
        length = bus ? 10.5 : 4.7,
        width = bus ? 2.45 : 1.86,
        height = bus ? 4.15 : 1.73;
      const uvMin = (v % 2) * 0.5,
        uvTop = v < 2 ? 0 : 0.5;
      const geo = new PlaneGeometry(length * 1.07, height * 1.08);
      const uv = geo.getAttribute('uv');
      for (let k = 0; k < uv.count; k++) {
        uv.setXY(k, uvMin + uv.getX(k) * 0.5, uvTop + (1 - uv.getY(k)) * 0.5);
      }
      this.geometries.push(geo);
      for (const side of [-1, 1]) {
        const wall = new Mesh(geo, skin);
        // Both flanks face forward (-Z). The skin is double-sided.
        wall.rotation.y = -Math.PI / 2;
        wall.position.set(side * width * 0.501, height * 0.52, 0);
        g.add(wall);
        for (const sign of [-1, 1]) {
          const tyre = new Mesh(wheel, rubber);
          tyre.scale.set(height * (bus ? 0.113 : 0.197), 0.23, height * (bus ? 0.113 : 0.197));
          tyre.rotation.z = Math.PI / 2;
          tyre.position.set(
            side * width * 0.45,
            height * (bus ? 0.113 : 0.197),
            sign * length * 0.32,
          );
          g.add(tyre);
          const hub = new Mesh(wheel, chrome);
          const r = bus ? 0.22 : 0.19;
          hub.scale.set(r, 0.045, r);
          hub.position.copy(tyre.position);
          hub.position.x = side * (width * 0.5 + 0.03);
          hub.rotation.z = Math.PI / 2;
          g.add(hub);
        }
      }
      box(g, 0, height * 0.4, 0, width * 0.96, height * 0.51, length * 0.94, bus ? red : black);
      box(
        g,
        0,
        height * 0.75,
        bus ? 0 : 0.2,
        width * 0.89,
        height * 0.36,
        length * (bus ? 0.92 : 0.55),
        glass,
      );
      box(
        g,
        0,
        height * 0.953,
        bus ? 0 : 0.2,
        width * 0.88,
        0.13,
        length * (bus ? 0.91 : 0.48),
        bus ? red : black,
      );
      // Bake the ends into the same instance as the shell. They are seen much
      // longer than the painted flanks when drafting and passing a bus.
      const round = (x: number, y: number, z: number, r: number, m: MeshBasicMaterial) => {
        const lens = new Mesh(wheel, m);
        lens.rotation.x = Math.PI / 2;
        lens.scale.set(r, 0.07, r);
        lens.position.set(x, y, z);
        g.add(lens);
      };
      const rear = length * 0.47;
      const plate = (x: number, y: number, z: number, w: number, h: number, m: MeshBasicMaterial) =>
        box(g, x, y, z, w, h, 0.048, m);
      if (bus) {
        const heritage = v === 0;
        for (const side of [-1, 1]) {
          const end = side * rear;
          const panel = (
            x: number,
            y: number,
            w: number,
            h: number,
            m: MeshBasicMaterial,
            layer = 0,
          ) => plate(side * x, y, end + side * (0.01 + layer * 0.034), w, h, m);
          panel(0, 2.24, 2.34, 3.63, red);
          panel(0, 3.3, 2.15, 1.04, black, 1);
          panel(0, 3.36, 1.98, 0.75, cabin, 2);
          panel(0, 3.32, 0.084, 0.94, black, 3);
          for (const x of [-0.75, -0.31, 0.31, 0.75]) {
            panel(x, 3.13, 0.33, 0.27, glass, 3);
          }
          panel(0, 2.56, 1.91, 0.44, black, 1);
          panel(0, 0.49, 2.3, 0.13, rubber, 1);
          panel(0, 0.76, 0.53, 0.185, side > 0 ? amber : pearl, 1);
          if (side < 0 || !heritage) {
            panel(0, 1.8, 2.12, 1.07, black, 1);
            panel(0, 1.82, 2, 0.9, glass, 2);
            panel(0, 1.82, 0.061, 0.97, black, 3);
            panel(0, 2.2, 1.98, 0.082, amber, 3);
            for (let i = 0; i < 3; i++) panel(0, 0.98 + i * 0.106, 1.4, 0.05, rubber, 1);
          } else {
            panel(-0.52, 1.49, 0.87, 1.64, black, 1);
            panel(-0.81, 1.45, 0.055, 1.72, amber, 2);
            for (let j = 0; j < 3; j++)
              panel(-0.48, 0.74 + j * 0.16, 0.69 - j * 0.09, 0.061, chrome, 2);
            panel(0.5, 1.85, 0.73, 0.81, glass, 1);
          }
          // Upper and lower strokes of a route blind, reading 24 or 148.
          const glyphs = heritage ? [0x5b, 0x66] : [0x06, 0x66, 0x7f];
          for (const [j, mask] of glyphs.entries()) {
            const cx = (j - (glyphs.length - 1) / 2) * 0.222;
            for (let n = 0; n < 7; n++) {
              if (!(mask & (1 << n))) continue;
              const row = [0, 3, 6].includes(n);
              const x = row ? 0 : n < 3 ? 0.074 : -0.074;
              const y = [0.146, 0.073, -0.073, -0.146, -0.073, 0.073, 0][n]!;
              panel(cx + x, 2.56 + y, row ? 0.18 : 0.046, row ? 0.046 : 0.15, headlamp, 2);
            }
          }
          for (const x of [-1, 1]) {
            round(x, 0.84, end + side * 0.1, 0.104, side > 0 ? tail : headlamp);
            round(x, 1.08, end + side * 0.1, 0.063, amber);
            panel(x, 3.97, 0.1, 0.075, amber, 1);
          }
        }
      } else {
        // The cab's high roof light, radiator slats and paired round lenses.
        box(g, 0, 1.75, -0.32, 0.56, 0.24, 0.31, black);
        plate(0, 1.75, -0.49, 0.47, 0.146, amber);
        plate(0, 1.36, -1.128, 1.41, 0.46, glass);
        plate(0, 1.36, -1.157, 0.057, 0.46, rubber);
        plate(0, 0.74, -rear - 0.018, 0.78, 0.62, chrome);
        plate(0, 0.74, -rear - 0.056, 0.706, 0.546, rubber);
        for (let i = -4; i <= 4; i++) plate(i * 0.073, 0.74, -rear - 0.088, 0.025, 0.49, chrome);
        for (const side of [-1, 1]) {
          plate(0, 0.385, side * (rear + 0.057), 1.76, 0.135, chrome);
          plate(0, 0.385, side * (rear + 0.092), 0.57, 0.159, side > 0 ? amber : pearl);
          round(side * 0.61, 0.76, -rear - 0.023, 0.184, chrome);
          round(side * 0.61, 0.76, -rear - 0.077, 0.142, headlamp);
          round(side * 0.792, 0.551, -rear - 0.073, 0.063, amber);
          plate(side * 0.73, 0.775, rear + 0.041, 0.155, 0.424, tail);
        }
      }
      const solid: BufferGeometry[] = [],
        panels: BufferGeometry[] = [];
      for (const child of g.children) {
        const part = child as Mesh<BufferGeometry, MeshBasicMaterial>;
        part.updateMatrix();
        const geometry = part.geometry.clone().applyMatrix4(part.matrix);
        if (part.material === skin) panels.push(geometry);
        else {
          const count = geometry.getAttribute('position').count;
          const colors = new Float32Array(count * 3);
          for (let i = 0; i < count; i++) part.material.color.toArray(colors, 3 * i);
          geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
          solid.push(geometry);
        }
      }
      const patch = new PlaneGeometry(width * 1.46, length * 1.16)
        .rotateX(-Math.PI / 2)
        .translate(0, 0.016, 0);
      const layers = [
        new InstancedMesh(mergeGeometries(solid), body, 6),
        new InstancedMesh(mergeGeometries(panels), skin, 6),
        new InstancedMesh(patch, shade, 6),
      ];
      for (const piece of [...solid, ...panels]) piece.dispose();
      for (const layer of layers) {
        layer.frustumCulled = false;
        this.geometries.push(layer.geometry);
        this.batches.push(layer);
        this.root.add(layer);
      }
      variants.push(layers);
    }
    for (let track = 0; track < 3; track++) {
      for (let j = 0; j < 6; j++) {
        const bus = (j + track) % 3 === 0;
        this.traffic.push({
          layers: variants[(bus ? 0 : 2) + (j % 2)]!,
          lane: [-5.7, 3.7, 7][track]!,
          speed: [6.0, -8.5, -5.4][track]!,
          offset: j * 65 + track * 13 + 18,
          bus,
        });
      }
    }
    // The observation wheel stands over its two raking legs at County Hall.
    // Each sector has a pair of crossed cables and the two diagonals
    // between the rim chords. Reuse one geometry for all 32 sectors.
    const rod = (a: Vector3, b: Vector3, radius: number) => {
      const mid = a.clone().lerp(b, 0.5);
      const axis = b.clone().sub(a);
      return new CylinderGeometry(radius, radius, axis.length(), 4)
        .applyQuaternion(
          new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), axis.normalize()),
        )
        .translate(mid.x, mid.y, mid.z);
    };
    const span = Math.PI / 16;
    const ribs: BufferGeometry[] = [];
    for (const side of [-1, 1]) {
      ribs.push(rod(new Vector3(0, 0, side * 3.1), new Vector3(0, 55, -side * 1.5), 0.119));
      ribs.push(
        rod(
          new Vector3(0, 55, side * 1.5),
          new Vector3(55 * Math.sin(span), 55 * Math.cos(span), -side * 1.5),
          0.295,
        ),
      );
    }
    const spoke = mergeGeometries(ribs);
    for (const part of ribs) part.dispose();
    const hoop = new TorusGeometry(55, 0.72, 6, 96),
      axle = new CylinderGeometry(3.2, 3.2, 9, 16).rotateX(Math.PI / 2);
    this.geometries.push(hoop, spoke, axle);
    this.eye.position.set(-79, 67, 687);
    this.eye.rotation.y = Math.PI / 2;
    this.eye.add(new Mesh(axle, pearl));
    this.root.add(this.eye);
    const rim = material(0x7165ff);
    for (const z of [-1.5, 1.5]) {
      const ring = new Mesh(hoop, rim);
      ring.position.z = z;
      this.eye.add(ring);
    }
    const spokes = new InstancedMesh(spoke, material(0xacbcff), 32);
    this.eye.add(spokes);
    this.spokes = spokes;
    for (let i = 0; i < 32; i++) spokes.setMatrixAt(i, new Matrix4().makeRotationZ(i * span));
    const pod = new SphereGeometry(1, 16, 10);
    const position = pod.getAttribute('position');
    const colours = new Float32Array(position.count * 3);
    for (let j = 0; j < position.count; j++) {
      const y = Math.abs(position.getY(j));
      const frame = y > 0.56 || Math.abs(position.getX(j)) < 0.08;
      const pane = y < 0.09 ? rim : glass;
      (frame ? pearl : pane).color.toArray(colours, 3 * j);
    }
    pod.setAttribute('color', new Float32BufferAttribute(colours, 3));
    this.geometries.push(pod);
    this.capsules = new InstancedMesh(pod, body, 32);
    this.capsules.frustumCulled = false;
    this.root.add(this.capsules);
    this.update(0, 0);
  }
  update(metres: number, t: number) {
    this.time.value = t;
    for (const batch of this.batches) batch.count = 0;
    for (const [i, car] of this.traffic.entries()) {
      // Each vehicle keeps its phase. Reuse it only after it is behind the visibility window.
      const phase = car.offset + car.speed * t;
      const d = phase + 390 * Math.floor((metres - phase + 195) / 390);
      if (d < -65 || d > 6500 || Math.abs(d - metres) >= 178) continue;
      const p = this.course.pavedPlace(
        d,
        car.lane + (car.bus ? 0 : 0.18 * Math.sin(t * 0.28 + i)),
        this.point,
      );
      this.vehicle.position.set(p.x, p.y + (car.lane < 0 ? 0.011 : 0.006), p.z);
      this.vehicle.rotation.set(
        car.speed < 0 ? -p.pitch : p.pitch,
        p.heading + (car.speed < 0 ? Math.PI : 0),
        0,
        'YXZ',
      );
      this.vehicle.updateMatrix();
      for (const layer of car.layers) layer.setMatrixAt(layer.count++, this.vehicle.matrix);
      if (car.bus) this.poses.busTravel = d;
      else this.poses.cabTravel = d;
    }
    for (const batch of this.batches) {
      batch.visible = batch.count > 0;
      if (batch.visible) batch.instanceMatrix.needsUpdate = true;
    }
    this.eye.rotation.z = t * 0.027;
    for (let j = 0; j < 32; j++) {
      const a = (j * Math.PI) / 16 + this.eye.rotation.z;
      this.translation.set(-79, 67 + 55 * Math.sin(a), 687 - 55 * Math.cos(a));
      this.capsules.setMatrixAt(
        j,
        this.capsuleMatrix.compose(this.translation, this.upright, this.capsuleSize),
      );
    }
    this.capsules.instanceMatrix.needsUpdate = true;
    this.poses.wheelAngle = this.eye.rotation.z;
  }
  frameView(metres: number, camera: Vector3, ahead: CoursePlace, reducedMotion: boolean) {
    gradeView(this.course, metres, camera, ahead, reducedMotion, views, this.point, this.target);
  }
  report() {
    return this.poses;
  }
  dispose() {
    this.root.clear();
    this.capsules.dispose();
    this.spokes.dispose();
    for (const batch of this.batches) batch.dispose();
    for (const item of [
      ...this.geometries,
      ...this.maps,
      ...this.paint,
      ...Object.values(this.materials),
    ])
      item.dispose();
  }
}
