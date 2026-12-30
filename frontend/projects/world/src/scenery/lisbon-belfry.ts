import { Group, Mesh, MeshBasicMaterial } from 'three/webgpu';
import type { Course } from './course';
import { LisbonModel } from './lisbon-model';

/** Western tower of the Sé. The bell swings on its yoke while the clapper
 * hangs from a lower pivot and trails through each change of direction. */
export class LisbonBelfry {
  readonly root = new Group();
  private readonly paint = new MeshBasicMaterial({ vertexColors: true });
  private readonly bell: Mesh;
  private readonly clapper: Mesh;

  constructor(course: Course) {
    const m = new LisbonModel();
    m.box(0, 0, 0, 3.09, 0.242, 0.374, 0x452719);
    m.box(0, -0.211, 0, 0.491, 0.374, 0.4, 0x67482e);
    m.tube(0, -0.524, 0, 0.741, 0.472, 0.3, 0xa46b22, 17);
    m.tube(0, -0.955, 0, 0.896, 0.73, 0.587, 0x885020, 17);
    m.tube(0, -1.341, 0, 1.053, 0.896, 0.198, 0xbb813d, 17);
    m.tube(0, -1.486, 0, 1.05, 1.103, 0.094, 0x51311f, 17);
    for (const h of [-0.66, -1.212])
      m.tube(0, h, 0, h < -1 ? 0.948 : 0.784, h < -1 ? 0.946 : 0.777, 0.072, 0xeeb769, 17);
    for (const x of [-0.638, 0.638]) m.box(x, 0, 0, 0.102, 0.285, 0.4, 0xb88545);
    this.bell = new Mesh(m.finish(), this.paint);
    m.bar(0, 0, 0, 0, -1.408, 0, 0.062, 0x855326);
    m.oval(0, -1.414, 0, 0.173, 0.208, 0.17, 0xd09545);
    this.clapper = new Mesh(m.finish(), this.paint);
    this.clapper.position.y = -0.476;
    this.bell.add(this.clapper);
    this.bell.position.set(-8, 15.31, 1.43);
    const p = course.place(1076, 17);
    this.root.position.set(p.x, p.y, p.z);
    this.root.rotation.y = p.heading;
    this.root.add(this.bell);
  }
  update(metres: number, seconds: number) {
    this.root.visible = metres > 870 && metres < 1100;
    if (!this.root.visible) return;
    const phase = 3.51 * seconds;
    this.bell.rotation.z = 0.302 * Math.sin(phase);
    this.clapper.rotation.z = 0.378 * Math.sin(phase - 1.924);
  }
  get swing() {
    return this.root.visible ? this.bell.rotation.z : null;
  }
  get striker() {
    return this.root.visible ? this.clapper.rotation.z : null;
  }
  dispose() {
    this.root.clear();
    this.bell.geometry.dispose();
    this.clapper.geometry.dispose();
    this.paint.dispose();
  }
}
