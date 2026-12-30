/** Terrace coordinates are +x to the rider's right, +y up and +z back toward the rider.
 * Batch each rigid part into one vertex-coloured draw. */
import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  type Object3D,
} from 'three/webgpu';

export const { PI, cos, sin } = Math;
export const turn = 2 * PI;
export type Point = [number, number, number];
export const cream = 0xffedca,
  iron = 0x104838,
  ink = 0x211d30,
  bright = 0xfffbf2,
  gold = 0xffb82a,
  red = 0xd52330,
  blue = 0x1857b5,
  walnut = 0x733722;
export const sides = [-1, 1] as const;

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

  // Horizontal sections allow aprons, hats and domed caps.
  rings(
    x: number,
    z: number,
    sections: readonly (readonly [number, number, number, number])[],
    n = 12,
  ) {
    const p = (j: number, i: number): Point => {
      const [y, w, d] = sections[j]!,
        a = (turn * i) / n;
      return [x + w * cos(a), y, z + d * sin(a)];
    };
    for (let j = 1; j < sections.length; j++)
      for (let i = 0; i < n; i++) {
        const c = sections[j - 1]![3],
          t = sections[j]![3];
        this.face([c, c, t, t], p(j - 1, i), p(j - 1, i + 1), p(j, i + 1), p(j, i));
      }
  }

  panel(x: number, y: number, z: number, w: number, h: number, rim: number, edge = rim, n = 10) {
    const p = (i: number): Point => [x + w * cos((turn * i) / n), y + h * sin((turn * i) / n), z];
    for (let i = 0; i < n; i++) this.face([rim, edge, edge], [x, y, z + 0.16 * w], p(i), p(i + 1));
  }

  box(x: number, y: number, z: number, w: number, h: number, d: number, c: number, side = c) {
    const left = x - w / 2,
      right = x + w / 2,
      top = y + h / 2,
      bottom = y - h / 2,
      back = z - d / 2,
      front = z + d / 2;
    for (const X of [left, right])
      this.face(side, [X, bottom, front], [X, bottom, back], [X, top, back], [X, top, front]);
    for (const Y of [top, bottom])
      this.face(
        Y === top ? c : side,
        [left, Y, back],
        [left, Y, front],
        [right, Y, front],
        [right, Y, back],
      );
    for (const Z of [front, back])
      this.face(c, [left, bottom, Z], [right, bottom, Z], [right, top, Z], [left, top, Z]);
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
    g.computeVertexNormals();
    return g;
  }
}

export class Workshop {
  private readonly finish = new MeshLambertMaterial({
    side: DoubleSide,
    vertexColors: true,
    emissive: 0x190d09,
  });
  private readonly shade = new MeshBasicMaterial({
    side: DoubleSide,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
  });

  // One gradient mesh for contact points. Keep the feathered
  // edge behind the shoes and furniture without adding lights or a shadow pass.
  shadows(root: Object3D, feet: [number, number][], radius: number, depth: number) {
    const positions: number[] = [],
      colours: number[] = [];
    for (const [x, z] of feet)
      for (const [offset, r] of [
        [0, 1],
        [0.041, 0.54],
      ] as const)
        for (let i = 0; i < 13; i++) {
          const a = (turn * i) / 13,
            b = (turn * (i + 1)) / 13;
          positions.push(
            x + offset,
            0.016,
            z,
            x + offset + r * radius * cos(a),
            0.016,
            z + r * depth * sin(a),
            x + offset + r * radius * cos(b),
            0.016,
            z + r * depth * sin(b),
          );
          colours.push(0.003, 0.001, 0.011, 1, 0.003, 0.001, 0.011, 0, 0.003, 0.001, 0.011, 0);
        }
    const geo = new BufferGeometry();
    geo.setAttribute('position', new Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new Float32BufferAttribute(colours, 4));
    this.parts.add(geo);
    root.add(new Mesh(geo, this.shade));
  }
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
    this.shade.dispose();
    this.parts.clear();
  }
}

/** The base of the neck is the origin, the gaze is towards +Z. */
export function face(p: Paint, skin: number, hair: number, hat?: number) {
  p.rod(skin, [0, -0.058, 0], [0, 0.082, 0], 0.078);
  p.bead(0, 0.179, 0.011, 0.128, 0.165, 0.139, skin);
  p.bead(0, 0.25, -0.022, 0.139, 0.115, 0.15, hair);
  for (const s of sides) {
    p.bead(s * 0.124, 0.158, 0.019, 0.028, 0.042, 0.029, skin);
    p.bead(s * 0.053, 0.17, 0.135, 0.012, 0.015, 0.008, ink);
  }
  p.bead(0, 0.126, 0.144, 0.025, 0.026, 0.024, skin);
  if (hat !== undefined) {
    p.bead(0.018, 0.305, -0.026, 0.195, 0.067, 0.17, hat);
    p.bead(0.032, 0.367, -0.018, 0.019, 0.026, 0.02, ink);
  }
}

export function coat(p: Paint, fabric: number, trim: number) {
  p.rings(0, 0, [
    [-0.667, 0.201, 0.152, trim],
    [-0.526, 0.189, 0.14, fabric],
    [-0.186, 0.233, 0.16, fabric],
    [-0.089, 0.22, 0.12, fabric],
    [-0.037, 0.08, 0.093, trim],
  ]);
}
