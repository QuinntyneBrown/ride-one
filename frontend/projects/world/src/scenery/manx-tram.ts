import {
  BoxGeometry,
  type BufferGeometry,
  Color,
  CylinderGeometry,
  Mesh,
  MeshBasicMaterial,
  Quaternion,
  Vector3,
} from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Local X is along the rails, Y is height above the rail head. Build the whole
 * single-deck car into one painted mesh, including the two bow collectors. */
export function mountainCar() {
  const parts: BufferGeometry[] = [];
  const red = 0x9b2633,
    lined = 0xc6443a,
    gold = 0xf1bb55,
    ivory = 0xffefcb,
    teak = 0x99471f,
    rubber = 0x20252b,
    iron = 0x424c4e,
    brass = 0xbb8b42,
    jade = 0x165851,
    glass = 0x325060;
  function paint(part: BufferGeometry, tint: number) {
    const shade = new Color(tint),
      colours = part.getAttribute('normal').clone();
    for (let i = 0; i < colours.count; i++) {
      const light = 0.77 + 0.23 * colours.getY(i) - 0.07 * colours.getX(i) - 0.09 * colours.getZ(i);
      colours.setXYZ(i, shade.r * light, shade.g * light, shade.b * light);
    }
    part.setAttribute('color', colours);
    parts.push(part);
  }
  function panel(x: number, y: number, z: number, w: number, h: number, d: number, tint: number) {
    paint(new BoxGeometry(w, h, d).translate(x, y, z), tint);
  }
  function stay(a: number[], b: number[], r: number, tint = iron) {
    const start = new Vector3().fromArray(a),
      end = new Vector3().fromArray(b);
    const axis = end.clone().sub(start);
    const rod = new BoxGeometry(r, axis.length() + r * 0.35, r);
    rod.applyQuaternion(
      new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), axis.normalize()),
    );
    const c = start.lerp(end, 0.5);
    paint(rod.translate(c.x, c.y, c.z), tint);
  }
  // Underframe, red waist, glazed upper saloon and a cream band above the lights.
  panel(0, 0.69, 0, 9.8, 0.23, 1.97, iron);
  panel(0, 1.24, 0, 10.15, 1.06, 2.16, red);
  panel(0, 0.85, 0, 10.2, 0.052, 2.205, brass);
  panel(0, 1.6, 0, 10.19, 0.23, 2.2, ivory);
  panel(0, 1.76, 0, 10.22, 0.08, 2.25, teak);
  panel(0, 2.35, 0, 10.1, 1.15, 2.04, teak);
  panel(0, 2.94, 0, 10.27, 0.24, 2.22, ivory);
  panel(0, 3.04, 0, 10.29, 0.082, 2.24, red);
  for (const side of [-1, 1]) {
    for (let j = 0; j < 6; j++) {
      const x = (j - 2.5) * 1.24;
      panel(x, 1.2, side * 1.09, 1.15, 0.5, 0.03, lined);
      panel(x, 1.2, side * 1.115, 1.07, 0.43, 0.032, red);
      panel(x, 2.33, side * 1.04, 1.145, 0.94, 0.045, glass);
      panel(x, 2.59, side * 1.068, 1.14, 0.34, 0.023, 0x7b9fa8);
      panel(x, 2.77, side * 1.081, 1.16, 0.091, 0.038, 0x242730);
      for (const divider of [-0.19, 0.19])
        panel(x + divider, 2.33, side * 1.092, 0.043, 0.94, 0.048, 0xd29549);
      panel(x, 2.412, side * 1.094, 1.15, 0.046, 0.05, brass);
      panel(x, 2.84, side * 1.105, 1.09, 0.073, 0.042, red);
    }
    // Narrow vestibule with recessed door, grab rails and projecting steps.
    for (const end of [-1, 1]) {
      const x = end * 4.37;
      panel(x, 1.75, side * 1.106, 1.04, 2.16, 0.06, teak);
      panel(x, 2.25, side * 1.14, 0.78, 0.87, 0.043, glass);
      panel(x, 2.57, side * 1.17, 0.78, 0.17, 0.027, 0x7b9fa8);
      for (const off of [-0.2, 0.2]) panel(x + off, 1.25, side * 1.144, 0.34, 0.75, 0.04, 0x713e2c);
      panel(x, 0.63, side * 1.18, 1.14, 0.095, 0.32, gold);
      panel(x, 0.4, side * 1.34, 1.15, 0.1, 0.28, gold);
      for (const off of [-0.54, 0.54]) {
        panel(x + off, 1.52, side * 1.22, 0.052, 1.98, 0.052, jade);
        panel(x + off, 0.52, side * 1.26, 0.068, 0.34, 0.27, iron);
      }
      panel(3.05 * end, 0.42, 0.77 * side, 2.5, 0.22, 0.14, iron);
      for (const inner of [-0.82, 0.82]) {
        const axle = 3.05 * end + inner;
        paint(
          new CylinderGeometry(0.345, 0.345, 0.13, 12)
            .rotateX(Math.PI / 2)
            .translate(axle, 0.345, side * 0.5335),
          rubber,
        );
        paint(
          new CylinderGeometry(0.133, 0.133, 0.22, 10)
            .rotateX(Math.PI / 2)
            .translate(axle, 0.345, side * 0.81),
          0x6b716c,
        );
      }
    }
    for (const z of [-0.486, 0.486]) {
      panel(side * 5.058, 2.31, z, 0.07, 0.95, 0.82, glass);
      panel(side * 5.104, 2.53, z, 0.04, 0.32, 0.8, 0x87aab5);
      panel(side * 5.126, 2.72, z, 0.045, 0.085, 0.84, iron);
    }
    panel(side * 5.12, 0.62, 0, 0.14, 0.25, 2.24, rubber);
    panel(side * 5.26, 0.52, 0, 0.39, 0.18, 0.38, iron);
    for (const [x, r, tint] of [
      [5.115, 0.223, rubber],
      [5.17, 0.165, 0xffe3a0],
    ] as const)
      paint(
        new CylinderGeometry(r, r, 0.09, 12).rotateZ(Math.PI / 2).translate(x * side, 1.3, 0),
        tint,
      );
  }
  // Clerestory and rain gutters, with a flared lip at each end.
  panel(0, 3.162, 0, 10.62, 0.17, 2.48, 0x606768);
  panel(0, 3.25, 0, 10.33, 0.13, 2.16, 0x858982);
  panel(0, 3.4, 0, 7.58, 0.29, 1.31, 0x2f3d41);
  panel(0, 3.586, 0, 7.8, 0.126, 1.53, 0x777e7a);
  for (let j = -10; j <= 10; j++) panel(j * 0.36, 3.42, 0, 0.05, 0.245, 1.35, ivory);
  for (let j = -2; j <= 2; j++) panel(0.195 * j, 3.736, 0, 0.12, 0.19, 0.93, iron);
  for (const end of [-1, 1]) {
    const x = 4.21 * end;
    panel(x, 3.42, 0, 0.35, 0.26, 1.33, jade);
    for (const s of [-1, 1]) {
      const foot = [x, 3.55, s * 0.52],
        elbow = [x - end, 4.86, s * 0.62],
        top = [x - end * 1.58, 5.37, s * 0.53];
      stay(foot, elbow, 0.066);
      stay(elbow, top, 0.052);
      stay(foot, [x - end, 4.86, -s * 0.62], 0.036);
    }
    panel(x - end * 1.58, 5.37, 0, 0.09, 0.074, 1.49, rubber);
  }
  const geometry = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return new Mesh(geometry, new MeshBasicMaterial({ vertexColors: true }));
}

/** Race-day services turn back at the Bungalow. Ease into a six-second
 * stand, then reverse. Distance along the cycling course never moves the car. */
export function tramOffset(seconds: number) {
  const phase = (((seconds + 44) % 50) + 50) % 50;
  const approach = Math.min(1, Math.min(phase, 50 - phase) / 22);
  return 10.6 + 7.9 * (1 + Math.cos(Math.PI * approach));
}
