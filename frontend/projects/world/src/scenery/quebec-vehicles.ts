import { BoxGeometry, BufferAttribute, Color, type BufferGeometry } from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

type Panel = (
  tint: number,
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
  length: number,
  endWidth?: number,
  drop?: number,
) => void;

// Paint each face once and combine the panels into a single indexed mesh.
// End width and drop form the tapered hull and sloping carriage underframe.
function painted(build: (panel: Panel) => void): BufferGeometry {
  const parts: BufferGeometry[] = [];
  const colour = new Color();
  build((tint, x, y, z, width, height, length, endWidth = width, drop = 0) => {
    const part = new BoxGeometry();
    const position = part.getAttribute('position');
    const normal = part.getAttribute('normal');
    const colours = new BufferAttribute(new Float32Array(position.count * 3), 3);
    for (let i = 0; i < position.count; i++) {
      const u = position.getX(i),
        v = position.getY(i),
        w = position.getZ(i);
      const span = width + (endWidth - width) * (w + 0.5);
      position.setXYZ(
        i,
        x + span * u,
        y + height * v - (v < 0 ? drop * (w + 0.5) : 0),
        z + length * w,
      );
      const shade = 0.86 + 0.14 * normal.getY(i) + 0.08 * normal.getZ(i);
      colour.setHex(tint).multiplyScalar(shade);
      colours.setXYZ(i, colour.r, colour.g, colour.b);
    }
    part.setAttribute('color', colours);
    parts.push(part);
  });
  const result = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return result;
}

export function funicularCabin() {
  return painted((panel) => {
    const metal = 0x96a5a3,
      ivory = 0xfff7e6,
      teal = 0x078480;
    // The passenger deck stays horizontal above a 45° silver wedge.
    panel(metal, 0, 1.46, 0, 2.98, 0.13, 2.78, 2.98, 2.78);
    panel(teal, 0, 1.68, 0, 3.07, 0.36, 2.87);
    panel(0x17465c, 0, 3.11, 0, 2.92, 2.62, 2.75);
    panel(ivory, 0, 4.58, 0, 3.11, 0.28, 2.99);
    panel(teal, 0, 4.38, 0, 3.06, 0.17, 2.88);
    for (const side of [-1, 1]) {
      for (const end of [-1, 1]) {
        panel(teal, 1.48 * side, 3.13, 1.38 * end, 0.13, 2.6, 0.13);
        panel(0x4c9bab, 0.72 * side, 3.5, 1.398 * end, 1.29, 1.56, 0.053);
        panel(0x82c5d0, 0.72 * side, 3.97, 1.43 * end, 1.29, 0.44, 0.049);
        panel(0x67aab6, 1.467 * side, 3.54, 0.67 * end, 0.053, 1.49, 1.16);
      }
      panel(ivory, 0, 3.1, side * 1.41, 0.082, 2.43, 0.09);
      panel(teal, 1.49 * side, 3.09, 0, 0.096, 2.49, 0.12);
      panel(0xffe492, 1.13 * side, 1.65, 1.46, 0.41, 0.16, 0.058);
    }
    for (const offset of [-1, 0, 1]) {
      panel(offset === 0 ? 0xffc438 : teal, 0, 0.212 + offset * 0.241, 1.408, 2.985, 0.244, 0.085);
    }
  });
}

export function levisFerry() {
  return painted((panel) => {
    const blue = 0x0862b4,
      white = 0xfbfbef,
      night = 0x192d45,
      glass = 0x275375;
    // Open vehicle deck with a dark waterline and blue rubbing strake.
    for (const side of [-1, 1]) {
      const a = side < 0 ? 13.4 : 21.3,
        b = side < 0 ? 21.3 : 13.4;
      panel(night, 0, 0.45, side * 15.15, a, 1.32, 30.3, b);
      panel(blue, 0, 2.2, side * 15.15, a, 2.77, 30.3, b);
      panel(white, 0, 3.68, side * 15.15, a, 0.31, 30.3, b);
      panel(0x676d77, 0, 3.87, side * 15.15, a * 0.91, 0.16, 30.3, b * 0.91);
      for (const edge of [-1, 1]) {
        for (const at of [6, 16]) {
          panel(white, side * 8.35, 6.52, edge * at, 1.44, 5.5, 1.42);
          panel(0xe8a557, side * 6.46, 4.68, edge * at, 1.59, 1.31, 3.44);
        }
        panel(blue, side * 6.41, 13.29, edge * 20.19, 3.16, 1.01, 1.2);
        panel(white, side * 7.32, 10.77, edge * 10.83, 3.47, 2.94, 9.71);
      }
      // A narrow white handrail and rows of seats on the two passenger decks.
      for (const z of [-14, -11, -8, 7, 10, 13]) {
        panel(glass, 9.081 * side, 10.93, z, 0.25, 1.79, 2.49);
      }
      for (let i = -7; i <= 7; i++) {
        panel(white, 10 * side, 10.18, 2.89 * i, 0.19, 1.59, 0.19);
        if (Math.abs(i) > 2) panel(blue, 7.92 * side, 13.48, 2.34 * i, 1.42, 1.48, 1.44);
      }
      panel(white, side * 10, 10.99, 0, 0.22, 0.23, 41.49);
      panel(white, side * 9.28, 13.9, 0, 0.21, 0.27, 36.12);
      panel(blue, side * 9.43, 11.93, 0, 0.17, 0.74, 32);
      panel(0x3c4952, side * 4.68, 17.13, 0, 1.49, 2.63, 1.84);
    }
    panel(white, 0, 9.13, 0, 20.71, 0.83, 44);
    panel(white, 0, 10.98, 0, 9.72, 3.36, 26);
    panel(white, 0, 12.76, 0, 19.31, 0.59, 37.12);
    panel(white, 0, 14.11, 0, 7.83, 2.45, 9.6);
    panel(night, 0, 15.32, 0, 10.41, 1.81, 8.84);
    panel(white, 0, 16.52, 0, 11.35, 0.72, 9.79);
    panel(night, 0, 20.58, 0, 0.34, 8.54, 0.42);
    panel(white, 0, 21.21, 0, 6.9, 0.23, 0.23);
    panel(white, 0, 23.34, 0, 3.8, 0.27, 0.31);
    panel(0xffb95d, 0, 24.93, 0, 0.67, 0.69, 0.68);
  });
}

export function ferryWake() {
  return painted((panel) => {
    for (let j = 0; j < 12; j++) {
      for (const side of [-1, 1]) {
        panel(
          j < 3 ? 0xfceed8 : 0xbcd2d4,
          side * (7 + j * 1.13),
          0,
          j * 4.04,
          2.18 - j * 0.095,
          0.082,
          3.97,
        );
      }
      panel(0x96b7c9, 0, 0, j * 4.06, 10 - j * 0.61, 0.051, 2.73);
    }
  });
}

export function signBracket() {
  return painted((panel) => {
    const iron = 0x214438,
      brass = 0xd8a953;
    panel(iron, 0, -1.99, 0, 0.142, 4.93, 0.146);
    panel(iron, 1.03, 0.16, 0, 2.37, 0.106, 0.124);
    panel(brass, 2.13, 0.16, 0, 0.138, 0.19, 0.18);
    panel(brass, 0, 0.47, 0, 0.208, 0.14, 0.2);
    for (let i = 0; i < 9; i++) {
      const t = i / 8;
      panel(iron, 0.74 * t, -0.68 + Math.sqrt(t) * 0.79, 0, 0.14, 0.167, 0.125);
    }
  });
}
export function signFrame() {
  return painted((panel) => {
    panel(0x193d34, 0, -0.707, 0, 1.883, 0.97, 0.122);
    for (const x of [-0.69, 0.69]) {
      panel(0xd8a953, x, -0.071, 0, 0.049, 0.358, 0.064);
    }
  });
}
