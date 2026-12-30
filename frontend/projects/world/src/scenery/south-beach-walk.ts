import {
  BoxGeometry,
  CircleGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  SphereGeometry,
  Vector3,
  type BufferGeometry,
  type Object3D,
} from 'three/webgpu';
import type { Course, CoursePlace } from './course';

const navy = 0x233a52;
const shell = 0xffe9cb;
const coral = 0xf45764;
const teal = 0x317c81;
const gold = 0xffc159;
const fur = 0xb8794b;
const up = new Vector3(0, 1, 0);

interface Limb {
  side: number;
  thigh: Mesh;
  knee: Mesh;
  shin: Mesh;
  ankle: Group;
  arm: Mesh;
  forearm: Mesh;
  hand: Mesh;
}

/** The near walk is 2.7 m wide. Keep separate lanes for the longer skating stride
 * and the dog. The outer beach access crosses the dune fence beyond both of them. */
export class BeachWalk {
  readonly root = new Group();
  private readonly box = new BoxGeometry();
  private readonly ball = new SphereGeometry(1, 9, 7);
  private readonly tube = new CylinderGeometry(1, 1, 1, 8);
  private readonly footprint = new CircleGeometry(1, 16);
  private readonly shade = new MeshBasicMaterial({
    color: 0x4d2731,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  private readonly palette = new Map<number, MeshLambertMaterial>();
  private readonly point: CoursePlace = { x: 0, y: 0, z: 0, heading: 0, pitch: 0 };
  private readonly axis = new Vector3();
  private readonly cleaner = this.figure(teal, 0x9f6648, false);
  private readonly broom = new Group();
  private readonly skater = this.figure(coral, 0x945a42, true);
  private readonly walker = this.figure(0x76a0d1, 0xb78060, false);
  private readonly dog = new Group();
  private readonly leash = this.rod(this.walker.body, 0x753739, 0.013);
  private readonly paws: { leg: Mesh; toe: Mesh; x: number; z: number; phase: number }[] = [];
  readonly poses = {
    broomAngle: null as number | null,
    skaterKnee: null as number | null,
    pushAnkle: null as number | null,
    walkerWrist: null as number | null,
    dogPaw: null as number | null,
  };

  constructor(private readonly course: Course) {
    this.root.add(this.cleaner.body, this.skater.body, this.walker.body);
    this.cleaner.body.add(this.broom);
    this.locate(this.cleaner.body, 1346.2, -7.08);
    this.cleaner.body.rotation.y += Math.PI + 0.33;
    this.part(this.broom, this.tube, 0xc28f51, 0, -0.23, 0, 0.024, 1.66, 0.024);
    this.part(this.broom, this.box, 0x824836, 0, -1.04, 0, 0.46, 0.085, 0.17);
    for (let i = -3; i <= 3; i++)
      this.part(this.broom, this.box, 0xcb9a51, 0.056 * i, -1.129, 0, 0.05, 0.13, 0.151);

    this.walker.body.add(this.dog);
    this.contact(this.dog, 0.184, 0.47);
    this.part(this.dog, this.ball, fur, 0, 0.41, 0, 0.175, 0.192, 0.39);
    this.part(this.dog, this.ball, shell, 0, 0.427, -0.228, 0.17, 0.212, 0.18);
    this.part(this.dog, this.ball, coral, 0, 0.542, -0.26, 0.17, 0.069, 0.145);
    this.part(this.dog, this.ball, fur, 0, 0.647, -0.326, 0.158, 0.154, 0.166);
    this.part(this.dog, this.ball, shell, 0, 0.581, -0.48, 0.101, 0.072, 0.104);
    this.part(this.dog, this.ball, navy, 0, 0.603, -0.56, 0.052, 0.036, 0.04);
    this.part(this.dog, this.ball, fur, 0, 0.61, 0.39, 0.047, 0.23, 0.048).rotation.x = 0.57;
    for (const s of [-1, 1]) {
      this.part(this.dog, this.ball, 0x724435, s * 0.142, 0.62, -0.29, 0.059, 0.16, 0.092);
      this.part(this.dog, this.ball, navy, s * 0.089, 0.673, -0.46, 0.018, 0.02, 0.023);
      for (const end of [-1, 1]) {
        const x = s * 0.115,
          z = end * 0.231;
        this.paws.push({
          x,
          z,
          leg: this.rod(this.dog, fur, 0.046),
          toe: this.part(this.dog, this.ball, shell, x, 0.047, z, 0.055, 0.048, 0.082),
          phase: s * end,
        });
      }
    }
    this.update(0, 0);
  }

  private part(
    parent: Object3D,
    geometry: BufferGeometry,
    tint: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    let material = this.palette.get(tint);
    if (!material) {
      material = new MeshLambertMaterial({ color: tint, emissive: tint, emissiveIntensity: 0.305 });
      this.palette.set(tint, material);
    }
    const part = new Mesh(geometry, material);
    part.position.set(x, y, z);
    part.scale.set(w, h, d);
    parent.add(part);
    return part;
  }

  private rod(parent: Object3D, tint: number, radius: number) {
    return this.part(parent, this.tube, tint, 0, 0, 0, radius, 1, radius);
  }

  private span(mesh: Mesh, x: number, y: number, z: number, a: number, b: number, c: number) {
    mesh.position.set((x + a) / 2, (y + b) / 2, (z + c) / 2);
    this.axis.set(a - x, b - y, c - z);
    mesh.scale.y = this.axis.length();
    mesh.quaternion.setFromUnitVectors(up, this.axis.normalize());
  }

  private contact(parent: Group, width: number, depth: number) {
    const shadow = new Mesh(this.footprint, this.shade);
    shadow.position.y = 0.019;
    shadow.scale.set(width, depth, 1);
    shadow.rotation.x = -Math.PI / 2;
    parent.add(shadow);
  }

  private figure(shirt: number, skin: number, skating: boolean) {
    const body = new Group();
    const limbs: Limb[] = [];
    this.contact(body, skating ? 0.406 : 0.289, 0.44);
    const lean = skating ? 0.157 : 0;
    this.part(body, this.ball, shirt, 0, 1.22, -lean, 0.248, 0.354, 0.16).rotation.x = skating
      ? -0.48
      : 0;
    this.part(body, this.ball, navy, 0, 0.928, 0, 0.24, 0.139, 0.169);
    this.part(body, this.tube, skin, 0, 1.51, -2 * lean, 0.084, 0.19, 0.085);
    this.part(body, this.ball, skin, 0, 1.69, -2 * lean, 0.139, 0.18, 0.138);
    this.part(
      body,
      this.ball,
      skating ? gold : 0x503337,
      0,
      1.78,
      0.014 - 2 * lean,
      0.158,
      0.117,
      0.159,
    );
    this.part(
      body,
      this.ball,
      skating ? navy : shirt,
      0,
      1.737,
      -0.121 - 2 * lean,
      0.153,
      0.031,
      0.101,
    );
    this.part(body, this.ball, navy, 0, 1.691, -0.12 - 2 * lean, 0.129, 0.045, 0.031);
    for (const side of [-1, 1]) {
      const ankle = new Group();
      body.add(ankle);
      if (skating) {
        this.part(ankle, this.box, navy, 0, 0.008, -0.058, 0.147, 0.168, 0.318);
        this.part(ankle, this.box, shell, 0, -0.087, -0.058, 0.085, 0.052, 0.392);
        for (let i = 0; i < 4; i++) {
          this.part(
            ankle,
            this.tube,
            coral,
            0,
            -0.144,
            0.092 - i * 0.104,
            0.05,
            0.062,
            0.05,
          ).rotation.z = Math.PI / 2;
        }
      } else {
        this.part(ankle, this.ball, shell, 0, 0, -0.06, 0.097, 0.078, 0.172);
        this.part(ankle, this.box, navy, 0, -0.053, -0.06, 0.161, 0.053, 0.262);
      }
      limbs.push({
        side,
        ankle,
        thigh: this.rod(body, navy, 0.099),
        knee: this.part(body, this.ball, skating ? navy : skin, 0, 0, 0, 0.084, 0.091, 0.085),
        shin: this.rod(body, skin, 0.07),
        arm: this.rod(body, shirt, 0.073),
        forearm: this.rod(body, skin, 0.058),
        hand: this.part(body, this.ball, skating ? navy : skin, 0, 0, 0, 0.065, 0.084, 0.062),
      });
    }
    return { body, limbs };
  }

  /** Two equal links with the knee in front. Solve to the boot so all the wheels on
   * the support leg stay on the pavement while the other ankle pushes sideways. */
  private step(limb: Limb, x: number, y: number, z: number) {
    const hip = limb.side * 0.123;
    const dy = 0.922 - y;
    const bend =
      Math.sqrt(Math.max(0, 0.437 ** 2 - (dy * dy + z * z + (x - hip) ** 2) * 0.25)) /
      Math.hypot(dy, z);
    const k = limb.knee.position;
    k.set((hip + x) * 0.5, y + dy * 0.5 - z * bend, z * 0.5 - dy * bend);
    limb.ankle.position.set(x, y, z);
    this.span(limb.thigh, hip, 0.922, 0, k.x, k.y, k.z);
    this.span(limb.shin, k.x, k.y, k.z, x, y, z);
  }

  private reach(
    limb: Limb,
    shoulder: number,
    elbowX: number,
    elbowY: number,
    elbowZ: number,
    x: number,
    y: number,
    z: number,
  ) {
    this.span(limb.arm, limb.side * 0.19, 1.427, shoulder, elbowX, elbowY, elbowZ);
    this.span(limb.forearm, elbowX, elbowY, elbowZ, x, y, z);
    limb.hand.position.set(x, y, z);
  }

  private locate(group: Group, d: number, lane: number) {
    const p = this.course.place(d, lane, this.point);
    group.position.set(p.x, p.y + 0.147, p.z);
    group.rotation.y = p.heading;
  }

  private sweep(time: number) {
    const angle = 0.085 + 0.49 * Math.sin(2.35 * time);
    this.broom.rotation.z = angle;
    this.broom.position.set(0.03, 0.058 + 1.127 * Math.cos(angle), -0.307);
    for (const limb of this.cleaner.limbs) {
      const s = limb.side;
      this.step(limb, 0.195 * s, 0.08, -0.071 * s);
      const grip = s * 0.149;
      this.reach(
        limb,
        0,
        0.272 * s,
        1.138,
        -0.076,
        0.03 - grip * Math.sin(angle),
        this.broom.position.y + grip * Math.cos(angle),
        -0.307,
      );
    }
  }

  private skate(time: number) {
    const { body, limbs } = this.skater;
    const turn = 0.298 * time;
    this.locate(body, 4020.5 + 6.58 * Math.cos(turn), 6.232 + 0.087 * Math.sin(turn));
    body.rotation.y += Math.atan2(-0.175 * Math.cos(turn), -Math.sin(turn));
    for (const limb of limbs) {
      const s = limb.side;
      const glide = 0.5 + s * 0.5 * Math.sin(time * 3.35);
      const lift = Math.max(0, s * Math.cos(time * 3.35));
      const x = s * (0.073 + 0.381 * glide);
      this.step(limb, x, 0.194 + 0.12 * lift, 0.258 * glide - 0.109);
      limb.ankle.rotation.y = -s * 0.344 * glide;
      this.reach(
        limb,
        -0.233,
        0.347 * s,
        1.24,
        -0.31 + 0.426 * glide,
        0.442 * s,
        1.034,
        -0.548 + 0.86 * glide,
      );
    }
  }

  private walk(time: number) {
    const { body, limbs } = this.walker;
    const turn = time * 0.246;
    const stride = 17.4 * Math.cos(turn);
    const yaw = Math.atan2(0.168 * Math.cos(turn), -Math.sin(turn));
    this.locate(body, 4020.36 + 6.6 * Math.cos(turn), 7.583 - 0.085 * Math.sin(turn));
    body.rotation.y += yaw;
    for (const limb of limbs) {
      const s = limb.side;
      const reach = 0.295 * s * Math.sin(stride);
      this.step(limb, 0.115 * s, 0.08 + 0.133 * Math.max(0, s * Math.cos(stride)), reach);
      // A short swing next to the lead, the other arm swings freely.
      const swing = s < 0 ? reach : reach * 0.32;
      this.reach(limb, 0, 0.28 * s, 1.174, -swing * 0.52, 0.301 * s, 0.935, -0.157 - swing);
    }
    // Trace a slightly shorter inside path through the turn, so even the dog stays
    // on the promenade. The lead runs from the moving wrist to the actual collar.
    const forward = 6.6 * (Math.cos(turn + 0.19) - Math.cos(turn));
    const right = -0.464;
    const x = right * Math.cos(yaw) + forward * Math.sin(yaw);
    const z = right * Math.sin(yaw) - forward * Math.cos(yaw);
    this.dog.position.set(x, 0.022 * Math.abs(Math.sin(1.74 * stride)), z);
    const wrist = limbs[1]!.hand.position;
    this.span(this.leash, wrist.x, wrist.y, wrist.z, x, this.dog.position.y + 0.542, z - 0.26);
    for (const { leg, toe, x, z, phase } of this.paws) {
      const y = 0.047 + 0.075 * Math.max(0, phase * Math.cos(1.74 * stride));
      const paw = z + 0.177 * phase * Math.sin(1.74 * stride);
      toe.position.set(x, y, paw);
      this.span(leg, x, 0.391, z, x, y, paw);
    }
  }

  update(metres: number, time: number) {
    const cafe = Math.abs(metres - 1346.2) < 112;
    const park = Math.abs(metres - 4021) < 121;
    this.cleaner.body.visible = cafe;
    this.walker.body.visible = this.skater.body.visible = park;
    if (cafe) this.sweep(time);
    if (park) {
      this.skate(time);
      this.walk(time);
    }
    this.poses.broomAngle = cafe ? this.broom.rotation.z : null;
    this.poses.skaterKnee = park ? this.skater.limbs[0]!.knee.position.z : null;
    this.poses.pushAnkle = park ? this.skater.limbs[0]!.ankle.position.x : null;
    this.poses.walkerWrist = park ? this.walker.limbs[0]!.hand.position.z : null;
    this.poses.dogPaw = park ? this.paws[0]!.toe.position.z : null;
  }

  dispose() {
    this.root.clear();
    this.footprint.dispose();
    this.shade.dispose();
    this.tube.dispose();
    this.box.dispose();
    this.ball.dispose();
    for (const material of this.palette.values()) material.dispose();
    this.palette.clear();
  }
}
