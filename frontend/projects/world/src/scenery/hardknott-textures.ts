import type { CanvasTexture } from 'three/webgpu';
import { canvasTexture, seeded, speckle } from './world-kit';

/** Bracken and rough fell grass, rust-brown among the green. */
export function brackenTexture(): CanvasTexture {
  return canvasTexture(256, 256, (g) => {
    speckle(g, 256, 256, '#6a7a44', 2341);
    const random = seeded(2343);
    for (let i = 0; i < 260; i++) {
      g.fillStyle = [
        'rgba(150,90,40,0.55)',
        'rgba(120,110,50,0.5)',
        'rgba(70,90,50,0.5)',
        'rgba(140,140,130,0.5)',
      ][Math.floor(random() * 4)]!;
      g.fillRect(random() * 256, random() * 256, 4 + random() * 18, 3 + random() * 10);
    }
  });
}

/** The red-bordered triangle warning of the 30% gradient. */
export function warningTexture(): CanvasTexture {
  return canvasTexture(128, 116, (g) => {
    g.clearRect(0, 0, 128, 116);
    g.fillStyle = '#c8102e';
    g.beginPath();
    g.moveTo(64, 2);
    g.lineTo(126, 114);
    g.lineTo(2, 114);
    g.closePath();
    g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.moveTo(64, 24);
    g.lineTo(108, 104);
    g.lineTo(20, 104);
    g.closePath();
    g.fill();
    g.fillStyle = '#1d1f24';
    g.font = 'bold 30px sans-serif';
    g.textAlign = 'center';
    g.fillText('30%', 64, 94);
  });
}

/** The plate under the sign. */
export function plateTexture(): CanvasTexture {
  return canvasTexture(160, 64, (g) => {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, 160, 64);
    g.strokeStyle = '#1d1f24';
    g.lineWidth = 3;
    g.strokeRect(3, 3, 154, 58);
    g.fillStyle = '#1d1f24';
    g.font = 'bold 15px sans-serif';
    g.textAlign = 'center';
    g.fillText('Hardknott Pass', 80, 26);
    g.fillText('Bends · 1 in 3', 80, 48);
  });
}

/** Soft low cloud with ragged edges. */
export function cloudTexture(): CanvasTexture {
  return canvasTexture(256, 64, (g) => {
    g.clearRect(0, 0, 256, 64);
    const random = seeded(2381);
    for (let i = 0; i < 40; i++) {
      const x = 20 + random() * 216;
      const y = 22 + random() * 20;
      const fade = g.createRadialGradient(x, y, 0, x, y, 18 + random() * 14);
      fade.addColorStop(0, 'rgba(255,255,255,0.6)');
      fade.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = fade;
      g.fillRect(0, 0, 256, 64);
    }
  });
}

/** The two warning triangles on the Eskdale side, seen head on. */
export function eskdaleWarnings(): CanvasTexture {
  return canvasTexture(1024, 512, (g) => {
    const ink = '#181b1e';
    for (const x of [256, 768]) {
      g.beginPath();
      g.moveTo(x, 55);
      g.lineTo(x - 221, 450);
      g.lineTo(x + 221, 450);
      g.closePath();
      g.lineJoin = 'round';
      g.lineWidth = 54;
      g.fillStyle = '#fffef5';
      g.fill();
      g.strokeStyle = '#d51632';
      g.stroke();
    }
    g.fillStyle = ink;
    g.beginPath();
    g.moveTo(91, 421);
    g.lineTo(392, 329);
    g.lineTo(444, 421);
    g.closePath();
    g.fill();
    g.save();
    g.translate(272, 329);
    g.rotate(-0.29);
    g.font = 'bold 99px Arial, sans-serif';
    g.textAlign = 'center';
    g.fillText('30%', 0, 0, 186);
    g.restore();
    g.beginPath();
    g.moveTo(740, 173);
    g.lineTo(796, 173);
    g.lineTo(786, 324);
    g.lineTo(750, 324);
    g.closePath();
    g.fill();
    g.beginPath();
    g.arc(768, 376, 28, 0, Math.PI * 2);
    g.fill();
  });
}

/** One sheet for the plates at the pass, the farm fingerpost and the fort.
 * The vertical bounds are the pixel rows used in hardknott_landmarks.py. */
export function passBoards(): CanvasTexture {
  return canvasTexture(1024, 1024, (g) => {
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const plate = (top: number, height: number, lines: string[], size: number, blue = false) => {
      const ink = blue ? '#fffef3' : '#202422';
      g.fillStyle = blue ? '#15558d' : '#f6f4e8';
      g.fillRect(0, top, 1024, height);
      g.lineWidth = 10;
      g.strokeStyle = ink;
      g.strokeRect(12, top + 12, 1000, height - 24);
      g.fillStyle = ink;
      g.font = 'bold ' + size + 'px Arial, sans-serif';
      lines.forEach((line, i) =>
        g.fillText(
          line,
          512,
          top + height * 0.5 + (i - (lines.length - 1) * 0.5) * size * 1.03,
          930,
        ),
      );
    };
    plate(0, 200, ['Narrow route', 'severe bends'], 82);
    plate(204, 200, ['Unsuitable for', 'caravans'], 82);
    plate(
      408,
      288,
      ['Hardknott Pass', 'Light vehicles only', 'Avoid in winter conditions'],
      79,
      true,
    );
    plate(700, 122, ['ESKDALE'], 90);
    plate(826, 88, ['TELEPHONE'], 76);
    plate(918, 106, ['HARDKNOTT ROMAN FORT'], 69);
  });
}

export function lastRamp(): CanvasTexture {
  return canvasTexture(640, 512, (g) => {
    const random = seeded(7824);
    g.font = 'bold 160px Arial, sans-serif';
    g.textAlign = 'center';
    g.fillStyle = '#efebd9';
    ['A', 'GOOD', 'EFFORT'].forEach((word, i) => {
      g.save();
      g.translate(320, 148 + i * 162);
      g.transform(1, random() * 0.05 - 0.025, -0.09, 1, 0, 0);
      g.fillText(word, 0, 0, 564);
      g.restore();
    });
    // The centre and a pair of wheel tracks have lost most of the paint.
    for (let i = 0; i < 6200; i++) {
      const x = random() * 640;
      g.clearRect(x, random() * 512, Math.abs(Math.sin(x / 65)) < 0.42 ? 10 : 3, 2 + random() * 6);
    }
  });
}
