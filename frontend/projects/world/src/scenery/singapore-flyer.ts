import { Group, Mesh, MeshBasicMaterial, TorusGeometry } from 'three/webgpu';
import { BayParts } from './bayfront-parts';

const capsules = 28;
const radius = 39;
const pitch = (2 * Math.PI) / capsules;

/** Two turning rims and a truss carry the wheel. A cabin's centre follows
 * each pin while its floor remains level underneath the suspension. */
export class SingaporeFlyer {
  readonly root = new Group();
  private readonly rim = new Group();
  private readonly ring = new TorusGeometry(radius, 0.207, 5, capsules * 4);
  private readonly edge = new MeshBasicMaterial({ color: 0xffcce8, fog: false });
  private readonly steel = new BayParts(7 * capsules + 3);
  private readonly cabins = new BayParts(capsules * 7);
  private readonly ends = new BayParts(capsules * 2, true);

  constructor() {
    const truss = this.steel;
    for (let side = -1; side <= 1; side += 2) {
      const tube = new Mesh(this.ring, this.edge);
      tube.position.z = side * 1.48;
      this.rim.add(tube);
      for (let i = 0; i < capsules; i++) {
        const a = i * pitch,
          c = Math.cos(a),
          s = Math.sin(a);
        truss.beam(
          c * 1.8,
          s * 1.8,
          side * 2.65,
          c * radius,
          s * radius,
          side * 1.48,
          0.085,
          0xdae0ff,
        );
        truss.beam(
          c * 1.76,
          s * 1.76,
          side * 2.57,
          Math.cos(a + pitch * 0.5) * radius,
          Math.sin(a + pitch * 0.5) * radius,
          side * 1.48,
          0.069,
          0x93b6f1,
        );
        truss.beam(
          c * radius,
          s * radius,
          side * 1.47,
          Math.cos(a + pitch * 0.5) * radius,
          Math.sin(a + pitch * 0.5) * radius,
          -side * 1.47,
          0.164,
          0xff8dbd,
        );
      }
    }
    for (let i = 0; i < capsules; i++) {
      const x = radius * Math.cos(i * pitch),
        y = radius * Math.sin(i * pitch);
      truss.beam(x, y, -2.04, x, y, 2.04, 0.33, 0xbce8fe);
    }
    truss.beam(0, 0, -5.06, 0, 0, 5.06, 2.18, 0xa3c5ff);
    truss.box(0, 0, 5.19, 2.52, 2.54, 0.83, 0xfffeee);
    truss.end();
    this.rim.add(truss.mesh);
    this.root.add(this.rim, this.cabins.mesh, this.ends.mesh);
  }

  update(time: number) {
    const rotation = (time * Math.PI) / 720;
    this.rim.rotation.z = rotation;
    let first = 0;
    this.cabins.begin();
    this.ends.begin();
    for (let i = 0; i < capsules; i++) {
      const a = i * pitch + rotation;
      const x = radius * Math.cos(a),
        y = radius * Math.sin(a);
      const glow = i % 7 === 0 ? 0xfead70 : 0xadfbff;
      this.cabins.box(x, y, 0, 2.74, 1.69, 4.32, 0x7099ce);
      this.cabins.box(x, y + 0.865, 0, 2.82, 0.22, 4.51, 0xe9f5fe);
      this.cabins.box(x, y - 0.82, 0, 2.82, 0.31, 4.64, glow);
      for (let side = -1; side <= 1; side += 2) {
        this.ends.box(x, y, side * 2.19, 2.6, 1.64, 1.36, 0x4870af);
        this.cabins.box(x + side * 0.62, y, 2.83, 0.083, 1.46, 0.095, glow);
        this.cabins.box(x, y + side * 0.48, 2.81, 2.23, 0.129, 0.18, glow);
      }
      if (i === 0) first = y;
    }
    this.cabins.end();
    this.ends.end();
    return first;
  }

  dispose() {
    this.root.clear();
    this.rim.clear();
    this.ring.dispose();
    this.edge.dispose();
    this.steel.dispose();
    this.cabins.dispose();
    this.ends.dispose();
  }
}
