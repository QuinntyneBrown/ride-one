import {
  BoxGeometry,
  BufferAttribute,
  type BufferGeometry,
  Color,
  CylinderGeometry,
  SphereGeometry,
  Quaternion,
  Vector3,
} from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Assemble one draw per rigid part. All source geometry is owned here. */
export class LisbonModel {
  private readonly parts: BufferGeometry[] = [];
  add(shape: BufferGeometry, x: number, y: number, z: number, colour: number) {
    shape.translate(x, y, z);
    const tint = new Color(colour);
    const values = new Float32Array(3 * shape.getAttribute('position').count);
    for (let i = 0; i < values.length; i += 3) tint.toArray(values, i);
    shape.setAttribute('color', new BufferAttribute(values, 3));
    this.parts.push(shape);
  }
  box(x: number, y: number, z: number, w: number, h: number, d: number, colour: number) {
    this.add(new BoxGeometry(w, h, d), x, y, z, colour);
  }
  oval(x: number, y: number, z: number, rx: number, ry: number, rz: number, colour: number) {
    this.add(new SphereGeometry(1, 10, 7).scale(rx, ry, rz), x, y, z, colour);
  }
  bar(x: number, y: number, z: number, u: number, v: number, w: number, r: number, colour: number) {
    const axis = new Vector3(u - x, v - y, w - z);
    const shape = new CylinderGeometry(r, r, axis.length(), 8);
    shape.applyQuaternion(
      new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), axis.normalize()),
    );
    this.add(shape, (u + x) / 2, (v + y) / 2, (w + z) / 2, colour);
  }
  tube(
    x: number,
    y: number,
    z: number,
    base: number,
    top: number,
    h: number,
    colour: number,
    sides = 10,
  ) {
    this.add(new CylinderGeometry(top, base, h, sides), x, y, z, colour);
  }
  finish() {
    const geometry = mergeGeometries(this.parts);
    for (const p of this.parts) p.dispose();
    this.parts.length = 0;
    return geometry;
  }
}
