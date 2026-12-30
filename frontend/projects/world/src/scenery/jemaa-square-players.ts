import {
  Group,
  Mesh,
  TorusGeometry,
  CylinderGeometry,
  type MeshLambertMaterial,
} from 'three/webgpu';
import { MedinaParts } from './jemaa-square-model';

const ivory = 0xffe7bd,
  bronze = 0xe8a34f,
  orange = 0xde5929,
  cotton = 0xf1ece5,
  ink = 0x282234;

/** A small halqa on a street carpet. All three players are original figures. */
export function squarePlayers(paint: MeshLambertMaterial) {
  const root = new Group(),
    seats = new MedinaParts(),
    piper = new MedinaParts(),
    arm = new MedinaParts();
  // Two musicians sit with crossed legs. The player keeping time sits on a stool.
  const pipeX = -1.16;
  function upper(m: MedinaParts, x: number, base: number, hue: number, cuff: number, face: number) {
    m.tube(x, base + 0.31, 0, 0.268, 0.216, 0.587, hue, 12);
    m.oval(x, base + 0.565, 0, 0.294, 0.151, 0.151, hue);
    m.tube(x, base + 0.099, 0, 0.276, 0.254, 0.123, cuff);
    m.oval(x, base + 0.688, 0, 0.098, 0.127, 0.098, face);
    m.oval(x, base + 0.863, 0.027, 0.146, 0.175, 0.148, face);
    m.oval(x, base + 0.786, 0.096, 0.133, 0.109, 0.103, ink);
    m.oval(x, base + 0.851, 0.167, 0.027, 0.044, 0.033, face);
    for (const s of [-1, 1]) {
      m.oval(x + 0.136 * s, base + 0.865, 0.018, 0.033, 0.046, 0.03, face);
      m.oval(x + 0.058 * s, base + 0.885, 0.167, 0.019, 0.012, 0.009, ink);
      m.bar(x, base + 0.465, 0.224, x + s * 0.126, base + 0.66, 0.092, 0.013, bronze);
    }
    m.bar(x, base + 0.478, 0.226, x, base + 0.253, 0.246, 0.012, bronze);
    m.oval(x, base + 0.994, 0.012, 0.18, 0.115, 0.17, cuff);
    m.tube(x, base + 0.963, 0.012, 0.191, 0.179, 0.059, hue);
  }
  function folded(x: number, hue: number) {
    seats.oval(x, 0.206, 0.01, 0.282, 0.189, 0.203, hue);
    for (const side of [-1, 1]) {
      const knee = x + side * 0.3;
      seats.bar(x + side * 0.087, 0.207, 0.067, knee, 0.172, 0.348, 0.128, hue);
      seats.bar(knee, 0.172, 0.348, x - side * 0.073, 0.118, 0.504, 0.095, hue);
      seats.oval(x + side * 0.138, 0.105, 0.534, 0.131, 0.063, 0.074, bronze);
    }
  }
  // A flared double reed. Its bell and both hands follow the player's sway at the hips.
  const pipeSkin = 0xb87354;
  folded(pipeX, 0xf9bd27);
  upper(piper, 0, 0, 0xf9bd27, ivory, pipeSkin);
  piper.bar(0, 0.815, 0.17, 0, 0.631, 0.894, 0.032, ink);
  piper.bar(0, 0.721, 0.485, 0, 0.653, 0.808, 0.05, bronze);
  piper.add(new CylinderGeometry(0.175, 0.042, 0.32, 18).rotateX(1.82), 0, 0.611, 0.957, bronze);
  piper.add(new CylinderGeometry(0.139, 0.14, 0.028, 18).rotateX(1.82), 0, 0.571, 1.113, ink);
  for (const s of [-1, 1]) {
    const x = s * 0.329,
      z = 0.541 + s * 0.082;
    piper.bar(s * 0.238, 0.576, 0.044, x, 0.352, 0.327, 0.09, ivory);
    piper.bar(x, 0.352, 0.327, s * 0.047, 0.694, z, 0.062, pipeSkin);
    piper.oval(s * 0.04, 0.711, z, 0.064, 0.077, 0.073, pipeSkin);
    for (let j = 0; j < 3; j++)
      piper.bar(
        s * 0.06,
        0.768,
        z + 0.032 * j - 0.04,
        -s * 0.018,
        0.763,
        z + 0.032 * j - 0.032,
        0.014,
        pipeSkin,
      );
  }
  const x = 1.15,
    skin = 0x935238;
  const drumhead = 0xf1bf75;
  for (const side of [-1, 1]) {
    seats.bar(x + 0.171 * side, 0.031, -0.114, x + 0.171 * side, 0.54, 0, 0.054, ink);
    seats.bar(x + 0.135 * side, 0.602, 0.009, x + 0.22 * side, 0.543, 0.454, 0.111, 0x25625f);
    seats.bar(x + 0.22 * side, 0.543, 0.454, x + 0.25 * side, 0.096, 0.447, 0.094, 0x25625f);
    seats.oval(x + 0.25 * side, 0.09, 0.532, 0.089, 0.073, 0.151, bronze);
  }
  seats.tube(x, 0.498, 0, 0.246, 0.246, 0.115, ink);
  upper(seats, x, 0.541, 0x188780, orange, skin);
  seats.bar(x + 0.21, 1.08, 0.096, x + 0.398, 0.87, 0.186, 0.086, 0x188780);
  seats.bar(x + 0.398, 0.87, 0.186, x + 0.394, 0.911, 0.49, 0.059, skin);
  seats.oval(x + 0.39, 0.91, 0.491, 0.074, 0.071, 0.066, skin);
  // Front ring, inlaid shell and tension pegs of a frame drum.
  const drumX = x + 0.084;
  seats.add(
    new CylinderGeometry(0.296, 0.296, 0.122, 24).rotateX(Math.PI / 2),
    drumX,
    1.002,
    0.46,
    0x9a3c27,
  );
  seats.add(
    new CylinderGeometry(0.27, 0.27, 0.032, 24).rotateX(Math.PI / 2),
    drumX,
    1.002,
    0.526,
    drumhead,
  );
  for (const [radius, tint] of [
    [0.282, bronze],
    [0.225, orange],
    [0.061, ink],
  ] as const) {
    seats.add(new TorusGeometry(radius, 0.009, 5, 24), drumX, 1.002, 0.545, tint);
  }
  for (let j = 0; j < 14; j++) {
    const a = (j * Math.PI) / 7;
    seats.oval(
      drumX + 0.25 * Math.cos(a),
      1.002 + 0.25 * Math.sin(a),
      0.542,
      0.011,
      0.011,
      0.009,
      ink,
    );
  }
  seats.bar(x - 0.216, 1.104, 0.06, x - 0.302, 0.852, 0.521, 0.082, 0x188780);
  // The elbow stays just in front of the drum skin. The hand recoils and strikes.
  arm.bar(0, 0, 0, 0.291, 0.124, 0.049, 0.057, skin);
  arm.oval(0.31, 0.122, 0.051, 0.09, 0.06, 0.035, skin);
  for (let j = 0; j < 4; j++)
    arm.bar(0.316, 0.09 + 0.022 * j, 0.047, 0.39, 0.106 + 0.023 * j, 0.03, 0.011, skin);
  const centreSkin = 0x733d2b;
  folded(0, 0xa52636);
  upper(seats, 0, 0.201, 0xa52636, 0xe9e2d8, centreSkin);
  for (const s of [-1, 1]) {
    seats.bar(s * 0.225, 0.764, 0.073, s * 0.318, 0.437, 0.117, 0.094, cotton);
    seats.bar(s * 0.318, 0.437, 0.117, s * 0.208, 0.558, 0.359, 0.068, centreSkin);
    seats.oval(s * 0.205, 0.56, 0.39, 0.063, 0.079, 0.091, centreSkin);
    for (const y of [0.486, 0.676]) seats.oval(s * 0.205, y, 0.423, 0.081, 0.086, 0.032, bronze);
  }
  const basket = -0.26;
  // The basket supports a painted wooden serpent with a gold collar.
  seats.tube(basket, 0.126, 0.98, 0.227, 0.314, 0.206, bronze, 16);
  for (let i = 0; i < 4; i++) {
    seats.add(
      new TorusGeometry(0.244 + 0.024 * i, 0.021, 5, 16).rotateX(Math.PI / 2),
      basket,
      0.055 + 0.057 * i,
      0.98,
      i % 2 ? bronze : 0x894626,
    );
  }
  seats.tube(basket, 0.234, 0.98, 0.278, 0.272, 0.016, ink);
  for (let j = 0; j < 11; j++) {
    const path = (n: number) => basket + 0.094 * Math.sin(0.584 * n);
    seats.bar(
      path(j),
      0.24 + j * 0.058,
      0.987,
      path(j + 1),
      0.24 + (j + 1) * 0.058,
      0.987,
      0.044,
      0x27263a,
    );
  }
  seats.oval(basket, 0.786, 0.986, 0.145, 0.151, 0.054, ink);
  seats.oval(basket, 0.912, 1.012, 0.091, 0.077, 0.084, ink);
  seats.oval(basket, 0.764, 1.037, 0.063, 0.125, 0.014, bronze);
  for (const side of [-1, 1])
    seats.oval(basket + side * 0.048, 0.933, 1.081, 0.013, 0.013, 0.013, bronze);
  const base = new Mesh(seats.finish(), paint),
    player = new Mesh(piper.finish(), paint),
    beat = new Mesh(arm.finish(), paint);
  beat.position.set(x - 0.302, 0.852, 0.551);
  player.position.set(pipeX, 0.202, 0);
  root.add(base, player, beat);
  return { root, base, player, beat };
}
