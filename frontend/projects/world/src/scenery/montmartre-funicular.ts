import { Group, type Mesh } from 'three/webgpu';
import {
  Paint,
  type Point,
  bright,
  blue,
  red,
  gold,
  cream,
  sides,
  iron,
  ink,
  sin,
  cos,
  PI,
  turn,
  type Workshop,
} from './montmartre-figures';

const pewter = 0xa4b5bd,
  steel = 0x667488,
  glass = 0x3b6a85,
  rain = 0xaadee8;

function cabin() {
  const p = new Paint();
  // Level floor over a sloped bogie, panoramic roof and rounded windscreen.
  p.box(0, 0.08, 0, 2.68, 0.248, 6.23, pewter, steel);
  p.box(0, 0.446, 0, 2.81, 0.5, 6.29, bright, pewter);
  for (const s of sides) {
    const corner: Point = [s * 0.882, -2.642, 3.13];
    p.rod(steel, corner, [s * 0.882, -0.373, -3.13], 0.133);
    p.rod(ink, [s * 0.882, -1.221, -1.472], [s * 0.882, 0.05, -1.472], 0.139);
    p.box(s * 1.361, 1.408, -0.11, 0.074, 1.542, 6.05, glass);
    p.box(s * 1.453, 0.63, -0.058, 0.06, 0.132, 6.112, iron);
    p.box(s * 1.441, 1.984, -0.074, 0.048, 0.161, 5.91, rain);
    for (let i = -3; i <= 3; i++) p.box(s * 1.428, 1.421, i * 0.995, 0.061, 1.688, 0.093, pewter);
    for (let i = -2; i <= 2; i++)
      p.rod(steel, [s * 1.361, 2.206, i * 1.056], [0, 2.525, i * 1.056], 0.068);
  }
  const rim = (i: number, z: number): Point => {
    const t = (PI * i) / 12;
    return [1.429 * cos(t), 2.148 + 0.547 * sin(t), z];
  };
  for (let i = 0; i < 12; i++) {
    p.face(i < 4 ? pewter : rain, rim(i, -3.04), rim(i + 1, -3.04), rim(i + 1, 3.04), rim(i, 3.04));
    for (const z of [-3.036, -1.624, 0, 1.624, 3.036]) {
      p.rod(bright, rim(i, z), rim(i + 1, z), 0.048);
    }
    for (const end of sides) {
      const z = end * 3.04;
      p.face(pewter, [0, 2.14, z], rim(i, z), rim(i + 1, z));
    }
    const pane = (j: number, y: number): Point => [
      -1.406 + j * 0.234,
      y,
      3.036 + 0.318 * sin((PI * j) / 12),
    ];
    p.face(
      [glass, glass, rain, rain],
      pane(i, 0.741),
      pane(i + 1, 0.741),
      pane(i + 1, 2.16),
      pane(i, 2.16),
    );
    p.rod(bright, pane(i, 0.709), pane(i + 1, 0.709), 0.068);
    p.rod(pewter, pane(i, 2.163), pane(i + 1, 2.163), 0.068);
    if (i % 4 === 0) p.rod(steel, pane(i, 0.689), pane(i, 2.194), 0.056);
  }
  p.box(0, 0.529, 3.155, 2.68, 0.14, 0.06, iron);
  p.box(0.0, 1.422, -3.091, 2.709, 1.541, 0.069, glass);
  for (const s of sides) p.panel(s * 1.034, 0.359, 3.17, 0.146, 0.09, cream);
  return p;
}

/** The track in the Blender scene rises 36.2 m over a 100 m run. */
export class Funicular {
  readonly root = new Group();
  private readonly west: Mesh;
  private readonly east: Mesh;
  constructor(shop: Workshop) {
    const shape = cabin();
    this.west = shop.add(this.root, shape, 6.25);
    this.east = shop.add(this.root, shape, 9.65);
  }
  private move(car: Mesh, time: number, duration: number) {
    // Independent drives. Accelerate for two seconds, cruise, ease
    // through the same distance at the other end, then hold the stop.
    const leg = duration + 1.25;
    const phase = time % (2 * leg);
    const t = Math.min(duration, phase % leg);
    const metresPerSecond = 93 / (duration - 2);
    const decel = duration - t;
    const position =
      metresPerSecond *
      (t < 2 ? (t * t) / 4 : decel < 2 ? duration - 2 - (decel * decel) / 4 : t - 1);
    const track = 3 + (phase < leg ? position : 93 - position);
    car.position.z = -track;
    car.position.y = track * 0.362 + 1.853;
    return car.position.y;
  }
  update(time: number) {
    this.move(this.west, time + 5.781, 32);
    this.move(this.east, time + 49.25, 34);
  }
  get westCarHeight() {
    return this.west.position.y;
  }
  get eastCarHeight() {
    return this.east.position.y;
  }
}

export class Wallace {
  readonly root = new Group();
  private readonly drops: Mesh;
  constructor(shop: Workshop) {
    const p = new Paint(),
      bronze = 0x388267;
    p.rings(
      0,
      0,
      [
        [0, 0.654, 0.654, ink],
        [0.173, 0.62, 0.62, iron],
        [0.226, 0.428, 0.428, bronze],
        [0.613, 0.398, 0.398, iron],
        [0.689, 0.559, 0.559, bronze],
        [0.733, 0.567, 0.567, iron],
        [0.818, 0.457, 0.457, bronze],
        [0.898, 0.492, 0.492, iron],
      ],
      8,
    );
    p.disc(glass, 0, 0.91, 0, 0.445);
    for (let i = 0; i < 4; i++) {
      const a = (turn * i) / 4 + 0.741,
        x = 0.336 * cos(a),
        z = 0.336 * sin(a);
      p.rings(
        x,
        z,
        [
          [0.885, 0.152, 0.152, iron],
          [1.134, 0.094, 0.094, bronze],
          [1.446, 0.127, 0.127, iron],
          [1.652, 0.088, 0.088, iron],
          [1.849, 0.148, 0.148, bronze],
          [1.96, 0.077, 0.077, bronze],
        ],
        7,
      );
      p.bead(x, 2.034, z, 0.104, 0.14, 0.103, bronze);
      for (const s of sides) {
        const angled = a + 0.465 * s;
        p.rod(bronze, [x, 1.86, z], [0.433 * cos(angled), 2.245, 0.433 * sin(angled)], 0.048);
      }
    }
    p.rings(0, 0, [
      [2.205, 0.436, 0.436, iron],
      [2.267, 0.599, 0.599, bronze],
      [2.434, 0.543, 0.543, iron],
      [2.5, 0.593, 0.593, bronze],
      [2.7, 0.411, 0.411, iron],
      [2.776, 0.13, 0.13, bronze],
      [2.806, 0.059, 0.059, iron],
    ]);
    p.bead(0, 2.899, 0, 0.081, 0.116, 0.081, bronze);
    p.rod(rain, [0, 0.895, 0], [0, 2.278, 0], 0.019);
    shop.add(this.root, p);
    const water = new Paint();
    for (let i = 0; i < 6; i++) water.bead(0, -i * 0.206, 0, 0.031, 0.053, 0.028, bright);
    this.drops = shop.add(this.root, water);
    shop.shadows(this.root, [[0, 0]], 0.982, 0.753);
  }
  update(time: number) {
    this.drops.position.y = 2.189 - ((time * 1.12) % 0.206);
    return this.drops.position.y;
  }
}

export class Tricolour {
  readonly root = new Group();
  private readonly fabric = new Group();
  private readonly folds: Group[] = [];
  constructor(shop: Workshop) {
    const p = new Paint();
    p.rod(iron, [0, 0, 0], [0, 4.576, 0], 0.042);
    p.rings(
      0,
      0,
      [
        [0, 0.174, 0.174, ink],
        [0.24, 0.136, 0.136, iron],
        [0.291, 0.049, 0.049, gold],
      ],
      8,
    );
    p.bead(0, 4.57, 0, 0.077, 0.111, 0.077, gold);
    shop.add(this.root, p);
    this.root.add(this.fabric);
    this.fabric.position.y = 4.45;
    let parent = this.fabric;
    for (let i = 0; i < 12; i++) {
      const fold = new Group();
      fold.position.x = i ? 0.173 : 0;
      parent.add(fold);
      const shade = new Paint();
      shade.face(
        i < 4 ? blue : i < 8 ? bright : red,
        [0, 0, 0],
        [0.174, 0, 0],
        [0.174, -1.303, 0],
        [0, -1.303, 0],
      );
      shop.add(fold, shade);
      this.folds.push(fold);
      parent = fold;
    }
  }
  update(time: number) {
    this.fabric.rotation.y = -0.26 + 0.138 * sin(time * 1.86);
    for (let i = 0; i < this.folds.length; i++)
      this.folds[i]!.rotation.y = 0.217 * sin(time * 3.43 - i * 0.856);
    return this.fabric.rotation.y;
  }
}
