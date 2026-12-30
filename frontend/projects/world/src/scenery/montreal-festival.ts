import { roadView } from './road-view';
import { positionWorld, sin, uniform, vec3, vertexColor } from 'three/tsl';
import {
  CylinderGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  SphereGeometry,
  Quaternion,
  Color,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  MeshLambertMaterial,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  Vector3,
} from 'three/webgpu';
import type { Course, CoursePlace } from './course';
const point = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
// Distance in metres, look angle relative to the rider (+left), eye lift,
// height at the 14 m sightline and camera setback in metres.
const stops = [
  [80, 39, 0.13, 1.14, 5.04],
  [1760, -43, 1.27, 1.12, 6.2],
  [3310, -46, 1.28, 2.62, 6.98],
  [4890, -3, 0.44, 2.72, 6.35],
  [6770, 24, 0.54, 1.39, 5.75],
  [9120, 59, 0.91, 1.86, 6.52],
] as const;

// Only the nearby band is drawn. Keep each instrument's fixed parts at the
// beginning of the instance buffer and rewrite just the moving tail on a beat.
class Players {
  readonly root = new Group();
  private readonly rods = new InstancedMesh(
    new CylinderGeometry(1, 1, 1, 9),
    new MeshLambertMaterial({ emissive: 0x362432 }),
    420,
  );
  private readonly joints = new InstancedMesh(
    new SphereGeometry(1, 10, 7),
    new MeshLambertMaterial({ emissive: 0x362432 }),
    190,
  );
  private readonly direction = new Vector3();
  private readonly up = new Vector3(0, 1, 0);
  private readonly scale = new Vector3();
  private readonly rotation = new Quaternion();
  private readonly pos = new Vector3();
  private readonly matrix = new Matrix4();
  private readonly tint = new Color();
  private fixedRods = 0;
  private fixedJoints = 0;
  constructor() {
    for (const batch of [this.rods, this.joints]) {
      batch.count = 0;
      // The group is distance-culled, and gestures can leave the initial pose's box.
      batch.frustumCulled = false;
      this.root.add(batch);
    }
  }
  private add(batch: InstancedMesh, colour: number) {
    batch.setMatrixAt(batch.count, this.matrix.compose(this.pos, this.rotation, this.scale));
    batch.setColorAt(batch.count, this.tint.setHex(colour));
    batch.count++;
  }
  rod(
    x: number,
    y: number,
    z: number,
    endX: number,
    endY: number,
    endZ: number,
    r: number,
    colour: number,
  ) {
    this.direction.set(endX - x, endY - y, endZ - z);
    this.pos.set((x + endX) / 2, (y + endY) / 2, (z + endZ) / 2);
    this.scale.set(r, this.direction.length(), r);
    this.rotation.setFromUnitVectors(this.up, this.direction.normalize());
    this.add(this.rods, colour);
  }
  oval(x: number, y: number, z: number, rx: number, ry: number, rz: number, colour: number) {
    this.pos.set(x, y, z);
    this.scale.set(rx, ry, rz);
    this.rotation.identity();
    this.add(this.joints, colour);
  }
  player(x: number, z: number, skin: number, shirt: number, hat: number) {
    // The soles stay planted under the hips, one foot slightly forward.
    for (let side = -1; side <= 1; side += 2) {
      const foot = x + side * 0.155;
      this.oval(foot, 0.067, z + 0.057 + side * 0.068, 0.088, 0.066, 0.15, 0x212032);
      this.rod(foot, 0.109, z + side * 0.068, x + 0.104 * side, 0.87, z, 0.089, 0x302942);
      this.oval(x + 0.212 * side, 1.365, z, 0.105, 0.115, 0.114, shirt);
    }
    this.oval(x, 0.866, z, 0.23, 0.16, 0.148, 0x302942);
    this.rod(x, 0.88, z, x, 1.29, z, 0.211, shirt);
    this.oval(x, 1.28, z, 0.259, 0.204, 0.145, shirt);
    this.rod(x, 1.33, z, x, 1.56, z, 0.08, skin);
    this.oval(x, 1.625, z + 0.024, 0.128, 0.169, 0.127, skin);
    this.oval(x, 1.692, z - 0.039, 0.147, 0.148, 0.129, 0x28192e);
    this.oval(x, 1.608, z + 0.143, 0.032, 0.043, 0.04, skin);
    if (hat) {
      this.rod(x, 1.725, z, x, 1.751, z, 0.205, hat);
      this.rod(x, 1.75, z, x, 1.848, z, 0.139, hat);
    }
    for (let side = -1; side <= 1; side += 2) {
      this.oval(x + 0.057 * side, 1.669, z + 0.143, 0.041, 0.031, 0.018, 0x201933);
      this.oval(x + 0.123 * side, 1.63, z, 0.027, 0.041, 0.028, skin);
    }
  }
  arm(
    x: number,
    z: number,
    skin: number,
    shirt: number,
    side: number,
    elbowX: number,
    elbowY: number,
    elbowZ: number,
    handX: number,
    handY: number,
    handZ: number,
  ) {
    this.rod(x + 0.206 * side, 1.37, z, x + elbowX, elbowY, z + elbowZ, 0.077, shirt);
    this.rod(x + elbowX, elbowY, z + elbowZ, x + handX, handY, z + handZ, 0.056, skin);
    this.oval(x + handX, handY, z + handZ, 0.063, 0.068, 0.068, skin);
  }
  bell(x: number, y: number, z: number, r: number) {
    for (let j = 1; j <= 7; j++) {
      this.rod(
        x,
        y,
        z + j * r * 0.17,
        x,
        y,
        z + (j + 1) * r * 0.17,
        r * (0.226 + 0.0158 * j * j),
        j % 3 === 0 ? 0xe4a642 : brass,
      );
    }
    this.rod(x, y, z + 1.35 * r, x, y, z + 1.39 * r, 0.897 * r, 0x8d4c23);
    this.rod(x, y, z + 1.39 * r, x, y, z + 1.41 * r, 0.547 * r, 0x482539);
  }
  freeze() {
    this.fixedJoints = this.joints.count;
    this.fixedRods = this.rods.count;
  }
  start() {
    this.joints.count = this.fixedJoints;
    this.rods.count = this.fixedRods;
  }
  submit() {
    for (const batch of [this.rods, this.joints]) {
      batch.instanceMatrix.needsUpdate = true;
      if (batch.instanceColor) batch.instanceColor.needsUpdate = true;
    }
  }
  dispose() {
    for (const batch of [this.rods, this.joints]) {
      batch.geometry.dispose();
      batch.material.dispose();
      batch.dispose();
    }
  }
}

const brass = 0xffda53;
const white = 0xffefd9;
const cocoa = 0x955139;
const honey = 0xe5a070;
const red = 0xe73159;
const blue = 0x2489b5;

function streetPlayers() {
  const players = new Players();
  players.player(0.69, 0, honey, blue, white);
  // Sousaphone hoop, inflected neck, three pistons and a broad flared bell.
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12,
      b = ((i + 1) * Math.PI) / 12;
    players.rod(
      0.69 + 0.49 * Math.sin(a),
      1.38 + 0.59 * Math.cos(a),
      0.13 * Math.sin(a),
      0.69 + 0.49 * Math.sin(b),
      1.38 + 0.59 * Math.cos(b),
      0.13 * Math.sin(b),
      0.056,
      brass,
    );
  }
  players.rod(0.967, 1.869, 0, 1.12, 2.265, 0, 0.107, brass);
  players.bell(1.12, 2.265, -0.058, 0.365);
  players.rod(0.74, 1.59, 0.151, 0.96, 1.35, 0.304, 0.024, brass);
  for (let i = 0; i < 3; i++)
    players.rod(0.68 + 0.069 * i, 1.067, 0.352, 0.68 + 0.069 * i, 1.43, 0.352, 0.021, brass);
  players.arm(0.69, 0, honey, blue, -1, -0.3, 1.18, 0.13, -0.07, 1.32, 0.34);
  players.arm(0.69, 0, honey, blue, 1, 0.36, 1.12, 0.15, 0.13, 1.34, 0.36);
  // The trombone's bell and inner tubes stay against the player's shoulder.
  players.player(-0.65, 0, cocoa, red, 0x26253e);
  players.arm(-0.65, 0, cocoa, red, 1, 0.295, 1.19, 0.12, 0.068, 1.51, 0.246);
  players.rod(-0.64, 1.587, 0.147, -0.46, 1.61, 0.54, 0.033, brass);
  players.bell(-0.46, 1.61, 0.516, 0.145);
  for (let j = 0; j < 2; j++)
    players.rod(-0.645, 1.58 - 0.132 * j, 0.161, -0.645, 1.58 - 0.132 * j, 0.67, 0.013, brass);
  players.rod(-0.645, 1.58, 0.226, -0.645, 1.445, 0.226, 0.018, brass);
  players.freeze();
  return players;
}

function playSlide(players: Players, time: number) {
  players.start();
  const stroke = 0.463 + 0.167 * Math.sin(time * 3.31);
  for (let j = 0; j < 2; j++)
    players.rod(
      -0.645,
      1.58 - 0.132 * j,
      stroke,
      -0.645,
      1.58 - 0.132 * j,
      stroke + 0.69,
      0.019,
      brass,
    );
  for (let j = 0; j < 2; j++)
    players.rod(-0.645, 1.58, stroke + j * 0.69, -0.645, 1.448, stroke + j * 0.69, 0.023, brass);
  // Two equal half-arms meet below the line from shoulder to brace.
  const drop = Math.sqrt(0.364 ** 2 - (stroke ** 2 + 0.201 ** 2 + 0.143 ** 2) / 4);
  players.arm(-0.65, 0, cocoa, red, -1, -0.12, 1.441 - drop, stroke / 2, 0.005, 1.513, stroke);
  players.submit();
  return stroke;
}

function stagePlayers() {
  const group = new Players();
  group.player(-3.6, -1, honey, red, 0x412444);
  // Double bass. Neck, bridge, top nut, strings and tuning heads.
  group.oval(-3.01, 0.668, -0.71, 0.348, 0.437, 0.177, 0xa54925);
  group.oval(-3.01, 1.16, -0.71, 0.285, 0.314, 0.154, 0xd77839);
  group.rod(-3.01, 0, -0.71, -3.01, 0.48, -0.71, 0.025, white);
  group.rod(-3.01, 0.63, -0.54, -3.01, 2.09, -0.54, 0.056, 0x351b31);
  group.rod(-3.14, 0.69, -0.505, -2.9, 0.69, -0.505, 0.031, white);
  for (let i = 0; i < 4; i++) {
    const x = -3.04 + i * 0.022;
    group.rod(x, 0.437, -0.476, x, 2, -0.476, 0.005, white);
    group.oval(i % 2 ? -3.12 : -2.9, 1.84 + i * 0.067, -0.54, 0.044, 0.024, 0.023, brass);
  }
  group.arm(-3.6, -1, honey, red, 1, 0.41, 1.49, 0.17, 0.56, 1.676, 0.423);
  group.arm(-3.6, -1, honey, red, -1, -0.01, 1.08, 0.31, 0.337, 0.954, 0.472);
  group.player(0, -1.96, cocoa, 0x708ced, 0x501e54);
  // Kick, snare, toms and ride cymbals, with bright rims that read against the backdrop.
  group.rod(0, 0.43, -1.48, 0, 0.43, -0.99, 0.415, red);
  group.rod(0, 0.43, -1.01, 0, 0.43, -0.951, 0.431, white);
  group.rod(0, 0.43, -0.95, 0, 0.43, -0.939, 0.345, 0x35294e);
  for (let side = -1; side <= 1; side += 2) {
    group.rod(0.35 * side, 0.86, -1.44, 0.35 * side, 1.03, -1.44, 0.255, red);
    group.rod(0.35 * side, 1.03, -1.44, 0.35 * side, 1.06, -1.44, 0.268, white);
    group.rod(0.827 * side, 0, -1.58, 0.827 * side, 1.66, -1.58, 0.025, white);
    group.oval(0.827 * side, 1.61, -1.58, 0.348, 0.034, 0.348, brass);
    group.oval(0.827 * side, 1.655, -1.58, 0.081, 0.031, 0.081, brass);
  }
  group.player(3.14, -1.02, cocoa, 0x119794, brass);
  group.rod(2.83, 0, -0.355, 2.83, 1.524, -0.355, 0.038, 0x382653);
  group.rod(2.83, 1.524, -0.355, 3.14, 1.57, -0.847, 0.034, white);
  group.oval(3.14, 1.57, -0.847, 0.079, 0.079, 0.079, 0x29122c);
  group.arm(3.14, -1.02, cocoa, 0x119794, -1, -0.353, 1.13, 0.23, -0.053, 1.537, 0.197);
  group.freeze();
  return group;
}

interface Beat {
  stickLift: number | null;
  bandBeat: number | null;
  crowdBeat: number | null;
}

function playStage(group: Players, audience: Players, time: number, pose: Beat) {
  audience.start();
  group.start();
  const lift = 0.407 + 0.34 * Math.sin(time * 9.7);
  for (let side = -1; side <= 1; side += 2) {
    const phase = side > 0 ? lift : 0.814 - lift;
    const grip = 1.071 + 0.15 * phase;
    group.arm(0, -1.96, cocoa, 0x708ced, side, 0.39 * side, 1.11, 0.05, 0.351 * side, grip, 0.333);
    group.rod(
      0.351 * side,
      grip,
      -1.627,
      0.35 * side,
      grip + 0.368 * Math.sin(phase - 0.12),
      -1.627 + 0.368 * Math.cos(phase - 0.12),
      0.019,
      white,
    );
  }
  const beat = Math.sin(time * 3.01);
  group.arm(
    3.14,
    -1.02,
    cocoa,
    0x119794,
    1,
    0.496,
    1.42 + 0.18 * beat,
    0.1,
    0.68,
    1.689 + 0.2 * beat,
    0.173,
  );
  const cheer = Math.sin(time * 2.11);
  for (let i = 0; i < 5; i++) {
    const swing = i % 2 ? cheer : -cheer;
    for (let side = -1; side <= 1; side += 2) {
      audience.arm(
        (i - 2) * 0.68,
        5.61,
        i % 2 ? cocoa : honey,
        i % 2 ? blue : red,
        side,
        0.214 * side + swing * 0.11,
        1.66,
        0.044,
        0.303 * side + swing * 0.151,
        1.919,
        0.1,
      );
    }
  }
  group.submit();
  audience.submit();
  pose.stickLift = lift;
  pose.bandBeat = beat;
  pose.crowdBeat = cheer;
}

// Historic fountain programme, compressed to two fans and a central spray.
function nozzles() {
  const result = [];
  for (let side = -1; side <= 1; side += 2) {
    let local = 0;
    for (const [row, n] of [10, 11, 12, 13, 13, 14, 14, 14, 12].entries()) {
      for (let j = 0; j < n; j++) {
        result.push({
          x: (j - (n - 1) / 2) * 1.024,
          z: side * (3.18 + 1.36 * row),
          white: local % 3 === 0,
          boost: false,
        });
        local++;
      }
    }
  }
  result.push({ x: 0, z: 0, white: true, boost: true });
  for (let i = 0; i < 8; i++) {
    const t = (i * Math.PI) / 4;
    result.push({ x: 1.96 * Math.cos(t), z: 1.96 * Math.sin(t), white: true, boost: true });
  }
  return result;
}

class Fountain {
  readonly root = new Group();
  private readonly outlets = nozzles();
  private readonly columns = new InstancedMesh(
    new CylinderGeometry(0.86, 0.63, 1, 7, 1, true),
    new MeshBasicMaterial({ transparent: true, opacity: 0.82 }),
    this.outlets.length,
  );
  private readonly spray = new InstancedMesh(
    new SphereGeometry(1, 6, 4),
    new MeshBasicMaterial(),
    this.outlets.length * 3,
  );
  private readonly rings = new InstancedMesh(
    new CylinderGeometry(1, 1, 1, 10),
    new MeshBasicMaterial({ transparent: true, opacity: 0.56 }),
    this.outlets.length,
  );
  private readonly transform = new Matrix4();
  constructor() {
    this.root.add(this.columns, this.spray, this.rings);
    for (const batch of [this.columns, this.spray, this.rings]) batch.frustumCulled = false;
    for (const [i, n] of this.outlets.entries()) {
      this.columns.setColorAt(i, new Color(n.white ? 0xaddcf6 : 0xfa3259));
      this.rings.setColorAt(i, new Color(n.white ? 0x92bdd5 : 0xff2752));
      for (let j = 0; j < 3; j++)
        this.spray.setColorAt(3 * i + j, new Color(n.white ? 0xffffff : 0xffcede));
    }
  }
  update(time: number, pose: { jetHeight: number | null; blastHeight: number | null }) {
    for (let i = 0; i < this.outlets.length; i++) {
      const n = this.outlets[i]!;
      const phase = time * 1.946 + n.z * 0.244 + n.x * 0.518;
      const wave = 0.5 + 0.5 * Math.sin(phase);
      const centre = n.x === 0 && n.z === 0;
      const minimum = n.boost ? 1.45 : 0.17;
      const range = n.boost ? (centre ? 8.55 : 5.29) : 2.83;
      const r = n.boost ? 0.208 : 0.073;
      const h = minimum + wave * range;
      this.columns.setMatrixAt(i, this.transform.makeScale(r, h, r).setPosition(n.x, h * 0.5, n.z));
      const pool = r * (2.3 + 1.16 * wave);
      this.rings.setMatrixAt(
        i,
        this.transform.makeScale(pool, 0.012, pool).setPosition(n.x, 0.007, n.z),
      );
      // A drop starts at the height of the crest at release. Once it breaks
      // away it falls freely even if the column rises underneath it.
      const flight = n.boost ? 1.438 : 0.785;
      for (let j = 0; j < 3; j++) {
        const age = (time / flight + i * 0.183 + j / 3) % 1;
        const seconds = age * flight;
        const crest = minimum + range * (0.5 + 0.5 * Math.sin(phase - seconds * 1.946));
        const height = crest - 4.905 * seconds * seconds;
        const dx = Math.cos(j * 2.09 + i) * age;
        const dz = Math.sin(j * 2.09 + i) * age;
        const size = r * (1.09 - age * 0.59) * (height > 0 ? 1 : 0.37);
        this.spray.setMatrixAt(
          3 * i + j,
          this.transform
            .makeScale(size, 1.56 * size, size)
            .setPosition(n.x + dx * r * 3.4, Math.max(height, 0.018), n.z + dz * r * 3.4),
        );
      }
      if (i === 0) pose.jetHeight = h;
      if (centre) pose.blastHeight = h;
    }
    this.columns.instanceMatrix.needsUpdate = true;
    this.spray.instanceMatrix.needsUpdate = true;
    this.rings.instanceMatrix.needsUpdate = true;
  }
  dispose() {
    for (const batch of [this.columns, this.spray, this.rings]) {
      batch.geometry.dispose();
      batch.material.dispose();
      batch.dispose();
    }
  }
}

class Strand {
  readonly root = new Group();
  private readonly silk = new InstancedMesh(
    new CylinderGeometry(0.01, 0.01, 1, 4),
    new MeshLambertMaterial({ color: 0x38304e }),
    18,
  );
  private readonly beads = new InstancedMesh(
    new SphereGeometry(1, 10, 6),
    new MeshLambertMaterial({ emissive: 0x8b345d }),
    19,
  );
  constructor() {
    const matrix = new Matrix4();
    const shades = [0xe13f8f, 0xff93c8, 0xfb74b3];
    for (let i = -9; i <= 9; i++) {
      const x = 1.18 * i,
        h = 1.77 * (i / 9) ** 2,
        r = [0.25, 0.17, 0.219][(i + 9) % 3]!;
      this.beads.setMatrixAt(i + 9, matrix.makeScale(r, r, r).setPosition(x, h - r, 0));
      this.beads.setColorAt(i + 9, new Color(shades[(i + 9) % 3]!));
      if (i === 9) break;
      const dy = 1.77 * ((i + 1) / 9) ** 2 - h;
      matrix.makeRotationZ(-Math.atan2(1.18, dy)).scale(new Vector3(1, Math.hypot(1.18, dy), 1));
      this.silk.setMatrixAt(i + 9, matrix.setPosition(x + 0.59, h + 0.5 * dy, 0));
    }
    this.root.add(this.silk, this.beads);
  }
  dispose() {
    for (const part of [this.silk, this.beads]) {
      part.geometry.dispose();
      part.material.dispose();
      part.dispose();
    }
  }
}

// The dishes rest on the truck's projecting shelf. Let a wisp spread and
// curl as it rises, then pinch it away before the edge of the striped roof.
class Counter {
  readonly steam = new InstancedMesh(
    new SphereGeometry(1, 9, 6),
    new MeshBasicMaterial({
      color: 0xfff1df,
      opacity: 0.083,
      transparent: true,
      depthWrite: false,
    }),
    51,
  );
  private readonly transform = new Matrix4();
  constructor(course: Course) {
    const truck = course.place(6780, -10.66);
    this.steam.position.set(truck.x, truck.y, truck.z);
    this.steam.rotation.y = truck.heading + Math.PI / 2 - 0.485;
    this.steam.frustumCulled = false;
  }
  update(metres: number, time: number) {
    this.steam.visible = Math.abs(metres - 6780) < 90;
    if (!this.steam.visible) return null;
    let rise = 0;
    for (let i = 0; i < this.steam.count; i++) {
      const dish = Math.floor(i / 17);
      const progress = (i / 17 + dish * 0.712 + time * 0.53) % 1;
      const puff = Math.sin(progress * Math.PI);
      const r = (0.042 + 0.114 * progress) * puff;
      const angle = progress * (11.43 - dish) + time * (1.41 + dish * 0.097) + dish * 1.867;
      const x = -0.782 + dish * 0.58 + 0.11 * puff * Math.sin(angle) - 0.163 * progress;
      const y = (0.763 + dish * 0.071) * progress;
      if (i === 0) rise = y;
      this.steam.setMatrixAt(
        i,
        this.transform
          .makeScale(r, 1.36 * r, r)
          .setPosition(x, 1.508 + y, 1.594 + 0.093 * puff * Math.cos(angle)),
      );
    }
    this.steam.instanceMatrix.needsUpdate = true;
    return rise;
  }
  dispose() {
    this.steam.geometry.dispose();
    this.steam.material.dispose();
    this.steam.dispose();
  }
}

class GateClock {
  readonly tower = new Group();
  private readonly hand = new Mesh(
    new CylinderGeometry(0.043, 0.078, 0.967, 7).translate(0, 0.339, 0),
    new MeshBasicMaterial({ color: 0xd71726 }),
  );
  constructor(course: Course) {
    // Local depth is reversed from the Roddick gate frame in the bake.
    const site = course.place(9132, -18);
    this.tower.position.set(site.x, site.y, site.z);
    this.tower.rotation.y = site.heading + Math.PI / 2 - 0.49;
    this.hand.position.set(-8.03, 7.226, -6.734);
    this.tower.add(this.hand);
  }
  update(metres: number, time: number) {
    this.tower.visible = Math.abs(metres - 9132) < 138;
    if (!this.tower.visible) return null;
    this.hand.rotation.z = (-time * Math.PI) / 30;
    return this.hand.rotation.z;
  }
  dispose() {
    this.hand.geometry.dispose();
    this.hand.material.dispose();
  }
}

export class MontrealFestival {
  readonly root = new Group();
  private readonly p = point();
  private readonly duo = streetPlayers();
  private readonly band = stagePlayers();
  private readonly audience = new Players();
  // Eight translucent pools of light with their narrow ends at the lighting bar.
  private readonly washes = new InstancedMesh(
    new CylinderGeometry(0.06, 0.91, 10, 12, 1, true),
    new MeshBasicMaterial({ transparent: true, opacity: 0.107, depthWrite: false }),
    8,
  );
  private readonly late = uniform(0);
  readonly materials = {
    FestivalBulbs: new MeshBasicNodeMaterial({ side: DoubleSide }),
    RoyalRidge: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.36, fog: false }),
    MontrealFront: new MeshBasicNodeMaterial({ side: DoubleSide }),
    JazzPrint: new MeshBasicMaterial({ side: DoubleSide }),
    FestAudience: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.44 }),
    JazzBand: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.41 }),
    SummerTrees: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.44 }),
    FestivalAsphalt: new MeshBasicNodeMaterial({ side: DoubleSide }),
  };
  private readonly counter: Counter;
  private readonly clock: GateClock;
  private readonly fountain = new Fountain();
  private readonly strand = new Strand();
  private readonly transform = new Matrix4();
  private readonly shown = {
    slideStroke: null as number | null,
    stickLift: null as number | null,
    bandBeat: null as number | null,
    crowdBeat: null as number | null,
    jetHeight: null as number | null,
    blastHeight: null as number | null,
    strandAngle: null as number | null,
    steamRise: null as number | null,
    clockAngle: null as number | null,
  };
  static async load(course: Course) {
    const result = await Promise.allSettled(
      ['fronts', 'print', 'crowd', 'band', 'plane', 'ridge'].map((n) =>
        new TextureLoader().loadAsync('courses/montreal-' + n + '.webp'),
      ),
    );
    const imgs = result.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : [])),
      fail = result.find((r) => r.status === 'rejected');
    if (fail) {
      for (const img of imgs) img.dispose();
      throw fail.reason;
    }
    return new MontrealFestival(course, imgs);
  }
  private constructor(
    private readonly course: Course,
    private readonly images: Texture[],
  ) {
    const [front, print, crowd, band, tree, ridge] = images as [
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
    ];
    for (const img of images) {
      img.colorSpace = SRGBColorSpace;
      img.flipY = false;
    }
    this.materials.RoyalRidge.map = ridge;
    this.materials.MontrealFront.map = front;
    this.materials.JazzPrint.map = print;
    this.materials.FestAudience.map = crowd;
    this.materials.JazzBand.map = band;
    this.materials.SummerTrees.map = tree;
    const f = this.course.place(85, -9.36, this.p);
    this.duo.root.position.set(f.x, f.y + 0.48, f.z);
    this.duo.root.rotation.y = f.heading + Math.PI / 2 - 0.05;
    this.duo.root.scale.setScalar(1.18);
    for (let i = 0; i < 5; i++)
      this.audience.player((i - 2) * 0.68, 5.61, i % 2 ? cocoa : honey, i % 2 ? blue : red, 0);
    this.audience.freeze();
    this.washes.frustumCulled = false;
    for (let i = 0; i < 8; i++) this.washes.setColorAt(i, new Color(i % 2 ? 0xf06fff : 0x6cd5ff));
    this.root.add(this.duo.root, this.band.root, this.audience.root, this.washes);
    this.materials.FestivalBulbs.colorNode = vertexColor().rgb.mul(this.late.mul(0.72).add(1.38));
    const grain = sin(positionWorld.x.mul(71).add(positionWorld.z.mul(86)))
      .mul(0.037)
      .add(0.96);
    this.materials.FestivalAsphalt.colorNode = vertexColor()
      .rgb.mul(grain)
      .mul(vec3(1, this.late.mul(-0.08).add(1), this.late.mul(0.09).add(1)));
    const court = course.place(3326, 18.4, this.p);
    this.fountain.root.position.set(court.x, court.y + 0.163, court.z);
    this.fountain.root.rotation.y = court.heading;
    const cable = course.place(4896, 0, this.p);
    this.strand.root.position.set(cable.x, cable.y + 5.46, cable.z);
    this.strand.root.rotation.order = 'YXZ';
    this.strand.root.rotation.y = cable.heading;
    this.counter = new Counter(course);
    this.clock = new GateClock(course);
    this.root.add(this.fountain.root, this.strand.root, this.counter.steam, this.clock.tower);
  }
  update(metres: number, time: number) {
    this.late.value = metres / 9695;
    this.shown.steamRise = this.counter.update(metres, time);
    this.shown.clockAngle = this.clock.update(metres, time);
    this.duo.root.visible = Math.abs(metres - 85) < 150;
    this.shown.slideStroke = this.duo.root.visible ? playSlide(this.duo, time) : null;
    const main = metres < 4000;
    const station = main ? 1776 : 6816;
    const onStage = Math.abs(metres - station) < 200;
    const band = this.band.root;
    const audience = this.audience.root;
    band.visible = audience.visible = onStage;
    this.washes.visible = main && onStage;
    this.shown.stickLift = this.shown.bandBeat = this.shown.crowdBeat = null;
    if (onStage) {
      // Axes and elevations match the baked aprons in tools/blender/montreal.py.
      const stage = this.course.place(station, main ? 22 : 18.4, this.p);
      const angle = stage.heading + Math.PI / 2 - (main ? 2.46 : 2.373);
      band.position.set(stage.x, stage.y + (main ? 1.74 : 1.4), stage.z);
      band.rotation.y = angle;
      band.scale.setScalar(main ? 1.55 : 1.17);
      audience.position.set(stage.x, stage.y + 0.065, stage.z);
      audience.rotation.y = angle;
      playStage(this.band, this.audience, time, this.shown);
      if (main) {
        this.washes.position.copy(band.position);
        this.washes.rotation.y = angle;
        for (let i = 0; i < 8; i++) {
          const x = (i - 3.5) * 1.96;
          const swing = 0.312 * Math.sin(i * 0.932 + time * 1.67) + x * 0.043;
          this.transform
            .makeRotationZ(swing)
            .setPosition(x + 5 * Math.sin(swing), 8.31 - 5 * Math.cos(swing), -4.31);
          this.washes.setMatrixAt(i, this.transform);
        }
        this.washes.instanceMatrix.needsUpdate = true;
      }
    }
    this.fountain.root.visible = Math.abs(metres - 3326) < 210;
    this.shown.jetHeight = this.shown.blastHeight = null;
    if (this.fountain.root.visible) this.fountain.update(time, this.shown);
    // Rotate about the line through both ends. Moving the sagging centre
    // lets the cable swing without ever pulling a support off the poles.
    const cable = this.strand.root;
    cable.visible = Math.abs(metres - 4896) < 140;
    this.shown.strandAngle = null;
    if (cable.visible) {
      const angle = 0.18 * Math.sin(time * 1.684);
      cable.rotation.x = angle;
      cable.position.y = this.course.place(4896, 0, this.p).y + 7.23 - 1.77 * Math.cos(angle);
      const pivot = this.p,
        forward = 1.77 * Math.sin(angle);
      cable.position.x = pivot.x - forward * Math.sin(pivot.heading);
      cable.position.z = pivot.z - forward * Math.cos(pivot.heading);
      this.shown.strandAngle = angle;
    }
  }
  sightline(metres: number, camera: Vector3, ahead: CoursePlace) {
    // A fixed point directly over the street reverses its bearing as we pass
    // underneath. Follow the rider's heading instead and ease the angle back.
    const stop = stops.find(([at]) => Math.abs(at - metres) < 78);
    if (!stop) return;
    const [at, turn, lift, rise, back] = stop;
    const blend = 1 - Math.abs(at - metres) / 78;
    const rider = this.course.place(metres, 0, this.p);
    const angle = (turn * Math.PI) / 180;
    const h = rider.heading + angle;
    const grade = Math.tan(rider.pitch) * Math.cos(angle);
    roadView(
      camera,
      ahead,
      rider,
      rider.x - 16 * Math.sin(h),
      rider.z - 16 * Math.cos(h),
      blend * blend * (3 - 2 * blend),
      lift - back * grade,
      rise + 14 * grade,
      back,
    );
  }
  report() {
    return this.shown;
  }
  dispose() {
    this.root.clear();
    this.duo.dispose();
    this.band.dispose();
    this.audience.dispose();
    this.washes.geometry.dispose();
    this.washes.material.dispose();
    this.washes.dispose();

    this.fountain.dispose();
    this.strand.dispose();
    this.counter.dispose();
    this.clock.dispose();
    for (const item of [...Object.values(this.materials), ...this.images]) item.dispose();
  }
}
