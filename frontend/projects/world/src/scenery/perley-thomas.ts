import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  Mesh,
  SphereGeometry,
  type MeshLambertMaterial,
  type BufferGeometry,
} from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Perley Thomas 900 series, with paired folding doors, two trucks and an arched roof. */
export function perleyThomas(paint: MeshLambertMaterial) {
  const pieces: BufferGeometry[] = [];
  function panel(g: BufferGeometry, x: number, y: number, z: number, tint: number, angle = 0) {
    const vertices = g.toNonIndexed();
    g.dispose();
    vertices.rotateX(angle);
    vertices.translate(x, y, z);
    const col = new Color(tint),
      rgb = new Float32Array(vertices.getAttribute('position').count * 3);
    for (let i = 0; i < rgb.length; i += 3) col.toArray(rgb, i);
    vertices.setAttribute('color', new Float32BufferAttribute(rgb, 3));
    pieces.push(vertices);
  }
  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
    tint: number,
    angle = 0,
  ) => panel(new BoxGeometry(w, h, l), x, y, z, tint, angle);
  const olive = 0x506038,
    lining = 0xfed9a0,
    shadow = 0x292235,
    frame = 0x963d27;
  const round = (x: number, y: number, z: number, r: number, h: number, tint: number) =>
    panel(new CylinderGeometry(r, r, h, 16), x, y, z, tint, Math.PI / 2);
  box(0, 1.1, 0, 2.54, 1.21, 14.26, olive);
  box(0, 0.54, 0, 2.48, 0.21, 14.31, shadow);
  box(0, 2.22, 0, 2.45, 1.09, 14.1, 0xe9934c);
  box(0, 2.87, 0, 2.54, 0.32, 14.3, olive);
  box(0, 3.05, 0, 2.66, 0.09, 14.46, lining);
  // Narrowing strips make a barrel roof with shadow under the eaves.
  for (let n = 0; n < 7; n++) {
    const offset = (n + 0.5) / 7;
    box(
      0,
      3.09 + n * 0.053,
      0,
      2.67 * Math.sqrt(1 - offset * offset),
      0.056,
      14.46 - 0.54 * offset,
      0xb29f82,
    );
  }
  box(0, 3.5, -0.85, 1.28, 0.12, 1.04, shadow);
  // Aft collector shoe rests 5.70 m above the road, rails included.
  box(0, 4.54, 1.01, 0.068, Math.hypot(2, 3.7), 0.07, shadow, Math.atan2(3.7, 2));
  round(0, 5.53, 2.86, 0.06, 0.18, 0x463f37);
  // Riders silhouetted against the lit saloon. Keep the shoulders behind
  // the window sill, with a single operator at the forward end.
  function passenger(x: number, z: number, y: number, coat: number) {
    const head = new SphereGeometry(1, 10, 8);
    head.scale(0.114, 0.139, 0.112);
    panel(head, x, y, z, 0x5c3331);
    const body = new SphereGeometry(1, 10, 8);
    body.scale(0.133, 0.195, 0.212);
    panel(body, x, y - 0.247, z, coat);
  }
  passenger(-0.707, 7.017, 2.279, 0x29324d);
  for (const side of [-1, 1]) {
    box(side * 1.28, 0.75, 0, 0.027, 0.051, 10.86, lining);
    box(side * 1.28, 1.592, 0, 0.034, 0.028, 10.86, lining);
    box(side * 1.26, 1.7, 0, 0.056, 0.09, 14.26, lining);
    box(side * 1.26, 2.69, 0, 0.065, 0.09, 14.26, lining);
    for (let j = 0; j <= 13; j++) {
      const z = (j - 6.5) * 0.82;
      box(side * 1.234, 2.19, z, 0.066, 1.05, 0.066, frame);
      if (j === 13) continue;
      if ((j + side) % 3 !== 0)
        passenger(
          side * 1.148,
          z + 0.35 + 0.084 * Math.sin(j),
          2.025 + 0.075 * Math.sin(2.1 * j),
          j % 2 ? 0x4c293e : 0x25484b,
        );
      box(side * 1.23, 2.34, z + 0.41, 0.05, 0.047, 0.8, frame);
      box(side * 1.23, 2.51, z + 0.41, 0.025, 0.23, 0.74, 0xffcd83);
      box(side * 1.278, 1.19, z + 0.41, 0.018, 0.73, 0.76, 0x4c5635);
    }
    for (const end of [-1, 1]) {
      const truck = end * 4.47;
      box(side * 0.89, 0.48, truck, 0.23, 0.51, 2.41, shadow);
      for (const axle of [-0.79, 0.79]) {
        const wheel = new CylinderGeometry(0.39, 0.39, 0.159, 16);
        wheel.rotateZ(Math.PI / 2);
        panel(wheel, side * 0.794, 0.39, truck + axle, 0x373036);
      }
      // Four leaves fold in pairs at either end of the car.
      for (let j = 0; j < 4; j++) {
        const z = end * (5.58 + j * 0.401);
        box(side * 1.283, 1.63, z, 0.05, 2.1, 0.38, frame);
        box(side * 1.316, 2.12, z, 0.021, 0.77, 0.251, 0xffb864);
        box(side * 1.316, 1.17, z, 0.021, 0.71, 0.258, 0x6c3424);
      }
      box(side * 1.22, 0.32, end * 6.28, 0.29, 0.13, 1.53, shadow);
      box(side * 0.442, 2.2, end * 7.082, 0.074, 1.05, 0.07, frame);
      box(side * 1.18, 2.21, end * 7.08, 0.134, 1.1, 0.091, olive);
      round(side * 1.015, 1.03, end * 7.14, 0.09, 0.04, 0xd7452a);
    }
  }
  for (const end of [-1, 1]) {
    for (let y = 0.22; y < 0.5; y += 0.1) box(0, y, end * 7.185, 2.19, 0.052, 0.119, shadow);
    box(0, 0.61, 7.18 * end, 2.49, 0.155, 0.17, shadow);
    for (const y of [1.73, 2.73]) box(0, y, end * 7.112, 2.54, 0.083, 0.102, lining);
    box(0, 2.9, end * 7.169, 1.26, 0.248, 0.057, shadow);
    // ST CHARLES in three-column type on the destination roll. One digit
    // per row of a glyph, with the three bits reading from left to right.
    const roll = [
      '74717',
      '72222',
      '00000',
      '74447',
      '55755',
      '75755',
      '65765',
      '44447',
      '74647',
      '74717',
    ];
    for (const [i, glyph] of roll.entries()) {
      for (let row = 0; row < 5; row++) {
        for (let col = 0; col < 3; col++) {
          if (Number(glyph[row]) & (4 >> col)) {
            box(
              end * 0.029 * (i * 4 + col - 19),
              2.9 + 0.032 * (2 - row),
              end * 7.202,
              0.029,
              0.032,
              0.012,
              lining,
            );
          }
        }
      }
    }
    round(0, 1.26, end * 7.158, 0.233, 0.11, lining);
    round(0, 1.26, end * 7.22, 0.176, 0.074, 0xfff6cd);
    box(0, 0.912, end * 7.145, 0.54, 0.128, 0.042, lining);
  }
  const merged = mergeGeometries(pieces);
  for (const piece of pieces) piece.dispose();
  return new Mesh(merged, paint);
}
