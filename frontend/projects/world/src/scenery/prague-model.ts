import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  Group,
  InstancedMesh,
  MeshLambertMaterial,
  Object3D,
  SphereGeometry,
  Vector3,
} from 'three/webgpu';
import type { Course, CoursePlace } from './course';

// Each moving subject uses its own frame with X along the body and Y up.
// Share the primitive meshes across the parts and update only visible subjects.
export class PragueModel extends Group {
  private readonly paint = new MeshLambertMaterial();
  private readonly transform = new Object3D();
  private readonly tint = new Color();
  private readonly vertical = new Vector3(0, 1, 0);
  private readonly limb = new Vector3();
  private readonly boxes: InstancedMesh;
  private readonly curves: InstancedMesh;
  private readonly wheels: InstancedMesh;
  private readonly site: CoursePlace = { x: 0, y: 0, z: 0, heading: 0, pitch: 0 };

  constructor(boxes: number, curves: number, wheels = 0, bounce = 0) {
    super();
    // Reflected skylight keeps white plumage distinct from the blue water.
    this.paint.emissive.setHex(bounce);
    this.boxes = new InstancedMesh(new BoxGeometry(), this.paint, boxes);
    this.curves = new InstancedMesh(new SphereGeometry(0.5, 10, 6), this.paint, curves);
    this.wheels = new InstancedMesh(new CylinderGeometry(0.5, 0.5, 1, 20), this.paint, wheels);
    if (boxes) this.add(this.boxes);
    if (curves) this.add(this.curves);
    if (wheels) this.add(this.wheels);
    for (const m of [this.boxes, this.curves, this.wheels]) {
      m.frustumCulled = false;
      // The renderer compiles the scene before the rider reaches these models.
      // Declare instance colours now so the first visible frame has the correct shader.
      if (m.instanceMatrix.count) m.setColorAt(0, this.tint);
      m.count = 0;
    }
  }

  private stamp(mesh: InstancedMesh, c: number) {
    if (mesh.count >= mesh.instanceMatrix.count)
      throw new RangeError('Too many parts on a Prague model');
    this.transform.updateMatrix();
    mesh.setMatrixAt(mesh.count, this.transform.matrix);
    mesh.setColorAt(mesh.count++, this.tint.setHex(c));
  }

  shape(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    roll = 0,
    round = false,
  ) {
    this.transform.position.set(x, y, z);
    this.transform.rotation.set(0, 0, roll);
    this.transform.scale.set(w, h, d);
    this.stamp(round ? this.curves : this.boxes, c);
  }

  bone(c: number, width: number, x: number, y: number, z: number, a: number, b: number, d: number) {
    this.limb.set(a - x, b - y, d - z);
    this.transform.position.set((x + a) / 2, (y + b) / 2, (z + d) / 2);
    this.transform.scale.set(width, this.limb.length() + width * 0.4, width);
    this.transform.quaternion.setFromUnitVectors(this.vertical, this.limb.normalize());
    this.stamp(this.boxes, c);
  }

  flush() {
    for (const m of [this.boxes, this.curves, this.wheels]) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }

  cylinder(c: number, x: number, y: number, z: number, r: number, w: number) {
    this.transform.position.set(x, y, z);
    this.transform.rotation.set(Math.PI / 2, 0, 0);
    this.transform.scale.set(r * 2, w, r * 2);
    this.stamp(this.wheels, c);
  }

  place(course: Course, metres: number, lane: number, up = 0, slope = false) {
    const p = course.place(metres, lane, this.site);
    this.position.set(p.x, p.y + up, p.z);
    this.rotation.set(0, p.heading + Math.PI / 2, slope ? p.pitch : 0, 'YXZ');
  }

  clearParts() {
    this.boxes.count = this.curves.count = this.wheels.count = 0;
  }

  override dispose() {
    for (const m of [this.boxes, this.curves, this.wheels]) {
      m.dispose();
      m.geometry.dispose();
    }
    this.paint.dispose();
  }
}
