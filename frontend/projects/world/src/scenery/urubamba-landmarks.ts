import { positionLocal, uniform } from 'three/tsl';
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
  MeshBasicNodeMaterial,
  DoubleSide,
  SphereGeometry,
  Vector3,
} from 'three/webgpu';

import type { Course } from './course';

// Local coordinates for the moving groups. At heading zero +X is to the rider’s
// right, Y is up and -Z runs along the road. Bake soft shading into each batch.
type Spot = [number, number, number];
const steel = 0xc0cccd;
const iron = 0x191b20;
const ivory = 0xfff9ed;
const yellow = 0xf7b035;
const glass = 0x294757;

class Parts {
  private readonly parts: BufferGeometry[] = [];

  add(shape: BufferGeometry, tint: number, x: number, y: number, z: number) {
    const normal = shape.getAttribute('normal');
    const paint = new Float32Array(normal.count * 3);
    const c = new Color(tint);
    for (let i = 0; i < normal.count; i++) {
      const light = 0.76 + normal.getY(i) * 0.23 + normal.getZ(i) * 0.08 - normal.getX(i) * 0.15;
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

// A black margin and pale spots frame the iridescent band. The underside is brown.
function morphoWing(s: number) {
  const b = new Parts();
  for (const z of [-0.12, 0.15]) {
    const outer: Spot = [s * (z < 0 ? 0.53 : 0.4), 0.006, z * 2.4];
    const back: Spot = [s * 0.38, 0, z + 0.11];
    b.sheet(0x181636, [0, 0, z - 0.11], outer, back, [0, 0, z + 0.12]);
    b.sheet(
      0x7e5029,
      [0, -0.006, z - 0.11],
      [outer[0], 0, outer[2]],
      [back[0], -0.006, back[2]],
      [0, -0.006, z + 0.12],
    );
    b.sheet(
      z < 0 ? 0x3597ff : 0x00e4fb,
      [0, 0.01, z - 0.08],
      [outer[0] * 0.83, 0.015, outer[2] * 0.86],
      [back[0] * 0.83, 0.01, back[2]],
      [0, 0.01, z + 0.09],
    );
    for (let j = 0; j < 4; j++) {
      const f = (j + 0.6) / 4;
      const x = s * (0.38 + (z < 0 ? 0.15 : 0.02) * f),
        v = z + 0.11 + (outer[2] - z - 0.11) * f;
      b.stem([0, 0.017, 0], [x * 0.88, 0.017, v], 0.008, 0.002, 0x17175a, 3);
      b.ellipsoid(x * 0.94, 0.017, v, 0.014, 0.006, 0.014, ivory);
    }
  }
  return b;
}

function morpho() {
  const b = new Parts();
  b.ellipsoid(0, 0, 0, 0.034, 0.035, 0.24, 0x0e173d);
  for (const s of [-1, 1]) b.stem([0, 0, -0.16], [s * 0.081, 0.063, -0.34], 0.008, 0.003, iron, 4);
  return b;
}

// A short locomotive and two observation cars form a single moving batch.
// Its X direction follows the check rails, 150 degrees from the road's right axis.
function train() {
  const b = new Parts(),
    blue = 0x184894,
    navy = 0x10254d,
    pane = 0x192b37;
  for (const i of [-1, 0, 1]) {
    const centre = 12.6 * i;
    b.box(centre, 0.82, 0, 12.65, 0.48, 2.54, navy);
    for (const s of [-1, 1]) {
      for (const j of [-1, 1]) {
        const x = centre + j * 4.02;
        b.box(x, 0.52, 0, 2.9, 0.55, 1.94, iron);
        for (const p of [-1, 1])
          b.stem(
            [x + p * 0.79, 0.39, s * 0.55],
            [x + p * 0.79, 0.39, s * 0.96],
            0.39,
            0.39,
            iron,
            10,
          );
      }
      b.box(centre, 0.91, s * 1.29, 12.24, 0.14, 0.1, yellow);
    }
    if (i === 1) {
      b.box(centre - 1.12, 2.25, 0, 8.6, 2.44, 2.04, blue);
      b.box(centre + 3.97, 2.075, 0, 2.36, 2.09, 2.69, blue);
      b.box(centre + 3.97, 3.53, 0, 2.93, 0.2, 2.95, navy);
      b.box(centre + 3.97, 3.04, 0, 2.33, 0.89, 2.48, glass);
      b.box(centre + 5.41, 1.66, 0, 0.56, 1.29, 2.17, yellow);
      b.box(centre + 5.78, 1.38, 0, 0.22, 0.24, 2.61, yellow);
      for (const s of [-1, 1]) {
        b.box(centre - 1.14, 2.42, s * 1.03, 8.56, 0.28, 0.12, yellow);
        b.box(centre + 5.7, 1.84, s * 0.64, 0.06, 0.32, 0.28, ivory);
        for (let k = 0; k < 10; k++)
          b.box(centre - 4.68 + k * 0.52, 2.98, s * 1.037, 0.37, 0.58, 0.075, navy);
        for (let k = 0; k < 4; k++)
          b.box(centre + 5.63, 0.94 + k * 0.19, s * 1.18, 0.83, 0.086, 0.18, yellow);
      }
    } else {
      b.box(centre, 1.61, 0, 12.06, 1.26, 2.78, blue);
      b.box(centre, 2.84, 0, 12, 1.23, 2.74, pane);
      b.box(centre, 3.58, 0, 12.18, 0.29, 2.88, blue);
      b.box(centre, 3.84, 0, 11.89, 0.3, 2.17, steel);
      for (const s of [-1, 1]) {
        for (const y of [1.25, 1.89, 3.39]) b.box(centre, y, 1.4 * s, 12.08, 0.115, 0.076, yellow);
        for (let n = 0; n <= 9; n++) {
          b.box(centre - 5.8 + 1.29 * n, 2.76, s * 1.375, 0.21, 1.2, 0.067, blue);
          if (n < 9)
            b.stem(
              [centre - 5.68 + 1.29 * n, 3.77, s * 1.28],
              [centre - 4.65 + 1.29 * n, 3.77, s * 1.28],
              0.228,
              0.228,
              glass,
              4,
            );
        }
      }
    }
  }
  return b;
}

const skin = 0xa05837;
const jacket = 0xcb3a21;
function guide() {
  const b = new Parts();
  for (const s of [-1, 1]) {
    const x = s * 0.155;
    b.ellipsoid(x, 0.073, 0.06, 0.104, 0.086, 0.195, iron);
    b.stem([x, 0.095, 0], [s * 0.114, 0.95, 0], 0.084, 0.134, 0x34445b);
    b.stem([s * 0.105, 1.55, 0], [s * 0.117, 1.76, 0], 0.067, 0.055, skin);
  }
  b.stem([0, 0.87, 0], [0, 1.49, 0], 0.208, 0.268, jacket, 9);
  b.ellipsoid(0, 1.28, -0.205, 0.264, 0.344, 0.177, 0x196372);
  b.stem([0, 1.3, 0.22], [0, 1.57, 0.19], 0.034, 0.022, ivory);
  b.box(0, 1.237, 0.246, 0.12, 0.15, 0.04, ivory);
  b.stem([-0.207, 1.41, 0], [-0.33, 0.96, 0.09], 0.106, 0.069, jacket);
  b.ellipsoid(-0.33, 0.93, 0.1, 0.067, 0.093, 0.071, skin);
  b.ellipsoid(0, 1.71, 0, 0.161, 0.21, 0.181, skin);
  b.box(0, 1.735, 0.152, 0.27, 0.068, 0.042, iron);
  b.stem([0, 1.839, 0], [0, 1.878, 0], 0.326, 0.32, 0xe2bc73, 15);
  b.stem([0, 1.873, 0], [0, 2, 0], 0.196, 0.141, 0xce954d, 10);
  b.stem([0, 1.878, 0], [0, 1.922, 0], 0.202, 0.196, iron, 10);
  return b;
}

function signal() {
  const b = new Parts();
  b.stem([0, 0, 0], [0.43, 0, 0.02], 0.103, 0.078, jacket);
  b.stem([0.43, 0, 0.02], [0.68, 0.11, 0.02], 0.073, 0.066, jacket);
  b.ellipsoid(0.724, 0.127, 0.02, 0.112, 0.064, 0.056, skin);
  b.stem([0.77, 0.147, 0.01], [0.92, 0.21, 0.01], 0.033, 0.018, skin);
  return b;
}

function hummingbird() {
  const b = new Parts();
  b.ellipsoid(0, 0, 0, 0.138, 0.184, 0.26, 0x00594d);
  b.ellipsoid(0, 0.078, -0.184, 0.159, 0.168, 0.157, 0x097456);
  b.ellipsoid(0, 0.004, -0.192, 0.155, 0.088, 0.158, 0xff9323);
  b.ellipsoid(0, 0.15, -0.241, 0.137, 0.114, 0.137, 0x102822);
  b.stem([0, 0.143, -0.29], [0, 0.238, -0.71], 0.038, 0.004, 0x111819);
  for (const s of [-1, 1]) {
    b.ellipsoid(s * 0.119, 0.166, -0.28, 0.025, 0.024, 0.024, iron);
    b.stem([0, -0.03, 0.17], [s * 0.121, -0.237, 0.49], 0.067, 0.046, 0x033532, 5);
    b.stem([s * 0.12, -0.228, 0.468], [s * 0.135, -0.276, 0.527], 0.05, 0.035, ivory, 5);
  }
  return b;
}

function flightFeathers(s: number) {
  const b = new Parts();
  const elbow: Spot = [s * 0.21, 0.055, -0.009];
  for (let i = 0; i < 8; i++) {
    const x = s * (0.17 + i * 0.064),
      z = 0.369 - i * 0.026;
    b.sheet(
      i % 2 ? 0x343349 : 0x685b73,
      [s * 0.048, 0, 0.032],
      elbow,
      [x, 0, z],
      [x - s * 0.074, 0, z + 0.034],
    );
  }
  b.sheet(0x008070, [0, 0, 0.011], elbow, [s * 0.46, 0.015, 0.132], [s * 0.118, 0, 0.198]);
  return b;
}

const fleece = 0xf7deb0;
function llama() {
  const b = new Parts();
  for (const s of [-1, 1])
    for (const f of [-1, 1]) {
      const dx = s * 0.49 + f * 0.078,
        dz = f * 0.168;
      b.ellipsoid(dx, 0.055, dz, 0.111, 0.062, 0.077, 0x472718);
      b.stem([dx, 0.103, dz], [s * 0.39, 0.686, dz], 0.054, 0.104, 0xab765a);
      b.ellipsoid(s * 0.39, 0.738, dz, 0.186, 0.309, 0.154, fleece);
    }
  b.ellipsoid(0, 0.947, 0, 0.74, 0.391, 0.347, fleece);
  for (let i = 0; i < 7; i++) {
    const x = -0.47 + i * 0.158;
    b.ellipsoid(x, 1.104, 0.082, 0.203, 0.227, 0.271, i < 2 ? 0x995e3d : fleece);
  }
  b.ellipsoid(-0.667, 0.904, 0, 0.108, 0.267, 0.167, 0xb88660);
  return b;
}

function grazingHead() {
  const b = new Parts();
  b.stem([-0.075, 0, 0], [0.645, 0.324, 0], 0.245, 0.137, fleece, 10);
  b.ellipsoid(0.715, 0.36, 0, 0.235, 0.186, 0.174, fleece);
  b.ellipsoid(0.9, 0.317, 0, 0.148, 0.119, 0.129, 0x87553e);
  for (const s of [-1, 1]) {
    const z = s * 0.14;
    b.ellipsoid(0.791, 0.405, z, 0.038, 0.045, 0.034, 0x392422);
    b.ellipsoid(0.805, 0.423, z, 0.016, 0.013, 0.016, ivory);
    b.stem([0.64, 0.446, z * 0.61], [0.578, 0.616, z], 0.059, 0.061, 0xcd8c5a);
    b.stem([0.578, 0.616, z], [0.622, 0.752, z * 0.96], 0.062, 0.008, fleece);
  }
  return b;
}

function viscacha() {
  const b = new Parts();
  b.ellipsoid(-0.057, 0.196, 0, 0.317, 0.248, 0.212, 0x986f52);
  b.ellipsoid(0.034, 0.246, 0.103, 0.21, 0.185, 0.142, 0xd2b899);
  b.ellipsoid(0.181, 0.396, 0, 0.215, 0.189, 0.188, 0xb48d6e);
  b.ellipsoid(0.347, 0.347, 0.086, 0.039, 0.034, 0.044, 0x392627);
  for (const s of [-1, 1]) {
    b.ellipsoid(0.122, 0.049, s * 0.123, 0.176, 0.054, 0.075, 0xc2a687);
    b.ellipsoid(0.237, 0.443, s * 0.163, 0.048, 0.041, 0.039, 0x1e181a);
    b.ellipsoid(0.256, 0.457, s * 0.193, 0.01, 0.012, 0.011, ivory);
  }
  // The long brush tail hooks up past the animal's back.
  b.stem([-0.25, 0.091, 0], [-0.496, 0.27, 0], 0.065, 0.085, 0x725342);
  b.stem([-0.493, 0.261, 0], [-0.422, 0.554, 0], 0.086, 0.05, 0x654136);
  return b;
}

function ears() {
  const b = new Parts();
  for (const s of [-1, 1]) {
    b.ellipsoid(0, 0.114, s * 0.077, 0.063, 0.171, 0.04, 0x8c674b);
    b.ellipsoid(0.023, 0.132, s * 0.101, 0.038, 0.102, 0.026, 0xeebeb3);
  }
  return b;
}

function nearStation(metres: number, station: number, radius = 54) {
  return Math.abs(station - metres) < radius;
}

export class UrubambaLandmarks {
  readonly root = new Group();
  private readonly paint = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
  private readonly geometry: BufferGeometry[] = [];
  private mesh(
    parts: Parts,
    parent: Group | Mesh,
    paint: MeshBasicMaterial | MeshBasicNodeMaterial = this.paint,
  ) {
    const geo = parts.join();
    this.geometry.push(geo);
    const mesh = new Mesh(geo, paint);
    parent.add(mesh);
    return mesh;
  }

  private readonly butterfly = this.mesh(morpho(), this.root);
  private readonly forewings = [
    this.mesh(morphoWing(-1), this.butterfly),
    this.mesh(morphoWing(1), this.butterfly),
  ];
  private readonly railway = new Group();
  private readonly railPaint = new MeshBasicNodeMaterial({ vertexColors: true, side: DoubleSide });
  private readonly mileage = uniform(0);
  private readonly coach = this.mesh(train(), this.railway, this.railPaint);
  private readonly ranger = this.mesh(guide(), this.root);
  private readonly arm = this.mesh(signal(), this.ranger);
  private readonly bird = this.mesh(hummingbird(), this.root);
  private readonly feathers = [
    this.mesh(flightFeathers(-1), this.bird),
    this.mesh(flightFeathers(1), this.bird),
  ];
  private readonly wool = this.mesh(llama(), this.root);
  private readonly neck = this.mesh(grazingHead(), this.wool);
  private readonly rodent = this.mesh(viscacha(), this.root);
  private readonly ear = this.mesh(ears(), this.rodent);

  readonly drawn = {
    morphoAngle: null as number | null,
    coachPosition: null as number | null,
    guideSignal: null as number | null,
    hummingbirdAngle: null as number | null,
    grazingAngle: null as number | null,
    earAngle: null as number | null,
  };

  constructor(course: Course) {
    const stand = (
      object: Mesh | Group,
      station: number,
      lane: number,
      up: number,
      turn: number,
    ) => {
      const p = course.place(station, lane);
      object.position.set(p.x, p.y + up, p.z);
      object.rotation.y = p.heading + turn;
    };
    stand(this.butterfly, 84, -2.39, 1.89, 0.28);
    this.butterfly.rotation.order = 'YXZ';
    this.butterfly.rotation.x = 1.21;
    this.butterfly.scale.setScalar(1.27);
    this.root.add(this.railway);
    // Clip the consist just inside the tunnel mouths, before it can pass
    // beneath the outside of the hairpin or emerge behind the rock face.
    this.railPaint.maskNode = positionLocal.x.add(this.mileage).abs().lessThan(42.32);
    // The origin and rail level match the bridge in machupicchu_pass.py.
    stand(this.railway, 1740, -46, -2.24, (-5 * Math.PI) / 6);
    const base = course.place(1740);
    this.railway.position.x -= 38.5 * Math.sin(base.heading);
    this.railway.position.z -= 38.5 * Math.cos(base.heading);
    stand(this.ranger, 3892, 4.81, 0.06, -0.31);
    this.arm.position.set(0.211, 1.428, 0);
    stand(this.bird, 6224, -4.21, 1.866, 1.35);
    this.bird.rotation.order = 'YXZ';
    this.bird.rotation.x = 0.321;
    this.bird.scale.setScalar(1.244);
    stand(this.wool, 8408, -5.65, 0.164, 0.153);
    this.wool.scale.setScalar(1.2);
    this.neck.position.set(0.433, 1.068, 0);
    stand(this.rodent, 10376, -4.68, 0.912, -0.27);
    this.rodent.scale.setScalar(1.86);
    this.ear.position.set(0.119, 0.522, 0);
  }

  update(metres: number, time: number) {
    const { drawn, butterfly, railway, ranger, bird, wool, rodent } = this;
    butterfly.visible = nearStation(metres, 84);
    railway.visible = nearStation(metres, 1740, 250);
    ranger.visible = nearStation(metres, 3892, 91);
    bird.visible = nearStation(metres, 6224);
    wool.visible = nearStation(metres, 8408, 105);
    rodent.visible = nearStation(metres, 10376, 70);

    this.forewings[1]!.rotation.z = 0.64 + 0.72 * Math.sin(time * 8.7);
    this.forewings[0]!.rotation.z = -this.forewings[1]!.rotation.z;
    // A 37.8 m train at 4.2 m/s clears the 84 m bridge before the next arrives.
    this.mileage.value = (((time + 15) % 30) - 15) * 4.2;
    this.coach.position.x = this.mileage.value;
    this.arm.rotation.z = 0.43 + 0.31 * Math.sin(time * 1.89);
    this.feathers[1]!.rotation.z = 0.03 + 1.156 * Math.sin(time * 22);
    this.feathers[0]!.rotation.z = -this.feathers[1]!.rotation.z;
    this.neck.rotation.z = -0.773 + 0.876 * Math.sin(time * 0.794);
    this.ear.rotation.z = 0.261 + 0.237 * Math.sin(time * 2.037);
    drawn.morphoAngle = butterfly.visible ? this.forewings[1]!.rotation.z : null;
    drawn.coachPosition = railway.visible ? this.coach.position.x : null;
    drawn.guideSignal = ranger.visible ? this.arm.rotation.z : null;
    drawn.hummingbirdAngle = bird.visible ? this.feathers[1]!.rotation.z : null;
    drawn.grazingAngle = wool.visible ? this.neck.rotation.z : null;
    drawn.earAngle = rodent.visible ? this.ear.rotation.z : null;
  }

  dispose() {
    this.root.clear();
    this.paint.dispose();
    this.railPaint.dispose();
    for (const shape of this.geometry) shape.dispose();
  }
}
