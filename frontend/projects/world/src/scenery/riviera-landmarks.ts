import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
} from 'three/webgpu';
import { canvasTexture } from './world-kit';

type Point = [number, number, number];

/** A Dragon on a reach, local +X towards the bow. Pack hull, cloth and rig in one draw. */
function keelboat(silk: number) {
  const xyz: number[] = [];
  const rgb: number[] = [];
  const indices: number[] = [];
  function panel(paint: Color, ...points: Point[]) {
    const first = xyz.length / 3;
    for (const p of points) {
      xyz.push(...p);
      rgb.push(paint.r, paint.g, paint.b);
    }
    for (let i = 2; i < points.length; i++) indices.push(first, first + i - 1, first + i);
  }
  const chalk = new Color(0xfff9ea);
  const deck = new Color(0xe3ba87);
  const navy = new Color(0x183747);
  const trim = new Color(0xacc7cf);
  const bowWave = new Color(0xb6e1e3);
  const flare = new Color(silk);
  function hull(i: number, side: number, lift: number): Point {
    const t = i / 12;
    return [
      (t - 0.5) * (8.55 + lift * 0.65),
      lift + 0.12 * (2 * t - 1) ** 2,
      side * (0.96 * Math.sin(Math.PI * t) + 0.32 * (1 - t) ** 4) * (0.8 + lift * 0.29),
    ];
  }
  for (let i = 0; i < 12; i++) {
    panel(deck, hull(i, 1, 0.68), hull(i + 1, 1, 0.68), hull(i + 1, -1, 0.68), hull(i, -1, 0.68));
    for (const side of [-1, 1]) {
      panel(
        chalk,
        hull(i, side, -0.25),
        hull(i + 1, side, -0.25),
        hull(i + 1, side, 0.54),
        hull(i, side, 0.54),
      );
      panel(
        navy,
        hull(i, side, 0.54),
        hull(i + 1, side, 0.54),
        hull(i + 1, side, 0.68),
        hull(i, side, 0.68),
      );
    }
  }
  panel(chalk, hull(0, 1, -0.25), hull(0, -1, -0.25), hull(0, -1, 0.68), hull(0, 1, 0.68));
  for (const side of [-1, 1]) {
    panel(
      bowWave,
      [3, 0.1, side * 0.44],
      [-2, 0.12, side * 1.28],
      [-5.7, 0.09, side * 2.25],
      [-1, 0.12, side * 1.41],
    );
    panel(bowWave, [-3, 0.1, side * 1], [-9.2, 0.1, side * 2.68], [-6.6, 0.1, side * 2.32]);
  }
  // The vertical seams of the balloon sail bend out as the cloth fills.
  function spinnaker(i: number, j: number): Point {
    const t = i / 10;
    const a = j / 9;
    const fullness = Math.sin(Math.PI * t);
    return [
      0.57 + 3.15 * (1 - t) + 2.44 * fullness * Math.sin(a * Math.PI),
      1.8 + 7.53 * t - 0.34 * Math.sin(a * Math.PI) * (1 - t),
      (0.5 - a) * (4.36 * (1 - t) + 2.46 * fullness),
    ];
  }
  for (let i = 0; i < 10; i++) {
    const f = i / 10;
    const mainEdge = (t: number): Point => [0.37 - 3.6 * (1 - t), 1.36 + 9.9 * t, 1.46 * (1 - t)];
    panel(
      i % 2 ? chalk : new Color(0xf3ead8),
      [0.48, 1.36 + 9.9 * f, 0],
      mainEdge(f),
      mainEdge(f + 0.1),
      [0.48, 1.36 + 9.9 * (f + 0.1), 0],
    );
    for (let j = 0; j < 9; j++) {
      const colour = (i === 2 ? chalk : flare)
        .clone()
        .multiplyScalar(0.52 + 0.48 * Math.sin((Math.PI * (j + 0.5)) / 9));
      panel(
        colour,
        spinnaker(i, j),
        spinnaker(i, j + 1),
        spinnaker(i + 1, j + 1),
        spinnaker(i + 1, j),
      );
    }
  }
  panel(trim, [0.39, 0.5, 0], [0.59, 0.5, 0], [0.56, 11.46, 0], [0.44, 11.46, 0]);
  panel(navy, [0.5, 0.5, -0.053], [0.5, 0.5, 0.053], [0.5, 11.46, 0.035], [0.5, 11.46, -0.035]);
  panel(navy, [0.5, 1.28, 0], [0.5, 1.41, 0], [-3.29, 1.41, 1.48], [-3.29, 1.28, 1.48]);
  panel(flare, [0.5, 11.45, 0], [0.5, 11.17, 0], [-0.65, 11.29, 0]);
  // Seated crews lean to windward in the cockpit.
  for (const x of [-2.42, -1.66, -0.9]) {
    panel(
      navy,
      [x, 0.67, -0.24],
      [x + 0.51, 0.67, -0.24],
      [x + 0.39, 1.32, -0.57],
      [x - 0.08, 1.32, -0.57],
    );
    panel(
      chalk,
      [x, 1.32, -0.54],
      [x + 0.3, 1.32, -0.54],
      [x + 0.27, 1.57, -0.61],
      [x + 0.06, 1.57, -0.61],
    );
  }
  const mesh = new BufferGeometry();
  mesh.setAttribute('position', new Float32BufferAttribute(xyz, 3));
  mesh.setAttribute('color', new Float32BufferAttribute(rgb, 3));
  mesh.setIndex(indices);
  return mesh;
}

export class SanremoRegatta extends Group {
  private readonly paint = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
  private readonly fleet = [0xec432e, 0x0585ce, 0xf6b327].map(
    (tint) => new Mesh(keelboat(tint), this.paint),
  );

  constructor() {
    super();
    this.add(...this.fleet);
  }

  update(time: number) {
    for (let i = 0; i < this.fleet.length; i++) {
      const boat = this.fleet[i]!;
      const angle = time * 0.159 - 1.12 + i * 0.38;
      // Separate ovals offshore. Point each bow along the tangent as it rounds a mark.
      boat.position.set(
        -i * 11 + 7 * Math.cos(angle),
        0.07 + 0.07 * Math.sin(1.45 * time + i),
        -i * 13 - 15 * Math.sin(angle),
      );
      boat.rotation.y = Math.atan2(15 * Math.cos(angle), -7 * Math.sin(angle));
      boat.rotation.x = 0.055 + 0.026 * Math.sin(time * 1.58 + i);
    }
    return this.fleet[0]!.position.z;
  }
  override dispose() {
    super.dispose();
    this.paint.dispose();
    for (const boat of this.fleet) boat.geometry.dispose();
  }
}

function digits(g: CanvasRenderingContext2D, seconds: number) {
  const time = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((n) => String(n).padStart(2, '0'))
    .join(':');
  g.fillStyle = '#101b20';
  g.fillRect(0, 0, 320, 90);
  g.fillStyle = '#fffbe8';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = 'bold 62px monospace';
  g.fillText(time, 160, 48, 302);
}

/** One small opaque display. Upload only when the visible second changes. */
export class ViaRomaClock extends Group {
  private seconds = 0;
  private readonly display = canvasTexture(320, 90, (g) => digits(g, 0));
  private readonly panel = new Mesh(
    new PlaneGeometry(2.84, 0.8),
    new MeshBasicMaterial({ map: this.display }),
  );
  constructor() {
    super();
    this.panel.position.set(3.42, 4.57, 0.86);
    this.add(this.panel);
  }
  update(time: number) {
    const second = Math.floor(time);
    if (this.seconds !== second) {
      const canvas = this.display.image as HTMLCanvasElement;
      const g = canvas.getContext('2d');
      if (g) {
        digits(g, second);
        this.display.needsUpdate = true;
        this.seconds = second;
      }
    }
    return this.seconds;
  }
  override dispose() {
    super.dispose();
    this.display.dispose();
    this.panel.material.dispose();
    this.panel.geometry.dispose();
  }
}
