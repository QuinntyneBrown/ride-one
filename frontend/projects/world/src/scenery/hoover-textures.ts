import type { CanvasTexture } from 'three/webgpu';
import { canvasTexture, speckle, seeded } from './world-kit';
/** The dam's face: pale concrete poured in courses, streaked by a century of weather. */
export function damFaceTexture(): CanvasTexture {
  return canvasTexture(128, 128, (g) => {
    speckle(g, 128, 128, '#cfc3a8', 9451);
    const random = seeded(9453);
    g.fillStyle = 'rgba(110,95,70,0.25)';
    for (let y = 0; y < 128; y += 16) g.fillRect(0, y, 128, 1);
    for (let i = 0; i < 30; i++) {
      g.fillStyle = `rgba(90,80,60,${0.08 + random() * 0.12})`;
      g.fillRect(random() * 128, 0, 1 + random() * 3, 128);
    }
  });
}

/** One atlas for both state clocks, the welcome board and the boundary
 * on the crest. Coordinates in hoover_scenery.py are measured from the top. */
export function clockTexture(): CanvasTexture {
  const dial = canvasTexture(1024, 1024, (g) => {
    g.fillStyle = '#efdfbe';
    g.fillRect(0, 0, 1024, 1024);
    g.textAlign = 'center';
    // Both clocks show the same time in this summer view.
    for (const [i, state] of ['ARIZONA', 'NEVADA'].entries()) {
      const x = 256 + 512 * i;
      g.fillStyle = '#19354a';
      g.fillRect(x - 202, 3, 404, 378);
      g.fillStyle = '#075aaf';
      g.fillRect(x - 192, 12, 384, 360);
      g.save();
      g.translate(x, 190);
      g.fillStyle = '#fffbe8';
      for (let j = 0; j < 12; j++) {
        const major = j % 3 === 0;
        g.fillRect(major ? -9 : -5, -162, major ? 18 : 10, major ? 52 : 34);
        g.rotate(Math.PI / 6);
      }
      g.rotate(-Math.PI / 3);
      g.fillRect(-8, -139, 16, 171);
      g.rotate(1.94);
      g.fillRect(-12, -95, 24, 103);
      g.beginPath();
      g.arc(0, 0, 19, 0, Math.PI * 2);
      g.fill();
      g.restore();
      g.fillStyle = '#393a30';
      g.font = 'bold 62px sans-serif';
      g.fillText(state, x, 442);
      g.font = 'bold 51px sans-serif';
      g.fillText('T I M E', x, 501);
    }
    g.fillStyle = '#582b18';
    g.fillRect(0, 512, 1024, 359);
    g.strokeStyle = '#fff2d1';
    g.lineWidth = 12;
    g.beginPath();
    g.roundRect(15, 527, 994, 326, 23);
    g.stroke();
    g.fillStyle = '#fff4db';
    g.font = 'bold 53px sans-serif';
    g.fillText('W E L C O M E   T O', 512, 609);
    g.font = 'bold 132px sans-serif';
    g.fillText('HOOVER DAM', 512, 743, 966);
    g.font = 'bold 43px sans-serif';
    g.fillText('BLACK CANYON    •    COLORADO RIVER', 512, 822);
    g.fillStyle = '#32423c';
    g.fillRect(0, 870, 512, 154);
    g.fillStyle = '#fde7ae';
    g.font = 'bold 58px sans-serif';
    g.fillText('NEVADA', 256, 938);
    g.fillText('ARIZONA', 256, 1003);
  });
  dial.flipY = false;
  return dial;
}

/** Radiating brass inlay, stellar points and granite chips around the two bronzes. */
export function terrazzoTexture(): CanvasTexture {
  return canvasTexture(512, 512, (g) => {
    speckle(g, 512, 512, '#423842', 9501);
    g.translate(256, 256);
    g.strokeStyle = '#f2cd8a';
    g.lineWidth = 3;
    for (const r of [46, 67, 98, 122, 162, 199, 224]) {
      g.beginPath();
      g.arc(0, 0, r, 0, Math.PI * 2);
      g.stroke();
    }
    for (let k = 0; k < 24; k++) {
      g.rotate(Math.PI / 12);
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(k % 3 ? 200 : 246, 0);
      g.stroke();
    }
    const random = seeded(1935);
    g.fillStyle = '#ede3bf';
    for (let i = 0; i < 136; i++) {
      const x = 484 * random() - 242,
        y = 484 * random() - 242;
      g.beginPath();
      g.arc(x, y, 1 + 3.5 * random(), 0, Math.PI * 2);
      g.fill();
    }
  });
}
