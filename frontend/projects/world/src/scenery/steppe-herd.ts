import {
  Color,
  Group,
  InstancedMesh,
  MeshStandardMaterial,
  MeshBasicNodeMaterial,
  PlaneGeometry,
  DoubleSide,
  Object3D,
  SphereGeometry,
  Vector3,
} from 'three/webgpu';

import { smoothstep, uv } from 'three/tsl';

import type { Course, CoursePlace } from './course';

const herds = [120, 6550, 13420, 18740];
const tau = Math.PI * 2;
const sides = [-1, 1] as const;
const coats = [0xd39857, 0x7b3723, 0xe5c48a, 0x503122, 0xaf522e, 0xd0aa79];
// Gallop contact sequence, right hind, left hind, right fore, leading left fore.
const gallop = [0, 0.17, 0.29, 0.46];
const walk = [0, 0.5, 0.25, 0.75];
const nearBlack = 0x29211c;
const ivory = 0xf1dbba;
const blue = 0x1879a7;

/** Follow the grade under a low caster so the back of the shadow
 * stays on top of the slope as it lengthens towards the rider. */
export function groundShade(shadow: Object3D, p: CoursePlace, length: number, width: number) {
  const back = 0.295 * length;
  shadow.position.set(
    p.x + Math.sin(p.heading) * back,
    p.y - 0.016 - Math.tan(p.pitch) * back,
    p.z + Math.cos(p.heading) * back,
  );
  shadow.rotation.set(-Math.PI / 2, p.heading + Math.PI / 2, p.pitch, 'YZX');
  shadow.scale.set(length, width, 1);
}

/** Nearby livestock share a single instanced draw. Each hoof follows the local road height. */
export class SteppeHerd {
  private readonly geometry = new SphereGeometry(1, 8, 5);
  private readonly material = new MeshStandardMaterial({ roughness: 0.94 });
  readonly mesh = new InstancedMesh(this.geometry, this.material, 480);
  private readonly dustMaterial = new MeshBasicNodeMaterial({
    color: 0xe7cc9a,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    forceSinglePass: true,
  });
  readonly dust = new InstancedMesh(new PlaneGeometry(1, 1), this.dustMaterial, 20);
  readonly contacts: InstancedMesh;
  private readonly shade = new Object3D();
  private readonly puff = new Object3D();
  private readonly animal = new Group();
  private readonly part = new Object3D();
  private readonly axis = new Vector3(0, 1, 0);
  private readonly direction = new Vector3();
  private readonly colour = new Color();
  private readonly place = { x: 0, y: 0, z: 0, heading: 0, pitch: 0 };
  private index = 0;
  private coloursAt = -1;
  private paint = true;
  foreHoofLift: number | null = null;
  horseMuzzle: number | null = null;
  yakMuzzle: number | null = null;
  horseStride: number | null = null;
  herderTravel: number | null = null;

  constructor(
    private readonly course: Course,
    plane: PlaneGeometry,
    shadow: MeshBasicNodeMaterial,
  ) {
    this.contacts = new InstancedMesh(plane, shadow, 14);
    this.contacts.frustumCulled = false;
    this.animal.add(this.part);
    this.mesh.frustumCulled = false;
    this.dustMaterial.opacityNode = smoothstep(0.03, 0.5, uv().sub(0.5).length())
      .oneMinus()
      .mul(0.22);
    this.puff.rotation.y = -Math.PI / 2;
    this.dust.frustumCulled = false;
    this.update(0, 0);
  }
  private oval(
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    rz: number,
    tint: number,
  ): void {
    this.part.position.set(x, y, z);
    this.part.quaternion.identity();
    this.part.scale.set(rx, ry, rz);
    this.write(tint);
  }

  private line(
    x: number,
    y: number,
    z: number,
    xx: number,
    yy: number,
    zz: number,
    radius: number,
    tint: number,
  ): void {
    this.direction.set(xx - x, yy - y, zz - z);
    const length = this.direction.length();
    this.part.quaternion.setFromUnitVectors(this.axis, this.direction.normalize());
    this.part.position.set((x + xx) / 2, (y + yy) / 2, (z + zz) / 2);
    this.part.scale.set(radius, length / 2 + 0.012, radius);
    this.write(tint);
  }

  private write(tint: number): void {
    this.part.updateWorldMatrix(false, false);
    this.mesh.setMatrixAt(this.index, this.part.matrixWorld);
    if (this.paint) this.mesh.setColorAt(this.index, this.colour.setHex(tint));
    this.index++;
  }

  private gait(
    cycle: number,
    back: number,
    swing: number,
    running: boolean,
    hide: number,
    mark: boolean,
  ) {
    const steps = running ? gallop : walk;
    const stance = running ? 0.27 : 0.61;
    for (let leg = 0; leg < 4; leg++) {
      const front = leg >= 2;
      const x = front ? 0.49 : -0.49,
        z = leg % 2 ? -0.178 : 0.178;
      const phase = (cycle + 1 - steps[leg]!) % 1;
      // Sweep backwards at ground speed while planted, then fold under the
      // chest and reach forwards. A standing grazer has no gait cycle.
      const flight = Math.max(0, (phase - stance) / (1 - stance));
      const bend = Math.sin(Math.PI * flight);
      const reach = phase < stance ? 1 - (2 * phase) / stance : -Math.cos(Math.PI * flight);
      const foot = x + swing * reach;
      const lift = swing * bend * (running ? 0.78 : 0.58);
      const knee = x + 0.47 * swing * reach + (front ? 1 : -1) * (0.026 + 0.73 * lift);
      const joint = back * 0.44 + 0.48 * lift;
      this.line(x, back - 0.02, z, knee, joint, z, 0.092, hide);
      this.line(knee, joint, z, foot, 0.088 + lift, z, 0.052, nearBlack);
      this.oval(foot + 0.02, 0.057 + lift, z, 0.094, 0.059, 0.066, nearBlack);
      if (mark && leg === 3) {
        this.foreHoofLift = this.part.position.y;
        this.horseStride = foot;
      }
    }
  }
  private trail(seconds: number, i: number) {
    for (let j = 0; j < 2; j++) {
      const age = (seconds * 2.34 + 0.5 * j + i * 0.19) % 1;
      const width = (0.29 + age * 0.94) * Math.min(1, age * 7, (1 - age) * 2.7);
      this.puff.position
        .set(-0.55 - age * 1.68, 0.11 + age * 0.27, 0.24 * Math.cos(13.7 * i + 6 * age))
        .applyMatrix4(this.animal.matrixWorld);
      this.puff.scale.set(2.3 * width, 0.81 * width, 1);
      this.puff.updateMatrix();
      this.dust.setMatrixAt(i * 2 + j, this.puff.matrix);
    }
  }
  private herder(back: number, muzzle: number) {
    const orange = 0xfc8427,
      leather = 0x5e3826;
    const seat = back + 0.44;
    this.oval(0, back + 0.36, 0, 0.34, 0.072, 0.36, orange);
    this.oval(0, seat, 0, 0.28, 0.082, 0.3, leather);
    this.oval(0, seat + 0.27, 0, 0.21, 0.36, 0.2, blue);
    this.oval(0, seat + 0.21, 0, 0.22, 0.059, 0.208, orange);
    this.oval(0.018, seat + 0.697, 0, 0.127, 0.164, 0.126, 0xbd825d);
    this.oval(0.018, seat + 0.794, 0, 0.217, 0.046, 0.204, leather);
    this.oval(0.018, seat + 0.844, 0, 0.147, 0.079, 0.139, orange);
    this.oval(0.018, seat + 0.923, 0, 0.059, 0.047, 0.059, 0xbe3317);
    for (const s of sides) {
      this.line(-0.09, seat, s * 0.2, 0.16, seat - 0.21, s * 0.357, 0.113, blue);
      this.line(0.15, seat - 0.18, s * 0.356, 0.055, seat - 0.51, s * 0.356, 0.062, leather);
      this.oval(0.12, seat - 0.52, s * 0.356, 0.128, 0.063, 0.071, nearBlack);
      this.line(0, seat + 0.47, s * 0.16, 0.18, seat + 0.22, s * 0.26, 0.073, blue);
      this.line(0.18, seat + 0.22, s * 0.26, 0.36, seat + 0.27, s * 0.11, 0.069, blue);
      this.oval(0.36, seat + 0.27, s * 0.11, 0.06, 0.058, 0.05, 0xbe8055);
      this.line(0.36, seat + 0.27, s * 0.11, 0.67, seat + 0.09, s * 0.25, 0.019, leather);
      this.line(0.67, seat + 0.09, s * 0.25, 1.1, muzzle, s * 0.133, 0.019, leather);
    }
    this.herderTravel = this.animal.position.x;
  }

  private horse(
    i: number,
    cycle: number,
    seconds: number,
    running: boolean,
    mounted: boolean,
    swing: number,
  ) {
    const hide = coats[i % coats.length]!;
    const grazing = !running && !mounted;
    const phase = tau * cycle;
    const bounce = running
      ? 0.076 * Math.sin(phase + 2.77)
      : mounted
        ? 0.026 * Math.sin(phase * 2)
        : 0;
    const back = 1.05 + bounce;
    const graze = seconds * 0.98 + i * 1.79;
    const muzzle = grazing
      ? 0.206 + 0.052 * Math.sin(graze * 2.57) + 1.13 * Math.max(0, Math.cos(graze * 0.43)) ** 5
      : back + 0.287 + 0.052 * Math.sin(phase);
    const brow = muzzle + 0.343;
    const face = 1.051 - 0.27 * Math.abs(brow - 1.15);
    this.oval(0, back, 0, 0.79, 0.352, 0.31, hide);
    this.oval(-0.469, back + 0.036, 0, 0.354, 0.36, 0.32, hide);
    this.oval(0.404, back + 0.014, 0, 0.318, 0.36, 0.307, hide);
    this.line(0.37, back + 0.105, 0, face, brow, 0, 0.227, hide);
    this.line(0.31, back + 0.32, 0, face - 0.068, brow + 0.142, 0, 0.111, nearBlack);
    this.oval(face, brow, 0, 0.215, 0.186, 0.15, hide);
    this.line(face, brow, 0, face + 0.214, muzzle, 0, 0.154, hide);
    this.oval(face + 0.214, muzzle, 0, 0.135, 0.126, 0.135, 0xd7bc98);
    if (i === 0 && grazing) this.horseMuzzle = this.part.position.y;
    for (const s of sides) {
      this.line(
        face - 0.095,
        brow + 0.092,
        s * 0.084,
        face - 0.121,
        brow + 0.315,
        s * 0.14,
        0.051,
        hide,
      );
      this.oval(face + 0.083, brow + 0.026, s * 0.136, 0.033, 0.036, 0.021, nearBlack);
      this.oval(face + 0.299, muzzle + 0.018, s * 0.09, 0.036, 0.028, 0.024, nearBlack);
    }
    const tailZ = 0.132 * Math.sin(grazing ? graze : phase);
    this.line(-0.656, back + 0.207, 0, -0.946, back - 0.11, tailZ * 0.61, 0.093, nearBlack);
    this.line(
      -0.926,
      back - 0.087,
      tailZ * 0.61,
      running ? -1.41 : -1.04,
      back - (running ? 0.27 : 0.78),
      tailZ,
      0.104,
      nearBlack,
    );
    this.gait(cycle, back, swing, running, hide, running && i === 0);
    if (mounted) this.herder(back, muzzle);
    if (running) this.trail(seconds, i);
  }

  private flock(i: number, seconds: number) {
    const goat = i % 3 === 1,
      yak = i % 3 === 2;
    const hide = yak ? 0x46332a : goat ? 0xb48652 : 0xf2e1be;
    const head = yak ? 0xd6c8a9 : goat ? 0x805039 : 0x4a332e;
    const phase = i * 1.821 + seconds * 0.83;
    const back = yak ? 1.01 : 0.89;
    const muzzle =
      0.22 + 0.064 * Math.sin(phase * 2.86) + 0.765 * Math.max(0, Math.cos(phase * 0.71)) ** 3;
    const brow = muzzle + 0.218;
    this.oval(0, back, 0, 0.789, 0.415, 0.392, hide);
    this.line(0.39, back, 0, 0.94, brow, 0, 0.227, hide);
    this.oval(0.921, brow, 0, 0.205, 0.193, 0.161, head);
    this.oval(1.075, muzzle, 0, 0.16, 0.131, 0.141, head);
    if (i === 2) this.yakMuzzle = this.part.position.y;
    this.oval(1.156, muzzle - 0.024, 0, 0.079, 0.075, 0.125, nearBlack);
    for (const s of sides) {
      this.oval(0.974, brow + 0.04, s * 0.139, 0.036, 0.03, 0.025, nearBlack);
      this.line(0.842, brow + 0.088, s * 0.116, 0.749, brow + 0.08, s * 0.312, 0.058, head);
      if (yak || goat) {
        const tip = yak ? 0.46 : 0.25;
        this.line(0.871, brow + 0.145, s * 0.098, 0.779, brow + 0.264, s * tip, 0.058, ivory);
        this.line(
          0.779,
          brow + 0.264,
          s * tip,
          yak ? 0.892 : 0.428,
          brow + 0.491,
          s * (tip + 0.037),
          0.039,
          ivory,
        );
      }
    }
    if (goat) this.line(1.01, muzzle - 0.056, 0, 0.957, muzzle - 0.247, 0, 0.074, nearBlack);
    if (yak) {
      this.oval(0.284, back + 0.249, 0, 0.397, 0.352, 0.324, hide);
      for (let j = 0; j < 6; j++) {
        const shade = j % 2 ? nearBlack : 0x37261d;
        this.oval(
          -0.585 + j * 0.226,
          back - 0.296,
          0,
          0.167,
          0.476 + 0.053 * Math.sin(j * 1.7),
          0.393,
          shade,
        );
      }
    } else if (!goat) {
      for (let j = 0; j < 4; j++)
        this.oval(-0.447 + j * 0.3, back + 0.158, 0, 0.271, 0.32, 0.42, hide);
    }
    this.line(
      -0.661,
      back + 0.153,
      0,
      -0.919,
      back - (yak ? 0.63 : 0.131),
      0.13 * Math.sin(phase),
      0.084,
      hide,
    );
    this.gait(0, back, 0, false, hide, false);
  }
  update(rider: number, seconds: number) {
    const station = herds.find((d) => Math.abs(rider - d) < 230);
    this.horseStride =
      this.foreHoofLift =
      this.horseMuzzle =
      this.yakMuzzle =
      this.herderTravel =
        null;
    this.mesh.visible = this.contacts.visible = station !== undefined;
    this.dust.visible = station === 6550;
    if (station === undefined) return;
    this.paint = this.coloursAt !== station;
    this.index = 0;
    const flock = station === 13420,
      running = station === 6550;
    const count = flock ? 14 : running ? 10 : 5;
    for (let i = 0; i < count; i++) {
      const mounted = flock && i === 0;
      const horse = !flock || mounted;
      let along = station + 11.5 + i * 2.42;
      let lane = 4.31 + (i % 4) * 2.74;
      let angle = 1.92 * Math.cos(2.53 * i + 0.28) + 0.08 * Math.sin(seconds * 0.81 + i);
      let cycle = 0,
        swing = 0;
      if (running) {
        // Follow the tangent of two concentric paths across the outer double
        // track. Even on the inside of the turn the herd stays off the road.
        const radius = i % 2 ? 8.34 : 10.78;
        const turn = seconds * 0.61 + 4.55 - Math.floor(i / 2) * 0.56 - (i % 2) * 0.2;
        along = station + 16 + radius * Math.sin(turn);
        lane = -14.82 - radius * Math.cos(turn);
        angle = -turn;
        const hz = 1.65 + (i % 3) * 0.07;
        cycle = (seconds * hz + 0.27 * i) % 1;
        swing = (0.5 * 0.27 * 0.61 * radius) / hz;
      } else if (mounted) {
        const turn = seconds * 0.555 + 1.46;
        along = station + 9.2 + Math.sin(turn) * 2.39;
        lane = 6.61 - Math.cos(turn) * 2.39;
        angle = -turn;
        cycle = (seconds * 1.03) % 1;
        swing = 0.39;
      }
      this.course.place(along, lane, this.place);
      this.animal.position.set(this.place.x, this.place.y - 0.057, this.place.z);
      this.animal.rotation.y = this.place.heading + Math.PI / 2 + angle;
      this.animal.scale.setScalar(horse ? 1 : i % 3 === 2 ? 1.03 : 0.633);
      this.animal.updateMatrixWorld();
      const span = (station === 18740 ? 7.15 : 2.81) * this.animal.scale.x;
      groundShade(this.shade, this.place, span, 1.67 * this.animal.scale.x);
      this.shade.updateMatrix();
      this.contacts.setMatrixAt(i, this.shade.matrix);
      if (horse) this.horse(i, cycle, seconds, running, mounted, swing);
      else this.flock(i, seconds);
    }
    this.contacts.count = count;
    this.contacts.instanceMatrix.needsUpdate = true;
    this.mesh.count = this.index;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.paint && this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    if (running) this.dust.instanceMatrix.needsUpdate = true;
    this.coloursAt = station;
  }
  dispose() {
    this.contacts.removeFromParent();
    this.contacts.dispose();
    this.mesh.removeFromParent();
    this.mesh.dispose();
    this.geometry.dispose();
    this.material.dispose();
    this.dust.removeFromParent();
    this.dust.geometry.dispose();
    this.dust.dispose();
    this.dustMaterial.dispose();
  }
}
