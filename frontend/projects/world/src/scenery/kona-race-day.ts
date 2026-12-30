import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  BoxGeometry,
  type BufferGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
  SphereGeometry,
} from 'three/webgpu';
import type { Course } from './course';

const INK = 0x1d2640;
const WHITE = 0xfff5e0;
const SKIN = 0xb46a43;

function colour(part: BufferGeometry, tone: number) {
  const count = part.getAttribute('position').count;
  const colours = new Float32BufferAttribute(new Float32Array(count * 3), 3);
  const c = new Color(tone);
  for (let i = 0; i < count; i++) colours.setXYZ(i, c.r, c.g, c.b);
  return part.setAttribute('color', colours);
}

function join(parts: BufferGeometry[]) {
  const geometry = mergeGeometries(parts, false)!;
  for (const part of parts) part.dispose();
  return geometry;
}

// All nine helpers share one standing pose. The forward arm pivots in a separate draw.
function staff() {
  const parts = [
    colour(new CylinderGeometry(0.228, 0.19, 0.52, 9), 0x049da5)
      .scale(0.68, 1, 1)
      .translate(0, 1.16, 0),
    colour(new SphereGeometry(0.157, 10, 7), SKIN)
      .scale(0.88, 1.17, 0.89)
      .translate(0.038, 1.584, 0),
    colour(new SphereGeometry(0.16, 10, 6), INK)
      .scale(1, 0.84, 0.97)
      .translate(-0.019, 1.66, 0),
    colour(new CylinderGeometry(0.17, 0.18, 0.059, 10), WHITE).translate(0.061, 1.684, 0),
    colour(new BoxGeometry(0.21, 0.031, 0.31), 0xfab435).translate(0.19, 1.66, 0),
    colour(new BoxGeometry(0.11, 0.061, 0.23), INK).translate(0.135, 1.61, 0),
    colour(new CylinderGeometry(0.073, 0.051, 0.44, 7), SKIN)
      .rotateZ(0.37)
      .translate(0.073, 1.16, 0.213),
    colour(new SphereGeometry(0.091, 8, 5), 0x049da5).translate(0, 1.344, 0.211),
  ];
  for (const side of [-1, 1]) {
    const z = side * 0.135;
    parts.push(
      colour(new CylinderGeometry(0.093, 0.05, 0.69, 7), SKIN)
        .rotateZ(side * 0.15)
        .translate(0.05 * side, 0.403, z),
      colour(new CylinderGeometry(0.126, 0.099, 0.33, 7), INK)
        .rotateZ(side * 0.15)
        .translate(0.01 * side, 0.816, z),
      colour(new BoxGeometry(0.271, 0.1, 0.142), WHITE).translate(0.1 * side + 0.052, 0.058, z),
    );
  }
  return join(parts);
}

const WRIST = 0.681;
function handoff() {
  return join([
    colour(new CylinderGeometry(0.09, 0.098, 0.218, 8), 0x049da5)
      .rotateZ(-Math.PI / 2)
      .translate(0.06, 0, 0),
    colour(new CylinderGeometry(0.055, 0.068, 0.244, 8), SKIN)
      .rotateZ(-1.75)
      .translate(0.269, -0.021, 0),
    colour(new CylinderGeometry(0.039, 0.059, 0.309, 8), SKIN)
      .rotateZ(-1.41)
      .translate(0.519, -0.019, 0),
    colour(new SphereGeometry(0.079, 8, 6), SKIN).translate(0.654, 0, 0),
    colour(new CylinderGeometry(0.067, 0.069, 0.265, 9), 0xff5880).translate(WRIST, 0.042, -0.049),
    colour(new CylinderGeometry(0.03, 0.07, 0.043, 9), WHITE).translate(WRIST, 0.195, -0.049),
    colour(new CylinderGeometry(0.032, 0.032, 0.045, 9), INK).translate(WRIST, 0.236, -0.049),
    colour(new CylinderGeometry(0.07, 0.07, 0.044, 9), WHITE).translate(WRIST, 0.112, -0.049),
  ]);
}

// The cloth runs down-course from the pole. Keep the pole edge fixed.
function pennant() {
  const plane = new PlaneGeometry(2.27, 1.23, 12, 4);
  const p = plane.getAttribute('position'),
    uv = plane.getAttribute('uv');
  const colours = new Float32BufferAttribute(new Float32Array(p.count * 3), 3);
  for (let i = 0; i < p.count; i++) {
    const u = uv.getX(i),
      v = uv.getY(i);
    p.setXYZ(i, 0, (v - 0.5) * (1.23 - 0.37 * u), -2.27 * u);
    const shade = (u > 0.42 && u < 0.67 ? 1.86 : 1) * (0.65 + 0.35 * v);
    colours.setXYZ(i, shade, shade, shade);
  }
  return plane.setAttribute('color', colours);
}

const DIGITS = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f];
const SEGMENTS = [
  [0, 0.32],
  [0.16, 0.16],
  [0.16, -0.16],
  [0, -0.32],
  [-0.16, -0.16],
  [-0.16, 0.16],
  [0, 0],
] as const;
const UNITS = [36000, 3600, 600, 60, 10, 1];
const SHIRT_HEIGHT = 1.36 - 0.19;

export class KonaRaceDay {
  readonly root = new Group();
  readonly drawn = {
    bottleHeight: null as number | null,
    beaconGlow: null as number | null,
    flagTip: null as number | null,
  };
  private readonly paint = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
  private readonly people = new InstancedMesh(staff(), this.paint, 9);
  private readonly arms = new InstancedMesh(handoff(), this.paint, 9);
  private readonly lamp = new Mesh(
    new CylinderGeometry(0.442, 0.442, 0.48, 14),
    new MeshBasicMaterial({ color: 0xfffbca, transparent: true, depthWrite: false }),
  );
  private readonly clock = new InstancedMesh(
    new PlaneGeometry(),
    new MeshBasicMaterial({ color: 0xffc436 }),
    46,
  );
  private readonly transform = new Object3D();
  private readonly helpers: ReturnType<Course['place']>[];
  private readonly flags: InstancedMesh<PlaneGeometry, MeshBasicMaterial>[] = [];
  private lastSecond = -1;

  constructor(course: Course) {
    this.helpers = Array.from({ length: 9 }, (_, i) => course.place(4862 + 20 * i + 2.9, -6.48));
    const obj = this.transform;
    for (const [i, p] of this.helpers.entries()) {
      obj.position.set(p.x, p.y - 0.19, p.z);
      obj.rotation.set(0, p.heading, 0);
      obj.updateMatrix();
      this.people.setMatrixAt(i, obj.matrix);
    }
    const beacon = course.place(7336, -27);
    this.lamp.position.set(beacon.x, beacon.y + 6.04, beacon.z);
    const gate = course.place(9852);
    this.clock.position.set(gate.x, gate.y + 5.301, gate.z);
    this.clock.rotation.y = gate.heading;
    this.root.add(this.clock, this.lamp, this.people, this.arms);
    // Three independent waves, 31 pairs of flags, three submissions at the chute.
    for (const [phase, tone] of [0x07acb7, 0xfb4e39, 0xfaa322].entries()) {
      const batch = new InstancedMesh(pennant(), this.paint, 22);
      let count = 0;
      for (let i = 0; i < 32; i++) {
        if (i === 29) continue; // the finish arch stands here
        for (const side of [-1, 1]) {
          if ((i + (side > 0 ? 1 : 0)) % 3 !== phase) continue;
          const p = course.place(9503 + i * 12, side * 6.065);
          obj.position.set(p.x, p.y + 3.13, p.z);
          obj.rotation.set(0, p.heading + side * 0.16, 0);
          obj.updateMatrix();
          batch.setMatrixAt(count, obj.matrix);
          batch.setColorAt(count++, new Color(tone));
        }
      }
      batch.count = count;
      this.root.add(batch);
      this.flags.push(batch);
    }
    // A zero-instance first frame must not cache an empty bounding sphere after a seek.
    for (const batch of [this.arms, this.clock, ...this.flags]) batch.frustumCulled = false;
  }

  private showTime(seconds: number) {
    if (seconds === this.lastSecond) return;
    this.lastSecond = seconds;
    const obj = this.transform;
    let count = 0;
    const light = (x: number, y: number, w: number, h: number) => {
      obj.position.set(x, y, 1.651);
      obj.rotation.set(0, 0, 0);
      obj.scale.set(w, h, 1);
      obj.updateMatrix();
      this.clock.setMatrixAt(count++, obj.matrix);
    };
    for (const [i, divisor] of UNITS.entries()) {
      const digit = Math.floor(seconds / divisor) % (i === 2 || i === 4 ? 6 : 10);
      const mask = DIGITS[digit]!;
      const left = (i - 2.5) * 0.556 + (Math.floor(i / 2) - 1) * 0.25;
      for (const [j, [x, y]] of SEGMENTS.entries()) {
        if (mask & (1 << j)) light(left + x, y, x === 0 ? 0.287 : 0.079, x === 0 ? 0.079 : 0.241);
      }
    }
    for (const x of [-0.681, 0.681]) for (const y of [-0.14, 0.14]) light(x, y, 0.079, 0.079);
    this.clock.count = count;
    this.clock.instanceMatrix.needsUpdate = true;
    obj.scale.setScalar(1);
  }

  update(metres: number, time: number) {
    const aid = metres > 4450 && metres < 5040;
    this.people.visible = this.arms.visible = aid;
    this.drawn.bottleHeight = null;
    if (aid) {
      const obj = this.transform;
      for (let i = 0; i < this.helpers.length; i++) {
        const p = this.helpers[i]!;
        const tilt = 0.08 + 0.49 * Math.sin(time * 2.66 + i * 2.15);
        obj.position.set(p.x, p.y + SHIRT_HEIGHT, p.z);
        obj.rotation.set(0, p.heading, tilt, 'YXZ');
        obj.updateMatrix();
        this.arms.setMatrixAt(i, obj.matrix);
        if (i === 3) this.drawn.bottleHeight = SHIRT_HEIGHT + WRIST * Math.sin(tilt);
      }
      this.arms.instanceMatrix.needsUpdate = true;
    }
    this.lamp.visible = metres > 6770 && metres < 7360;
    this.drawn.beaconGlow = null;
    if (this.lamp.visible) {
      // One white peak every four ride seconds. Leave a low, warm reflection between peaks.
      const beam = 0.5 + 0.5 * Math.cos((time - 1.87) * Math.PI * 0.5);
      this.lamp.material.opacity = 0.104 + 0.1 * beam + 0.79 * beam ** 8;
      this.drawn.beaconGlow = this.lamp.material.opacity;
    }

    this.clock.visible = metres > 9380 && metres < 9862;
    if (this.clock.visible) this.showTime(Math.max(0, Math.floor(time)));
    this.drawn.flagTip = null;
    for (let i = 0; i < this.flags.length; i++) {
      const mesh = this.flags[i]!;
      mesh.visible = metres > 9100;
      if (!mesh.visible) continue;
      const p = mesh.geometry.getAttribute('position'),
        uv = mesh.geometry.getAttribute('uv');
      for (let j = 0; j < p.count; j++) {
        const u = uv.getX(j),
          v = uv.getY(j);
        const phase = u * 7.8 + v * 1.2 + i * 2.05 - time * 5.43;
        p.setXY(
          j,
          u * (0.282 * Math.sin(phase) + 0.073 * Math.sin(phase * 2)),
          (v - 0.5) * (1.23 - 0.37 * u) + 0.074 * u * Math.cos(phase),
        );
      }
      p.needsUpdate = true;
      if (i === 0) this.drawn.flagTip = p.getX(p.count - 1);
    }
  }

  dispose() {
    for (const mesh of [this.clock, this.people, this.arms, ...this.flags]) {
      mesh.geometry.dispose();
      mesh.dispose();
    }
    this.clock.material.dispose();
    this.lamp.geometry.dispose();
    this.lamp.material.dispose();
    this.paint.dispose();
    this.root.clear();
  }
}
