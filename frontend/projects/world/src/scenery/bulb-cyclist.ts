import {
  BoxGeometry,
  Quaternion,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshLambertMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three/webgpu';
import type { BufferGeometry } from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const ink = 0x24232a,
  rubber = 0x191719,
  silver = 0xc6ced4,
  orange = 0xff8612,
  navy = 0x12375c;
const blue = 0x1775ca,
  denim = 0x314672,
  skin = 0xdfa67b,
  hair = 0x673323;

/** Step-through bicycle with a rear rack, swept bars and an upright rider.
 * Distances in metres. Both wheels roll in local -Z. */
export class BulbCyclist {
  readonly root = new Group();
  private readonly paint = new MeshLambertMaterial({ vertexColors: true });
  private readonly parts: BufferGeometry[] = [];
  private readonly crank: Mesh;
  private readonly wheels: Mesh[] = [];
  private readonly legs: { side: number; thigh: Mesh; shin: Mesh; foot: Mesh }[] = [];
  constructor() {
    const batch: BufferGeometry[] = [];
    const axis = new Vector3(0, 1, 0);
    const add = (g: BufferGeometry, hue: number) => {
      const tint = new Color(hue);
      const colors = new Float32BufferAttribute(
        new Float32Array(g.getAttribute('position').count * 3),
        3,
      );
      for (let i = 0; i < colors.count; i++) colors.setXYZ(i, tint.r, tint.g, tint.b);
      g.setAttribute('color', colors);
      batch.push(g);
    };
    const make = () => {
      const g = mergeGeometries(batch);
      this.parts.push(g);
      for (const piece of batch) piece.dispose();
      batch.length = 0;
      return g;
    };
    const mount = (g: BufferGeometry) => {
      const mesh = new Mesh(g, this.paint);
      this.root.add(mesh);
      return mesh;
    };
    const rod = (
      x: number,
      y: number,
      z: number,
      u: number,
      v: number,
      w: number,
      r: number,
      hue: number,
    ) => {
      const delta = new Vector3(u - x, v - y, w - z);
      const g = new CylinderGeometry(r, r, delta.length(), 7);
      const dir = delta.normalize();
      g.applyQuaternion(new Quaternion().setFromUnitVectors(axis, dir));
      g.translate((x + u) / 2, (y + v) / 2, (z + w) / 2);
      add(g, hue);
    };
    const ellipsoid = (
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      tint: number,
    ) => {
      add(new SphereGeometry(1, 9, 7).scale(w, h, d).translate(x, y, z), tint);
    };
    add(new TorusGeometry(0.333, 0.026, 6, 32).rotateY(Math.PI / 2), rubber);
    add(new TorusGeometry(0.308, 0.011, 5, 32).rotateY(Math.PI / 2), silver);
    for (let i = 0; i < 8; i++) {
      const y = 0.307 * Math.cos((i * Math.PI) / 8),
        z = 0.307 * Math.sin((i * Math.PI) / 8);
      rod(0, y, z, 0, -y, -z, 0.0036, silver);
    }
    rod(-0.085, 0, 0, 0.085, 0, 0, 0.024, ink);
    ellipsoid(0, 0.23, 0, 0.024, 0.036, 0.016, orange);
    const wheel = make();
    for (const s of [-1, 1]) {
      const mesh = mount(wheel);
      mesh.position.set(0, 0.359, 0.558 * s);
      this.wheels.push(mesh);
    }
    for (const s of [-1, 1]) {
      const x = 0.067 * s;
      rod(x, 0.359, 0.558, x, 0.359, 0, 0.021, orange);
      rod(x, 0.359, 0.558, x, 0.817, 0.139, 0.018, orange);
      rod(x, 0.359, -0.558, x, 0.839, -0.423, 0.023, orange);
      rod(x, 0.359, 0.558, x, 0.761, 0.694, 0.011, ink);
      rod(x, 0.765, 0.793, x, 0.765, 0.287, 0.015, ink);
      rod(x, 0.765, 0.28, x, 0.765, 0.76, 0.006, silver);
      rod(0, 1.145, -0.406, 0.263 * s, 1.167, -0.27, 0.017, silver);
      rod(0.263 * s, 1.167, -0.27, 0.263 * s, 1.167, -0.167, 0.025, ink);
    }
    add(new BoxGeometry(0.153, 0.036, 0.42).translate(0, 0.745, 0.563), orange);
    rod(0, 0.35, 0, 0, 0.944, 0.17, 0.027, orange);
    rod(0, 0.35, 0, 0, 0.592, -0.346, 0.031, orange);
    rod(0, 0.592, -0.346, 0, 0.882, -0.417, 0.031, orange);
    rod(0, 0.568, 0.066, 0, 0.735, -0.378, 0.019, orange);
    rod(0, 0.866, -0.417, 0, 1.15, -0.407, 0.021, silver);
    rod(-0.121, 0.355, 0, 0.121, 0.355, 0, 0.046, ink);
    ellipsoid(0, 0.926, 0.16, 0.124, 0.043, 0.137, ink);
    ellipsoid(0, 0.89, -0.493, 0.048, 0.052, 0.056, 0xffecb6);
    ellipsoid(0, 0.749, 0.783, 0.046, 0.036, 0.024, 0xcc231d);
    ellipsoid(0, 1.041, 0.144, 0.152, 0.13, 0.137, denim);
    rod(0, 1.058, 0.13, 0, 1.495, 0.033, 0.159, blue);
    ellipsoid(0, 1.461, 0.037, 0.213, 0.132, 0.152, blue);
    rod(0, 1.532, 0.031, 0, 1.638, 0.017, 0.07, skin);
    ellipsoid(0, 1.727, 0.009, 0.093, 0.132, 0.119, skin);
    ellipsoid(0, 1.77, 0.039, 0.105, 0.114, 0.127, hair);
    ellipsoid(0, 1.703, 0.161, 0.064, 0.112, 0.073, hair);
    ellipsoid(0, 1.802, 0.009, 0.112, 0.095, 0.139, navy);
    for (const s of [-1, 1]) {
      rod(s * 0.167, 1.467, 0.047, s * 0.209, 1.248, 0.004, 0.059, blue);
      rod(s * 0.209, 1.248, 0.004, s * 0.261, 1.178, -0.193, 0.049, blue);
      ellipsoid(s * 0.261, 1.171, -0.202, 0.044, 0.042, 0.054, skin);
    }
    mount(make());
    for (const side of [-1, 1]) {
      rod(side * 0.086, 0, 0, side * 0.086, -side * 0.172, 0, 0.014, silver);
      rod(side * 0.086, -side * 0.172, 0, side * 0.183, -side * 0.172, 0, 0.016, ink);
    }
    this.crank = mount(make());
    this.crank.position.y = 0.355;
    add(new CylinderGeometry(0.064, 0.083, 1, 8), denim);
    const thigh = make();
    add(new CylinderGeometry(0.047, 0.061, 1, 8), navy);
    const shin = make();
    ellipsoid(0, -0.044, -0.054, 0.054, 0.057, 0.131, ink);
    add(new BoxGeometry(0.11, 0.024, 0.206).translate(0, -0.084, -0.055), silver);
    rod(0, -0.108, -0.062, 0, -0.108, -0.062 + 0.141, 0.018, ink);
    const shoe = make();
    for (const side of [-1, 1])
      this.legs.push({ side, thigh: mount(thigh), shin: mount(shin), foot: mount(shoe) });
  }

  // Intersection of two circles in the YZ plane. The forward solution
  // keeps each knee ahead of the hip and the sole on its pedal.
  update(travel: number) {
    const turn = -travel / 0.359;
    for (const wheel of this.wheels) wheel.rotation.x = turn;
    const crank = turn / 1.95;
    this.crank.rotation.x = crank;
    for (const leg of this.legs) {
      const x = leg.side * 0.127;
      const a = crank + (leg.side > 0 ? Math.PI : 0);
      const ankleY = 0.463 + 0.172 * Math.cos(a),
        ankleZ = 0.063 + 0.172 * Math.sin(a);
      const dy = ankleY - 1.042,
        dz = ankleZ - 0.149;
      const span = Math.hypot(dy, dz);
      const along = (0.441 ** 2 - 0.422 ** 2 + span ** 2) / (2 * span);
      const forward = Math.sqrt(Math.max(0, 0.441 ** 2 - along ** 2));
      const kneeY = 1.042 + (along * dy - forward * dz) / span;
      const kneeZ = 0.149 + (along * dz + forward * dy) / span;
      leg.foot.position.set(x, ankleY, ankleZ);
      leg.thigh.position.set(x, (1.042 + kneeY) / 2, (0.149 + kneeZ) / 2);
      leg.thigh.rotation.x = Math.atan2(0.149 - kneeZ, 1.042 - kneeY);
      leg.thigh.scale.y = 0.464;
      leg.shin.position.set(x, (ankleY + kneeY) / 2, (ankleZ + kneeZ) / 2);
      leg.shin.rotation.x = Math.atan2(kneeZ - ankleZ, kneeY - ankleY);
      leg.shin.scale.y = 0.45;
    }
    return crank;
  }
  dispose() {
    for (const part of this.parts) part.dispose();
    this.paint.dispose();
  }
}
