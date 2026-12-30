import {
  DoubleSide,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
} from 'three/webgpu';
import type { Course, CoursePlace } from './course';
import { canvasTexture } from './world-kit';

// Chainage, right offset and cap radius in tools/blender/bathsheba.py.
const reefs = [1240, 4140, 8170] as const;
const coral = [
  [22, 27, 7.8],
  [57, 43, 7.1],
  [105, 32, 5.2],
  [142, 61, 3.2],
] as const;
const arcs = 10;

/** A crest travels from the outer shelf to the beach, dividing around exposed coral. */
export class BathshebaReef {
  readonly group = new Group();
  private readonly shade = canvasTexture(64, 128, (g) => {
    g.scale(32, 64);
    const fade = g.createRadialGradient(1, 1, 0, 1, 1, 1);
    fade.addColorStop(0, 'rgba(20,14,12,.68)');
    fade.addColorStop(1, 'rgba(20,14,12,0)');
    g.fillStyle = fade;
    g.fillRect(0, 0, 2, 2);
  });
  private readonly contact = new Mesh(
    new PlaneGeometry(0.95, 2.6).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({ map: this.shade, transparent: true, depthWrite: false }),
  );
  private readonly foam = canvasTexture(256, 64, (g) => {
    for (let x = 0; x < 256; x++) {
      const y = 18 + 6 * Math.sin(x * 0.054) + 3 * Math.sin(x * 0.17);
      for (let j = 0; j < 20; j++) {
        const noise = (1 + Math.sin(x * 153.7 + j * 39.7)) * 0.5;
        const alpha = Math.sin((Math.PI * x) / 256) * Math.exp(-j * 0.13) * (0.58 + 0.78 * noise);
        g.fillStyle = 'rgba(245,250,239,' + alpha + ')';
        g.fillRect(x, y + j + noise * 1.6, 1, 2.2);
      }
    }
  });
  private readonly material = new MeshBasicMaterial({
    map: this.foam,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
  });
  private readonly geometry = new PlaneGeometry(1, 1);
  private readonly waves = new InstancedMesh(
    this.geometry,
    this.material,
    96 + arcs * coral.length,
  );
  private readonly reefColour = canvasTexture(96, 96, (g) => {
    const bed = g.createRadialGradient(47, 49, 2, 47, 49, 46);
    bed.addColorStop(0, 'rgba(96,196,179,.85)');
    bed.addColorStop(0.67, 'rgba(108,201,178,.60)');
    bed.addColorStop(1, 'rgba(126,207,190,0)');
    g.fillStyle = bed;
    g.fillRect(0, 0, 96, 96);
  });
  private readonly water = new MeshBasicMaterial({
    map: this.reefColour,
    transparent: true,
    opacity: 0.47,
    depthWrite: false,
    side: DoubleSide,
  });
  private readonly pools = new InstancedMesh(this.geometry, this.water, 12);
  private readonly at: CoursePlace = { x: 0, y: 0, z: 0, heading: 0, pitch: 0 };
  private readonly part = new Object3D();
  crest = 0;
  washRadius = 0;

  constructor(private readonly course: Course) {
    this.waves.frustumCulled = this.pools.frustumCulled = false;
    this.group.add(this.contact, this.pools, this.waves);
    this.update(0, 0);
  }

  update(metres: number, time: number): void {
    this.course.place(metres, 0, this.at);
    this.contact.position.set(this.at.x, this.at.y + 0.035, this.at.z);
    this.contact.rotation.set(this.at.pitch, this.at.heading, 0, 'YXZ');
    const first = Math.floor((metres - 75) / 37);
    let index = 0;
    for (let row = 0; row < 12; row++) {
      const anchor = (first + row) * 37;
      const shore = 23 + 7.3 * Math.sin(anchor / 211) + 5.2 * Math.cos(anchor / 146);
      this.course.place(anchor, shore + 12, this.at);
      this.part.position.set(this.at.x, 0.034, this.at.z);
      this.part.rotation.set(-Math.PI / 2, 0, -this.at.heading);
      this.part.scale.set(15.2, 32.8, 1);
      this.part.updateMatrix();
      this.pools.setMatrixAt(row, this.part.matrix);
      for (let band = 0; band < 2; band++) {
        for (let piece = 0; piece < 4; piece++) {
          const d = anchor + piece * 9;
          const pulse = time * 0.146 + band * 0.5 + 0.047 * Math.sin(d / 49);
          const phase = pulse - Math.floor(pulse);
          const rise = Math.sin(Math.PI * phase);
          const reef = 8 * Math.exp(-(((d - 1262) / 13) ** 2));
          const lane = shore + 3 + (1 - phase) * 31 + reef + 2.7 * Math.sin(d / 16 + band);
          this.course.place(d, lane, this.at);
          this.part.position.set(this.at.x, 0.2 + 1.06 * rise, this.at.z);
          this.part.rotation.set(
            -Math.PI / 2 + 0.39 * rise,
            0,
            Math.PI / 2 - this.at.heading + 0.13 * Math.sin(d / 15),
          );
          this.part.scale.set(17 * rise + 0.001, 6.4 * rise + 0.001, 1);
          this.part.updateMatrix();
          this.waves.setMatrixAt(index++, this.part.matrix);
          if (row === 3 && band === 0 && piece === 0) this.crest = lane;
        }
      }
    }
    // Break around each undercut foot in the same draw as the open-water crests.
    this.washRadius = 0;
    for (const base of reefs) {
      if (metres < base - 320 || metres > base + 210) continue;
      for (const [offset, lane, cap] of coral) {
        this.course.place(base + offset, lane, this.at);
        const swell = (1 + Math.cos(2 * Math.PI * (time * 0.292 + offset / 95))) / 2;
        const radius = cap * (0.68 + 0.6 * swell);
        if (offset === 22) this.washRadius = radius;
        for (let i = 0; i < arcs; i++) {
          const angle = (i * 2 * Math.PI) / arcs;
          const r = radius + 0.38 * Math.sin(3 * angle + time);
          this.part.position.set(
            this.at.x + r * Math.sin(angle),
            0.42 + 0.84 * (1 - swell),
            this.at.z + r * Math.cos(angle),
          );
          this.part.rotation.set(-Math.PI / 2 + 0.34 * (1 - swell), angle, 0, 'YXZ');
          this.part.scale.set(r * 1.3, cap * 0.82, 1);
          this.part.updateMatrix();
          this.waves.setMatrixAt(index++, this.part.matrix);
        }
      }
    }
    this.waves.count = index;
    this.waves.instanceMatrix.needsUpdate = this.pools.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    this.group.removeFromParent();
    for (const resource of [
      this.shade,
      this.contact.geometry,
      this.contact.material,
      this.waves,
      this.pools,
      this.geometry,
      this.material,
      this.water,
      this.reefColour,
      this.foam,
    ])
      resource.dispose();
  }
}
