import { aimAtLandmark } from './road-view';
import {
  CanvasTexture,
  Color,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  PlaneGeometry,
  RepeatWrapping,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import { color, mix, positionWorld, texture, sin, smoothstep, uv, vec2 } from 'three/tsl';
import type { Course, CoursePlace } from './course';
import type { CourseCyclistKit, RiderModel } from '../course-cyclist';
import type { RiderBatch } from './rider-batch';

// The stone lozenges and race banners have very different aspect ratios.
// One atlas keeps the lettering crisp on the nearest board in both detail modes.
function racePrint(boards: Texture) {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  const wine = '#8e162e',
    cream = '#fff9e5',
    black = '#221e26';
  for (let i = 0; i < 16; i++) {
    ctx.save();
    ctx.translate((i % 4) * 512, Math.floor(i / 4) * 256);
    const fill = (ink: string, x: number, y: number, w: number, h: number) => {
      ctx.fillStyle = ink;
      ctx.fillRect(x, y, w, h);
    };
    function text(title: string, y: number, size: number, ink = cream, x = 256, width = 446) {
      ctx.fillStyle = ink;
      ctx.textAlign = 'center';
      ctx.font = 'bold ' + size + 'px Arial, sans-serif';
      ctx.fillText(title, x, y, width);
    }
    fill(wine, 0, 0, 512, 256);
    fill(black, 0, 0, 512, 51);
    fill(cream, 0, 222, 512, 35);
    if (i === 0 || i === 1) {
      text('STRADE  BIANCHE', 39, 32);
      text(i === 0 ? '07' : '14', 174, 139, cream, 114, 150);
      fill(cream, 209, 72, 4, 124);
      text(i === 0 ? 'MONTE' : 'LE', 114, 48, cream, 351, 244);
      text(i === 0 ? 'SANTE MARIE' : 'TOLFE', 177, 56, cream, 351, 248);
      fill('#086b41', 0, 222, 171, 35);
      fill('#db1a35', 341, 222, 171, 35);
    } else if (i === 2 || i === 7 || i === 11) {
      text('SIENA', 41, 38);
      text(i === 2 ? '500 m' : i === 7 ? '100 m' : '50 m', 181, 138);
    } else if (i === 3 || i === 6) {
      text(i === 3 ? 'ARRIVO  ·  SIENA' : 'STRADE BIANCHE', 42, 46);
      text(i === 3 ? 'S I E N A' : '14    LE TOLFE', 190, 150);
      fill('#076834', 0, 222, 171, 35);
      fill('#e62638', 341, 222, 171, 35);
    } else if (i === 4 || i === 5) {
      fill(i === 4 ? wine : '#6d1026', 0, 0, 512, 256);
      fill(cream, 0, 222, 512, 6);
      text(i === 4 ? 'Strade Bianche' : '◆    S I E N A    ◆', 172, 118);
    } else if (i === 8 || i === 9) {
      const hue = i === 8 ? '#624967' : '#146976';
      fill('#e5dbbf', 0, 0, 512, 256);
      ctx.beginPath();
      for (const [x, y] of [
        [256, 9],
        [482, 32],
        [447, 121],
        [256, 145],
        [65, 121],
        [30, 32],
      ] as const)
        ctx.lineTo(x, y);
      ctx.fillStyle = hue;
      ctx.fill();
      fill(cream, 34, 51, 444, 59);
      text('★', 47, 36, cream);
      text('Strade Bianche', 99, 55, hue);
      text(i === 8 ? 'MONTE SANTE MARIE' : 'LE TOLFE', 192, 41, black);
      text(i === 8 ? 'ASCIANO' : 'SIENA', 228, 23, black);
    } else if (i === 10) {
      ctx.translate(256, 128);
      ctx.rotate(-Math.PI / 2);
      ctx.scale(0.53, 1.76);
      text('S T R A D E', 35, 104, cream, 0);
    } else {
      const board = boards.image as HTMLImageElement;
      ctx.drawImage(
        board,
        ((i - 12) * board.width) / 4,
        0,
        board.width / 4,
        board.height,
        0,
        0,
        512,
        256,
      );
    }
    ctx.restore();
  }
  const atlas = new CanvasTexture(canvas);
  atlas.flipY = false;
  atlas.colorSpace = SRGBColorSpace;
  return atlas;
}

// The approach to the Campo rises in the frame before the square opens out.
const views = [
  [120, 143, 2.7, 1.4],
  [1540, 1574, -21, 6.6],
  [3100, 3146, 16, 5.1],
  [4590, 4612, -1, 1.4],
  [6370, 6404, -2.2, 3.1],
  [7318, 7352, 0, 5.7],
  [8050, 8220, 24, 37],
  [8188, 8240, -2.5, 8.2],
] as const;
const scratch = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
export class SenesiSectors {
  readonly root = new Group();
  readonly materials = {
    CreteRidge: new MeshBasicNodeMaterial({ side: DoubleSide, fog: false }),
    WhiteGravel: new MeshBasicNodeMaterial({ side: DoubleSide }),
    SenesiFields: new MeshBasicNodeMaterial({ side: DoubleSide }),
    SectorBoards: new MeshBasicMaterial({ side: DoubleSide }),
    CampoBrick: new MeshBasicNodeMaterial({ side: DoubleSide }),
    ValCypresses: new MeshBasicNodeMaterial({ side: DoubleSide, alphaTest: 0.41 }),
    SienaFronts: new MeshBasicMaterial({ side: DoubleSide }),
    SectorTifosi: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.45 }),
  };
  private readonly dust: Sprite[] = [];
  private readonly dustPaint = new SpriteMaterial({
    color: 0xfff4e3,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });
  private readonly cloth = new PlaneGeometry(0.34, 0.57, 1, 1);
  private readonly silk = [0x00813d, 0xfff8df, 0xd90c28].map(
    (color) => new MeshBasicMaterial({ color, side: DoubleSide }),
  );
  private readonly flags = [6385, 6400, 6424, 8216, 8232, 8246].map((d, i) => ({
    d,
    lane: i % 2 ? -3.82 : 3.83,
    group: new Group(),
  }));
  private readonly riders: RiderModel[] = [];
  private readonly point = scratch();
  private readonly target = scratch();
  private readonly poses = {
    gravelCrank: null as number | null,
    dustTravel: null as number | null,
    tifosoFlag: null as number | null,
    campoFlag: null as number | null,
  };
  static async load(course: Course) {
    const loader = new TextureLoader();
    const results = await Promise.allSettled(
      [
        'strade-hills',
        'strade-gravel',
        'gardena-turf',
        'strade-boards',
        'strade-campo',
        'strade-tifosi',
        'galibier-cloud',
        'strade-cypress',
        'strade-facades',
      ].map((n) => loader.loadAsync('courses/' + n + '.webp')),
    );
    const maps = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const error = results.find((r) => r.status === 'rejected');
    if (error) {
      for (const m of maps) m.dispose();
      throw error.reason;
    }
    return new SenesiSectors(course, maps);
  }
  private constructor(
    private readonly course: Course,
    private readonly maps: Texture[],
  ) {
    for (const m of maps) {
      m.colorSpace = SRGBColorSpace;
      m.flipY = false;
    }
    const [sky, gravel, turf, boards, brick, fans, dust] = maps as [
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
    ];
    const atlas = racePrint(boards);
    this.maps.push(atlas);
    this.materials.SectorBoards.map = atlas;
    this.materials.SectorTifosi.map = fans;
    this.materials.SienaFronts.map = maps[8]!;
    const tree = texture(maps[7]!);
    this.materials.ValCypresses.colorNode = tree.rgb.mul(color(0x689593));
    this.materials.ValCypresses.opacityNode = tree.a.mul(
      smoothstep(-0.16, -0.01, tree.g.sub(tree.r)),
    );
    const ridge = texture(sky).rgb;
    this.materials.CreteRidge.colorNode = mix(
      color(0x579add),
      ridge,
      smoothstep(0.001, 0.24, uv().y),
    );

    gravel.wrapT = brick.wrapS = brick.wrapT = turf.wrapS = turf.wrapT = RepeatWrapping;
    const x = positionWorld.x,
      z = positionWorld.z;
    // Two feathered wheel paths wander through the loose aggregate.
    const lane = uv()
      .x.sub(0.5)
      .add(sin(uv().y.mul(0.59)).mul(0.037))
      .abs();
    const worn = smoothstep(0.012, 0.11, lane.sub(0.194).abs());
    const shoulder = smoothstep(0.36, 0.5, lane);
    const grit = texture(gravel).rgb;
    const path = grit
      .mul(mix(color(0xfffcf0).mul(1.46), color(0xe5ddcf), worn))
      .mul(shoulder.mul(-0.58).add(1));
    // Cypress shade follows the intervals between trees, fading out at both ends.
    const d = uv().y.oneMinus().mul(6.2);
    const shadow = (along: typeof d, across: typeof d) => {
      const avenue = smoothstep(1320, 1340, along).mul(smoothstep(1705, 1720, along).oneMinus());
      const blade = along.sub(across.add(4.91).mul(0.43)).sub(1332);
      return avenue
        .mul(smoothstep(-5.36, -4.68, across))
        .mul(smoothstep(4.8, 10.5, across).oneMinus())
        .mul(smoothstep(0.49, 0.904, sin(blade.mul(Math.PI / 4).add(Math.PI / 2))));
    };
    const shade = shadow(d, uv().x.sub(0.5).mul(5.44));
    this.materials.WhiteGravel.colorNode = path.mul(shade.mul(-0.67).add(1));

    // Grey staggered slabs on the racing line. The herringbone brick
    // texture is reserved for the fan to the side (U >= 2 in the mesh).
    const stone = vec2(x.mul(0.83).add(z.mul(0.55)), z.mul(2.32).sub(x.mul(1.54)));
    const row = stone.y.floor();
    const cell = vec2(stone.x.add(sin(row.mul(33)).mul(0.42)), stone.y);
    const edge = cell.fract().sub(0.5).abs();
    const joint = smoothstep(0.462, 0.495, edge.y).max(smoothstep(0.482, 0.499, edge.x));
    const shadeStone = sin(cell.x.floor().mul(5.15).add(row.mul(8.71)))
      .mul(0.126)
      .add(0.53);
    const paving = color(0x878482)
      .mul(shadeStone.add(grit.r.mul(0.57)))
      .mul(joint.mul(-0.47).add(1));
    this.materials.CampoBrick.colorNode = mix(
      paving,
      texture(brick, positionWorld.xz.mul(0.38)).rgb,
      smoothstep(1.15, 1.85, uv().x),
    );

    // Land UVs are signed metres across the road and distance along it.
    const along = uv().y.oneMinus().mul(128);
    const across = uv().x.mul(128);
    const grass = texture(turf, positionWorld.xz.mul(0.119)).rgb;
    const blades = texture(turf, positionWorld.zx.mul(0.58)).g;
    const fold = sin(x.mul(0.016).add(sin(z.mul(0.014)).mul(1.72))).add(
      sin(z.mul(0.032).add(x.mul(0.007))).mul(0.62),
    );
    const meadow = mix(color(0x447635), color(0x94a432), smoothstep(-0.69, 0.94, fold));
    const plot = sin(
      x
        .mul(0.048)
        .add(z.mul(0.059))
        .add(sin(z.mul(0.031))),
    );
    const crop = mix(meadow, color(0xb28b45), smoothstep(1.28, 1.37, fold.add(plot.mul(0.53))));
    const furrow = sin(
      x
        .mul(2.05)
        .add(z.mul(2.78))
        .add(sin(x.mul(0.074)).mul(4)),
    ).mul(0.069);
    const meadowLight = grass.g.mul(2.03).add(0.44).add(furrow).add(blades.mul(0.19));
    const margins = across
      .abs()
      .add(grass.r.mul(0.98))
      .add(sin(along.mul(0.55)).mul(0.27));
    const bank = mix(color(0x6a6227), color(0x476421), smoothstep(3.03, 4.55, margins));
    const ground = mix(bank, crop, smoothstep(5.11, 7.55, margins));
    this.materials.SenesiFields.colorNode = ground
      .mul(meadowLight)
      .mul(shadow(along, across).mul(-0.67).add(1));

    this.dustPaint.map = dust;
    for (let i = 0; i < 24; i++) {
      const cloud = new Sprite(this.dustPaint.clone());
      this.root.add(cloud);
      this.dust.push(cloud);
    }
    for (const { group } of this.flags) {
      for (let j = 0; j < 3; j++) {
        const strip = new Mesh(this.cloth, this.silk[j]!);
        group.add(strip);
      }
      this.root.add(group);
    }
    this.update(0, 0);
  }
  addRiders(kit: CourseCyclistKit, batch: RiderBatch) {
    for (const [i, c] of [0x064998, 0xd62229, 0xe4a911, 0x307269].entries()) {
      const rider = kit.make(new Color(c), 32 + i, true, 0.53);
      this.riders.push(rider);
      this.root.add(rider.group);
      batch.add(rider);
    }
  }
  update(metres: number, t: number) {
    const racing = metres > 4000 && metres < 5050,
      opening = metres < 500;
    for (const [i, rider] of this.riders.entries()) {
      rider.group.visible = racing || opening;
      if (!rider.group.visible) continue;
      const d = metres + 9 + i * 2.66 + 0.56 * Math.sin(t * 0.17 + i);
      const p = this.course.place(
        d,
        -1.04 + (i % 3) * 0.94 + 0.18 * Math.sin(t * 0.32 + i),
        this.point,
      );
      rider.group.position.set(p.x, p.y + 0.02, p.z);
      rider.group.rotation.set(p.pitch, p.heading, 0, 'YXZ');
      rider.pose(t * 8.4 + i * 1.57, 0.19 + 0.09 * Math.sin(t * 0.49 + i));
    }
    this.poses.gravelCrank = racing ? t * 8.4 : null;
    this.poses.dustTravel = null;
    for (const [i, cloud] of this.dust.entries()) {
      cloud.visible = racing || opening;
      if (!cloud.visible) continue;
      const j = i % 4;
      const age = (t * 1.09 + Math.floor(i / 4) / 6 + j * 0.17) % 1;
      const p = this.course.place(
        metres + 8.4 + j * 2.66 + 0.56 * Math.sin((t - age) * 0.17 + j) - age * 5.9,
        -1.04 + (j % 3) * 0.94 + 0.18 * Math.sin((t - age) * 0.32 + j) + age * 0.83,
        this.point,
      );
      cloud.position.set(p.x, p.y + 0.13 + age * 0.64, p.z);
      cloud.scale.set(0.45 + age * 3.56, 0.23 + age * 1.56, 1);
      cloud.material.opacity = 0.74 * Math.sin(age * Math.PI);
      if (i === 0) this.poses.dustTravel = cloud.position.x;
    }
    this.poses.tifosoFlag = null;
    this.poses.campoFlag = null;
    for (const { group, d, lane } of this.flags) {
      group.visible = metres > d - 135 && metres < d + 9;
      if (!group.visible) continue;
      const p = this.course.place(d, lane, this.point);
      group.position.set(p.x, p.y + 3.06, p.z);
      group.rotation.y = p.heading + (lane > 0 ? 0.74 : 2.4);
      // Chain rectangular strips at their shared edges, keeping the hoist fixed.
      let x = 0,
        z = 0;
      for (const [i, part] of group.children.entries()) {
        const bend = 0.49 * Math.sin(t * 4.13 + d - i * 0.95);
        const dx = 0.333 * Math.cos(bend),
          dz = -0.333 * Math.sin(bend);
        part.rotation.y = bend;
        part.position.set(x + dx / 2, 0.032 * Math.cos(d + t * 2 + i), z + dz / 2);
        x += dx;
        z += dz;
      }
      if (d < 7000) this.poses.tifosoFlag = z;
      else this.poses.campoFlag = z;
    }
  }
  frameView(metres: number, camera: Vector3, ahead: CoursePlace) {
    for (const [at, to, lane, lift] of views) {
      const gap = Math.abs(at - metres);
      if (gap > 50) continue;
      const r = this.course.place(metres, 0, this.point),
        p = this.course.place(to + metres - at, lane, this.target);
      const f = Math.min(1, (50 - gap) / 32);
      const w = f * f * (3 - 2 * f);
      aimAtLandmark(camera, ahead, r, p, w, lift, 2.35, 4.8, 18.8);
    }
  }
  report() {
    return this.poses;
  }
  dispose() {
    this.root.clear();
    for (const cloud of this.dust) cloud.material.dispose();
    for (const r of this.riders) for (const item of r.owned) item.dispose();
    this.riders.length = 0;
    for (const m of [
      this.cloth,
      this.dustPaint,
      ...this.silk,
      ...this.maps,
      ...Object.values(this.materials),
    ])
      m.dispose();
  }
}
