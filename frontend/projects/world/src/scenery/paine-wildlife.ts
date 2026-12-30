/** Rigid and articulated parts of the Pehoé crossing. Positions in a local
 * frame are metres along the road, above it and to its right. */
import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SphereGeometry,
  type Texture,
} from 'three/webgpu';
import type { Course, CoursePlace } from './course';

const { cos, sin, PI } = Math;
const turn = 2 * PI;
const lake = 84;
const white = 0xfff5db;
const ochre = 0xb2602d;
const cream = 0xffe1ac;
const shadow = 0x633d2f;
const black = 0x251d20;
type Point = [number, number, number];

/** Local coordinates are along, up and right. One geometry per rigid moving
 * part, with per-vertex colours instead of a separate draw for each finish. */
class Paint {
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

  // Rings from tail to head. Their lower halves tuck into the belly
  // and the painted guard hairs stay continuous across adjacent rings.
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

  // A tapered sleeve between two joints in the sagittal plane.
  limb(a: Point, b: Point, r: number, s: number, paint: number, shade = paint) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      len = Math.hypot(dx, dy);
    const row = ([x, y, z]: Point, radius: number, i: number): Point => {
      const angle = (i * turn) / 7;
      return [
        x - (dy * radius * cos(angle)) / len,
        y + (dx * radius * cos(angle)) / len,
        z + radius * sin(angle),
      ];
    };
    for (let j = 0; j < 7; j++) {
      this.face(
        cos(((j + 0.5) * turn) / 7) > 0 ? paint : shade,
        row(a, r, j),
        row(a, r, j + 1),
        row(b, s, j + 1),
        row(b, s, j),
      );
    }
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

function guanacoBody(calf: boolean) {
  const hide = calf ? 0xd89b56 : ochre;
  const p = new Paint();
  p.body(
    [
      [-0.74, 1, 0.02, 0.018],
      [-0.68, 0.98, 0.18, 0.178],
      [-0.49, 0.981, 0.286, 0.256],
      [-0.21, 0.944, 0.31, 0.26],
      [0.13, 0.922, 0.329, 0.263],
      [0.4, 0.963, 0.285, 0.227],
      [0.57, 1, 0.17, 0.17],
      [0.62, 1.03, 0.041, 0.044],
    ],
    calf ? 0xf0c17e : 0xd98c4d,
    hide,
    cream,
    12,
  );
  p.limb([-0.622, 1.078, 0], [-0.81, 0.895, 0], 0.073, 0.095, hide, cream);
  p.limb([-0.81, 0.906, 0], [-0.8, 0.785, 0], 0.098, 0.039, hide, cream);
  for (const side of [-1, 1]) {
    const z = side * 0.147;
    // Reverse the rear hock and separate the two toes. Front knees flex
    // forward instead. The calf has a higher proportion of bare leg.
    for (const rear of [false, true]) {
      const root: Point = [rear ? -0.456 : 0.356, 0.947, z];
      const knee: Point = [(rear ? -0.384 : 0.398) + side * 0.047, 0.656, z];
      const hock: Point = [(rear ? -0.569 : 0.363) + side * 0.097, 0.364, z];
      const ankle: Point = [(rear ? -0.494 : 0.352) + side * 0.169, 0.104, z];
      const hair = calf ? 0xe8bd78 : 0xbc7238;
      p.limb(root, knee, rear ? 0.167 : 0.129, 0.086, hair, hide);
      p.bead(knee[0], knee[1], z, 0.092, 0.105, 0.087, hide);
      p.limb(knee, hock, 0.073, 0.044, hair, 0xe6c189);
      p.bead(hock[0], hock[1], z, 0.046, 0.051, 0.048, shadow);
      p.limb(hock, ankle, 0.039, 0.031, 0xdebb87, cream);
      p.bead(ankle[0], 0.101, z, 0.046, 0.053, 0.044, hair);
      for (const toe of [-1, 1]) {
        p.bead(ankle[0] + 0.036, 0.052, z + toe * 0.024, 0.072, 0.044, 0.023, 0x553b30, black);
      }
    }
  }
  return p;
}

function guanacoNeck(calf: boolean) {
  const p = new Paint();
  const hair = calf ? 0xe7b56e : 0xb96d36;
  p.limb([0, -0.081, 0], [0.145, 0.315, 0], 0.189, 0.134, hair, cream);
  p.limb([0.145, 0.315, 0], [0.226, 0.745, 0], 0.137, 0.094, hair, cream);
  p.bead(0.222, 0.725, 0, 0.101, 0.095, 0.105, hair, cream);
  return p;
}

function guanacoHead() {
  const p = new Paint();
  p.body(
    [
      [-0.115, 0.02, 0.018, 0.013],
      [-0.073, 0.032, 0.098, 0.106],
      [0.021, 0.045, 0.123, 0.114],
      [0.118, 0.024, 0.087, 0.085],
      [0.225, -0.018, 0.062, 0.063],
      [0.26, -0.031, 0.042, 0.043],
      [0.275, -0.036, 0.006, 0.004],
    ],
    0x997c68,
    0x766453,
    cream,
  );
  p.bead(0.242, -0.019, 0, 0.057, 0.046, 0.067, 0x524747, black);
  for (const side of [-1, 1]) {
    const z = side * 0.091;
    p.bead(0.068, 0.056, z, 0.058, 0.048, 0.024, 0x332b27);
    p.bead(0.077, 0.067, z * 1.191, 0.029, 0.03, 0.013, black);
    p.bead(0.081, 0.078, z * 1.323, 0.007, 0.007, 0.005, white);
    p.bead(0.257, -0.012, z * 0.62, 0.015, 0.009, 0.01, black);
    p.limb([-0.042, 0.071, z * 0.59], [-0.071, 0.227, z * 1.27], 0.036, 0.048, ochre, cream);
    p.limb([-0.071, 0.217, z * 1.27], [-0.065, 0.326, z * 1.37], 0.048, 0.004, shadow, cream);
    p.face(black, [-0.028, 0.149, z * 1.12], [-0.022, 0.223, z * 1.53], [-0.052, 0.294, z * 1.37]);
  }
  return p;
}

function condor() {
  const p = new Paint();
  const coal = 0x15151b;
  const quill = 0x343340;
  p.body(
    [
      [-0.45, 0, 0.051, 0.039],
      [-0.34, 0, 0.099, 0.119],
      [-0.114, 0, 0.146, 0.137],
      [0.144, 0.021, 0.139, 0.13],
      [0.324, 0.041, 0.094, 0.078],
      [0.398, 0.054, 0.04, 0.053],
    ],
    quill,
    coal,
    coal,
  );
  p.bead(0.315, 0.043, 0, 0.084, 0.116, 0.12, white, 0xcecbc2);
  p.bead(0.452, 0.049, 0, 0.093, 0.071, 0.079, 0x98472d, 0x623520);
  p.bead(0.392, 0.11, 0, 0.062, 0.031, 0.029, 0xa35533);
  p.face(0xe6c79a, [0.51, 0.074, 0], [0.588, 0.061, 0], [0.573, 0.006, 0], [0.536, 0.025, 0]);
  for (const side of [-1, 1]) {
    const root = side * 0.069,
      elbow = side * 0.44,
      wrist = side * 0.966;
    const tip = side * 1.285;
    // Broad secondaries have a white saddle above, a darker underside and
    // long separated black primaries. The wings bend slightly at the wrists.
    p.face(
      quill,
      [0.205, 0.111, root],
      [0.232, 0.126, elbow],
      [0.24, 0.095, wrist],
      [0.158, 0.064, tip],
      [-0.125, 0.072, tip],
      [-0.36, 0.082, elbow],
      [-0.344, 0.082, root],
    );
    p.face(
      coal,
      [0.205, 0.111, root],
      [0.24, 0.095, wrist],
      [0.158, 0.064, tip],
      [-0.125, 0.026, tip],
      [-0.36, 0.054, elbow],
      [-0.344, 0.06, root],
    );
    p.face(
      white,
      [-0.271, 0.104, root],
      [-0.263, 0.131, elbow],
      [-0.101, 0.105, wrist],
      [0.148, 0.092, tip],
      [0.048, 0.134, elbow],
      [-0.034, 0.119, root],
    );
    for (let i = 0; i < 7; i++) {
      const x = 0.237 - i * 0.084;
      const z = side * (1.336 + 0.24 * sin((PI * (i + 1)) / 8));
      const a = 0.344 - i * 0.118;
      p.face(
        i % 2 ? quill : coal,
        [x, 0.085, wrist],
        [x - 0.113, 0.083, wrist],
        [a - 0.076, 0.092, z],
        [a - 0.012, 0.147, z + side * 0.041],
      );
    }
    p.face(
      coal,
      [-0.272, 0.022, 0],
      [-0.66, 0.036, side * 0.236],
      [-0.693, 0.054, 0],
      [-0.36, 0.012, -side * 0.064],
    );
    p.bead(0.466, 0.058, side * 0.067, 0.019, 0.017, 0.014, black);
  }
  return p;
}

/** Twin hulls, open afterdeck, long dark saloon glazing and a short raised
 * wheelhouse, viewed across Pehoé. The two wake crests start at the transoms. */
function catamaran() {
  const p = new Paint();
  const rail = 0xc6d7df,
    navy = 0x152e45,
    glass = 0x366479;
  for (const side of [-1, 1]) {
    const z = side * 2.1;
    p.block(white, -0.936, 0.57, z, 15.21, 1.32, 1.06);
    p.block(navy, -0.935, 0.157, z, 15.21, 0.398, 1.079);
    for (const edge of [-1, 1]) {
      const f = z + 0.53 * edge;
      p.face(white, [6.66, -0.021, f], [6.66, 1.24, f], [9.36, 1.43, z], [8.26, 0.007, z]);
      p.face(
        navy,
        [6.66, 0.011, f + 0.01 * edge],
        [6.66, 0.378, f + 0.01 * edge],
        [8.64, 0.42, z],
        [8.26, 0.012, z],
      );
    }
    p.face(white, [6.66, 1.23, z - 0.53], [6.66, 1.23, z + 0.53], [9.36, 1.43, z]);
    p.block(0xbe3322, -0.8, 1.17, z + side * 0.539, 14.51, 0.181, 0.082);
    p.block(navy, -0.24, 2.26, side * 2.171, 11.87, 1.2, 0.138);
    for (let i = 0; i < 10; i++) {
      p.block(i % 3 ? glass : 0x294a60, -5.41 + i * 1.134, 2.25, side * 2.26, 0.924, 0.92, 0.074);
      p.block(rail, -5.959 + i * 1.134, 2.22, side * 2.321, 0.063, 1.21, 0.046);
    }
    for (let j = 0; j <= 11; j++) {
      p.block(rail, -8.21 + j * 1.43, 1.84, side * 2.48, 0.063, 1.11, 0.071);
    }
    p.block(rail, -0.36, 2.39, side * 2.478, 15.71, 0.081, 0.086);
    p.block(navy, 2.41, 3.938, side * 1.677, 4.268, 0.82, 0.111);
    for (let j = 0; j < 3; j++) {
      p.block(0x446b7a, 1.05 + j * 1.21, 3.968, side * 1.759, 0.95, 0.71, 0.07);
    }
    for (let j = 0; j < 8; j++) {
      p.block(rail, -5.392 + j * 0.724, 3.71, side * 2.24, 0.064, 0.863, 0.057);
    }
    p.block(white, -2.66, 4.16, side * 2.24, 5.86, 0.075, 0.075);
    p.face(
      0xc8eff0,
      [-8, 0.112, z - 0.59],
      [-8, 0.112, z + 0.59],
      [-23, 0.139, z + side * 4.8],
      [-17, 0.143, z],
    );
    for (let i = 0; i < 30; i++) {
      const x = -8 - i * 0.49,
        w = side * i * 0.167 + z;
      p.face(
        white,
        [x, 0.11, w],
        [x - 1.33, 0.2 + 0.18 * sin(i), w - 0.56],
        [x - 0.68, 0.098, w + 0.63],
      );
      p.face(0xa2dddc, [x, 0.145, w], [x - 2.23, 0.088, w - 0.98], [x - 0.7, 0.097, z + 0.52]);
    }
  }
  p.block(white, -0.33, 1.25, 0, 16.34, 0.38, 5.09);
  p.block(white, -0.28, 2.36, 0, 11.91, 1.74, 4.232);
  p.block(navy, 5.72, 2.45, 0, 0.16, 1.07, 3.97);
  p.block(rail, -0.282, 3.229, 0, 12.4, 0.237, 4.63);
  p.block(white, 2.42, 3.929, 0, 4.337, 1.32, 3.38);
  p.block(navy, 4.677, 3.972, 0, 0.14, 0.861, 3.22);
  p.block(white, 2.46, 4.61, 0, 5.2, 0.218, 3.87);
  p.block(rail, 2.33, 5.43, 0, 0.14, 1.67, 0.112);
  p.block(white, 2.33, 5.968, 0, 1.06, 0.15, 0.2);
  p.bead(0.74, 4.965, 0, 0.304, 0.328, 0.308, white, rail);
  p.block(navy, -6.14, 4, 0, 0.103, 1.723, 0.073);
  p.face(0xc4432a, [-6.16, 4.57, 0], [-7.59, 4.66, 0.15], [-7.59, 4.26, 0.15], [-6.16, 4.19, 0]);
  p.face(white, [-6.16, 4.92, 0], [-7.59, 5.02, 0.15], [-7.59, 4.66, 0.15], [-6.16, 4.57, 0]);
  p.face(
    navy,
    [-6.16, 4.92, 0.036],
    [-6.61, 4.96, 0.081],
    [-6.61, 4.61, 0.081],
    [-6.16, 4.57, 0.036],
  );
  return p;
}

function tussocks() {
  const p = new Paint();
  for (let j = 0; j < 16; j++) {
    const x = (j % 5) * 0.385,
      z = Math.floor(j / 5) * 0.32;
    for (let blade = 0; blade < 23; blade++) {
      const angle = blade * 2.4;
      const h = 0.4 + 0.47 * (0.5 + 0.5 * cos(1.7 * blade + j));
      const a = x + 0.18 * cos(angle),
        b = z + 0.17 * sin(angle);
      const root: Point = [a, 0, b];
      const knee: Point = [a + 0.137 * cos(angle) + 0.066, 0.66 * h, b + 0.095 * sin(angle)];
      const edge: Point = [knee[0] + 0.025, knee[1], knee[2] + 0.016];
      p.face(0x948131, root, [a + 0.033, 0.02, b + 0.013], edge, knee);
      p.face(blade % 3 ? 0xedc357 : 0xffda79, knee, edge, [
        a + 0.322 * cos(angle) + 0.34,
        h,
        b + 0.166 * sin(angle),
      ]);
    }
  }
  return p;
}

export class PaineWildlife {
  readonly root = new Group();
  private readonly paint = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
  private readonly spume = new MeshBasicMaterial({
    color: 0xd9f8e9,
    transparent: true,
    opacity: 0.59,
    depthWrite: false,
  });
  private readonly ice = new MeshBasicMaterial({
    color: 0xfff7f1,
    transparent: true,
    blending: AdditiveBlending,
    opacity: 0.254,
    depthWrite: false,
    side: DoubleSide,
    fog: false,
  });
  private readonly geometries = new Set<BufferGeometry>();
  private readonly p: CoursePlace = { x: 0, y: 0, z: 0, heading: 0, pitch: 0 };
  private readonly bird = this.part(condor());
  private readonly boat = this.part(catamaran());
  private readonly grass = this.part(tussocks());
  private readonly herd = new Group();
  private readonly neck = new Group();
  private readonly head = new Group();
  private readonly snow = new Group();
  private readonly spray = new InstancedMesh(new SphereGeometry(1, 8, 5), this.spume, 108);
  private readonly matrix = new Matrix4();
  private readonly readings = {
    grassDrift: null as number | null,
    condorBank: null as number | null,
    guanacoHead: null as number | null,
    fallSpray: null as number | null,
    snowDrift: null as number | null,
    boatRun: null as number | null,
  };

  private part(shape: Paint) {
    const geo = shape.geometry();
    this.geometries.add(geo);
    return new Mesh(geo, this.paint);
  }

  private origin(course: Course, d: number, lane: number, altitude?: number) {
    const p = course.place(d, lane, this.p);
    const group = new Group();
    group.position.set(p.x, altitude ?? p.y, p.z);
    group.rotation.y = p.heading + PI / 2;
    this.root.add(group);
    return group;
  }

  private animal(
    course: Course,
    d: number,
    lane: number,
    yaw: number,
    size: number,
    grazing: boolean,
  ) {
    const calf = size < 0.8;
    const p = course.place(d, lane, this.p);
    const body = this.part(guanacoBody(calf));
    body.position.set(p.x, p.y - 0.089, p.z);
    body.rotation.y = p.heading + PI / 2 + yaw;
    body.scale.setScalar(size);
    const neck = grazing ? this.neck : new Group();
    const head = grazing ? this.head : new Group();
    neck.position.set(0.397, 1.056, 0);
    neck.add(this.part(guanacoNeck(calf)));
    head.position.set(0.227, 0.742, 0);
    head.add(this.part(guanacoHead()));
    head.rotation.y = 0.21;
    neck.add(head);
    body.add(neck);
    this.herd.add(body);

    const shade = new Paint();
    for (let i = 0; i < 16; i++) {
      const edge = (a: number): Point => [0.95 * cos(a), 0.014, 0.37 * sin(a)];
      shade.face(
        [0x634329, 0x916939, 0x916939],
        [0, 0.031, 0],
        edge((turn * i) / 16),
        edge((turn * (i + 1)) / 16),
      );
    }
    body.add(this.part(shade));
  }

  constructor(course: Course, cloud: Texture) {
    this.origin(course, 89, 4.83).add(this.grass);
    this.grass.position.y = -0.12;
    this.origin(course, 2240, 0).add(this.bird);
    this.animal(course, 4566.82, 5.28, 0.08, 1, true);
    this.animal(course, 4572.61, 5.37, PI + 0.027, 0.629, false);
    this.animal(course, 4574.68, 5.87, PI + 0.041, 1.07, false);
    this.animal(course, 4581.63, 6.58, 0.14, 0.962, false);
    this.root.add(this.herd);
    this.origin(course, 7244, -59, lake).add(this.spray);
    this.geometries.add(this.spray.geometry);

    this.ice.map = cloud;
    // Use the feathered edge of the existing lenticular artwork for streaks
    // of spindrift. The silhouette, material and orientation stay in 3D.
    const veil = new PlaneGeometry(1, 1);
    const uv = veil.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * 0.251, 0.235 - 0.191 * uv.getY(i));
    }
    this.geometries.add(veil);
    this.origin(course, 9940, -956, lake).add(this.snow);
    for (let j = 0; j < 6; j++) {
      const plume = new Mesh(veil, this.ice);
      plume.scale.set(238 + 29 * j, 56 + j * 7, 1);
      plume.position.set(-203 + 17 * j, 487 - 7.5 * j, 66 + 2 * j);
      plume.rotation.z = -0.112 + 0.09 * cos(j);
      this.snow.add(plume);
    }
    this.origin(course, 12540, 0, lake).add(this.boat);
  }

  private cascade(t: number) {
    // Turquoise lip at 13 m. The dense jet accelerates down, then a wind
    // blowing alongshore carries finer mist beyond the standing wave.
    for (let i = 0; i < this.spray.count; i++) {
      const jet = i < 67;
      const phase = (t * (jet ? 0.61 : 0.46) + i * 0.317) % 1;
      const start = 11.7 * sin(i * 2.482);
      const x = jet ? start - 0.69 * phase : start - 5.84 * phase;
      const z = jet ? 1.52 + 3.9 * phase * phase : 5.46 + 3.43 * phase;
      const y = jet ? 12.8 - 11.97 * phase * phase : 0.46 + 2.6 * sin(phase * PI * 0.84);
      const scale = sin(phase * PI);
      const w = (jet ? 0.31 : 1.91) * scale;
      this.matrix.makeScale(w, jet ? 1.49 * scale : 0.61 * w, 0.92 * w);
      this.matrix.setPosition(x, y, z);
      this.spray.setMatrixAt(i, this.matrix);
      if (i === 1) this.readings.fallSpray = y;
    }
    this.spray.instanceMatrix.needsUpdate = true;
  }

  update(d: number, t: number) {
    this.grass.visible = d < 262;
    this.grass.rotation.z = -0.18 + 0.089 * sin(t * 2.02) + 0.034 * sin(t * 3.21);
    this.readings.grassDrift = this.grass.visible ? this.grass.rotation.z : null;
    this.bird.visible = Math.abs(d - 2240) < 381;
    // Smooth soaring turn, radius 25 m, nominal speed 13 m/s. Roll is
    // coordinated with centripetal acceleration. No flapping on the thermal.
    const phase = 0.78 + 0.52 * t + 0.031 * sin(t * 1.74);
    const speed = 25 * (0.52 + 0.031 * 1.74 * cos(t * 1.74));
    this.bird.position.set(
      6.52 - 25 * cos(phase),
      11.25 + 1.75 * sin(phase),
      -35.88 + 25 * sin(phase),
    );
    this.bird.rotation.set(
      -Math.atan((speed * speed) / (25 * 9.81)),
      phase - PI / 2,
      0.093 * cos(phase),
      'YXZ',
    );
    this.readings.condorBank = this.bird.visible ? this.bird.rotation.x : null;
    this.herd.visible = Math.abs(d - 4578) < 211;
    const graze = 0.5 + 0.5 * cos(0.78 * t);
    this.neck.rotation.z = -0.047 - 2.47 * graze;
    this.head.rotation.z = 1.498 * graze;
    this.readings.guanacoHead = this.herd.visible ? this.neck.rotation.z : null;
    this.spray.visible = Math.abs(d - 7244) < 357;
    this.readings.fallSpray = null;
    if (this.spray.visible) this.cascade(t);
    this.snow.visible = Math.abs(d - 9820) < 1572;
    this.snow.position.x = 74 * sin(0.28 * t);
    this.snow.position.y = 9 * cos(0.31 * t);
    this.readings.snowDrift = this.snow.visible ? this.snow.position.x : null;

    // Closed track entirely outside the bridge. Heading follows the tangent
    // so the two wakes continue to trail the hulls through the turn.
    this.boat.visible = Math.abs(d - 12540) < 517;
    const a = 0.223 * t;
    this.boat.position.set(-19 + 25 * sin(a), 0.052 * sin(1.84 * t), -104 + 17 * cos(a));
    this.boat.rotation.set(
      0.026 * cos(1.84 * t),
      Math.atan2(17 * sin(a), 25 * cos(a)),
      0.014 * sin(1.24 * t),
      'YXZ',
    );
    this.readings.boatRun = this.boat.visible ? this.boat.position.x : null;
  }

  report() {
    return this.readings;
  }

  dispose() {
    this.root.clear();
    this.spray.dispose();
    for (const g of this.geometries) g.dispose();
    this.paint.dispose();
    this.spume.dispose();
    this.ice.dispose();
  }
}
