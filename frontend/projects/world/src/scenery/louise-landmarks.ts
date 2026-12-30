import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  DoubleSide,
  SphereGeometry,
  Vector3,
} from 'three/webgpu';

import type { Course, CoursePlace } from './course';

// Local coordinates for the moving groups. At heading zero +X is to the rider’s
// right, Y is up and -Z runs along the road. Bake soft shading into each batch.
type Spot = [number, number, number];
const ivory = 0xfff7e4;
const coal = 0x191e24;
const red = 0xef2a31;
const skin = 0xb67048;

class Parts {
  private readonly parts: BufferGeometry[] = [];

  add(shape: BufferGeometry, tint: number, x: number, y: number, z: number) {
    const normal = shape.getAttribute('normal');
    const paint = new Float32Array(normal.count * 3);
    const c = new Color(tint);
    for (let i = 0; i < normal.count; i++) {
      const light = 0.78 + normal.getY(i) * 0.23 + normal.getZ(i) * 0.08 - normal.getX(i) * 0.15;
      paint[3 * i] = c.r * light;
      paint[3 * i + 1] = c.g * light;
      paint[3 * i + 2] = c.b * light;
    }
    shape.deleteAttribute('uv');
    shape.deleteAttribute('normal');
    this.parts.push(shape.translate(x, y, z).setAttribute('color', new BufferAttribute(paint, 3)));
  }

  box(x: number, y: number, z: number, w: number, h: number, d: number, tint: number) {
    this.add(new BoxGeometry(w, h, d), tint, x, y, z);
  }

  ellipsoid(x: number, y: number, z: number, w: number, h: number, d: number, tint: number) {
    this.add(new SphereGeometry(1, 9, 6).scale(w, h, d), tint, x, y, z);
  }

  stem(a: Spot, b: Spot, base: number, tip: number, c: number, n = 6) {
    const axis = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const rod = new CylinderGeometry(tip, base, axis.length(), n);
    rod.rotateZ(-Math.acos(axis.y / axis.length())).rotateY(-Math.atan2(axis.z, axis.x));
    this.add(rod, c, (b[0] + a[0]) / 2, (b[1] + a[1]) / 2, (b[2] + a[2]) / 2);
  }

  sheet(c: number, a: Spot, b: Spot, d: Spot, e: Spot) {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute([...a, ...b, ...d, ...e], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.computeVertexNormals();
    this.add(g, c, 0, 0, 0);
  }

  join() {
    const shape = mergeGeometries(this.parts);
    for (const item of this.parts) item.dispose();
    return shape;
  }
}

// Give the cloth a continuous 1:2 field. The two end panels are one quarter
// of the width. Keep the centre white around the red leaf and its stem.
function bunting() {
  const cloth = new Parts();
  for (let i = 0; i < 36; i++) {
    const a = i / 8,
      b = (i + 1) / 8;
    cloth.sheet(i < 9 || i >= 27 ? red : ivory, [a, 0, 0], [b, 0, 0], [b, 2.25, 0], [a, 2.25, 0]);
  }
  const edge = [
    [0, 0.95],
    [0.16, 0.61],
    [0.31, 0.71],
    [0.25, 0.22],
    [0.47, 0.43],
    [0.51, 0.28],
    [0.81, 0.35],
    [0.7, 0.05],
    [0.88, 0.01],
    [0.39, -0.37],
    [0.45, -0.53],
    [0.045, -0.5],
    [0.055, -0.87],
    [0, -0.87],
  ] as const;
  // Two faces prevent a white reverse side when the camera moves past the pole.
  for (const side of [-1, 1])
    for (const face of [-0.055, 0.055]) {
      function point(i: number): Spot {
        const [x, y] = edge[i]!;
        return [2.25 + side * x, 1.12 + y, face];
      }
      for (let i = 0; i < edge.length - 1; i++) {
        const centre: Spot = [2.25, i > 10 ? 0.64 : 1.05, face];
        cloth.sheet(red, centre, point(i), point(i + 1), centre);
      }
    }
  return cloth;
}

// The cap visor and boots point along +Z. The left shoulder is the pivot of
// the dock signal. The visitor at the overlook uses both hands on the camera.
function visitor(lifeVest: boolean) {
  const body = new Parts(),
    coat = lifeVest ? 0x285168 : 0x489791;
  for (const s of [-1, 1]) {
    const x = 0.123 * s;
    body.ellipsoid(x, 0.08, 0.067, 0.105, 0.077, 0.177, coal);
    body.stem([x, 0.11, 0], [x, 0.51, 0.066], 0.076, 0.092, 0x27364a);
    body.stem([x, 0.51, 0.066], [0.1 * s, 0.895, 0], 0.092, 0.112, 0x2f3b50);
    if (lifeVest) {
      body.box(x, 1.28, 0.126, 0.218, 0.48, 0.17, 0xff6c1d);
      body.box(x, 1.34, 0.213, 0.18, 0.053, 0.008, ivory);
    }
  }
  body.stem([0, 0.796, 0], [0, 1.43, 0], 0.197, 0.249, coat, 9);
  if (lifeVest) {
    body.box(0, 1.104, 0.215, 0.477, 0.052, 0.014, coal);
    body.stem([-0.208, 1.372, 0], [-0.325, 1.122, 0.064], 0.092, 0.074, coat);
    body.stem([-0.325, 1.122, 0.064], [-0.177, 0.987, 0.229], 0.072, 0.047, coat);
    body.ellipsoid(-0.173, 0.98, 0.239, 0.051, 0.069, 0.054, skin);
  } else {
    body.box(0, 1.236, -0.224, 0.417, 0.55, 0.243, 0x9f4936);
    body.box(0, 1.28, -0.348, 0.344, 0.286, 0.069, 0xd47947);
  }
  body.ellipsoid(0, 1.483, 0, 0.11, 0.11, 0.1, skin);
  body.ellipsoid(0, 1.632, 0.037, 0.151, 0.194, 0.156, skin);
  body.ellipsoid(0, 1.677, -0.032, 0.16, 0.164, 0.15, 0x352018);
  body.ellipsoid(0, 1.75, 0, 0.181, 0.122, 0.192, lifeVest ? red : 0xffbd2e);
  body.ellipsoid(0, 1.721, 0.158, 0.17, 0.023, 0.158, lifeVest ? 0xc1222c : 0xeba930);
  for (const s of [-1, 1]) body.box(s * 0.065, 1.645, 0.172, 0.108, 0.059, 0.021, coal);
  body.ellipsoid(0, 1.598, 0.188, 0.025, 0.044, 0.035, skin);
  return body;
}

function wave() {
  const arm = new Parts();
  arm.stem([0, 0, 0], [0.256, 0.166, 0.042], 0.097, 0.075, 0x285168);
  arm.stem([0.256, 0.166, 0.042], [0.312, 0.445, 0.014], 0.077, 0.05, 0x285168);
  arm.ellipsoid(0.326, 0.511, 0.012, 0.057, 0.103, 0.041, skin);
  arm.ellipsoid(0.274, 0.49, 0.015, 0.03, 0.046, 0.033, skin);
  return arm;
}
function cameraGrip() {
  const rig = new Parts();
  for (const s of [-1, 1]) {
    rig.stem([s * 0.218, 0, 0], [s * 0.242, -0.076, 0.229], 0.094, 0.067, 0x489791);
    rig.stem([s * 0.242, -0.076, 0.229], [s * 0.106, 0.199, 0.318], 0.07, 0.049, 0x489791);
    rig.ellipsoid(s * 0.106, 0.2, 0.319, 0.06, 0.069, 0.065, skin);
  }
  rig.box(0, 0.216, 0.315, 0.214, 0.145, 0.136, coal);
  rig.box(0, 0.295, 0.313, 0.071, 0.049, 0.097, coal);
  rig.stem([0, 0.227, 0.364], [0, 0.227, 0.54], 0.074, 0.09, coal, 10);
  rig.stem([0, 0.227, 0.54], [0, 0.227, 0.547], 0.069, 0.069, 0x64939c, 10);
  return rig;
}

// Black flight feathers and a white trailing edge on the inner wing.
function nutcrackerWing(s: number) {
  const wing = new Parts();
  wing.sheet(
    coal,
    [0, 0, -0.062],
    [0.204 * s, 0.024, -0.094],
    [0.3 * s, -0.022, 0.037],
    [0, 0, 0.111],
  );
  for (let i = 0; i < 8; i++) {
    const u = i / 7,
      x = (0.39 - u * u * 0.224) * s,
      z = 0.23 * u - 0.059;
    wing.stem(
      [0.17 * s, 0, -0.077 + 0.13 * u],
      [x, -0.026, z],
      0.038,
      0.015,
      i < 5 ? coal : ivory,
      5,
    );
  }
  return wing;
}
function nutcracker() {
  const bird = new Parts();
  bird.ellipsoid(0, 0, 0, 0.074, 0.071, 0.158, 0xb0afab);
  bird.ellipsoid(0, 0.043, -0.123, 0.074, 0.073, 0.076, 0xc0c4c2);
  bird.stem([0, 0.033, -0.163], [0, 0.028, -0.271], 0.032, 0.006, coal);
  for (let i = -2; i <= 2; i++) {
    bird.stem(
      [0.018 * i, 0, 0.117],
      [0.031 * i, 0.012, 0.249],
      0.024,
      0.019,
      Math.abs(i) === 2 ? ivory : coal,
    );
  }
  for (const s of [-1, 1]) bird.ellipsoid(0.056 * s, 0.061, -0.166, 0.011, 0.012, 0.012, coal);
  return bird;
}

function foam() {
  const white = new Parts();
  for (let i = 0; i < 31; i++) {
    const x = 2.83 * Math.sin(i * 5.66),
      z = 1.73 * Math.cos(i * 4.1);
    white.ellipsoid(
      x,
      0.02 * Math.sin(i * 4.29),
      z,
      0.169 + 0.147 * Math.sin(i * 6.62) ** 2,
      0.066,
      0.044,
      i % 4 ? 0xe4f4ee : 0x93d9d5,
    );
  }
  return white;
}

function fireweed(seed: number) {
  const spike = new Parts();
  const u = 1 + 0.083 * Math.sin(seed * 2.255);
  spike.stem([0, 0, 0], [0, 1.2 * u, 0], 0.017, 0.007, 0x943c58);
  for (let i = 0; i < 15; i++) {
    const turn = i * 2.4 + seed,
      y = i * 0.049 + 0.078;
    spike.stem(
      [0, y, 0],
      [0.174 * Math.cos(turn), y + 0.12, 0.174 * Math.sin(turn)],
      0.027,
      0.004,
      i % 3 ? 0x5d883a : 0x739f5d,
      4,
    );
  }
  for (let i = 0; i < 13; i++) {
    const turn = i * 2.4 + seed,
      y = 0.78 + i * 0.027;
    const x = 0.053 * Math.cos(turn),
      z = 0.053 * Math.sin(turn);
    spike.ellipsoid(x, y * u, z, 0.047, 0.038, 0.045, i % 3 ? 0xd93c9a : 0xff8cd4);
  }
  return spike;
}
// Red hull, a thin raised gunwale, warm inner planking and two blade strokes.
// The paddle and hands pivot about each shoulder as a single draw.
function rentalCanoe() {
  const shell = new Parts();
  for (const s of [-1, 1]) {
    const curve = (j: number, line: number, rise: number): Spot => {
      const t = j / 9 - 1,
        half = 0.48 * (1 - t * t) ** 0.72 + 0.003;
      return [s * half * line, 0.244 * t ** 4 + rise, 2.55 * t];
    };
    for (let i = 0; i < 18; i++) {
      shell.sheet(
        red,
        curve(i, 0.72, -0.18),
        curve(i + 1, 0.72, -0.18),
        curve(i + 1, 1, 0.35),
        curve(i, 1, 0.35),
      );
      shell.sheet(
        coal,
        curve(i, 1, 0.35),
        curve(i + 1, 1, 0.35),
        curve(i + 1, 1, 0.397),
        curve(i, 1, 0.397),
      );
      shell.sheet(
        coal,
        curve(i, 1, 0.397),
        curve(i + 1, 1, 0.397),
        curve(i + 1, 0.9, 0.397),
        curve(i, 0.9, 0.397),
      );
      shell.sheet(
        0xcc9565,
        curve(i, 0.91, 0.397),
        curve(i + 1, 0.91, 0.397),
        curve(i + 1, 0, 0.074),
        curve(i, 0, 0.074),
      );
    }
    // Short glints are deliberately broken nearer the stern.
    for (const t of [-1, 0, 1, 2, 3]) {
      const width = 0.66 + 0.174 * t;
      shell.stem(
        [s * width, 0.034, t],
        [s * (width + 0.132), 0.034, t + 0.75],
        0.019,
        0.048,
        0xa7e4d9,
        4,
      );
    }
    const z = s * 0.879;
    shell.box(0, 0.31, z, 0.77, 0.077, 0.254, 0xc6a079);
    shell.stem([0, 0.369, z], [0, 0.796, z - 0.043], 0.16, 0.21, 0xf45f22);
    shell.ellipsoid(0, 0.69, z, 0.223, 0.078, 0.229, 0x38464c);
    shell.ellipsoid(0, 0.914, z - 0.03, 0.132, 0.168, 0.144, skin);
    shell.ellipsoid(0, 1.018, z - 0.03, 0.155, 0.09, 0.159, s < 0 ? ivory : coal);
    shell.ellipsoid(0, 0.994, z - 0.169, 0.148, 0.022, 0.135, s < 0 ? ivory : coal);
  }
  return shell;
}

function paddle(s: number) {
  const wood = new Parts();
  const shaft: Spot = [s * 0.225, 0.389, -0.271],
    base: Spot = [s * 0.757, -0.851, -0.244];
  wood.stem(shaft, base, 0.027, 0.029, 0xdbb884);
  wood.ellipsoid(...shaft, 0.072, 0.034, 0.029, 0x805a31);
  wood.stem(base, [s * 0.866, -1.081, -0.236], 0.105, 0.108, 0xe2bc81, 5);
  for (const n of [-1, 1]) {
    const joint: Spot = n === 1 ? [s * 0.351, -0.085, -0.142] : [s * 0.022, 0.161, -0.21];
    const end: Spot = n === 1 ? [s * 0.418, -0.065, -0.259] : shaft;
    wood.stem([s * n * 0.16, 0, 0], joint, 0.059, 0.05, 0x30485a);
    wood.stem(joint, end, 0.052, 0.028, 0x30485a);
    wood.ellipsoid(...end, 0.057, 0.057, 0.057, skin);
  }
  return wood;
}

function nearStation(metres: number, station: number, radius = 54) {
  return Math.abs(station - metres) < radius;
}

export class LouiseLandmarks {
  readonly root = new Group();
  private readonly paint = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
  private readonly geometry: BufferGeometry[] = [];
  private mesh(parts: Parts, parent: Group | Mesh) {
    const geo = parts.join();
    this.geometry.push(geo);
    const mesh = new Mesh(geo, this.paint);
    parent.add(mesh);
    return mesh;
  }

  private readonly flag = this.mesh(bunting(), this.root);
  private readonly cloth = this.flag.geometry.getAttribute('position');
  private readonly unfurled = this.cloth.clone();
  private readonly attendant = this.mesh(visitor(true), this.root);
  private readonly arm = this.mesh(wave(), this.attendant);
  private readonly sky = new Group();
  private readonly bird = this.mesh(nutcracker(), this.sky);
  private readonly wings = [
    this.mesh(nutcrackerWing(-1), this.bird),
    this.mesh(nutcrackerWing(1), this.bird),
  ];
  private readonly current = new Group();
  private readonly foam = this.mesh(foam(), this.current);
  private readonly photographer = this.mesh(visitor(false), this.root);
  private readonly camera = this.mesh(cameraGrip(), this.photographer);
  private readonly sprays = new Group();
  private readonly stems = Array.from({ length: 8 }, (_, i) => this.mesh(fireweed(i), this.sprays));

  private readonly boats: { body: Mesh; paddles: Mesh[] }[] = [];
  private readonly site: CoursePlace = { x: 0, y: 0, z: 0, heading: 0, pitch: 0 };
  readonly drawn = {
    canoeStroke: null as number | null,
    flagFold: null as number | null,
    dockSignal: null as number | null,
    nutcrackerWing: null as number | null,
    creekRipple: null as number | null,
    cameraLift: null as number | null,
    fireweedLean: null as number | null,
  };

  constructor(
    private readonly course: Course,
    level: number,
  ) {
    const stand = (object: Mesh | Group, station: number, lane: number, up: number, turn = 0) => {
      const p = course.place(station, lane);
      object.position.set(p.x, p.y + up, p.z);
      object.rotation.y = p.heading + turn;
    };
    this.root.add(this.sky, this.current, this.sprays);
    const shell = rentalCanoe().join(),
      oars = [paddle(-1).join(), paddle(1).join()];
    this.geometry.push(shell, ...oars);
    for (let i = 0; i < 4; i++) {
      const body = new Mesh(shell, this.paint);
      body.position.y = level + 0.013;
      const paddles = oars.map((shape, j) => {
        const blade = new Mesh(shape, this.paint);
        blade.position.set(0, 0.753, (2 * j - 1) * 0.879);
        body.add(blade);
        return blade;
      });
      this.boats.push({ body, paddles });
      this.root.add(body);
    }
    // Match the pole, floating dock, timber platform and creek bed in Blender.
    stand(this.flag, 142, 31, 26.35, -0.472);
    stand(this.attendant, 1231.5, -18.6, 0, 0.303);
    this.attendant.position.y = level + 0.66;
    this.arm.position.set(0.224, 1.369, 0);
    stand(this.sky, 2686, -9.65, 3.016);
    this.bird.rotation.order = 'YXZ';
    this.bird.scale.setScalar(1.273);
    stand(this.current, 4153, -8.39, -0.87);
    stand(this.photographer, 5873, -7.1, 0.132, -1.548);
    this.camera.position.set(0, 1.392, 0);
    stand(this.sprays, 7527, 4.51, -0.18);
    this.stems.forEach((spike, i) => {
      spike.position.set(0.253 * Math.cos(i * 3.624), 0, 0.453 * i);
      spike.rotation.x = 0.124 * Math.sin(5.12 * i);
    });
  }

  private waveFlag(time: number) {
    for (let i = 0; i < this.cloth.count; i++) {
      const x = this.unfurled.getX(i),
        height = this.unfurled.getY(i);
      const wave = 2.35 * x - 0.21 * height - time * 4.219;
      this.cloth.setXYZ(
        i,
        x,
        height + 0.032 * x * Math.cos(wave * 0.7),
        this.unfurled.getZ(i) + 0.058 * x * Math.sin(wave),
      );
    }
    this.cloth.needsUpdate = true;
    return this.cloth.getZ(36 * 4 - 2);
  }

  private paddleAlongShore(metres: number, time: number) {
    this.drawn.canoeStroke = null;
    const basin = metres < 2000 ? 1233 : metres < 4000 ? 2710 : 5860;
    for (let i = 0; i < this.boats.length; i++) {
      const { body, paddles } = this.boats[i]!;
      const phase = time * 0.083 - 2.017 + 1.358 * i;
      const station = basin + (basin === 5860 ? 24 : 0) + i * 17 + 18 * Math.sin(phase);
      body.visible = nearStation(metres, station, 238);
      if (!body.visible) continue;
      const lane = (basin === 5860 ? -87 : -28) - 10 * i + 3.42 * Math.cos(phase);
      const p = this.course.place(station, lane, this.site);
      body.position.x = p.x;
      body.position.z = p.z;
      body.rotation.y = p.heading + Math.atan2(3.42 * Math.sin(phase), 18 * Math.cos(phase));
      paddles[0]!.rotation.x = 0.493 * Math.sin(time * 1.956 + i);
      paddles[1]!.rotation.x = 0.521 * Math.sin(time * 1.956 + i + 0.256);
      this.drawn.canoeStroke ??= paddles[0]!.rotation.x;
    }
  }

  update(metres: number, time: number) {
    this.paddleAlongShore(metres, time);
    const { drawn, flag, attendant, sky, current, photographer, sprays } = this;
    flag.visible = nearStation(metres, 142, 318);
    attendant.visible = nearStation(metres, 1231.5, 143);
    sky.visible = nearStation(metres, 2686, 83);
    current.visible = nearStation(metres, 4153, 129);
    photographer.visible = nearStation(metres, 5873, 123);
    sprays.visible = nearStation(metres, 7527, 76);
    this.arm.rotation.z = 0.31 + 0.362 * Math.sin(time * 3.24);
    // Bank into a circle over the shallows. The tip of the nearest wing
    // remains outside the riding lane throughout the six-second orbit.
    const phase = (time * Math.PI) / 3;
    this.bird.position.set(
      5.4 * Math.cos(phase),
      0.086 * Math.sin(3 * phase),
      5.4 * Math.sin(phase),
    );
    this.bird.rotation.set(-0.067 * Math.cos(3 * phase), Math.PI - phase, 0.434, 'YXZ');
    this.wings[1]!.rotation.z = 0.13 + 0.87 * Math.sin(21.136 * time);
    this.wings[0]!.rotation.z = -this.wings[1]!.rotation.z;
    // The stream travels left from under the road. Lower the froth into
    // the water at the lip of each ledge before it cycles back.
    const progress = (time * 0.691) % 1;
    this.foam.position.set(0.63 - 1.26 * progress, -0.122 + 0.19 * Math.sin(Math.PI * progress), 0);
    this.camera.rotation.x = 0.414 * Math.cos(1.473 * time) + 0.414;
    for (let i = 0; i < this.stems.length; i++)
      this.stems[i]!.rotation.z = -0.091 + 0.152 * Math.sin(time * 1.698 + 0.55 * i);
    drawn.flagFold = flag.visible ? this.waveFlag(time) : null;
    drawn.dockSignal = attendant.visible ? this.arm.rotation.z : null;
    drawn.nutcrackerWing = sky.visible ? this.wings[1]!.rotation.z : null;
    drawn.creekRipple = current.visible ? this.foam.position.x : null;
    drawn.cameraLift = photographer.visible ? this.camera.rotation.x : null;
    drawn.fireweedLean = sprays.visible ? this.stems[0]!.rotation.z : null;
  }
  dispose() {
    this.root.clear();
    this.paint.dispose();
    for (const shape of this.geometry) shape.dispose();
  }
}
