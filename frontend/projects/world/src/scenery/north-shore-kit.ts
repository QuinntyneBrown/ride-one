/** Original moving props for the North Shore. +x forward, +y up, +z to the
 * rider's right. A single vertex-coloured mesh per rigid part. */
import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  type Object3D,
} from 'three/webgpu';

export const { PI, cos, sin } = Math;
export const turn = 2 * PI;
export type Point = [number, number, number];
export const cream = 0xfff6db,
  red = 0xe23e26,
  blue = 0x13679c,
  black = 0x272331;

export class Paint {
  private readonly vertices: number[] = [];
  private readonly colours: number[] = [];
  private readonly ink = new Color();

  face(paint: number | number[], ...points: Point[]) {
    for (let i = 2; i < points.length; i++) {
      for (const index of [0, i - 1, i]) {
        this.ink.setHex(typeof paint === 'number' ? paint : paint[index]!);
        this.vertices.push(...points[index]!);
        this.colours.push(this.ink.r, this.ink.g, this.ink.b);
      }
    }
  }

  // Varying elliptical sections along the length of a board.
  body(
    profile: readonly (readonly [number, number, number, number])[],
    back: number,
    chest: number,
    belly: number,
    n = 10,
  ) {
    const ring = (j: number, v: number): Point => {
      const [x, y, h, w] = profile[j]!;
      return [x, y + h * cos((turn * v) / n), w * sin((turn * v) / n)];
    };
    const colours = Array.from({ length: n + 1 }, (_, i) => {
      const up = cos((turn * i) / n);
      if (up > 0) return new Color(chest).lerp(new Color(back), up).getHex();
      return new Color(chest)
        .lerp(new Color(belly), Math.min(1, Math.max(0, (-up - 0.21) * 2.36)))
        .getHex();
    });
    for (let j = 1; j < profile.length; j++) {
      for (let i = 0; i < n; i++) {
        const a = colours[i]!,
          b = colours[i + 1]!;
        this.face([a, b, b, a], ring(j - 1, i), ring(j - 1, i + 1), ring(j, i + 1), ring(j, i));
      }
    }
  }

  // Build two circles perpendicular to an arbitrary rod. Vertical shafts
  // use +Z for their first tangent, avoiding the vertical cross product.
  rod(colour: number, a: Point, b: Point, r: number, s = r, n = 7, shade = colour) {
    const x = b[0] - a[0],
      y = b[1] - a[1],
      z = b[2] - a[2];
    const d = Math.hypot(x, y, z);
    const h = Math.hypot(x, z);
    if (!d) return;
    const u = h ? -z / h : 0,
      v = h ? x / h : 1;
    const ring = (q: Point, t: number, i: number): Point => {
      const k = (turn * i) / n,
        c = t * cos(k),
        w = (t * sin(k)) / d;
      return [q[0] + c * u + w * y * v, q[1] - w * h, q[2] + c * v - w * y * u];
    };
    for (let i = 0; i < n; i++) {
      const c = sin(((i + 0.5) * turn) / n) > 0 ? shade : colour;
      this.face(c, ring(a, r, i), ring(a, r, i + 1), ring(b, s, i + 1), ring(b, s, i));
    }
  }

  disc(c: number, x: number, y: number, z: number, r: number, n = 12) {
    const pt = (i: number): Point => [x + r * cos((turn * i) / n), y, z + r * sin((turn * i) / n)];
    for (let i = 0; i < n; i++) this.face(c, [x, y, z], pt(i), pt(i + 1));
  }

  bead(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    paint: number,
    low = paint,
  ) {
    const ring = (a: number, b: number): Point => [
      x + w * cos(a) * cos(b),
      y + h * sin(a),
      z + d * cos(a) * sin(b),
    ];
    for (let j = 0; j < 4; j++) {
      const a = -PI / 2 + (j * PI) / 4;
      for (let i = 0; i < 7; i++) {
        const b = (i * turn) / 7;
        this.face(
          j > 1 ? paint : low,
          ring(a, b),
          ring(a + PI / 4, b),
          ring(a + PI / 4, b + turn / 7),
          ring(a, b + turn / 7),
        );
      }
    }
  }

  geometry() {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.vertices, 3));
    g.setAttribute('color', new Float32BufferAttribute(this.colours, 3));
    return g;
  }
}

export class Workshop {
  private readonly finish = new MeshBasicMaterial({ side: DoubleSide, vertexColors: true });
  private readonly parts = new Set<BufferGeometry>();
  private readonly cache = new WeakMap<Paint, BufferGeometry>();
  add(group: Object3D, p: Paint, x = 0, y = 0, z = 0) {
    let geo = this.cache.get(p);
    if (!geo) {
      geo = p.geometry();
      this.cache.set(p, geo);
      this.parts.add(geo);
    }
    const obj = new Mesh(geo, this.finish);
    obj.position.set(x, y, z);
    group.add(obj);
    return obj;
  }
  dispose() {
    for (const part of this.parts) part.dispose();
    this.finish.dispose();
    this.parts.clear();
  }
}
