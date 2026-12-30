import {
  type BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  type Group,
  InstancedMesh,
  type Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  Vector3,
} from 'three/webgpu';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/** Keep just the requested Blender models, in metres with Y up and the base at ground level. */
export async function loadScenicModels(
  names: readonly string[],
): Promise<Map<string, BufferGeometry>> {
  const library = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .loadAsync('worlds/scenic-library.glb')
    .catch(() => null);
  // The base road must still load when the optional scenery is unavailable offline.
  if (!library) return new Map<string, BufferGeometry>();
  const { scene } = library;
  scene.updateMatrixWorld();
  const models = new Map<string, BufferGeometry>();
  const materials = new Set<Material>();
  const geometries = new Set<BufferGeometry>();
  scene.traverse((part) => {
    if (!(part instanceof Mesh)) return;
    for (const material of [part.material].flat()) materials.add(material);
    geometries.add(part.geometry);
    if (!names.includes(part.name)) return;
    const geometry: BufferGeometry = part.geometry.clone();
    // Meshopt can store positions as normalized integers. Expand before applying the
    // glTF node's scale and offset so tall trees don't clamp at one metre.
    for (const key of ['position', 'normal']) {
      const source = geometry.getAttribute(key);
      if (!source || source.array instanceof Float32Array) continue;
      const decoded = new Float32BufferAttribute(new Float32Array(source.count * 3), 3);
      for (let i = 0; i < source.count; i++) {
        decoded.setXYZ(i, source.getX(i), source.getY(i), source.getZ(i));
      }
      geometry.setAttribute(key, decoded);
    }
    geometry.applyMatrix4(part.matrixWorld);
    if (!geometry.hasAttribute('normal')) geometry.computeVertexNormals();
    models.set(part.name, geometry);
  });
  scene.clear();
  for (const geometry of geometries) geometry.dispose();
  for (const material of materials) material.dispose();
  return models;
}

export interface StreetPlanting {
  name: string;
  offset: number;
  x: number;
  y: number;
  scale?: number;
  yaw?: number;
}

/** One batch per model. Offsets follow the street's loop, never the independent traffic clock. */
export function streetPlantings(
  parent: Group,
  models: Map<string, BufferGeometry>,
  spots: StreetPlanting[],
  loop: number,
  section = 0,
) {
  const material = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
  const batches = Array.from(models, ([name, geometry]) => {
    const sites = spots.filter((spot) => spot.name === name);
    const mesh = new InstancedMesh(geometry, material, sites.length);
    mesh.name = name;
    mesh.frustumCulled = false;
    parent.add(mesh);
    return { mesh, sites };
  });
  const matrix = new Matrix4();
  const size = new Vector3();
  return {
    place(s: number, heightAt: (ahead: number) => number) {
      for (const { mesh, sites } of batches) {
        let count = 0;
        for (const spot of sites) {
          const ahead = ((((spot.offset - s + 24) % loop) + loop) % loop) - 24;
          if (ahead > 150) continue;
          let height = heightAt(ahead);
          if (section) {
            // Caribana's asphalt and pavement are sheared together along 24 m chords.
            const local = spot.offset % section;
            const start = ahead - local;
            const base = heightAt(start);
            height = base + (heightAt(start + section) - base) * (local / section);
          }
          matrix.makeRotationY(spot.yaw ?? 0);
          matrix.scale(size.setScalar(spot.scale ?? 1));
          matrix.setPosition(spot.x, height + spot.y, -ahead);
          mesh.setMatrixAt(count++, matrix);
        }
        mesh.count = count;
        mesh.instanceMatrix.needsUpdate = true;
      }
    },
    dispose() {
      for (const { mesh } of batches) {
        mesh.removeFromParent();
        mesh.dispose();
        mesh.geometry.dispose();
      }
      material.dispose();
    },
  };
}
