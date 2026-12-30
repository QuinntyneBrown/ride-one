import {
  BufferAttribute,
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  Object3D,
  PlaneGeometry,
  Vector3,
} from 'three/webgpu';
import { smoothstep, uv } from 'three/tsl';

import type { Course } from './course';

// First chimney in each camp. Blender measures left from the road, Course.place measures right.
const chimneys = [
  [3182, -12, 3.9],
  [3201, -23, 3.2],
  [18769, 18, 3.6],
  [18790, 24, 3.1],
] as const;
const cairns = [
  [9754, -7.6],
  [15280, 11.7],
] as const;
const swatches = [
  0x177ae2, 0x76cfff, 0x2457b1, 0xffcd47, 0x2876db, 0xf4f0d6, 0x3b9eea, 0x1d57a4, 0x1177df,
];
const columns = 12;

function khadag(tint: number) {
  // Raised folds and a narrow band near the loose, slightly irregular selvage.
  const cloth = new PlaneGeometry(1, 1, columns, 2);
  const colours: number[] = [];
  const base = new Color(tint);
  for (let row = 0; row <= 2; row++) {
    for (let col = 0; col <= columns; col++) {
      const shade = base.clone().multiplyScalar([1, 0.52, 0.85][row]!);
      if (col === columns - 1) shade.lerp(new Color(0xd5efff), 0.48);
      colours.push(shade.r, shade.g, shade.b);
    }
  }
  cloth.setAttribute('color', new BufferAttribute(new Float32Array(colours), 3));
  return cloth;
}

/** The same crosswind carries both the smoke and the free ends of the khadag.
 * Only the nearest site writes geometry while the rider passes. */
export class SteppeWind {
  readonly root = new Group();
  private readonly silk = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
  private readonly scarves: Mesh<PlaneGeometry, MeshBasicMaterial>[] = [];
  private readonly vents: Vector3[] = [];
  private readonly haze = new MeshBasicNodeMaterial({
    color: 0xd3d6dd,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    forceSinglePass: true,
  });
  private readonly steam = new InstancedMesh(new PlaneGeometry(1, 1), this.haze, 20);
  private readonly ash = new Color();
  private readonly puff = new Object3D();
  smokeDrift: number | null = null;
  scarfLift: number | null = null;
  scarfFold: number | null = null;

  constructor(course: Course) {
    this.haze.opacityNode = smoothstep(0.02, 0.5, uv().sub(0.5).length()).oneMinus().mul(0.44);
    this.puff.rotation.y = -Math.PI / 2;
    this.steam.frustumCulled = false;
    this.root.add(this.steam);
    for (const [d, lane, r] of chimneys) {
      const p = course.place(d, lane);
      this.vents.push(
        new Vector3(
          p.x - 0.38 * Math.sin(p.heading),
          p.y + 1.14 * r,
          p.z - 0.38 * Math.cos(p.heading),
        ),
      );
    }
    for (const [d, lane] of cairns) {
      const p = course.place(d, lane);
      for (const [i, colour] of swatches.entries()) {
        const sash = new Mesh(khadag(colour), this.silk);
        sash.position.set(p.x + 0.08 * Math.cos(i), p.y + 2.15 + i * 0.22, p.z + 0.12);
        sash.rotation.y = -Math.PI / 2 + 0.31 * Math.sin(3.6 * i);
        sash.frustumCulled = false;
        this.scarves.push(sash);
        this.root.add(sash);
      }
    }
  }

  update(metres: number, time: number) {
    const gust = 1 + 0.18 * Math.sin(time * 1.7);
    this.smokeDrift = this.scarfFold = this.scarfLift = null;
    let count = 0;
    for (const [i, vent] of this.vents.entries()) {
      if (Math.abs(metres - chimneys[i]![0]) > 180) continue;
      for (let j = 0; j < 10; j++) {
        const age = (time * 0.4 + j * 0.1 + i * 0.27) % 1;
        const size = (0.24 + age * 1.79) * Math.min(1, age * 13, (1 - age) * 5);
        this.puff.position.copy(vent);
        this.puff.position.y += age * (2.01 + 0.24 * Math.sin(7 * age + time));
        this.puff.position.z += age * age * 2.65 * gust + 0.09 * age * Math.cos(14 * age - time);
        this.puff.scale.set(size * 1.35, size, 1);
        this.puff.updateMatrix();
        if (!count) this.smokeDrift = this.puff.position.z;
        this.steam.setColorAt(count, this.ash.setScalar(0.265 + age * 0.72));
        this.steam.setMatrixAt(count++, this.puff.matrix);
      }
    }
    this.steam.count = count;
    this.steam.visible = count > 0;
    if (count) {
      this.steam.instanceMatrix.needsUpdate = true;
      this.steam.instanceColor!.needsUpdate = true;
    }
    for (const [index, sash] of this.scarves.entries()) {
      const i = index % swatches.length;
      sash.visible = Math.abs(metres - cairns[Math.floor(index / swatches.length)]![0]) < 225;
      if (!sash.visible) continue;
      const positions = sash.geometry.attributes['position']!;
      const span = 1.34 + 0.64 * Math.sin(i * 1.98) + i * 0.061;
      for (let k = 0; k <= columns; k++) {
        const t = k / columns;
        const phase = 7 * t - 3.15 * time + 0.82 * i;
        for (let row = 0; row <= 2; row++) {
          const across = 1 - row;
          const fold = 0.12 * across * (0.42 + 0.58 * t);
          positions.setXYZ(
            row * (columns + 1) + k,
            t * span + 0.042 * t * Math.sin(row * 5 + i),
            fold - 0.52 * t + 0.21 * t * Math.sin(phase) * gust,
            t * (0.21 * Math.cos(phase) + fold * Math.sin(phase * 0.72) + 0.063 * Math.abs(across)),
          );
        }
      }
      positions.needsUpdate = true;
      if (!i) {
        this.scarfFold = positions.getZ(columns);
        this.scarfLift = positions.getY(columns);
      }
    }
  }

  dispose() {
    this.root.clear();
    this.steam.geometry.dispose();
    this.steam.dispose();
    this.haze.dispose();
    this.silk.dispose();
    for (const scarf of this.scarves) scarf.geometry.dispose();
  }
}
