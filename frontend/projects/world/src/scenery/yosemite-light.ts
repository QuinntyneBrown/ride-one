import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  PlaneGeometry,
  Vector3,
} from 'three/webgpu';
import { cameraPosition, color, positionWorld, sin, smoothstep, uniform, uv } from 'three/tsl';
import type { Course } from './course';

// Circling ravens. A shallow dihedral, swept primaries and a wedge-shaped tail
// keep their silhouette readable from below and from the side.
function raven() {
  const geometry = new BufferGeometry();
  const vertices: number[] = [];
  for (const side of [-1, 1]) {
    const outline = [
      [0, 0, -0.38],
      [0.08, 0, -0.15],
      [0.48, 0.13, -0.15],
      [0.82, 0.2, 0.14],
      [0.49, 0.08, 0.09],
      [0.08, 0, 0.08],
      [0.14, 0.03, 0.34],
      [0, 0.02, 0.41],
    ];
    for (const index of [0, 1, 7, 1, 5, 7, 1, 2, 4, 2, 3, 4, 1, 4, 5, 5, 6, 7]) {
      const [x, y, z] = outline[index]!;
      vertices.push(side * x!, y!, z!);
    }
  }
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  return geometry;
}

export class YosemiteLight {
  readonly root = new Group();
  readonly poses = { bankAngle: 0, groveLight: 0 };
  private readonly flock = new InstancedMesh(
    raven(),
    new MeshBasicMaterial({ color: 0x161926, side: DoubleSide }),
    7,
  );
  private readonly rays = new InstancedMesh(
    new PlaneGeometry(1, 1),
    new MeshBasicNodeMaterial({ transparent: true, side: DoubleSide, depthWrite: false }),
    8,
  );
  private readonly matrix = new Matrix4();
  private readonly size = new Vector3();
  private readonly light = uniform(0);
  private readonly point = { x: 0, y: 0, z: 0, heading: 0, pitch: 0 };
  private stretch = NaN;
  constructor(private readonly course: Course) {
    const [x, y, z] = course.file.sun;
    const p = this.rays.geometry.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const height = (p.getY(i) + 0.5) * 16;
      p.setXYZ(i, (height * x) / y, height, p.getX(i) * 7 + (height * z) / y);
    }
    // Scattered light fades out before the camera crosses the foot of
    // each shaft. No transparent sheet ever follows the cyclist.
    const range = positionWorld.sub(cameraPosition).length();
    const near = smoothstep(6, 19, range);
    const fade = smoothstep(69, 103, range).oneMinus();
    const u = uv().x;
    const edge = smoothstep(0.06, 0.5, u.sub(0.5).abs()).oneMinus();
    const beams = sin(u.mul(39).add(this.light))
      .mul(0.2)
      .add(sin(u.mul(14)).mul(0.25))
      .add(0.52);
    this.rays.material.colorNode = color(0xffe8ad);
    this.rays.material.opacityNode = near
      .mul(fade)
      .mul(edge)
      .mul(beams)
      .mul(sin(uv().y.mul(Math.PI)))
      .mul(0.24);
    this.rays.frustumCulled = this.flock.frustumCulled = false;
    this.root.add(this.rays, this.flock);
  }

  update(metres: number, time: number) {
    this.light.value = Math.sin(time * 0.57);
    this.poses.groveLight = this.light.value;
    const cell = Math.floor(metres / 16);
    if (this.stretch !== cell) {
      this.stretch = cell;
      let n = 0;
      for (let j = cell - 1; j <= cell + 6; j++) {
        const at = 16 * j;
        if (
          (at > 2480 && at < 3720) ||
          (at > 4420 && at < 5230) ||
          (at > 5400 && at < 8000) ||
          (at > 9240 && at < 10080) ||
          at > 12000
        )
          continue;
        const point = this.course.place(at, -5 + Math.sin(j * 3.64) * 3, this.point);
        this.rays.setMatrixAt(n++, this.matrix.makeTranslation(point.x, point.y, point.z));
      }
      this.rays.count = n;
      this.rays.instanceMatrix.needsUpdate = true;
    }
    this.flock.visible = false;
    for (const at of [2900, 4820, 6910, 9640, 12740]) {
      if (Math.abs(at - metres) > 280) continue;
      this.flock.visible = true;
      const bank = at === 4820 || at === 6910 ? 1 : -1;
      const centre = this.course.place(at + 32, bank * 71, this.point);
      for (let i = 0; i < this.flock.count; i++) {
        const theta = 0.24 * time - 0.13 * i + at * 0.017;
        const radius = 24 + Math.sin(i * 3.4) * 6;
        const bankAngle = 0.42 + 0.27 * Math.sin(theta * 2 + i * 0.7);
        const altitude = centre.y + 31 + Math.cos(i * 4.6) * 3 + Math.sin(theta * 1.5) * 2;
        this.matrix
          .makeRotationY(theta - Math.PI / 2)
          .multiply(this.roll.makeRotationZ(bankAngle))
          .scale(this.size.setScalar(0.92 + 0.15 * Math.sin(i * 13)))
          .setPosition(
            centre.x + radius * Math.sin(theta),
            altitude,
            centre.z + radius * Math.cos(theta),
          );
        this.flock.setMatrixAt(i, this.matrix);
        if (!i) this.poses.bankAngle = bankAngle;
      }
      this.flock.instanceMatrix.needsUpdate = true;
      break;
    }
  }
  private readonly roll = new Matrix4();
  dispose() {
    this.root.clear();
    for (const mesh of [this.rays, this.flock]) {
      mesh.geometry.dispose();
      mesh.material.dispose();
      mesh.dispose();
    }
  }
}
