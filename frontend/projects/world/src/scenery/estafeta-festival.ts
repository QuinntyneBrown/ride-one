import { roadView } from './road-view';
import { PamplonaModel } from './pamplona-model';
import { pamplonaSigns } from './pamplona-signs';
import { run, cheer, staff, drape } from './pamplona-people';
import {
  type BufferGeometry,
  CircleGeometry,
  DoubleSide,
  Group,
  Mesh,
  Color,
  InstancedMesh,
  Object3D,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  MirroredRepeatWrapping,
  PlaneGeometry,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import { positionWorld, sin, texture, uv, vertexColor } from 'three/tsl';
import type { Course, CoursePlace } from './course';
const point = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });

// Keep the camera moving through the landmarks, even at the right turn.
// Station, approach length, forward, right, eye, aim height and follow distance.
const views = [
  [83, 34, 20, 8.39, 2.49, 3.39, 7.79],
  [140, 23, 20, -5.8, 2.37, 4.02, 7.95],
  [1540, 92, 24, -7.93, 2.52, 4.59, 8.91],
  [5020, 84, 24, 3.31, 2.42, 4.37, 7.71],
  [7170, 95, 21, -6.1, 2.53, 4.32, 8.23],
  [8920, 83, 24, 0, 2.78, 3.11, 7.58],
  [9042, 41, 25, -9.3, 2.82, 4.26, 8.97],
] as const;
export class EstafetaFestival {
  readonly root = new Group();
  readonly materials = {
    EstafetaSetts: new MeshBasicNodeMaterial({ side: DoubleSide }),
    EstafetaHouses: new MeshBasicMaterial({ side: DoubleSide }),
    SanFerminCrowd: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.4 }),
    Ayuntamiento: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.42 }),
    CallePlaques: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.35 }),
  };
  private readonly geo = new Set<BufferGeometry>();
  private readonly paints = new Map<number, MeshBasicMaterial>();

  private readonly runners = Array.from({ length: 9 }, () => new PamplonaModel(18, 21, 0x201615));
  private readonly fabric = Array.from({ length: 5 }, () => new PamplonaModel(12, 0));
  private readonly fans = Array.from({ length: 8 }, () => new PamplonaModel(14, 21, 0x201615));
  private readonly attendants = Array.from(
    { length: 4 },
    () => new PamplonaModel(12, 21, 0x201615),
  );
  private readonly actors = [...this.runners, ...this.fabric, ...this.fans, ...this.attendants];
  private readonly scrapPaint = new MeshBasicMaterial({ side: DoubleSide });
  private readonly confetti = new InstancedMesh(
    new PlaneGeometry(0.147, 0.076),
    this.scrapPaint,
    83,
  );
  private readonly scrapPose = new Object3D();
  private readonly p = point();
  private readonly q = point();
  private readonly behind = point();
  private readonly readings = {
    runnerStride: null as number | null,
    paperSwing: null as number | null,
    waveAngle: null as number | null,
    arenaWave: null as number | null,
    flagRipple: null as number | null,
    scarfFold: null as number | null,
    confettiDrop: null as number | null,
  };
  static async load(course: Course) {
    const results = await Promise.allSettled(
      ['houses', 'hall', 'crowd', 'wet-setts', 'plaques'].map((k) =>
        new TextureLoader().loadAsync('courses/pamplona-' + k + '.webp'),
      ),
    );
    const images = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const failed = results.find((r) => r.status === 'rejected');
    if (failed) {
      for (const t of images) t.dispose();
      throw failed.reason;
    }
    return new EstafetaFestival(course, images);
  }
  private paint(c: number) {
    let m = this.paints.get(c);
    if (!m) {
      m = new MeshBasicMaterial({ color: c, side: DoubleSide });
      this.paints.set(c, m);
    }
    return m;
  }
  private constructor(
    private readonly course: Course,
    private readonly textures: Texture[],
  ) {
    for (const t of textures) {
      t.flipY = false;
      t.colorSpace = SRGBColorSpace;
    }
    const [houses, hall, crowd, wet, plaques] = textures;
    this.materials.EstafetaHouses.map = houses!;
    this.materials.Ayuntamiento.map = hall!;
    this.materials.SanFerminCrowd.map = crowd!;
    const signs = pamplonaSigns(plaques!);
    this.textures.push(signs);
    this.materials.CallePlaques.map = signs;
    wet!.wrapS = wet!.wrapT = MirroredRepeatWrapping;
    const glint = sin(positionWorld.x.mul(0.52).add(positionWorld.z.mul(0.61))).smoothstep(
      0.56,
      0.98,
    );
    this.materials.EstafetaSetts.colorNode = texture(wet!, uv())
      .rgb.mul(vertexColor().rgb.mul(1.22).add(0.255))
      .add(glint.mul(0.039));

    this.root.add(...this.actors, this.confetti);
    for (const [i, m] of this.attendants.entries()) {
      const d = [98, 107, 7177, 7185][i]!;
      staff(m, 1 + (i % 2));
      m.place(course, d, i < 2 ? -5.28 : 7.42, 0.038);
      m.rotation.y -= i < 2 ? 2.35 : -2.35;
    }
    for (const [i, m] of this.fabric.entries()) {
      if (i === 0) m.place(course, 5043, 1.43, 7.73);
      else m.place(course, 1578.56, -21 + (i - 2.5) * 1.36, 15.53);
    }
    for (const [i, m] of this.fans.entries()) {
      const corner = i < 4;
      const q = course.place(corner ? 3160 : 9046, 0, this.p);
      const a = corner ? 0 : -1.02 + (i - 4) * 0.143;
      const dx = corner ? 28.76 : 39.89 * Math.cos(a);
      const right = corner ? 4.86 + (i - 1.5) * 1.33 : 39.89 * Math.sin(a);
      m.position.set(
        q.x - dx * Math.sin(q.heading) + right * Math.cos(q.heading),
        q.y + (corner ? 5.04 : 2.36),
        q.z - dx * Math.cos(q.heading) - right * Math.sin(q.heading),
      );
      m.rotation.y = q.heading - Math.PI / 2 - a;
    }
    const scrap = new PlaneGeometry(0.117, 0.064);
    this.geo.add(scrap);
    this.geo.add(this.confetti.geometry);
    this.confetti.frustumCulled = false;
    const colour = new Color();
    for (let i = 0; i < this.confetti.count; i++)
      this.confetti.setColorAt(i, colour.setHex([0xda1322, 0xfff8ef, 0xf6cb6a][i % 3]!));
    const spill = new CircleGeometry(0.265, 11);
    this.geo.add(spill);
    for (const [i, station] of [83, 123, 1548, 3156, 3188, 5026, 7179, 8906].entries()) {
      const p = course.place(station, 1.54 * Math.sin(2.7 * i), this.p);
      const stain = new Mesh(spill, this.paint(0x603e48));
      stain.position.set(p.x, p.y + 0.069, p.z);
      stain.rotation.set(-Math.PI / 2, p.heading, 0, 'YXZ');
      stain.scale.set(0.71, 1.25, 1);
      this.root.add(stain);
      for (let j = 0; j < 9; j++) {
        const m = new Mesh(scrap, this.paint(j % 2 ? 0xa9474c : 0xc5bfa8));
        const q = course.place(station + (j % 3) * 0.65, (j - 4) * 0.58, this.q);
        m.position.set(q.x, q.y + 0.074, q.z);
        m.rotation.set(-Math.PI / 2, 0, j * 1.47);
        this.root.add(m);
      }
    }
  }
  update(metres: number, time: number) {
    const r = this.readings;
    // Anchor the stream to elapsed ride time. Recycle only behind the camera
    // or beyond the visible group, so overtaken runners never turn around.
    const travel = 3.03 * time + 7;
    const first = Math.floor((metres - 14 - travel) / 16);
    r.runnerStride = r.paperSwing = null;
    for (const [i, m] of this.runners.entries()) {
      const n = first + i,
        d = travel + 16 * n;
      m.visible = d >= 0 && d < 9008;
      if (!m.visible) continue;
      const lane = (n % 2 === 0 ? 1 : -1) * (3.16 + 0.17 * Math.sin(n));
      m.place(this.course, d, lane, 0.075, true);
      const phase = time * 9.13 + 2.07 * n;
      const paper = run(m, phase, Math.abs(n));
      if (d >= metres && r.runnerStride === null) {
        r.runnerStride = Math.sin(phase);
        r.paperSwing = paper;
      }
    }
    for (const [i, m] of this.attendants.entries())
      m.visible = Math.abs(metres - (i < 2 ? 104 : 7181)) < 142;
    r.scarfFold = r.flagRipple = r.waveAngle = r.arenaWave = null;
    for (const [i, m] of this.fabric.entries()) {
      m.visible = Math.abs(metres - (i ? 1580 : 5043)) < 161;
      if (!m.visible) continue;
      const angle = drape(m, time, i);
      if (i) r.flagRipple = angle;
      else r.scarfFold = angle;
    }
    for (const [i, m] of this.fans.entries()) {
      m.visible = Math.abs(metres - (i < 4 ? 3180 : 9038)) < (i < 4 ? 150 : 131);
      if (!m.visible) continue;
      const angle = cheer(m, time, i);
      if (i < 4) r.waveAngle = angle;
      else r.arenaWave = angle;
    }
    this.confetti.visible = Math.abs(metres - 7191) < 195;
    this.readings.confettiDrop = null;
    if (this.confetti.visible) {
      const m = this.scrapPose;
      for (let i = 0; i < this.confetti.count; i++) {
        const phase = (time * 0.19 + i * 0.119) % 1,
          p = this.course.place(
            7177 + (i % 11) * 2.31 + phase * 3,
            -2.9 + (i % 9) * 0.71 + 0.48 * Math.sin(time + i),
            this.p,
          );
        m.position.set(p.x, p.y + 0.15 + 5.47 * (1 - phase), p.z);
        m.rotation.set(time + i, time * 1.7 + i * 0.6, i + phase);
        m.updateMatrix();
        this.confetti.setMatrixAt(i, m.matrix);
        if (i === 0) this.readings.confettiDrop = m.position.y;
      }
      this.confetti.instanceMatrix.needsUpdate = true;
    }
  }
  sightline(
    metres: number,
    camera: Vector3,
    ahead: CoursePlace,
    reducedMotion: boolean,
    chaseDistance: number,
  ) {
    // At Mercaderes the default look-ahead is already round the corner
    // while the camera is still on the approach. Face the chord centred
    // on the bicycle in both modes so the rider stays clear of the HUD.
    const distance = Math.abs(metres - 3180);
    if (distance < 57) {
      const p = this.course.place(metres, 0, this.p);
      const back = this.course.place(metres - 11, 0, this.behind);
      const front = this.course.place(metres + 11, 0, this.q);
      const t = Math.min(1, (57 - distance) / 34);
      roadView(
        camera,
        ahead,
        p,
        p.x + front.x - back.x,
        p.z + front.z - back.z,
        t * t * (3 - 2 * t),
        reducedMotion ? 0 : 0.72,
        reducedMotion ? 14 * Math.sin(p.pitch) : 4.07,
        reducedMotion ? chaseDistance : 8.1,
        'alongside',
      );
      return;
    }
    if (reducedMotion) return;
    for (const [station, span, forward, right, eye, rise, follow] of views) {
      const delta = Math.abs(metres - station);
      if (delta >= span) continue;
      const p = this.course.place(metres, 0, this.p);
      const s = Math.sin(p.heading),
        c = Math.cos(p.heading);
      const t = Math.min(1, (span - delta) / (0.8 * span));
      roadView(
        camera,
        ahead,
        p,
        p.x - forward * s + right * c,
        p.z - forward * c - right * s,
        t * t * (3 - 2 * t),
        eye - 1.8,
        rise + 14 * Math.sin(p.pitch),
        follow,
        'alongside',
      );
    }
  }

  report() {
    return this.readings;
  }
  dispose() {
    this.root.clear();
    for (const item of [
      this.confetti,
      this.scrapPaint,
      ...this.geo,
      ...this.actors,
      ...this.paints.values(),
      ...Object.values(this.materials),
      ...this.textures,
    ])
      item.dispose();
  }
}
