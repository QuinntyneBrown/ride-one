import { aimAtLandmark } from './road-view';
import type { Texture, Vector3 } from 'three/webgpu';
import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  PlaneGeometry,
  RepeatWrapping,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
} from 'three/webgpu';
import { color, mix, positionWorld, sin, smoothstep, texture, uniform, uv } from 'three/tsl';
import { canvasTexture } from './world-kit';
import { streetcar, TrailRunner, lettering, islandFerry } from './quay-actors';
import { cnTower } from './cn-tower';
import type { Course, CoursePlace } from './course';
const place = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
const views = [
  [140, 297, -8, 12],
  [2630, 2668, -13, 2.91],
  [4910, 4936, 9.5, 2.87],
  [7050, 7068, 13.1, 3.07],
  [9880, 9916, 42, 4.82],
  [12810, 12827, 14.8, 2.83],
] as const;
function grains() {
  const c = document.createElement('canvas');
  c.width = c.height = 384;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#98938c';
  ctx.fillRect(0, 0, 384, 384);
  let seed = 423;
  const r = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let j = 0; j < 46000; j++) {
    ctx.globalAlpha = r() * 0.5;
    ctx.fillStyle = j % 2 ? '#dedbd4' : '#514a44';
    ctx.fillRect(r() * 384, r() * 384, r() * 2.6 + 0.3, r() * 1.7 + 0.3);
  }
  const m = new CanvasTexture(c);
  m.wrapS = m.wrapT = RepeatWrapping;
  m.colorSpace = SRGBColorSpace;
  return m;
}
export class TorontoHarbourfront {
  readonly root = new Group();
  readonly materials: Record<string, MeshBasicMaterial | MeshBasicNodeMaterial>;
  private readonly geometries = new Set<BufferGeometry>();
  private readonly paints: MeshBasicMaterial[] = [];
  private readonly clock = uniform(0);
  private readonly skyline = new Group();
  private readonly tram = streetcar();
  private readonly boat = islandFerry();
  private readonly ferry = this.boat.root;
  private readonly runner = new TrailRunner();
  private readonly runnerShadow = new Group();
  private readonly sailboats: Group[] = [];
  private readonly point = place();
  private readonly target = place();
  private readonly jets: InstancedMesh;
  private readonly spray = new Matrix4();
  private readonly poses = {
    jetHeight: null as number | null,
    streetcarPosition: null as number | null,
    ferryCrossing: null as number | null,
    runnerStride: null as number | null,
    runnerKnee: null as number | null,
  };
  static async load(course: Course) {
    const loader = new TextureLoader();
    const res = await Promise.allSettled(
      ['condos', 'lakesky', 'shoretrees', 'trail-users', 'mark', 'stone', 'beach-sand'].map((n) =>
        loader.loadAsync('courses/toronto-' + n + '.webp'),
      ),
    );
    const maps = res.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const err = res.find((r) => r.status === 'rejected');
    if (err) {
      for (const m of maps) m.dispose();
      throw err.reason;
    }
    return new TorontoHarbourfront(course, maps);
  }
  private constructor(
    private readonly course: Course,
    private readonly maps: Texture[],
  ) {
    for (const map of maps) {
      map.flipY = false;
      map.colorSpace = SRGBColorSpace;
      map.anisotropy = 4;
    }
    const [condos, sky, tree, people, mark, slabs, sand] = maps;
    const grit = grains();
    maps.push(grit);
    const stone = texture(grit, positionWorld.xz.mul(0.5)).rgb;
    const paving = (tone: number) => {
      const m = new MeshBasicNodeMaterial({ side: DoubleSide });
      m.colorNode = stone.mul(color(tone)).mul(2.16);
      return m;
    };
    const water = new MeshBasicNodeMaterial({ side: DoubleSide });
    const x = positionWorld.x,
      z = positionWorld.z,
      t = this.clock;
    const crest = sin(x.mul(0.74).add(z.mul(2.73)).add(t.mul(0.83)))
      .add(sin(z.mul(1.43).sub(t.mul(0.62))))
      .add(sin(x.mul(1.21).sub(z.mul(0.69)).add(t.mul(0.48))));
    water.colorNode = mix(color(0x123d55), color(0x477d91), crest.mul(0.15).add(0.53)).add(
      color(0xe5edf0)
        .mul(smoothstep(2.61, 2.99, crest))
        .mul(0.73),
    );
    const tile = (map: Texture, scale: number) => {
      map.wrapS = map.wrapT = RepeatWrapping;
      const material = new MeshBasicNodeMaterial({ side: DoubleSide });
      material.colorNode = texture(map, positionWorld.xz.mul(scale)).rgb;
      return material;
    };
    // Light maple leaves in pale rose and grey granite setts. Mipmaps keep the small
    // joints from shimmering as the long promenade recedes into the distance.
    const setts = canvasTexture(512, 512, (g) => {
      g.fillStyle = '#8f817b';
      g.fillRect(0, 0, 512, 512);
      const leaf = new Path2D(
        'M 245 432 L 250 353 L 149 366 L 164 335 L 68 262 L 96 249 L 76 183 L 140 201 L 152 169 L 208 235 L 176 111 L 220 134 L 256 61 L 292 134 L 336 111 L 304 235 L 360 169 L 372 201 L 436 183 L 416 249 L 444 262 L 348 335 L 363 366 L 262 353 L 267 432 Z',
      );
      for (let y = 0; y < 512; y += 12)
        for (let col = -1; col <= 22; col++) {
          const x = col * 24 + (y % 24);
          const i = Math.floor(4 * Math.abs(Math.sin(17 * x + 83 * y))) % 4;
          g.fillStyle = g.isPointInPath(leaf, x + 12, y + 6)
            ? '#dfd9cc'
            : ['#c4b4a9', '#bda49a', '#d1baab', '#c6a897'][i]!;
          g.fillRect(x + 0.42, y + 0.38, 23.2, 11.2);
        }
    });
    maps.push(setts);
    const granite = new MeshBasicNodeMaterial({ side: DoubleSide });
    setts.wrapS = setts.wrapT = RepeatWrapping;
    slabs!.wrapS = slabs!.wrapT = RepeatWrapping;
    granite.colorNode = texture(setts, positionWorld.xz.mul(1 / 6)).rgb.mul(
      texture(slabs!, positionWorld.xz.mul(0.07)).rgb.mul(0.45).add(0.65),
    );
    const heaven = new MeshBasicNodeMaterial({ side: DoubleSide, fog: false });
    heaven.colorNode = mix(
      texture(sky!, uv()).rgb,
      color(0x144abe),
      smoothstep(0.8, 1, uv().y.oneMinus()),
    );
    const steel = canvasTexture(256, 48, (g) => {
      g.fillStyle = '#d00a18';
      g.fillRect(0, 0, 256, 48);
      g.fillStyle = '#ad0711';
      for (let x = 0; x < 256; x += 6) g.fillRect(x, 0, 2, 48);
    });
    const furniture = canvasTexture(128, 128, (g) => {
      for (let row = 0; row < 2; row++) {
        const wash = g.createLinearGradient(0, 0, 128, 0);
        wash.addColorStop(0, row ? '#ffe21e' : '#ff9ad5');
        wash.addColorStop(0.43, row ? '#e68e00' : '#ff6dab');
        wash.addColorStop(1, row ? '#e68e00' : '#fe8fc1');
        g.fillStyle = wash;
        g.fillRect(0, row * 64, 128, 64);
        g.fillStyle = '#ffffff32';
        g.fillRect(0, row * 64 + 12, 128, 6);
      }
    });
    furniture.flipY = false;
    const parasols = new MeshBasicMaterial({ map: furniture, side: DoubleSide });
    maps.push(steel, furniture);
    this.materials = {
      WaveTimber: new MeshBasicMaterial({ map: steel, side: DoubleSide }),
      TrailPaving: paving(0xab594e),
      QuayGranite: granite,
      QuayRoad: paving(0x79777a),
      BeachSand: tile(sand!, 0.35),
      BeachFurniture: parasols,
      HarbourWater: water,
      QuayCondos: new MeshBasicMaterial({ map: condos, side: DoubleSide }),
      IslandHorizon: heaven,
      TrailVisitors: new MeshBasicMaterial({ map: people, side: DoubleSide, alphaTest: 0.46 }),
      MapleTrees: new MeshBasicMaterial({ map: tree, side: DoubleSide, alphaTest: 0.49 }),
      TrailMarkings: new MeshBasicMaterial({ map: mark, side: DoubleSide, alphaTest: 0.42 }),
    };
    const paint = (hex: number) => {
      const m = new MeshBasicMaterial({ color: hex, side: DoubleSide });
      this.paints.push(m);
      return m;
    };
    // A single repeated mesh for the 27 independently pulsing fountain jets.
    const nozzle = new CylinderGeometry(0.073, 0.033, 1, 7).translate(0, 0.5, 0);
    this.geometries.add(nozzle);
    const fountain = (this.jets = new InstancedMesh(nozzle, paint(0x92e8ff), 27));
    const plaza = course.place(12818, 7.38);
    fountain.position.set(plaza.x, plaza.y + 0.096, plaza.z);
    fountain.rotation.y = plaza.heading;
    this.root.add(fountain);
    const concrete = paint(0xc4bdb1),
      grey = paint(0xe0dcd0),
      glass = paint(0x18354b);
    const tower = cnTower(concrete, grey, glass);
    tower.position.set(0, 0, 0);
    tower.scale.y = 553 / 539;
    this.skyline.add(tower);
    for (const material of [concrete, grey, glass]) material.fog = false;
    this.root.add(this.skyline);
    tower.traverse((node) => {
      if (node instanceof Mesh) this.geometries.add(node.geometry);
    });
    const dome = new SphereGeometry(1, 48, 16, 0, 2 * Math.PI, 0, Math.PI / 2);
    const roof = new Mesh(dome, grey);

    roof.scale.set(128, 55, 101);
    roof.position.set(-121, 24, -177);
    this.skyline.add(roof);
    this.geometries.add(dome);
    const base = new CylinderGeometry(1, 1, 1, 48);
    const drum = new Mesh(base, concrete);
    drum.scale.set(130, 24, 104);
    drum.position.set(-121, 12, -177);
    this.skyline.add(drum);
    this.geometries.add(base);
    const unit = new BoxGeometry();
    this.geometries.add(unit);
    const box = (
      parent: Group,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      l: number,
      material: MeshBasicMaterial,
    ) => {
      const m = new Mesh(unit, material);
      m.scale.set(w, h, l);
      m.position.set(x, y, z);
      parent.add(m);
      return m;
    };
    const skylineGlass = paint(0x96aab4);
    const skylineShade = paint(0x80919d);
    for (let i = 0; i < 11; i++) {
      const x = -617 + i * 42;
      const h = 41 + Math.abs(Math.sin(i * 3.31)) * 106;
      box(
        this.skyline,
        124 + Math.sin(i * 38) * 72,
        h / 2,
        x,
        21 + (i % 4) * 6,
        h,
        26 + (i % 5) * 5,
        skylineGlass,
      );
      box(this.skyline, 112 + Math.sin(i * 38) * 72, h / 2, x - 8, 5, h, 5, skylineShade);
    }
    const shell = paint(0xc4483f),
      cream = paint(0xe8e3d7);
    this.ferry.scale.setScalar(1.19);
    this.root.add(this.tram, this.ferry);
    this.root.add(this.runner.root, this.runnerShadow);
    const shade = canvasTexture(64, 64, (g) => {
      const fade = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      fade.addColorStop(0, '#21141acc');
      fade.addColorStop(1, '#21141a00');
      g.fillStyle = fade;
      g.fillRect(0, 0, 64, 64);
    });
    const footfall = new Mesh(
      new PlaneGeometry(0.83, 1.15),
      new MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false }),
    );
    footfall.rotation.x = -Math.PI / 2;
    this.runnerShadow.add(footfall);
    const pier = lettering('PIER 6', 4.32, 1.12, '#b81621', '#fefaf0');
    const canopy = lettering('JACK LAYTON FERRY TERMINAL', 7.31, 0.71, '#16415e', '#f6eecc');
    const trail = lettering('QUEENS QUAY', 2.86, 0.64, '#16415e', '#f6eecc');
    const stop = lettering('509  Harbourfront', 3.95, 0.72, '#1e334c', '#fbf9ed');
    for (const [sign, d, lane, lift, angle] of [
      [pier, 9917.5, 10.75, 5.88, 0],
      [canopy, 9879.8, 17.2, 3.34, (Math.PI / 2) * -1],
      [trail, 151, 5, 2.11, -0.25],
      [stop, 2668, -10.51, 3.25, 0.42],
    ] as const) {
      const p = course.place(d, lane);
      sign.position.set(p.x, p.y + lift, p.z);
      sign.rotation.y = p.heading + angle;
      this.root.add(sign);
    }
    // Each actor owns geometry and colour resources. Register every joint once,
    // including the LED displays, with the course's common teardown.
    for (const item of [
      this.runner.root,
      this.runnerShadow,
      this.tram,
      this.ferry,
      trail,
      stop,
      pier,
      canopy,
    ])
      item.traverse((node) => {
        if (!(node instanceof Mesh)) return;
        this.geometries.add(node.geometry);
        this.paints.push(node.material);
        if (node.material.map) this.maps.push(node.material.map);
      });
    const sail = new BufferGeometry();
    sail.setAttribute(
      'position',
      new Float32BufferAttribute([0, 0, -0.5, 0, 6, 0, 0, 0.45, 2.9], 3),
    );
    this.geometries.add(sail);
    for (let i = 0; i < 9; i++) {
      const boat = new Group();
      box(boat, 0, 0.08, 0, 1.74, 0.68, 6.4, cream);
      box(boat, 0, 3, 0, 0.07, 6, 0.07, grey);
      boat.add(new Mesh(sail, i % 3 === 0 ? shell : cream));
      this.root.add(boat);
      this.sailboats.push(boat);
    }
    this.update(0, 0);
  }
  update(metres: number, t: number) {
    this.clock.value = t;
    this.jets.visible = Math.abs(metres - 12818) < 170;
    if (this.jets.visible) {
      for (let i = 0; i < 27; i++) {
        const ring = i < 9 ? 0 : 1,
          angle = (i * Math.PI) / (ring ? 9 : 4.5),
          radius = ring ? 1.83 : 0.77;
        const phase = t * 1.86 + angle * 2 + ring;
        const height = 0.16 + (0.55 + 0.45 * Math.sin(phase)) * (ring ? 0.98 : 1.57);
        this.spray.makeScale(1, height, 1);
        this.spray.setPosition(radius * Math.sin(angle), 0, radius * Math.cos(angle));
        this.jets.setMatrixAt(i, this.spray);
        if (i === 0) this.poses.jetHeight = height;
      }
      this.jets.instanceMatrix.needsUpdate = true;
    }
    // The skyline uses the same distant layer as Caribana. Its bearing stays fixed
    // in the world as the trail bends, while nearby condos and the rails pass freely.
    const eye = this.course.place(metres, 0, this.point);
    const skylineDistance = 1230 + 132 * Math.cos(metres / 4800);
    this.skyline.position.set(
      eye.x + skylineDistance,
      eye.y - 12,
      eye.z - 99 + 14 * Math.sin(metres / 3600),
    );

    this.tram.visible = Math.abs(metres - 2630) < 600;
    if (this.tram.visible) {
      // Reuse one car on the visible section of track. Cars always move
      // eastbound, with a constant interval between services.
      const omega = (2 * Math.PI) / 15;
      // Slow at the platform, then accelerate back to line speed.
      const service = 2647 + 6 * t - (5.5 * Math.sin(omega * t)) / omega;
      const d = service + 90 * Math.ceil((metres - 23 - service) / 90);
      const p = this.course.place(d, -13.82, this.point);
      this.tram.position.set(p.x, p.y + 0.069, p.z);
      this.tram.rotation.set(p.pitch, p.heading, 0, 'YXZ');
      this.poses.streetcarPosition = this.tram.position.x;
    }
    this.ferry.visible = Math.abs(metres - 9880) < 920;
    if (this.ferry.visible) {
      const q = this.course.place(
        9916 + 2.86 * Math.sin(t * 0.069),
        42 - 4.08 * Math.sin(t * 0.069),
        this.point,
      );
      this.ferry.position.set(q.x, q.y - 1.06 + 0.079 * Math.sin(t * 0.99), q.z);
      this.ferry.rotation.set(0, q.heading + 0.96, 0.01 * Math.sin(t * 0.7));
      // The double-ended boat reverses without turning around. The wake
      // shortens to zero at slack water and trails the new stern on departure.
      const speed = Math.cos(t * 0.069);
      const wake = this.boat.wake;
      wake.position.set(
        0,
        (q.y - 1.07 - this.ferry.position.y) / this.ferry.scale.y,
        Math.sign(speed) * 17,
      );
      wake.rotation.y = speed < 0 ? Math.PI : 0;
      wake.scale.z = Math.abs(speed);
      wake.visible = Math.abs(speed) > 0.02;
      this.poses.ferryCrossing = this.ferry.position.z;
    }
    this.runnerShadow.visible = this.runner.root.visible = metres < 480;
    if (this.runner.root.visible) {
      const travel = 3 * t,
        first = 150 + travel;
      const p = this.course.place(
        first + 90 * Math.ceil((metres - 16 - first) / 90),
        2.06,
        this.point,
      );
      this.poses.runnerKnee = this.runner.update(travel * 2.98);
      const runner = this.runner.root;
      runner.position.set(p.x, p.y + 0.012 + runner.position.y, p.z);
      runner.rotation.y = p.heading;
      this.runnerShadow.position.set(p.x, p.y + 0.018, p.z);
      this.runnerShadow.rotation.y = p.heading;
      this.poses.runnerStride = runner.position.y;
    }
    for (const [i, b] of this.sailboats.entries()) {
      const d = 325 + i * 1474;
      b.visible = Math.abs(metres - d) < 1700;
      if (b.visible) {
        const p = this.course.place(
          d + 13 * Math.sin(t * 0.037 + i),
          78 + (i % 3) * 45 + 7 * Math.sin(t * 0.041 + i),
          this.point,
        );
        b.position.set(p.x, p.y - 1 + 0.08 * Math.sin(t * 0.7 + i), p.z);
        b.rotation.set(0, p.heading + 0.43 + i * 0.97, 0.045 * Math.sin(t * 0.68 + i));
      }
    }
  }
  frameView(metres: number, camera: Vector3, ahead: CoursePlace) {
    for (const [at, to, lane, lift] of views) {
      const gap = Math.abs(at - metres);
      if (gap > 50) continue;
      const r = this.course.place(metres, 0, this.point),
        p = this.course.place(to, lane, this.target);
      const w = Math.min(1, (50 - gap) / 23);
      aimAtLandmark(camera, ahead, r, p, w, lift, at >= 4910 ? 3.3 : 2.35, 4.8, 18.8);
    }
  }
  report() {
    return this.poses;
  }
  dispose() {
    this.jets.dispose();
    this.root.clear();
    for (const item of new Set([
      ...this.geometries,
      ...this.paints,
      ...Object.values(this.materials),
      ...this.maps,
    ]))
      item.dispose();
  }
}
