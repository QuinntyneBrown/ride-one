import { roadView } from './road-view';
import { color, positionWorld, texture, uniform } from 'three/tsl';
import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  Object3D,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  type PerspectiveCamera,
  type Vector3,
  type Texture,
} from 'three/webgpu';
import type { Course, CoursePlace } from './course';
import { canvasTexture } from './world-kit';

const source = [
  [1526, 7.2],
  [1556, 10.8],
  [1594, 6.7],
  [2638, 7.85],
  [2661, 11.5],
  [2683, 8.2],
  [5860, -222],
  [6380, -274],
  [7090, -237],
  [7470, -209],
] as const;
// Blender places the floor, shoreline and older islands around this one level.
const lakeLevel = 974;
const pose = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });

// Broken edges in front of the larger plates and cool islands. Distance,
// transverse offset, plan rotation and length are independent of the road bend.
const seams = [
  [5790, 281, -0.66, 52],
  [5859, 227, 0.18, 32],
  [5936, 317, 1.31, 27],
  [6380, 274, 0.83, 57],
  [7090, 237, -0.18, 41],
  [7424, 309, 0.21, 61],
  [7470, 207, 0.72, 35],
  [7544, 274, -0.48, 19],
] as const;

function moltenEdge() {
  // A broken incandescent ridge rises through the plate and rolls back
  // into the lake. Submerge both edges so its base stays attached.
  const points: number[] = [],
    colours: number[] = [],
    indices: number[] = [];
  const tint = new Color();
  const section = [
    [-3.7, -0.14, 0x791d11],
    [-1.54, 0.18, 0xfb3b09],
    [0, 1, 0xffb22e],
    [0.68, 0.79, 0xffdc7c],
    [2.23, -0.17, 0xa32a09],
  ] as const;
  for (let n = 0; n <= 32; n++) {
    const t = n / 32;
    const bend = 1.28 * Math.sin(t * 14) + 0.52 * Math.sin(t * 37);
    const lip = Math.sin(Math.PI * t) * (0.62 + 0.29 * Math.cos(t * 57) + 0.12 * Math.sin(t * 91));
    for (const [across, up, colour] of section) {
      tint.setHex(colour);
      colours.push(tint.r, tint.g, tint.b);
      points.push(t - 0.5, up * lip - 0.02, bend + across);
    }
    if (!n) continue;
    for (let j = 0; j < section.length - 1; j++) {
      const a = (n - 1) * section.length + j,
        b = a + section.length;
      indices.push(a, a + 1, b, b, b + 1, a + 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3));
  geometry.setIndex(indices);
  return geometry;
}

// Distance, extent on each approach, lateral bearing, eye lift,
// look-ahead height and following distance, all in metres except bearing.
const views = [
  [1540, 98, 0.25, 0.32, -0.23, 5.24],
  [2620, 98, 0.25, 0.32, -0.23, 5.24],
  [3940, 98, 0.205, 0.32, -0.23, 5.24],
  [5680, 255, -0.47, 2.73, -0.33, 7.04],
  [7240, 255, -0.418, 2.23, 0.14, 6.73],
] as const;

export class KilaueaVents {
  private readonly edgeMaterial = new MeshBasicMaterial({
    side: DoubleSide,
    vertexColors: true,
    fog: false,
  });
  private readonly edges = new InstancedMesh(moltenEdge(), this.edgeMaterial, seams.length);
  readonly root = new Group();
  private readonly tint = new Color();
  private readonly soot = new Color(0x9e8ba6);
  private readonly fade = uniform(1);
  private readonly lakeMaterial = new MeshBasicNodeMaterial({ side: DoubleSide });
  private readonly surface = new BufferGeometry();
  private readonly lake = new Mesh(this.surface, this.lakeMaterial);
  private readonly joint = new Object3D();
  private readonly point = pose();

  private readonly vapour = canvasTexture(128, 128, (g) => {
    let seed = 208;
    const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
    for (let i = 0; i < 77; i++) {
      const angle = random() * Math.PI * 2,
        distance = Math.sqrt(random()) * 37;
      const x = 64 + Math.cos(angle) * distance,
        y = 63 + Math.sin(angle) * distance,
        r = 12 + random() * 15;
      const cloud = g.createRadialGradient(x, y, 0, x, y, r);
      cloud.addColorStop(0, 'rgba(253,249,251,.24)');
      cloud.addColorStop(0.54, 'rgba(240,232,238,.12)');
      cloud.addColorStop(1, 'rgba(237,230,240,0)');
      g.fillStyle = cloud;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  });
  private readonly mist = new MeshBasicMaterial({
    map: this.vapour,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    opacity: 0.46,
    fog: false,
  });
  private readonly plumes = new InstancedMesh(
    new PlaneGeometry(1, 1),
    this.mist,
    source.length * 16,
  );
  private readonly reflected = canvasTexture(192, 128, (g) => {
    const wash = g.createRadialGradient(96, 64, 0, 96, 64, 64);
    wash.addColorStop(0, 'rgba(239,120,71,.55)');
    wash.addColorStop(0.4, 'rgba(216,79,49,.34)');
    wash.addColorStop(1, 'rgba(157,46,65,0)');
    g.fillStyle = wash;
    g.fillRect(0, 0, 192, 128);
  });
  private readonly glowMaterial = new MeshBasicMaterial({
    map: this.reflected,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    fog: false,
  });
  private readonly glowBank = new InstancedMesh(
    new PlaneGeometry(1, 1),
    this.glowMaterial,
    source.length - 6,
  );
  private readonly drawn = {
    ventRise: null as number | null,
    sulphurDrift: null as number | null,
    lakeGlow: null as number | null,
    founderingEdge: null as number | null,
    rimPlume: null as number | null,
    craterGlowX: null as number | null,
  };
  static async load(course: Course) {
    const map = await new TextureLoader().loadAsync('courses/kilauea-lake.webp');
    return new KilaueaVents(course, map);
  }
  private constructor(
    private readonly course: Course,
    private readonly map: Texture,
  ) {
    map.colorSpace = SRGBColorSpace;
    map.wrapS = map.wrapT = RepeatWrapping;
    const crust = texture(map, positionWorld.xz.mul(0.007));
    // Incandescence is local to the red seams. Keep the ridges of the
    // cooler skin dark, even at the brightest point in the pulse.
    const heat = crust.r.sub(crust.g.mul(0.9)).max(0);
    this.lakeMaterial.fog = false;
    this.lakeMaterial.colorNode = crust.rgb
      .mul(color(0x776476))
      .add(heat.mul(color(0xff4e10)).mul(this.fade))
      .add(heat.mul(heat).mul(color(0xffaf3f)))
      .add(color(0x340e09));
    const points: number[] = [],
      indices: number[] = [];
    // Cut a horizontal lake through the benches. Use the fixed transverse axis
    // of the basin so that tight bends cannot fold the distant shore back on itself.
    for (let i = 0; i <= 134; i++) {
      const f = i / 134;
      const p = course.place(5510 + 2278 * f, 0, this.point);
      const width = 151 * Math.sin(Math.PI * f) ** 0.44;
      const centre = 266 + 15 * Math.sin(f * 17);
      for (const side of [-1, 1]) {
        const bank = centre + side * width * (1 + 0.08 * Math.sin(i * 0.81 + side));
        points.push(p.x, lakeLevel, p.z - bank);
      }
      if (i) {
        const n = i * 2;
        indices.push(n - 2, n - 1, n, n - 1, n + 1, n);
      }
    }
    this.surface.setAttribute('position', new Float32BufferAttribute(points, 3));
    this.surface.setIndex(indices);
    // The prewarm pass can run before the first vent appears.
    // Bind the colour attribute before Three compiles the mist material.
    this.plumes.setColorAt(0, this.tint);
    this.plumes.frustumCulled = false;
    this.glowBank.frustumCulled = false;
    this.edges.frustumCulled = false;
    this.root.add(this.lake, this.plumes, this.glowBank, this.edges);
  }
  private updateCrust(metres: number, time: number) {
    this.edges.visible = this.lake.visible;
    this.drawn.founderingEdge = null;
    if (!this.edges.visible) return;
    for (let i = 0; i < seams.length; i++) {
      const [d, offset, yaw, length] = seams[i];
      const p = this.course.place(d, 0, this.point);
      const surge = 0.5 + 0.5 * Math.sin(1.37 * time + i * 1.7);
      this.joint.position.set(p.x, lakeLevel, p.z - offset);
      this.joint.rotation.set(0, yaw, 0);
      this.joint.scale.set(length, 0.92 + 3.1 * surge, 0.6 + 0.68 * surge);
      this.joint.updateMatrix();
      this.edges.setMatrixAt(i, this.joint.matrix);
      if (d >= metres && this.drawn.founderingEdge === null) {
        this.drawn.founderingEdge = this.edges.instanceMatrix.array[i * 16 + 5];
      }
    }
    this.edges.instanceMatrix.needsUpdate = true;
  }
  update(metres: number, time: number, camera: PerspectiveCamera) {
    const glow = 1.27 + 0.21 * Math.sin(time * 0.81) + 0.09 * Math.sin(time * 2.33);
    this.fade.value = glow * 2.05;
    this.glowBank.count = 0;
    this.lake.visible = metres > 4800;
    this.updateCrust(metres, time);
    this.drawn.rimPlume = null;
    this.drawn.lakeGlow = this.lake.visible ? glow : null;
    this.drawn.ventRise = this.drawn.sulphurDrift = null;
    let count = 0;
    for (let vent = 0; vent < source.length; vent++) {
      const [d, lane] = source[vent];
      const far = vent >= 6;
      if ((far && metres < 4800) || (!far && Math.abs(d - metres) > 245)) continue;
      const p = this.course.place(d, far ? 0 : lane, this.point);
      if (far) {
        p.y = lakeLevel;
        p.z += lane;
        this.joint.position.set(p.x + 14, p.y + 21, p.z + 4);
        this.joint.quaternion.copy(camera.quaternion);
        this.joint.scale.set(306, 105, 1);
        this.joint.updateMatrix();
        this.glowBank.setMatrixAt(this.glowBank.count++, this.joint.matrix);
      }
      for (let j = 0; j < 16; j++) {
        const phase = (time * (far ? 0.057 : 0.13) + j / 16 + vent * 0.19) % 1;
        const ease = Math.sin(phase * Math.PI) ** 0.6;
        const rise = (far ? 82 : 6.35 + (vent % 3) * 0.55) * phase;
        const wind = (far ? 87 : 3.56) * phase ** 1.75;
        const spread = (far ? 25 : 0.97) * phase;
        const angle = j * 2.399 + vent * 0.72;
        const w = (far ? 21 : 1.17) + (far ? 99 : 4.15) * phase;
        this.joint.position.set(
          p.x + wind + spread * Math.cos(angle),
          p.y + (far ? 0 : -0.04) + rise,
          p.z + spread * Math.sin(angle) - (far ? 39 : 0.7) * phase ** 2,
        );
        this.joint.quaternion.copy(camera.quaternion);
        this.joint.rotateZ(0.34 * Math.sin(phase * 3 + j));
        this.joint.scale.set(w * ease, w * (far ? 0.68 : 1.06) * ease, 1);
        this.joint.updateMatrix();
        this.plumes.setMatrixAt(count, this.joint.matrix);
        if (far) {
          this.tint.setHex(0xff6a26).lerp(this.soot, Math.min(1, phase * 1.58));
          if (j === 11 && d >= metres && this.drawn.rimPlume === null) {
            this.drawn.rimPlume = this.plumes.instanceMatrix.array[count * 16 + 12];
          }
        } else this.tint.setHex(0xc4becf);
        this.plumes.setColorAt(count++, this.tint);
        if (!j && vent === 0) this.drawn.ventRise = rise;
        if (!j && vent === 3) this.drawn.sulphurDrift = wind;
      }
    }
    this.glowBank.instanceMatrix.needsUpdate = true;
    this.plumes.count = count;
    this.plumes.instanceMatrix.needsUpdate = true;
    if (this.plumes.instanceColor) this.plumes.instanceColor.needsUpdate = true;
  }
  sightline(metres: number, camera: Vector3, ahead: CoursePlace) {
    // A moving bearing keeps the rider in rear three-quarter view. Even when
    // the camera lifts above the lip, its horizontal path stays over the road.
    for (const [station, radius, side, lift, pitch, back] of views) {
      const gap = Math.abs(metres - station);
      if (gap >= radius) continue;
      const p = this.course.place(metres, 0, this.point);
      const x = Math.sin(p.heading),
        z = Math.cos(p.heading);
      const t = Math.min(1, 1.36 * (1 - gap / radius));
      const grade = Math.tan(p.pitch);
      roadView(
        camera,
        ahead,
        p,
        p.x - x + side * z,
        p.z - z - side * x,
        t * t * (3 - 2 * t),
        lift - 5 * grade,
        pitch + 14 * grade,
        back,
      );
      break;
    }
  }
  report(camera: PerspectiveCamera) {
    this.drawn.craterGlowX = null;
    let closest = Infinity;
    for (let i = 0; i < this.glowBank.count; i++) {
      this.glowBank.getMatrixAt(i, this.joint.matrix);
      const centre = this.joint.position.setFromMatrixPosition(this.joint.matrix).project(camera);
      if (Math.abs(centre.z) > 1 || Math.abs(centre.y) > 1 || Math.abs(centre.x) >= closest)
        continue;
      this.drawn.craterGlowX = (1 + centre.x) / 2;
      closest = Math.abs(centre.x);
    }
    return this.drawn;
  }
  dispose() {
    this.edges.geometry.dispose();
    this.edges.dispose();
    this.edgeMaterial.dispose();
    this.surface.dispose();
    this.lakeMaterial.dispose();
    this.map.dispose();
    this.plumes.geometry.dispose();
    this.plumes.dispose();
    this.mist.dispose();
    this.vapour.dispose();
    this.glowBank.geometry.dispose();
    this.glowBank.dispose();
    this.glowMaterial.dispose();
    this.reflected.dispose();
  }
}
