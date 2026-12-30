import {
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  TorusGeometry,
  CylinderGeometry,
} from 'three/webgpu';
import type { Course } from './course';
import { OceanParts } from './ocean-drive-model';

const count = 42;
const da = (2 * Math.PI) / count;
const radius = 26.4;
const ivory = 0xffebc2,
  blue = 0x4cdffa,
  pink = 0xff4ebc,
  steel = 0x77869f,
  glass = 0x19213f;
const round = (r: number, tube: number, n = 84) => new TorusGeometry(r, tube, 5, n);

function lights() {
  const b = new OceanParts();
  for (const sign of [-1, 1]) {
    b.add(round(25.75, 0.191), 0, 0, sign * 1.31, sign === 1 ? ivory : blue);
    b.add(round(23.35, 0.148), 0, 0, sign * 1.31, sign === 1 ? pink : blue);
  }
  b.add(round(2.245, 0.236, 21), 0, 0, 2.02, blue);
  b.add(new CylinderGeometry(2.15, 2.15, 4.21, 21).rotateX(Math.PI / 2), 0, 0, 0, 0x506783);
  b.add(new CylinderGeometry(1.77, 1.77, 0.23, 21).rotateX(Math.PI / 2), 0, 0, 2.2, blue);
  for (let j = 0; j < count; j++) {
    const ux = Math.cos(j * da),
      uy = Math.sin(j * da);
    const midX = Math.cos((j + 0.5) * da) * 23.35,
      midY = Math.sin((j + 0.5) * da) * 23.35;
    for (const sign of [-1, 1]) {
      const x = Math.cos((j + (sign + 1) / 2) * da) * 25.75,
        y = Math.sin((j + (sign + 1) / 2) * da) * 25.75;
      b.bar(x, y, 1.31, midX, midY, 1.31, 0.095, j % 3 ? blue : ivory);
      b.bar(midX, midY, 1.31, 2 * ux, 2 * uy, 1.66 * sign, 0.041, j % 3 ? steel : pink);
    }
    b.bar(ux * radius, uy * radius, -1.364, ux * radius, uy * radius, 1.364, 0.106, ivory);
    b.bar(ux * radius, uy * radius, 1.32, ux * 25.61, uy * 25.61, 1.32, 0.094, pink);
  }
  return b.finish();
}
function truss() {
  const b = new OceanParts();
  for (const sign of [-1, 1]) {
    b.bar(0, 0, 0, 0, 0, sign * 5.07, 0.84, steel);
    for (const side of [-1, 1]) {
      b.bar(0, 0, sign * 4.37, side * 12, -30.95, sign * 7, 0.338, ivory);
      b.bar(0, 0, sign * 4.37, side * 12, -30.95, sign * 7 + 0.262, 0.137, blue);
      b.box(12 * side, -30.56, sign * 7, 3.8, 1.2, 3, 0x455577);
    }
  }
  return b.finish();
}
function gondola() {
  const b = new OceanParts();
  b.box(0, -1.47, 0, 2.49, 1.29, 1.92, glass);
  b.box(0, -2.26, 0, 2.37, 0.43, 1.84, ivory);
  b.box(0, -0.82, 0, 2.61, 0.18, 2, ivory);
  for (const sign of [-1, 1]) {
    b.bar(0, 0, 0, sign * 0.72, -0.76, 0, 0.081, steel);
    for (const x of [-1.18, 0, 1.18]) b.box(x, -1.51, sign * 0.937, 0.067, 1.39, 0.102, steel);
  }
  return b.finish();
}

/** The wheel turns about a fixed axle. The cabins translate in the
 * fixed frame, so their floors remain horizontal over the whole orbit. */
export class OceanDriveWheel {
  readonly root = new Group();
  private readonly paint = new MeshBasicMaterial({ vertexColors: true, fog: false });
  private readonly frame = new Mesh(truss(), this.paint);
  private readonly rim = new Mesh(lights(), this.paint);
  private readonly cabins = new InstancedMesh(gondola(), this.paint, count);
  private readonly pose = new Matrix4();
  constructor(course: Course) {
    const p = course.place(8117, -122),
      eye = course.place(8060);
    this.root.position.set(p.x, p.y + 31.62, p.z);
    this.root.rotation.y = Math.atan2(eye.x - p.x, eye.z - p.z);
    this.root.add(this.frame, this.rim, this.cabins);
    this.cabins.frustumCulled = false;
  }
  update(metres: number, time: number) {
    this.root.visible = metres > 7280;
    if (!this.root.visible) return null;
    const angle = (time * Math.PI) / 90;
    this.rim.rotation.z = angle;
    for (let i = 0; i < count; i++) {
      const a = angle + i * da;
      this.cabins.setMatrixAt(
        i,
        this.pose.makeTranslation(radius * Math.cos(a), radius * Math.sin(a), 0),
      );
    }
    this.cabins.instanceMatrix.needsUpdate = true;
    return this.rim.rotation.z;
  }
  dispose() {
    this.root.clear();
    this.frame.geometry.dispose();
    this.rim.geometry.dispose();
    this.cabins.geometry.dispose();
    this.cabins.dispose();
    this.paint.dispose();
  }
}
