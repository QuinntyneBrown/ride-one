import { BufferGeometry, Color, Float32BufferAttribute } from 'three/webgpu';

// Distance along the class, lateral position, height above the plateau, scale.
// The third index is the near basket sampled by the animated landmark.
export const flights = [
  [4445, -71, 54, 0.86],
  [4681, 82, 67, 0.94],
  [284, 18, 31, 0.93],
  [12866, -42, 26, 1.36],
  [12892, 31, 29, 1.22],
  [12944, -1, 39, 1],
  [13090, -103, 43, 0.92],
  [13157, 121, 72, 1.18],
  [12941, -148, 44, 1.07],
  [12961, 112, 23, 0.82],
  [13091, 4, 61, 0.86],
  [13078, 182, 81, 0.89],
  [13218, -108, 108, 0.84],
  [13066, -168, 41, 1.08],
  [12998, -64, 29, 0.76],
  [22032, -98, 43, 1],
  [22175, 62, 33, 0.97],
  [22356, -153, 93, 1.1],
  [8548, 114, 63, 0.93],
  [8538, 301, 110, 0.87],
  [8731, 193, 92, 1.15],
] as const;
type Point = [number, number, number];

// One vertex-coloured mesh per design, including the basket, wicker bands and lines.
export function balloon(design: number) {
  const positions: number[] = [],
    colours: number[] = [];
  const ink = new Color();
  function quad(a: Point, b: Point, c: Point, d: Point, rgb: number, lights = [1, 1, 1, 1]) {
    ink.setHex(rgb);
    for (const i of [0, 1, 2, 0, 2, 3]) {
      positions.push(...[a, b, c, d][i]!);
      const k = lights[i]!;
      colours.push(ink.r * k, ink.g * k, ink.b * k);
    }
  }
  const palette = [
    [0xffc000, 0xe1300a, 0x133355, 0xffd70c],
    [0x1473c0, 0xffd43b, 0x168aba, 0xffecb0],
    [0xff3150, 0xf79100, 0xb3004f, 0xf6ac04],
    [0xf21d11, 0xffde03, 0x0a326c, 0xff6305],
    [0xffcc0a, 0x0b7ea2, 0xef3821, 0xfbffe0],
  ][design]!;
  const bands = [
    [1.32, 0],
    [1.66, 1.39],
    [2.84, 3.17],
    [4.66, 5.24],
    [6.57, 7.26],
    [8.02, 9.3],
    [9.08, 11.29],
    [9.52, 13.3],
    [9.53, 15.3],
    [8.92, 17.28],
    [7.57, 18.99],
    [5.74, 20.16],
    [3.4, 20.95],
    [0.06, 21.28],
  ] as const;
  const gore = 24;
  function at(i: number, row: number): Point {
    const t = (i * Math.PI) / gore;
    const [r, h] = bands[row]!;
    const radius = r * (i % 2 ? 1 : 0.977);
    return [radius * Math.cos(t), h * 0.92, radius * Math.sin(t)];
  }
  function irradiance(i: number, j: number) {
    return (
      (0.85 + 0.32 * Math.sin((i * Math.PI) / gore + 0.63) + (0.42 * j) / bands.length) *
      (i % 2 ? 1 : 0.77)
    );
  }
  for (let j = 0; j < bands.length - 1; j++)
    for (let i = 0; i < 2 * gore; i++) {
      const n = Math.floor(i / 2);
      const motif = [
        Math.floor(n / 3) + Math.floor(j / 3),
        Math.floor(n / 2),
        Math.floor((n + j) / 2),
        Math.floor(n / 3) + (j >= 5 && j <= 8 ? 2 : 0),
        Math.floor(n / 2) + (j % 2) * 2,
      ][design]!;
      const swatch = j === 0 ? 0x212235 : palette[motif % 4]!;
      quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), swatch, [
        irradiance(i, j),
        irradiance(i + 1, j),
        irradiance(i + 1, j + 1),
        irradiance(i, j + 1),
      ]);
    }
  for (let face = 0; face < 4; face++) {
    const t = (face * Math.PI) / 2;
    function point(x: number, y: number, r = 1.13): Point {
      return [x * Math.cos(t) - r * Math.sin(t), y, x * Math.sin(t) + r * Math.cos(t)];
    }
    for (const [bottom, top, paint] of [
      [-3.6, -3.37, 0x63311d],
      [-3.37, -2.26, 0xb56831],
      [-2.26, -2.05, 0x471d14],
    ] as const) {
      quad(
        point(-1.13, bottom),
        point(1.13, bottom),
        point(1.13, top),
        point(-1.13, top),
        paint,
        [0.68, 0.56, 1, 1.18],
      );
    }
    for (const x of [-1, 1]) {
      quad(
        point(x - 0.06, -2.1),
        point(x + 0.06, -2.1),
        point(x + 0.06, 0.14, 0.84),
        point(x - 0.06, 0.14, 0.84),
        0x241a15,
      );
    }
    quad(
      point(-1.13, -0.67),
      point(1.13, -0.67),
      point(1.13, -0.47),
      point(-1.13, -0.47),
      0x422b1c,
    );
    quad(
      point(-0.31, -0.46, 0.11),
      point(0.31, -0.46, 0.11),
      point(0.1, 0.5, 0.11),
      point(-0.1, 0.5, 0.11),
      0xffa10c,
    );
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3));
  return geometry;
}
