import type { PamplonaModel } from './pamplona-model';

const red = 0xcc162a,
  cotton = 0xfff9eb,
  slate = 0x263049;
const tones = [0xcd8868, 0x91563b, 0xefb187, 0xcc8864];
const hair = [0x38231b, 0x262128, 0x855134, 0x2d211b];

function torso(m: PamplonaModel, hip: number, i: number, lean: number, uniform = 0) {
  const skin = tones[i % 4]!,
    shirt = uniform === 1 ? 0x33865b : uniform === 2 ? slate : cotton;
  const belt = uniform ? slate : red;
  m.shape(shirt, lean * 0.42, hip + 0.297, 0, 0.337, 0.715, 0.467, -lean, true);
  m.shape(shirt, lean * 0.71, hip + 0.423, 0, 0.274, 0.246, 0.541, -lean, true);
  m.shape(belt, 0.018, hip + 0.063, 0, 0.343, 0.108, 0.471, -lean, true);
  m.shape(skin, lean, hip + 0.633, 0, 0.143, 0.18, 0.16, 0, true);
  m.shape(skin, lean + 0.019, hip + 0.787, 0, 0.248, 0.328, 0.243, -0.09, true);
  m.shape(skin, lean + 0.134, hip + 0.769, 0, 0.065, 0.066, 0.06, 0, true);
  m.shape(hair[i % 4]!, lean - 0.019, hip + 0.879, 0, 0.275, 0.197, 0.265, -0.21, true);
  m.shape(hair[i % 4]!, lean - 0.079, hip + 0.808, 0, 0.12, 0.219, 0.244, -0.11, true);
  if (!uniform) {
    m.shape(red, lean, hip + 0.589, 0, 0.335, 0.092, 0.359, -0.06, true);
    m.bone(red, 0.08, lean - 0.135, hip + 0.6, 0.048, lean - 0.257, hip + 0.412, 0.129);
    m.bone(red, 0.055, 0, hip + 0.065, 0.221, -0.14, hip - 0.23, 0.276);
    if (i % 4 === 2) m.shape(red, lean, hip + 0.947, 0, 0.347, 0.108, 0.312, 0.18, true);
  } else {
    m.shape(shirt, 0, hip + 0.932, 0, 0.27, 0.144, 0.27, 0, true);
    m.shape(shirt, 0.128, hip + 0.899, 0, 0.154, 0.021, 0.219);
    m.shape(0xffec62, 0.158, hip + 0.367, 0, 0.03, 0.072, 0.4);
    m.shape(0xffec62, -0.158, hip + 0.367, 0, 0.03, 0.072, 0.4);
  }
  return skin;
}

export function staff(m: PamplonaModel, uniform: number) {
  const skin = torso(m, 0.864, uniform, 0, uniform);
  for (const s of [-1, 1]) {
    m.bone(slate, 0.162, 0, 0.89, s * 0.105, 0.025, 0.097, s * 0.174);
    m.shape(slate, 0.059, 0.066, s * 0.174, 0.329, 0.147, 0.17, 0, true);
    m.bone(uniform === 1 ? 0x33865b : slate, 0.126, 0, 1.352, s * 0.218, 0.08, 1.11, s * 0.233);
    m.bone(skin, 0.094, 0.08, 1.11, s * 0.233, 0.241, 1.13, s * 0.146);
  }
  if (uniform === 1) {
    m.shape(cotton, 0.174, 1.18, 0, 0.034, 0.263, 0.264);
    m.shape(red, 0.196, 1.18, 0, 0.013, 0.19, 0.069);
    m.shape(red, 0.196, 1.18, 0, 0.013, 0.069, 0.19);
  }
  m.flush();
}

// The heel stays down during stance. Locate the knee at the intersection of
// equal-length thigh and calf arcs, then swing the opposite arm forward.
export function run(m: PamplonaModel, phase: number, i: number) {
  m.clearParts();
  const hip = 0.845 + 0.029 * Math.cos(2 * phase),
    lean = 0.148;
  const skin = torso(m, hip, i, lean);
  m.shape(0x514544, 0, 0.007, 0, 1.04, 0.012, 0.438, 0, true);
  let paper = 0;
  for (const s of [-1, 1]) {
    const swing = Math.sin(phase) * s,
      lift = Math.max(0, Math.cos(phase) * s);
    const foot = 0.35 * swing - 0.18 * lift,
      heel = 0.095 + 0.31 * lift * lift;
    const dz = s * 0.12,
      drop = hip - heel;
    const k = Math.sqrt(Math.max(0, 0.44 ** 2 / (drop * drop + foot * foot) - 0.25));
    const knee = foot * 0.5 + drop * k,
      height = hip - drop * 0.5 + foot * k;
    m.bone(cotton, 0.169, 0, hip, dz, knee, height, dz);
    m.bone(i % 3 ? 0xe9e4db : skin, 0.122, knee, height, dz, foot, heel, dz);
    m.shape(
      i % 2 ? red : slate,
      foot + 0.064,
      heel - 0.023,
      dz,
      0.34,
      0.131,
      0.152,
      -0.65 * lift,
      true,
    );
    const angle = -0.39 - 0.8 * swing;
    const elbow = lean * 0.74 + 0.31 * Math.sin(angle),
      y = hip + 0.471 - 0.31 * Math.cos(angle),
      z = s * 0.258;
    const hand = elbow + 0.278 * Math.cos(angle + 0.48),
      wrist = y + 0.278 * Math.sin(angle + 0.48);
    m.bone(cotton, 0.133, lean * 0.74, hip + 0.471, s * 0.216, elbow, y, z);
    m.bone(skin, 0.098, elbow, y, z, hand, wrist, z);
    if (s > 0) {
      paper = angle + 0.21;
      const dx = Math.sin(paper),
        dy = Math.cos(paper);
      m.bone(
        0xf7efd9,
        0.073,
        hand + 0.095 * dx,
        wrist - 0.095 * dy,
        z,
        hand - 0.434 * dx,
        wrist + 0.434 * dy,
        z,
      );
      for (const v of [0.217, 0.353])
        m.bone(
          0x353746,
          0.081,
          hand - v * dx,
          wrist + v * dy,
          z,
          hand - (v + 0.012) * dx,
          wrist + (v + 0.012) * dy,
          z,
        );
    }
    m.shape(skin, hand, wrist, z, 0.113, 0.142, 0.124, 0, true);
  }
  m.flush();
  return paper;
}

export function cheer(m: PamplonaModel, time: number, index: number) {
  m.clearParts();
  const skin = torso(m, 0.848, index, 0.07);
  const wave = Math.sin(time * 4.2 + index) * 0.45;
  for (const s of [-1, 1]) {
    m.bone(cotton, 0.17, 0, 0.896, 0.11 * s, 0.074, 0.086, 0.14 * s);
    const z = 0.37 * s;
    const hand = z + 0.32 * Math.sin(wave),
      h = 1.6 + 0.32 * Math.cos(wave);
    m.bone(cotton, 0.138, 0.05, 1.35, 0.209 * s, 0.15, 1.6, z);
    m.bone(skin, 0.088, 0.15, 1.6, z, 0.18, h, hand);
    m.shape(skin, 0.18, h, hand, 0.113, 0.167, 0.119, 0, true);
    if (index % 2 === 0) m.bone(red, 0.076, 0.18, h, hand, 0.18, h, hand - z);
  }
  m.flush();
  return wave;
}

// Hang the cloth from one fixed edge. Each fold starts at the previous
// fold's moving end. The drape lifts more at its free edge.
export function drape(m: PamplonaModel, time: number, index: number) {
  m.clearParts();
  const flag = index !== 0;
  let x = 0,
    y = 0,
    angle = 0;
  const length = flag ? 0.383 : 0.22;
  if (flag) m.bone(0x956438, 0.066, 0.93, -3.43, 0, 0, 0.42, 0);
  else m.bone(slate, 0.058, 0.13, 0, 0, 0.13, 0, 5.52);
  for (let j = 0; j < 9; j++) {
    angle = (flag ? 0.14 : 0.04) + 0.28 * Math.sin(time * 2.63 + index - j * 0.53);
    const dx = -Math.sin(angle) * length,
      dy = -Math.cos(angle) * length;
    const c = index === 4 ? 0x23624e : index === 2 && j > 1 && j < 7 ? 0xffbe17 : red;
    m.shape(c, x + dx * 0.5, y + dy * 0.5, 0, 0.071, length + 0.024, flag ? 1.09 : 0.91, -angle);
    if (j === 7)
      m.shape(0xffcb4a, x + dx * 0.63, y + dy * 0.63, 0, 0.084, 0.053, flag ? 1.09 : 0.91, -angle);
    x += dx;
    y += dy;
  }
  m.flush();
  return angle;
}
