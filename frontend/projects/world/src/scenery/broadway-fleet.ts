import {
  BoxGeometry,
  Color,
  SphereGeometry,
  CylinderGeometry,
  DoubleSide,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  PlaneGeometry,
  type BufferGeometry,
  type Group,
  type Material,
} from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTexture, tintGeometry } from './world-kit';

export const PARADE_SPEED = 2.2;
const RADIUS = 0.51;

/** Chassis and deck share the line joining the contact heights of the two outer axles. */
export function onAxles(
  vehicle: Group,
  heightAt: (ahead: number) => number,
  ahead: number,
  x: number,
  front: number,
  rear: number,
) {
  const a = heightAt(ahead - front);
  const b = heightAt(ahead - rear);
  const slope = (a - b) / (rear - front);
  vehicle.rotation.x = Math.atan(slope);
  vehicle.position.set(x, a + front * slope + 0.004, -ahead);
  return slope;
}

/** One instanced draw per fleet, including the asymmetric hub markings. */
export class ParadeWheels {
  readonly mesh: InstancedMesh;
  private readonly turn = new Matrix4();
  private readonly local = new Matrix4();
  private readonly matrix = new Matrix4();
  constructor(capacity: number, material: Material) {
    const parts: BufferGeometry[] = [];
    function disc(width: number, radius: number, color: number) {
      const rim = new CylinderGeometry(radius, radius, width, 20);
      rim.rotateZ(Math.PI / 2);
      parts.push(tintGeometry(rim, color));
    }
    disc(0.31, RADIUS, 0x1e2025);
    disc(0.337, 0.317, 0x9ca7ae);
    disc(0.35, 0.225, 0x465260);
    disc(0.393, 0.139, 0xe3e0d3);
    for (let i = 0; i < 6; i++) {
      const spoke = new BoxGeometry(0.36, 0.125, 0.053);
      spoke.translate(0, 0.193, 0);
      spoke.rotateX((i * Math.PI) / 3);
      parts.push(tintGeometry(spoke, i === 0 ? 0xffab47 : 0xe3dac5));
    }
    this.mesh = new InstancedMesh(mergeGeometries(parts), material, capacity);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    for (const part of parts) part.dispose();
  }
  start(time: number) {
    this.mesh.count = 0;
    this.turn.makeRotationX((-PARADE_SPEED * time) / RADIUS);
  }
  fit(vehicle: Group, axles: readonly number[], track: number) {
    vehicle.updateMatrix();
    for (const z of axles)
      for (let side = -1; side <= 1; side += 2) {
        this.local.copy(this.turn).setPosition(side * track, RADIUS, z);
        this.matrix.multiplyMatrices(vehicle.matrix, this.local);
        this.mesh.setMatrixAt(this.mesh.count++, this.matrix);
      }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  angleAt(index: number) {
    const a = this.mesh.instanceMatrix.array;
    const base = index * 16;
    return Math.atan2(a[base + 6]!, a[base + 5]!);
  }
}

/** Displace cross-sections of the cloth, pinning both vertices on the hoist. */
export class StreetFlag {
  private readonly cloth = new PlaneGeometry(3.1, 1.87, 18, 1);
  private readonly pattern = canvasTexture(384, 224, (g) => {
    g.fillStyle = '#11457f';
    g.fillRect(0, 0, 128, 224);
    g.fillStyle = '#fff8e6';
    g.fillRect(128, 0, 128, 224);
    g.fillStyle = '#ed7728';
    g.fillRect(256, 0, 128, 224);
    g.strokeStyle = '#174887';
    g.lineWidth = 5;
    g.beginPath();
    g.arc(192, 112, 41, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = '#174887';
    g.font = 'bold 34px sans-serif';
    g.textAlign = 'center';
    g.fillText('NY', 192, 124);
  });
  private readonly fabric = new MeshLambertMaterial({ map: this.pattern, side: DoubleSide });
  readonly mesh = new Mesh(this.cloth, this.fabric);
  constructor(private readonly pennant = false) {
    if (pennant) {
      const g = (this.pattern.image as HTMLCanvasElement).getContext('2d');
      if (g) {
        g.fillStyle = '#194886';
        g.fillRect(0, 0, 384, 224);
        g.fillStyle = '#f98428';
        g.fillRect(0, 0, 384, 46);
        g.fillRect(0, 178, 384, 46);
        g.fillStyle = '#fff1d1';
        g.textAlign = 'center';
        g.font = 'bold 88px sans-serif';
        g.fillText('NY', 110, 143);
      }
    }
    this.cloth.translate(1.55, 0, 0);
    this.mesh.frustumCulled = false;
  }
  wave(time: number) {
    const p = this.cloth.getAttribute('position');
    for (let i = 0; i < 19; i++) {
      const u = i / 18;
      const bend = u * (0.33 * Math.sin(7 * u - time * 3.7) + 0.07 * Math.sin(16 * u - 5.6 * time));
      const fall = u * (0.13 * Math.cos(6 * u - 3 * time) - 0.23);
      const halfHeight = this.pennant ? 0.935 - 0.81 * u : 0.935;
      p.setY(i, halfHeight + fall);
      p.setY(i + 19, -halfHeight + fall);
      p.setZ(i, bend);
      p.setZ(i + 19, bend * 0.84);
    }
    p.needsUpdate = true;
    this.cloth.computeVertexNormals();
    return p.getZ(18);
  }
  dispose() {
    this.cloth.dispose();
    this.fabric.dispose();
    this.pattern.dispose();
  }
}

/** Original spectators facing the crowds. Arm matrices pivot about each elbow. */
export class ParadeGuests {
  private readonly uniform: InstancedMesh;
  private readonly people: InstancedMesh;
  private readonly arms: InstancedMesh;
  private readonly body = new Matrix4();
  private readonly joint = new Matrix4();
  private readonly raised = new Matrix4();
  private readonly colour = new Color();
  private readonly skins = [0x643b2d, 0xc88758, 0x764b33, 0xdb9b7e, 0x9e6645, 0xe9b68c];
  private readonly tops = [0x355ba2, 0xe77929, 0xffedd1, 0x426395, 0xfe963a];
  constructor(
    group: Group,
    capacity: number,
    material: Material,
    disposables: { dispose(): void }[],
    private readonly seated = false,
  ) {
    const parts: BufferGeometry[] = [];
    function oval(
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      colour = 0xffffff,
    ) {
      const shape = new SphereGeometry(1, 7, 5);
      shape.scale(w, h, d);
      shape.translate(x, y, z);
      parts.push(tintGeometry(shape, colour));
    }
    function batch() {
      const geometry = mergeGeometries(parts);
      const mesh = new InstancedMesh(geometry, material, capacity);
      mesh.frustumCulled = false;
      mesh.count = 0;
      // Allocate instance colours before the renderer warms up the material.
      mesh.setColorAt(0, new Color(0xffffff));
      group.add(mesh);
      disposables.push(geometry);
      for (const part of parts) part.dispose();
      parts.length = 0;
      return mesh;
    }
    const vest = new CylinderGeometry(0.23, 0.169, 0.55, 8);
    vest.scale(1, 1, 0.75).translate(0, 0.3, 0);
    parts.push(tintGeometry(vest, 0xffffff));
    for (const side of [-1, 1]) {
      oval(side * 0.105, -0.034, 0, 0.11, 0.166, 0.134, 0x515975);
      if (seated) {
        oval(side * 0.116, -0.078, -0.157, 0.097, 0.102, 0.225, 0x444d64);
        oval(side * 0.123, -0.287, -0.336, 0.067, 0.189, 0.071, 0x525964);
        oval(side * 0.123, -0.447, -0.381, 0.089, 0.065, 0.134);
      } else {
        oval(side * 0.113, -0.315, 0, 0.098, 0.327, 0.105, 0x444d64);
        oval(side * 0.123, -0.656, 0, 0.071, 0.259, 0.074, 0x525964);
        oval(side * 0.123, -0.844, -0.051, 0.089, 0.065, 0.157);
      }
      oval(side * 0.225, 0.487, 0, 0.081, 0.119, 0.114);
    }
    oval(0, 0.92, 0, 0.144, 0.073, 0.146);
    oval(0, 0.893, -0.112, 0.144, 0.019, 0.123);
    this.uniform = batch();
    oval(0, 0.775, -0.023, 0.132, 0.163, 0.137);
    oval(0, 0.618, 0, 0.088, 0.1, 0.079);
    oval(0, 0.773, -0.151, 0.033, 0.051, 0.038);
    oval(-0.266, 0.362, -0.011, 0.072, 0.153, 0.075);
    oval(-0.264, 0.134, -0.09, 0.061, 0.174, 0.065);
    oval(-0.262, -0.033, -0.11, 0.066, 0.086, 0.049);
    oval(0.315, 0.547, 0, 0.151, 0.071, 0.07);
    this.people = batch();
    oval(0, 0.157, 0, 0.061, 0.174, 0.058);
    oval(0, 0.352, 0, 0.066, 0.1, 0.038);
    this.arms = batch();
  }
  clear() {
    this.uniform.count = this.people.count = this.arms.count = 0;
  }
  put(
    index: number,
    vehicle: Group,
    x: number,
    height: number,
    z: number,
    yaw: number,
    wave: number,
  ) {
    this.joint.makeRotationY(yaw).setPosition(x, height + (this.seated ? 0.509 : 0.905), z);
    this.body.multiplyMatrices(vehicle.matrix, this.joint);
    const skin = this.skins[index % this.skins.length]!;
    const slot = this.people.count++;
    this.people.setMatrixAt(slot, this.body);
    this.people.setColorAt(slot, this.colour.setHex(skin));
    this.uniform.setMatrixAt(this.uniform.count, this.body);
    this.uniform.setColorAt(
      this.uniform.count++,
      this.colour.setHex(this.tops[index % this.tops.length]!),
    );
    this.joint.makeRotationZ(wave).setPosition(0.437, 0.548, 0);
    this.raised.multiplyMatrices(this.body, this.joint);
    this.arms.setMatrixAt(this.arms.count, this.raised);
    this.arms.setColorAt(this.arms.count++, this.colour.setHex(skin));
  }
  get lastWave() {
    return this.arms.instanceMatrix.array[(this.arms.count - 1) * 16 + 1]!;
  }
  submit() {
    for (const m of [this.people, this.uniform, this.arms]) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }
}
