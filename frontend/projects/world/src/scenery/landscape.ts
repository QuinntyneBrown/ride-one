import {
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  MeshStandardNodeMaterial,
  MeshLambertNodeMaterial,
  MeshBasicNodeMaterial,
  PlaneGeometry,
  Vector3,
  type Material,
  type Node,
  type DataTexture,
  type BufferGeometry,
} from 'three/webgpu';
import { cameraPosition, color, positionWorld, texture, uv, vertexColor, vec3 } from 'three/tsl';
import { courseLook, type Course, type CourseFile } from './course';
import { loadScenicModels } from './world-street-models';

// Horizon, upper sky, direct and bounced light. Keep the map's own gradient
// and weather, tinting its stops in linear light rather than replacing the sky.
const palettes = new Map<string, number[]>([
  ['harvest', [0xffaf57, 0x2a698f, 0xffba60, 0x976147]],
  ['dusk', [0xff9f77, 0x303467, 0xffb062, 0x594973]],
  ['ember', [0xff8953, 0x28265c, 0xff903e, 0x784961]],
  ['night', [0x51397e, 0x030522, 0xa1caff, 0x251942]],
  ['alpine', [0xc2e6fe, 0x0a4792, 0xffe2ac, 0x61748c]],
  ['blush', [0xffb090, 0x534579, 0xffb377, 0x925e75]],
  ['dawn', [0xffb17b, 0x386f98, 0xffc478, 0x6b6888]],
  ['marine', [0x8ee1eb, 0x005099, 0xffdd9c, 0x40839c]],
  ['arena', [0xead6be, 0x768381, 0xffdfad, 0x5c5364]],
  ['jungle', [0xffd57b, 0x057c90, 0xffd896, 0x3a634e]],
  ['mist', [0xb6d1d1, 0x436385, 0xffe1b4, 0x475c69]],
  ['desert', [0xffb268, 0x0e5a97, 0xffbf6f, 0xb9704a]],
  ['storm', [0xb6c9d7, 0x253c58, 0xe0e9ff, 0x4a5464]],
  ['festival', [0xffcf94, 0x0d6097, 0xffd679, 0x865775]],
  ['frost', [0xffddcb, 0x456998, 0xffe3ba, 0x697da0]],
]);

export function illuminate(file: CourseFile): CourseFile {
  const palette = palettes.get(file.atmosphere ?? '');
  if (!palette) return file;
  const [horizon, high, direct, ground] = palette.map((c) => new Color(c)) as [
    Color,
    Color,
    Color,
    Color,
  ];
  const look = courseLook(file);
  const tint = (hex: number, c: Color, amount: number) =>
    '#' + new Color(hex).lerp(c, amount).getHexString();
  const sky = look.sky.map((hex, i) => {
    const t = i / (look.sky.length - 1);
    return tint(hex, horizon.clone().lerp(high, Math.sqrt(t)), 0.48 + 0.35 * t);
  });
  return {
    ...file,
    sky,
    haze: tint(look.haze, horizon, 0.37),
    light: {
      colour: tint(look.light.colour, direct, 0.64),
      intensity: look.light.intensity * 1.14,
    },
    fill: [tint(look.fill[0], high, 0.27), tint(look.fill[1], ground, 0.54)],
  };
}

type Layer = NonNullable<CourseFile['landscape']>[number];
interface Batch {
  mesh: InstancedMesh;
  layer: Layer;
}

function first(sites: readonly number[], start: number) {
  let l = 0,
    r = sites.length / 3;
  while (l < r) {
    const mid = (l + r) >>> 1;
    if (sites[mid * 3]! < start) l = mid + 1;
    else r = mid;
  }
  return l * 3;
}

/** A moving window of fixed Blender placements. Range changes do not rebuild
 * scenery or re-seed the planting. One draw per species plus contact shadows. */
export class Landscape {
  readonly root = new Group();
  readonly solar: boolean;
  private readonly batches: Batch[] = [];
  private readonly paint = new MeshLambertNodeMaterial({ side: DoubleSide, flatShading: true });
  private readonly contact = new MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
  });
  private readonly footprints: InstancedMesh;
  private readonly matrix = new Matrix4();
  private readonly size = new Vector3();
  private readonly point = { x: 0, y: 0, z: 0, heading: 0, pitch: 0 };
  private land?: MeshLambertNodeMaterial;
  private cell = NaN;
  private low = false;
  static async load(course: Course) {
    const layers = course.file.landscape!;
    const models = await loadScenicModels(layers.map((l) => l.model));
    return new Landscape(course, layers, models);
  }
  private constructor(
    private readonly course: Course,
    layers: readonly Layer[],
    models: Map<string, BufferGeometry>,
  ) {
    const file = course.file;
    this.solar =
      !file.night && !['night', 'arena', 'storm', 'mist'].includes(file.atmosphere ?? '');
    const tint = vertexColor().rgb;
    // Three glass colours reserved by the lamp maker. Preserve the local
    // lighting on foliage, stone and the painted body of each fixture.
    const glass = [0xffe6ab, 0x6cffff, 0xff40bc].map((c) =>
      tint.sub(color(c).rgb).length().smoothstep(0.007, 0.018).oneMinus(),
    );
    this.paint.colorNode = tint;
    this.paint.emissiveNode = tint
      .mul(glass[0]!.add(glass[1]!).add(glass[2]!))
      .mul(file.atmosphere === 'night' ? 4 : 1.6);
    this.contact.colorNode = color(0x121321);
    this.contact.opacityNode = uv().sub(0.5).length().smoothstep(0.04, 0.5).oneMinus().mul(0.44);
    const footprint = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    this.footprints = new InstancedMesh(footprint, this.contact, layers.length * 32);
    this.footprints.frustumCulled = false;
    this.root.add(this.footprints);
    for (const layer of layers) {
      const geometry = models.get(layer.model);
      if (!geometry) continue;
      const mesh = new InstancedMesh(geometry, this.paint, 32);
      mesh.frustumCulled = false;
      mesh.name = layer.model;
      this.batches.push({ mesh, layer });
      this.root.add(mesh);
    }
    this.update(0, true);
  }
  surface(materials: Record<string, Material>, detail: DataTexture) {
    // Add aggregate at two physical scales to the existing surface colour.
    // Preserve all the local lane markings, wet reflections and baked shadows.
    const road = positionWorld.xz;
    const coarse = texture(detail, road.mul(0.13));
    const fine = texture(detail, road.mul(0.54));
    const gritScale = fine.r.mul(0.68).add(coarse.r.mul(0.55)).add(coarse.g.mul(0.34)).add(0.09);
    const ray = positionWorld.sub(cameraPosition).normalize();
    const lit = ray.xz
      .normalize()
      .dot(vec3(...this.course.file.sun).xz.normalize())
      .max(0)
      .pow(28);
    const skyLight = lit.mul(ray.y.abs().oneMinus().pow(5)).mul(fine.r.mul(0.15).add(0.06));
    const direct = color(this.course.file.light?.colour ?? '#ffdab0').rgb;
    const affected = new Set<Material>();
    for (const [name, material] of Object.entries(materials)) {
      if (
        affected.has(material) ||
        !(
          material instanceof MeshBasicNodeMaterial || material instanceof MeshStandardNodeMaterial
        ) ||
        !material.colorNode
      )
        continue;
      if (
        /(Asphalt|Road|Tarmac|Pavement|Paving|Ground|Setts|Cycleway|Clinker|Street|Cobble|Pave|Roadway|Drive|Gravel|Trail|TrackBed|Terrace|Path)$/.test(
          name,
        )
      ) {
        const base = (material.colorNode as Node<'vec3'>).rgb;
        material.colorNode = base.mul(gritScale).add(this.solar ? direct.mul(skyLight) : vec3(0));
        affected.add(material);
      }
    }
    // Only the stock vertex-painted terrain. Keep bespoke cliffs, fields,
    // course shaders and streets with their own lamp lighting intact.
    const land = materials['Land'];
    if (!(land instanceof MeshLambertMaterial) || land.map || !land.vertexColors) return;
    const p = positionWorld.xz.add(positionWorld.y.mul(0.51));
    const grit = texture(detail, p.mul(0.35));
    const broad = texture(detail, p.mul(0.036)).g;
    this.land = new MeshLambertNodeMaterial({ flatShading: true, side: land.side });
    this.land.colorNode = vertexColor().rgb.mul(grit.r.mul(0.65).add(broad.mul(0.8)).add(0.23));
    materials['Land'] = this.land;
  }
  update(metres: number, low: boolean) {
    const lap = this.course.file.scenicLap;
    const cell = Math.floor(metres / 4) * 4;
    if (this.cell === cell && this.low === low) return;
    this.cell = cell;
    this.low = low;
    const m = this.matrix;
    let shadows = 0;
    for (const { mesh, layer } of this.batches) {
      const tree = layer.kind === 'tree',
        fixed = layer.kind === 'fixture';
      const near = cell - 22;
      const far = cell + (low ? 64 : tree ? 205 : fixed ? 145 : 108);
      const sites = layer.sites;
      let count = 0;
      // A closed circuit can cross station zero. Visit each physical site once.
      const loop = lap ? Math.floor(near / lap) : 0;
      for (let turn = loop; turn <= loop + (lap ? 1 : 0); turn++) {
        const shift = turn * (lap ?? 0);
        for (let i = first(sites, near - shift); i < sites.length && count < 32; i += 3) {
          const at = sites[i]!;
          const distance = at + shift - near;
          if (at + shift > far || (lap && distance >= lap)) break;
          const offset = sites[i + 1]!;
          const p = this.course.place(at, 0, this.point);
          const x = p.x + Math.cos(p.heading) * offset,
            z = p.z - Math.sin(p.heading) * offset;
          const y = p.y + sites[i + 2]!;
          const scale = fixed ? 1 : 0.91 + 0.15 * Math.sin(at * 12.19);
          const yaw =
            p.heading +
            (offset > 0 ? Math.PI : 0) +
            (fixed ? 0 : tree ? at * 2.4 : 0.42 * Math.sin(at * 5));
          m.makeRotationY(yaw).scale(this.size.setScalar(scale)).setPosition(x, y, z);
          mesh.setMatrixAt(count++, m);
          if (at + shift - cell < 65) {
            m.makeRotationY(p.heading).multiply(this.pitch.makeRotationX(p.pitch));
            m.scale(this.size.set(tree ? 4 : 1.8, 1, tree ? 4 : 2.6)).setPosition(x, y + 0.032, z);
            this.footprints.setMatrixAt(shadows++, m);
          }
        }
      }
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
    }
    this.footprints.count = shadows;
    this.footprints.instanceMatrix.needsUpdate = true;
  }
  private readonly pitch = new Matrix4();
  dispose() {
    this.root.clear();
    for (const { mesh } of this.batches) {
      mesh.geometry.dispose();
      mesh.dispose();
    }
    this.footprints.geometry.dispose();
    this.footprints.dispose();
    this.paint.dispose();
    this.contact.dispose();
    this.land?.dispose();
  }
}
