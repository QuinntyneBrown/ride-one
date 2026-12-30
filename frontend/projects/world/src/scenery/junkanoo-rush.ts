import { GROUPS, JunkanooLandmarks } from './junkanoo-landmarks';
import { color, mix, positionLocal, positionWorld, texture, uniform, vec3 } from 'three/tsl';
import type { Vector3 } from 'three/webgpu';
import {
  BoxGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  Object3D,
  PlaneGeometry,
  MirroredRepeatWrapping,
  RepeatWrapping,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
} from 'three/webgpu';
import type { Course, CoursePlace } from './course';
import { canvasTexture } from './world-kit';

const place = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });

export class JunkanooRush {
  readonly root = new Group();
  private readonly dawn = uniform(0);
  private readonly sky = new MeshBasicNodeMaterial({
    side: DoubleSide,
    fog: false,
    depthWrite: false,
  });
  private readonly dome = new Mesh(new SphereGeometry(6700, 48, 16), this.sky);
  private readonly road = new MeshBasicNodeMaterial({ side: DoubleSide });
  private readonly fronts = new MeshBasicMaterial({ side: DoubleSide, color: 0xf9dabc });
  private readonly spectators = new MeshBasicMaterial({
    side: DoubleSide,
    alphaTest: 0.46,
    color: 0xe7cbdd,
  });
  readonly materials = {
    Ground: this.road,
    BayStreetShops: this.fronts,
    BayStreetStands: this.spectators,
  };
  private readonly grain = canvasTexture(512, 512, (g) => {
    let seed = 2146;
    const rnd = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
    // Warm interlocking pavers under the lamps. Start before the edge
    // so the running bond can repeat on a square texture.
    g.fillStyle = '#4f3940';
    g.fillRect(0, 0, 512, 512);
    const stone = ['#866054', '#85655d', '#80605e', '#73535a', '#91665a', '#7b5251'];
    for (let row = 0; row < 32; row++) {
      for (let col = -1; col < 16; col++) {
        const x = col * 32 + (row % 2) * 16,
          y = row * 16;
        g.fillStyle = '#b3846c';
        g.fillRect(x, y, 31, 15);
        g.fillStyle = stone[Math.floor(rnd() * stone.length)]!;
        g.fillRect(x + 0.75, y + 0.75, 30, 14);
      }
    }
    g.globalAlpha = 0.37;

    for (let i = 0; i < 17000; i++) {
      const x = rnd() * 512,
        y = rnd() * 512;
      g.fillStyle = i % 2 ? '#594f59' : '#453f49';
      g.fillRect(x, y, 1 + rnd() * 2, 1.6);
    }
    g.globalAlpha = 1;
    const paper = ['#ff8f42', '#ffdd4f', '#2fd9d6', '#ef408a', '#7bc64b', '#ffefc4'];
    for (let i = 0; i < 570; i++) {
      g.save();
      g.translate(rnd() * 512, rnd() * 512);
      g.rotate(rnd() * Math.PI);
      g.fillStyle = paper[i % paper.length]!;
      g.fillRect(0, 0, 1.4 + rnd() * 5, 0.9 + rnd() * 2);
      g.restore();
    }
  });
  private readonly cloud = canvasTexture(256, 256, (g) => {
    g.fillStyle = '#000';
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 96; i++) {
      const x = 127 + 118 * Math.sin(i * 372.5),
        y = 129 + 119 * Math.sin(i * 755.327);
      const r = 17 + 17 * Math.cos(i * 1.62);
      const veil = g.createRadialGradient(x, y, 0, x, y, r);
      veil.addColorStop(0, 'rgba(255,255,255,.55)');
      veil.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = veil;
      g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
  });
  private readonly shade = canvasTexture(64, 64, (g) => {
    const shadow = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    shadow.addColorStop(0, 'rgba(18,8,28,.78)');
    shadow.addColorStop(0.49, 'rgba(28,16,39,.49)');
    shadow.addColorStop(1, 'rgba(38,19,50,0)');
    g.fillStyle = shadow;
    g.fillRect(0, 0, 64, 64);
  });
  private readonly shadows = new InstancedMesh(
    new PlaneGeometry(1, 1),
    new MeshBasicMaterial({ map: this.shade, transparent: true, depthWrite: false }),
    76,
  );
  private readonly joint = new Object3D();
  private readonly pose = place();
  private readonly poles = new InstancedMesh(
    new BoxGeometry(),
    new MeshBasicMaterial({ color: 0xe6cd98 }),
    24,
  );
  private readonly landmarks: JunkanooLandmarks;
  private readonly costumes: InstancedMesh<PlaneGeometry, MeshBasicMaterial>[] = [];
  private readonly counts = [0, 0, 0, 0];
  private readonly flagPrint = canvasTexture(192, 96, (g) => {
    g.fillStyle = '#29a5ae';
    g.fillRect(0, 0, 192, 96);
    g.fillStyle = '#efc34b';
    g.fillRect(0, 32, 192, 32);
    g.fillStyle = '#292633';
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(80, 48);
    g.lineTo(0, 96);
    g.fill();
  });
  private readonly flags = new InstancedMesh(
    new PlaneGeometry(1, 1),
    new MeshBasicMaterial({ map: this.flagPrint, side: DoubleSide }),
    32,
  );
  private readonly banners = GROUPS.map(({ name, field, ink }) => {
    const map = canvasTexture(512, 128, (g) => {
      g.fillStyle = field;
      g.fillRect(0, 0, 512, 128);
      g.strokeStyle = ink;
      g.lineWidth = 6;
      g.strokeRect(5, 6, 502, 116);
      g.fillStyle = ink;
      g.textAlign = 'center';
      g.font = 'bold 67px sans-serif';
      g.fillText(name, 256, 86, 398);
      for (let i = 0; i < 24; i++) {
        g.fillRect(17 + i * 20, 12 + (i % 2) * 4, 11, 7);
        g.fillRect(17 + i * 20, 106 - (i % 2) * 4, 11, 7);
      }
      for (const x of [33, 479]) {
        g.save();
        g.translate(x, 64);
        g.rotate(Math.PI / 4);
        g.fillRect(-10, -10, 20, 20);
        g.restore();
      }
    });
    const mesh = new Mesh(
      new PlaneGeometry(7.14, 1.74),
      new MeshBasicMaterial({ map, side: DoubleSide }),
    );
    this.root.add(mesh);
    return mesh;
  });
  static async load(course: Course) {
    const figures = await new TextureLoader().loadAsync('courses/junkanoo-costumes.webp');
    const rush = new JunkanooRush(course, figures);
    try {
      rush.fronts.map = await new TextureLoader().loadAsync('courses/junkanoo-shops.webp');
      // These two images use Blender's exported top-origin texture coordinates.
      rush.fronts.map.flipY = false;
      rush.fronts.map.colorSpace = SRGBColorSpace;
      rush.spectators.map = await new TextureLoader().loadAsync('courses/junkanoo-gallery.webp');
      rush.spectators.map.flipY = false;
      rush.spectators.map.colorSpace = SRGBColorSpace;
      return rush;
    } catch (error) {
      rush.dispose();
      throw error;
    }
  }
  private constructor(
    private readonly course: Course,
    private readonly figures: Texture,
  ) {
    this.landmarks = new JunkanooLandmarks(course);
    this.root.add(this.landmarks.root);
    figures.colorSpace = SRGBColorSpace;
    for (let i = 0; i < 4; i++) {
      const geometry = new PlaneGeometry(1, 1),
        coords = geometry.attributes['uv']!;
      for (let j = 0; j < coords.count; j++)
        coords.setX(j, (i + 0.008 + coords.getX(j) * 0.984) / 4);
      const material = new MeshBasicMaterial({
        map: figures,
        alphaTest: 0.42,
        side: DoubleSide,
        color: 0xd9cbd3,
      });
      const batch = new InstancedMesh(geometry, material, 100);
      batch.frustumCulled = false;
      this.costumes.push(batch);
      this.root.add(batch);
    }
    this.grain.wrapS = this.grain.wrapT = RepeatWrapping;
    this.road.colorNode = texture(this.grain, positionWorld.xz.mul(0.181)).rgb.mul(
      mix(color(0xb1a7a6), color(0xffe4c9), this.dawn),
    );
    // The sun is a direction, so its disc stays round as the camera swings
    // past the clock tower. Thin ribbons of cloud catch the warm lower light.
    const direction = positionLocal.normalize();
    const [x, y, z] = course.file.sun;
    const glare = direction.dot(vec3(x, y, z).normalize()).max(0);
    const elevation = direction.y.max(0);
    const high = elevation.smoothstep(0.025, 0.43);
    const night = mix(color(0x41284a), color(0x0c1335), high);
    const horizon = mix(color(0xffb967), color(0xfa8478), elevation.smoothstep(0, 0.23));
    const dawn = mix(horizon, color(0x4e6fb0), high);
    this.cloud.wrapT = this.cloud.wrapS = MirroredRepeatWrapping;
    const mist = texture(this.cloud, direction.xz.div(elevation.add(0.27)).mul(0.54)).r.mul(
      elevation.smoothstep(0.01, 0.155),
    );
    const clouds = mix(color(0x725979), color(0xffd89f), this.dawn);
    const halo = glare.pow(89).mul(0.69).add(glare.pow(16).mul(0.33));
    const sun = glare.smoothstep(0.99966, 0.99977).mul(1.58);
    this.sky.colorNode = mix(mix(night, dawn, this.dawn), clouds, mist.mul(0.62))
      .add(color(0xffbd5c).mul(halo.mul(this.dawn)))
      .add(color(0xffefb1).mul(sun.mul(this.dawn)));
    this.flags.frustumCulled = false;
    this.root.add(this.flags);
    this.dome.renderOrder = -0.5;
    this.root.add(this.dome);
    this.poles.frustumCulled = false;
    this.shadows.frustumCulled = false;
    this.root.add(this.poles, this.shadows);
  }
  private transform(
    p: CoursePlace,
    lane: number,
    y: number,
    along: number,
    w: number,
    h: number,
    z: number,
    tilt = 0,
  ) {
    const sin = Math.sin(p.heading),
      cos = Math.cos(p.heading);
    this.joint.position.set(
      p.x + lane * cos - along * sin,
      p.y + y,
      p.z - lane * sin - along * cos,
    );
    this.joint.rotation.set(0, p.heading, tilt, 'YXZ');
    this.joint.scale.set(w, h, z);
    this.joint.updateMatrix();
  }
  /** Project a soft contact shadow onto the slope under each pair of feet. */
  private shadow(p: CoursePlace, width: number) {
    this.joint.position.set(p.x, p.y + 0.017, p.z);
    this.joint.rotation.set(-Math.PI / 2 + p.pitch, p.heading, 0, 'YXZ');
    this.joint.scale.set(width, 1.18, 1);
    this.joint.updateMatrix();
    this.shadows.setMatrixAt(this.shadows.count++, this.joint.matrix);
  }
  private pole(place: CoursePlace, lane: number, height: number) {
    this.transform(place, lane, height * 0.5, 0, 0.053, height, 0.053);
    this.poles.setMatrixAt(this.poles.count++, this.joint.matrix);
  }
  private performer(p: CoursePlace, slot: number, h: number, w: number, bob: number, sway: number) {
    this.shadow(p, w * 1.16);
    this.transform(p, 0, h * 0.5 + bob, 0, w, h, 1, sway);
    const count = this.counts[slot]!;
    this.costumes[slot]!.setMatrixAt(count, this.joint.matrix);
    this.counts[slot] = count + 1;
  }
  update(metres: number, time: number) {
    this.flags.count = 0;
    this.counts.fill(0);
    this.poles.count = 0;
    this.shadows.count = 0;
    this.landmarks.update(metres, time);
    for (const feet of this.landmarks.feet)
      if (feet.group.visible) this.shadow(feet.place, feet.width);
    this.dawn.value = Math.max(0, Math.min(1, (metres / this.course.length - 0.38) / 0.59));
    const rider = this.course.place(metres, 0, this.pose);
    this.dome.position.set(rider.x, rider.y, rider.z);
    // Keep foreground musicians clear of the background ranks. The
    // spectator behind the fan and both harbour views need open sightlines.
    const first = Math.floor((metres - 11) / 3);
    for (let i = 0; i < 64; i++) {
      const id = first + i;
      const station = id * 3,
        side = id % 2 ? 1 : -1;
      if ((station >= 7216 && station <= 7293) || (station >= 12088 && station <= 12179)) continue;
      if (
        (station > 66 && station < 101 && side < 0) ||
        (station > 2301 && station < 2343) ||
        (station > 4751 && station < 4793) ||
        (station > 9471 && station < 9513)
      )
        continue;
      if (id % 7 === 0) {
        const flag = this.course.place(station, side * 5.14, this.pose);
        const wave = Math.sin(time * 3.6 + id * 0.81);
        this.pole(flag, 0, 3.32);
        const w = 1.1 - 0.17 * Math.abs(wave);
        this.transform(flag, w * 0.49, 3.01 + 0.054 * wave, 0, w, 0.58, 1, 0.09 * wave);
        this.flags.setMatrixAt(this.flags.count++, this.joint.matrix);
      }
      const beat = time * 2.7 + id * 1.47;
      const slot = Math.abs(id + 3 * Math.floor(id / 5)) % 4;
      const p = this.course.place(
        station + 0.2 * Math.sin(beat),
        side * (3.49 + Math.abs(id % 4) * 0.275),
        this.pose,
      );
      this.performer(
        p,
        slot,
        slot % 2 ? 1.95 : 2.29,
        slot % 2 ? 1.13 : 1.78,
        0.021 * Math.abs(Math.sin(beat)) - 0.017,
        0.036 * Math.sin(beat),
      );
    }
    GROUPS.forEach(({ at }, index) => {
      const banner = this.banners[index]!;
      banner.visible = Math.abs(metres - at) < 161;
      if (!banner.visible) return;
      const p = this.course.place(at + 28 + 0.61 * Math.sin(time * 0.67), 0, this.pose);
      const sway = 0.036 * Math.sin(time * 1.85);
      this.transform(p, 0, 4.38, 0, 1, 1, 1, sway);
      banner.position.copy(this.joint.position);
      banner.rotation.copy(this.joint.rotation);
      this.pole(p, -3.56, 5.24 - 3.56 * sway);
      this.pole(p, 3.56, 5.24 + 3.56 * sway);
    });
    this.flags.instanceMatrix.needsUpdate = true;
    this.poles.instanceMatrix.needsUpdate = true;
    this.shadows.instanceMatrix.needsUpdate = true;
    this.costumes.forEach((m, i) => {
      m.count = this.counts[i]!;
      m.instanceMatrix.needsUpdate = true;
    });
  }
  sightline(metres: number, camera: Vector3, ahead: CoursePlace, reducedMotion: boolean) {
    const p = this.course.place(metres, 0, this.pose);
    const wharf = metres > 11500;
    const focus = wharf ? 12120 : 7240;
    // Rotate on a fixed arc about the rear wheel. Follow a tangent parallel
    // to the sightline through the square, never looking back over the rider.
    const offset = metres - focus;
    const t = Math.max(0, 1 - Math.abs(offset) / (offset < 0 ? 125 : 102));
    const pan = reducedMotion ? 0 : t * t * (3 - 2 * t);
    const angle = pan * (wharf ? 1.03 : 0.81) + p.heading;
    const grade = Math.tan(p.pitch);
    const follow = 5.58,
      forward = 14;
    camera.set(
      p.x + follow * Math.sin(angle),
      p.y + 1.94 - grade * follow + pan * 0.14,
      p.z + follow * Math.cos(angle),
    );
    ahead.x = p.x - forward * Math.sin(angle);
    ahead.z = p.z - forward * Math.cos(angle);
    ahead.y = p.y + grade * forward + 0.11 + pan * 1.09;
  }
  report() {
    return this.landmarks.drawn;
  }
  dispose() {
    this.dome.geometry.dispose();
    this.sky.dispose();
    this.grain.dispose();
    this.cloud.dispose();
    this.shade.dispose();
    this.shadows.geometry.dispose();
    this.shadows.material.dispose();
    this.shadows.dispose();
    this.road.dispose();
    this.landmarks.dispose();
    this.poles.geometry.dispose();
    this.poles.material.dispose();
    this.poles.dispose();
    for (const mesh of this.costumes) {
      mesh.geometry.dispose();
      mesh.material.dispose();
      mesh.dispose();
    }
    for (const mesh of this.banners) {
      mesh.geometry.dispose();
      mesh.material.map?.dispose();
      mesh.material.dispose();
    }
    this.fronts.map?.dispose();
    this.fronts.dispose();
    this.spectators.map?.dispose();
    this.spectators.dispose();
    this.flags.geometry.dispose();
    this.flags.material.dispose();
    this.flags.dispose();
    this.flagPrint.dispose();
    this.figures.dispose();
  }
}
