import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Object3D,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three/webgpu';
import type { Course, CoursePlace } from './course';

const gold = 0xffb92f,
  white = 0xffefde,
  ink = 0x211528,
  violet = 0x7a2ec4;
const skins = [0x834026, 0xa75e3e, 0x542f26, 0xca885a, 0x733921];
const up = new Vector3(0, 1, 0);

/** Two groups share the same stage kit. Each player faces back along the
 * road, so the audience and instrument bells can be seen on approach. */
export class StCharlesPlayers extends Group {
  private readonly cloth = new MeshLambertMaterial();
  private readonly light = new MeshBasicMaterial();
  private readonly clothParts = new InstancedMesh(new SphereGeometry(1, 9, 7), this.cloth, 232);
  private readonly bars = new InstancedMesh(new CylinderGeometry(1, 1, 1, 8), this.cloth, 288);
  private readonly loops = new InstancedMesh(new TorusGeometry(1, 0.135, 6, 20), this.cloth, 12);
  private readonly horns = new InstancedMesh(
    new CylinderGeometry(1, 0.21, 1, 16, 1, true),
    this.cloth,
    16,
  );
  private readonly lamps = new InstancedMesh(new BoxGeometry(), this.light, 12);
  private readonly glow = new InstancedMesh(new SphereGeometry(1, 7, 6), this.light, 36);
  private readonly batches = [
    this.clothParts,
    this.bars,
    this.loops,
    this.horns,
    this.lamps,
    this.glow,
  ];
  private readonly base = new Object3D();
  private readonly pose = new Object3D();
  private readonly transform = new Matrix4();
  private readonly vector = new Vector3();
  private readonly color = new Color();
  private readonly place: CoursePlace = { x: 0, y: 0, z: 0, heading: 0, pitch: 0 };
  readonly drawn = {
    marchStride: null as number | null,
    stickAngle: null as number | null,
    danceReach: null as number | null,
    flameHeight: null as number | null,
  };
  constructor() {
    super();
    for (const batch of this.batches) {
      batch.frustumCulled = false;
      // The renderer precompiles all materials before the ride. Allocate the
      // instance colour attribute now so the uniform and instrument palette
      // is present even when the first frame is outside the performance.
      batch.setColorAt(0, this.color);
      batch.count = 0;
      this.add(batch);
    }
  }

  private put(batch: InstancedMesh, tint: number) {
    this.pose.updateMatrix();
    this.transform.multiplyMatrices(this.base.matrix, this.pose.matrix);
    batch.setMatrixAt(batch.count, this.transform);
    batch.setColorAt(batch.count++, this.color.setHex(tint));
  }
  private oval(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
    tint: number,
    bright = false,
  ) {
    this.pose.position.set(x, y, z);
    this.pose.rotation.set(0, 0, 0);
    this.pose.scale.set(w, h, l);
    this.put(bright ? this.glow : this.clothParts, tint);
  }
  private rod(
    x: number,
    y: number,
    z: number,
    X: number,
    Y: number,
    Z: number,
    r: number,
    tint: number,
    horn = false,
  ) {
    this.vector.set(X - x, Y - y, Z - z);
    this.pose.position.set((X + x) / 2, (Y + y) / 2, (Z + z) / 2);
    this.pose.scale.set(r, this.vector.length(), r);
    this.pose.quaternion.setFromUnitVectors(up, this.vector.normalize());
    this.put(horn ? this.horns : this.bars, tint);
  }
  private step(side: number, phase: number, hip: number, height: number, trouser: number) {
    // A planted heel stays down through the support half of the stride.
    // The other foot lifts and the knee bends forward between hip and ankle.
    const rise = Math.max(0, side * Math.cos(phase));
    const foot = side * 0.264 * Math.sin(phase);
    const ankle = 0.095 + height * rise * rise;
    const span = Math.hypot(hip - ankle, foot);
    const bend = Math.sqrt(Math.max(0, 0.425 ** 2 - 0.25 * span * span)) / span;
    const knee = (hip + ankle) / 2 + foot * bend;
    const forward = foot / 2 + (hip - ankle) * bend;
    const x = side * 0.108;
    this.rod(x, hip, 0, x, knee, forward, 0.103, trouser);
    this.rod(x, knee, forward, x, ankle, foot, 0.081, trouser);
    this.rod(x, ankle + 0.052, foot, x, ankle + 0.103, foot, 0.085, gold);
    this.oval(x, ankle - 0.026, foot + 0.054, 0.087, 0.069, 0.16, ink);
    return knee;
  }
  private uniform(i: number, beat: number, tint: number, cap: boolean) {
    const skin = skins[i % skins.length]!;
    const chest = 1.25 + 0.025 * Math.cos(beat * 2);
    this.oval(0, chest - 0.11, 0, 0.227, 0.355, 0.148, tint);
    this.rod(0, chest - 0.354, 0, 0, chest - 0.29, 0, 0.202, gold);
    this.rod(-0.18, chest + 0.136, 0.133, 0.16, chest - 0.29, 0.142, 0.036, cap ? gold : white);
    this.oval(0, chest + 0.321, 0, 0.139, 0.179, 0.148, skin);
    this.oval(0, chest + 0.411, -0.034, 0.155, 0.136, 0.149, ink);
    for (const side of [-1, 1]) {
      this.oval(0.054 * side, chest + 0.333, 0.135, 0.017, 0.012, 0.011, ink);
      this.oval(side * 0.189, chest + 0.12, 0, 0.091, 0.051, 0.135, cap ? gold : tint);
    }
    this.oval(0, chest + 0.259, 0.136, 0.044, 0.012, 0.012, 0xe19a79);
    if (cap) {
      this.rod(0, chest + 0.455, 0, 0, chest + 0.71, 0, 0.17, tint);
      this.rod(0, chest + 0.456, 0, 0, chest + 0.504, 0, 0.182, gold);
      this.oval(0, chest + 0.456, 0.132, 0.165, 0.027, 0.116, ink);
      this.oval(0.025 * Math.sin(beat), chest + 0.86, 0.028, 0.085, 0.254, 0.091, white);
    }
    return chest;
  }
  private band(i: number, t: number) {
    const beat = t * 5.45;
    const major = i === 0,
      brass = i > 6;
    const chest = this.uniform(i, beat, major ? white : violet, true);
    for (const side of [-1, 1]) {
      const knee = this.step(side, beat, chest - 0.374, major ? 0.41 : 0.199, violet);
      if (major && side === 1) this.drawn.marchStride = knee;
      const x = side * 0.22;
      const tip = Math.sin(beat * 2 + (side * Math.PI) / 2);
      const hand =
        chest + (major ? side * 0.278 * Math.sin(beat) : brass ? 0.018 : -0.11 + 0.057 * tip);
      this.rod(x, chest + 0.105, 0, side * 0.3, chest - 0.102, 0.045, 0.074, violet);
      this.rod(side * 0.3, chest - 0.102, 0.045, x, hand, 0.314, 0.064, violet);
      this.oval(x, hand, 0.314, 0.061, 0.074, 0.071, white);
      if (major && side === 1) {
        const end = hand + 0.56;
        this.rod(0.2, hand - 0.41, 0.276, 0.26, end, 0.351, 0.021, white);
        this.oval(0.26, end, 0.351, 0.082, 0.089, 0.082, gold);
      }
      if (!major && !brass) {
        const angle = tip * 0.45;
        this.rod(
          x,
          hand,
          0.31,
          side * 0.044,
          hand + 0.236 * Math.sin(angle),
          0.31 + 0.24 * Math.cos(angle),
          0.015,
          white,
        );
        if (i === 1 && side === 1) this.drawn.stickAngle = angle;
      }
    }
    if (major) return;
    if (!brass) {
      this.rod(0, chest - 0.436, 0.426, 0, chest - 0.222, 0.426, 0.24, ink);
      for (const y of [chest - 0.445, chest - 0.232])
        this.rod(0, y, 0.426, 0, y + 0.029, 0.426, 0.25, white);
      for (let j = 0; j < 8; j++) {
        const x = 0.239 * Math.cos(j * 0.7854),
          z = 0.426 + 0.239 * Math.sin(j * 0.7854);
        this.rod(x, chest - 0.432, z, x, chest - 0.217, z, 0.012, gold);
      }
    } else {
      this.pose.position.set(0, chest, -0.09);
      this.pose.rotation.set(0, 0.25, 0);
      this.pose.scale.setScalar(0.439);
      this.put(this.loops, gold);
      this.rod(0.343, chest, 0.078, 0.34, chest + 0.746, 0.08, 0.058, gold);
      this.rod(0.34, chest + 0.706, 0.08, 0.34, chest + 0.835, 0.48, 0.323, gold, true);
      this.oval(0.34, chest + 0.824, 0.466, 0.307, 0.302, 0.048, 0x90410b);
      this.oval(0.34, chest + 0.83, 0.491, 0.127, 0.133, 0.031, 0x4d230d);
      this.pose.position.set(0.34, chest + 0.835, 0.491);
      this.pose.rotation.set(-0.15, 0, 0);
      this.pose.scale.set(0.326, 0.326, 0.105);
      this.put(this.loops, 0xffde7e);
      this.rod(0.34, chest + 0.11, 0.28, 0.068, chest + 0.293, 0.183, 0.024, gold);
    }
  }
  private flambeaux(i: number, t: number) {
    const beat = t * 4.9 + i * 0.45,
      dancer = i % 2 === 1;
    const tint = dancer ? 0x009eaa : white;
    const chest = this.uniform(i, beat, tint, false);
    const sway = 0.187 * Math.sin(beat * 0.51);
    for (const side of [-1, 1]) {
      this.step(side, beat, chest - 0.374, dancer ? 0.273 : 0.129, dancer ? 0x472574 : ink);
      const hand = dancer ? chest + 0.286 + 0.318 * side * Math.sin(beat) : chest + side * 0.21;
      const reach = dancer ? side * (0.362 + 0.197 * Math.cos(beat)) : sway;
      this.rod(side * 0.191, chest + 0.119, 0, side * 0.335, chest + 0.022, 0.123, 0.069, tint);
      this.rod(
        side * 0.335,
        chest + 0.022,
        0.123,
        reach,
        hand,
        0.285,
        0.059,
        skins[i % skins.length]!,
      );
      this.oval(reach, hand, 0.285, 0.069, 0.073, 0.055, gold);
      if (i === 1 && side === 1) this.drawn.danceReach = hand;
    }
    if (dancer) {
      this.oval(0, chest + 0.413, 0.027, 0.161, 0.069, 0.14, gold);
      for (let j = -2; j <= 2; j++) {
        const x = j * 0.061;
        this.rod(
          0,
          chest + 0.411,
          0.034,
          x * 1.75,
          chest + 0.81 - 0.071 * Math.abs(j),
          0,
          0.042,
          j % 2 ? tint : violet,
        );
        this.oval(
          x + 0.055 * Math.cos(beat),
          chest - 0.38,
          0.124,
          0.057,
          0.114,
          0.116,
          j % 2 ? tint : gold,
        );
      }
      return;
    }
    const top = chest + 1.062;
    this.rod(sway, 0.51, 0.285, sway, top, 0.285, 0.032, ink);
    this.pose.rotation.set(0, 0, 0);
    this.pose.position.set(sway, top, 0.22);
    this.pose.scale.set(0.891, 0.45, 0.063);
    this.put(this.lamps, 0x98552c);
    // The backplate catches the same pulse as the central flame.
    const flicker = 0.048 * Math.sin(t * 15 + i) + 0.024 * Math.sin(t * 23 + i);
    this.pose.position.z += 0.04;
    this.pose.scale.set(0.836, 0.27 + flicker, 0.018);
    this.put(this.lamps, 0xff8d21);
    for (let j = -1; j <= 1; j++) {
      const x = sway + j * 0.296;
      const high = 0.224 + 0.048 * Math.sin(t * 15 + j + i) + 0.024 * Math.sin(t * 23 + i);
      if (i === 0 && j === 0) this.drawn.flameHeight = high;
      this.rod(x, top - 0.165, 0.371, x, top + 0.03, 0.371, 0.065, 0xa6641c);
      this.oval(x, top + 0.134, 0.381, 0.094, high, 0.074, 0xff7020, true);
      this.oval(x, top + 0.081, 0.417, 0.069, 0.77 * high, 0.069, 0xffec94, true);
    }
  }
  update(course: Course, metres: number, time: number) {
    const music = Math.abs(metres - 3180) < 195;
    this.visible = music || Math.abs(metres - 6240) < 195;
    this.drawn.danceReach =
      this.drawn.flameHeight =
      this.drawn.marchStride =
      this.drawn.stickAngle =
        null;
    for (const batch of this.batches) batch.count = 0;
    if (!this.visible) return;
    const t = music ? 3180 : 6240;
    const sweep = Math.sin(time * 0.34) * 2.18;
    for (let i = 0; i < (music ? 13 : 12); i++) {
      const row = music ? Math.floor((i + 1) / 2) : Math.floor(i / 2);
      const lane = music && !i ? -5.71 : (music ? i + 1 : i) % 2 ? -6.61 : -4.81;
      const p = course.place(t + 5.4 + row * 2.28 - sweep, lane, this.place);
      this.base.position.set(p.x, p.y, p.z);
      this.base.rotation.set(p.pitch, p.heading + 0.21, 0, 'YXZ');
      this.base.updateMatrix();
      this.oval(0, 0.013, 0.084, 0.287, 0.009, 0.428, 0x2f2538);
      if (music) this.band(i, time);
      else this.flambeaux(i, time);
    }
    for (const batch of this.batches) {
      batch.instanceMatrix.needsUpdate = true;
      if (batch.instanceColor) batch.instanceColor.needsUpdate = true;
    }
  }
  release() {
    for (const batch of this.batches) {
      batch.geometry.dispose();
      batch.dispose();
    }
    this.clear();
    this.cloth.dispose();
    this.light.dispose();
  }
}
