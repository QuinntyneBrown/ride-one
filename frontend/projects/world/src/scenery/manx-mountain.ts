import { color, cos, mix, positionWorld, sin, texture, uniform, vertexColor } from 'three/tsl';
import {
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  MirroredRepeatWrapping,
  PlaneGeometry,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
} from 'three/webgpu';
import type { Course } from './course';
import { frame, roadside } from './manx-signs';
import { mountainCar, tramOffset } from './manx-tram';
import { roadView } from './road-view';

// Peak of the turn, opening distance, release distance, subject, lateral
// position, eye lift, pitch and follow distance. Fade out before passing by.
const views = [
  [1810, 420, 420, 3180, -820, 0.54, 2.42, 6.92],
  [3559, 149, 33, 3596, -11.2, 0.47, 0.45, 5.65],
  [3870, 109, 45, 3920, 0, 0.17, 0.77, 5.36],
  [5517, 117, 33, 5550, 11, 0.34, 0.71, 5.94],
  [6094, 165, 41, 6140, 24.4, 0.46, 0.21, 5.61],
  [7410, 398, 290, 7995, 710, 2.14, -0.64, 7.45],
] as const;

/** The exposed slopes of the A18, the Bungalow stop and the marshal at Creg. */
export class ManxMountain {
  readonly root = new Group();
  private readonly tram = mountainCar();
  private readonly crossing: Group;
  private readonly flag = new Mesh(
    new PlaneGeometry(1.12, 0.73, 8, 1),
    new MeshBasicMaterial({ color: 0xf4b932, side: DoubleSide }),
  );
  private readonly marshal: Group;
  private readonly boards: ReturnType<typeof roadside>;
  private readonly sky: Mesh<CylinderGeometry, MeshBasicMaterial>;
  private readonly light = uniform(1);
  private readonly drift = uniform(0);
  private readonly moor = new MeshBasicNodeMaterial({ side: DoubleSide });

  static async load(course: Course) {
    const panorama = await new TextureLoader().loadAsync('courses/isleofman-sea.webp');
    return new ManxMountain(course, panorama);
  }
  private constructor(
    private readonly course: Course,
    private readonly panorama: Texture,
  ) {
    panorama.colorSpace = SRGBColorSpace;
    panorama.wrapS = MirroredRepeatWrapping;
    panorama.repeat.x = 4;
    // Place the bright break over the eastern water. The top and bottom
    // bands of the source panorama are padded, outside the camera frustum.
    panorama.offset.x = 0.67;
    const geometry = new CylinderGeometry(6500, 6500, 15100, 48, 1, true);
    this.sky = new Mesh(
      geometry,
      new MeshBasicMaterial({
        map: panorama,
        side: DoubleSide,
        fog: false,
        depthWrite: false,
      }),
    );
    this.sky.renderOrder = -0.5;
    this.root.add(this.sky);

    this.crossing = frame(course, 3592);
    this.tram.rotation.order = 'YXZ';
    this.tram.rotation.y = Math.atan2(1, 0.47);
    this.tram.rotation.z = Math.atan((0.024 * 0.47) / Math.hypot(1, 0.47));
    this.crossing.add(this.tram);
    this.marshal = frame(course, 6120);
    this.flag.geometry.translate(0.56, 0, 0);
    const cloth = this.flag.geometry.getAttribute('position');
    for (let i = 0; i < cloth.count; i++) cloth.setZ(i, 0.078 * Math.sin(8 * cloth.getX(i)));
    this.flag.position.set(0.32, 1.79, -5.16);
    this.marshal.add(this.flag);
    this.boards = roadside(course);
    this.root.add(this.crossing, this.marshal, ...this.boards.sites);
  }

  pasture(detail: Texture) {
    // Wind pushes the shadow edge across the hill. Small patches of heather
    // stay anchored to the ground even as their lighting changes.
    const x = positionWorld.x,
      z = positionWorld.z;
    const warp = sin(x.mul(0.069).add(z.mul(0.15))).add(cos(z.mul(0.072).sub(x.mul(0.085))));
    const broad = texture(detail, positionWorld.xz.mul(0.006).add(warp.mul(0.039)));
    const mid = texture(detail, positionWorld.zx.mul(0.061).add(warp.mul(0.07)));
    const tuft = texture(detail, positionWorld.xz.mul(0.34));
    const heather = broad.g
      .mul(0.49)
      .add(mid.g.mul(0.38))
      .add(tuft.g.mul(0.13))
      .smoothstep(0.55, 0.76);
    const grain = tuft.r.mul(0.53).add(tuft.g.mul(0.21)).add(mid.r.mul(0.38)).add(0.39);
    const cloud = sin(
      x
        .mul(0.011)
        .sub(z.mul(0.009))
        .add(sin(x.mul(0.026)))
        .sub(this.drift),
    )
      .add(cos(x.mul(0.016).add(z.mul(0.021)).sub(this.drift.mul(0.63))))
      .add(warp.mul(0.08))
      .mul(0.94)
      .add(0.5)
      .clamp(0, 1);
    const shade = mix(color(0x9fb1ca), color(0xfff8dc), cloud);
    this.moor.colorNode = mix(vertexColor().rgb, color(0x623b49), heather.mul(0.52))
      .mul(grain)
      .mul(shade)
      .mul(this.light);
    return this.moor;
  }

  frameView(
    metres: number,
    camera: { x: number; y: number; z: number },
    ahead: { x: number; y: number; z: number },
    reducedMotion = false,
  ) {
    // Keep the rear tyre above the course strip on the steepest pitches.
    ahead.y -= 0.59;
    if (reducedMotion) return;
    for (const [centre, lead, release, d, lane, lift, pitch, follow] of views) {
      const delta = metres - centre;
      if (delta <= -lead || delta >= release) continue;
      const t = delta / (delta < 0 ? lead : release);
      const blend = Math.cos((t * Math.PI) / 2) ** 2;
      const rider = this.course.place(metres, 0, this.riderPlace);
      const target = this.course.place(d, lane, this.targetPlace);
      roadView(
        camera,
        ahead,
        rider,
        target.x,
        target.z,
        blend,
        lift,
        pitch,
        follow,
        d === 6140 || d === 5550 ? 'right' : 'forward',
      );
      break;
    }
  }
  private readonly riderPlace = { x: 0, y: 0, z: 0, heading: 0, pitch: 0 };
  private readonly targetPlace = { x: 0, y: 0, z: 0, heading: 0, pitch: 0 };

  update(metres: number, seconds: number, x: number, y: number, z: number) {
    this.sky.position.set(x, y + 395, z);
    this.crossing.visible = Math.abs(metres - 3592) < 355;
    this.marshal.visible = Math.abs(metres - 6120) < 230;
    const v = tramOffset(seconds);
    this.tram.position.set(0.47 * v, 0.058 + 0.024 * 0.47 * v, -v);
    this.flag.rotation.y = 0.85 + 0.52 * Math.sin(seconds * 2.5);
    this.flag.rotation.z = 0.14 + 0.24 * Math.cos(seconds * 1.72);
    this.boards.update(metres, seconds);
    this.drift.value = seconds * 0.115;
    this.light.value = 1.02 + 0.042 * Math.sin(seconds * 0.11);
    this.sky.material.color.setScalar(this.light.value);
  }

  report() {
    return {
      tramPosition: this.crossing.visible ? this.tram.position.z : null,
      flagAngle: this.marshal.visible ? this.flag.rotation.y : null,
      sunbreak: this.light.value,
    };
  }
  dispose() {
    this.root.removeFromParent();
    this.tram.geometry.dispose();
    this.tram.material.dispose();
    this.boards.dispose();
    this.flag.geometry.dispose();
    this.flag.material.dispose();
    this.sky.geometry.dispose();
    this.sky.material.dispose();
    this.panorama.dispose();
    this.moor.dispose();
  }
}
