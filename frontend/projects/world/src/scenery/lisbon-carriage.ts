import { BufferGeometry, CylinderGeometry, Float32BufferAttribute } from 'three/webgpu';
import { LisbonModel } from './lisbon-model';

const ivory = 0xffedcf;
const dark = 0x302932;
const burgundy = 0x7d3029;
const teak = 0x69321c;

function rimPoint(edge: number, end: number) {
  const angle = (Math.PI * edge) / 8;
  return [-1.155 * Math.cos(angle), end * (3.18 + 0.766 * Math.sin(angle))] as const;
}

/** Unroll the divided windows and the enamel route indicator onto the rounded ends. */
export function enamel() {
  const corners: number[] = [],
    uv: number[] = [],
    index: number[] = [];
  const panel = (a: readonly number[], b: readonly number[], left: number, right: number) => {
    const n = corners.length / 3;
    corners.push(a[0]!, 0.61, a[1]!, b[0]!, 0.61, b[1]!, b[0]!, 2.97, b[1]!, a[0]!, 2.97, a[1]!);
    uv.push(left, 0.003, right, 0.003, right, 0.997, left, 0.997);
    index.push(n, n + 1, n + 2, n, n + 2, n + 3);
  };
  for (const end of [-1, 1]) {
    const e = end === 1 ? 8 : 0;
    panel(rimPoint(e, end), rimPoint(e, -end), 0.003, 0.497);
    for (let j = 0; j < 8; j++) {
      const first = end === 1 ? j : 8 - j;
      panel(
        rimPoint(first, end),
        rimPoint(first + end, end),
        0.503 + (0.494 * j) / 8,
        0.503 + (0.494 * (j + 1)) / 8,
      );
    }
  }
  const panels = new BufferGeometry();
  panels.setAttribute('position', new Float32BufferAttribute(corners, 3));
  panels.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  panels.setIndex(index);
  return panels;
}

function passengers(m: LisbonModel, side: number) {
  for (const j of [1, 2, 3]) {
    if (side < 0 && j === 2) continue;
    const z = 1.27 * (j - 2);
    m.oval(
      side * 1.151,
      1.64,
      z,
      0.016,
      0.25,
      0.275,
      j === 1 ? 0x347073 : j === 2 ? 0x873e39 : 0x574463,
    );
    m.oval(side * 1.159, 1.992, z, 0.013, 0.182, 0.151, j === 3 ? 0x976448 : 0xc99469);
    m.oval(side * 1.16, 2.114, z - 0.03, 0.022, 0.106, 0.171, j === 1 ? 0x39272c : 0x5b4236);
  }
}

/** Drivers and passengers are shallow relief behind the raised glazing frames. */
export function carriage() {
  const m = new LisbonModel();
  m.box(0, 0.522, 0, 2.18, 0.196, 6.48, dark);
  m.box(0, 0.691, 0, 2.323, 0.16, 6.489, burgundy);
  m.box(0, 3, 0, 2.378, 0.133, 6.382, ivory);
  m.box(0, 3.1, 0, 2.15, 0.094, 6.14, 0x823528);
  m.box(0, 3.18, 0, 1.86, 0.108, 5.84, 0xebe0c5);
  for (const sign of [-1, 1]) {
    const end = sign * 3.18;
    m.add(new CylinderGeometry(1, 1, 1, 24).scale(1.188, 0.133, 0.81), 0, 3, end, ivory);
    m.add(new CylinderGeometry(1, 1, 1, 24).scale(1.145, 0.14, 0.81), 0, 0.573, end, dark);
    m.box(0, 0.51, 3.956 * sign, 1.62, 0.132, 0.23, dark);
    m.box(0, 0.495, 4.082 * sign, 1.46, 0.029, 0.03, 0xb5b1a2);
    m.box(0, 0.342, 3.91 * sign, 0.23, 0.21, 0.42, 0x343238);
    for (let j = 0; j < 8; j++) {
      const [ax, az] = rimPoint(j, sign),
        [bx, bz] = rimPoint(j + 1, sign);
      m.bar(ax, 0.731, az, bx, 0.731, bz, 0.06, burgundy);
      m.bar(ax, 1.543, az, bx, 1.543, bz, 0.041, teak);
      m.bar(ax, 1.608, az, bx, 1.608, bz, 0.017, ivory);
    }
    for (const j of [1, 4, 7]) {
      const [x, z] = rimPoint(j, sign);
      m.box(x, 2.06, z, 0.06, 0.984, 0.059, ivory);
    }
    const side = 1.176 * sign;
    m.box(side, 1.536, 0, 0.034, 0.075, 6.34, teak);
    m.box(side, 1.603, 0, 0.021, 0.041, 6.34, ivory);
    passengers(m, sign);
    for (let i = 0; i <= 5; i++) m.box(side, 2.114, 1.265 * (i - 2.5), 0.04, 1.051, 0.06, ivory);
    for (let i = 0; i < 7; i++)
      m.box(0.66 * sign, 3.27, 0.331 * i - 0.96, 0.225, 0.075, 0.149, 0x8e8176);
    for (const direction of [-1, 1]) {
      const door = direction * 2.54;
      m.box(side, 0.997, door, 0.031, 0.743, 0.968, teak);
      m.box(side * 1.01, 0.998, door, 0.035, 0.62, 0.89, 0xdda62a);
      m.bar(side * 1.02, 0.81, door, side * 1.02, 1.53, door, 0.024, ivory);
      m.box(1.083 * sign, 0.37, door, 0.296, 0.091, 1.07, dark);
      m.box(1.196 * sign, 0.397, door, 0.063, 0.085, 1.07, 0xdec886);
      m.oval(0.858 * sign, 1.206, direction * 3.736, 0.076, 0.08, 0.076, 0xb62d19);
    }
    m.bar(0.29 * sign, 3.365, 0.16, 0.29 * sign, 4.411, 0.98, 0.035, dark);
    m.bar(0.29 * sign, 4.411, 0.98, 0.29 * sign, 5.453, 0.09, 0.034, dark);
  }
  m.box(0, 3.345, 0.16, 0.788, 0.255, 1.04, 0x464649);
  m.box(0, 5.451, 0.09, 1.002, 0.065, 0.092, dark);
  // Cap brim, collar, hands and a pair of brass-edged shades reading through the curved glass.
  m.oval(0.431, 1.757, -3.886, 0.293, 0.206, 0.052, 0x21364a);
  m.oval(0.431, 1.95, -3.912, 0.077, 0.097, 0.07, 0x96593f);
  m.oval(0.438, 2.072, -3.91, 0.124, 0.158, 0.068, 0xbd8151);
  m.oval(0.431, 2.196, -3.927, 0.159, 0.077, 0.069, 0x243347);
  m.oval(0.431, 2.143, -3.966, 0.163, 0.023, 0.081, 0x141c26);
  m.oval(0.431, 2.19, -4, 0.041, 0.034, 0.009, 0xd49b51);
  m.bar(0.32, 2.089, -3.98, 0.55, 2.089, -3.98, 0.011, 0xab865a);
  for (const edge of [-1, 1]) {
    m.oval(0.433 + 0.058 * edge, 2.082, -3.973, 0.047, 0.031, 0.013, 0x332d31);
    m.bar(0.43 + 0.103 * edge, 1.929, -3.951, 0.43, 1.769, -3.963, 0.022, 0xf1dfc4);
    m.bar(0.43 + 0.218 * edge, 1.831, -3.931, 0.43 + 0.281 * edge, 1.687, -3.947, 0.062, 0x273956);
    m.oval(0.431 + 0.199 * edge, 1.698, -3.999, 0.065, 0.041, 0.025, 0xb2815f);
    m.bar(0.091 * edge, 1.532, -3.961, 0.892 * edge, 1.532, -3.709, 0.027, teak);
  }
  m.bar(0.38, 2.001, -3.975, 0.45, 1.996, -3.975, 0.009, 0x7c422f);
  for (const [z, r, tint] of [
    [3.909, 0.263, teak],
    [3.988, 0.199, 0xe6ac56],
    [4.035, 0.152, 0xffe79e],
    [4.069, 0.119, 0xffffe7],
  ] as const)
    m.oval(0, 1.136, -z, r, r, 0.085, tint);
  return m.finish();
}

/** A pair of flanged, 700 mm steel wheels and their bright crank pins. */
export function axle() {
  const m = new LisbonModel();
  m.bar(-0.45, 0, 0, 0.45, 0, 0, 0.067, dark);
  for (const side of [-1, 1]) {
    for (const [x, r, depth, tint] of [
      [0.44, 0.35, 0.118, 0x413f40],
      [0.498, 0.305, 0.012, 0xbebbae],
      [0.513, 0.247, 0.031, 0x393d46],
      [0.533, 0.094, 0.038, 0x978776],
    ] as const)
      m.add(new CylinderGeometry(r, r, depth, 18).rotateZ(Math.PI / 2), side * x, 0, 0, tint);
    for (let j = 0; j < 6; j++) {
      const a = (j * Math.PI) / 3;
      m.bar(
        0.539 * side,
        0,
        0,
        0.539 * side,
        0.231 * Math.cos(a),
        0.231 * Math.sin(a),
        0.024,
        0x786f65,
      );
    }
    m.oval(0.544 * side, 0.141, 0, 0.035, 0.043, 0.043, ivory);
  }
  return m.finish();
}
