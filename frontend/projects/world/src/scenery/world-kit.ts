// The parts every built-in street shares, drawn by world-renderer.ts (L2-101 AC1): the contract a
// street module keeps, the ribbons laid along the road, seeded detail, canvas textures and the
// figures' limbs. A street built on them follows Old Town's pattern (world-oldtown.ts): `build`
// once, then `lay` and `place` each frame, recycling its parts along a loop.
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CapsuleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  type Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type Object3D,
  PlaneGeometry,
  RepeatWrapping,
  Shape,
  SphereGeometry,
  SRGBColorSpace,
  type Texture,
  Uint16BufferAttribute,
  Uint32BufferAttribute,
} from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { StreetPoint } from './world-oldtown';

/** A scene's street: built once, then laid over the road and placed along it every frame. */
export interface SceneStreet {
  readonly group: Group;
  /**
   * Scenery far beyond the road (fells, ranges, a skyline) that the bend leaves as it stands, as
   * it does the photographed panorama: bent vertex by vertex, a mountain on the inside of a tight
   * bend is squeezed towards the bend's centre into a sheer wall.
   */
  readonly backdrop?: readonly Object3D[];
  /** Rendered displacement of the leading mas band relative to its original kerb. */
  readonly paradeMetres?: number;
  readonly laneMarkMetres?: number;
  /** Contact plane under the local bike when the baked road spans several grade samples. */
  readonly deck?: { height: number; pitch: number };
  build(roadHalf: number, points: number): void;
  lay(points: readonly StreetPoint[], s: number): void;
  place(s: number, heightAt: (metres: number) => number): void;
  /** The street's own clock, in seconds; held at 0 for reduced motion. */
  setTime(seconds: number): void;
  /** Moves the ground strip, as a bridge over water drops it below the deck. */
  sink?(ground: BufferGeometry, points: readonly StreetPoint[]): void;
}

/** Makes a street, given the renderer's texture tracker and its list of disposables. */
export type StreetFactory = (
  track: <T extends Texture>(texture: T) => T,
  disposables: { dispose(): void }[],
) => SceneStreet;

/** Where a part `offset` metres along a loop of `every` metres stands, `s` metres into the ride. */
export function loopMetres(offset: number, s: number, every: number, behind: number): number {
  return ((((offset - s) % every) + every) % every) - behind;
}

/**
 * How much of a part shows as it nears either end of a span it wraps across: 0 at an end, 1 from
 * `fade` in, eased between. Scaled by it, a part shrinks away before it wraps and grows back
 * after, so it never pops in view (#897).
 */
export function wrapFade(value: number, min: number, max: number, fade: number): number {
  const t = Math.min(Math.max(Math.min(value - min, max - value) / fade, 0), 1);
  return t * t * (3 - 2 * t);
}

/** How far a part fades in from the far end of its loop: the near end wraps behind the camera. */
const LOOP_FADE = 40;

/** How much of a looping part shows `metres` ahead (loopMetres): it fades at the far end only. */
export function loopFade(metres: number, every: number, behind: number): number {
  return wrapFade(metres, -Infinity, every - behind, LOOP_FADE);
}

/** A step's or bounce's height, 0 to 1 and back each π: sin², which has no snap at its bottom. */
export function bob(phase: number): number {
  return Math.sin(phase) ** 2;
}

/**
 * Strips along the road, each with a cross-section `profile` of [x, height above the road].
 * A profile runs from greater x to smaller, so its faces look up (or at the road). Their
 * textures are fixed to the street, `s` metres along it, so the rider rides past them.
 */
export class Ribbons {
  private readonly entries = new Map<
    Material,
    {
      points: number;
      mesh: Mesh;
      geometry: BufferGeometry;
      totalVerts: number;
      indices: number[];
      strips: {
        baseVertex: number;
        profile: [number, number][];
        across: Float32Array;
        nx: Float32Array;
        ny: Float32Array;
      }[];
    }
  >();
  private slopes = new Float32Array(0);

  constructor(
    private readonly group: Group,
    private readonly disposables: { dispose(): void }[],
  ) {}

  add(points: number, material: Material, profile: [number, number][]): Mesh {
    const n = profile.length;
    const across = new Float32Array(n);
    const segNx = new Float32Array(Math.max(1, n - 1));
    const segNy = new Float32Array(Math.max(1, n - 1));
    for (let j = 0; j < n - 1; j++) {
      const dx = profile[j + 1]![0] - profile[j]![0];
      const dy = profile[j + 1]![1] - profile[j]![1];
      const len = Math.hypot(dx, dy);
      across[j + 1] = across[j]! + len;
      if (len > 1e-6) {
        segNx[j] = dy / len;
        segNy[j] = -dx / len;
      } else {
        segNx[j] = 0;
        segNy[j] = 1;
      }
    }
    const nx = new Float32Array(n);
    const ny = new Float32Array(n);
    for (let j = 0; j < n; j++) {
      const rx = j === 0 ? segNx[0]! : j === n - 1 ? segNx[n - 2]! : segNx[j - 1]! + segNx[j]!;
      const ry = j === 0 ? segNy[0]! : j === n - 1 ? segNy[n - 2]! : segNy[j - 1]! + segNy[j]!;
      const len = Math.hypot(rx, ry) || 1;
      nx[j] = rx / len;
      ny[j] = ry / len;
    }

    const addVerts = points * n;
    let entry = this.entries.get(material);
    if (entry && entry.points === points) {
      const prevVerts = entry.totalVerts;
      const nextVerts = prevVerts + addVerts;
      const grow = (name: string, itemSize: number) => {
        const oldAttr = entry!.geometry.getAttribute(name) as BufferAttribute;
        const next = new Float32Array(nextVerts * itemSize);
        next.set(oldAttr.array as Float32Array);
        entry!.geometry.setAttribute(name, new BufferAttribute(next, itemSize));
        return next;
      };
      grow('position', 3);
      grow('uv', 2);
      const normArr = grow('normal', 3);
      for (let i = 0; i < points; i++) {
        for (let j = 0; j < n; j++) {
          const k = (prevVerts + i * n + j) * 3;
          normArr[k] = nx[j]!;
          normArr[k + 1] = ny[j]!;
          normArr[k + 2] = 0;
        }
      }
      for (let i = 0; i < points - 1; i++) {
        for (let j = 0; j < n - 1; j++) {
          const a = prevVerts + i * n + j;
          entry.indices.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
        }
      }
      entry.geometry.setIndex(entry.indices);
      entry.strips.push({ baseVertex: prevVerts, profile, across, nx, ny });
      entry.totalVerts = nextVerts;
      return entry.mesh;
    }

    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(addVerts * 3), 3));
    geometry.setAttribute('uv', new BufferAttribute(new Float32Array(addVerts * 2), 2));
    const normInit = new Float32Array(addVerts * 3);
    for (let i = 0; i < points; i++) {
      for (let j = 0; j < n; j++) {
        const k = (i * n + j) * 3;
        normInit[k] = nx[j]!;
        normInit[k + 1] = ny[j]!;
        normInit[k + 2] = 0;
      }
    }
    geometry.setAttribute('normal', new BufferAttribute(normInit, 3));
    const indices: number[] = [];
    for (let i = 0; i < points - 1; i++) {
      for (let j = 0; j < n - 1; j++) {
        const a = i * n + j;
        indices.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
      }
    }
    geometry.setIndex(indices);
    const mesh = new Mesh(geometry, material);
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    this.group.add(mesh);
    this.disposables.push(geometry);
    entry = {
      points,
      mesh,
      geometry,
      totalVerts: addVerts,
      indices,
      strips: [{ baseVertex: 0, profile, across, nx, ny }],
    };
    this.entries.set(material, entry);
    return mesh;
  }

  lay(points: readonly StreetPoint[], s: number): void {
    const pLen = points.length;
    if (pLen === 0) return;
    if (this.slopes.length < pLen) this.slopes = new Float32Array(pLen);
    const slopes = this.slopes;
    for (let i = 0; i < pLen; i++) {
      const pPrev = points[i > 0 ? i - 1 : 0]!;
      const pNext = points[i < pLen - 1 ? i + 1 : pLen - 1]!;
      const dm = pNext.metres - pPrev.metres;
      slopes[i] = Math.abs(dm) > 1e-5 ? (pNext.height - pPrev.height) / dm : 0;
    }
    for (const entry of this.entries.values()) {
      const { geometry, strips } = entry;
      const position = geometry.getAttribute('position') as BufferAttribute;
      const uv = geometry.getAttribute('uv') as BufferAttribute;
      const normal = geometry.getAttribute('normal') as BufferAttribute;
      const posArr = position.array as Float32Array;
      const uvArr = uv.array as Float32Array;
      const normArr = normal.array as Float32Array;
      for (const { baseVertex, profile, across, nx, ny } of strips) {
        const n = profile.length;
        for (let i = 0; i < pLen; i++) {
          const p = points[i]!;
          const slope = slopes[i]!;
          const z = -p.metres;
          const vCoord = p.metres + s;
          const rowBase = baseVertex + i * n;
          for (let j = 0; j < n; j++) {
            const prof = profile[j]!;
            const vi = rowBase + j;
            const p3 = vi * 3;
            posArr[p3] = prof[0];
            posArr[p3 + 1] = p.height + prof[1];
            posArr[p3 + 2] = z;
            const u2 = vi * 2;
            uvArr[u2] = across[j]!;
            uvArr[u2 + 1] = vCoord;
            const cx = nx[j]!;
            const cy = ny[j]!;
            const cz = cy * slope;
            const inv = 1 / (Math.hypot(cx, cy, cz) || 1);
            normArr[p3] = cx * inv;
            normArr[p3 + 1] = cy * inv;
            normArr[p3 + 2] = cz * inv;
          }
        }
      }
      position.needsUpdate = true;
      uv.needsUpdate = true;
      normal.needsUpdate = true;
    }
  }
}

/**
 * The height above the road of a `Ribbons` profile at `x`: straight between its points, and the
 * end's height past either end. A part placed beside the road stands on it (L2-110 AC12).
 */
export function profileHeight(profile: readonly (readonly [number, number])[], x: number): number {
  const points = [...profile].sort((a, b) => a[0] - b[0]);
  const first = points[0]!;
  const last = points[points.length - 1]!;
  if (x <= first[0]) return first[1];
  if (x >= last[0]) return last[1];
  const k = points.findIndex(([px]) => px >= x);
  const [x0, y0] = points[k - 1]!;
  const [x1, y1] = points[k]!;
  return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
}

/** Scales the UVs of one face of a box (0 is +x) so its texture repeats `u` by `v` times. */
export function scaleFaceUv(box: BoxGeometry, face: number, u: number, v: number): void {
  const uv = box.getAttribute('uv') as BufferAttribute;
  for (let i = face * 4; i < face * 4 + 4; i++) uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v);
}

/**
 * A material for a far landmark that the fog would wash out: kept out of the fog and hazed by
 * hand instead, its colour moved `amount` of the way towards `haze`.
 */
export function hazedMaterial(
  disposables: { dispose(): void }[],
  haze: Color,
  hex: number | string,
  amount: number,
  extra: Partial<MeshStandardMaterial> = {},
): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ roughness: 0.7, fog: false });
  material.color.set(hex).lerp(haze, amount);
  Object.assign(material, extra);
  disposables.push(material);
  return material;
}

/** A small seeded generator (mulberry32), so a street is the same on every ride. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A `w` × `h` canvas texture in sRGB, drawn by `draw`. */
export function canvasTexture(
  w: number,
  h: number,
  draw: (g: CanvasRenderingContext2D) => void,
): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d');
  if (g) draw(g);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

const SPECKLE_FILLS = [
  'rgba(0,0,0,0.03)',
  'rgba(0,0,0,0.06)',
  'rgba(0,0,0,0.09)',
  'rgba(255,255,255,0.03)',
  'rgba(255,255,255,0.06)',
  'rgba(255,255,255,0.09)',
] as const;

/** Fills the canvas with `base` and flecks it lighter and darker. */
export function speckle(
  g: CanvasRenderingContext2D,
  w: number,
  h: number,
  base: string,
  seed: number,
): void {
  g.fillStyle = base;
  g.fillRect(0, 0, w, h);
  const random = seeded(seed);
  const count = w * h * 0.02;
  if (typeof Path2D !== 'undefined') {
    const paths = [
      new Path2D(),
      new Path2D(),
      new Path2D(),
      new Path2D(),
      new Path2D(),
      new Path2D(),
    ];
    for (let i = 0; i < count; i++) {
      const v = Math.floor(random() * 60) - 30;
      const x = random() * w;
      const y = random() * h;
      const sw = 2 + random() * 3;
      const sh = 2 + random() * 3;
      if (v === 0) continue;
      const tier = Math.min(2, Math.floor((Math.abs(v) - 1) / 10));
      const idx = (v > 0 ? 3 : 0) + tier;
      paths[idx]!.rect(x, y, sw, sh);
    }
    for (let b = 0; b < 6; b++) {
      g.fillStyle = SPECKLE_FILLS[b]!;
      g.fill(paths[b]!);
    }
    return;
  }
  for (let i = 0; i < count; i++) {
    const v = Math.floor(random() * 60) - 30;
    const c = v > 0 ? 255 : 0;
    g.fillStyle = `rgba(${c},${c},${c},${Math.abs(v) / 300})`;
    g.fillRect(random() * w, random() * h, 2 + random() * 3, 2 + random() * 3);
  }
}

/** Two legs standing slightly apart, from the ground to the hips, as one geometry. */
export function legPair(radius: number, length: number): BufferGeometry {
  const parts = [-1, 1].map((side) => {
    const leg = new CapsuleGeometry(radius, length - 2 * radius, 2, 6);
    leg.translate(side * 0.1, length / 2, 0);
    return leg;
  });
  const merged = mergeGeometries(parts)!;
  parts.forEach((p) => p.dispose());
  return merged;
}

/** Two arms from the shoulders, raised `raise` radians from hanging (π is straight up). */
export function armPair(raise: number): BufferGeometry {
  const parts = [-1, 1].map((side) => {
    const arm = new CylinderGeometry(0.045, 0.04, 0.72, 6);
    arm.translate(0, -0.36, 0);
    arm.rotateZ(side * raise);
    arm.translate(side * 0.2, 0.15, 0);
    return arm;
  });
  const merged = mergeGeometries(parts)!;
  parts.forEach((p) => p.dispose());
  return merged;
}

/** The colours a crowd of figures is dressed from. */
export interface Wardrobe {
  readonly tops: readonly string[];
  readonly bottoms: readonly string[];
  readonly skins: readonly string[];
  /**
   * Robes worn from shoulder to hem in one colour (a white kandura, a black abaya), each by its
   * share of the crowd. Drawn from a seed of their own, so a wardrobe without robes dresses its
   * crowd as before.
   */
  readonly robes?: readonly { readonly colour: string; readonly share: number }[];
}

function writeYawScaleMatrix(
  arr: Float32Array,
  slot: number,
  x: number,
  y: number,
  z: number,
  cosS: number,
  sinS: number,
  scale: number,
): void {
  const o = slot * 16;
  arr[o] = cosS;
  arr[o + 1] = 0;
  arr[o + 2] = -sinS;
  arr[o + 3] = 0;
  arr[o + 4] = 0;
  arr[o + 5] = scale;
  arr[o + 6] = 0;
  arr[o + 7] = 0;
  arr[o + 8] = sinS;
  arr[o + 9] = 0;
  arr[o + 10] = cosS;
  arr[o + 11] = 0;
  arr[o + 12] = x;
  arr[o + 13] = y;
  arr[o + 14] = z;
  arr[o + 15] = 1;
}

/**
 * `count` people drawn as three instanced meshes (legs, torso, head), the same build in every
 * scene: a figure stands 1.72 m at scale 1, its feet at its origin, facing -z.
 */
export class Figures {
  readonly legs: InstancedMesh;
  readonly bodies: InstancedMesh;
  readonly heads: InstancedMesh;
  readonly material: MeshStandardMaterial;

  constructor(
    group: Group,
    disposables: { dispose(): void }[],
    count: number,
    wardrobe: Wardrobe,
    seed: number,
    castShadow = true,
    sharedMaterial?: MeshStandardMaterial,
  ) {
    const cap = Math.max(1, count);
    const material = sharedMaterial ?? new MeshStandardMaterial({ roughness: 0.82 });
    if (!sharedMaterial) disposables.push(material);
    this.material = material;
    const pair = legPair(0.08, 0.84);
    const body = new CapsuleGeometry(0.19, 0.4, 3, 7);
    const head = new SphereGeometry(0.115, 8, 6);
    if (material.vertexColors) {
      tintGeometry(pair, 0xffffff);
      tintGeometry(body, 0xffffff);
      tintGeometry(head, 0xffffff);
    }
    const make = (geometry: BufferGeometry) => {
      geometry.deleteAttribute('uv');
      const mesh = new InstancedMesh(geometry, material, cap);
      mesh.count = count;
      mesh.frustumCulled = false;
      mesh.castShadow = castShadow;
      group.add(mesh);
      disposables.push(geometry, mesh);
      return mesh;
    };
    this.legs = make(pair);
    this.bodies = make(body);
    this.heads = make(head);
    const random = seeded(seed);
    const pick = (list: readonly string[]) => list[Math.floor(random() * list.length)]!;
    const c = new Color();
    const robing = seeded(seed + 7);
    for (let i = 0; i < cap; i++) {
      this.bodies.setColorAt(i, c.set(pick(wardrobe.tops)));
      this.legs.setColorAt(i, c.set(pick(wardrobe.bottoms)));
      this.heads.setColorAt(i, c.set(pick(wardrobe.skins)));
      if (!wardrobe.robes) continue;
      let roll = robing();
      for (const robe of wardrobe.robes) {
        if (roll < robe.share) {
          this.bodies.setColorAt(i, c.set(robe.colour));
          this.legs.setColorAt(i, c.set(robe.colour));
          break;
        }
        roll -= robe.share;
      }
    }
  }

  /** Stands figure `i` at (x, y, z), turned `heading` radians, `scale` tall, lifted `bob`. */
  set(i: number, x: number, y: number, z: number, heading: number, scale: number, bob = 0): void {
    this.setYawScaled(i, x, y, z, Math.cos(heading) * scale, Math.sin(heading) * scale, scale, bob);
  }

  /** Writes figure `i` directly from pre-scaled yaw `(cos(h)*scale, sin(h)*scale)`. */
  setYawScaled(
    i: number,
    x: number,
    y: number,
    z: number,
    cosS: number,
    sinS: number,
    scale: number,
    bob = 0,
  ): void {
    writeYawScaleMatrix(
      this.legs.instanceMatrix.array as Float32Array,
      i,
      x,
      y + bob,
      z,
      cosS,
      sinS,
      scale,
    );
    writeYawScaleMatrix(
      this.bodies.instanceMatrix.array as Float32Array,
      i,
      x,
      y + 1.15 * scale + bob,
      z,
      cosS,
      sinS,
      scale,
    );
    writeYawScaleMatrix(
      this.heads.instanceMatrix.array as Float32Array,
      i,
      x,
      y + 1.6 * scale + bob,
      z,
      cosS,
      sinS,
      scale,
    );
  }

  /** Sets active instance count across all three body-part meshes. */
  setCount(n: number): void {
    this.legs.count = n;
    this.bodies.count = n;
    this.heads.count = n;
  }

  /** Copies RGB floats into slot `i` of bodies, legs and heads. */
  setColors(
    i: number,
    br: number,
    bg: number,
    bb: number,
    lr: number,
    lg: number,
    lb: number,
    hr: number,
    hg: number,
    hb: number,
  ): void {
    const o = i * 3;
    const bArr = this.bodies.instanceColor!.array as Float32Array;
    const lArr = this.legs.instanceColor!.array as Float32Array;
    const hArr = this.heads.instanceColor!.array as Float32Array;
    bArr[o] = br;
    bArr[o + 1] = bg;
    bArr[o + 2] = bb;
    lArr[o] = lr;
    lArr[o + 1] = lg;
    lArr[o + 2] = lb;
    hArr[o] = hr;
    hArr[o + 1] = hg;
    hArr[o + 2] = hb;
  }

  /** Uploads the figures set this frame. */
  commit(colorsChanged = false): void {
    for (const mesh of [this.legs, this.bodies, this.heads]) {
      mesh.instanceMatrix.needsUpdate = true;
      if (colorsChanged && mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }
}

/** Writing painted on the road, stretched along it so it reads from a rider's low eye, worn. */
export function paintTexture(text: string, colour: string): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1120;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = colour;
    ctx.font = 'bold 120px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.setTransform(1, 0, 0, 7, 0, 0);
    ctx.fillText(text, 256, 80, 490);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // Worn: specks of road showing through the paint.
    ctx.globalCompositeOperation = 'destination-out';
    const random = seeded(text.length * 31);
    if (typeof Path2D !== 'undefined') {
      const wear = new Path2D();
      for (let i = 0; i < 2400; i++) {
        wear.rect(random() * 512, random() * 1120, 1 + random() * 4, 2 + random() * 8);
      }
      ctx.fill(wear);
    } else {
      for (let i = 0; i < 2400; i++) {
        ctx.fillRect(random() * 512, random() * 1120, 1 + random() * 4, 2 + random() * 8);
      }
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** A cloth banner hung across the street: its words in `ink` on `fill`, with folds. */
export function clothBannerTexture(text: string, fill: string, ink: string): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 700;
  canvas.height = 130;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, 700, 130);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5;
    ctx.strokeRect(10, 10, 680, 110);
    ctx.fillStyle = ink;
    ctx.font = 'bold 72px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 350, 68, 640);
    // Folds in the cloth.
    const folds = ctx.createLinearGradient(0, 0, 700, 0);
    for (let i = 0; i <= 6; i++) {
      folds.addColorStop(i / 6, i % 2 ? 'rgba(0,0,0,0.14)' : 'rgba(255,255,255,0.06)');
    }
    ctx.fillStyle = folds;
    ctx.fillRect(0, 0, 700, 130);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** One printed panel of the barrier banners. */
export interface BannerPanel {
  readonly fill: string;
  readonly ink: string;
  readonly text: string;
}

/**
 * The barriers' banners, 24 m per repeat: the race's printed panels, and a gap where a
 * crossing opens. The canvas runs up the barrier across (u) and along the street down (v).
 */
export function barrierBannerTexture(panels: readonly BannerPanel[]): CanvasTexture {
  const w = 64;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const panel = h / 10;
    for (let i = 0; i < 9; i++) {
      const { fill, ink, text } = panels[i % panels.length]!;
      const y = i * panel;
      ctx.fillStyle = fill;
      ctx.fillRect(0, y + 2, w, panel - 4);
      ctx.save();
      ctx.translate(w / 2, y + panel / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = ink;
      ctx.font = 'bold 24px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 0, 0, panel - 12);
      ctx.restore();
      // The barrier's steel frame between panels.
      ctx.fillStyle = '#9aa0a6';
      ctx.fillRect(0, y, w, 3);
    }
    // The tenth panel is left open: a crossing for the people on the pavement.
  }
  const texture = new CanvasTexture(canvas);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(1, 1 / 24);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** Who stands in a crowd and how it is laid out along a loop of the street. */
export interface CrowdOptions {
  /** The street repeats every `loop` metres. */
  readonly loop: number;
  /** The front row stands `near` metres from the road's centre, the back no further than `far`. */
  readonly near: number;
  readonly far: number;
  /** Metres between one file of the crowd and the next. */
  readonly spacing: number;
  readonly wardrobe: Wardrobe;
  /** Flags a fan in the crowd may wave over their head, and the share who do. */
  readonly flags: readonly Material[];
  readonly flagShare: number;
  /** Seeds for the layout and for the clothes, so a crowd is the same on every ride. */
  readonly seeds: readonly [number, number];
  /** Leaves a gap in the crowd where `skip(side, offset, x)` is true. */
  readonly skip?: (side: -1 | 1, offset: number, x: number) => boolean;
  /**
   * The share of fans without a flag who dance with both arms thrown up, swaying on the beat.
   * Drawn from a seed of its own, so a crowd that leaves it out is laid out as before.
   */
  readonly armsUp?: number;
  /** Optional shared matte material for figure legs, bodies, heads and arms. */
  readonly figureMaterial?: MeshStandardMaterial;
  /** Optional shared material when solid-colour flags coalesce into one `InstancedMesh`. */
  readonly sharedSolidFlagMaterial?: MeshStandardMaterial;
}

interface Fan {
  readonly side: -1 | 1;
  readonly row: number;
  readonly offset: number;
  readonly x: number;
  readonly height: number;
  readonly phase: number;
  readonly sinP: number;
  readonly cosP: number;
  readonly cosH: number;
  readonly sinH: number;
  /** Which flag, if any, this fan waves over their head. */
  readonly flag: number;
  /** Whether this fan dances with both arms up. */
  readonly armsUp: boolean;
  readonly br: number;
  readonly bg: number;
  readonly bb: number;
  readonly lr: number;
  readonly lg: number;
  readonly lb: number;
  readonly hr: number;
  readonly hg: number;
  readonly hb: number;
  readonly ar: number;
  readonly ag: number;
  readonly ab: number;
  readonly fr: number;
  readonly fg: number;
  readonly fb: number;
}

const CROWD_BEHIND_CULL = -14;
const CROWD_SHADOW_END = 34;
const CROWD_FRONT_ROW_ONLY = 115;
const CROWD_HORIZON_CULL = 308;

/**
 * The crowd behind the barriers on both sides of the road: figures (`Figures`) bouncing on
 * their toes, facing the road, some holding a flag high on a short pole.
 */
export class Crowd {
  private readonly fans: Fan[] = [];
  private nearFigures: Figures | null = null;
  private farFigures: Figures | null = null;
  private nearCap = 1;
  private arms: InstancedMesh | null = null;
  private readonly flags: InstancedMesh[] = [];
  private flagCounts = new Int32Array(0);
  private coalescedSolidFlags = false;
  private lastBucket = Number.NaN;

  constructor(
    private readonly group: Group,
    private readonly disposables: { dispose(): void }[],
    private readonly options: CrowdOptions,
  ) {}

  build(): void {
    const o = this.options;
    const random = seeded(o.seeds[0]);
    const raw: {
      side: -1 | 1;
      row: number;
      offset: number;
      x: number;
      height: number;
      phase: number;
      flag: number;
      armsUp: boolean;
    }[] = [];
    for (const side of [-1, 1] as const) {
      for (let offset = 0; offset < o.loop; offset += o.spacing) {
        const rows = 1 + Math.floor(random() * 3);
        for (let row = 0; row < rows; row++) {
          const x = side * (o.near + row * 0.75 + random() * 0.35);
          if (Math.abs(x) > o.far) continue;
          const fan = {
            side,
            row,
            offset: offset + random() * 0.4,
            x,
            height: 0.92 + random() * 0.16,
            phase: random() * 6.3,
            flag: random() < o.flagShare ? Math.floor(random() * o.flags.length) : -1,
            armsUp: false,
          };
          if (!o.skip?.(side, fan.offset, fan.x)) raw.push(fan);
        }
      }
    }
    if (o.armsUp) {
      const dancing = seeded(o.seeds[0] + 2);
      raw.forEach((fan, i) => {
        if (fan.flag < 0 && dancing() < o.armsUp!) raw[i] = { ...fan, armsUp: true };
      });
    }
    const n = raw.length;
    const dress = seeded(o.seeds[1]);
    const pick = (list: readonly string[]) => list[Math.floor(dress() * list.length)]!;
    const robing = seeded(o.seeds[1] + 7);
    const tones = seeded(o.seeds[1] + 1);
    const skins: string[] = [];
    for (let i = 0; i < 2 * n; i++) {
      skins.push(o.wardrobe.skins[Math.floor(tones() * o.wardrobe.skins.length)]!);
    }
    const canCoalesceFlags =
      o.flags.length > 1 &&
      o.flags.every(
        (m): m is MeshStandardMaterial =>
          m instanceof MeshStandardMaterial &&
          !m.map &&
          !m.alphaMap &&
          !m.emissiveMap &&
          !m.transparent &&
          m.alphaTest === 0,
      );
    this.coalescedSolidFlags = canCoalesceFlags;
    const cBody = new Color();
    const cLeg = new Color();
    const cHead = new Color();
    const cArm = new Color();
    let armSlot = 0;
    let totalFlags = 0;
    const flagCaps = new Int32Array(o.flags.length);
    for (let i = 0; i < n; i++) {
      const r = raw[i]!;
      cBody.set(pick(o.wardrobe.tops));
      cLeg.set(pick(o.wardrobe.bottoms));
      cHead.set(pick(o.wardrobe.skins));
      if (o.wardrobe.robes) {
        let roll = robing();
        for (const robe of o.wardrobe.robes) {
          if (roll < robe.share) {
            cBody.set(robe.colour);
            cLeg.set(robe.colour);
            break;
          }
          roll -= robe.share;
        }
      }
      let fr = 1;
      let fg = 1;
      let fb = 1;
      if (r.armsUp) {
        cArm.set(skins[armSlot]!);
        armSlot += 2;
      } else if (r.flag >= 0) {
        cArm.set(skins[armSlot]!);
        armSlot++;
        flagCaps[r.flag]!++;
        totalFlags++;
        if (canCoalesceFlags) {
          const fc = (o.flags[r.flag] as MeshStandardMaterial).color;
          fr = fc.r;
          fg = fc.g;
          fb = fc.b;
        }
      } else {
        cArm.setRGB(1, 1, 1);
      }
      const heading = r.side < 0 ? Math.PI / 2 - 0.3 : -Math.PI / 2 + 0.3;
      this.fans.push({
        ...r,
        sinP: Math.sin(r.phase),
        cosP: Math.cos(r.phase),
        cosH: Math.cos(heading),
        sinH: Math.sin(heading),
        br: cBody.r,
        bg: cBody.g,
        bb: cBody.b,
        lr: cLeg.r,
        lg: cLeg.g,
        lb: cLeg.b,
        hr: cHead.r,
        hg: cHead.g,
        hb: cHead.b,
        ar: cArm.r,
        ag: cArm.g,
        ab: cArm.b,
        fr,
        fg,
        fb,
      });
    }
    const figMat = o.figureMaterial ?? new MeshStandardMaterial({ roughness: 0.82 });
    if (!o.figureMaterial) this.disposables.push(figMat);
    this.nearCap = Math.max(
      1,
      Math.min(n, Math.ceil(((CROWD_SHADOW_END - CROWD_BEHIND_CULL + 16) / o.loop) * n) + 32),
    );
    this.nearFigures = new Figures(
      this.group,
      this.disposables,
      this.nearCap,
      o.wardrobe,
      o.seeds[1],
      true,
      figMat,
    );
    this.farFigures = new Figures(
      this.group,
      this.disposables,
      Math.max(1, n),
      o.wardrobe,
      o.seeds[1],
      false,
      figMat,
    );
    const arm = new CylinderGeometry(0.045, 0.045, 0.7, 6);
    arm.deleteAttribute('uv');
    if (figMat.vertexColors) tintGeometry(arm, 0xffffff);
    this.disposables.push(arm);
    this.arms = this.instanced(arm, figMat, Math.max(1, armSlot), false);
    this.arms.setColorAt(0, cArm.setRGB(1, 1, 1));
    const flag = new PlaneGeometry(0.75, 0.5, 4, 1);
    this.disposables.push(flag);
    if (canCoalesceFlags) {
      const firstFlag = o.flags[0] as MeshStandardMaterial;
      const flagMat =
        o.sharedSolidFlagMaterial ??
        new MeshStandardMaterial({ side: firstFlag.side, roughness: firstFlag.roughness });
      if (!o.sharedSolidFlagMaterial) this.disposables.push(flagMat);
      if (flagMat.vertexColors) {
        tintGeometry(flag, 0xffffff);
        flag.deleteAttribute('uv');
      }
      const mesh = this.instanced(flag, flagMat, Math.max(1, totalFlags), false);
      mesh.setColorAt(0, cArm.setRGB(1, 1, 1));
      this.flags.push(mesh);
      this.flagCounts = new Int32Array(1);
    } else {
      this.flagCounts = new Int32Array(o.flags.length);
      o.flags.forEach((material, k) => {
        this.flags.push(this.instanced(flag, material, Math.max(1, flagCaps[k]!), false));
      });
    }
  }

  /**
   * Moves the crowd with the rider. `along` gives how far ahead a thing `offset` metres into
   * the loop stands, `heightAt` the road's height there; the crowd stands `kerb` above it.
   */
  place(
    time: number,
    heightAt: (metres: number) => number,
    along: (offset: number, every: number) => number,
    kerb: number,
  ): void {
    const { nearFigures, farFigures, arms } = this;
    if (!nearFigures || !farFigures || !arms) return;
    const loop = this.options.loop;
    const bucket = Math.floor(along(0, loop) * 0.5);
    const colorsChanged = bucket !== this.lastBucket;
    this.lastBucket = bucket;
    const flagCount = this.flagCounts;
    flagCount.fill(0);
    const armMatrices = arms.instanceMatrix.array as Float32Array;
    const armColors = arms.instanceColor!.array as Float32Array;
    const coalescedFlags = this.coalescedSolidFlags;
    const coalescedFlagColors =
      coalescedFlags && this.flags[0]?.instanceColor
        ? (this.flags[0].instanceColor.array as Float32Array)
        : null;
    const s42 = Math.sin(time * 4.2);
    const c42 = Math.cos(time * 4.2);
    const s30 = Math.sin(time * 3);
    const c30 = Math.cos(time * 3);
    let near = 0;
    let far = 0;
    let arm = 0;
    for (const fan of this.fans) {
      const metres = along(fan.offset, loop);
      if (metres <= CROWD_BEHIND_CULL || metres > CROWD_HORIZON_CULL) continue;
      if (metres > CROWD_FRONT_ROW_ONLY && fan.row > 0) continue;
      const y = heightAt(metres) + kerb;
      const w42 = s42 * fan.cosP + c42 * fan.sinP;
      const bounce = (w42 < 0 ? -w42 : w42) * 0.05;
      const h = fan.height;
      const cosS = fan.cosH * h;
      const sinS = fan.sinH * h;
      if (metres < CROWD_SHADOW_END && near < this.nearCap) {
        nearFigures.setYawScaled(near, fan.x, y, -metres, cosS, sinS, h, bounce);
        if (colorsChanged) {
          nearFigures.setColors(
            near,
            fan.br,
            fan.bg,
            fan.bb,
            fan.lr,
            fan.lg,
            fan.lb,
            fan.hr,
            fan.hg,
            fan.hb,
          );
        }
        near++;
      } else {
        farFigures.setYawScaled(far, fan.x, y, -metres, cosS, sinS, h, bounce);
        if (colorsChanged) {
          farFigures.setColors(
            far,
            fan.br,
            fan.bg,
            fan.bb,
            fan.lr,
            fan.lg,
            fan.lb,
            fan.hr,
            fan.hg,
            fan.hb,
          );
        }
        far++;
      }
      if (fan.armsUp) {
        const open = 0.38 + w42 * 0.14;
        const op2 = open * open;
        const cz = 1 - 0.5 * op2 * (1 - 0.08333333 * op2);
        const szAbs = open * (1 - 0.16666667 * op2);
        const reach = (0.2 + szAbs * 0.3) * h;
        const ay = y + 1.62 * h + bounce;
        const cy = fan.cosH;
        const sy = fan.sinH;
        for (const hand of [-1, 1]) {
          const sz = hand * szAbs;
          const sx0 = hand * reach;
          const o = arm * 16;
          armMatrices[o] = cosS * cz;
          armMatrices[o + 1] = sz * h;
          armMatrices[o + 2] = -sinS * cz;
          armMatrices[o + 3] = 0;
          armMatrices[o + 4] = -cosS * sz;
          armMatrices[o + 5] = cz * h;
          armMatrices[o + 6] = sinS * sz;
          armMatrices[o + 7] = 0;
          armMatrices[o + 8] = sinS;
          armMatrices[o + 9] = 0;
          armMatrices[o + 10] = cosS;
          armMatrices[o + 11] = 0;
          armMatrices[o + 12] = fan.x + sx0 * cy;
          armMatrices[o + 13] = ay;
          armMatrices[o + 14] = -metres - sx0 * sy;
          armMatrices[o + 15] = 1;
          if (colorsChanged) {
            const c3 = arm * 3;
            armColors[c3] = fan.ar;
            armColors[c3 + 1] = fan.ag;
            armColors[c3 + 2] = fan.ab;
          }
          arm++;
        }
        continue;
      }
      if (fan.flag < 0) continue;
      const sway = (s30 * fan.cosP + c30 * fan.sinP) * 0.5;
      const k = coalescedFlags ? 0 : fan.flag;
      const wy = fan.side * 0.4 + sway * 0.6;
      const wy2 = wy * wy;
      const cwy = 1 - 0.5 * wy2 * (1 - 0.08333333 * wy2);
      const swy = wy * (1 - 0.16666667 * wy2);
      const sSway = sway * (1 - 0.16666667 * sway * sway);
      const flagSlot = flagCount[k]!;
      flagCount[k] = flagSlot + 1;
      writeYawScaleMatrix(
        this.flags[k]!.instanceMatrix.array as Float32Array,
        flagSlot,
        fan.x + sSway * 0.25,
        y + 2.2 * h + bounce,
        -metres,
        cwy * h,
        swy * h,
        h,
      );
      if (colorsChanged && coalescedFlagColors) {
        const fc3 = flagSlot * 3;
        coalescedFlagColors[fc3] = fan.fr;
        coalescedFlagColors[fc3 + 1] = fan.fg;
        coalescedFlagColors[fc3 + 2] = fan.fb;
      }
      writeYawScaleMatrix(armMatrices, arm, fan.x, y + 1.4 * h + bounce, -metres, cosS, sinS, h);
      if (colorsChanged) {
        const c3 = arm * 3;
        armColors[c3] = fan.ar;
        armColors[c3 + 1] = fan.ag;
        armColors[c3 + 2] = fan.ab;
      }
      arm++;
    }
    nearFigures.setCount(near);
    farFigures.setCount(far);
    nearFigures.commit(colorsChanged);
    farFigures.commit(colorsChanged);
    arms.count = arm;
    arms.instanceMatrix.needsUpdate = true;
    if (colorsChanged && arms.instanceColor) arms.instanceColor.needsUpdate = true;
    for (let k = 0; k < this.flags.length; k++) {
      const f = this.flags[k]!;
      f.count = flagCount[k]!;
      f.instanceMatrix.needsUpdate = true;
      if (colorsChanged && coalescedFlags && f.instanceColor) {
        f.instanceColor.needsUpdate = true;
      }
    }
  }

  private instanced(
    geometry: BufferGeometry,
    material: Material,
    n: number,
    castShadow = true,
  ): InstancedMesh {
    const mesh = new InstancedMesh(geometry, material, n);
    mesh.frustumCulled = false;
    mesh.castShadow = castShadow;
    this.disposables.push(mesh);
    this.group.add(mesh);
    return mesh;
  }
}

/** A curtain of mist across the horizon: how far ahead it stands, how tall, how thick. */
export interface MistCurtain {
  readonly ahead: number;
  readonly height: number;
  readonly opacity: number;
}

export interface MistOptions {
  readonly colour: number;
  /** The street repeats every `loop` metres; the banks drift along it. */
  readonly loop: number;
  readonly curtains: readonly MistCurtain[];
  /** How many banks lie low over open ground, and where the k-th lies off the road's centre. */
  readonly banks: number;
  readonly bankX: (k: number) => number;
}

/**
 * Mist a street draws itself, since the physical sky takes no fog: soft curtains across the
 * horizon that veil the lower sky and whatever stands behind them, and banks lying low over
 * open ground, drifting on the street's clock.
 */
export class Mist {
  private readonly curtains: { mesh: Mesh; ahead: number }[] = [];
  private readonly banks: { mesh: Mesh; offset: number; x: number }[] = [];

  constructor(
    private readonly group: Group,
    private readonly disposables: { dispose(): void }[],
    private readonly track: <T extends Texture>(texture: T) => T,
    private readonly options: MistOptions,
  ) {}

  build(): void {
    const o = this.options;
    const veil = this.track(mistTexture(true));
    for (const c of o.curtains) {
      const plane = new PlaneGeometry(9000, c.height);
      plane.translate(0, c.height / 2, 0);
      const material = new MeshBasicMaterial({
        color: o.colour,
        map: veil,
        transparent: true,
        opacity: c.opacity,
        depthWrite: false,
        fog: false,
      });
      this.disposables.push(plane, material);
      const mesh = new Mesh(plane, material);
      mesh.renderOrder = -1;
      this.curtains.push({ mesh, ahead: c.ahead });
      this.group.add(mesh);
    }
    const sheet = new PlaneGeometry(90, 70);
    sheet.rotateX(-Math.PI / 2);
    const material = new MeshBasicMaterial({
      color: o.colour,
      map: this.track(mistTexture(false)),
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    this.disposables.push(sheet, material);
    for (let k = 0; k < o.banks; k++) {
      const mesh = new Mesh(sheet, material);
      this.group.add(mesh);
      this.banks.push({ mesh, offset: (k * o.loop) / o.banks, x: o.bankX(k) });
    }
  }

  /**
   * Stands each curtain on the road's height that far ahead and floats the banks 1.6 m over
   * the ground, `rise(x)` above the road `x` metres off its centre.
   */
  place(
    time: number,
    heightAt: (metres: number) => number,
    along: (offset: number, every: number) => number,
    rise: (x: number) => number,
  ): void {
    for (const c of this.curtains) c.mesh.position.set(0, heightAt(c.ahead) - 20, -c.ahead);
    for (const bank of this.banks) {
      const metres = along(bank.offset + time * 0.4, this.options.loop);
      bank.mesh.position.set(bank.x, heightAt(metres) + rise(bank.x) + 1.6, -metres);
    }
  }
}

/**
 * Mist's alpha: for a curtain, thick at the foot and thinning upward; for a bank, soft
 * blotches fading at the edges.
 */
function mistTexture(curtain: boolean): CanvasTexture {
  return canvasTexture(256, 256, (g) => {
    if (curtain) {
      const fade = g.createLinearGradient(0, 256, 0, 0);
      fade.addColorStop(0, 'rgba(255,255,255,1)');
      fade.addColorStop(0.3, 'rgba(255,255,255,0.95)');
      fade.addColorStop(0.6, 'rgba(255,255,255,0.55)');
      fade.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = fade;
      g.fillRect(0, 0, 256, 256);
      return;
    }
    const random = seeded(439);
    for (let i = 0; i < 26; i++) {
      const x = 40 + random() * 176;
      const y = 40 + random() * 176;
      const r = 24 + random() * 40;
      const blot = g.createRadialGradient(x, y, 0, x, y, r);
      blot.addColorStop(0, 'rgba(255,255,255,0.5)');
      blot.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = blot;
      g.fillRect(0, 0, 256, 256);
    }
  });
}

/**
 * Pop-up tents for a ride's village: a 3 m square canopy peaked over four white legs, a printed
 * valance on every side naming the tent, and a trestle table under it laid with water bottles.
 */
export class PopupTents {
  private readonly frame: BufferGeometry;
  private readonly roof = new ConeGeometry(2.12, 0.8, 4, 1, true)
    .rotateY(Math.PI / 4)
    .translate(0, 2.7, 0);
  private readonly valanceRing: BufferGeometry;
  private readonly white = new MeshStandardMaterial({
    color: 0xf2f2ee,
    metalness: 0.4,
    roughness: 0.4,
  });

  private readonly cloths = new Map<string, MeshStandardMaterial>();
  private readonly prints = new Map<string, MeshStandardMaterial>();

  constructor(
    private readonly disposables: { dispose(): void }[],
    private readonly track: <T extends Texture>(texture: T) => T,
  ) {
    const frameParts: BufferGeometry[] = [];
    for (const [lx, lz] of [
      [-1.45, -1.45],
      [1.45, -1.45],
      [-1.45, 1.45],
      [1.45, 1.45],
    ] as const) {
      frameParts.push(new CylinderGeometry(0.03, 0.03, 2.3, 6).translate(lx, 1.15, lz));
    }
    frameParts.push(new BoxGeometry(1.9, 0.05, 0.7).translate(0, 0.75, 0));
    for (const [tx, tz] of [
      [-0.85, -0.3],
      [-0.85, 0.3],
      [0.85, -0.3],
      [0.85, 0.3],
    ] as const) {
      frameParts.push(new CylinderGeometry(0.03, 0.03, 0.74, 6).translate(tx, 0.37, tz));
    }
    this.frame = mergeGeometries(frameParts.map((p) => (p.index ? p.toNonIndexed() : p)))!;
    frameParts.forEach((p) => p.dispose());

    const valances: BufferGeometry[] = [];
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2;
      valances.push(
        new PlaneGeometry(3, 0.5).rotateY(a).translate(Math.sin(a) * 1.5, 2.05, Math.cos(a) * 1.5),
      );
    }
    this.valanceRing = mergeGeometries(valances)!;
    valances.forEach((v) => v.dispose());

    disposables.push(this.frame, this.roof, this.valanceRing, this.white);
  }

  /** A tent with `text` on its valance, in `fill` with `ink` lettering. */
  make(text: string, fill: string, ink: string): Group {
    const tent = new Group();
    let cloth = this.cloths.get(fill);
    if (!cloth) {
      cloth = new MeshStandardMaterial({ color: fill, side: DoubleSide, roughness: 0.7 });
      this.cloths.set(fill, cloth);
      this.disposables.push(cloth);
    }
    const printKey = `${text}|${fill}|${ink}`;
    let print = this.prints.get(printKey);
    if (!print) {
      print = new MeshStandardMaterial({
        map: this.track(clothBannerTexture(text, fill, ink)),
        side: DoubleSide,
        roughness: 0.7,
      });
      this.prints.set(printKey, print);
      this.disposables.push(print);
    }
    const canopy = new Mesh(this.roof, cloth);
    canopy.castShadow = true;
    tent.add(new Mesh(this.frame, this.white), canopy, new Mesh(this.valanceRing, print));
    return tent;
  }
}

/** A feather flag's colour and the word down it: the word, the cloth's fill and the ink. */
export type FeatherWord = readonly [string, string, string];

/**
 * Feather flags, the race's tall teardrop flags on slim steel poles, a word down each. `make(k)`
 * returns the k-th flag standing at its group's origin, cycling through the words; the street
 * places it.
 */
export class FeatherFlags {
  private readonly pole = new CylinderGeometry(0.025, 0.025, 4, 6).translate(0, 2, 0);
  private readonly cloth = new PlaneGeometry(0.75, 3).translate(0.38, 2.4, 0);
  private readonly steel = new MeshStandardMaterial({
    color: 0x9aa0a6,
    metalness: 0.5,
    roughness: 0.4,
  });
  private readonly cloths: MeshStandardMaterial[];

  constructor(
    disposables: { dispose(): void }[],
    track: <T extends Texture>(texture: T) => T,
    words: readonly FeatherWord[],
  ) {
    this.cloths = words.map(
      ([word, fill, ink]) =>
        new MeshStandardMaterial({
          map: track(featherTexture(word, fill, ink)),
          alphaTest: 0.5,
          side: DoubleSide,
          roughness: 0.8,
        }),
    );
    disposables.push(this.pole, this.cloth, this.steel, ...this.cloths);
  }

  /** The k-th flag, its cloth flying across the road's direction. */
  make(k: number): Group {
    const flag = new Group();
    const c = new Mesh(this.cloth, this.cloths[k % this.cloths.length]!);
    c.rotation.y = Math.PI / 2;
    flag.add(new Mesh(this.pole, this.steel), c);
    return flag;
  }
}

/** A feather flag's teardrop, `word` down it, on a clear ground. */
function featherTexture(word: string, fill: string, ink: string): CanvasTexture {
  return canvasTexture(128, 512, (g) => {
    g.fillStyle = fill;
    g.beginPath();
    g.moveTo(4, 508);
    g.lineTo(4, 40);
    g.quadraticCurveTo(10, 4, 70, 8);
    g.quadraticCurveTo(124, 20, 124, 120);
    g.lineTo(100, 508);
    g.closePath();
    g.fill();
    g.save();
    g.translate(64, 280);
    g.rotate(-Math.PI / 2);
    g.fillStyle = ink;
    g.font = 'bold 64px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(word, 0, 0, 400);
    g.restore();
  });
}

/** A dash of `colour` and a gap of the same: a centre line, 8 m to the texture. */
export function dashTexture(colour: string): CanvasTexture {
  return canvasTexture(16, 256, (g) => {
    g.fillStyle = colour;
    g.fillRect(0, 0, 16, 128);
  });
}

/**
 * Boxes collected per material and merged into one mesh each, so a building, a vehicle or any
 * other thing made of many boxes costs one draw call per material. `box` takes its size, its
 * centre and an optional tilt about z; `build` merges them into a group.
 */
export class BoxBuilder {
  private readonly parts = new Map<MeshStandardMaterial, BufferGeometry[]>();
  private readonly unit = new BoxGeometry(1, 1, 1);
  private readonly matrix = new Matrix4();

  box(
    material: MeshStandardMaterial,
    size: [number, number, number],
    at: [number, number, number],
    tilt = 0,
  ): void {
    const g = this.unit.clone();
    g.scale(...size);
    if (tilt) g.applyMatrix4(this.matrix.makeRotationZ(tilt));
    g.translate(...at);
    const list = this.parts.get(material) ?? [];
    list.push(g);
    this.parts.set(material, list);
  }

  build(disposables: { dispose(): void }[]): Group {
    const group = new Group();
    for (const [material, list] of this.parts) {
      const merged = mergeGeometries(list);
      for (const g of list) g.dispose();
      disposables.push(merged);
      const mesh = new Mesh(merged, material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
    this.unit.dispose();
    return group;
  }
}

/**
 * Palms, as South Beach and Ibiza plant them: a slightly curved trunk of stacked rings, wider at
 * the foot, under a crown of eleven fronds arching out and drooping at their tips. The trunk and
 * the crown are made once and shared by every palm.
 */
export class Palms {
  private readonly trunk: BufferGeometry;
  private readonly crown: BufferGeometry;
  private readonly bark: MeshStandardMaterial;
  private readonly leaves: MeshStandardMaterial;

  constructor(disposables: { dispose(): void }[], track: <T extends Texture>(texture: T) => T) {
    const parts: BufferGeometry[] = [];
    for (let i = 0; i < 6; i++) {
      const ring = new CylinderGeometry(0.2 - i * 0.012, 0.22 - i * 0.012, 1.6, 8);
      ring.translate(i * i * 0.02, 0.8 + i * 1.55, 0);
      parts.push(ring);
    }
    this.trunk = mergeGeometries(parts)!;
    parts.forEach((p) => p.dispose());
    const fronds: BufferGeometry[] = [];
    for (let i = 0; i < 11; i++) {
      const frond = new PlaneGeometry(0.9, 3.6, 1, 6);
      const position = frond.getAttribute('position') as BufferAttribute;
      for (let v = 0; v < position.count; v++) {
        const y = position.getY(v) + 1.8;
        // Each frond arches out and droops at the tip.
        position.setXYZ(v, position.getX(v), 0.4 * y - 0.11 * y * y, y);
      }
      frond.rotateY((i / 11) * Math.PI * 2 + (i % 2) * 0.2);
      frond.translate(0.5, 9.4, 0);
      fronds.push(frond);
    }
    this.crown = mergeGeometries(fronds)!;
    fronds.forEach((f) => f.dispose());
    this.crown.computeVertexNormals();
    const bark = track(barkTexture());
    bark.wrapS = RepeatWrapping;
    bark.wrapT = RepeatWrapping;
    this.bark = new MeshStandardMaterial({ map: bark, roughness: 1 });
    this.leaves = new MeshStandardMaterial({
      map: track(frondTexture()),
      alphaTest: 0.45,
      side: DoubleSide,
      roughness: 0.85,
    });
    disposables.push(this.trunk, this.crown, this.bark, this.leaves);
  }

  /** A palm, sized and turned by `random`, its foot at the origin. */
  make(random: () => number): Group {
    const palm = new Group();
    const t = new Mesh(this.trunk, this.bark);
    const c = new Mesh(this.crown, this.leaves);
    t.castShadow = true;
    c.castShadow = true;
    palm.add(t, c);
    palm.scale.setScalar(0.85 + random() * 0.35);
    palm.rotation.y = random() * Math.PI * 2;
    return palm;
  }
}

/** Palm bark: grey rings. */
function barkTexture(): CanvasTexture {
  return canvasTexture(64, 256, (g) => {
    g.fillStyle = '#9a8f80';
    g.fillRect(0, 0, 64, 256);
    for (let y = 0; y < 256; y += 10) {
      g.fillStyle = 'rgba(60,50,40,0.35)';
      g.fillRect(0, y, 64, 3);
    }
  });
}

/** A palm frond: a midrib with leaflets either side, transparent round it. */
function frondTexture(): CanvasTexture {
  return canvasTexture(128, 512, (g) => {
    g.clearRect(0, 0, 128, 512);
    for (let y = 20; y < 500; y += 9) {
      const reach = 58 * Math.sin((Math.PI * y) / 512);
      g.strokeStyle = `hsl(${100 + (y % 3) * 6},50%,${26 + (y % 5) * 3}%)`;
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(64, y);
      g.lineTo(64 - reach, y + 26);
      g.moveTo(64, y);
      g.lineTo(64 + reach, y + 26);
      g.stroke();
    }
    g.fillStyle = '#5a6b2c';
    g.fillRect(61, 0, 6, 512);
  });
}

/** What `paintedRows` lays: names either side of the crown, and slogans right across it. */
export interface PaintedRowsOptions {
  /** The loop the rows repeat along, and a row every this many metres from `start`. */
  readonly loop: number;
  readonly every: number;
  readonly start: number;
  /** The street's kerb height: the paint lies on the road, this far below the props' feet. */
  readonly kerb: number;
  /** Names and their colours, two to a row in staggered lanes. */
  readonly names: readonly (readonly [string, string])[];
  /** Slogans and their colours, painted big across the road on every third row. */
  readonly slogans: readonly (readonly [string, string])[];
}

/**
 * The pitch of the road `metres` ahead, nose up on a climb, from its height a metre either side:
 * the angle about x that lays a thing lying on the road, as paint does, along the slope instead
 * of level through it.
 */
export function slopeAt(heightAt: (metres: number) => number, metres: number): number {
  return Math.atan((heightAt(metres + 1) - heightAt(metres - 1)) / 2);
}

/**
 * Names and cries painted all over the road, as Bonneville and Ibiza paint them: a row every few
 * metres of two names in staggered lanes either side of the crown, and every third row a slogan
 * painted big right across the road. One material per name, shared by every row that paints it.
 * Returns each painting with its offset along the loop and its x, for the street to place.
 */
export function paintedRows(
  options: PaintedRowsOptions,
  disposables: { dispose(): void }[],
  track: <T extends Texture>(texture: T) => T,
): { mesh: Group; offset: number; x: number; lies: true }[] {
  const name = new PlaneGeometry(2.4, 8);
  const slogan = new PlaneGeometry(6, 10);
  disposables.push(name, slogan);
  const materials = new Map<string, MeshStandardMaterial>();
  const paint = (text: string, colour: string) => {
    const key = `${text}|${colour}`;
    let material = materials.get(key);
    if (!material) {
      material = new MeshStandardMaterial({
        map: track(paintTexture(text, colour)),
        alphaTest: 0.35,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        roughness: 0.7,
      });
      disposables.push(material);
      materials.set(key, material);
    }
    return material;
  };
  const rows: { mesh: Group; offset: number; x: number; lies: true }[] = [];
  const lay = (
    geometry: PlaneGeometry,
    text: string,
    colour: string,
    offset: number,
    x: number,
  ) => {
    const mesh = new Mesh(geometry, paint(text, colour));
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.012 - options.kerb;
    const holder = new Group();
    holder.add(mesh);
    rows.push({ mesh: holder, offset, x, lies: true });
  };
  let k = 0;
  for (let row = 0; row < Math.floor(options.loop / options.every); row++) {
    const offset = options.start + row * options.every;
    if (row % 3 === 2) {
      const [text, colour] = options.slogans[Math.floor(row / 3) % options.slogans.length]!;
      lay(slogan, text, colour, offset, 0);
      continue;
    }
    const stagger = row % 2 ? 0.3 : -0.3;
    for (const x of [-1.7 + stagger, 1.7 + stagger]) {
      const [text, colour] = options.names[k++ % options.names.length]!;
      lay(name, text, colour, offset, x);
    }
  }
  return rows;
}

/**
 * Superyachts, as Monaco and Dubai Marina moor them: sleek hulls in white, navy or graphite with
 * raked bows, two to four white decks stepping back above them with sloping fronts and bands of
 * dark glass, the hardtop, the mast and its radar dome. `make` returns one `length` long, its
 * stern at +z and its bow at -z, side-on profiles extruded across its beam; the materials and the
 * unit box are made once and shared by every yacht.
 */
export class Yachts {
  private readonly hulls: MeshStandardMaterial[];
  private readonly white = new MeshStandardMaterial({ color: 0xfbfbf8, roughness: 0.3 });
  private readonly glass = new MeshStandardMaterial({
    color: 0x141c26,
    roughness: 0.08,
    metalness: 0.7,
  });
  private readonly unit = new BoxGeometry(1, 1, 1);
  private readonly radar = new SphereGeometry(0.6, 12, 8);

  constructor(
    private readonly disposables: { dispose(): void }[],
    hulls: readonly number[],
  ) {
    this.hulls = hulls.map(
      (colour) => new MeshStandardMaterial({ color: colour, roughness: 0.3, metalness: 0.25 }),
    );
    disposables.push(...this.hulls, this.white, this.glass, this.unit, this.radar);
  }

  /** The k-th yacht, in the k-th hull colour; `random` picks how many decks it has. */
  make(k: number, length: number, random: () => number): Group {
    const g = new Group();
    const hull = this.hulls[k % this.hulls.length]!;
    const beam = Math.max(6, length * 0.18);
    const L = length;
    // A side profile, `x` along the yacht (stern +), extruded `width` across and stood upright.
    const prism = (
      points: readonly (readonly [number, number])[],
      width: number,
      material: MeshStandardMaterial,
    ) => {
      const shape = new Shape();
      shape.moveTo(points[0]![0], points[0]![1]);
      for (const [x, y] of points.slice(1)) shape.lineTo(x, y);
      shape.closePath();
      const geometry = new ExtrudeGeometry(shape, { depth: width, bevelEnabled: false });
      geometry.translate(0, 0, -width / 2);
      geometry.rotateY(-Math.PI / 2);
      this.disposables.push(geometry);
      const mesh = new Mesh(geometry, material);
      mesh.castShadow = true;
      g.add(mesh);
      return mesh;
    };
    // The hull: a square stern, the sheer rising to a raked bow.
    prism(
      [
        [L / 2, -1.2],
        [L / 2, 2.4],
        [-L / 2, 3.4],
        [-L / 2 + L * 0.2, -1.2],
      ],
      beam,
      hull,
    );
    // The decks, stepping back, each with its sloping front and its band of glass.
    const decks = 2 + Math.floor(random() * 3);
    let y = 2.5;
    let aft = L / 2 - L * 0.07;
    let span = L * 0.64;
    for (let d = 0; d < decks; d++) {
      const width = beam * (0.88 - d * 0.1);
      prism(
        [
          [aft, y],
          [aft, y + 2.5],
          [aft - span * 0.86, y + 2.5],
          [aft - span, y],
        ],
        width,
        this.white,
      );
      const band = new Mesh(this.unit, this.glass);
      band.scale.set(width + 0.08, 1.1, span * 0.7);
      band.position.set(0, y + 1.35, aft - span * 0.47);
      g.add(band);
      y += 2.5;
      aft -= L * 0.05;
      span *= 0.72;
    }
    // The hardtop over the flybridge, the mast and the radar dome.
    const top = new Mesh(this.unit, this.white);
    top.scale.set(beam * 0.6, 0.25, span * 1.1);
    top.position.set(0, y + 1.6, aft - span * 0.5);
    const mast = new Mesh(this.unit, this.white);
    mast.scale.set(0.3, 3.2, 0.3);
    mast.position.set(0, y + 3.2, aft - span * 0.5);
    const radar = new Mesh(this.radar, this.white);
    radar.position.set(0, y + 5, aft - span * 0.5);
    g.add(top, mast, radar);
    return g;
  }
}

/**
 * Bunting strung across a street from -`span` to `span`, as Notting Hill and Dubai Marina hang
 * it: a pennant every 0.55 m, its bottom edge pinched to a point, coloured in turn from
 * `colours`, along each string of `strings`, a [height, lean] pair: the string `high` metres up
 * at its ends, sagging `sag` metres at the middle, `lean` metres along the street. One merged
 * geometry with vertex colours, for a material with `vertexColors`.
 */
export function buntingGeometry(
  span: number,
  colours: readonly string[],
  strings: readonly (readonly [number, number])[],
  sag = 1.4,
): BufferGeometry {
  const lines: BufferGeometry[] = [];
  for (const [high, lean] of strings) {
    const parts: BufferGeometry[] = [];
    let k = 0;
    for (let x = -span; x < span; x += 0.55, k++) {
      const u = x / span;
      const flag = new PlaneGeometry(0.42, 0.5);
      // A pennant: the bottom edge pinched to a point.
      const position = flag.getAttribute('position');
      position.setX(2, 0);
      position.setX(3, 0);
      flag.translate(0, high - sag * (1 - u * u) - 0.25, 0);
      flag.translate(x, 0, lean);
      const colour = new Color(colours[k % colours.length]!);
      const tint = new Float32Array(position.count * 3);
      for (let i = 0; i < position.count; i++) colour.toArray(tint, i * 3);
      flag.setAttribute('color', new BufferAttribute(tint, 3));
      parts.push(flag);
    }
    lines.push(mergeGeometries(parts)!);
    parts.forEach((p) => p.dispose());
  }
  const geometry = mergeGeometries(lines)!;
  lines.forEach((s) => s.dispose());
  return geometry;
}

/**
 * A soft round glow, white at its heart fading warm to nothing at its edge, for the halo an
 * additive quad draws round a light: Ibiza's festoon bulbs, Lee Valley's arena lights.
 */
export function haloTexture(): CanvasTexture {
  return canvasTexture(64, 64, (g) => {
    const glow = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    glow.addColorStop(0, 'rgba(255,255,255,1)');
    glow.addColorStop(0.2, 'rgba(255,235,190,0.7)');
    glow.addColorStop(0.55, 'rgba(255,190,110,0.18)');
    glow.addColorStop(1, 'rgba(255,170,80,0)');
    g.fillStyle = glow;
    g.fillRect(0, 0, 64, 64);
  });
}

/**
 * Lifeguard towers, as South Beach and Santa Monica stand them on the sand: a painted hut on four
 * white stilts, its deck, a band of trim, a pyramid roof, a ramp down to the sand and a red flag
 * on a mast. `make(i)` paints the i-th in the next of five pairs of colours; the pieces are made
 * once and shared by every tower.
 */
export class LifeguardTowers {
  private static readonly PAINTS = [
    ['#ff4fa8', '#ffe14a'],
    ['#2fd3cf', '#ff9ec9'],
    ['#ffb23f', '#7ad0ff'],
    ['#c9b8f2', '#3fe08a'],
    ['#f26b5b', '#fdf5e4'],
  ] as const;
  private readonly unit = new BoxGeometry(1, 1, 1);
  private readonly roof = new ConeGeometry(2.2, 0.9, 4);
  private readonly cloth = new PlaneGeometry(0.8, 0.5);
  private readonly white: MeshStandardMaterial;
  private readonly red: MeshStandardMaterial;
  private readonly paints: (readonly [MeshStandardMaterial, MeshStandardMaterial])[];

  constructor(disposables: { dispose(): void }[], track: <T extends Texture>(texture: T) => T) {
    this.roof.rotateY(Math.PI / 4);
    this.white = new MeshStandardMaterial({ color: 0xf6f3ea, roughness: 0.7 });
    this.red = new MeshStandardMaterial({ color: 0xd8283a, side: DoubleSide, roughness: 0.8 });
    this.paints = LifeguardTowers.PAINTS.map(([wall, trim]) => {
      const body = new MeshStandardMaterial({
        map: track(hutTexture(wall, trim)),
        roughness: 0.7,
      });
      const accent = new MeshStandardMaterial({ color: trim, roughness: 0.7 });
      disposables.push(body, accent);
      return [body, accent] as const;
    });
    disposables.push(this.unit, this.roof, this.cloth, this.white, this.red);
  }

  /** The i-th tower, its ramp running down toward -x, its feet at the origin. */
  make(i: number): Group {
    const [body, accent] = this.paints[i % this.paints.length]!;
    const tower = new Group();
    tower.scale.setScalar(1.3);
    const box = (m: Material, w: number, h: number, d: number, x: number, y: number, z = 0) => {
      const mesh = new Mesh(this.unit, m);
      mesh.scale.set(w, h, d);
      mesh.position.set(x, y + h / 2, z);
      mesh.castShadow = true;
      tower.add(mesh);
      return mesh;
    };
    for (const [x, z] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ] as const) {
      box(this.white, 0.15, 1.8, 0.15, x, 0, z);
    }
    box(this.white, 3.2, 0.15, 3.2, 0, 1.8); // deck
    box(body, 2.6, 2, 2.6, 0, 1.95); // hut
    box(accent, 3.2, 0.12, 3.2, 0, 3.95);
    const r = new Mesh(this.roof, accent);
    r.position.y = 4.5;
    tower.add(r);
    const ramp = box(this.white, 1, 0.1, 3.4, -2.2, 0.9);
    ramp.rotation.z = 0.55;
    const mast = box(this.white, 0.06, 2, 0.06, 0, 4.4);
    mast.castShadow = false;
    const flag = new Mesh(this.cloth, this.red);
    flag.position.set(0, 6.1, 0.42);
    flag.rotation.y = Math.PI / 2;
    tower.add(flag);
    return tower;
  }
}

/** A lifeguard hut's boards in `wall`, with a band of `trim` and a dark window. */
function hutTexture(wall: string, trim: string): CanvasTexture {
  return canvasTexture(256, 256, (g) => {
    g.fillStyle = wall;
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = 'rgba(0,0,0,0.08)';
    for (let x = 0; x < 256; x += 16) g.fillRect(x, 0, 2, 256);
    g.fillStyle = trim;
    g.fillRect(0, 180, 256, 36);
    g.fillStyle = '#2b3a4a';
    g.fillRect(48, 50, 160, 90);
    g.fillStyle = trim;
    g.fillRect(124, 50, 8, 90);
  });
}

/**
 * A salt crust, as Bonneville and Badwater dry into it: white, cracked into a jittered hexagonal
 * net of polygons with low ridges along the cracks.
 */
export function saltCrustTexture(): CanvasTexture {
  return canvasTexture(256, 256, (g) => {
    g.fillStyle = '#f2f1ec';
    g.fillRect(0, 0, 256, 256);
    const random = seeded(4403);
    g.strokeStyle = 'rgba(160,156,146,0.55)';
    g.lineWidth = 2;
    // A jittered hexagonal net of cracks.
    for (let row = 0; row < 9; row++) {
      for (let col = 0; col < 9; col++) {
        const cx = col * 32 + (row % 2) * 16;
        const cy = row * 30;
        g.beginPath();
        for (let a = 0; a <= 6; a++) {
          const angle = (a / 6) * Math.PI * 2 + 0.5;
          const rr = 17 + (random() - 0.5) * 4;
          const x = cx + Math.cos(angle) * rr;
          const y = cy + Math.sin(angle) * rr;
          if (a === 0) g.moveTo(x, y);
          else g.lineTo(x, y);
        }
        g.stroke();
      }
    }
    for (let i = 0; i < 500; i++) {
      g.fillStyle = 'rgba(200,196,186,0.25)';
      g.fillRect(random() * 256, random() * 256, 2, 2);
    }
  });
}

/** Alpine meadow: short grass with flowers. */
export function meadowTexture(): CanvasTexture {
  return canvasTexture(256, 256, (g) => {
    speckle(g, 256, 256, '#6a9a48', 1549);
    const random = seeded(1553);
    for (let i = 0; i < 140; i++) {
      g.fillStyle = ['#e8e4dc', '#ffd23f', '#b088e0', '#ff6b5a'][Math.floor(random() * 4)]!;
      g.fillRect(random() * 256, random() * 256, 2 + random() * 3, 2 + random() * 3);
    }
  });
}

/** The Dolomite rock: pale grey-gold, banded in layers, streaked by rain. */
export function dolomiteTexture(): CanvasTexture {
  return canvasTexture(256, 256, (g) => {
    speckle(g, 256, 256, '#c8c0b0', 1559);
    const random = seeded(1567);
    g.fillStyle = 'rgba(90,80,70,0.3)';
    for (let y = 10; y < 256; y += 18 + random() * 12) g.fillRect(0, y, 256, 2 + random() * 3);
    for (let i = 0; i < 60; i++) {
      g.fillStyle = `rgba(70,64,58,${0.12 + random() * 0.2})`;
      g.fillRect(random() * 256, random() * 256, 2 + random() * 4, 12 + random() * 40);
    }
  });
}

/** Eases from 0 below t = 0 up to 1 above t = 1. */
export function ease(t: number): number {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
}

/**
 * Terrain as a heightfield `width` by `depth` metres centred on (x, z), with `across` by `along`
 * cells: `height` raises each vertex at its place beside the road, and `colour` paints it by its
 * height, so rock bands, scree and snow follow the terrain. A vertex never dips below 0, and the
 * whole field sits 4 m down so its foot meets the ground.
 */
export function heightfield(
  disposables: { dispose(): void }[],
  [cx, cz]: readonly [number, number],
  [width, depth, across, along]: readonly [number, number, number, number],
  height: (x: number, z: number) => number,
  colour: (y: number, z: number) => Color,
): PlaneGeometry {
  const field = new PlaneGeometry(width, depth, across, along);
  field.rotateX(-Math.PI / 2);
  field.translate(cx, 0, cz);
  const position = field.getAttribute('position');
  const paint = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const z = position.getZ(i);
    const y = Math.max(0, height(x, z));
    position.setY(i, y - 4);
    colour(y, z).toArray(paint, i * 3);
  }
  field.setAttribute('color', new BufferAttribute(paint, 3));
  field.computeVertexNormals();
  disposables.push(field);
  return field;
}

function flipTriangleWinding(geometry: BufferGeometry): void {
  const index = geometry.index;
  if (index) {
    const idxArr = index.array as Uint16Array | Uint32Array;
    for (let i = 0; i + 2 < idxArr.length; i += 3) {
      const tmp = idxArr[i + 1]!;
      idxArr[i + 1] = idxArr[i + 2]!;
      idxArr[i + 2] = tmp;
    }
    index.needsUpdate = true;
    return;
  }
  const pos = geometry.getAttribute('position');
  if (!pos) return;
  const count = pos.count;
  for (const name of Object.keys(geometry.attributes)) {
    const attr = geometry.getAttribute(name) as BufferAttribute;
    const arr = attr.array as Float32Array;
    const item = attr.itemSize;
    for (let v = 0; v + 2 < count; v += 3) {
      const o1 = (v + 1) * item;
      const o2 = (v + 2) * item;
      for (let k = 0; k < item; k++) {
        const tmp = arr[o1 + k]!;
        arr[o1 + k] = arr[o2 + k]!;
        arr[o2 + k] = tmp;
      }
    }
  }
}

function sliceGeometryRange(src: BufferGeometry, start: number, count: number): BufferGeometry {
  const index = src.index;
  if (index) {
    const srcIdx = index.array;
    const remap = new Map<number, number>();
    const outIndices = new Uint32Array(count);
    const usedVerts: number[] = [];
    for (let i = 0; i < count; i++) {
      const oldV = srcIdx[start + i]!;
      let newV = remap.get(oldV);
      if (newV === undefined) {
        newV = usedVerts.length;
        remap.set(oldV, newV);
        usedVerts.push(oldV);
      }
      outIndices[i] = newV;
    }
    const out = new BufferGeometry();
    for (const name of Object.keys(src.attributes)) {
      const attr = src.getAttribute(name) as BufferAttribute;
      const srcArr = attr.array as Float32Array;
      const item = attr.itemSize;
      const dstArr = new Float32Array(usedVerts.length * item);
      for (let v = 0; v < usedVerts.length; v++) {
        const so = usedVerts[v]! * item;
        const doff = v * item;
        for (let k = 0; k < item; k++) dstArr[doff + k] = srcArr[so + k]!;
      }
      out.setAttribute(name, new BufferAttribute(dstArr, item, attr.normalized));
    }
    out.setIndex(
      new BufferAttribute(usedVerts.length <= 65535 ? new Uint16Array(outIndices) : outIndices, 1),
    );
    return out;
  }
  const out = new BufferGeometry();
  for (const name of Object.keys(src.attributes)) {
    const attr = src.getAttribute(name) as BufferAttribute;
    const item = attr.itemSize;
    const sliced = (attr.array as Float32Array).slice(start * item, (start + count) * item);
    out.setAttribute(name, new BufferAttribute(sliced, item, attr.normalized));
  }
  return out;
}

export function tintGeometry(
  geometry: BufferGeometry,
  colour: string | number | Color,
): BufferGeometry {
  const c = colour instanceof Color ? colour : new Color(colour);
  const pos = geometry.getAttribute('position');
  const existing = geometry.getAttribute('color') as BufferAttribute | undefined;
  if (existing) {
    const arr = existing.array as Float32Array;
    for (let i = 0; i < pos.count; i++) {
      const o = i * 3;
      arr[o] = arr[o]! * c.r;
      arr[o + 1] = arr[o + 1]! * c.g;
      arr[o + 2] = arr[o + 2]! * c.b;
    }
    existing.needsUpdate = true;
    return geometry;
  }
  const paint = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const o = i * 3;
    paint[o] = c.r;
    paint[o + 1] = c.g;
    paint[o + 2] = c.b;
  }
  geometry.setAttribute('color', new BufferAttribute(paint, 3));
  return geometry;
}

function canFoldIntoSolid(m: Material, solid: MeshStandardMaterial): m is MeshStandardMaterial {
  return (
    m instanceof MeshStandardMaterial &&
    !m.map &&
    !m.alphaMap &&
    !m.emissiveMap &&
    !m.transparent &&
    m.opacity === 1 &&
    m.alphaTest === 0 &&
    !m.flatShading &&
    m.emissive.r === 0 &&
    m.emissive.g === 0 &&
    m.emissive.b === 0 &&
    m.side === solid.side &&
    m.fog === solid.fog
  );
}

/**
 * Collapses static `Mesh` descendants of `root` that share the same `Material`, attribute layout
 * and shadow flags into single merged `Mesh`es directly under `root`, splitting multi-material
 * boxes by face material and leaving `InstancedMesh`es and any subtree in `skip` untouched.
 * When `sharedSolidMaterial` (`vertexColors: true`) is supplied, opaque non-textured non-emissive
 * `MeshStandardMaterial` pieces bake their material colour into vertex colours and fold into a
 * single merged `Mesh` on `sharedSolidMaterial`.
 */
export function mergeStaticGroup(
  root: Group,
  disposables: { dispose(): void }[],
  skip?: ReadonlySet<Object3D>,
  sharedSolidMaterial?: MeshStandardMaterial,
): void {
  root.updateMatrixWorld(true);
  const rootInverse = root.matrixWorld.clone().invert();
  const rel = new Matrix4();
  interface Piece {
    mesh: Mesh;
    fromMulti: boolean;
    groupStart?: number;
    groupCount?: number;
    solidColor?: Color;
  }
  interface Bucket {
    material: Material;
    isSolidFold: boolean;
    castShadow: boolean;
    receiveShadow: boolean;
    frustumCulled: boolean;
    pieces: Piece[];
  }
  const matIds = new Map<Material, number>();
  const buckets = new Map<string, Bucket>();
  const matId = (m: Material) => {
    let id = matIds.get(m);
    if (id === undefined) {
      id = matIds.size;
      matIds.set(m, id);
    }
    return id;
  };
  const pushPiece = (node: Mesh, m: Material, attrSig: string, piece: Piece) => {
    if (sharedSolidMaterial && canFoldIntoSolid(m, sharedSolidMaterial)) {
      piece.solidColor = m.color;
      const key = `solid|${node.frustumCulled ? 1 : 0}`;
      let b = buckets.get(key);
      if (!b) {
        b = {
          material: sharedSolidMaterial,
          isSolidFold: true,
          castShadow: node.castShadow,
          receiveShadow: node.receiveShadow,
          frustumCulled: node.frustumCulled,
          pieces: [],
        };
        buckets.set(key, b);
      } else {
        b.castShadow = b.castShadow || node.castShadow;
        b.receiveShadow = b.receiveShadow || node.receiveShadow;
      }
      b.pieces.push(piece);
      return;
    }
    const key = `${matId(m)}|${attrSig}|${node.castShadow ? 1 : 0}|${node.receiveShadow ? 1 : 0}|${node.frustumCulled ? 1 : 0}`;
    let b = buckets.get(key);
    if (!b) {
      b = {
        material: m,
        isSolidFold: false,
        castShadow: node.castShadow,
        receiveShadow: node.receiveShadow,
        frustumCulled: node.frustumCulled,
        pieces: [],
      };
      buckets.set(key, b);
    }
    b.pieces.push(piece);
  };
  const visit = (node: Object3D) => {
    if (skip?.has(node) || node instanceof InstancedMesh) return;
    if (node instanceof Mesh) {
      const g = node.geometry as BufferGeometry;
      const attrSig = Object.keys(g.attributes).sort().join(',');
      if (Array.isArray(node.material)) {
        if (g.groups.length > 0) {
          for (const grp of g.groups) {
            const m = node.material[grp.materialIndex ?? 0];
            if (!m || grp.count <= 0) continue;
            pushPiece(node, m, attrSig, {
              mesh: node,
              fromMulti: true,
              groupStart: grp.start,
              groupCount: grp.count,
            });
          }
        }
      } else {
        pushPiece(node, node.material, attrSig, { mesh: node, fromMulti: false });
      }
    }
    for (const child of node.children) visit(child);
  };
  for (const child of root.children) visit(child);

  const consumed = new Set<Mesh>();
  for (const bucket of buckets.values()) {
    if (!bucket.isSolidFold && bucket.pieces.length <= 1 && !bucket.pieces[0]?.fromMulti) continue;
    const parts: BufferGeometry[] = [];
    for (const piece of bucket.pieces) {
      const src = piece.mesh.geometry as BufferGeometry;
      rel.multiplyMatrices(rootInverse, piece.mesh.matrixWorld);
      const neg = rel.determinant() < 0;
      let part: BufferGeometry;
      if (piece.fromMulti) {
        part = sliceGeometryRange(src, piece.groupStart!, piece.groupCount!);
      } else {
        part = src.clone();
      }
      part.applyMatrix4(rel);
      if (neg) flipTriangleWinding(part);
      if (bucket.isSolidFold && piece.solidColor) {
        for (const attrName of Object.keys(part.attributes)) {
          if (attrName !== 'position' && attrName !== 'normal' && attrName !== 'color') {
            part.deleteAttribute(attrName);
          }
        }
        if (!part.getAttribute('normal')) part.computeVertexNormals();
        tintGeometry(part, piece.solidColor.getHex());
      }
      parts.push(part);
      consumed.add(piece.mesh);
    }
    for (const p of parts) {
      if (!p.index) {
        const count = p.getAttribute('position').count;
        if (count <= 65535) {
          const idx = new Uint16Array(count);
          for (let i = 0; i < count; i++) idx[i] = i;
          p.setIndex(new Uint16BufferAttribute(idx, 1));
        } else {
          const idx = new Uint32Array(count);
          for (let i = 0; i < count; i++) idx[i] = i;
          p.setIndex(new Uint32BufferAttribute(idx, 1));
        }
      }
    }
    const merged = mergeGeometries(parts);
    parts.forEach((p) => p.dispose());
    if (!merged) continue;
    disposables.push(merged);
    const out = new Mesh(merged, bucket.material);
    out.castShadow = bucket.castShadow;
    out.receiveShadow = bucket.receiveShadow;
    out.frustumCulled = bucket.frustumCulled;
    root.add(out);
  }
  for (const mesh of consumed) {
    let cur: Object3D | null = mesh;
    while (cur && cur !== root && !skip?.has(cur)) {
      const parent: Object3D | null = cur.parent;
      if (cur === mesh || cur.children.length === 0) {
        parent?.remove(cur);
      } else {
        break;
      }
      cur = parent;
    }
  }
}
