import { canvasTexture } from './world-kit';
import { RepeatWrapping } from 'three/webgpu';

// One repeat covers 7.2 m in both directions. The same seed is used for
// the high and low tiers so the lane edges stay fixed between previews.
export function fieldMargin(grass: boolean) {
  const t = canvasTexture(512, 512, (g) => {
    let seed = 424;
    function random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    g.fillStyle = grass ? '#969243' : '#c9a978';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 16500; i++) {
      const x = random() * 512,
        y = random() * 512;
      const angle = random() * Math.PI;
      const length = grass ? 2 + random() * 14 : 1 + random() * 4;
      g.strokeStyle = grass
        ? random() < 0.5
          ? '#45482545'
          : '#ffde9167'
        : random() > 0.35
          ? '#7a564032'
          : '#fff5d173';
      g.lineWidth = 0.41 + random() * 2.17;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + length * Math.cos(angle), y + length * Math.sin(angle));
      g.stroke();
    }
    for (let i = 0; i < (grass ? 58 : 223); i++) {
      const x = random() * 512,
        y = random() * 512;
      const radius = random() * 3.11 + 0.56;
      g.fillStyle = '#62442b85';
      g.fillRect(x - 0.65, y + 0.65, radius * 1.61, radius);
      g.fillStyle = grass ? '#e9ba61' : '#f4d6a2';
      g.fillRect(x, y, radius * 1.61, radius * 0.91);
    }
  });
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}
// Small unlit patches soften the joins at roots and around the hive supports.
export function contactShade() {
  return canvasTexture(96, 96, (g) => {
    const falloff = g.createRadialGradient(48, 48, 0, 48, 48, 48);
    falloff.addColorStop(0, '#241922ba');
    falloff.addColorStop(0.58, '#30243475');
    falloff.addColorStop(1, '#45365800');
    g.fillStyle = falloff;
    g.fillRect(0, 0, 96, 96);
  });
}

// Spent seed heads and a few small poppies break up the gravel margin.
export function dryGrass() {
  return canvasTexture(256, 128, (g) => {
    for (let i = 0; i < 185; i++) {
      const root = 130 + 86 * Math.sin(5.432 * i);
      const top = root + 33 * Math.cos(2.45 * i);
      const y = 12 + 84 * Math.abs(Math.sin(37.812 * i));
      g.strokeStyle = i % 3 === 0 ? '#78813b' : i % 3 === 1 ? '#cbae52' : '#978245';
      g.lineWidth = 2.4;
      g.beginPath();
      g.moveTo(root, 128);
      g.quadraticCurveTo((root + top) / 2, 85, top, y);
      g.stroke();
      if (i % 5 === 0) {
        g.fillStyle = i % 41 === 0 ? '#ed5920' : '#e2c27a';
        g.beginPath();
        g.ellipse(top, y, i % 41 === 0 ? 6 : 2, 6, (top - root) * 0.012, 0, Math.PI * 2);
        g.fill();
      }
    }
  });
}
