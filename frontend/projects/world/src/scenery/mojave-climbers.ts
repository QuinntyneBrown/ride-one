import { roadView } from './road-view';
import { positionWorld, texture, vertexColor, vec2, uv } from 'three/tsl';
import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  MeshBasicMaterial,
  CylinderGeometry,
  Mesh,
  DoubleSide,
  Group,
  InstancedMesh,
  MeshBasicNodeMaterial,
  MeshLambertMaterial,
  MirroredRepeatWrapping,
  Object3D,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
  type Texture,
} from 'three/webgpu';
import type { Course, CoursePlace } from './course';
import { canvasTexture } from './world-kit';

const place = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });

/** A broad-winged raven. The inner primaries overlap, the outer five separate in flight. */
function wingGeometry() {
  const vertices: number[] = [];
  function triangle(a: number[], b: number[], c: number[]) {
    vertices.push(...a, ...b, ...c);
  }
  const elbow = [0.085, 0.049, 0.29];
  const wrist = [0.16, 0.098, 0.47];
  const back = [-0.19, 0.028, 0.38];
  triangle([0.08, 0, 0], elbow, [-0.12, 0, 0]);
  triangle([-0.12, 0, 0], elbow, back);
  triangle(elbow, wrist, back);
  for (let i = 0; i < 11; i++) {
    const u = i / 10;
    const tip = [-0.27 + 0.34 * u, 0.043 + 0.094 * u, 0.41 + 0.34 * Math.sin(u * 1.64)];
    const root = [-0.125 + 0.29 * u, 0.033 + 0.056 * u, 0.28 + 0.181 * u];
    const fan = 0.063 - 0.035 * u;
    const left = [tip[0] - fan, tip[1] - 0.023, tip[2] - 0.087];
    const right = [tip[0] + fan * 0.7, tip[1] - 0.028, tip[2] - 0.082];
    triangle(root, left, tip);
    triangle(root, tip, right);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  return geometry;
}

const lookouts = [
  // Begin the return to the road while the landmark is still well ahead of the rider.
  [80, 105, 9, 1.85],
  [4250, 4272, -10.64, 2.45],
  [9780, 9818, -12.3, 3.54],
  [12370, 12395, 10, 1.92],
  [17630, 17652, 11, 1.08],
  [22310, 22334, -7.7, 1.7],
] as const;

/** A climber and belayer work the same crack cut into the roadside monzogranite. */
export class MojaveClimbers {
  readonly range: Mesh<CylinderGeometry, MeshBasicNodeMaterial>;
  readonly sand = new MeshBasicNodeMaterial({ side: DoubleSide });
  private readonly gravel = canvasTexture(256, 256, (g) => {
    g.fillStyle = '#ccad88';
    g.fillRect(0, 0, 256, 256);
    let seed = 2144;
    const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (let i = 0; i < 10000; i++) {
      g.fillStyle = i % 4 === 0 ? 'rgba(97,73,54,.42)' : 'rgba(246,211,155,.44)';
      const x = random() * 256,
        y = random() * 256,
        r = random();
      g.fillRect(x, y, 1 + 3 * r, 1 + r);
    }
  });
  readonly group = new Group();
  private readonly bird = new Group();
  private readonly feather = new MeshBasicMaterial({ color: 0x211e2b, side: DoubleSide });
  private readonly wing = wingGeometry();
  private readonly leftWing = new Mesh(this.wing, this.feather);
  private readonly rightWing = new Mesh(this.wing, this.feather);
  readonly granite = new MeshBasicNodeMaterial({ side: DoubleSide });
  private readonly ball = new SphereGeometry(1, 10, 8);
  private readonly material = new MeshLambertMaterial();
  private readonly figures = new InstancedMesh(this.ball, this.material, 68);
  private readonly part = new Object3D();
  private readonly axis = new Vector3(0, 1, 0);
  private readonly direction = new Vector3();
  private readonly swatch = new Color();
  private readonly site = place();
  private readonly rider = place();
  private readonly target = place();
  private slot = 0;
  handHeight: number | null = null;
  belayHand: number | null = null;
  ravenHeading: number | null = null;

  static async load(course: Course) {
    const stone = await new TextureLoader().loadAsync('courses/joshuatree-granite.webp');
    try {
      const backdrop = await new TextureLoader().loadAsync('courses/joshuatree-range.webp');
      return new MojaveClimbers(course, stone, backdrop);
    } catch (error) {
      stone.dispose();
      throw error;
    }
  }

  private constructor(
    private readonly course: Course,
    private readonly stone: Texture,
    private readonly backdrop: Texture,
  ) {
    backdrop.colorSpace = SRGBColorSpace;
    backdrop.wrapS = MirroredRepeatWrapping;
    const sky = new MeshBasicNodeMaterial({
      side: DoubleSide,
      fog: false,
      depthWrite: false,
      transparent: true,
    });
    sky.colorNode = texture(backdrop, uv().mul(vec2(5, 1))).rgb;
    sky.opacityNode = uv().y.oneMinus().mul(8).clamp(0, 1);
    this.range = new Mesh(new CylinderGeometry(23600, 23600, 7900, 96, 1, true), sky);
    const middle = course.place(course.length / 2);
    this.range.position.set(middle.x, 2000, middle.z);
    this.range.renderOrder = -0.5;
    this.gravel.wrapS = this.gravel.wrapT = MirroredRepeatWrapping;
    // Let a coarser, oblique pass show the toes of the fans in the middle distance.
    const wash = texture(
      this.gravel,
      positionWorld.xz.add(positionWorld.zx.mul(vec2(0.47, -0.21))).mul(vec2(0.045, 0.023)),
    ).r;
    this.sand.colorNode = texture(this.gravel, positionWorld.xz.mul(0.51))
      .rgb.mul(vertexColor().rgb.mul(1.47).add(0.034))
      .mul(wash.mul(0.92).add(0.36));
    stone.colorSpace = SRGBColorSpace;
    stone.wrapS = stone.wrapT = MirroredRepeatWrapping;
    const grain = texture(
      stone,
      positionWorld.xy.add(positionWorld.z.mul(vec2(0.63, 0.13))).mul(0.32),
    ).rgb;
    // A second projection breaks streaks on faces that run parallel to the first.
    const facets = texture(
      stone,
      positionWorld.zy.add(positionWorld.x.mul(vec2(-0.56, 0.21))).mul(0.164),
    ).rgb;
    this.granite.colorNode = vertexColor().rgb.mul(
      grain.mul(1.02).add(facets.mul(0.88)).add(0.086),
    );
    this.figures.frustumCulled = false;
    this.figures.setColorAt(0, this.swatch);
    this.leftWing.scale.z = -1;
    this.bird.add(this.leftWing, this.rightWing);
    const body = (x: number, y: number, width: number, height: number, depth: number) => {
      const mesh = new Mesh(this.ball, this.feather);
      mesh.position.set(x, y, 0);
      mesh.scale.set(width, height, depth);
      this.bird.add(mesh);
      return mesh;
    };
    body(0, 0, 0.231, 0.085, 0.113);
    body(0.167, 0.048, 0.097, 0.078, 0.072);
    body(0.254, 0.032, 0.081, 0.027, 0.031).rotation.z = -0.15;
    for (let i = -3; i <= 3; i++) {
      const tail = body(
        -0.24 + 0.014 * Math.abs(i),
        0.009,
        0.142 - 0.013 * Math.abs(i),
        0.019,
        0.032,
      );
      tail.position.z = i * 0.024;
      tail.rotation.y = i * 0.148;
    }
    this.bird.scale.setScalar(1.16);
    this.group.add(this.figures, this.bird);
  }

  private paint(tint: number) {
    this.part.updateMatrix();
    this.figures.setMatrixAt(this.slot, this.part.matrix);
    this.figures.setColorAt(this.slot++, this.swatch.setHex(tint));
  }

  private oval(x: number, y: number, z: number, w: number, h: number, d: number, tint: number) {
    this.part.position.set(x, y, z);
    this.part.scale.set(w, h, d);
    this.part.rotation.set(0, 0, 0);
    this.paint(tint);
  }

  private link(
    x: number,
    y: number,
    z: number,
    ex: number,
    ey: number,
    ez: number,
    r: number,
    tint: number,
  ) {
    this.direction.set(ex - x, ey - y, ez - z);
    this.part.position.set((x + ex) / 2, (y + ey) / 2, (z + ez) / 2);
    this.part.scale.set(r, this.direction.length() / 2 + r * 0.35, r);
    this.part.quaternion.setFromUnitVectors(this.axis, this.direction.normalize());
    this.paint(tint);
  }

  private fly(station: number, time: number) {
    const centre = this.course.place(station, 0, this.site);
    this.group.position.set(centre.x, centre.y, centre.z);
    this.group.rotation.y = centre.heading + Math.PI / 2;
    const phase = ((time % 20) * Math.PI) / 10 + 1.14;
    this.ravenHeading = -Math.PI / 2 - phase;
    this.bird.position.set(
      8.2 * Math.cos(phase),
      5.85 + 1.34 * Math.sin(2 * phase),
      8.2 * Math.sin(phase),
    );
    this.bird.rotation.set(
      0.28 + 0.067 * Math.cos(phase),
      this.ravenHeading,
      0.08 * Math.cos(2 * phase),
      'YXZ',
    );
    const flap = Math.max(0, Math.sin(phase * 4)) ** 2;
    const sweep = 0.032 + 0.043 * Math.sin(phase * 4) + 0.53 * flap * Math.sin(phase * 63);
    this.leftWing.rotation.x = sweep;
    this.rightWing.rotation.x = -sweep;
  }

  update(metres: number, time: number) {
    const station = metres < 8000 ? 4272 : 12396;
    const flight = metres < 11000 ? 113 : 22341;
    this.handHeight = this.belayHand = this.ravenHeading = null;
    this.figures.visible = Math.abs(metres - station) < 200;
    this.bird.visible = Math.abs(metres - flight) < 180;
    this.group.visible = this.bird.visible || this.figures.visible;
    if (this.bird.visible) this.fly(flight, time);
    if (!this.figures.visible) return;
    const p = this.course.place(station, -10.64, this.site);
    this.group.position.set(p.x, p.y, p.z);
    this.group.rotation.y = p.heading + Math.PI / 2;
    const phase = time * Math.PI * 0.38;
    const reach = Math.sin(phase);
    const y = 3.53 + 0.127 * reach;
    const x = 0.46 + 0.072 * Math.cos(phase);
    const jacket = station === 4272 ? 0xc53620 : 0x18758c;
    this.slot = 0;
    this.oval(x, y, 0, 0.205, 0.325, 0.147, jacket);
    this.oval(x, y + 0.46, -0.012, 0.123, 0.151, 0.121, 0xbd7852);
    this.oval(x, y + 0.57, -0.024, 0.151, 0.101, 0.148, 0xffc92a);
    this.oval(x, y - 0.25, 0, 0.204, 0.118, 0.151, 0x2c3c50);
    this.oval(x, y - 0.193, 0, 0.222, 0.038, 0.166, 0x231d23);
    this.oval(x + 0.12, y - 0.193, 0.16, 0.074, 0.108, 0.072, 0xe5d7c7);
    for (const s of [-1, 1]) {
      // The planted hand stays put while the other moves between holds.
      const free = Math.max(0, s * Math.cos(phase));
      const finger = 0.46 + s * 0.37;
      const grip = 4.01 + 0.229 * reach * free + 0.055 * s;
      const hand = -0.214 + 0.216 * free;
      const elbow = x + s * (0.327 + 0.1 * free);
      this.link(x + s * 0.161, y + 0.137, 0, elbow, y + 0.242, 0.1, 0.076, jacket);
      this.link(elbow, y + 0.242, 0.1, finger, grip, hand, 0.051, 0xbd7852);
      this.oval(finger, grip, hand, 0.068, 0.064, 0.055, 0xe8ae7e);
      this.link(x + s * 0.108, y - 0.216, 0, x + s * 0.315, y - 0.48, 0.211, 0.086, 0x273444);
      const boot = 2.747 + 0.112 * s;
      this.link(x + s * 0.315, y - 0.48, 0.211, finger, boot, -0.121, 0.072, 0x273444);
      this.oval(finger, boot, -0.146, 0.112, 0.056, 0.124, 0x1d242a);
      if (s === 1) this.handHeight = grip;
    }
    const bx = 2.1,
      bz = 1.7;
    this.oval(bx, 1.03, bz, 0.211, 0.345, 0.155, 0x145670);
    this.oval(bx, 1.486, bz - 0.018, 0.124, 0.159, 0.131, 0xad704f);
    this.oval(bx, 1.611, bz, 0.152, 0.086, 0.15, 0xf5ae1f);
    this.oval(bx, 0.82, bz, 0.218, 0.067, 0.166, 0x342535);
    this.belayHand = 1.11 + 0.162 * Math.sin(phase + 0.4);
    for (const s of [-1, 1]) {
      this.link(bx + s * 0.13, 0.81, bz, bx + s * 0.199, 0.444, bz - 0.102, 0.096, 0x374151);
      this.link(
        bx + s * 0.199,
        0.444,
        bz - 0.102,
        bx + s * 0.224,
        0.056,
        bz + s * 0.2,
        0.093,
        0x34404b,
      );
      this.oval(bx + s * 0.224, 0.008, bz + s * 0.2 - 0.05, 0.086, 0.067, 0.149, 0x222332);
      this.link(bx + s * 0.173, 1.224, bz, bx + s * 0.296, 1.026, bz - 0.108, 0.075, 0x145670);
      this.link(
        bx + s * 0.296,
        1.026,
        bz - 0.108,
        bx - 0.068,
        this.belayHand + s * 0.09,
        bz - 0.291,
        0.058,
        0xca8e61,
      );
      this.oval(bx - 0.068, this.belayHand + s * 0.09, bz - 0.291, 0.065, 0.065, 0.074, 0xbd7954);
    }
    // A return rope passes through the high eye and feeds through both hands.
    this.oval(0.98, 7.26, -0.5, 0.059, 0.069, 0.547, 0x373944);
    this.link(x, y - 0.211, 0.144, 0.98, 7.26, -0.05, 0.022, 0xe37425);
    this.link(0.98, 7.26, -0.05, bx - 0.068, this.belayHand + 0.09, bz - 0.291, 0.024, 0xe97622);
    this.link(
      bx - 0.068,
      this.belayHand + 0.09,
      bz - 0.291,
      bx - 0.068,
      this.belayHand - 0.09,
      bz - 0.291,
      0.023,
      0xe97622,
    );
    this.link(
      bx - 0.068,
      this.belayHand - 0.09,
      bz - 0.291,
      bx + 0.35,
      0.017,
      bz - 0.23,
      0.023,
      0xe97622,
    );
    this.figures.count = this.slot;
    this.figures.instanceMatrix.needsUpdate = true;
    if (this.figures.instanceColor) this.figures.instanceColor.needsUpdate = true;
  }

  aim(metres: number, camera: Vector3, ahead: CoursePlace) {
    for (const [centre, station, lane, rise] of lookouts) {
      const delta = metres - centre;
      const duration = delta <= 0 ? 84 : station - centre - 1;
      if (Math.abs(delta) >= duration) continue;
      const rider = this.course.place(metres, 0, this.rider);
      const target = this.course.place(station, lane, this.target);
      const share = Math.cos((delta * Math.PI) / (2 * duration)) ** 2;
      const grade = (target.y - rider.y) / (station - metres);
      const pitch = 14 * grade + rise;
      // Leave a little space on either side of the jersey for small foreground characters.
      roadView(
        camera,
        ahead,
        rider,
        target.x,
        target.z,
        share * 0.79,
        0.41,
        pitch,
        6.18 + 0.42 * rise,
        lane < 0 ? 'left' : 'right',
      );
      break;
    }
  }

  dispose() {
    this.bird.clear();
    this.wing.dispose();
    this.feather.dispose();
    this.figures.dispose();
    this.ball.dispose();
    this.material.dispose();
    this.granite.dispose();
    this.stone.dispose();
    this.range.geometry.dispose();
    this.range.material.dispose();
    this.backdrop.dispose();
    this.sand.dispose();
    this.gravel.dispose();
    this.group.clear();
  }
}
