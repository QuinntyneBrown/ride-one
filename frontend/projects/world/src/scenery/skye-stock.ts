import { BufferGeometry, Color, Float32BufferAttribute } from 'three/webgpu';

/** Two reusable Highland cattle meshes and a whole Blackface ewe.
 * Local +Z points towards the muzzle. Only the cow's shoulder joint moves. */
export function skyeStock() {
  const points: number[] = [],
    colours: number[] = [],
    indices: number[] = [],
    uvs: number[] = [];
  const colour = new Color();
  // Fur coordinates stay within the copper flank of the supplied coat photograph.
  // The cap of the shoulder covers the moving neck, including at full extension.
  function part(
    tint: number,
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    rz: number,
    tilt = 0,
  ) {
    const first = points.length / 3;
    const c = Math.cos(tilt),
      s = Math.sin(tilt);
    colour.setHex(tint);
    const segments = 10;
    for (let i = 0; i <= 7; i++) {
      const lat = (i * Math.PI) / 7;
      for (let j = 0; j < segments; j++) {
        const a = (j * Math.PI * 2) / segments;
        const u = Math.sin(lat) * Math.cos(a),
          v = Math.cos(lat),
          w = Math.sin(lat) * Math.sin(a);
        const py = y + c * v * ry - s * w * rz,
          pz = z + s * v * ry + c * w * rz;
        points.push(x + u * rx, py, pz);
        uvs.push(0.615 - 0.142 * pz, 0.52 - 0.38 * (py - 0.8));
        const light = 0.83 + 0.17 * (v * c - w * s);
        colours.push(colour.r * light, colour.g * light, colour.b * light);
        if (i === 0) continue;
        const lo = first + i * segments + j,
          hi = first + i * segments + ((j + 1) % segments);
        indices.push(lo - segments, hi - segments, lo, hi - segments, hi, lo);
      }
    }
  }
  function build() {
    const shape = new BufferGeometry();
    shape.setAttribute('position', new Float32BufferAttribute(points, 3));
    shape.setAttribute('color', new Float32BufferAttribute(colours, 3));
    shape.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
    shape.setIndex(indices.slice());
    shape.computeVertexNormals();
    points.length = colours.length = indices.length = uvs.length = 0;
    return shape;
  }
  const black = 0x241d1a,
    ivory = 0xefdfbd,
    copper = 0xb15e2c;
  part(0xffffff, 0, 0.94, -0.04, 0.485, 0.57, 1.075);
  part(0xfff8f0, 0, 0.99, 0.62, 0.475, 0.58, 0.456);
  part(0xffe3c4, 0, 0.98, -0.71, 0.432, 0.53, 0.472);
  part(0xdda975, 0, 0.79, -1.145, 0.068, 0.562, 0.083, 0.14);
  part(0x955541, 0, 0.28, -1.22, 0.095, 0.178, 0.084, 0.08);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 16; i++) {
      part(
        i % 2 === 0 ? 0xeeb586 : 0xffd9a6,
        0.364 * side,
        0.733,
        -0.862 + 0.114 * i,
        0.089,
        0.31 + 0.063 * Math.sin(i * 5),
        0.088,
        -0.18 * Math.cos(i),
      );
    }
    const x = 0.262 * side;
    for (const z of [-0.707, 0.728]) {
      const step = 0.078 * side * Math.sign(z);
      part(0xeabe9b, x, 0.626, z, 0.166, 0.4, 0.171, -0.25);
      part(0xc69571, x, 0.334, z + step, 0.118, 0.295, 0.124, 0.13);
      part(black, x, 0.078, z + step + 0.04, 0.095, 0.087, 0.14);
    }
  }
  const barrel = build();
  // Coordinates relative to the neck pivot. The arc of the horns is wider than the head.
  part(copper, 0, -0.056, 0.26, 0.331, 0.386, 0.51, 0.58);
  part(0xba642e, 0, -0.259, 0.667, 0.293, 0.361, 0.307, 0.21);
  part(0xc78c63, 0, -0.436, 0.859, 0.199, 0.127, 0.153, 0.17);
  for (const side of [-1, 1]) {
    part(black, 0.085 * side, -0.432, 0.992, 0.032, 0.02, 0.018);
    part(black, 0.177 * side, -0.244, 0.89, 0.026, 0.035, 0.032);
    part(0x934e28, 0.278 * side, -0.094, 0.589, 0.142, 0.071, 0.097);
    for (let j = 0; j < 12; j++) {
      const t = j / 11,
        r = 0.077 - 0.055 * t;
      part(
        j > 9 ? 0x67442a : ivory,
        side * (0.19 + 0.497 * Math.sin(1.48 * t)),
        0.012 - 0.055 * Math.sin(4.73 * t) + 0.214 * t ** 5,
        0.641 + 0.13 * t,
        0.069 - 0.04 * t,
        r,
        r,
      );
    }
  }
  for (let j = -5; j <= 5; j++) {
    part(
      j % 2 === 0 ? 0xd48648 : 0xe6a15c,
      j * 0.046,
      -0.115,
      0.911 - 0.005 * j * j,
      0.049,
      0.203 + 0.03 * Math.sin(j * 2),
      0.077,
      -0.32,
    );
  }
  const poll = build();
  // White fleece, dark cheeks, narrow blaze and short curling horns.
  const cream = 0xeae3cd;
  part(cream, 0, 0.613, 0, 0.326, 0.391, 0.64);
  part(cream, 0, 0.611, 0.451, 0.296, 0.344, 0.269, 0.44);
  part(black, 0, 0.498, 0.686, 0.154, 0.212, 0.218, -0.34);
  part(cream, 0, 0.485, 0.862, 0.042, 0.145, 0.058, 0.46);
  part(black, 0, 0.335, 0.802, 0.117, 0.074, 0.126, 0.18);
  for (const s of [-1, 1]) {
    for (const z of [-0.33, 0.34]) {
      part(black, s * 0.174, 0.259, z, 0.062, 0.287, 0.067);
      part(cream, s * 0.174, 0.432, z, 0.109, 0.211, 0.126);
    }
    part(black, s * 0.191, 0.576, 0.697, 0.097, 0.054, 0.066);
    for (let j = 0; j < 8; j++) {
      const a = j * 0.56;
      part(
        0xb99a6c,
        s * 0.166,
        0.595 + 0.111 * Math.cos(a),
        0.674 - 0.094 * Math.sin(a),
        0.055,
        0.059 - 0.003 * j,
        0.052,
      );
    }
  }
  return { barrel, poll, ewe: build() };
}
