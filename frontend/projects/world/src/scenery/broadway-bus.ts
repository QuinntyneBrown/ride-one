import {
  BoxGeometry,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
} from 'three/webgpu';
import { canvasTexture, loopMetres, wrapFade, tintGeometry } from './world-kit';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { onAxles, PARADE_SPEED, ParadeGuests, ParadeWheels } from './broadway-fleet';

const AXLES = [-3.93, 2.5, 4] as const;
// In a 320 m repeat the left trailers sit at -38 m and +122 m.
// The two open decks follow the same parade pace in the gap.
const COACHES = [-13, 61] as const;
const LENGTH = 320;
const BEHIND = 26;
const ROWS = 9;
const SEAT = 1.21;

/** Two open-top buses, reusing all geometry and the same passenger buffers. */
export class BroadwayBus {
  readonly root = new Group();
  private readonly resources: { dispose(): void }[] = [];
  private readonly coat = new MeshLambertMaterial({ vertexColors: true, emissive: 0x18151a });
  private readonly wheels = new ParadeWheels(2 * AXLES.length * COACHES.length, this.coat);
  private readonly guests = new ParadeGuests(
    this.root,
    2 * ROWS * COACHES.length,
    this.coat,
    this.resources,
    true,
  );
  private readonly fleet = COACHES.map(() => new Group());
  private readonly lettering = canvasTexture(1024, 144, (g) => {
    g.fillStyle = '#173e81';
    g.fillRect(0, 0, 1024, 144);
    g.fillStyle = '#f58228';
    g.fillRect(0, 5, 1024, 8);
    g.fillStyle = '#fff0d1';
    g.textAlign = 'center';
    g.font = 'bold 74px sans-serif';
    g.fillText('NEW YORK CHAMPIONS', 512, 101, 940);
  });
  private readonly backdrop = new MeshBasicMaterial({ map: this.lettering });
  private readonly flank = new PlaneGeometry(10.8, 0.79);
  station: number | null = null;
  wave: number | null = null;
  constructor() {
    const body = coach();
    this.resources.push(
      this.coat,
      body,
      this.lettering,
      this.backdrop,
      this.flank,
      this.wheels.mesh.geometry,
    );
    this.root.add(this.wheels.mesh, ...this.fleet);
    for (const vehicle of this.fleet) {
      const frame = new Mesh(body, this.coat);
      frame.castShadow = true;
      vehicle.add(frame);
      for (const side of [-1, 1]) {
        const panel = new Mesh(this.flank, this.backdrop);
        panel.position.set(side * 1.27, 1.19, 0.04);
        panel.rotation.y = (side * Math.PI) / 2;
        vehicle.add(panel);
      }
    }
    this.root.traverse((object) => {
      if (object instanceof InstancedMesh) this.resources.push(object);
    });
  }
  update(metres: number, time: number, heightAt: (d: number) => number) {
    this.wheels.start(time);
    this.guests.clear();
    this.station = null;
    this.wave = null;
    let nearest = Infinity;
    for (let i = 0; i < COACHES.length; i++) {
      const vehicle = this.fleet[i]!;
      const ahead = loopMetres(COACHES[i]! + BEHIND + time * PARADE_SPEED, metres, LENGTH, BEHIND);
      const amount = wrapFade(ahead, -Infinity, LENGTH - BEHIND, 29);
      vehicle.visible = ahead > -19 && amount > 0;
      if (!vehicle.visible) continue;
      onAxles(vehicle, heightAt, ahead, -5.75, AXLES[0], AXLES[2]);
      vehicle.scale.setScalar(amount);
      this.wheels.fit(vehicle, AXLES, 1.161);
      const report = ahead > 0 && ahead < nearest;
      if (report) {
        nearest = ahead;
        this.station = metres - vehicle.position.z;
      }
      for (let j = 0; j < ROWS * 2; j++) {
        const row = Math.floor(j * 0.5);
        const x = j % 2 ? 0.63 : -0.63;
        const wave = 0.57 * Math.sin(3.5 * time + row * 0.9 + j + i) - 0.17;
        this.guests.put(
          2 * ROWS * i + j,
          vehicle,
          x,
          2.67,
          -4.83 + row * SEAT,
          (x > 0 ? -1 : 1) * 0.38,
          wave,
        );
        if (report && j === 0) this.wave = this.guests.lastWave;
      }
    }
    this.guests.submit();
  }
  dispose() {
    for (const item of this.resources) item.dispose();
  }
}

/** White front, contrasting glass ribbons, shallow deck and paired railings. */
function coach() {
  const parts: BoxGeometry[] = [];
  function block(x: number, y: number, z: number, w: number, h: number, d: number, col: number) {
    const geo = new BoxGeometry(w, h, d);
    geo.translate(x, y, z);
    tintGeometry(geo, col);
    parts.push(geo);
  }
  const orange = 0xe67027,
    navy = 0x17498e,
    deep = 0x24313a,
    glass = 0x455e70,
    cream = 0xf6e7d0,
    silver = 0xbcc3bc;
  block(0, 0.73, 0, 2, 0.51, 12.65, deep);
  block(0, 1.38, 0, 2.48, 0.76, 12.84, navy);
  block(0, 2.03, 0, 2.49, 1.05, 12.78, glass);
  block(0, 2.57, 0, 2.54, 0.2, 12.88, orange);
  block(0, 3.1, 6.24, 2.51, 0.96, 0.22, navy);
  block(0, 3.06, -6.1, 2.51, 0.82, 0.38, cream);
  block(0, 2.03, -6.397, 2.24, 0.81, 0.059, deep);
  for (const z of AXLES) block(0, 0.51, z, 2.27, 0.21, 0.23, deep);
  for (const side of [-1, 1]) {
    const x = 1.23 * side;
    block(x, 2.67, 0, 0.071, 0.23, 12.69, navy);
    block(x, 3.57, 0, 0.061, 0.059, 12.69, silver);
    block(x, 3.06, 0, 0.063, 0.43, 12.69, 0x6b8291);
    block(x, 2.42, 0, 0.067, 0.052, 12.72, 0x93adc0);
    block(x, 1.66, 0, 0.063, 0.075, 12.64, orange);
    block(x, 1.53, 5.99, 0.11, 1.94, 0.73, navy);
    block(x, 1.54, -6.14, 0.11, 1.88, 0.42, cream);
    block(side * 0.94, 0.83, -6.34, 0.51, 0.31, 0.19, cream);
    block(side * 0.93, 1.19, 6.405, 0.22, 0.41, 0.07, 0xe33f27);
    block(side * 0.93, 1.43, 6.405, 0.21, 0.09, 0.07, 0xffb64d);
    for (let i = 0; i <= ROWS; i++) {
      const z = -5.58 + i * SEAT;
      block(x, 2.06, z, 0.087, 0.9, 0.087, deep);
      block(x, 3.16, z, 0.08, 0.84, 0.054, silver);
      if (i === ROWS) break;
      block(0.64 * side, 2.91, z + 0.75, 0.51, 0.47, 0.32, deep);
      block(0.64 * side, 3.05, z + 0.75, 0.57, 0.12, 0.58, 0x85949e);
      block(0.64 * side, 3.34, z + 1, 0.57, 0.62, 0.11, 0x727e87);
    }
  }
  block(0, 0.68, 6.35, 2.43, 0.19, 0.15, silver);
  block(0, 1.04, 6.423, 0.54, 0.18, 0.05, 0xf2a539);
  block(0, 2.18, 6.393, 2.33, 0.68, 0.062, deep);
  for (let k = 0; k < 7; k++) block(0, 1.98 + 0.074 * k, 6.435, 2.25, 0.03, 0.045, 0x738590);
  const geometry = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return geometry;
}
