import { PragueModel } from './prague-model';

const brass = 0xe9b55b;
const cream = 0xffe9bf;
const steel = 0x2a2732;
const timber = 0x633222;
const glass = 0x35526a;
const red = 0xc63121;
const tau = 2 * Math.PI;

// Two independent wheels carry six figures each behind the jambs of the Orloj.
// Local X is rightward across the clock face, positive Z points toward the square.
export function procession(m: PragueModel, t: number) {
  m.clearParts();
  const angle = (t * tau) / 40;
  const robes = [0xbf3522, 0x169a81, 0x3f61a4, 0xac673a, 0x903f72, 0xefb23c];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6 + angle * side;
      const x = 1.42 * side + 0.85 * Math.sin(a),
        z = -1.12 + 0.84 * Math.cos(a);
      const robe = robes[(i + (side > 0 ? 3 : 0)) % 6]!;
      m.shape(robe, x, 0.51, z, 0.61, 1.16, 0.49, 0, true);
      m.shape(cream, x, 0.19, z + 0.17, 0.37, 0.59, 0.16, 0, true);
      m.shape(brass, x, 0.67, z, 0.61, 0.07, 0.49);
      m.shape(0xd4a070, x, 1.28, z, 0.42, 0.53, 0.38, 0, true);
      m.cylinder(brass, x, 1.33, z - 0.17, 0.31, 0.057);
      m.shape(i % 2 === 0 ? cream : timber, x, 1.14, z + 0.135, 0.29, 0.36, 0.23, 0, true);
      m.shape(timber, x, 1.47, z, 0.42, 0.19, 0.42, 0, true);
      m.bone(robe, 0.155, x + 0.19, 0.96, z, x + 0.36, 0.7, z + 0.05);
      m.bone(robe, 0.15, x + 0.36, 0.7, z + 0.05, x + 0.38, 1.01, z + 0.19);
      m.bone(robe, 0.15, x - 0.21, 0.94, z, x - 0.11, 0.66, z + 0.29);
      m.shape(brass, x + 0.4, 1.19, z + 0.21, 0.054, 0.93, 0.055);
      if (i % 2) m.shape(brass, x + 0.4, 1.45, z + 0.21, 0.36, 0.054, 0.051);
      else m.cylinder(brass, x + 0.4, 1.54, z + 0.19, 0.102, 0.06);
    }
  }
  m.flush();
  return angle;
}

// Shallow excursion boat with a broad glazed cabin and a low, open foredeck.
export function excursionBoat() {
  const m = new PragueModel(150, 45);
  m.shape(0x251c22, 0, 0.34, 0, 19.84, 1.82, 4.79, 0, true);
  m.shape(0x653320, 0, 0.92, 0, 18.91, 0.94, 4.74, 0, true);
  m.shape(0x422620, 0, 1.03, 0, 17.04, 0.23, 4.21);
  m.shape(0xf3dca4, -0.21, 1.22, 0, 13.63, 0.43, 4.12);
  m.shape(glass, -0.21, 2.04, 0, 13.53, 1.24, 4.11);
  m.shape(0xebdcb6, -0.21, 2.77, 0, 14.01, 0.23, 4.58);
  m.shape(cream, -0.21, 2.84, 0, 14.12, 0.56, 4.54, 0, true);
  for (const s of [-1, 1]) {
    const z = s * 2.092;
    m.shape(steel, -0.21, 1.41, z, 13.89, 0.179, 0.14);
    m.shape(brass, -0.21, 1.51, z, 13.81, 0.046, 0.14);
    m.shape(timber, -0.21, 2.59, z, 13.8, 0.13, 0.16);
    for (let i = 0; i <= 10; i++) {
      const x = -7 + i * 1.36;
      m.shape(timber, x, 2.01, z, 0.163, 1.18, 0.18);
      if (i < 10) {
        m.bone(timber, 0.095, x, 2.33, z, x + 0.311, 2.59, z);
        m.bone(timber, 0.095, x + 1.36, 2.33, z, x + 1.04, 2.59, z);
        m.shape(0xb2c8ca, x + 0.5, 2.11, z, 0.066, 0.77, 0.046, -0.29);
      }
      if (i % 2 === 0) m.shape(brass, x, 2.989, z, 0.05, 0.31, 0.05);
    }
    m.shape(brass, -0.21, 3.14, z, 13.81, 0.058, 0.063);
    for (let i = 0; i < 5; i++)
      m.shape(steel, -6.41 + i * 3.23, 0.97, z * 1.066, 0.31, 0.53, 0.37, 0.11, true);
    for (const side of [-1, 1]) {
      const x = side * 7.49;
      m.shape(brass, x, 1.72, s * 1.79, 2.02, 0.052, 0.049);
      m.shape(brass, x, 1.46, s * 1.79, 0.06, 0.56, 0.061);
      m.shape(cream, x, 1.84, s * 1.79, 0.21, 0.34, 0.21);
      m.shape(timber, x, 2.03, s * 1.79, 0.24, 0.067, 0.25);
      m.shape(timber, side * 6.83 - 0.18, 2, s * 0.69, 0.11, 1.21, 0.14);
    }
    m.shape(0xc9e6dc, -7.17, 0.013, s * 2.31, 10.12, 0.066, 0.39, 0, true);
  }
  for (let i = 0; i < 4; i++) m.shape(0x9d5b37, 7.05 + i * 0.39, 1.27, 0, 0.18, 0.15, 2.81);
  m.bone(timber, 0.074, -8, 1.16, 0, -8.9, 3.31, 0);
  m.shape(cream, -9.34, 3.12, 0, 1.11, 0.35, 0.063);
  m.shape(red, -9.34, 2.77, 0, 1.11, 0.35, 0.063);
  m.shape(0x253776, -8.95, 2.949, 0.07, 0.41, 0.48, 0.11, 0.75);
  m.flush();
  return m;
}

export function riverSwan() {
  const m = new PragueModel(0, 10, 0, 0x817d75);
  m.shape(0xfff4df, 0, 0.19, 0, 1.34, 0.45, 0.62, 0, true);
  for (const s of [-1, 1])
    m.shape(0xf0e7d9, -0.13, 0.327, s * 0.193, 1.04, 0.34, 0.27, -0.14, true);
  m.shape(0xfff6ea, 0.38, 0.426, 0, 0.26, 0.62, 0.216, -0.29, true);
  m.shape(cream, 0.42, 0.78, 0, 0.18, 0.41, 0.157, 0.18, true);
  m.shape(0xfff6e2, 0.53, 0.944, 0, 0.37, 0.22, 0.21, 0, true);
  m.shape(steel, 0.659, 0.927, 0, 0.16, 0.14, 0.19, 0, true);
  m.shape(0xec702d, 0.77, 0.878, 0, 0.27, 0.103, 0.109, -0.31, true);
  m.shape(0xb2d5d2, -0.47, 0.009, 0, 2.31, 0.041, 0.49, 0, true);
  m.flush();
  return m;
}

export function gull(m: PragueModel, t: number) {
  m.clearParts();
  const flap = 0.43 * Math.sin(t * 5.51) * Math.max(0, Math.sin(t * 0.69));
  m.shape(0xfff9e4, 0, 0, 0, 0.71, 0.19, 0.23, 0, true);
  m.shape(cream, 0.29, 0.07, 0, 0.23, 0.22, 0.22, 0, true);
  m.shape(0xcb792c, 0.44, 0.046, 0, 0.17, 0.049, 0.083);
  m.shape(cream, -0.36, 0.037, 0, 0.35, 0.05, 0.21, -0.2);
  for (const s of [-1, 1]) {
    const y = 0.17 + flap * 0.34;
    m.bone(0xeaeef1, 0.13, 0, 0, 0, -0.024, y, s * 0.42);
    m.bone(0xd0d5d9, 0.106, -0.024, y, s * 0.42, -0.194, flap * 0.77, s * 0.8);
    m.bone(0x314053, 0.059, -0.194, flap * 0.77, s * 0.8, -0.33, flap, s * 0.94);
  }
  m.rotation.z = 0.21 * Math.cos(0.73 * t);
  m.rotation.x = 0.34 * Math.sin(0.49 * t);
  m.flush();
}

export function millWheel() {
  const m = new PragueModel(120, 0, 3);
  m.cylinder(timber, 0, 0, 0, 0.32, 2.17);
  for (let i = 0; i < 24; i++) {
    const a = (tau * i) / 24,
      b = (tau * (i + 1)) / 24;
    const x = 3.76 * Math.cos(a),
      y = 3.76 * Math.sin(a);
    for (const z of [-0.62, 0.62]) {
      m.bone(0x75462f, 0.16, x, y, z, 3.76 * Math.cos(b), 3.76 * Math.sin(b), z);
      if (i % 2 === 0) m.bone(timber, 0.17, 0, 0, z, x, y, z);
    }
    m.shape(0x946043, x, y, 0, 0.66, 0.13, 1.52, a);
  }
  m.flush();
  return m;
}

// Tatra T3, separate bogies and a sprung diamond pantograph under the wire.
export function tatra() {
  const m = new PragueModel(210, 12, 18);
  m.shape(steel, 0, 0.49, 0, 11.38, 0.41, 1.94);
  m.shape(red, 0, 1.08, 0, 12.79, 1.05, 2.47);
  m.shape(cream, 0, 2.13, 0, 12.79, 1.41, 2.44);
  m.shape(0xd0c3af, 0, 2.9, 0, 13.12, 0.24, 2.51);
  m.shape(0xa29d8c, 0, 3.08, 0, 11.02, 0.19, 1.87);
  for (const s of [-1, 1]) {
    m.shape(red, 6.34 * s, 1.12, 0, 1.41, 1.09, 2.43, 0, true);
    m.shape(cream, 6.34 * s, 2.17, 0, 1.28, 1.68, 2.4, 0, true);
    m.shape(glass, 6.45 * s, 2.16, 0, 1.19, 1.22, 2.39, 0, true);
    m.shape(cream, 6.88 * s, 2.47, 0, 0.281, 0.39, 0.87);
    m.shape(steel, 6.996 * s, 2.47, 0, 0.099, 0.319, 0.72);
    m.shape(steel, s * 6.83, 0.78, 0, 0.28, 0.14, 1.93);
    m.shape(cream, s * 6.94, 1.42, 0, 0.16, 0.129, 1.71);
    m.shape(cream, s * 7.017, 2.03, 0, 0.069, 0.97, 0.065);
    m.shape(red, 0, 2.695, s * 1.231, 12.71, 0.084, 0.04);
    m.shape(cream, 0, 1.34, s * 1.248, 12.62, 0.053, 0.034);
    for (let i = 0; i < 10; i++) {
      const x = -5.61 + 1.242 * i;
      m.shape(glass, x, 2.09, s * 1.23, 1.092, 0.91, 0.066);
      m.shape(steel, x, 2.367, s * 1.28, 1.09, 0.045, 0.04);
      m.shape(0xa2c5c4, x + 0.14, 2.07, s * 1.276, 0.087, 0.69, 0.03, -0.34);
    }
    for (const x of [-4.16, -2.26, 2.26, 4.16]) {
      m.cylinder(steel, x, 0.359, s * 0.72, 0.319, 0.169);
      m.cylinder(0x827670, x, 0.359, s * 0.82, 0.163, 0.05);
    }
    for (const side of [-1, 1]) {
      m.shape(0xffda77, s * 6.99, 1.18, side * 0.51, 0.19, 0.24, 0.24, 0, true);
      m.bone(
        steel,
        0.087,
        -3.8,
        s === 1 ? 3.19 : 5.15,
        side * 0.31,
        -3.8 + s * 1.1,
        4.22,
        side * 0.31,
      );
      m.bone(
        steel,
        0.087,
        -3.8,
        s === 1 ? 5.15 : 3.19,
        side * 0.31,
        -3.8 + s * 1.1,
        4.22,
        side * 0.31,
      );
    }
    // Route number 23, built from small lit segments on each end.
    for (const side of [-1, 1]) {
      const z = side * 0.147;
      for (const y of [2.352, 2.469, 2.586]) m.shape(cream, s * 7.069, y, z, 0.026, 0.028, 0.172);
      m.shape(cream, s * 7.069, 2.526, z - s * 0.077, 0.027, 0.129, 0.021);
      m.shape(cream, s * 7.069, 2.41, z + side * 0.077, 0.027, 0.129, 0.021);
    }
  }
  for (const x of [-5.58, -0.67, 5.52]) {
    const z = -1.265;
    m.shape(0xe8b644, x, 1.637, z, 1.28, 1.89, 0.096);
    for (let i = 0; i < 4; i++) {
      m.shape(steel, x + (i - 1.5) * 0.307, 1.639, z - 0.068, 0.263, 1.76, 0.052);
      m.shape(glass, x + (i - 1.5) * 0.307, 1.769, z - 0.11, 0.223, 1.27, 0.049);
    }
  }
  m.shape(steel, -3.8, 5.15, 0, 0.094, 0.069, 1.58);
  m.flush();
  return m;
}
