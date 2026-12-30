import {
  BoxGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  SphereGeometry,
  MeshBasicMaterial,
  PlaneGeometry,
} from 'three/webgpu';
import { canvasTexture } from './world-kit';

export class StreetBlade {
  readonly mesh: Mesh;
  private readonly plane = new PlaneGeometry(3.06, 0.69);
  private readonly material: MeshBasicMaterial;
  constructor(text: string, honorary = false) {
    const map = canvasTexture(512, 112, (g) => {
      g.fillStyle = honorary ? '#12458b' : '#191e25';
      g.fillRect(0, 0, 512, 112);
      g.strokeStyle = honorary ? '#ef7e26' : '#eee5d8';
      g.lineWidth = 4;
      g.strokeRect(5, 5, 502, 102);
      g.fillStyle = '#f2ece2';
      g.font = 'bold 72px sans-serif';
      g.textAlign = 'center';
      g.fillText(text, 256, 80, 469);
    });
    this.material = new MeshBasicMaterial({ map });
    this.mesh = new Mesh(this.plane, this.material);
  }
  dispose() {
    this.material.map?.dispose();
    this.material.dispose();
    this.plane.dispose();
  }
}

export class ChurchClock {
  readonly root = new Group();
  private readonly dial = new PlaneGeometry(4.72, 4.72);
  private readonly pigment = new MeshBasicMaterial({
    map: canvasTexture(384, 384, (g) => {
      g.translate(192, 192);
      g.fillStyle = '#684839';
      g.rotate(Math.PI / 4);
      g.fillRect(-134, -134, 268, 268);
      g.rotate(-Math.PI / 4);
      g.strokeStyle = '#eac785';
      g.lineWidth = 8;
      g.beginPath();
      g.arc(0, 0, 136, 0, Math.PI * 2);
      g.fillStyle = '#172328';
      g.fill();
      g.stroke();
      g.fillStyle = '#ffda84';
      for (let i = 0; i < 60; i++) {
        if (i % 5) g.fillRect(-1.5, -128, 3, 5);
        else g.fillRect(-4.5, -128, 9, 23);
        g.rotate(Math.PI / 30);
      }
    }),
    alphaTest: 0.6,
  });
  private readonly gold = new MeshBasicMaterial({ color: 0xffcf63 });
  private readonly longHand = new BoxGeometry(0.086, 1.61, 0.064);
  private readonly shortHand = new BoxGeometry(0.129, 1.18, 0.083);
  private readonly minute = new Mesh(this.longHand, this.gold);
  private readonly hour = new Mesh(this.shortHand, this.gold);
  constructor() {
    this.longHand.translate(0, 0.568, 0.076);
    this.shortHand.translate(0, 0.41, 0.15);
    this.root.add(new Mesh(this.dial, this.pigment), this.minute, this.hour);
    this.root.rotation.y = Math.PI / 2 - 0.88;
  }
  move(time: number) {
    // Ten past ten on the morning of the parade. The hands follow elapsed class time.
    this.minute.rotation.z = -Math.PI * 2 * (1 / 6 + time / 3600);
    this.hour.rotation.z = -Math.PI * 2 * ((10 + 1 / 6) / 12 + time / 43200);
    return this.minute.rotation.z;
  }
  dispose() {
    this.longHand.dispose();
    this.shortHand.dispose();
    this.dial.dispose();
    this.gold.dispose();
    this.pigment.map?.dispose();
    this.pigment.dispose();
  }
}

const JETS = 16;
const DROPS = 19;

/** Two rings of parabolic jets, landing inside the lower basin in a single draw. */
export class ParkFountain {
  private readonly matrix = new Matrix4();
  private readonly geometry = new SphereGeometry(0.052, 5, 4);
  private readonly water = new MeshBasicMaterial({ color: 0xc5f8ff });
  readonly mesh = new InstancedMesh(this.geometry, this.water, JETS * DROPS);
  private readonly streams = Array.from({ length: JETS }, (_, j) => {
    const bearing = (j * Math.PI * 2) / JETS;
    const height = j % 2 ? 3.22 : 5.11;
    const speed = j % 2 ? 3.47 : 3.91;
    const seconds = (speed + Math.sqrt(speed * speed + 19.62 * (height - 1.19))) / 9.81;
    return {
      height,
      speed,
      seconds,
      radius: j % 2 ? 2.34 : 1.06,
      dx: Math.sin(bearing),
      dz: Math.cos(bearing),
    };
  });
  constructor() {
    // All droplets remain within the fixed footprint of the basin. Visibility is
    // gated by the approach instead of recalculating the bounding sphere per frame.
    this.mesh.frustumCulled = false;
  }
  step(time: number) {
    for (let j = 0; j < JETS; j++) {
      const { height, speed, seconds, radius, dx, dz } = this.streams[j]!;
      for (let k = 0; k < DROPS; k++) {
        const u = (time / seconds + k / DROPS + j * 0.231) % 1;
        const t = u * seconds;
        const distance = radius + (4.38 - radius) * u;
        const y = height + t * (speed - 4.905 * t);
        const size = 0.93 + 0.42 * u;
        this.matrix.makeScale(size, 1.69 * size, size);
        this.matrix.setPosition(dx * distance, y, dz * distance);
        this.mesh.setMatrixAt(j * DROPS + k, this.matrix);
      }
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    return this.mesh.instanceMatrix.array[13]!;
  }
  dispose() {
    this.geometry.dispose();
    this.water.dispose();
    this.mesh.dispose();
  }
}
