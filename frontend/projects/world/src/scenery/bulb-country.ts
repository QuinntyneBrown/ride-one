import { BulbCyclist } from './bulb-cyclist';
import { canvasTexture } from './world-kit';
import { aimAtLandmark } from './road-view';
import {
  BoxGeometry,
  Color,
  Float32BufferAttribute,
  DoubleSide,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  Object3D,
  PlaneGeometry,
  SRGBColorSpace,
  RepeatWrapping,
  TextureLoader,
} from 'three/webgpu';
import type { BufferGeometry, Texture, Vector3 } from 'three/webgpu';
import {
  cameraPosition,
  color,
  vec2,
  mix,
  positionLocal,
  positionWorld,
  sin,
  smoothstep,
  texture,
  uniform,
  uv,
  vec3,
} from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Course, CoursePlace } from './course';

const views = [
  [140, 168, -7, 1.2],
  [2160, 2180, -13, 2.3],
  [4170, 4222, 19, 9],
  [5890, 5914, -13, 1.3],
  [7640, 7666, 31, 5.5],
  [9920, 9974, -19, 9],
] as const;
const palette = [0xff1727, 0xffcf05, 0xff4a8e, 0xff6a0c, 0xfffbf0, 0x7145f5, 0xffe039];
const place = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
export class BulbCountry {
  readonly root = new Group();
  readonly materials: Record<string, MeshBasicMaterial | MeshBasicNodeMaterial>;
  private readonly time = uniform(0);
  private readonly rotors: Group[] = [];
  private readonly objects: BufferGeometry[] = [];
  private readonly paint: (MeshBasicMaterial | MeshBasicNodeMaterial)[] = [];
  private readonly beds: InstancedMesh[] = [];
  private readonly cyclist = new BulbCyclist();
  private readonly point = place();
  private readonly target = place();
  private readonly depth: number;
  private section = -1;
  private readonly poses = {
    sailAngle: 0,
    bloomSway: 0,
    bulbPedalAngle: 0,
    cyclistTravel: null as number | null,
  };
  static async load(course: Course, low: boolean) {
    const loader = new TextureLoader();
    const result = await Promise.allSettled(
      ['flowers', 'farms', 'horizon', 'mill', 'willows', 'visitors', 'lane'].map((key) =>
        loader.loadAsync('courses/tulips-' + key + '.webp'),
      ),
    );
    const maps = result.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    try {
      const e = result.find((r) => r.status === 'rejected');
      if (e) throw e.reason;
      return new BulbCountry(course, maps, low);
    } catch (e) {
      for (const m of maps) m.dispose();
      throw e;
    }
  }
  private constructor(
    private readonly course: Course,
    private readonly maps: Texture[],
    low: boolean,
  ) {
    const [flowers, farms, sky, wood, trees, people, lane] = maps;
    for (const m of maps) {
      m.flipY = false;
      m.colorSpace = SRGBColorSpace;
      m.anisotropy = low ? 2 : 4;
    }
    const cut = (map: Texture) => new MeshBasicMaterial({ map, alphaTest: 0.42, side: DoubleSide });
    const xz = positionWorld.xz;
    const dirt = new MeshBasicNodeMaterial({ side: DoubleSide });
    const grains = sin(
      xz.x
        .mul(29)
        .add(sin(xz.y.mul(59)))
        .add(sin(xz.x.mul(11).add(xz.y.mul(33)))),
    )
      .mul(0.5)
      .add(0.5);
    lane!.wrapS = lane!.wrapT = RepeatWrapping;
    const margin = smoothstep(0.8, 1, uv().x.sub(0.5).abs().mul(2).add(grains.mul(0.065)));
    dirt.colorNode = mix(
      texture(lane!, xz.mul(0.45)).rgb.mul(0.76),
      color(0x433a32),
      margin.mul(0.59),
    );
    const grass = new MeshBasicNodeMaterial({ side: DoubleSide });
    grass.colorNode = mix(
      color(0x43651b),
      color(0x85b449),
      texture(lane!, xz.mul(0.66))
        .r.mul(1.7)
        .add(sin(xz.x.mul(0.9)).mul(0.15))
        .add(0.13),
    );
    const crops = new MeshBasicNodeMaterial({ side: DoubleSide });
    const variety = uv().x.floor();
    let heads = color(palette[0]!).rgb;
    for (let i = 1; i < palette.length; i++)
      heads = mix(heads, color(palette[i]!), smoothstep(i - 0.4, i - 0.1, variety));
    const row = sin(uv().y.mul(Math.PI * 2)),
      petals = sin(xz.x.mul(18).add(sin(xz.y.mul(13))))
        .mul(0.08)
        .add(0.88);
    // Small ivory narcissus petals break the solid yellow of the trumpet beds.
    const narcissus = smoothstep(0.84, 0.96, grains).mul(smoothstep(5.2, 5.8, variety));
    const blossoms = mix(heads, color(0xfffce8), narcissus);
    crops.colorNode = mix(
      color(0x745d40),
      mix(color(0x547337), blossoms.mul(petals), smoothstep(-0.94, -0.62, row)),
      smoothstep(-0.99, -0.9, row),
    );
    const water = new MeshBasicNodeMaterial({ side: DoubleSide });
    const ripple = sin(
      xz.x
        .mul(4.9)
        .add(xz.y.mul(8.1))
        .add(sin(xz.y.mul(2.7)).mul(0.8))
        .add(sin(xz.x.mul(11)))
        .add(this.time.mul(1.28)),
    );
    const ray = positionWorld.sub(cameraPosition).normalize();
    const skyReflection = texture(
      sky!,
      vec2(ray.z.mul(0.43).add(0.5), ray.y.abs().mul(-1.38).add(0.95).add(ripple.mul(0.017))),
    ).rgb;
    const bank = smoothstep(0.65, 1, uv().x.sub(0.5).abs().mul(2).add(ripple.mul(0.06)));
    water.colorNode = mix(
      mix(color(0x225357), skyReflection, ripple.mul(0.05).add(0.34)),
      color(0x243c26),
      bank,
    );
    const heaven = new MeshBasicNodeMaterial({ side: DoubleSide, fog: false });
    const drift = sin(this.time.mul(0.018)).mul(0.009);
    heaven.colorNode = mix(
      texture(sky!, uv().add(vec2(drift.mul(smoothstep(0.1, 0.75, uv().y.oneMinus())), 0))).rgb,
      color(0x6fa9de),
      smoothstep(0.77, 1.07, uv().y.oneMinus()),
    );
    const sign = canvasTexture(512, 256, (ctx) => {
      for (const [y, label] of [
        [0, 'Keukenhof'],
        [136, 'Lisse'],
      ] as const) {
        ctx.save();
        ctx.translate(0, y);
        if (y) {
          ctx.translate(512, 0);
          ctx.scale(-1, 1);
        }
        ctx.fillStyle = '#fffef5';
        ctx.fillRect(0, 0, 512, 120);
        ctx.strokeStyle = '#b80023';
        ctx.lineWidth = 8;
        ctx.strokeRect(5, 5, 502, 110);
        ctx.beginPath();
        ctx.moveTo(70, 30);
        ctx.lineTo(32, 60);
        ctx.lineTo(70, 90);
        ctx.moveTo(32, 60);
        ctx.lineTo(98, 60);
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = '#b80023';
        ctx.font = 'bold 56px sans-serif';
        ctx.fillText(label, y ? 36 : 119, y + 80, 362);
      }
    });

    this.maps.push(sign);
    const signBoard = new PlaneGeometry(2, 1);
    const enamel = cut(sign);
    this.paint.push(enamel);
    this.objects.push(signBoard);
    const marker = new Mesh(signBoard, enamel);
    const post = course.place(153.86, 3.58, this.point);
    marker.position.set(post.x, post.y + 2.5, post.z);
    marker.rotation.y = post.heading - 0.26;
    this.root.add(marker);
    this.materials = {
      PolderLane: dirt,
      PolderGrass: grass,
      BulbBeds: crops,
      Sloten: water,
      PolderTrees: cut(trees!),
      BulbFarms: cut(farms!),
      BulbVisitors: cut(people!),
      SmockTimber: new MeshBasicMaterial({ map: wood, side: DoubleSide }),
      PolderHorizon: heaven,
    };
    // A single rotating mesh per mill. The two opposed cloths leave a
    // see-through grid on the other sails; the shaft stays fixed in the cap.
    const timber = new MeshBasicMaterial({ vertexColors: true });
    this.paint.push(timber);
    for (const [d, lane, hub, radius, reach] of [
      [4222, 22, 16.19, 8.95, 7.26],
      [9974, -23, 14.08, 13.42, 5.76],
    ] as const) {
      const gallery = d === 4222;
      const frame: BoxGeometry[] = [];
      const scale = radius / 8.95;
      const cream = 0xfff9dd,
        dark = 0x28231e,
        red = 0xb82624;
      const part = (
        x: number,
        y: number,
        z: number,
        w: number,
        h: number,
        depth: number,
        hue: number,
        angle: number,
      ) => {
        const box = new BoxGeometry(w * scale, h * scale, depth * scale);
        box.translate(x * scale, y * scale, z * scale);
        box.rotateZ(angle);
        const colors = new Float32BufferAttribute(
          new Float32Array(box.getAttribute('position').count * 3),
          3,
        );
        const tint = new Color(hue);
        for (let j = 0; j < colors.count; j++) colors.setXYZ(j, tint.r, tint.g, tint.b);
        box.setAttribute('color', colors);
        frame.push(box);
      };
      for (let n = 0; n < 4; n++) {
        const a = n * Math.PI * 0.5;
        part(0, 4.47, 0, 0.28, 8.94, 0.28, gallery ? cream : 0x176245, a);
        part(-0.22, 5.62, 0, 0.21, 6.48, 0.09, cream, a);
        part(-0.36, 5.62, 0, 0.085, 6.48, 0.12, dark, a);
        for (let i = 0; i < 14; i++) part(0.74, 2.6 + 0.47 * i, 0, 1.41, 0.075, 0.08, dark, a);
        for (let i = 0; i < 4; i++) part(0.23 + i * 0.389, 5.68, 0, 0.058, 6.32, 0.09, dark, a);
        if (n % 2 === 0)
          part(0.8, 5.5, -0.055, 1.16, 5.48, 0.038, gallery ? 0x352d2c : 0x322c29, a);
        part(-0.13, 8.77, 0.1, 0.42, 0.09, 0.07, gallery ? dark : red, a);
      }
      part(0, 0, 0.19, 0.85, 0.85, 0.34, red, 0);
      part(0, 0, 0.405, 0.42, 0.42, 0.14, cream, Math.PI * 0.25);
      const blades = mergeGeometries(frame);
      for (const piece of frame) piece.dispose();
      this.objects.push(blades);
      const p = course.place(d, lane, this.point);
      const support = new Group(),
        rotor = new Group();
      support.position.set(p.x, p.y + hub, p.z);
      support.rotation.y = p.heading;
      rotor.position.z = reach;
      rotor.add(new Mesh(blades, timber));
      support.add(rotor);
      this.root.add(support);
      this.rotors.push(rotor);
    }
    const card = (w: number, h: number, cell: number, count: number) => {
      const geo = new PlaneGeometry(w, h);
      geo.translate(0, h / 2, 0);
      const coords = geo.getAttribute('uv');
      for (let i = 0; i < coords.count; i++) {
        coords.setX(i, (cell + 0.002 + coords.getX(i) * 0.996) / count);
        coords.setY(i, 1 - coords.getY(i));
      }
      this.objects.push(geo);
      return geo;
    };
    this.depth = low ? 2 : 4;
    for (let i = 0; i < 6; i++) {
      const mat = new MeshBasicNodeMaterial({ side: DoubleSide, alphaTest: 0.48 });
      const printed = texture(flowers!, uv());
      mat.colorNode = printed.rgb;
      mat.opacityNode = printed.a;
      mat.positionNode = positionLocal.add(
        vec3(
          sin(this.time.mul(2.1).add(positionWorld.z.mul(0.27)))
            .mul(positionLocal.y)
            .mul(0.085),
          0,
          0,
        ),
      );
      this.paint.push(mat);
      const plants = new InstancedMesh(card(1.37, 0.82, i, 6), mat, this.depth * 12 * 6 * 2);
      this.beds.push(plants);
      this.root.add(plants);
    }
    this.root.add(this.cyclist.root);
    this.update(0, 0);
  }
  update(metres: number, t: number) {
    this.time.value = t;
    this.poses.sailAngle = t * 0.43;
    this.poses.bloomSway = Math.sin(t * 2.1);
    this.rotors[0]!.rotation.z = this.poses.sailAngle + 0.32;
    this.rotors[1]!.rotation.z = this.poses.sailAngle * 0.7 + 0.96;
    const section = Math.floor(metres / 18);
    if (section !== this.section) {
      this.section = section;
      const dummy = new Object3D();
      for (const plants of this.beds) plants.count = 0;
      // Fill only the nearest six parcels. Keep flower cards out of the
      // expanded water channels in fields() and grow one variety per bed.
      for (let j = section - 1; j <= section + 4; j++) {
        for (const side of [-1, 1]) {
          if (
            (side < 0 && ((j >= 118 && j <= 122) || (j >= 551 && j <= 556))) ||
            (side > 0 && j >= 232 && j <= 236)
          )
            continue;
          let kind = (Math.floor(j / 4) + (side < 0 ? 3 : 0) + 6) % 6;
          if ((j >= 7 && j <= 10) || (side > 0 && j >= 424 && j <= 428)) kind = 0;
          if (j >= 325 && j <= 330) kind = side < 0 ? 5 : 1;
          if (j >= 549 && j <= 556) kind = side > 0 ? 0 : 4;
          const plants = this.beds[kind]!;
          for (let i = 0; i < 12; i++) {
            const d = j * 18 + i * 1.5 + 0.39;
            for (let row = 0; row < this.depth; row++) {
              const p = this.course.place(d, side * (8.76 + row * 0.85), this.point);
              dummy.position.set(p.x, p.y - 0.23, p.z);
              dummy.rotation.y = p.heading - side * (row % 2 ? 0.83 : 1.25);
              dummy.scale.setScalar(0.87 + 0.21 * Math.abs(Math.sin(i * 5.1 + row)));
              dummy.updateMatrix();
              plants.setMatrixAt(plants.count++, dummy.matrix);
            }
          }
        }
      }
      for (const plants of this.beds) {
        plants.visible = plants.count > 0;
        plants.instanceMatrix.needsUpdate = true;
        if (plants.visible) plants.computeBoundingSphere();
      }
    }
    // Reuse one local cyclist for the next pass. A rider is replaced only
    // when behind the camera or more than 100 m down the shoulder.
    const visitor = this.cyclist.root;
    visitor.visible = Math.abs(metres - 7640) < 282;
    if (visitor.visible) {
      const travel = 4 * t;
      const anchor = 7648 + travel;
      const d = anchor + 120 * Math.ceil((metres - 20 - anchor) / 120);
      const p = this.course.place(d, 2.81, this.point);
      visitor.position.set(p.x, p.y - 0.031, p.z);
      visitor.rotation.y = p.heading;
      this.poses.cyclistTravel = p.x;
      this.poses.bulbPedalAngle = this.cyclist.update(travel);
    }
  }
  frameView(metres: number, camera: Vector3, ahead: CoursePlace) {
    for (const [at, to, lane, lift] of views) {
      const gap = Math.abs(at - metres);
      if (gap > 45) continue;
      const r = this.course.place(metres, 0, this.point),
        p = this.course.place(to, lane, this.target);
      const w = Math.max(0, Math.min(1, (45 - gap) / 22, (to - metres) / 17));
      aimAtLandmark(camera, ahead, r, p, w, lift, 3.35, 4.9, 18.9);
    }
  }
  report() {
    return this.poses;
  }
  dispose() {
    this.root.clear();
    this.cyclist.dispose();
    for (const m of this.beds) m.dispose();
    for (const m of [
      ...this.maps,
      ...this.objects,
      ...this.paint,
      ...Object.values(this.materials),
    ])
      m.dispose();
  }
}
