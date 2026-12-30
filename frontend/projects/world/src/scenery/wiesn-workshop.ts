/** Original moving props for the Wiesn. +x forward, +y up, +z to the
 * rider's right. A single vertex-coloured mesh per rigid part. */
import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  Object3D,
  PlaneGeometry,
} from 'three/webgpu';
import { uv } from 'three/tsl';

export const { PI, cos, sin } = Math;
export const turn = 2 * PI;
export type Point = [number, number, number];
export const cream = 0xffefd0,
  gold = 0xffb930,
  blue = 0x1059c9,
  red = 0xce232c,
  green = 0x174832,
  black = 0x201a1c,
  light = 0xffffa7;
export const skin = 0xe0a06b;

export class Paint {
  private readonly vertices: number[] = [];
  private readonly colours: number[] = [];
  private readonly ink = new Color();

  // Baked facets keep a little modelling on dark wool, the rolled copper
  // lip and rounded horse flanks without another light in the race scene.
  private value(a: Point, b: Point, c: Point) {
    const u = b[0] - a[0],
      v = b[1] - a[1],
      w = b[2] - a[2];
    const r = c[0] - a[0],
      s = c[1] - a[1],
      t = c[2] - a[2];
    const x = v * t - w * s,
      y = w * r - u * t,
      z = u * s - v * r;
    const length = Math.hypot(x, y, z);
    return length ? 0.617 + 0.492 * Math.abs((0.44 * x + 0.74 * y + 0.51 * z) / length) : 1;
  }

  face(paint: number | number[], ...points: Point[]) {
    const strength = this.value(points[0]!, points[1]!, points[2]!);
    for (let i = 2; i < points.length; i++) {
      for (const index of [0, i - 1, i]) {
        const tint = typeof paint === 'number' ? paint : paint[index]!;
        this.ink.setHex(tint).multiplyScalar(tint === light ? 1.21 : strength);
        this.vertices.push(...points[index]!);
        this.colours.push(this.ink.r, this.ink.g, this.ink.b);
      }
    }
  }

  block(paint: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    const x0 = x - w / 2,
      x1 = x + w / 2,
      y0 = y - h / 2,
      y1 = y + h / 2,
      z0 = z - d / 2,
      z1 = z + d / 2;
    for (const v of [z0, z1]) this.face(paint, [x0, y0, v], [x1, y0, v], [x1, y1, v], [x0, y1, v]);
    for (const v of [x0, x1]) this.face(paint, [v, y0, z0], [v, y0, z1], [v, y1, z1], [v, y1, z0]);
    for (const v of [y0, y1]) this.face(paint, [x0, v, z0], [x0, v, z1], [x1, v, z1], [x1, v, z0]);
  }

  // Varying elliptical sections along the axis of the horse.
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

  hoop(c: number, x: number, y: number, z: number, r: number, w: number, n = 16) {
    const pt = (i: number): Point => [x + r * cos((turn * i) / n), y + r * sin((turn * i) / n), z];
    for (let i = 0; i < n; i++) this.rod(c, pt(i), pt(i + 1), w, w, 5);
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
    this.vertices.length = 0;
    this.colours.length = 0;
    return g;
  }
}

export class Workshop {
  private readonly finish = new MeshBasicMaterial({ side: DoubleSide, vertexColors: true });
  private readonly parts = new Map<Paint, BufferGeometry>();
  private readonly batches: InstancedMesh[] = [];
  private readonly plane = new PlaneGeometry(1, 1);
  private readonly glow = new MeshBasicNodeMaterial({
    color: 0xffaf26,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    blending: AdditiveBlending,
  });
  private readonly shadow = new MeshBasicNodeMaterial({
    color: 0x1a1424,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
  });

  constructor() {
    const distance = uv().sub(0.5).length();
    this.glow.opacityNode = distance.smoothstep(0.007, 0.493).oneMinus().pow(2.67).mul(0.889);
    this.shadow.opacityNode = distance.smoothstep(0.148, 0.497).oneMinus().mul(0.496);
  }

  // Soft contacts on the paving. Use the other axis for additive halos
  // aligned to each lamp's plane, without a post-processing pass.
  spots(
    group: Object3D,
    points: readonly (readonly [number, number, number, number, number])[],
    ground = false,
  ) {
    const obj = new InstancedMesh(this.plane, ground ? this.shadow : this.glow, points.length);
    const matrix = new Object3D();
    if (ground) matrix.rotation.x = -PI / 2;
    for (const [i, [x, y, z, w, h]] of points.entries()) {
      matrix.position.set(x, y, z);
      matrix.scale.set(w, h, 1);
      matrix.updateMatrix();
      obj.setMatrixAt(i, matrix.matrix);
    }
    this.batches.push(obj);
    group.add(obj);
  }
  private part(p: Paint) {
    let part = this.parts.get(p);
    if (!part) {
      part = p.geometry();
      this.parts.set(p, part);
    }
    return part;
  }
  add(group: Object3D, p: Paint, x = 0, y = 0, z = 0) {
    const obj = new Mesh(this.part(p), this.finish);
    obj.position.set(x, y, z);
    group.add(obj);
    return obj;
  }
  copies(group: Object3D, p: Paint, count: number) {
    const obj = new InstancedMesh(this.part(p), this.finish, count);
    group.add(obj);
    this.batches.push(obj);
    return obj;
  }
  dispose() {
    for (const batch of this.batches) batch.dispose();
    for (const part of this.parts.values()) part.dispose();
    this.finish.dispose();
    this.plane.dispose();
    this.glow.dispose();
    this.shadow.dispose();
    this.parts.clear();
    this.batches.length = 0;
  }
}
