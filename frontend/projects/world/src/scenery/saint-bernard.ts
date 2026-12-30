import { BufferGeometry, Color, Float32BufferAttribute } from 'three/webgpu';

// A short-haired hospice dog, looking down the road (+Z). The neck ruff
// overlaps the yaw joint so the head can turn without displacing the paws.
export function saintBernard() {
  const vertices: number[] = [],
    indices: number[] = [],
    colours: number[] = [];
  const white = 0xfff8e6,
    saddle = 0xbb5b23,
    ear = 0x4e291c,
    mask = 0x301e1c;
  const colour = new Color();
  function coat(
    tint: number,
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    depth: number,
    tilt = 0,
  ) {
    const base = vertices.length / 3;
    const c = Math.cos(tilt),
      s = Math.sin(tilt);
    colour.setHex(tint);
    for (let ring = 0; ring <= 8; ring++) {
      const lat = (Math.PI * ring) / 8;
      const up = Math.cos(lat);
      for (let j = 0; j < 12; ++j) {
        const angle = (j * Math.PI) / 6;
        const dx = Math.cos(angle) * Math.sin(lat);
        const dz = Math.sin(angle) * Math.sin(lat);
        vertices.push(
          x + width * dx,
          y + c * up * height - s * dz * depth,
          z + s * up * height + c * dz * depth,
        );
        const shade = 0.69 + 0.27 * (up * c - dz * s) - 0.13 * dx;
        colours.push(colour.r * shade, colour.g * shade, colour.b * shade);
        if (!ring) continue;
        const a = base + ring * 12 + j,
          b = base + ring * 12 + ((j + 1) % 12);
        indices.push(a - 12, b - 12, a, b - 12, b, a);
      }
    }
  }
  function combine() {
    const mesh = new BufferGeometry();
    mesh.setAttribute('position', new Float32BufferAttribute(vertices, 3));
    mesh.setAttribute('color', new Float32BufferAttribute(colours, 3));
    mesh.setIndex([...indices]);
    vertices.length = colours.length = indices.length = 0;
    return mesh;
  }
  // Full chest, saddle, belly and a low heavy tail.
  coat(white, 0, 0.54, 0, 0.159, 0.182, 0.414);
  coat(saddle, 0, 0.621, -0.033, 0.194, 0.203, 0.426);
  coat(white, 0, 0.597, 0.3, 0.194, 0.289, 0.202, 0.23);
  coat(saddle, 0, 0.555, -0.478, 0.067, 0.25, 0.066, 0.55);
  coat(white, 0, 0.296, -0.593, 0.061, 0.161, 0.059, 0.24);
  for (const side of [-1, 1]) {
    const x = 0.117 * side,
      stance = 0.029 * side;
    coat(saddle, x, 0.489, -0.265, 0.102, 0.217, 0.133, -0.29);
    coat(white, x, 0.283, -0.284 + stance, 0.065, 0.155, 0.08, 0.47);
    coat(white, x, 0.144, -0.335 + stance, 0.048, 0.127, 0.053, -0.13);
    coat(white, x, 0.254, 0.307 - stance, 0.063, 0.234, 0.068, -0.05);
    coat(white, x, 0.054, -0.289 + stance, 0.068, 0.054, 0.093);
    coat(white, x, 0.054, 0.356 - stance, 0.068, 0.054, 0.093);
  }
  coat(0xbe1821, 0, 0.77, 0.386, 0.179, 0.066, 0.166, -0.46);
  const body = combine();

  // Blaze between two dark eye patches. The jowls hide the jaw joint.
  coat(saddle, 0, 0.094, 0.01, 0.155, 0.169, 0.145);
  coat(white, 0, 0.136, 0.128, 0.042, 0.123, 0.062, -0.17);
  coat(mask, 0, -0.033, 0.16, 0.089, 0.064, 0.092);
  coat(0xf08c88, 0, -0.075, 0.209, 0.046, 0.055, 0.026, 0.36);
  for (const side of [-1, 1]) {
    coat(ear, side * 0.151, 0.068, 0.005, 0.059, 0.142, 0.092, -0.24);
    coat(mask, side * 0.076, 0.116, 0.13, 0.061, 0.107, 0.055);
    coat(0x1b1111, side * 0.065, 0.134, 0.184, 0.017, 0.015, 0.012);
    coat(white, side * 0.065, 0.14, 0.195, 0.004, 0.004, 0.003);
    coat(white, side * 0.042, 0.033, 0.193, 0.067, 0.083, 0.071);
  }
  coat(0x231d20, 0, 0.084, 0.252, 0.056, 0.037, 0.036);
  return { body, head: combine() };
}
