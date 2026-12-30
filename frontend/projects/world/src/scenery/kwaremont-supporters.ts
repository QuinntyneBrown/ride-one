import {
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Object3D,
  PlaneGeometry,
  SphereGeometry,
  Vector3,
} from 'three/webgpu';
import { canvasTexture } from './world-kit';
import type { Course } from './course';

// Keep a space in the first row at each sign. These fans stand on the
// verge, set back from the rails on the same slope as the rest of the crowd.
const fans = [
  [13438, 1],
  [13570, -1],
  [13584, 1],
  [13654, -1],
  [13994, 1],
  [14128, 1],
  [14138, -1],
  [14235, 1],
  [14529, -1],
  [14657, -1],
  [14663, 1],
  [14687, -1],
  [14712, 1],
  [14843, 1],
] as const;

export function holdsSign(station: number, side: number) {
  for (const [at, lane] of fans) {
    if (lane === side && Math.abs(at - station) < 1.05) return true;
  }
  return false;
}

function placard(chant: string, yellow: boolean) {
  const ink = yellow ? '#272638' : '#8e2727';
  const board = canvasTexture(384, 176, (ctx) => {
    ctx.fillStyle = yellow ? '#ffda42' : '#fff1d3';
    ctx.fillRect(0, 0, 384, 176);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 6;
    ctx.strokeRect(9, 9, 366, 158);
    ctx.translate(192, 88);
    ctx.rotate(yellow ? -0.037 : 0.04);
    ctx.fillStyle = ink;
    ctx.font = 'italic 900 102px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(chant, 0, -4, 332);
    ctx.beginPath();
    ctx.moveTo(-141, 52);
    ctx.quadraticCurveTo(0, 39, 141, 55);
    ctx.stroke();
  });
  const sign = new InstancedMesh(
    new PlaneGeometry(1.1, 0.51),
    new MeshBasicMaterial({ map: board, side: DoubleSide }),
    fans.length,
  );
  sign.frustumCulled = false;
  return sign;
}

const shoulders = 1.42;
const halfArm = 0.351;
const skin = [0xbd7655, 0xe6b396, 0x93583f, 0xd49a80];
const coats = [0x294667, 0x38806e, 0xb63728, 0x394558];
const navy = 0x252b36;
const wool = 0xffcb32;
const up = new Vector3(0, 1, 0);

/** One batch for jackets, heads and arms. Each placard follows its two grips. */
export class KwaremontSupporters {
  readonly root = new Group();
  private readonly parts = new InstancedMesh(
    new SphereGeometry(0.5, 9, 6),
    new MeshLambertMaterial(),
    36 * fans.length,
  );
  private readonly boards = [placard('HUP!', true), placard('ALLEZ!', false)];
  private readonly fan = new Object3D();
  private readonly part = new Object3D();
  private readonly ink = new Color();
  private readonly delta = new Vector3();
  private readonly seat = { x: 0, y: 0, z: 0, heading: 0, pitch: 0 };

  constructor(private readonly course: Course) {
    // Most starts are outside the village. Allocate the colour attribute
    // before the first render, even when no fans are in range.
    this.parts.setColorAt(0, this.ink);
    this.parts.count = 0;
    this.parts.frustumCulled = false;
    this.root.add(this.parts, ...this.boards);
  }

  private shape(
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    depth: number,
    tint: number,
    axis?: Vector3,
  ) {
    const part = this.part;
    part.position.set(x, y, z);
    part.scale.set(width, height, depth);
    if (axis) part.quaternion.setFromUnitVectors(up, axis);
    else part.quaternion.identity();
    part.updateMatrix();
    part.matrix.premultiply(this.fan.matrix);
    const index = this.parts.count++;
    this.parts.setMatrixAt(index, part.matrix);
    this.parts.setColorAt(index, this.ink.setHex(tint));
  }

  private sleeve(
    x: number,
    y: number,
    z: number,
    endX: number,
    endY: number,
    endZ: number,
    diameter: number,
    jacket: number,
  ) {
    const segment = this.delta.set(endX - x, endY - y, endZ - z);
    this.shape(
      (endX + x) * 0.5,
      (endY + y) * 0.5,
      (endZ + z) * 0.5,
      diameter,
      segment.length() + 0.12,
      diameter,
      jacket,
      segment.normalize(),
    );
  }

  private arm(side: number, lift: number, tilt: number, jacket: number, face: number) {
    // Equal-length sleeves meet at the intersection of two spheres. Bend
    // outward in the plane of the board, keeping the wrist at its lower edge.
    const shoulder = 0.216 * side;
    const handX = side * 0.399 * Math.cos(tilt) + 0.207 * Math.sin(tilt);
    const handY = lift - 0.207 * Math.cos(tilt) + side * 0.399 * Math.sin(tilt);
    const dx = handX - shoulder;
    const dy = handY - shoulders;
    const reach = Math.hypot(dx, dy);
    const bend = Math.sqrt(Math.max(0, halfArm ** 2 - (reach ** 2 + 0.18 ** 2) / 4));
    const elbowX = (shoulder + handX) * 0.5 + (side * dy * bend) / reach;
    const elbowY = (shoulders + handY) * 0.5 - (side * dx * bend) / reach;
    this.sleeve(shoulder, shoulders, 0, elbowX, elbowY, 0.09, 0.16, jacket);
    this.shape(elbowX, elbowY, 0.09, 0.14, 0.14, 0.14, jacket);
    this.sleeve(elbowX, elbowY, 0.09, handX, handY, 0.18, 0.135, jacket);
    this.shape(handX, handY, 0.18, 0.098, 0.146, 0.101, face);
  }

  update(metres: number, time: number) {
    this.parts.count = 0;
    for (const mesh of this.boards) mesh.count = 0;
    let first: number | null = null;
    for (let i = 0; i < fans.length; i++) {
      const [at, side] = fans[i]!;
      if (at < metres - 9 || at > metres + 118) continue;
      const place = this.course.place(at, side * 4.05, this.seat);
      this.fan.position.set(place.x, place.y - 0.24, place.z);
      this.fan.rotation.set(0, place.heading - side * 0.5, 0);
      this.fan.updateMatrix();
      const face = skin[i % skin.length]!;
      const jacket = coats[(i + 1) % coats.length]!;
      const wave = time * (2.5 + (i % 3) * 0.22) + i * 1.37;
      const lift = 2.1 + 0.13 * Math.sin(wave);
      const tilt = 0.055 * Math.cos(wave * 0.81);
      this.shape(0, 1.15, 0, 0.54, 0.82, 0.37, jacket);
      this.shape(0, 1.62, 0.038, 0.223, 0.285, 0.222, face);
      this.shape(0, 1.633, 0.15, 0.057, 0.06, 0.05, face);
      this.shape(0, 1.717, 0, 0.253, 0.166, 0.252, navy);
      this.shape(0, 1.694, 0, 0.259, 0.049, 0.259, wool);
      this.shape(0, 1.481, 0.033, 0.37, 0.134, 0.34, wool);
      for (const edge of [-1, 1]) {
        this.shape(edge * 0.127, 0.527, 0, 0.188, 1.013, 0.21, navy);
        this.shape(edge * 0.127, 0.061, 0.05, 0.157, 0.137, 0.3, 0x171616);
        this.shape(edge * 0.046, 1.651, 0.139, 0.023, 0.018, 0.014, navy);
        this.arm(edge, lift, tilt, jacket, face);
      }
      const board = this.boards[(i + Math.floor(i / 4)) % 2]!;
      this.part.position.set(0, lift, 0.18);
      this.part.scale.setScalar(1);
      this.part.rotation.set(0, 0, tilt);
      this.part.updateMatrix();
      this.part.matrix.premultiply(this.fan.matrix);
      board.setMatrixAt(board.count++, this.part.matrix);
      if (first === null && at >= metres) first = this.part.matrix.elements[13];
    }
    for (const board of this.boards) board.instanceMatrix.needsUpdate = board.count > 0;
    this.parts.instanceMatrix.needsUpdate = this.parts.count > 0;
    if (this.parts.instanceColor) this.parts.instanceColor.needsUpdate = true;
    return first;
  }

  dispose() {
    for (const board of this.boards) {
      board.material.map?.dispose();
      board.material.dispose();
      board.geometry.dispose();
      board.dispose();
    }
    this.parts.geometry.dispose();
    this.parts.material.dispose();
    this.parts.dispose();
    this.root.clear();
  }
}
