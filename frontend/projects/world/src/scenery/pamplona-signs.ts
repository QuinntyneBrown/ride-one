import type { Texture } from 'three/webgpu';
import { canvasTexture } from './world-kit';

// One atlas for the enamel plaques, the clock and the repeated ironwork.
// Slots share their indices with the architectural panels in pamplona.py.
export function pamplonaSigns(plaques: Texture) {
  const size = 384;
  const atlas = canvasTexture(4 * size, 6 * size, (g) => {
    const gold = '#f3bd4f',
      cream = '#ffedca',
      ink = '#272434',
      red = '#ba1028',
      green = '#225145';
    const fill = (c: string, x = 0, y = 0, w = size, h = size) => {
      g.fillStyle = c;
      g.fillRect(x, y, w, h);
    };
    const circle = (x: number, y: number, r: number, c: string, w = 0) => {
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      if (w) {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.stroke();
      } else {
        g.fillStyle = c;
        g.fill();
      }
    };
    const words = (t: string, y: number, px: number, c: string, width = 348) => {
      g.font = 'bold ' + px + 'px Georgia, serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = c;
      g.fillText(t, 192, y, width);
    };
    const orbit = (x: number, y: number, n: number, draw: (i: number) => void) => {
      for (let i = 0; i < n; i++) {
        g.save();
        g.translate(x, y);
        g.rotate((i * Math.PI * 2) / n);
        draw(i);
        g.restore();
      }
    };
    const plate = (i: number, c: string, paint: () => void) => {
      g.save();
      g.translate((i % 4) * size, Math.floor(i / 4) * size);
      g.beginPath();
      g.rect(0, 0, size, size);
      g.clip();
      fill(c);
      paint();
      g.restore();
    };

    ['MERCADERES', 'ESTAFETA'].forEach((name, i) =>
      plate(i, '#fffdf0', () => {
        for (let j = 0; j < 4; j++) {
          g.translate(size, 0);
          g.rotate(Math.PI / 2);
          fill(ink, 4, 5, 376, 6);
          for (let x = 14; x < 373; x += 14) fill(ink, x, 15, 8, 10);
        }
        words(i ? 'CALLE DE LA' : 'CALLE DE', 70, 57, ink);
        words(name, 186, 114, ink, 325);
        words(name + ' KALEA', 305, 52, ink, 326);
      }),
    );
    plate(2, 'transparent', () => {
      circle(192, 192, 184, '#94826b');
      circle(192, 192, 167, ink);
      circle(192, 192, 146, '#fff0ce');
      orbit(192, 192, 60, (j) =>
        fill(ink, j % 5 ? -1.4 : -5, -139, j % 5 ? 2.8 : 10, j % 5 ? 11 : 34),
      );
      fill(ink, 186, 67, 12, 149);
      g.save();
      g.translate(192, 192);
      g.rotate((4 * Math.PI) / 3);
      fill(ink, -9, -99, 18, 117);
      g.restore();
      circle(192, 192, 17, ink);
      circle(192, 192, 9, gold);
    });
    plate(3, '#8c0c22', () => {
      fill(gold, 16, 16, 352, 352);
      fill(red, 21, 21, 342, 342);
      for (let j = 0; j < 12; j++) fill('rgba(78,0,31,0.2)', j * 32, 0, 12, size);
      for (let j = 0; j < 3; j++) {
        fill(gold, 145 + 43 * j, 85, 10, 28);
        circle(150 + 43 * j, 84, 7, gold);
      }
      fill(gold, 136, 107, 113, 14);
      circle(192, 225, 78, gold);
      fill(gold, 114, 131, 156, 92);
      circle(192, 225, 64, '#a61227');
      fill('#a61227', 128, 146, 128, 79);
      orbit(192, 207, 8, () => {
        fill(gold, -4, -60, 8, 61);
        circle(0, -52, 10, gold);
      });
      circle(192, 207, 13, green);
    });
    plate(4, red, () => {
      words('ENCIERRO', 113, 136, 'white');
      fill('white', 53, 239, 234, 34);
      g.translate(293, 256);
      for (const sign of [-1, 1]) {
        g.save();
        g.rotate(sign * 0.86);
        fill('white', -109, -15, 132, 30);
        g.restore();
      }
    });
    plate(5, '#dfd5bb', () => words('TELEFÓNICA', 201, 225, green));
    plate(6, '#decaad', () => words('MERCADO PÚBLICO', 208, 225, '#982625'));
    plate(7, red, () => words('SAN FERMÍN', 207, 218, cream));
    ['CONFITERÍA', 'LA ESTAFETA', 'PINTXOS', 'PLAZA DE TOROS'].forEach((word, i) => {
      plate(8 + i, i === 1 ? green : '#901829', () => {
        fill(gold, 0, 11, 384, 9);
        fill(gold, 0, 365, 384, 9);
        words(word, 204, 216, cream);
      });
    });
    for (let j = 0; j < 4; j++)
      plate(12 + j, 'transparent', () => words('' + (172 + j), 192, 296, '#93151c'));
    plate(16, 'transparent', () => {
      for (let j = 0; j < 22; j++) {
        const x = 9 + 17.45 * j;
        fill(ink, x - 1.8, 0, 3.6, 384);
        fill(ink, x - 3.6, 53, 7.2, 42);
        fill(ink, x - 3.6, 274, 7.2, 42);
      }
      fill(ink, 0, 0, size, 17);
      fill(ink, 0, 367, size, 17);
    });
    for (const j of [17, 19])
      plate(j, j === 17 ? '#e7d4b4' : '#645c56', () => {
        const n = j === 17 ? 8 : 4;
        for (let i = 0; i < n; i++) {
          const x = 192 + ((i - n / 2) * 368) / n;
          fill(i % 3 ? '#364250' : '#2a323c', x + 2, 14, 368 / n - 5, 352);
          fill(i % 3 ? '#7b8e99' : '#646875', x + 2, 14, 368 / n - 5, 88);
          fill('#a49b8a', x, 101, 368 / n, 6);
          if (j === 17) fill('#e4d6bf', x, 282, 368 / n, 66);
        }
      });
    plate(18, '#645947', () => {
      for (let i = 0; i < 12; i++)
        for (let j = -1; j < 9; j++)
          fill(
            ['#b0a594', '#948578', '#b9a694', '#908175'][(i * 3 + j * j + i * j * j) % 4]!,
            48 * j + 24 * (i % 2),
            32 * i,
            46,
            30,
          );
    });
    plate(22, green, () => {
      words('BAR', 181, 161, cream);
      fill(gold, 62, 299, 260, 9);
    });
    plate(23, red, () => {
      fill(gold, 11, 15, 362, 8);
      fill(gold, 11, 361, 362, 8);
      words('TORIL', 198, 219, cream);
    });
    // Keep the original ceramic pair on the approach. The atlas shares
    // the existing CallePlaques material slot in the packed course.
    for (const i of [0, 1])
      plate(20 + i, cream, () => {
        const image = plaques.image as HTMLImageElement;
        g.drawImage(
          image,
          (i * image.width) / 2,
          0,
          image.width / 2,
          image.height,
          0,
          0,
          size,
          size,
        );
      });
  });
  atlas.flipY = false;
  return atlas;
}
