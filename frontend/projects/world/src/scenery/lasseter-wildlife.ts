import type { OutbackModel } from './lasseter-model';

// The emu's feet stay planted as the neck reaches down and returns to the
// upright pose. All offsets are in metres from the centre of the pen.
export function emu(m: OutbackModel, time: number) {
  m.clearParts();
  const plumage = 0x4c3728,
    leg = 0x524137,
    skin = 0x26677a;
  const nod = Math.pow(0.5 + 0.5 * Math.cos(1.43 * time), 3);
  for (const side of [-1, 1]) {
    const z = 0.112 * side,
      foot = 0.12 * side;
    m.bone(leg, 0.071, foot, 0.054, z, 0.14, 0.464, z);
    m.bone(leg, 0.094, 0.14, 0.464, z, -0.034, 0.886, z);
    for (let j = -1; j <= 1; j++)
      m.bone(leg, 0.039, foot, 0.049, z, foot - 0.18, 0.027, z + j * 0.072);
  }
  m.shape(plumage, 0.018, 0.973, 0, 0.98, 0.662, 0.49, -0.22, true);
  for (let j = 0; j < 27; j++) {
    const a = j * 2.39;
    m.shape(
      [0x6d4932, 0x533f31, 0x3e302a, 0x776047][j % 4]!,
      0.058 + 0.376 * Math.cos(a),
      1.026 + 0.095 * Math.sin(j * 0.53),
      0.202 * Math.sin(a),
      0.353,
      0.422,
      0.106,
      0.39,
      true,
    );
  }
  const bend = -0.399 - 0.228 * nod,
    height = 1.45 - 0.306 * nod;
  const x = bend - 0.078 - 0.308 * nod,
    y = height + 0.349 - 0.52 * nod;
  m.bone(0x241f21, 0.173, -0.282, 1.058, 0, bend, height, 0);
  m.bone(skin, 0.115, bend, height, 0, x, y, 0);
  m.shape(0x231c18, x, y, 0, 0.242, 0.204, 0.176, -0.11, true);
  m.shape(
    0x272524,
    x - 0.135,
    y - 0.045 - 0.048 * nod,
    0,
    0.173,
    0.068,
    0.091,
    0.11 + 0.5 * nod,
    true,
  );
  for (const side of [-1, 1]) {
    m.shape(skin, x + 0.015, y - 0.072, 0.073 * side, 0.121, 0.092, 0.042, 0.14, true);
    m.shape(0xffac38, x - 0.025, y + 0.011, 0.089 * side, 0.043, 0.043, 0.02, 0, true);
    m.shape(0x161110, x - 0.032, y + 0.011, 0.096 * side, 0.023, 0.023, 0.009, 0, true);
  }
  m.flush();
  return y;
}

export function eagle(m: OutbackModel) {
  const umber = 0x301e18,
    tips = 0x1b1314;
  m.shape(umber, 0.021, 0, 0, 0.657, 0.201, 0.203, 0, true);
  m.shape(0x4b2d1a, 0.296, 0.015, 0, 0.245, 0.138, 0.146, 0.07, true);
  m.shape(0xe4ca99, 0.437, 0.016, 0, 0.132, 0.068, 0.082, -0.17, true);
  m.shape(0x282128, 0.492, -0.011, 0, 0.042, 0.071, 0.057, 0, true);
  for (const side of [-1, 1]) {
    for (let j = 0; j < 15; j++) {
      const t = j / 14;
      m.shape(
        j < 4 ? 0x644528 : umber,
        0.02 - 0.087 * t,
        0.065 * t,
        side * (0.113 + t * 0.686),
        0.424 - 0.12 * t,
        0.082,
        0.129,
        -0.052,
        true,
      );
      m.shape(
        tips,
        -0.139 - 0.069 * t,
        0.056 * t,
        side * (0.102 + t * 0.704),
        0.29,
        0.046,
        0.09,
        0.014,
        true,
      );
    }
    for (let j = 0; j < 7; j++) {
      const u = j / 6;
      m.bone(
        tips,
        0.052,
        0.049 - 0.226 * u,
        0.054,
        0.739 * side,
        0.165 - 0.499 * u,
        0.106 + Math.sin(Math.PI * u) * 0.052,
        side * (1.045 + 0.105 * Math.sin(Math.PI * u)),
      );
    }
  }
  for (let j = -4; j <= 4; j++)
    m.bone(tips, 0.051, -0.189, 0, 0.017 * j, -0.557 + 0.036 * Math.abs(j), -0.058, 0.051 * j);
  m.flush();
}

export function roo(m: OutbackModel) {
  const fur = 0x8c6851;
  m.shape(fur, 0, 0.197, 0, 0.86, 0.349, 0.421, 0.082, true);
  m.shape(fur, 0.412, 0.207, 0, 0.28, 0.217, 0.217, -0.11, true);
  m.shape(0x342622, 0.546, 0.172, 0, 0.116, 0.09, 0.107, 0, true);
  m.bone(fur, 0.116, -0.27, 0.14, 0, -0.81, 0.087, 0.159);
  m.bone(fur, 0.066, -0.81, 0.087, 0.159, -1.22, 0.054, 0.351);
  for (const side of [-1, 1]) {
    m.bone(fur, 0.077, 0.41, 0.208, 0.06 * side, 0.243, 0.267, 0.19 * side);
    m.shape(fur, -0.151, 0.159, 0.21 * side, 0.43, 0.221, 0.172, -0.38, true);
    m.bone(fur, 0.081, -0.144, 0.179, 0.21 * side, -0.493, 0.072, side * 0.379);
    m.bone(0x46352d, 0.059, -0.493, 0.072, side * 0.379, -0.201, 0.047, side * 0.51);
  }
  m.flush();
}

export function fan(m: OutbackModel) {
  m.shape(0x453027, 0, 0.303, 0, 0.062, 0.63, 0.062);
  m.shape(0xb37d48, 0, 0, 0, 0.399, 0.308, 0.399, 0, true);
  for (let j = 0; j < 4; j++) {
    const u = Math.cos((j * Math.PI) / 2),
      v = Math.sin((j * Math.PI) / 2);
    m.shape(
      0xf3d59c,
      0.648 * u,
      0,
      0.648 * v,
      0.184 + 0.811 * Math.abs(u),
      0.04,
      0.184 + 0.811 * Math.abs(v),
    );
  }
  m.flush();
}
