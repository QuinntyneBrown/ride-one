import { canvasTexture } from './world-kit';

// The six rows are addressed by label() in murdehuy.py. Keep a bleed margin
// on the painted signs so the neighbouring panels never meet in the mipmaps.
export function huySigns() {
  let seed = 2173;
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const atlas = canvasTexture(1024, 1536, (g) => {
    const cream = '#fff6dd',
      white = '#fffdfa',
      gold = '#ffc92f',
      red = '#da3125',
      ink = '#152032',
      green = '#244f35',
      blue = '#124584';
    const fill = (c: string, x = 0, y = 0, w = 256, h = 256) => {
      g.fillStyle = c;
      g.fillRect(x, y, w, h);
    };
    const polygon = (c: string, ...points: number[]) => {
      g.beginPath();
      for (let j = 0; j < points.length; j += 2) g.lineTo(points[j]!, points[j + 1]!);
      g.closePath();
      g.fillStyle = c;
      g.fill();
    };
    const words = (
      s: string,
      c: string,
      y: number,
      px: number,
      width = 230,
      x = 128,
      slant = false,
    ) => {
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = c;
      g.font = (slant ? 'italic ' : '') + '900 ' + px + 'px Arial, sans-serif';
      g.fillText(s, x, y, width);
    };
    const frame = (c: string, margin = 7, w = 5) => {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.strokeRect(margin, margin, 256 - margin * 2, 256 - margin * 2);
    };
    const blob = (c: string, x: number, y: number, r: number) => {
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fillStyle = c;
      g.fill();
    };
    const stages = ['I', 'II', 'III', 'IV', 'V', 'VI'];
    for (let n = 0; n < 24; n++) {
      g.save();
      g.translate((n % 4) * 256, Math.floor(n / 4) * 256);
      g.beginPath();
      g.rect(0, 0, 256, 256);
      g.clip();
      switch (n) {
        case 0:
          fill(blue);
          frame(white);
          words('Chemin', white, 64, 101);
          words('des Chapelles', white, 174, 102);
          break;
        case 1:
          polygon(red, 128, 4, 252, 249, 4, 249);
          polygon(white, 128, 40, 223, 231, 33, 231);
          polygon(ink, 201, 166, 201, 218, 58, 218);
          g.save();
          g.translate(125, 164);
          g.rotate(-0.335);
          words('19%', ink, 0, 49, 97, 0);
          g.restore();
          break;
        case 2:
        case 3:
        case 10:
          fill(n === 2 ? red : n === 3 ? gold : ink);
          for (let j = 0; j < 3; j++)
            polygon(
              n === 3 ? ink : white,
              4 + j * 16,
              57,
              15 + j * 16,
              57,
              30 + j * 16,
              128,
              15 + j * 16,
              199,
              4 + j * 16,
              199,
              18 + j * 16,
              128,
            );
          words(
            n === 2 ? 'LIÈGE' : n === 3 ? 'HUY' : 'LE MUR',
            n === 3 ? ink : white,
            142,
            185,
            176,
            157,
            true,
          );
          break;
        case 4:
        case 5:
        case 6:
        case 7:
        case 9:
          if (n === 4) {
            words('H', white, 128, 235, 107, 66);
            words('uy', white, 149, 140, 132, 178, true);
            fill(white, 26, 218, 189, 6);
          }
          if (n === 5) {
            words('PROVINCE DE', white, 63, 76);
            words('LIÈGE', white, 161, 145, 237, 125, true);
          }
          if (n === 6) words('ALLEZ !', cream, 133, 194, 236, 124, true);
          if (n === 7) {
            g.translate(126, 134);
            g.rotate(-0.11);
            words('PHIL', gold, 0, 212, 234, 0, true);
            g.rotate(0.11);
            g.translate(-126, -134);
          }
          if (n === 9) {
            polygon(
              white,
              103,
              237,
              151,
              237,
              151,
              100,
              205,
              152,
              205,
              108,
              127,
              20,
              49,
              108,
              49,
              152,
              103,
              100,
            );
          }
          // Missing flecks and thin lines of tarmac break through the chalk.
          g.globalCompositeOperation = 'destination-out';
          for (let i = 0; i < 2600; i++)
            fill(ink, random() * 256, random() * 256, 1.8 + random() * 3, random() * 3.2);
          for (let j = 0; j < 14; j++)
            fill(ink, random() * 100, random() * 250, 25 + random() * 102, random() * 2.6);
          break;
        case 8:
          fill('#445061');
          frame(cream);
          words('VIRAGE', white, 59, 61);
          words('CLAUDY', white, 124, 63);
          words('CRIQUIELION', white, 192, 61);
          break;
        case 11:
          fill(green);
          frame(cream);
          words('CHEMIN', cream, 66, 74, 157, 94);
          words('Saint-Joseph', white, 168, 109);
          polygon(white, 195, 68, 222, 27, 222, 53, 240, 53, 240, 82, 222, 82, 222, 106);
          break;
        case 12:
        case 13:
        case 14:
          fill('#625f59');
          for (let j = 0; j < 10; j++) {
            const h = n === 12 ? 32 : n === 13 ? 27 : 41;
            let x = -random() * (n === 13 ? 22 : 64);
            while (x < 256) {
              const w = n === 13 ? 21 + random() * 4 : 48 + random() * 41;
              const hue = Math.floor(118 + random() * 61) + (n === 13 ? -39 : n === 14 ? -31 : -13);
              fill('rgb(' + hue + ',' + (hue - 3) + ',' + (hue - 10) + ')', x, j * h, w - 2, h - 2);
              fill('#ffffff53', x, j * h, w - 2, 2);
              fill('#33282044', x, j * h + h - 3, w - 2, 2);
              x += w;
            }
          }
          for (let i = 0; i < 2200; i++)
            fill(i % 2 ? '#fbefe036' : '#2c222829', random() * 256, random() * 256, 1.8, 1.8);
          break;
        case 15:
          for (let j = 0; j < 145; j++) {
            const x = random() * 268,
              y = 55 + random() * 129;
            const light = y < 106;
            blob(light ? '#4e762b' : '#2f5126', x, y, 10 + random() * 13);
          }
          for (let j = 0; j < 1100; j++) {
            const x = random() * 256,
              y = 48 + random() * 157;
            blob(y < 100 ? '#85a543' : y < 155 ? '#5b832c' : '#446d25', x, y, 1.6 + random() * 4);
          }
          for (let j = 0; j < 325; j++) {
            const x = random() * 256,
              y = 57 + random() * 110;
            blob(j % 5 ? '#f4f3d9' : '#d4ced4', x, y, 2 + random() * 6);
            blob('#deb461', x, y, 1.84);
          }
          break;
        case 16:
          // Small gilt relief visible behind the black screen.
          fill('#c0a474');
          frame('#4c4435', 9, 11);
          fill('#705a3c', 24, 26, 208, 205);
          polygon('#ddaf60', 27, 192, 123, 81, 226, 208, 226, 228, 28, 228);
          fill('#4a3521', 113, 36, 20, 180);
          fill('#4a3521', 57, 63, 137, 19);
          for (const [x, y, c] of [
            [61, 134, blue],
            [181, 127, red],
            [125, 98, cream],
          ] as const) {
            blob(gold, x, y, 20);
            blob('#c18554', x, y + 4, 12);
            polygon(c, x, y + 11, x - 30, y + 95, x + 26, y + 95);
          }
          break;
        case 20:
          fill('#e4dfcf');
          frame('#7d786e', 7, 10);
          for (let x = 0; x < 2; x++)
            for (let j = 0; j < 3; j++) {
              fill(j % 2 ? '#293944' : '#4e636b', 19 + 114 * x, 17 + j * 76, 104, 69);
              fill('#90b4c1', 23 + 114 * x, 21 + j * 76, 3, 61);
            }
          break;
        default:
          fill('#dbd2b5');
          frame('#84735b');
          words(stages[n < 20 ? n - 17 : n - 18]!, ink, 138, 175);
      }
      g.restore();
    }
  });
  atlas.flipY = false;
  return atlas;
}

export function huyArrival() {
  return canvasTexture(1024, 192, (g) => {
    g.fillStyle = '#121823';
    g.fillRect(0, 0, 1024, 192);
    g.fillStyle = '#ffcd32';
    g.fillRect(0, 173, 1024, 19);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#ffffff';
    g.font = '900 110px Arial, sans-serif';
    g.fillText('ARRIVÉE  •  HUY', 512, 94, 772);
    for (let j = 0; j < 3; j++) {
      g.fillStyle = ['#080708', '#ffcc0d', '#e4241a'][j]!;
      for (const side of [19, 923]) g.fillRect(side + j * 28, 29, 28, 116);
    }
  });
}
