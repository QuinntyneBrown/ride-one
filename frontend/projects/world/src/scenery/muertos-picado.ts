import { Group, ShapeUtils, Vector2, type Mesh } from 'three/webgpu';
import {
  Paint,
  cos,
  sin,
  turn,
  teal,
  orange,
  gold,
  red,
  cream,
  ink,
  type Workshop,
  type Point,
} from './muertos-paper';

// Cut through the paper. Openings remain transparent from either side, and
// a scalloped hem and shallow pleat give each piece a profile in passing.
function cut(paint: number, rosette: boolean) {
  const p = new Paint();
  const xy = (x: number, y: number) => new Vector2(x, y);
  const outline = [xy(-0.716, 0), xy(0.716, 0), xy(0.716, -1.074)];
  for (let i = 1; i <= 24; i++) {
    outline.push(xy(0.716 - (1.432 * i) / 24, -1.074 - 0.113 * Math.abs(sin((i * turn) / 8))));
  }
  const holes: Vector2[][] = [];
  function ellipse(x: number, y: number, rx: number, ry: number, theta = 0, n = 7) {
    holes.push(
      Array.from({ length: n }, (_, i) => {
        const a = (turn * i) / n;
        return xy(
          x + rx * cos(a) * cos(theta) - ry * sin(a) * sin(theta),
          y + rx * cos(a) * sin(theta) + ry * sin(a) * cos(theta),
        );
      }),
    );
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 5; j++) ellipse(s * 0.611, -0.131 - j * 0.209, 0.043, 0.108, s * 0.53, 5);
    for (let j = 0; j < 4; j++) ellipse(s * (0.062 + 0.133 * j), -0.106, 0.042, 0.034, 0, 5);
    ellipse(0.409 * s, -0.303, 0.053, 0.124, 0.861 * s);
    ellipse(0.402 * s, -0.804, 0.053, 0.129, -0.748 * s);
  }
  for (let j = -2; j < 3; j++) ellipse(j * 0.242, -1.021, 0.071, 0.047, 0, 6);
  if (rosette) {
    ellipse(0, -0.533, 0.101, 0.106);
    for (let j = 0; j < 8; j++) {
      const t = (j * turn) / 8;
      ellipse(0.237 * cos(t), -0.533 + 0.237 * sin(t), 0.079, 0.061, t);
    }
  } else {
    for (const s of [-1, 1]) ellipse(0.171 * s, -0.449, 0.121, 0.139, 0.25 * s, 11);
    holes.push([xy(0, -0.553), xy(-0.084, -0.684), xy(0.084, -0.684)]);
    for (let j = -2; j < 3; j++) ellipse(0.099 * j, -0.814, 0.031, 0.081, 0, 6);
  }
  const faces = ShapeUtils.triangulateShape(outline, holes);
  const vertices = [...outline, ...holes.flat()].map(({ x, y }): Point => [
    x,
    y,
    -0.041 * cos(5.53 * x) * y,
  ]);
  for (const face of faces) p.face(paint, ...face.map((i) => vertices[i]!));
  return p;
}

export class PapelPicado {
  readonly root = new Group();
  private readonly papers: Mesh[] = [];
  constructor(shop: Workshop) {
    const colours = [0xee308a, orange, teal, 0xa660fa, gold, red];
    const panels = colours.map((c, j) => cut(c, j % 2 === 1));
    const cable = new Paint();
    const sag = (x: number) => 4.99 + 0.028 * x * x;
    for (const s of [-1, 1]) {
      const x = 9.75 * s;
      cable.rod(ink, [x, 0, 0], [x, sag(x) + 0.2, 0], 0.068, 0.046);
      cable.bead(x, sag(x) + 0.227, 0, 0.129, 0.145, 0.128, cream);
    }
    for (let i = 0; i < 13; i++) {
      const x = (i - 6) * 1.5;
      const panel = shop.add(this.root, panels[i % 6]!, x, sag(x), 0);
      panel.rotation.order = 'ZXY';
      panel.rotation.z = Math.atan(0.056 * x);
      this.papers.push(panel);
      cable.rod(ink, [x - 0.75, sag(x - 0.75), 0], [x + 0.75, sag(x + 0.75), 0], 0.021, 0.021, 4);
      for (const dx of [-0.54, 0, 0.54])
        cable.bead(x + dx, sag(x + dx) + 0.044, 0, 0.058, 0.079, 0.061, cream, gold);
    }
    shop.add(this.root, cable);
  }
  update(time: number) {
    for (const [i, flag] of this.papers.entries()) {
      flag.rotation.x =
        -0.173 + 0.255 * sin(time * 1.65 + i * 0.71) + 0.123 * sin(time * 3.16 + i * 0.593);
    }
    return this.papers[6]!.rotation.x;
  }
}
