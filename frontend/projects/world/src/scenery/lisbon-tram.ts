import {
  CircleGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  type Texture,
} from 'three/webgpu';
import type { Course } from './course';
import { axle, carriage, enamel } from './lisbon-carriage';

const lane = -2.38;
const wheelbase = 1.981;
const radius = 0.35;
const spacing = 390;

/** Oncoming 28E service. The two axles ride the left-hand rails. Keep the other
 * pair clear of traffic where the camera turns out over the Alfama terraces. */
export class LisbonTram {
  readonly car = new Group();
  private readonly trim = carriage();
  private readonly windows = enamel();
  private readonly bogie = axle();
  private readonly body = new MeshBasicMaterial({ vertexColors: true });
  private readonly panels = new MeshBasicMaterial({ side: DoubleSide });
  private readonly shade = new Mesh(
    new CircleGeometry(1, 22).scale(1.28, 3.79, 1).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({ color: 0x271d1d, transparent: true, opacity: 0.33, depthWrite: false }),
  );
  private readonly front = new Mesh(this.bogie, this.body);
  private readonly rear = new Mesh(this.bogie, this.body);
  private readonly start = { x: 0, y: 0, z: 0, pitch: 0, heading: 0 };
  private readonly end = { ...this.start };
  private readonly track: Float64Array;
  station: number | null = null;

  constructor(
    atlas: Texture,
    private readonly course: Course,
  ) {
    this.panels.map = atlas;
    this.front.position.set(0, radius, -wheelbase / 2);
    this.rear.position.set(0, radius, wheelbase / 2);
    this.shade.position.y = 0.036;
    this.car.add(
      this.shade,
      new Mesh(this.trim, this.body),
      new Mesh(this.windows, this.panels),
      this.front,
      this.rear,
    );
    const { step, lengthMetres } = course.file;
    // The inside rail travels less far than the centre line on a bend. Store
    // cumulative lengths, including a sample each side of the start and finish.
    this.track = new Float64Array(Math.ceil(lengthMetres / step) + 3);
    const p = this.start,
      q = this.end;
    course.place(-step, lane, p);
    for (let i = 1; i < this.track.length; i++) {
      course.place((i - 1) * step, lane, q);
      this.track[i] = this.track[i - 1]! + Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z);
      p.x = q.x;
      p.y = q.y;
      p.z = q.z;
    }
  }

  private alongTrack(at: number, i: number) {
    if (at < this.track[i]!) i--;
    else if (at > this.track[i + 1]!) i++;
    const fraction = (at - this.track[i]!) / (this.track[i + 1]! - this.track[i]!);
    return (i - 1 + fraction) * this.course.file.step;
  }

  private place(station: number) {
    const sample = station / this.course.file.step + 1;
    const i = Math.floor(sample);
    const arc = this.track[i]! + (this.track[i + 1]! - this.track[i]!) * (sample - i);
    const a = this.course.place(this.alongTrack(arc - wheelbase / 2, i), lane, this.start);
    const b = this.course.place(this.alongTrack(arc + wheelbase / 2, i), lane, this.end);
    const dx = b.x - a.x,
      dz = b.z - a.z;
    this.car.position.set((a.x + b.x) / 2, (a.y + b.y) / 2 + 0.028, (a.z + b.z) / 2);
    this.car.rotation.set(Math.atan2(a.y - b.y, Math.hypot(dx, dz)), Math.atan2(dx, dz), 0, 'YXZ');
    this.front.rotation.x = this.rear.rotation.x = arc / radius;
  }

  update(metres: number, seconds: number) {
    const drift = 169 - 2.72 * seconds;
    const station = drift + spacing * Math.floor((metres + 145 - drift) / spacing);
    this.car.visible =
      station >= 0 && station < this.course.file.lengthMetres && station >= metres - 26;
    this.station = this.car.visible ? station : null;
    if (this.car.visible) this.place(station);
  }
  get roll() {
    return this.car.visible ? this.front.rotation.x : null;
  }
  dispose() {
    this.car.clear();
    for (const item of [
      this.trim,
      this.windows,
      this.bogie,
      this.panels,
      this.body,
      this.shade.geometry,
      this.shade.material,
    ])
      item.dispose();
  }
}
