import {
  CanvasTexture,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  type Material,
} from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const SECTION = 24;
const LOOP = 360;
const DRAW_AHEAD = 160;
const MARCH_METRES_PER_SECOND = 0.6;

/** The authored blocks have local origins on the road centre at the start of each section. */
export async function loadTabletCaribana(disposables: { dispose(): void }[]) {
  const loader = new GLTFLoader();
  const [asset, boulevard] = await Promise.all([
    loader.loadAsync('worlds/caribana/caribana-tablet.glb'),
    loader.loadAsync('worlds/caribana/boulevard.glb'),
  ]);
  const track = (texture: CanvasTexture) => {
    disposables.push(texture);
    return texture;
  };
  const group = new Group();
  // One feathered contact patch on the same plane as the tyres, independent of bike lean.
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(32, 64);
  ctx.translate(1, 1);
  const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  shade.addColorStop(0, 'rgba(0,0,0,0.64)');
  shade.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = shade;
  ctx.fillRect(-1, -1, 2, 2);
  const patch = new Mesh(
    new PlaneGeometry(1.05, 2.45).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({
      map: track(new CanvasTexture(canvas)),
      transparent: true,
      depthWrite: false,
    }),
  );
  group.add(patch);
  disposables.push(patch.geometry, patch.material);
  const deck = { height: 0, pitch: 0 };
  const backdrop: Mesh[] = [];
  const sections: { mesh: Mesh; start: number; marching: boolean }[] = [];
  // Share one mesh across the loop. Its lane paint and rail banners follow each
  // asphalt section’s shear and culling, never the independent march.
  const strip = boulevard.scene.children[0] as Mesh;
  const paints = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
  disposables.push(strip.geometry, paints, ...[strip.material].flat());
  const marker = new Mesh(strip.geometry, paints);
  for (let start = 0; start < LOOP; start += SECTION) {
    const mesh = start === 0 ? marker : marker.clone();
    group.add(mesh);
    sections.push({ mesh, start, marching: false });
  }
  let march = 0;
  const materials = new Set<Material>();
  for (const part of asset.scene.children) {
    const mesh = part as Mesh;
    if (!mesh.isMesh) continue;
    // Unlit GLB meshes omit normals, but the Low outline pass reads them.
    if (!mesh.geometry.hasAttribute('normal')) mesh.geometry.computeVertexNormals();
    const placed = mesh.clone();
    group.add(placed);
    disposables.push(mesh.geometry);
    for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      materials.add(material);
    }
    if (mesh.name === 'Toronto_skyline') {
      // RoadBend attaches its vertex shader to materials. Give the skyline its own copy.
      placed.material = (mesh.material as Material).clone();
      disposables.push(placed.material);
      backdrop.push(placed);
    } else {
      sections.push({
        mesh: placed,
        start: -mesh.position.z,
        marching: mesh.name.startsWith('Mas_'),
      });
    }
  }
  for (const material of materials) {
    const map = (material as Material & { map?: { dispose(): void } }).map;
    if (map) disposables.push(map);
  }
  disposables.push(...materials);
  return {
    group,
    deck,
    backdrop,
    setTime(seconds: number) {
      march = (seconds * MARCH_METRES_PER_SECOND) % LOOP;
    },
    place(distance: number, heightAt: (ahead: number) => number) {
      for (const section of sections) {
        const start = section.start + (section.marching ? march : 0);
        const ahead = ((((start - distance + 48) % LOOP) + LOOP) % LOOP) - 48;
        const mesh = section.mesh;
        mesh.visible = ahead >= -48 && ahead < DRAW_AHEAD;
        if (!mesh.visible) continue;
        const height = heightAt(ahead);
        const rise = heightAt(ahead + SECTION) - height;
        mesh.position.set(0, height, -ahead);
        if (mesh.name.startsWith('Asphalt_') && ahead <= 0 && ahead > -SECTION) {
          // The authored 24 m strip sits 35 mm above the terrain. Interpolate on its
          // actual chord so the rear wheel cannot sink into a crest.
          deck.height = height - (ahead * rise) / SECTION + 0.035;
          deck.pitch = Math.atan(rise / SECTION);
          patch.position.y = deck.height + 0.005;
          patch.rotation.x = deck.pitch;
        }
        // Shear the section to grade so neighbouring end points meet on every frame.
        mesh.matrixAutoUpdate = false;
        mesh.matrix.makeShear(0, 0, 0, 0, 0, -rise / SECTION);
        mesh.matrix.setPosition(mesh.position);
        mesh.matrixWorldNeedsUpdate = true;
      }
    },
  };
}
