import {
  DoubleSide,
  Group,
  MeshLambertMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  Sprite,
  SpriteMaterial,
  type Texture,
} from 'three/webgpu';
import { canvasTexture } from './world-kit';

/** A seamless 3.2 m square of local, uneven setts. The same atlas serves every sector chunk. */
export function arenbergPave(texture: Texture) {
  let state = 2071;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(1 / 3.2, 1 / 3.2);
  const material = new MeshLambertMaterial({ map: texture, side: DoubleSide });
  const leaves = canvasTexture(128, 128, (g) => {
    // Seeded oak and birch leaflets leave a broken canopy edge on either face.
    g.fillStyle = '#d4d2af';
    for (let i = 0; i < 390; i++) {
      const angle = random() * Math.PI * 2,
        rad = Math.sqrt(random());
      const x = 64 + Math.cos(angle) * rad * 61,
        y = 65 + Math.sin(angle) * rad * 58;
      const tone = 178 + Math.floor(random() * 77);
      g.fillStyle = 'rgb(' + [tone, tone, tone - 19].join(',') + ')';
      g.beginPath();
      g.ellipse(x, y, 2 + random() * 3.8, 1.3 + random() * 2.2, angle, 0, Math.PI * 2);
      g.fill();
    }
  });
  const foliage = new MeshLambertMaterial({
    map: leaves,
    vertexColors: true,
    side: DoubleSide,
    alphaTest: 0.46,
  });
  const dust = canvasTexture(32, 32, (g) => {
    const haze = g.createRadialGradient(16, 17, 1, 16, 17, 15);
    haze.addColorStop(0, 'rgba(181,171,143,.30)');
    haze.addColorStop(0.55, 'rgba(171,162,143,.14)');
    haze.addColorStop(1, 'rgba(170,163,154,0)');
    g.fillStyle = haze;
    g.fillRect(0, 0, 32, 32);
  });
  const sprayMaterial = new SpriteMaterial({ map: dust, transparent: true, depthWrite: false });
  const trail = new Group();
  const puffs = Array.from({ length: 5 }, () => new Sprite(sprayMaterial));
  trail.add(...puffs);
  const sector = (distance: number) => distance >= 320 && distance < 2720;
  return {
    material,
    foliage,
    trail,
    wheelRise(distance: number) {
      return sector(distance)
        ? 0.012 * Math.sin(distance * 11.3) + 0.006 * Math.sin(distance * 17.9)
        : 0;
    },
    updateTrail(distance: number, time: number, moving: boolean) {
      trail.visible = moving && sector(distance);
      if (!trail.visible) return;
      puffs.forEach((puff, i) => {
        const t = (time * 1.36 + i / puffs.length) % 1;
        const size = 0.67 * Math.sin(Math.PI * t);
        puff.scale.set(size * 1.4, size, 1);
        puff.position.set(0.11 * Math.sin(i * 2.3) + 0.24 * t, 0.13 + 0.57 * t, 0.79 + 2.05 * t);
      });
    },
    dispose() {
      trail.removeFromParent();
      sprayMaterial.dispose();
      dust.dispose();
      leaves.dispose();
      foliage.dispose();
      material.dispose();
    },
  };
}
