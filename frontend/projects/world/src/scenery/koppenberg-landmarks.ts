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
  TorusGeometry,
  Vector3,
} from 'three/webgpu';

import type { Course } from './course';

// Local coordinates for the moving groups. At heading zero +X is to the rider’s
// right, Y is up and -Z runs along the road. Bake soft shading into each batch.
type Spot = [number, number, number];
const ivory = 0xfff7e4;
const coal = 0x191e24;
const red = 0xe01e29;
const yellow = 0xffd328;
const skin = 0xde9162;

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

// Dual-purpose cattle graze in the pasture at the start of the climb. The
// neck is hinged between the shoulders so all four hooves stay planted.
function cow() {
  const body = new Parts();
  body.ellipsoid(0, 1, 0, 0.42, 0.47, 1.09, ivory);
  body.ellipsoid(0, 1.025, -0.71, 0.445, 0.477, 0.5, coal);
  body.ellipsoid(0, 1.04, 0.71, 0.386, 0.435, 0.48, ivory);
  body.ellipsoid(-0.191, 1.24, -0.28, 0.3, 0.285, 0.42, coal);
  body.ellipsoid(-0.345, 1.12, 0.201, 0.125, 0.25, 0.335, coal);
  body.ellipsoid(-0.283, 0.83, -0.137, 0.154, 0.155, 0.229, coal);
  body.ellipsoid(0.151, 1.178, 0.23, 0.303, 0.319, 0.44, coal);
  body.ellipsoid(0.31, 1, 0.41, 0.104, 0.277, 0.225, coal);
  body.ellipsoid(0.336, 1.039, -0.105, 0.109, 0.195, 0.184, coal);
  for (const s of [-1, 1]) {
    for (const f of [-1, 1]) {
      const x = 0.247 * s,
        z = 0.744 * f + 0.103 * s;
      body.stem([x, 0.847, z], [x, 0.474, z - 0.086], 0.117, 0.078, f < 0 ? coal : ivory);
      body.stem([x, 0.49, z - 0.086], [x, 0.107, z], 0.069, 0.045, ivory);
      body.ellipsoid(x, 0.068, z + 0.018, 0.068, 0.082, 0.101, coal);
    }
  }
  body.stem([0, 1.197, -1.163], [0.23, 0.506, -1.3], 0.044, 0.017, ivory);
  body.ellipsoid(0.239, 0.423, -1.3, 0.054, 0.162, 0.049, coal);
  return body;
}
function cowHead() {
  const h = new Parts();
  h.stem([0, 0, 0], [0, -0.072, 0.542], 0.313, 0.197, coal, 9);
  h.ellipsoid(0, -0.051, 0.559, 0.215, 0.242, 0.208, coal);
  h.ellipsoid(0, -0.097, 0.652, 0.112, 0.192, 0.164, ivory);
  h.stem([0, -0.121, 0.674], [0, -0.34, 0.831], 0.169, 0.137, ivory);
  h.ellipsoid(0, -0.339, 0.855, 0.167, 0.097, 0.103, 0xbc7c75);
  for (const s of [-1, 1]) {
    h.ellipsoid(s * 0.092, -0.314, 0.938, 0.032, 0.023, 0.021, coal);
    h.ellipsoid(s * 0.142, -0.041, 0.706, 0.045, 0.042, 0.04, 0x050403);
    h.stem([s * 0.1, 0.076, 0.502], [s * 0.38, 0.144, 0.477], 0.088, 0.048, coal);
    h.box(s * 0.31, 0.072, 0.542, 0.081, 0.116, 0.017, yellow);
  }
  return h;
}
// The cap visor and boots point along +Z. The left shoulder is the pivot of
// the marshal’s signal. The photographer uses both hands on the camera.
function spectator(role: 'marshal' | 'press' | 'fan') {
  const body = new Parts(),
    marshal = role === 'marshal',
    coat = marshal ? 0x173950 : role === 'press' ? 0x087ca8 : yellow;
  for (const s of [-1, 1]) {
    const x = 0.123 * s;
    body.ellipsoid(x, 0.08, 0.067, 0.105, 0.077, 0.177, coal);
    body.stem([x, 0.11, 0], [x, 0.51, 0.066], 0.076, 0.092, 0x27364a);
    body.stem([x, 0.51, 0.066], [0.1 * s, 0.895, 0], 0.092, 0.112, 0x2f3b50);
    if (marshal) {
      body.box(x, 1.28, 0.126, 0.218, 0.48, 0.17, 0xff6c1d);
      body.box(x, 1.34, 0.213, 0.18, 0.053, 0.008, ivory);
    }
  }
  body.stem([0, 0.796, 0], [0, 1.43, 0], 0.197, 0.249, coat, 9);
  if (marshal) {
    body.box(0, 1.104, 0.215, 0.477, 0.052, 0.014, coal);
    body.stem([-0.208, 1.372, 0], [-0.325, 1.122, 0.064], 0.092, 0.074, coat);
    body.stem([-0.325, 1.122, 0.064], [-0.177, 0.987, 0.229], 0.072, 0.047, coat);
    body.ellipsoid(-0.173, 0.98, 0.239, 0.051, 0.069, 0.054, skin);
  } else if (role === 'press') {
    body.box(0, 1.236, -0.224, 0.417, 0.55, 0.243, 0x9f4936);
    body.box(0, 1.28, -0.348, 0.344, 0.286, 0.069, 0xd47947);
  }
  if (role === 'fan') {
    body.box(0, 1.342, 0.239, 0.295, 0.104, 0.039, coal);
    body.box(0, 1.305, 0.258, 0.287, 0.034, 0.022, red);
    body.box(0, 1.258, 0.269, 0.277, 0.042, 0.013, yellow);
  }
  body.ellipsoid(0, 1.483, 0, 0.11, 0.11, 0.1, skin);
  body.ellipsoid(0, 1.632, 0.037, 0.151, 0.194, 0.156, skin);
  body.ellipsoid(0, 1.677, -0.032, 0.16, 0.164, 0.15, 0x352018);
  body.ellipsoid(0, 1.75, 0, 0.181, 0.122, 0.192, marshal ? red : role === 'press' ? yellow : coal);
  body.ellipsoid(
    0,
    1.721,
    0.158,
    0.17,
    0.023,
    0.158,
    marshal ? 0xc1222c : role === 'press' ? 0xeba930 : coal,
  );
  for (const s of [-1, 1]) body.box(s * 0.065, 1.645, 0.172, 0.108, 0.059, 0.021, coal);
  body.ellipsoid(0, 1.598, 0.188, 0.025, 0.044, 0.035, skin);
  return body;
}

function signal() {
  const arm = new Parts();
  arm.stem([0, 0, 0], [0.245, 0.13, 0.051], 0.107, 0.075, 0x173950);
  arm.stem([0.245, 0.13, 0.051], [0.378, 0.342, 0.073], 0.075, 0.052, 0x173950);
  arm.stem([0.294, 0.208, 0.063], [0.327, 0.268, 0.069], 0.073, 0.067, ivory);
  arm.ellipsoid(0.384, 0.365, 0.097, 0.058, 0.091, 0.068, skin);
  arm.stem([0.383, 0.342, 0.091], [0.492, 0.639, 0.062], 0.025, 0.022, 0x343e40);
  arm.stem([0.492, 0.639, 0.034], [0.492, 0.639, 0.079], 0.165, 0.165, red, 14);
  arm.stem([0.492, 0.639, 0.076], [0.492, 0.639, 0.088], 0.104, 0.104, ivory, 14);
  return arm;
}
function applause(s: number) {
  const hand = new Parts();
  hand.stem([0, 0, 0], [0.063 * s, -0.173, 0.202], 0.102, 0.067, yellow);
  hand.stem([0.063 * s, -0.173, 0.202], [s * -0.14, 0.134, 0.37], 0.07, 0.056, coal);
  hand.stem([s * -0.139, 0.127, 0.369], [s * -0.167, 0.176, 0.398], 0.063, 0.065, yellow);
  hand.ellipsoid(s * -0.179, 0.226, 0.433, 0.043, 0.109, 0.069, skin);
  hand.ellipsoid(s * -0.17, 0.19, 0.366, 0.029, 0.051, 0.044, skin);
  return hand;
}
function cameraGrip() {
  const rig = new Parts();
  for (const s of [-1, 1]) {
    rig.stem([s * 0.218, 0, 0], [s * 0.242, -0.076, 0.229], 0.094, 0.067, 0x087ca8);
    rig.stem([s * 0.242, -0.076, 0.229], [s * 0.106, 0.199, 0.318], 0.07, 0.049, 0x087ca8);
    rig.ellipsoid(s * 0.106, 0.2, 0.319, 0.06, 0.069, 0.065, skin);
  }
  rig.box(0, 0.216, 0.315, 0.214, 0.145, 0.136, coal);
  rig.box(0, 0.295, 0.313, 0.071, 0.049, 0.097, coal);
  rig.stem([0, 0.227, 0.364], [0, 0.227, 0.67], 0.084, 0.09, ivory, 10);
  rig.stem([0, 0.227, 0.679], [0, 0.227, 0.684], 0.069, 0.069, 0x64939c, 10);
  rig.stem([0, 0.227, 0.551], [0, 0.227, 0.594], 0.087, 0.09, coal, 10);
  rig.stem([0, 0.227, 0.64], [0, 0.227, 0.68], 0.104, 0.105, coal, 10);
  return rig;
}

// Great spotted woodpeckers have a red vent and black wings with pale
// patches and paired rows of spots that catch the light on the downbeat.
function woodpecker() {
  const bird = new Parts();
  bird.ellipsoid(0, 0, 0, 0.075, 0.073, 0.163, coal);
  bird.ellipsoid(0, -0.038, -0.011, 0.066, 0.055, 0.118, ivory);
  bird.ellipsoid(0, -0.052, 0.091, 0.061, 0.045, 0.074, red);
  bird.ellipsoid(0, 0.046, -0.123, 0.078, 0.077, 0.081, coal);
  bird.ellipsoid(0, 0.082, -0.074, 0.057, 0.038, 0.042, red);
  bird.stem([0, 0.035, -0.164], [0, 0.028, -0.306], 0.03, 0.002, 0x424646);
  for (const s of [-1, 1]) {
    bird.ellipsoid(0.055 * s, 0.043, -0.123, 0.03, 0.046, 0.054, ivory);
    bird.ellipsoid(0.074 * s, 0.054, -0.158, 0.013, 0.013, 0.013, coal);
    bird.stem([0.064 * s, 0.027, -0.074], [0.078 * s, 0.044, -0.154], 0.014, 0.011, coal, 5);
  }
  for (let i = -2; i <= 2; i++)
    bird.stem(
      [0.018 * i, 0, 0.117],
      [0.027 * i, 0.012, 0.283 - 0.031 * Math.abs(i)],
      0.023,
      0.017,
      Math.abs(i) === 2 ? ivory : coal,
      5,
    );
  return bird;
}
function spottedWing(s: number) {
  const wing = new Parts();
  wing.sheet(coal, [0, 0, -0.06], [0.21 * s, 0.014, -0.1], [0.3 * s, -0.018, 0.04], [0, 0, 0.113]);
  for (let i = 0; i < 8; i++) {
    const t = i / 7,
      x = (0.39 - t * t * 0.218) * s,
      z = 0.224 * t - 0.055;
    wing.stem([0.146 * s, 0, -0.075 + 0.132 * t], [x, -0.024, z], 0.037, 0.016, coal, 5);
    if (i > 4) continue;
    for (const w of [0.69, 0.84]) {
      wing.ellipsoid(x * w, -0.021, z - 0.014, 0.016, 0.022, 0.009, ivory);
    }
  }
  wing.ellipsoid(0.119 * s, 0, 0.025, 0.064, 0.022, 0.069, ivory);
  return wing;
}
function wheel() {
  const parts = new Parts();
  parts.add(new TorusGeometry(0.79, 0.063, 6, 40), coal, 0, 0, 0);
  parts.add(new TorusGeometry(0.731, 0.028, 5, 40), ivory, 0, 0, 0);
  parts.stem([0, 0, -0.21], [0, 0, 0.092], 0.095, 0.069, coal, 10);
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    parts.stem([0, 0, 0], [0.722 * Math.cos(a), 0.722 * Math.sin(a), 0], 0.017, 0.012, 0x425357, 5);
  }
  parts.add(new TorusGeometry(0.729, 0.032, 5, 7, 0.85), yellow, 0, 0, 0.019);
  parts.box(-0.565, 0, 0.01, 0.18, 0.134, 0.065, 0xf05a18);
  return parts;
}

export class SteengatLandmarks {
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

  private readonly herd = this.mesh(cow(), this.root);
  private readonly neck = this.mesh(cowHead(), this.herd);
  private readonly guard = this.mesh(spectator('marshal'), this.root);
  private readonly arm = this.mesh(signal(), this.guard);
  private readonly photographer = this.mesh(spectator('press'), this.root);
  private readonly camera = this.mesh(cameraGrip(), this.photographer);
  private readonly fan = this.mesh(spectator('fan'), this.root);
  private readonly hands = [
    this.mesh(applause(-1), this.fan),
    this.mesh(applause(1), this.fan),
  ] as const;
  private readonly clearing = new Group();
  private readonly bird = this.mesh(woodpecker(), this.clearing);
  private readonly wings = [
    this.mesh(spottedWing(-1), this.bird),
    this.mesh(spottedWing(1), this.bird),
  ] as const;
  private readonly rim = this.mesh(wheel(), this.root);
  readonly drawn = {
    grazingNeck: null as number | null,
    marshalSignal: null as number | null,
    cameraLift: null as number | null,
    clapAngle: null as number | null,
    woodpeckerWing: null as number | null,
    cafeRim: null as number | null,
  };

  constructor(course: Course, bank: (metres: number, lane: number) => number) {
    this.root.add(this.clearing);
    const site = (object: Mesh | Group, station: number, lane: number, up: number, turn = 0) => {
      const p = course.place(station, lane);
      object.position.set(p.x, p.y + up, p.z);
      object.rotation.y = p.heading + turn;
    };
    site(this.herd, 85.5, -5.88, -0.203, 0.747);
    this.herd.scale.setScalar(1.23);
    this.neck.position.set(0, 1.017, 0.736);
    site(this.guard, 1065, 2.786, bank(1065, 2.786) - 0.027, -0.466);
    this.arm.position.set(0.213, 1.369, 0);
    site(this.photographer, 2395, -2.741, bank(2395, -2.741) - 0.023, 0.562);
    this.camera.position.set(0, 1.382, 0);
    site(this.fan, 3745, 2.732, bank(3745, 2.732) - 0.032, -0.412);
    this.hands[0].position.set(-0.22, 1.373, 0);
    this.hands[1].position.set(0.22, 1.373, 0);
    site(this.clearing, 4911, 0, 4.35);
    // Deliberately larger than life. Read the wing colours at tablet resolution.
    this.bird.scale.setScalar(2.39);
    site(this.rim, 5332, 7.16, 3.845);
  }

  update(metres: number, time: number) {
    const { drawn, herd, guard, photographer, fan, clearing, rim } = this;
    herd.visible = metres < 102;
    guard.visible = Math.abs(metres - 1065) < 108;
    photographer.visible = Math.abs(metres - 2395) < 108;
    fan.visible = Math.abs(metres - 3745) < 108;
    clearing.visible = Math.abs(metres - 4911) < 81;
    rim.visible = Math.abs(metres - 5332) < 147;
    this.neck.rotation.x = 0.701 + 0.472 * Math.sin(time * 1.83);
    this.arm.rotation.z = 0.187 + 0.727 * Math.sin(time * 2.75);
    this.camera.rotation.x = 0.43 + 0.43 * Math.cos(time * 1.628);
    const open = 0.342 * (1 + Math.sin(time * 10.61));
    this.hands[0].rotation.y = -open;
    this.hands[1].rotation.y = open;
    const orbit = (2 * Math.PI * time) / 3.75 + 0.897;
    this.bird.position.set(
      2.76 * Math.cos(orbit),
      0.17 * Math.sin(orbit * 3),
      2.76 * Math.sin(orbit),
    );
    // Bank toward the clearing and follow the tangent of the rising flight.
    const pitch = Math.atan((0.51 * Math.cos(orbit * 3)) / 2.76);
    this.bird.rotation.set(pitch, Math.PI - orbit, -0.322, 'YXZ');
    const wing = 0.131 + 0.94 * Math.sin(time * 34.711);
    this.wings[0].rotation.z = -wing;
    this.wings[1].rotation.z = wing;
    rim.rotation.z = -time * 1.449;
    drawn.grazingNeck = herd.visible ? this.neck.rotation.x : null;
    drawn.marshalSignal = guard.visible ? this.arm.rotation.z : null;
    drawn.cameraLift = photographer.visible ? this.camera.rotation.x : null;
    drawn.clapAngle = fan.visible ? this.hands[1].rotation.y : null;
    drawn.woodpeckerWing = clearing.visible ? this.wings[1].rotation.z : null;
    drawn.cafeRim = rim.visible ? rim.rotation.z : null;
  }
  dispose() {
    this.root.clear();
    this.paint.dispose();
    for (const geo of this.geometry) geo.dispose();
  }
}
