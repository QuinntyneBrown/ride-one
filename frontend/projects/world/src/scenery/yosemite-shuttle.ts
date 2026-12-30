import { CanvasTexture, SRGBColorSpace, type Texture } from 'three/webgpu';

function paint(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d')!);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  return map;
}

/** Keep the original three park boards and add the remaining signed stops
 * in a second row. One texture and draw group for all six pullouts. */
export function parkBoards(original: Texture) {
  const boards = paint(1152, 344, (c) => {
    c.drawImage(original.image as HTMLImageElement, 0, 0, 1152, 172);
    c.translate(0, 172);
    for (const [name, sub] of [
      ['BRIDALVEIL FALL', 'Viewing area'],
      ['MERCED RIVER', 'Swinging Bridge'],
      ['HALF DOME', 'Valley overlook'],
    ] as const) {
      c.fillStyle = '#503a24';
      c.strokeStyle = '#f5e4c6';
      c.lineWidth = 5;
      c.beginPath();
      c.roundRect(6, 6, 372, 160, 14);
      c.fill();
      c.stroke();
      c.fillStyle = '#fff1d6';
      c.textAlign = 'center';
      c.font = 'bold 32px sans-serif';
      c.fillText(name, 192, 79, 338);
      c.font = '23px sans-serif';
      c.fillText(sub, 192, 128);
      c.translate(384, 0);
    }
  });
  boards.flipY = false;
  return boards;
}

export function shuttleRear() {
  return paint(256, 280, (c) => {
    c.fillStyle = '#165044';
    c.fillRect(0, 0, 256, 280);
    c.fillStyle = '#f8efd7';
    c.fillRect(0, 0, 256, 152);
    c.fillStyle = '#172331';
    c.fillRect(10, 19, 236, 97);
    c.fillRect(24, 255, 208, 16);
    const glass = c.createLinearGradient(0, 60, 8, 111);
    glass.addColorStop(0, '#647d82');
    glass.addColorStop(1, '#1e2d32');
    c.fillStyle = glass;
    c.fillRect(16, 52, 109, 57);
    c.fillRect(131, 52, 109, 57);
    c.fillStyle = '#ffd169';
    c.textAlign = 'center';
    c.font = 'bold 20px monospace';
    c.fillText('VALLEY SHUTTLE', 128, 43);
    c.fillStyle = '#19473b';
    c.font = 'bold 25px serif';
    c.fillText('YOSEMITE', 128, 144);
    c.fillStyle = '#0b2524';
    for (let y = 165; y < 219; y += 8) c.fillRect(58, y, 140, 5);
    c.fillStyle = '#efe6c7';
    c.fillRect(101, 227, 54, 20);
    c.fillStyle = '#222d34';
    c.fillRect(0, 253, 256, 24);
    for (const x of [10, 216]) {
      c.fillStyle = '#102228';
      c.fillRect(x, 164, 30, 82);
      c.fillStyle = '#ff2720';
      c.fillRect(x + 3, 168, 24, 34);
      c.fillStyle = '#ffb12a';
      c.fillRect(x + 3, 206, 24, 19);
      c.fillStyle = '#ffefcf';
      c.fillRect(x + 3, 230, 24, 10);
    }
    c.fillStyle = '#ed4e17';
    for (const x of [10, 96, 121, 146, 231]) c.fillRect(x, 5, 15, 8);
  });
}
