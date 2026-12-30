import {
  Color,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Object3D,
  PlaneGeometry,
  SphereGeometry,
  Vector3,
  DoubleSide,
} from 'three/webgpu';
import type { Course, CoursePlace } from './course';
import { canvasTexture } from './world-kit';

const ink = 0x182336,
  cloud = 0xfffcf7,
  blue = 0x00a4cd,
  coral = 0xfc4329,
  gold = 0xffaf0e;
const sides = [-1, 1] as const;
const up = new Vector3(0, 1, 0);

// Court coordinates in metres. A contact is [elapsed seconds, sideways, height, along court].
// Two digs, sets and jump returns close the rally on the original receiving player.
const contacts = [
  [0, -1.5, 1.08, 5.64],
  [1.24, 0.97, 2.16, 2.18],
  [2.36, -1.34, 2.96, 1.09],
  [3.44, 1.5, 1.08, -5.64],
  [4.68, -0.97, 2.16, -2.18],
  [5.8, 1.34, 2.96, -1.09],
  [6.88, -1.5, 1.08, 5.64],
] as const;

function stripedBall() {
  const ball = new SphereGeometry(0.107, 24, 12);
  const paint = [];
  const colour = new Color();
  const uv = ball.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) {
    const band = Math.floor(uv.getX(i) * 9 + Math.sin(uv.getY(i) * Math.PI)) % 3;
    colour.setHex(band === 0 ? gold : band === 1 ? ink : cloud);
    paint.push(colour.r, colour.g, colour.b);
  }
  ball.setAttribute('color', new Float32BufferAttribute(paint, 3));
  return new Mesh(ball, new MeshLambertMaterial({ vertexColors: true }));
}

/** One batch of articulated athletes. Bases follow the path and the joints move
 * locally, so a foot in the air never moves the planted boot or its shadow. */
export class LakefrontSport {
  readonly root = new Group();
  private readonly parts = new InstancedMesh(
    new SphereGeometry(1, 8, 6),
    new MeshLambertMaterial(),
    512,
  );
  private readonly shadow = canvasTexture(64, 64, (g) => {
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(19,21,30,.72)');
    grad.addColorStop(1, 'rgba(19,21,30,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
  });
  private readonly shades = new InstancedMesh(
    new PlaneGeometry(1, 1),
    new MeshBasicMaterial({
      map: this.shadow,
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
    }),
    24,
  );
  private readonly ball = stripedBall();
  private readonly local = new Object3D();
  private readonly pose = new Object3D();
  private readonly dir = new Vector3();
  private readonly tint = new Color();
  private readonly at: CoursePlace = { x: 0, y: 0, z: 0, heading: 0, pitch: 0 };
  private readonly court: CoursePlace;
  skatePush = 0;
  runnerReach = 0;
  volleyballHeight: number | null = null;

  constructor(private readonly course: Course) {
    this.ball.name = 'Beach volleyball';
    this.court = course.place(3550, -16.3);
    this.parts.frustumCulled = this.shades.frustumCulled = false;
    this.root.add(this.parts, this.ball, this.shades);
    // Three selects the per-instance colour shader before the first ride tick.
    this.update(0, 0);
  }
  private base(at: CoursePlace, yaw: number, x = 0, z = 0, ground = 0) {
    this.local.position.set(
      at.x + x * Math.cos(at.heading) + z * Math.sin(at.heading),
      at.y + ground,
      at.z - x * Math.sin(at.heading) + z * Math.cos(at.heading),
    );
    this.local.rotation.set(0, yaw, 0);
    this.local.updateMatrix();
    this.pose.position.copy(this.local.position);
    this.pose.position.y += 0.032;
    this.pose.scale.set(0.86, 1.64, 1);
    this.pose.rotation.set(-Math.PI * 0.5, yaw - 0.51, 0, 'YXZ');
    this.pose.updateMatrix();
    this.shades.setMatrixAt(this.shades.count++, this.pose.matrix);
  }

  private add(colour: number) {
    this.pose.updateMatrix();
    this.pose.matrix.premultiply(this.local.matrix);
    this.parts.setMatrixAt(this.parts.count, this.pose.matrix);
    this.parts.setColorAt(this.parts.count++, this.tint.setHex(colour));
  }
  private oval(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tilt = 0,
  ) {
    this.pose.position.set(x, y, z);
    this.pose.scale.set(w, h, d);
    this.pose.rotation.set(tilt, 0, 0);
    this.add(c);
  }
  private limb(
    c: number,
    r: number,
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    d: number,
  ) {
    this.dir.set(a - x, b - y, d - z);
    this.pose.position.set((a + x) / 2, (b + y) / 2, (d + z) / 2);
    this.pose.scale.set(r, this.dir.length() * 0.55 + r * 0.24, r);
    this.pose.quaternion.setFromUnitVectors(up, this.dir.normalize());
    this.add(c);
  }

  private head(x: number, y: number, z: number, skin: number, cap: number, skating: boolean) {
    this.oval(skin, x, y, z, 0.104, 0.138, 0.114);
    this.oval(ink, x, y + 0.023, z - 0.077, 0.108, 0.035, 0.061);
    this.oval(cap, x, y + 0.1, z, skating ? 0.145 : 0.116, skating ? 0.106 : 0.063, 0.142);
    this.oval(skating ? ink : cap, x, y + 0.074, z - 0.125, 0.091, 0.017, 0.098);
    this.oval(skin, x, y - 0.147, z + 0.028, 0.07, 0.095, 0.081);
  }
  private athlete(skating: boolean, phase: number, shirt: number, skin: number) {
    // Load the foot beneath the hip. After extension the free skate
    // travels back and inward as the other leg takes the weight.
    const wave = Math.sin(phase);
    const x = skating ? 0.151 * wave : 0.03 * wave;
    const hip = skating ? 0.866 + 0.041 * wave * wave : 0.908 + 0.059 * wave * wave;
    const shoulder = hip + (skating ? 0.383 : 0.497);
    const chest = skating ? -0.279 : -0.082;
    this.oval(ink, x, hip, 0.015, 0.195, 0.168, 0.14);
    this.oval(
      shirt,
      x,
      (hip + shoulder) / 2,
      chest * 0.54,
      0.195,
      0.313,
      0.14,
      skating ? -0.61 : -0.17,
    );
    this.oval(shirt, x, shoulder - 0.033, chest, 0.223, 0.12, 0.135);
    this.head(
      x,
      shoulder + 0.205,
      chest - (skating ? 0.128 : 0.045),
      skin,
      skating ? gold : cloud,
      skating,
    );
    for (const s of sides) {
      const stride = s * wave;
      const swing = Math.max(0, -s * Math.cos(phase));
      const push = (1 - stride) * 0.5;
      const footX = skating ? s * (0.142 + 0.343 * push * push) : 0.102 * s;
      const footY = skating ? 0.143 + 0.127 * swing : 0.078 + 0.27 * swing * (0.96 + 0.51 * stride);
      const footZ = skating ? -0.16 + 0.411 * push + 0.09 * swing : 0.399 * stride;
      const hipX = x + s * 0.1;
      // Solve two segments of equal length in the sagittal plane. Account for abduction
      // of the skate before finding the knee's distance from the midpoint.
      const drop = hip - footY,
        reach = Math.hypot(drop, footZ);
      const bend =
        Math.sqrt(Math.max(0.002, 0.45 ** 2 - 0.25 * (reach * reach + (hipX - footX) ** 2))) /
        reach;
      const kneeX = (footX + hipX) * 0.5;
      const kneeY = (hip + footY) * 0.5 - footZ * bend;
      const kneeZ = footZ * 0.5 - drop * bend;
      this.limb(ink, 0.101, hipX, hip + 0.01, 0, kneeX, kneeY, kneeZ);
      this.limb(skin, 0.07, kneeX, kneeY, kneeZ, footX, footY, footZ);
      this.oval(skating ? ink : skin, kneeX, kneeY, kneeZ, 0.081, 0.092, 0.08);
      this.oval(skating ? ink : cloud, footX, footY + 0.037, footZ, 0.07, 0.118, 0.083);
      this.oval(
        skating ? ink : shirt,
        footX,
        footY,
        footZ - 0.058,
        0.078,
        0.071,
        0.163,
        swing * 0.55,
      );
      if (skating) {
        for (let w = 0; w < 4; w++)
          this.oval(cloud, footX, footY - 0.099, footZ + 0.065 - w * 0.08, 0.025, 0.041, 0.041);
        this.oval(coral, footX, footY + 0.054, footZ - 0.093, 0.061, 0.044, 0.046);
      }
      const elbowZ = chest + 0.113 - stride * 0.213;
      const elbowY = shoulder - 0.243 + 0.077 * stride * stride;
      const elbowX = x + s * (skating ? 0.32 : 0.236);
      const wristZ = elbowZ - 0.201;
      const wristY = elbowY + 0.04 + 0.187 * stride;
      const wristX = elbowX - s * (0.072 + 0.116 * stride);
      this.limb(skin, 0.063, x + s * 0.185, shoulder - 0.017, chest, elbowX, elbowY, elbowZ);
      this.limb(skin, 0.049, elbowX, elbowY, elbowZ, wristX, wristY, wristZ);
      this.oval(skating ? ink : skin, wristX, wristY, wristZ, 0.055, 0.06, 0.065);
    }
    return wave;
  }

  private action(player: number, t: number) {
    // Contact 0 and the jump hit at 2 are the same athlete, with time to run up to the net.
    const team = player < 2 ? 1 : -1,
      setter = player % 2 === 1;
    const local = (t + 6.88 - (team === 1 ? 0 : 3.44)) % 6.88;
    const close = (delta: number, width: number) => Math.max(0, 1 - (delta / width) ** 2);
    const jump = setter ? 0 : close(local - 2.36, 0.37);
    const set = setter ? close(local - 1.24, 0.51) : 0;
    const dig = setter ? 0 : close(Math.min(local, 6.88 - local), 0.6);
    const move = Math.min(1, Math.max(0, Math.min((local - 0.1) / 2.04, (5.46 - local) / 2.64)));
    const travel = move * move * (3 - 2 * move);
    const x = team * (setter ? 0.97 : -1.5 + 0.16 * travel);
    const z = team * (setter ? 2.54 : 6.14 - 4.77 * travel);
    const y = 0.89 + 0.71 * jump - 0.23 * dig - 0.12 * close(local - 1.93, 0.23);
    const c = team > 0 ? coral : blue;
    const skin = setter ? 0xcf8653 : 0x994e30;
    this.base(this.court, this.court.heading + (team > 0 ? 0 : Math.PI), x, z, -0.055);
    this.oval(ink, 0, y, 0, 0.198, 0.174, 0.16);
    this.oval(c, 0, y + 0.24, -0.07, 0.202, 0.32, 0.13, -0.25);
    this.head(0, y + 0.71, -0.16, skin, ink, false);
    const stride = setter ? 0 : Math.sin(local * 10) * Math.sin(travel * Math.PI) * 0.32;
    for (const s of sides) {
      const ankle = 0.071 + 0.71 * jump + Math.max(0, s * stride * 0.43);
      const step = s * stride;
      const bend = 0.12 + 0.24 * dig + 0.116 * jump;
      this.limb(ink, 0.1, s * 0.12, y, 0, s * 0.16, y - 0.36, -bend + step * 0.5);
      this.limb(skin, 0.074, s * 0.16, y - 0.36, -bend + step * 0.5, s * 0.19, ankle, step);
      this.oval(skin, s * 0.19, ankle, step - 0.077, 0.075, 0.064, 0.14);
      const lift = set + (s === 1 ? jump : jump * 0.63);
      const elbowY = y + 0.25 + 0.495 * lift + 0.054 * dig;
      const elbowZ = -0.27 + 0.085 * lift;
      this.limb(skin, 0.062, s * 0.2, y + 0.47, -0.12, s * 0.26, elbowY, elbowZ);
      this.limb(
        skin,
        0.052,
        s * 0.26,
        elbowY,
        elbowZ,
        s * (0.18 - 0.115 * dig - 0.08 * lift),
        y + 0.39 + 0.822 * lift,
        -0.48 + 0.19 * lift,
      );
    }
  }
  private rally(t: number) {
    const now = t % 6.88;
    for (let i = 0; i < 4; i++) this.action(i, now);
    for (let i = 1; i < contacts.length; i++) {
      const a = contacts[i - 1]!,
        b = contacts[i]!;
      if (now > b[0]) continue;
      const elapsed = now - a[0],
        span = b[0] - a[0],
        f = elapsed / span;
      const x = a[1] + (b[1] - a[1]) * f,
        z = a[3] + (b[3] - a[3]) * f;
      const h = a[2] + (b[2] - a[2]) * f + 4.905 * elapsed * (span - elapsed);
      const p = this.court;
      this.ball.position.set(
        p.x + x * Math.cos(p.heading) + z * Math.sin(p.heading),
        p.y - 0.055 + h,
        p.z - x * Math.sin(p.heading) + z * Math.cos(p.heading),
      );
      this.ball.rotation.set(t * 5, t * 3.2, t * 0.34);
      this.volleyballHeight = h;
      break;
    }
  }

  update(metres: number, time: number) {
    this.parts.count = 0;
    this.shades.count = 0;
    this.skatePush = this.runnerReach = 0;
    for (let lane = 0; lane < 3; lane++) {
      const skate = lane === 0,
        towards = lane === 1;
      const interval = skate ? 58 : towards ? 56 : 43;
      const offset = skate ? 4.8 * time - 1 : towards ? 7 - 2.9 * time : 26 + 3 * time;
      const first = Math.ceil((metres - 12 - offset) / interval);
      for (let i = 0; i < 3; i++) {
        const station = (i + first) * interval + offset;
        if (station > this.course.file.lengthMetres || station < 0 || station > metres + 106)
          continue;
        const phase = time * (skate ? 4.47 : 8.95) + (first + i) * 1.8;
        const p = this.course.place(
          station,
          skate ? 2.25 + 0.1 * Math.sin(phase) : towards ? -4.36 : -5.81,
          this.at,
        );
        this.base(p, p.heading + (towards ? Math.PI : 0));
        const wave = this.athlete(
          skate,
          phase,
          skate ? coral : towards ? blue : gold,
          (first + i) % 2 ? 0xe09e73 : 0xa45d37,
        );
        if (skate) this.skatePush = wave;
        else if (towards) this.runnerReach = wave;
      }
    }
    this.volleyballHeight = null;
    this.ball.visible = metres > 3370 && metres < 3582;
    if (this.ball.visible) this.rally(time);
    this.parts.instanceMatrix.needsUpdate = this.shades.instanceMatrix.needsUpdate = true;
    if (this.parts.instanceColor) this.parts.instanceColor.needsUpdate = true;
  }
  dispose() {
    for (const mesh of [this.parts, this.shades, this.ball]) {
      mesh.material.dispose();
      mesh.geometry.dispose();
    }
    this.parts.dispose();
    this.shades.dispose();
    this.shadow.dispose();
    this.root.clear();
  }
}
