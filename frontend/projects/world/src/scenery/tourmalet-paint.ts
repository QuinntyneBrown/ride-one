import { CanvasTexture, SRGBColorSpace } from 'three/webgpu';
import type { Course } from './course';

// Keep the yellow D918 header and letter the distances and gradients for the
// workout. Five larger signs share the bottom of the same sheet in Blender.
export function passBoards(course: Course, marker: HTMLImageElement) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const c = canvas.getContext('2d')!;
  const paper = '#fffdf2',
    navy = '#132739',
    yellow = '#ffcc09',
    green = '#007c4b';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  function label(text: string, size: number, y: number, ink = navy) {
    c.fillStyle = ink;
    c.font = '900 ' + size + 'px Arial, sans-serif';
    c.fillText(text, 128, y, 232);
  }
  for (let i = 0; i < 16; i++) {
    c.save();
    c.translate((i % 4) * 256, Math.floor(i / 4) * 256);
    if (i < 10 || i === 12) {
      const d = i === 12 ? 4330 : 400 + i * 1000;
      const km = Math.round((10400 - d) / 100) / 10;
      const grade = Math.round((course.place(d + 1000, 0).y - course.place(d, 0).y) / 10);
      c.fillStyle = paper;
      c.fillRect(0, 0, 256, 256);
      c.drawImage(marker, 0, 0, marker.width / 4, marker.height * 0.195, 0, 0, 256, 49);
      label('TOURMALET', 37, 78);
      label(String(km).replace('.', ',') + ' km', 71, 141);
      c.fillStyle = green;
      c.beginPath();
      c.moveTo(14, 236);
      c.lineTo(83, 193);
      c.lineTo(83, 236);
      c.fill();
      label('    ' + grade + ' %', 49, 218, green);
    } else if (i === 10) {
      c.fillStyle = '#151c23';
      c.fillRect(0, 0, 256, 256);
      c.lineWidth = 3;
      c.strokeStyle = paper;
      c.strokeRect(6, 9, 244, 238);
      label('COL DU TOURMALET', 83, 76, paper);
      label('2 115 m', 90, 181, paper);
    } else if (i === 11) {
      c.fillStyle = yellow;
      c.fillRect(0, 0, 256, 256);
      label('LA MONGIE', 111, 79);
      label('1 800 m', 79, 191);
    } else if (i === 13) {
      c.fillStyle = '#b42222';
      c.fillRect(0, 0, 256, 256);
      label('CAFÉ  •  CRÊPES', 141, 131, paper);
    } else if (i === 14) {
      c.fillStyle = paper;
      c.fillRect(0, 0, 256, 256);
      c.fillStyle = '#f00824';
      for (let j = 0; j < 3; j++)
        for (let k = -1; k < 7; k++) {
          c.beginPath();
          c.ellipse(47 * k + 22 * (j % 2), 45 + j * 83, 14, 34, 0, 0, 2 * Math.PI);
          c.fill();
        }
    } else {
      c.fillStyle = '#c0ab00';
      c.fillRect(0, 0, 256, 256);
      c.fillStyle = yellow;
      c.fillRect(0, 11, 256, 8);
      c.fillRect(0, 237, 256, 8);
      label('TOURMALET', 134, 133);
    }
    c.restore();
  }
  const map = new CanvasTexture(canvas);
  map.flipY = false;
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

export function roadPaint(letters: HTMLImageElement) {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 256;
  const c = canvas.getContext('2d')!;
  c.drawImage(letters, 0, 0, 1024, 256);
  ['ALLEZ', 'AUPA', '♥', 'GORA!'].forEach((word, i) => {
    c.save();
    c.translate((i + 4.5) * 256, 126);
    c.scale(1, 2.2);
    c.rotate((i - 1.5) * 0.04);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = 'italic 900 99px Arial, sans-serif';
    c.fillStyle = ['#fff8e8', '#ffe52a', '#ea322d', '#fff9ef'][i]!;
    c.fillText(word, 0, 0, 188);
    c.fillRect(-101, 37, 205, 3);
    c.restore();
  });
  for (let i = 0; i < 1600; i++)
    c.clearRect(1024 + ((i * 347) % 1024), (i * 137 + i * i) % 256, 2 + (i % 5), 0.9);
  const map = new CanvasTexture(canvas);
  map.flipY = false;
  map.anisotropy = 8;
  map.colorSpace = SRGBColorSpace;
  return map;
}
