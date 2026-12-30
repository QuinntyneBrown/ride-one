import { aimAtLandmark } from './road-view';
import {
  AdditiveBlending,
  BoxGeometry,
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  Object3D,
  RepeatWrapping,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
  type Texture,
} from 'three/webgpu';
import {
  color,
  mix,
  positionWorld,
  sin,
  smoothstep,
  texture,
  uniform,
  uv,
  cameraPosition,
  normalView,
  materialOpacity,
} from 'three/tsl';
import type { Course, CoursePlace } from './course';

const views = [
  [120, 197, 93, -11],
  [2360, 2460, 95, 15],
  [4580, 6590, 0, 34],
  [6770, 6850, -9, 13],
  [9230, 6780, 0, 24],
  [12130, 12185, 46, 10],
] as const;
const colours = [0xffab32, 0xff335e, 0xffdf8a, 0x61ceff, 0xff70be];
const scratch = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
const rays = 79,
  shells = 12,
  falls = 840;

export class PortJackson {
  readonly root = new Group();
  readonly materials = {
    CircularQuay: new MeshBasicNodeMaterial({
      side: DoubleSide,
      fog: false,
      transparent: true,
      depthWrite: false,
    }),
    BennelongSails: new MeshBasicMaterial({ side: DoubleSide, vertexColors: true, fog: false }),
    LunaGate: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.4 }),
    HarbourGranite: new MeshBasicMaterial({
      side: DoubleSide,
      vertexColors: true,
      color: 0xffcd72,
    }),
    PortJackson: new MeshBasicNodeMaterial({ side: DoubleSide }),
    BradfieldDeck: new MeshBasicNodeMaterial({ side: DoubleSide }),
  };
  private readonly time = uniform(0);
  private readonly box = new BoxGeometry();
  private readonly sphere = new SphereGeometry(1, 10, 7);
  private readonly glow = new MeshBasicMaterial({
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
  private readonly lights = new InstancedMesh(this.box, this.glow, shells * rays * 2 + falls);
  private readonly archPaint = new MeshBasicMaterial({ color: 0xb18367 });
  private readonly archLights = new InstancedMesh(this.box, this.archPaint, 112);
  private readonly stamp = new Object3D();
  private readonly point = scratch();
  private readonly target = scratch();
  private readonly ferry = new Group();
  private readonly paint = new MeshBasicMaterial();
  private readonly hullParts = new InstancedMesh(this.box, this.paint, 192);
  private readonly smoke: Mesh<SphereGeometry, MeshBasicNodeMaterial>[] = [];
  private readonly centres: CoursePlace[] = [];
  private readonly drops: CoursePlace[] = [];
  private readonly direction = new Vector3();
  private readonly up = new Vector3(0, 1, 0);
  private readonly poses = {
    quayFerry: null as number | null,
    burstRadius: null as number | null,
    cascadeFall: null as number | null,
  };
  static async load(course: Course) {
    const loader = new TextureLoader();
    const results = await Promise.allSettled(
      ['sydneyharbour-quay', 'sydneyharbour-luna', 'sydneyharbour-granite', 'galibier-tarmac'].map(
        (n) => loader.loadAsync('courses/' + n + '.webp'),
      ),
    );
    const maps = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const error = results.find((r) => r.status === 'rejected');
    if (error) {
      for (const map of maps) map.dispose();
      throw error.reason;
    }
    return new PortJackson(course, maps);
  }
  private constructor(
    private readonly course: Course,
    private readonly maps: Texture[],
  ) {
    for (const map of maps) {
      map.flipY = false;
      map.colorSpace = SRGBColorSpace;
    }

    this.materials.CircularQuay.colorNode = texture(maps[0]!, uv()).rgb;
    this.materials.CircularQuay.opacityNode = smoothstep(0.015, 0.255, uv().y);
    this.materials.LunaGate.map = maps[1]!;
    this.materials.HarbourGranite.map = maps[2]!;
    const road = maps[3]!;
    road.wrapS = road.wrapT = RepeatWrapping;
    const x = positionWorld.x,
      z = positionWorld.z,
      t = this.time;
    const pools = smoothstep(0.37, 1, sin(x.mul(0.157).add(z.mul(0.138))));
    this.materials.BradfieldDeck.colorNode = texture(road, positionWorld.xz.mul(0.16)).rgb.mul(
      mix(color(0x586682), color(0x998879), pools),
    );

    // Light breaks into short wind ripples across the line of sight.
    // Keep the bright bands vertical in either direction around the inlet.
    const sight = positionWorld.xz.sub(cameraPosition.xz);
    const bearing = sight.normalize();
    const distance = sight.length();
    const broad = sin(x.mul(0.213).add(z.mul(0.164)).add(t.mul(0.43)));
    const chop = sin(x.mul(0.91).sub(z.mul(0.64)).add(t.mul(0.82)).add(broad.mul(2.1)));
    const wave = sin(
      distance
        .mul(1.4)
        .add(sin(x.mul(0.45)).mul(1.9))
        .add(chop.mul(1.18))
        .add(t.mul(1.94))
        .add(broad.mul(2.9)),
    );
    const column = bearing.x.mul(52).sub(bearing.y.mul(85)).add(chop.mul(0.52));
    const flicker = smoothstep(-0.4, 0.97, wave.add(chop.mul(0.44)));
    const streak = smoothstep(0.62, 1.23, sin(column).add(sin(column.mul(2.7)).mul(0.52)));
    const night = mix(
      color(0x060d1d),
      color(0x183152),
      chop.mul(0.26).add(wave.mul(0.13)).add(0.42),
    );
    const quay = mix(color(0xffaa49), color(0x74b6ff), sin(column.mul(0.34)).mul(0.5).add(0.5));
    const bridge = course.place(6731.5);
    const bank = smoothstep(0, 1, sin(x.sub(bridge.x).mul(0.032).add(chop.mul(0.38))));
    const distanceToArch = x.sub(bridge.x).abs();
    const zone = smoothstep(245, 490, distanceToArch).oneMinus();
    const stage = mix(color(0xff4367), color(0xffb434), sin(t.mul(1.3)).mul(0.5).add(0.5));
    this.materials.PortJackson.colorNode = night
      .add(quay.mul(flicker).mul(streak).mul(0.17))
      .add(stage.mul(zone).mul(bank).mul(flicker.mul(0.21).add(0.017)));

    for (let i = 0; i < shells; i++) {
      const near = i < 4;
      const lane = (i % 2 ? 1 : -1) * (near ? 21 + i * 5 : 42 + (i % 3) * 16);
      this.centres.push(course.place(near ? 6852 + i * 34 : 6509 + (i - 4) * 63, lane));
      const puff = new Mesh(
        this.sphere,
        new MeshBasicNodeMaterial({
          color: colours[i % colours.length]!,
          transparent: true,
          opacity: 0.09,
          depthWrite: false,
          blending: AdditiveBlending,
        }),
      );
      puff.material.opacityNode = materialOpacity.mul(smoothstep(0.12, 1, normalView.z));
      this.smoke.push(puff);
      this.root.add(puff);
      for (let j = 0; j < rays * 2; j++) {
        const tint = new Color(j % 7 === 1 ? 0xfff0c5 : colours[i % colours.length]!);
        this.lights.setColorAt(i * rays * 2 + j, tint.multiplyScalar(j % 2 ? 0.46 : 1.36));
      }
    }
    for (let j = 0; j < falls; j++) {
      this.drops.push(course.place(6521 + (j % 420), j < 420 ? -23.6 : 23.6));
      this.lights.setColorAt(shells * rays * 2 + j, new Color(j % 4 ? 0xffae19 : 0xffdc75));
    }
    // The LED outlines follow both chords of the same 28 panels as the bake.
    for (let segment = 0; segment < 28; segment++) {
      const f = segment / 28,
        next = (segment + 1) / 28;
      for (const [i, offset] of [-16.19, 16.19, -16.19, 16.19].entries()) {
        const upper = i < 2;
        const a = course.place(6480 + 503 * f, offset),
          b = course.place(6480 + 503 * next, offset);
        const lift = (u: number) => (upper ? 16 + 248 * u * (1 - u) : -41 + 404 * u * (1 - u));
        a.y += lift(f);
        b.y += lift(next);
        this.direction.set(b.x - a.x, b.y - a.y, b.z - a.z);
        this.stamp.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
        this.stamp.scale.set(0.65, this.direction.length(), 0.65);
        this.stamp.quaternion.setFromUnitVectors(this.up, this.direction.normalize());
        this.stamp.updateMatrix();
        this.archLights.setMatrixAt(segment * 4 + i, this.stamp.matrix);
      }
    }
    this.lights.frustumCulled = false;
    this.root.add(this.lights, this.archLights, this.ferry);
    this.hull();
    this.update(0, 0);
  }

  /** Two mirrored ends, each with its own bridge, lights and upper rail.
   * The entire moving assembly is a single instanced draw. */
  private hull() {
    let index = 0;
    const part = (x: number, y: number, z: number, w: number, h: number, d: number, c: number) => {
      this.stamp.position.set(x, y, z);
      this.stamp.scale.set(w, h, d);
      this.stamp.updateMatrix();
      this.hullParts.setMatrixAt(index, this.stamp.matrix);
      this.hullParts.setColorAt(index++, new Color(c));
    };
    const green = 0x12614c,
      yellow = 0xffb934,
      cream = 0xffe4a6,
      windows = 0x203449;
    this.stamp.quaternion.identity();
    part(0, 1.21, 0, 11.7, 2.72, 52, green);
    part(0, 4.53, 0, 11.57, 4.1, 51, yellow);
    for (const s of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        part(0, 1.82, (27 + j * 2.18) * s, 11.34 - j * 1.91, 3.81, 2.3, green);
        part(0, 4, (27 + j * 2.18) * s, 11.63 - j * 1.91, 0.67, 2.3, yellow);
      }
      {
        const z = 23 * s;
        part(0, 8.94, z, 8.12, 3.6, 6.22, yellow);
        part(0, 10, z, 8.23, 1.27, 6.3, windows);
        part(0, 11, z, 9.68, 0.41, 7.41, cream);
        part(0, 13, z, 0.21, 4, 0.24, cream);
        for (let i = -3; i <= 3; i++)
          part(i * 1.16, 10, z + Math.sign(z) * 3.2, 0.125, 1.3, 0.13, cream);
        part(0, 11.38, z + Math.sign(z) * 3, 0.7, 0.29, 0.72, 0xfffff9);
      }
      for (const y of [3.99, 6.68]) {
        part(0, y - 1.25, 0, 12.18, 0.4, 56, yellow);
        part(s * 5.79, y, 0, 0.19, 1.71, 49.1, windows);
        for (let j = -10; j <= 10; j++) {
          part(s * 5.94, y, j * 2.3, 0.17, 1.86, 0.18, cream);
          if (j % 4 === 0) part(s * 5.98, y + 0.44, j * 2.3 + 1, 0.14, 0.63, 1.68, 0xffdb94);
        }
      }
      part(0, 9.4, s * 7, 2.54, 4.6, 3.34, green);
      part(0, 11.56, s * 7, 2.72, 0.61, 3.49, 0x283442);
    }
    part(0, 7.82, 0, 12.5, 0.54, 55, cream);
    this.hullParts.count = index;
    this.ferry.add(this.hullParts);
  }
  update(metres: number, t: number) {
    this.time.value = t;
    this.ferry.visible = metres < 720;
    if (this.ferry.visible) {
      const p = this.course.place(201 + 13 * Math.sin(t * 0.15), 114, this.point);
      this.ferry.position.set(p.x, -3.8 + 0.16 * Math.sin(t), p.z);
      this.ferry.rotation.y = p.heading + 0.59;
    }
    this.poses.quayFerry = this.ferry.visible ? this.ferry.position.x : null;
    const show = metres > 4050 && metres < 10400;
    this.lights.visible = show;
    this.archLights.visible = show;
    if (show)
      this.archPaint.color.setHSL(
        0.55 + 0.092 * (1 + Math.sin(t * 1.3)),
        0.63,
        0.63 + 0.13 * Math.sin(t * 2.2),
      );
    for (const puff of this.smoke) puff.visible = show;
    this.poses.burstRadius = null;
    this.poses.cascadeFall = null;
    if (!show) return;
    for (let i = 0; i < shells; i++) {
      const centre = this.centres[i]!,
        phase = (t * 0.25 + i * 0.371 + 0.16) % 1,
        radius = (1 - Math.exp(-2.6 * phase)) * (i < 4 ? 22 + i * 5 : 38 + (i % 5) * 7);
      const cy = centre.y + (i < 4 ? 31 + i * 11 : 86 + (i % 4) * 17);
      const puff = this.smoke[i]!;
      puff.position.set(centre.x + phase * 13, cy + 2 + phase * 7, centre.z);
      puff.scale.setScalar(radius * 1.42);
      puff.material.opacity = 0.24 * (1 - phase) * (1 - phase);
      if (i === 0) this.poses.burstRadius = radius;
      for (let j = 0; j < rays; j++) {
        const dy = 1 - (2 * (j + 0.5)) / rays,
          rad = Math.sqrt(1 - dy * dy),
          a = j * 2.39996 + i;
        const x = rad * Math.cos(a),
          z = rad * Math.sin(a);
        this.direction.set(x, dy - phase * 0.35, z).normalize();
        this.stamp.quaternion.setFromUnitVectors(this.up, this.direction);
        for (let trail = 0; trail < 2; trail++) {
          const r = radius * (1 - trail * 0.22) * (1 + 0.09 * Math.sin(j * 31));
          this.stamp.position.set(
            centre.x + x * r,
            cy + dy * r - (i < 4 ? 9 : 21) * phase * phase * (1 - trail * 0.4),
            centre.z + z * r,
          );
          const w = (0.29 + 0.93 * (1 - phase)) * (i < 4 ? 0.74 : 1.43);
          this.stamp.scale.set(
            w,
            Math.max(0.12, radius * 0.31 * (1 - phase) * (1 - trail * 0.45)),
            w,
          );
          this.stamp.updateMatrix();
          this.lights.setMatrixAt(i * rays * 2 + j * 2 + trail, this.stamp.matrix);
        }
      }
    }
    this.stamp.quaternion.identity();
    for (let j = 0; j < falls; j++) {
      const p = this.drops[j]!,
        f = (t * 0.67 + j * 0.618 + 0.5) % 1;
      this.stamp.position.set(p.x, p.y - 1 - f * f * (p.y + 1), p.z);
      this.stamp.scale.set(0.83, 5.9 + 3.1 * f, 0.55);
      this.stamp.updateMatrix();
      this.lights.setMatrixAt(shells * rays * 2 + j, this.stamp.matrix);
      if (j === 0) this.poses.cascadeFall = this.stamp.position.y;
    }
    this.lights.instanceMatrix.needsUpdate = true;
  }
  frameView(metres: number, camera: Vector3, ahead: CoursePlace) {
    for (const [at, to, lane, lift] of views) {
      const gap = Math.abs(at - metres);
      if (gap > 50) continue;
      const r = this.course.place(metres, 0, this.point),
        p = this.course.place(to, lane, this.target);
      const u = Math.min(1, (50 - gap) / 36);
      const w = u * u * (3 - 2 * u);
      const back = at === 120 ? 10.3 : 4.8;
      const height = at === 120 ? 5.65 : at === 9230 ? 4.9 : 2.7;
      aimAtLandmark(camera, ahead, r, p, w, lift, height, back, 18.8);
    }
  }
  report() {
    return this.poses;
  }
  dispose() {
    this.root.clear();
    this.hullParts.dispose();
    this.lights.dispose();
    this.archLights.dispose();
    this.archPaint.dispose();
    for (const p of this.smoke) p.material.dispose();
    for (const item of [
      this.glow,
      this.box,
      this.sphere,
      this.paint,
      ...Object.values(this.materials),
      ...this.maps,
    ])
      item.dispose();
  }
}
