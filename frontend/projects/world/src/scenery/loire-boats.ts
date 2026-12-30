import { Group, type Mesh, Vector3 } from 'three/webgpu';
import type { Course, CoursePlace } from './course';
import { LoireModels } from './loire-models';

const up = new Vector3(0, 1, 0);

export class LoireBoats {
  readonly models = new LoireModels();
  readonly root = new Group();
  private readonly toue = new Group();
  private readonly canoe = new Group();
  private readonly arms = [-1, 1].map((side) => ({
    side,
    upper: this.models.armSegment.clone(),
    lower: this.models.armSegment.clone(),
  }));
  private readonly birds = [0, 1, 2].map(() => {
    const body = this.models.bird.clone(),
      left = this.models.wing.clone(),
      right = this.models.wing.clone();
    left.scale.x = -1;
    body.add(left, right);
    return { body, left, right };
  });
  private readonly p: CoursePlace = { x: 0, y: 0, z: 0, heading: 0, pitch: 0 };
  private readonly shoulder = new Vector3();
  private readonly hand = new Vector3();
  private readonly elbow = new Vector3();
  private readonly axis = new Vector3();
  readonly pose = {
    canoeStation: null as number | null,
    paddleAngle: null as number | null,
    toueStation: null as number | null,
    sailBillow: null as number | null,
    ternWing: null as number | null,
  };
  constructor(
    private readonly course: Course,
    private readonly level: number,
  ) {
    const m = this.models;
    m.toue.add(m.sail, m.skipper);
    m.sail.position.z = -2.61;
    m.skipper.position.set(0, 1.12, 5.41);
    this.toue.add(m.toue, m.sternWake);
    m.rower.position.set(0, 0.33, 0.27);
    m.canoe.add(m.rower, m.paddle);
    for (const a of this.arms) m.canoe.add(a.upper, a.lower);
    this.canoe.add(m.canoe, m.canoeWake);
    this.root.add(this.canoe, this.toue);
    for (const bird of this.birds) this.root.add(bird.body);
  }
  private limb(mesh: Mesh, a: Vector3, b: Vector3) {
    mesh.position.copy(a);
    this.axis.subVectors(b, a);
    mesh.scale.y = this.axis.length();
    mesh.quaternion.setFromUnitVectors(up, this.axis.normalize());
  }
  private stroke(time: number) {
    const m = this.models;
    const phase = time * 3.73;
    const lift = Math.max(0, -Math.sin(phase));
    const reach = Math.cos(phase);
    m.rower.rotation.set(-0.17 * reach, 0.29 * reach, -0.07, 'YXZ');
    // The blade sweeps aft in the water, then feathers and lifts clear on the return.
    m.paddle.position.set(0.362 + 0.11 * lift, 0.711 + 0.379 * lift, 0.09 - 0.125 * reach);
    m.paddle.rotation.set(0.68 * reach, 0.44 * lift, 0.42, 'ZXY');
    for (const a of this.arms) {
      this.shoulder
        .set(a.side * 0.189, 0.427, 0)
        .applyQuaternion(m.rower.quaternion)
        .add(m.rower.position);
      this.hand
        .set(0, a.side < 0 ? 0.547 : -0.06, 0)
        .applyQuaternion(m.paddle.quaternion)
        .add(m.paddle.position);
      this.elbow.lerpVectors(this.shoulder, this.hand, 0.51);
      const bend = Math.sqrt(
        Math.max(0, 0.325 ** 2 - this.shoulder.distanceToSquared(this.hand) * 0.25),
      );
      this.elbow.x += a.side * bend * 0.52;
      this.elbow.y -= bend * 0.74;
      this.elbow.z += bend * 0.42;
      this.limb(a.upper, this.shoulder, this.elbow);
      this.limb(a.lower, this.elbow, this.hand);
    }
    return m.paddle.rotation.x;
  }
  /** Follow the tangent of a closed track between the embankment and the piers. */
  private float(
    group: Group,
    metres: number,
    station: number,
    span: number,
    bank: number,
    width: number,
    phase: number,
  ) {
    const s = station + span * Math.sin(phase);
    group.visible = Math.abs(metres - s) < 182;
    if (!group.visible) return null;
    const p = this.course.place(s, -bank - width * Math.cos(phase), this.p);
    group.position.set(p.x, this.level, p.z);
    group.rotation.y = p.heading + Math.atan2(-width * Math.sin(phase), span * Math.cos(phase));
    return s;
  }
  update(metres: number, time: number) {
    const { pose, models: m } = this;
    pose.toueStation = this.float(this.toue, metres, 8951, 26, 29.82, 6.41, (time - 30) * 0.047);
    if (pose.toueStation !== null) {
      m.toue.position.y = 0.024 * Math.sin(time * 1.81);
      m.toue.rotation.z = 0.025 * Math.cos(time * 1.19);
      m.sail.scale.z = 0.92 + 0.12 * Math.cos(time * 1.36) + 0.06 * Math.cos(time * 3.17);
      m.skipper.rotation.x = 0.09 * Math.sin(time * 1.19);
      m.sternWake.scale.x = 1 + 0.082 * Math.sin(time * 1.37);
      pose.sailBillow = m.sail.scale.z;
    } else pose.sailBillow = null;
    pose.canoeStation = this.float(this.canoe, metres, 6597, 23, 24.3, 5.74, (time - 30) * 0.083);
    if (pose.canoeStation !== null) {
      m.canoe.rotation.z = 0.031 * Math.sin(time * 3.73);
      m.canoe.position.y = 0.019 * Math.sin(time * 2.17);
      m.canoeWake.scale.x = 0.93 + 0.09 * Math.cos(time * 3.73);
      pose.paddleAngle = this.stroke(time);
    } else pose.paddleAngle = null;
    pose.ternWing = null;
    const anchor = metres < 6000 ? 97 : 11629;
    for (let i = 0; i < this.birds.length; i++) {
      const bird = this.birds[i]!;
      bird.body.visible = Math.abs(metres - anchor) < 166;
      if (!bird.body.visible) continue;
      const turn = (time - 30) * 0.49 + i * 0.48;
      const station = anchor + 19 * Math.sin(turn);
      const p = this.course.place(station, -27 + 10 * Math.cos(turn) - i * 2.42, this.p);
      bird.body.position.set(
        p.x,
        this.level + (anchor < 6000 ? 11.27 : 10.51) + i * 1.37 + 2.38 * Math.sin(turn * 2 + 0.37),
        p.z,
      );
      bird.body.rotation.set(
        0.17 * Math.cos(2 * turn),
        p.heading + Math.atan2(10 * Math.sin(turn), 19 * Math.cos(turn)),
        0.26 * Math.sin(turn),
        'YXZ',
      );
      const flap =
        0.11 + Math.sin(time * 22 + i) * (0.032 + 0.67 * Math.max(0, Math.sin(time * 1.34 + i)));
      bird.right.rotation.z = flap;
      bird.left.rotation.z = -flap;
      if (!i) pose.ternWing = bird.right.rotation.z;
    }
  }
  dispose() {
    this.root.clear();
    this.models.dispose();
  }
}
